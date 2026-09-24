import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import { Download, Printer, Calendar, FileText, ChevronDown } from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const monthlyData = [
  { name: 'Jan', total: 45, resolved: 30 },
  { name: 'Feb', total: 52, resolved: 40 },
  { name: 'Mar', total: 38, resolved: 35 },
  { name: 'Apr', total: 65, resolved: 50 },
  { name: 'May', total: 48, resolved: 42 },
  { name: 'Jun', total: 55, resolved: 48 },
];

const categoryData = [
  { name: 'Battery Issue', count: 0 },
  { name: 'Charging Issue', count: 0 },
  { name: 'Power Issue', count: 0 },
  { name: 'Performance Issue', count: 0 },
  { name: 'Connectivity Issue', count: 0 },
  { name: 'Software Issue', count: 0 },
  { name: 'Display Issue', count: 0 },
  { name: 'Audio Issue', count: 0 },
  { name: 'Physical Damage', count: 0 },
  { name: 'Defective Product', count: 0 },
  { name: 'Build Quality Issue', count: 0 },
  { name: 'Product Quality Issue', count: 0 },
  { name: 'Packaging Issue', count: 0 },
  { name: 'Delivery Issue', count: 0 },
  { name: 'Wrong Product', count: 0 },
  { name: 'Missing Item', count: 0 },
  { name: 'Compatibility Issue', count: 0 },
  { name: 'Feature Issue', count: 0 },
  { name: 'Product Information Issue', count: 0 },
  { name: 'Return/Refund Issue', count: 0 },
  { name: 'Warranty/Service Issue', count: 0 },
  { name: 'Irrelevant or Unclear', count: 0 },
];

const priorityData = [
  { name: 'High', value: 45 },
  { name: 'Medium', value: 130 },
  { name: 'Low', value: 85 },
];

const Reports = () => {
  const [dateRange, setDateRange] = useState({ from: '', to: '' });

  const handleExport = (type) => {
    // Mock export
    alert(`Exporting report as ${type}...`);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Analytics & Reports</h1>
        
        <div className="flex flex-wrap gap-3 items-center bg-[var(--glass-bg)] p-2 rounded-lg border border-[var(--glass-border)]">
          <div className="flex items-center gap-2 px-2">
            <Calendar size={16} className="text-[var(--text-muted)]" />
            <input type="date" className="bg-transparent text-sm text-[var(--text-secondary)] border-none outline-none" />
            <span className="text-[var(--text-muted)]">-</span>
            <input type="date" className="bg-transparent text-sm text-[var(--text-secondary)] border-none outline-none" />
          </div>
          
          <div className="w-px h-6 bg-[var(--border-color)] hidden md:block"></div>
          
          <button onClick={() => handleExport('PDF')} className="btn btn-secondary text-sm flex items-center gap-2 py-1.5 px-3">
            <FileText size={14} /> PDF
          </button>
          <button onClick={() => handleExport('Excel')} className="btn btn-secondary text-sm flex items-center gap-2 py-1.5 px-3">
            <Download size={14} /> Excel
          </button>
          <button onClick={() => window.print()} className="btn btn-secondary text-sm flex items-center gap-2 py-1.5 px-3">
            <Printer size={14} /> Print
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Complaints', value: '260', trend: '+12%', color: 'blue' },
          { label: 'Resolution Rate', value: '85%', trend: '+5%', color: 'green' },
          { label: 'Avg Resolution Time', value: '2.4 days', trend: '-1.2 days', color: 'yellow' },
          { label: 'Pending Overdue', value: '14', trend: '-3', color: 'red' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass p-5 rounded-xl border border-[var(--glass-border)]"
          >
            <p className="text-sm text-[var(--text-muted)] mb-1">{stat.label}</p>
            <div className="flex items-end justify-between">
              <h3 className="text-2xl font-bold text-[var(--text-primary)]">{stat.value}</h3>
              <span className={`text-xs font-medium ${stat.trend.startsWith('+') ? 'text-green-400' : 'text-red-400'}`}>
                {stat.trend}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Trend Area Chart */}
        <div className="glass p-5 rounded-xl border border-[var(--glass-border)] min-h-[350px]">
          <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-6">Complaint Trends</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
              <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <RechartsTooltip 
                contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderRadius: '8px' }}
                itemStyle={{ color: 'var(--text-primary)' }}
              />
              <Area type="monotone" dataKey="total" stroke="#3b82f6" fillOpacity={1} fill="url(#colorTotal)" />
              <Area type="monotone" dataKey="resolved" stroke="#10b981" fillOpacity={1} fill="url(#colorResolved)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Priority Pie Chart & Resolution Line Chart */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass p-5 rounded-xl border border-[var(--glass-border)] flex flex-col">
            <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">Priority Split</h3>
            <div className="flex-1 min-h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={priorityData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                    {priorityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: 'none', borderRadius: '8px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 mt-2">
              {priorityData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index] }}></span>
                  {entry.name}
                </div>
              ))}
            </div>
          </div>

          <div className="glass p-5 rounded-xl border border-[var(--glass-border)]">
             <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-6">Resolution Rate</h3>
             <ResponsiveContainer width="100%" height={200}>
              <LineChart data={monthlyData} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                <RechartsTooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: 'none', borderRadius: '8px' }} />
                <Line type="monotone" dataKey="resolved" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4, fill: '#8b5cf6' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Bar Chart */}
        <div className="glass p-5 rounded-xl border border-[var(--glass-border)] lg:col-span-2 min-h-[300px]">
          <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-6">Complaints by Category</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={categoryData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" horizontal={false} />
              <XAxis type="number" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
              <RechartsTooltip cursor={{fill: 'var(--bg-secondary)', opacity: 0.4}} contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: 'none', borderRadius: '8px' }} />
              <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>
    </div>
  );
};

export default Reports;
