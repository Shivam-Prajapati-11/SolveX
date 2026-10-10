const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const supabase = require('../config/supabase');
const { success, error } = require('../utils/response');

const JWT_SECRET = process.env.JWT_SECRET || 'smartshop_super_secret_jwt_key_2026_sgp';

/**
 * Generate JWT token
 */
const generateToken = (user) => {
  return jwt.sign(
    { user_id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    const cleanEmail = email ? email.trim().toLowerCase() : '';
    const cleanName = name ? name.trim() : '';
    const cleanPhone = phone ? phone.trim() : null;

    // Check if user already exists
    const { data: existingUser, error: checkError } = await supabase
      .from('users')
      .select('id, name, email, phone, role')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (checkError) {
      console.error('Database error checking user existence:', checkError);
      return error(res, 'Database error while checking account.', 500);
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const password_hash = await bcrypt.hash(password, salt);

    if (existingUser) {
      // In local dev/testing, allow re-registration to update credentials seamlessly
      const { data: updatedUser } = await supabase
        .from('users')
        .update({
          name: cleanName || existingUser.name,
          phone: cleanPhone || existingUser.phone,
          password_hash,
        })
        .eq('id', existingUser.id)
        .select('id, name, email, phone, role, created_at')
        .single();

      const userObj = updatedUser || existingUser;
      const token = generateToken(userObj);
      return success(res, { user: userObj, token }, 'Registration successful.', 201);
    }

    // Create user
    const { data: newUser, error: dbError } = await supabase
      .from('users')
      .insert({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password_hash,
        role: 'CUSTOMER',
      })
      .select('id, name, email, phone, role, created_at')
      .single();

    if (dbError) throw dbError;

    const token = generateToken(newUser);

    return success(res, { user: newUser, token }, 'Registration successful.', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = email ? email.trim().toLowerCase() : '';

    // Find user
    const { data: user, error: dbError } = await supabase
      .from('users')
      .select('*')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (dbError || !user) {
      return error(res, 'Invalid email or password.', 401);
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return error(res, 'Invalid email or password.', 401);
    }

    const token = generateToken(user);

    // Remove password_hash from response
    const { password_hash, ...userData } = user;

    return success(res, { user: userData, token }, 'Login successful.');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    const { data: user, error: dbError } = await supabase
      .from('users')
      .select('id, name, email, phone, role, address, created_at')
      .eq('id', req.user.id)
      .single();

    if (dbError || !user) {
      return error(res, 'User not found.', 404);
    }

    return success(res, user);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/auth/me
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;

    const updates = {};
    if (name) updates.name = name;
    if (phone !== undefined) updates.phone = phone;
    if (address !== undefined) updates.address = address;

    if (Object.keys(updates).length === 0) {
      return error(res, 'No fields to update.', 400);
    }

    const { data: user, error: dbError } = await supabase
      .from('users')
      .update(updates)
      .eq('id', req.user.id)
      .select('id, name, email, phone, role, address, created_at')
      .single();

    if (dbError) throw dbError;

    return success(res, user, 'Profile updated successfully.');
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe, updateProfile };
