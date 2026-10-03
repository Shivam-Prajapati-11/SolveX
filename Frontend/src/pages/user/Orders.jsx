import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  PackageCheck, ShoppingBag, ArrowRight, MessageSquare, 
  Clock, CheckCircle2, ChevronRight, AlertCircle, Sparkles 
} from 'lucide-react';
import { orderService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function Orders() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await orderService.getAll(user?.id || 'user-1');
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">
            <PackageCheck size={16} />
            <span>Customer Website Flow &bull; Step 2: Order Delivered</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            My Purchased Orders
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
            Select any delivered order below to write a review. The LightGBM classifier will analyze the text and route it to the proper department.
          </p>
        </div>

        <button
          onClick={() => navigate('/products')}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-2 shadow-sm transition-all whitespace-nowrap self-start sm:self-auto"
        >
          <ShoppingBag size={14} />
          <span>Browse Products</span>
        </button>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(n => (
            <div key={n} className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-8">
          <ShoppingBag size={48} className="mx-auto text-slate-400 mb-3" />
          <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200">No Orders Yet</h3>
          <p className="text-slate-500 text-xs max-w-sm mx-auto mt-1 mb-6">
            Browse our electronics catalog and place an order to test review classification.
          </p>
          <button
            onClick={() => navigate('/products')}
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-xs inline-flex items-center gap-2 shadow-sm"
          >
            <span>Go to Store</span>
            <ArrowRight size={14} />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0 border border-blue-100 dark:border-blue-800">
                  <PackageCheck size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded">
                      {order.id}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 px-2 py-0.5 rounded-full">
                      <CheckCircle2 size={11} /> Delivered
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-base">
                    {order.product_name}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                    <span>Qty: {order.quantity || 1}</span>
                    <span>&bull;</span>
                    <span>Total: ${(order.total_amount || 0).toFixed(2)}</span>
                    <span>&bull;</span>
                    <span>{order.created_at ? new Date(order.created_at).toLocaleDateString() : 'Recent'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto w-full sm:w-auto">
                <button
                  onClick={() => navigate(`/submit-complaint?orderId=${order.id}&productId=${order.product_id}&productName=${encodeURIComponent(order.product_name)}`)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <MessageSquare size={14} />
                  <span>Submit Review / Complaint</span>
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
