const supabase = require('../config/supabase');
const { success, error } = require('../utils/response');

/**
 * GET /api/categories
 */
const getCategories = async (req, res, next) => {
  try {
    const { data: categories, error: dbError } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true });

    if (dbError) throw dbError;

    return success(res, categories);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/categories (Admin only)
 */
const createCategory = async (req, res, next) => {
  try {
    const { name, description, image_url } = req.body;

    if (!name || name.trim().length < 2) {
      return error(res, 'Category name is required and must be at least 2 characters.', 400);
    }

    const { data: category, error: dbError } = await supabase
      .from('categories')
      .insert({
        name: name.trim(),
        description: description || null,
        image_url: image_url || null,
      })
      .select()
      .single();

    if (dbError) {
      if (dbError.code === '23505') {
        return error(res, 'A category with this name already exists.', 409);
      }
      throw dbError;
    }

    return success(res, category, 'Category created successfully.', 201);
  } catch (err) {
    next(err);
  }
};

module.exports = { getCategories, createCategory };
