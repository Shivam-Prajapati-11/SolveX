import json
import uuid
from typing import Optional, Any, Union
from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel
from models.database import get_db, DBWrapper
from routers.auth import (
    get_current_user_from_token, get_optional_current_user,
    user_row_to_dict, hash_password, is_general_admin, is_qa_team_admin, get_admin_type
)

router = APIRouter(prefix="/users", tags=["users"])

class UserStatusSchema(BaseModel):
    status: str

class CreateUserSchema(BaseModel):
    name: str
    email: str
    password: Optional[str] = None
    role: Optional[str] = "admin"
    department: Optional[str] = None
    phone: Optional[str] = ""

class ProfileUpdateSchema(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    twoFactorEnabled: Optional[bool] = None
    two_factor_enabled: Optional[bool] = None
    notificationPrefs: Optional[Any] = None
    notification_prefs: Optional[Any] = None
    appSettings: Optional[Any] = None
    app_settings: Optional[Any] = None

class PasswordChangeSchema(BaseModel):
    currentPassword: str
    newPassword: str

@router.get("")
def get_users(
    role: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    # Enforce strict department isolation for department-scoped admins (e.g. QA Team Admin)
    is_scoped_admin = False
    scoped_dept = None
    if current_user and (current_user.get("role") or "").lower() == "admin":
        if not is_general_admin(current_user):
            is_scoped_admin = True
            scoped_dept = current_user.get("department") or "QA Team"

    # Calculate filed and resolved complaints per user dynamically
    user_stats = {}
    try:
        stat_rows = db.execute(
            "SELECT user_id, "
            "COUNT(*) as filed, "
            "SUM(CASE WHEN LOWER(status) = 'resolved' THEN 1 ELSE 0 END) as resolved "
            "FROM complaints GROUP BY user_id"
        ).fetchall()
        for s in stat_rows:
            uid = str(s["user_id"]) if s["user_id"] else ""
            if uid:
                user_stats[uid] = {
                    "filed": s["filed"] or 0,
                    "resolved": s["resolved"] or 0
                }
    except Exception as stats_err:
        print(f"[Users] Stats query note: {stats_err}")
        if getattr(db, "is_pg", False):
            try:
                db.conn.rollback()
            except Exception as rb_err:
                print(f"[Users] Rollback note: {rb_err}")

    where_clauses = []
    params = []

    # Role filter
    if role and role.lower() != "all":
        where_clauses.append("LOWER(role) = ?")
        params.append(role.lower().strip())

    # Department and scoping filter
    if is_scoped_admin and scoped_dept:
        if role and role.lower() == "user":
            pass  # Already filtered by LOWER(role) = 'user'
        elif role and role.lower() == "admin":
            where_clauses.append("LOWER(department) = ?")
            params.append(scoped_dept.lower().strip())
        elif department and department.lower() not in ("all", "registered customers", "customers"):
            where_clauses.append("LOWER(department) = ?")
            params.append(department.lower().strip())
        elif department and department.lower() in ("registered customers", "customers"):
            where_clauses.append("(LOWER(role) = 'user' OR department IS NULL)")
        else:
            # Default view: show department admins + all registered customers
            where_clauses.append("((LOWER(department) = ? AND LOWER(role) = 'admin') OR LOWER(role) = 'user')")
            params.append(scoped_dept.lower().strip())
    else:
        if department and department.lower() != "all":
            if department.lower() in ("registered customers", "customers", "none", "unassigned"):
                where_clauses.append("(LOWER(role) = 'user' OR department IS NULL OR department = '')")
            else:
                where_clauses.append("LOWER(department) = ?")
                params.append(department.lower().strip())

    if search and search.strip():
        where_clauses.append("(LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(COALESCE(department, '')) LIKE ?)")
        term = f"%{search.lower().strip()}%"
        params.extend([term, term, term])

    where_sql = f" WHERE {' AND '.join(where_clauses)}" if where_clauses else ""
    rows = db.execute(f"SELECT * FROM users{where_sql} ORDER BY created_at DESC", tuple(params)).fetchall()
    return [{
        "id": r["id"],
        "name": r.get("name") or "User",
        "email": r.get("email") or "",
        "role": (r.get("role") or "user").capitalize(),
        "adminType": get_admin_type(r),
        "admin_type": get_admin_type(r),
        "status": (r.get("status") or "active").capitalize(),
        "phone": r.get("phone") or "N/A",
        "department": r.get("department") or ("General" if (r.get("role") or "").lower() == "admin" else None),
        "filed": user_stats.get(str(r["id"]), {}).get("filed", 0),
        "resolved": user_stats.get(str(r["id"]), {}).get("resolved", 0),
        "createdAt": str(r.get("created_at") or "")
    } for r in rows]

@router.post("")
def create_user(
    data: CreateUserSchema,
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    if not current_user:
        raise HTTPException(status_code=401, detail="Authentication required to manage users")

    role = (data.role or "admin").lower().strip()

    # Rule 1: Only General Admin can create, edit, or delete admins and assign team-specific permissions
    if role == "admin":
        if not is_general_admin(current_user):
            raise HTTPException(
                status_code=403,
                detail="Access denied. Only General Admin can create new admin accounts and assign permissions."
            )

    email_clean = data.email.lower().strip()
    if not email_clean:
        raise HTTPException(status_code=400, detail="Email is required")
    if not data.name.strip():
        raise HTTPException(status_code=400, detail="Name is required")

    existing = db.execute("SELECT id FROM users WHERE LOWER(email) = ?", (email_clean,)).fetchone()
    if existing:
        raise HTTPException(status_code=400, detail="A user with this email address already exists")

    user_id = str(uuid.uuid4())
    
    # Scoped admin creating a user can only assign to their own department
    if not is_general_admin(current_user):
        user_dept = current_user.get("department") or "QA Team"
        department = user_dept
    else:
        department = (data.department.strip() if data.department else ("General" if role == "admin" else None))

    phone = (data.phone or "").strip()

    # Department-specific default passwords (used only when no password is provided)
    DEPT_PASSWORDS = {
        'QA Team':    'qateampass123',
        'Logistics':  'logisticspass123',
        'Fulfillment':'fulfillmentpass123',
        'Returns':    'returnspass123',
        'Service':    'servicepass123',
        'IT Support': 'itsupportpass123',
        'Operations': 'operationspass123',
        'General':    'generalpass123',
    }
    password = data.password if data.password else DEPT_PASSWORDS.get(department, 'generalpass123')
    pwd_hash = hash_password(password)

    db.execute(
        "INSERT INTO users (id, name, email, password_hash, role, department, phone, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (user_id, data.name.strip(), email_clean, pwd_hash, role, department, phone, "active")
    )
    db.commit()

    created_row = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    dept_label = f"{department} " if department else ""
    return {
        "message": f"Successfully created {dept_label}{role.capitalize()}",
        "user": {
            "id": created_row["id"],
            "name": created_row["name"],
            "email": created_row["email"],
            "role": created_row["role"].capitalize(),
            "adminType": get_admin_type(created_row),
            "admin_type": get_admin_type(created_row),
            "status": "Active",
            "phone": created_row.get("phone") or "N/A",
            "department": created_row.get("department") or (None if role == "user" else "General"),
            "filed": 0,
            "resolved": 0,
            "createdAt": str(created_row.get("created_at", ""))
        }
    }

@router.put("/profile")
def update_profile(
    data: ProfileUpdateSchema,
    current_user: dict = Depends(get_current_user_from_token),
    db: DBWrapper = Depends(get_db)
):
    user_id = current_user["id"]
    updates = {}
    
    if data.name is not None:
        updates["name"] = data.name.strip()
    if data.email is not None:
        updates["email"] = data.email.lower().strip()
    if data.phone is not None:
        updates["phone"] = data.phone.strip()
    if data.department is not None:
        updates["department"] = data.department.strip()
    if data.twoFactorEnabled is not None or data.two_factor_enabled is not None:
        val = data.twoFactorEnabled if data.twoFactorEnabled is not None else data.two_factor_enabled
        updates["two_factor_enabled"] = 1 if val else 0
    if data.notificationPrefs is not None or data.notification_prefs is not None:
        prefs = data.notificationPrefs if data.notificationPrefs is not None else data.notification_prefs
        updates["notification_prefs"] = json.dumps(prefs) if isinstance(prefs, (dict, list)) else str(prefs)
    if data.appSettings is not None or data.app_settings is not None:
        settings = data.appSettings if data.appSettings is not None else data.app_settings
        updates["app_settings"] = json.dumps(settings) if isinstance(settings, (dict, list)) else str(settings)

    if updates:
        set_clause = ", ".join([f"{k} = ?" for k in updates.keys()])
        values = list(updates.values()) + [user_id]
        db.execute(f"UPDATE users SET {set_clause} WHERE id = ?", tuple(values))
        db.commit()

    updated_row = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return {
        "message": "Profile updated successfully",
        "user": user_row_to_dict(updated_row)
    }

@router.put("/profile/password")
def change_password(
    data: PasswordChangeSchema,
    current_user: dict = Depends(get_current_user_from_token),
    db: DBWrapper = Depends(get_db)
):
    user_id = current_user["id"]
    curr_hash = hash_password(data.currentPassword)
    if current_user.get("password_hash") != curr_hash:
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    new_hash = hash_password(data.newPassword)
    db.execute("UPDATE users SET password_hash = ? WHERE id = ?", (new_hash, user_id))
    db.commit()
    return {"message": "Password updated successfully"}

@router.put("/{user_id}/status")
def update_user_status(
    user_id: str, 
    data: UserStatusSchema, 
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    if not current_user:
        raise HTTPException(status_code=401, detail="Authentication required to modify user status")

    target = db.execute("SELECT id, department, email, role FROM users WHERE id = ?", (user_id,)).fetchone()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
        
    # Rule 1: Only General Admin can edit/modify admins
    if (target.get("role") or "").lower() == "admin":
        if not is_general_admin(current_user):
            raise HTTPException(
                status_code=403,
                detail="Access denied. Only General Admin can modify administrator accounts."
            )

    # Scoped admin cannot modify users outside their department
    if not is_general_admin(current_user):
        user_dept = (current_user.get("department") or "QA Team").lower()
        target_dept = (target.get("department") or "").lower()
        if target_dept and target_dept != user_dept:
            raise HTTPException(
                status_code=403,
                detail="Access denied. Cannot modify status of users outside your department."
            )

    db.execute("UPDATE users SET status = ? WHERE id = ?", (data.status, user_id))
    db.commit()
    return {"id": user_id, "status": data.status}

@router.delete("/{user_id}")
def delete_user(
    user_id: str, 
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    if not current_user:
        raise HTTPException(status_code=401, detail="Authentication required to delete users")

    target = db.execute("SELECT id, department, email, role FROM users WHERE id = ?", (user_id,)).fetchone()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
        
    if target.get("email") == "admin@example.com":
        raise HTTPException(status_code=403, detail="Cannot delete root system administrator")

    # Rule 1: Only General Admin can delete admins
    if (target.get("role") or "").lower() == "admin":
        if not is_general_admin(current_user):
            raise HTTPException(
                status_code=403,
                detail="Access denied. Only General Admin can delete administrator accounts."
            )

    # Scoped admin cannot delete users outside their department
    if not is_general_admin(current_user):
        user_dept = (current_user.get("department") or "QA Team").lower()
        target_dept = (target.get("department") or "").lower()
        if target_dept and target_dept != user_dept:
            raise HTTPException(
                status_code=403,
                detail="Access denied. Cannot delete users outside your department."
            )

    db.execute("DELETE FROM users WHERE id = ?", (user_id,))
    db.commit()
    return {"message": "User deleted", "id": user_id}
