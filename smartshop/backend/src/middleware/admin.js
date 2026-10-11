const { error } = require('../utils/response');
const supabase = require('../config/supabase');

/**
 * Base Admin role authorization middleware
 * Verifies that the JWT session role is ADMIN and validates against database record.
 * Admin privileges are NEVER granted based on frontend state.
 */
const admin = async (req, res, next) => {
  if (!req.user) {
    return error(res, 'Access denied. Authentication required.', 401);
  }

  // 1. Verify that the active JWT session role is ADMIN
  if (req.user.role !== 'ADMIN') {
    return error(res, 'Access denied. Admin privileges required.', 403);
  }

  // 2. Server-side database verification: double-check current role in database
  try {
    const { data: user, error: dbErr } = await supabase
      .from('users')
      .select('id, email, role, admin_type, team, department')
      .eq('id', req.user.id)
      .maybeSingle();

    if (dbErr || !user || user.role !== 'ADMIN') {
      return error(res, 'Access denied. Database verification failed: Not an administrator.', 403);
    }

    req.adminUser = user;
    next();
  } catch (err) {
    console.error('Error verifying admin in database:', err);
    return error(res, 'Internal error verifying administrator permissions.', 500);
  }
};

/**
 * General Admin authorization middleware
 * Verifies that the logged in admin is a General Admin (full access across all teams, users, settings).
 * Non-General Admins (e.g., QA Team Admin) are rejected with 403 Forbidden.
 */
const requireGeneralAdmin = async (req, res, next) => {
  if (!req.user) {
    return error(res, 'Access denied. Authentication required.', 401);
  }

  if (req.user.role !== 'ADMIN') {
    return error(res, 'Access denied. Admin privileges required.', 403);
  }

  try {
    const { data: user, error: dbErr } = await supabase
      .from('users')
      .select('id, email, role, admin_type, team, department')
      .eq('id', req.user.id)
      .maybeSingle();

    if (dbErr || !user || user.role !== 'ADMIN') {
      return error(res, 'Access denied. Database verification failed: Not an administrator.', 403);
    }

    const adminType = user.admin_type || (user.email === 'admin@example.com' ? 'GENERAL_ADMIN' : 'QA_TEAM_ADMIN');
    if (adminType !== 'GENERAL_ADMIN' && user.email !== 'admin@example.com') {
      return error(res, 'Access denied. General Admin privileges required.', 403);
    }

    req.adminUser = user;
    next();
  } catch (err) {
    console.error('Error verifying General Admin in database:', err);
    return error(res, 'Internal error verifying administrator permissions.', 500);
  }
};

/**
 * Team-scoped Admin authorization middleware
 * Grants access to:
 * 1. General Admin (has access to all teams)
 * 2. Team Admins assigned to the specified team
 */
const requireTeamAdmin = (teamName) => async (req, res, next) => {
  if (!req.user) {
    return error(res, 'Access denied. Authentication required.', 401);
  }

  if (req.user.role !== 'ADMIN') {
    return error(res, 'Access denied. Admin privileges required.', 403);
  }

  try {
    const { data: user, error: dbErr } = await supabase
      .from('users')
      .select('id, email, role, admin_type, team, department')
      .eq('id', req.user.id)
      .maybeSingle();

    if (dbErr || !user || user.role !== 'ADMIN') {
      return error(res, 'Access denied. Database verification failed: Not an administrator.', 403);
    }

    const adminType = user.admin_type || (user.email === 'admin@example.com' ? 'GENERAL_ADMIN' : 'QA_TEAM_ADMIN');
    if (adminType === 'GENERAL_ADMIN' || user.email === 'admin@example.com') {
      req.adminUser = user;
      return next();
    }

    const userTeam = (user.team || user.department || '').toLowerCase().trim();
    const targetTeam = (teamName || '').toLowerCase().trim();

    if (userTeam === targetTeam || (targetTeam === 'qa team' && userTeam.includes('qa'))) {
      req.adminUser = user;
      return next();
    }

    return error(res, `Access denied. Restricted to ${teamName} administrators.`, 403);
  } catch (err) {
    console.error('Error verifying team admin in database:', err);
    return error(res, 'Internal error verifying administrator permissions.', 500);
  }
};

module.exports = { admin, requireGeneralAdmin, requireTeamAdmin };
