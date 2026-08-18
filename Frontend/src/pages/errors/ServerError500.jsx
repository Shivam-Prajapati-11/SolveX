import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, RefreshCw, Server } from 'lucide-react';

export default function ServerError500() {
  const navigate = useNavigate();
  
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="glass max-w-lg w-full p-10 rounded-3xl border border-[var(--glass-border)] text-center shadow-2xl relative overflow-hidden"
      >
        <motion.div
          animate={{ y: [0, -15, 0] }}
          transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
          className="flex justify-center mb-6"
        >
          <Server className="w-28 h-28 text-purple-500 opacity-80 drop-shadow-lg" />
        </motion.div>
        
        <h1 className="text-8xl font-black mb-2 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
          500
        </h1>
        <h2 className="text-3xl font-bold mb-4">Internal Server Error</h2>
        <p className="text-[var(--text-secondary)] mb-10 text-lg leading-relaxed">
          Oops, something went wrong on our end. Our engineers have been notified and are working to resolve the issue. Please try again later.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button 
            onClick={() => window.location.reload()}
            className="btn btn-secondary flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-[var(--border-color)] hover:bg-[var(--bg-secondary)] transition-colors font-medium"
          >
            <RefreshCw className="w-5 h-5" />
            Refresh Page
          </button>
          <Link 
            to="/"
            className="btn btn-primary flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-purple-700 text-white hover:from-purple-700 hover:to-purple-800 transition-colors font-medium shadow-lg shadow-purple-500/30"
          >
            <Home className="w-5 h-5" />
            Go Home
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
