const supabase = require('../config/supabase');
const { success, error } = require('../utils/response');

/**
 * GET /api/products
 * Supports: search, category, minPrice, maxPrice, minRating, sort, page, limit
 */
const getProducts = async (req, res, next) => {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      minRating,
      sort = 'newest',
      page = 1,
      limit = 12,
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = supabase
      .from('products')
      .select('*, categories(name)', { count: 'exact' });

    // Search by name or description
    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }

    // Filter by category
    if (category) {
      query = query.eq('category_id', parseInt(category));
    }

    // Price range
    if (minPrice) query = query.gte('price', parseFloat(minPrice));
    if (maxPrice) query = query.lte('price', parseFloat(maxPrice));

    // Minimum rating
    if (minRating) query = query.gte('rating', parseFloat(minRating));

    // Sorting
    switch (sort) {
      case 'price_asc':
        query = query.order('price', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('price', { ascending: false });
        break;
      case 'rating':
        query = query.order('rating', { ascending: false });
        break;
      case 'newest':
      default:
        query = query.order('created_at', { ascending: false });
        break;
    }

    // Pagination
    query = query.range(offset, offset + parseInt(limit) - 1);

    const { data: products, error: dbError, count } = await query;

    if (dbError) throw dbError;

    return success(res, {
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        pages: Math.ceil(count / parseInt(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/products/:id
 */
const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data: product, error: dbError } = await supabase
      .from('products')
      .select('*, categories(name)')
      .eq('id', parseInt(id))
      .single();

    if (dbError || !product) {
      return error(res, 'Product not found.', 404);
    }

    return success(res, product);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/products (Admin only)
 */
const createProduct = async (req, res, next) => {
  try {
    const { category_id, name, description, price, discount_price, stock, image_url } = req.body;

    const { data: product, error: dbError } = await supabase
      .from('products')
      .insert({
        category_id,
        name,
        description: description || null,
        price,
        discount_price: discount_price || null,
        stock: stock || 0,
        image_url: image_url || null,
      })
      .select('*, categories(name)')
      .single();

    if (dbError) throw dbError;

    return success(res, product, 'Product created successfully.', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/products/:id (Admin only)
 */
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { category_id, name, description, price, discount_price, stock, image_url } = req.body;

    const updates = {};
    if (category_id !== undefined) updates.category_id = category_id;
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (price !== undefined) updates.price = price;
    if (discount_price !== undefined) updates.discount_price = discount_price;
    if (stock !== undefined) updates.stock = stock;
    if (image_url !== undefined) updates.image_url = image_url;

    const { data: product, error: dbError } = await supabase
      .from('products')
      .update(updates)
      .eq('id', parseInt(id))
      .select('*, categories(name)')
      .single();

    if (dbError) throw dbError;

    if (!product) {
      return error(res, 'Product not found.', 404);
    }

    return success(res, product, 'Product updated successfully.');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/products/:id (Admin only)
 */
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { error: dbError } = await supabase
      .from('products')
      .delete()
      .eq('id', parseInt(id));

    if (dbError) throw dbError;

    return success(res, null, 'Product deleted successfully.');
  } catch (err) {
    next(err);
  }
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
