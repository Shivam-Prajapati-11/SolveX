import React from 'react';
import { motion } from 'framer-motion';
import { WifiOff, RefreshCw } from 'lucide-react';

export default function Offline() {
  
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
          <WifiOff className="w-28 h-28 text-gray-500 opacity-80 drop-shadow-lg" />
        </motion.div>
        
        <h1 className="text-4xl font-black mb-4 bg-gradient-to-r from-gray-500 to-gray-700 bg-clip-text text-transparent">
          No Internet Connection
        </h1>
        <p className="text-[var(--text-secondary)] mb-10 text-lg leading-relaxed">
          It looks like you're offline. Please check your internet connection and try again to continue using the application.
        </p>
        
        <div className="flex justify-center">
          <button 
            onClick={() => window.location.reload()}
            className="btn btn-primary flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800 transition-colors font-medium shadow-lg shadow-blue-500/30"
          >
            <RefreshCw className="w-5 h-5" />
            Retry Connection
          </button>
        </div>
      </motion.div>
    </div>
  );
}
