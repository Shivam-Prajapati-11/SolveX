import os
import shutil
import json
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from models.database import get_db, DBWrapper, DEFAULT_SQLITE_PATH, is_postgres
from routers.auth import require_general_admin

router = APIRouter(prefix="/settings", tags=["settings"])

DEFAULT_SETTINGS = {
    "appName": "SolveX",
    "contactEmail": "admin@example.com",
    "timezone": "UTC",
    "language": "en",
    "maintenanceMode": False,
    "emailNotifications": True,
    "slackWebhook": "",
    "notificationFrequency": "realtime",
    "twoFactorAuth": False,
    "sessionTimeout": "30",
    "ipWhitelist": "",
    "passwordPolicy": "strict",
    "aiModel": "v2.1",
    "confidenceThreshold": 70,
    "autoCategorize": True,
    "autoPriority": True,
    "autoBackup": "daily",
    "lastBackupTime": None,
    "databaseSize": "0 MB"
}

@router.get("")
def get_settings(
    admin: dict = Depends(require_general_admin),
    db: DBWrapper = Depends(get_db)
):
    rows = db.execute("SELECT key, value FROM system_settings").fetchall()
    saved = {}
    for r in rows:
        try:
            saved[r["key"]] = json.loads(r["value"])
        except Exception:
            saved[r["key"]] = r["value"]
            
    merged = {**DEFAULT_SETTINGS, **saved}
    
    # Calculate live db file size if sqlite
    if os.path.exists(DEFAULT_SQLITE_PATH):
        size_bytes = os.path.getsize(DEFAULT_SQLITE_PATH)
        merged["databaseSize"] = f"{round(size_bytes / (1024 * 1024), 2)} MB"
        
    return merged

@router.put("")
def update_settings(
    updates: dict,
    admin: dict = Depends(require_general_admin),
    db: DBWrapper = Depends(get_db)
):
    for k, v in updates.items():
        val_str = json.dumps(v)
        # Upsert into system_settings
        db.execute(
            """INSERT INTO system_settings (key, value, updated_at) 
               VALUES (?, ?, CURRENT_TIMESTAMP)
               ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP""",
            (k, val_str)
        )
    db.commit()
    return {"message": "Settings updated successfully", "settings": updates}

@router.post("/backup")
def trigger_backup(
    admin: dict = Depends(require_general_admin),
    db: DBWrapper = Depends(get_db)
):
    """Create a backup of the current database file."""
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_dir = os.path.join(os.path.dirname(DEFAULT_SQLITE_PATH), "backups")
    os.makedirs(backup_dir, exist_ok=True)
    
    backup_path = os.path.join(backup_dir, f"backup_{timestamp}.db")
    
    if os.path.exists(DEFAULT_SQLITE_PATH):
        shutil.copy2(DEFAULT_SQLITE_PATH, backup_path)
        size_bytes = os.path.getsize(backup_path)
        size_str = f"{round(size_bytes / (1024 * 1024), 2)} MB"
    else:
        size_str = "0 MB"
        
    backup_time_str = datetime.now().strftime("%b %d, %Y at %I:%M %p")
    # Save lastBackupTime
    db.execute(
        """INSERT INTO system_settings (key, value, updated_at)
           VALUES ('lastBackupTime', ?, CURRENT_TIMESTAMP)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP""",
        (json.dumps(backup_time_str),)
    )
    db.commit()

    return {
        "message": "Backup created successfully",
        "backupFile": os.path.basename(backup_path),
        "backupTime": backup_time_str,
        "size": size_str
    }

@router.get("/backup/download")
def download_backup(admin: dict = Depends(require_general_admin)):
    """Download the active database backup file directly."""
    if not os.path.exists(DEFAULT_SQLITE_PATH):
        raise HTTPException(status_code=404, detail="Database file not found")
        
    return FileResponse(
        path=DEFAULT_SQLITE_PATH,
        filename=f"solvex_database_{datetime.now().strftime('%Y%m%d')}.db",
        media_type="application/octet-stream"
    )

