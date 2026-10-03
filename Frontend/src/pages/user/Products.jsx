import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  ShoppingBag, Star, CheckCircle2, ArrowRight, ShieldCheck, 
  Truck, Zap, Sparkles, Filter, ChevronRight, MessageSquare 
} from 'lucide-react';
import Swal from 'sweetalert2';
import { productService, orderService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function Products() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [purchasingId, setPurchasingId] = useState(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await productService.getAll();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (product) => {
    setPurchasingId(product.id);
    try {
      const order = await orderService.create({
        product_id: product.id,
        product_name: product.name,
        quantity: 1,
        customer_id: user?.id || 'user-1',
        customer_name: user?.name || 'Customer'
      });

      Swal.fire({
        title: 'Order Placed & Delivered!',
        html: `
          <div style="text-align: left; font-size: 14px; color: #334155; line-height: 1.6;">
            <p><strong>Order ID:</strong> <span style="font-family: monospace; color: #2563eb;">${order.id}</span></p>
            <p><strong>Product:</strong> ${product.name}</p>
            <p><strong>Total:</strong> $${product.price.toFixed(2)}</p>
            <p><strong>Status:</strong> <span style="color: #16a34a; font-weight: 600;">Delivered</span></p>
            <hr style="margin: 12px 0; border: none; border-top: 1px solid #e2e8f0;" />
            <p style="color: #64748b; font-size: 13px;">
              You have received your product. Submit your review now to test the <strong>LightGBM AI Complaint Classification & Department Routing</strong>!
            </p>
          </div>
        `,
        icon: 'success',
        showCancelButton: true,
        confirmButtonText: 'Write Product Review',
        cancelButtonText: 'Continue Browsing',
        confirmButtonColor: '#2563eb',
        cancelButtonColor: '#64748b',
      }).then((result) => {
        if (result.isConfirmed) {
          navigate(`/submit-complaint?orderId=${order.id}&productId=${product.id}&productName=${encodeURIComponent(product.name)}`);
        }
      });
    } catch (err) {
      Swal.fire('Purchase Error', err.message || 'Could not complete order', 'error');
    } finally {
      setPurchasingId(null);
    }
  };

  const categories = ['All', 'Audio', 'Accessories', 'Wearables', 'Display', 'Charging'];

  const filtered = selectedCategory === 'All'
    ? products
    : products.filter(p => p.category?.toLowerCase() === selectedCategory.toLowerCase());

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div 
        className="rounded-2xl p-6 lg:p-8 relative overflow-hidden text-white shadow-lg"
        style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)' }}
      >
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold mb-3 border border-white/20">
            <Sparkles size={13} className="text-yellow-400" />
            <span>Customer Website Flow &bull; Step 1: Browse & Purchase</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight mb-2">
            Electronics & Accessories Store
          </h1>
          <p className="text-indigo-200 text-sm leading-relaxed">
            Purchase a product below to simulate the customer journey: <span className="text-white font-medium">Browse &rarr; Purchase &rarr; Receive &rarr; Submit Review &rarr; LightGBM Classification &rarr; Department Routing</span>.
          </p>
        </div>

        <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(n => (
            <div key={n} className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(product => (
            <motion.div
              key={product.id}
              layout
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="p-6">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800">
                    {product.category}
                  </span>
                  <div className="flex items-center gap-1 text-amber-500 text-xs font-bold">
                    <Star size={14} className="fill-amber-400 text-amber-400" />
                    <span>{product.rating}</span>
                  </div>
                </div>

                <h3 className="font-bold text-slate-800 dark:text-white text-base mb-2">
                  {product.name}
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed line-clamp-3 mb-4">
                  {product.description}
                </p>

                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <span className="flex items-center gap-1">
                    <Truck size={13} className="text-emerald-500" /> Express Delivery
                  </span>
                  <span className="flex items-center gap-1">
                    <ShieldCheck size={13} className="text-indigo-500" /> 1-Year Warranty
                  </span>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50/80 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 block font-medium">Price</span>
                  <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                    ${product.price.toFixed(2)}
                  </span>
                </div>

                <button
                  onClick={() => handlePurchase(product)}
                  disabled={purchasingId === product.id}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold text-xs flex items-center gap-2 shadow-sm transition-all"
                >
                  {purchasingId === product.id ? (
                    <span>Processing...</span>
                  ) : (
                    <>
                      <ShoppingBag size={14} />
                      <span>Buy & Receive</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
