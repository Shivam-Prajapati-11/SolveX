import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, Users, MessageSquareWarning, CheckCircle, Clock, AlertTriangle, Activity, Brain, Plus, Download, Settings, List } from 'lucide-react';
import { EMPLOYEE_PERFORMANCE } from '../../utils/mockData';

const USER_GROWTH = [
  { month: 'Jan', users: 850 },
  { month: 'Feb', users: 920 },
  { month: 'Mar', users: 980 },
  { month: 'Apr', users: 1050 },
  { month: 'May', users: 1100 },
  { month: 'Jun', users: 1150 },
  { month: 'Jul', users: 1190 },
  { month: 'Aug', users: 1247 }
];

const MONTHLY_COMPLAINTS = [
  { month: 'Jan', total: 400, resolved: 240 },
  { month: 'Feb', total: 300, resolved: 139 },
  { month: 'Mar', total: 200, resolved: 180 },
  { month: 'Apr', total: 278, resolved: 190 },
  { month: 'May', total: 189, resolved: 180 },
  { month: 'Jun', total: 239, resolved: 200 },
  { month: 'Jul', total: 349, resolved: 300 },
];

const CATEGORY_DISTRIBUTION = [
  { name: 'Hardware', value: 400 },
  { name: 'Software', value: 300 },
  { name: 'Network', value: 300 },
  { name: 'Account', value: 200 },
];

const COLORS = ['#2563EB', '#7C3AED', '#EC4899', '#10B981'];

const TOP_CATEGORIES = [
  { name: 'Internet', volume: 120 },
  { name: 'Login', volume: 98 },
  { name: 'Hardware', volume: 86 },
  { name: 'Billing', volume: 65 },
  { name: 'Feature Req', volume: 45 },
];

const RECENT_ACTIVITY = [
  { id: 1, title: 'New complaint #1024', time: '5 mins ago', icon: MessageSquareWarning, color: 'text-blue-500' },
  { id: 2, title: 'Complaint #1020 resolved', time: '15 mins ago', icon: CheckCircle, color: 'text-emerald-500' },
  { id: 3, title: 'System health check passed', time: '1 hour ago', icon: Activity, color: 'text-purple-500' },
  { id: 4, title: 'New user registration', time: '2 hours ago', icon: Users, color: 'text-blue-500' },
  { id: 5, title: 'AI Model accuracy updated', time: '3 hours ago', icon: Brain, color: 'text-pink-500' },
  { id: 6, title: 'High priority alert #1015', time: '5 hours ago', icon: AlertTriangle, color: 'text-red-500' },
];

const DEFAULT_EMPLOYEES = [
  { id: 1, name: 'Alice Smith', department: 'IT Support', resolved: 145, avgTime: '2.4h', rating: 4.8 },
  { id: 2, name: 'Bob Jones', department: 'Customer Success', resolved: 120, avgTime: '3.1h', rating: 4.5 },
  { id: 3, name: 'Charlie Davis', department: 'Billing', resolved: 95, avgTime: '4.2h', rating: 4.2 },
];

const AdminDashboard = () => {
  const [currentDate, setCurrentDate] = useState('');
  
  useEffect(() => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    setCurrentDate(new Date().toLocaleDateString(undefined, options));
  }, []);

  const stats = [
    { label: 'Total Complaints', value: '2,845', trend: '+12%', trendUp: true, icon: MessageSquareWarning, color: 'from-blue-500 to-blue-600' },
    { label: 'Resolved', value: '2,130', trend: '+15%', trendUp: true, icon: CheckCircle, color: 'from-emerald-500 to-emerald-600' },
    { label: 'Pending', value: '450', trend: '-5%', trendUp: false, icon: Clock, color: 'from-amber-500 to-amber-600' },
    { label: 'In Progress', value: '265', trend: '+2%', trendUp: true, icon: Activity, color: 'from-purple-500 to-purple-600' },
    { label: 'Resolution Rate', value: '74.8%', trend: '+4%', trendUp: true, icon: TrendingUp, color: 'from-pink-500 to-pink-600' },
    { label: 'Active Users', value: '1,247', trend: '+8%', trendUp: true, icon: Users, color: 'from-indigo-500 to-indigo-600' }
  ];

  const employees = typeof EMPLOYEE_PERFORMANCE !== 'undefined' ? EMPLOYEE_PERFORMANCE : DEFAULT_EMPLOYEES;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass p-3 rounded-lg border border-[var(--border-color)]">
          <p className="font-medium text-[var(--text-primary)] mb-2">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold gradient-text bg-gradient-to-r from-blue-600 to-purple-600 inline-block text-transparent bg-clip-text">
            Welcome, Admin
          </h1>
          <p className="text-[var(--text-muted)] mt-1">{currentDate}</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn btn-primary flex items-center gap-2 px-4 py-2 rounded-lg transition-colors">
            <Download size={18} />
            Export Report
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.1 }}
            key={index}
            className="glass card-hover p-4 rounded-xl flex flex-col justify-between"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-2 rounded-lg bg-gradient-to-br ${stat.color} text-white`}>
                <stat.icon size={20} />
              </div>
              <span className={`text-xs font-medium px-2 py-1 rounded-full`}
                style={{
                  background: stat.trendUp ? 'var(--success-soft)' : 'var(--danger-soft)',
                  color: stat.trendUp ? 'var(--success)' : 'var(--danger)',
                }}
              >
                {stat.trend}
              </span>
            </div>
            <div>
              <h3 className="text-[var(--text-muted)] text-sm font-medium">{stat.label}</h3>
              <p className="text-2xl font-bold mt-1">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="glass rounded-xl p-6 lg:col-span-2"
        >
          <h3 className="text-lg font-semibold mb-6">Monthly Complaints vs Resolved</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_COMPLAINTS} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="var(--text-muted)" />
                <YAxis stroke="var(--text-muted)" />
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Area type="monotone" dataKey="total" name="Total Complaints" stroke="#7C3AED" fillOpacity={1} fill="url(#colorTotal)" />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#2563EB" fillOpacity={1} fill="url(#colorResolved)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="glass rounded-xl p-6 lg:col-span-1"
        >
          <h3 className="text-lg font-semibold mb-6">Category Distribution</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={CATEGORY_DISTRIBUTION}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {CATEGORY_DISTRIBUTION.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold mb-6">Top 5 Categories</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={TOP_CATEGORIES} layout="vertical" margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" stroke="var(--text-muted)" axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--bg-secondary)', opacity: 0.4 }} />
                <Bar dataKey="volume" fill="#2563EB" radius={[0, 4, 4, 0]}>
                  {TOP_CATEGORIES.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold mb-6">User Growth</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={USER_GROWTH}>
                <XAxis dataKey="month" stroke="var(--text-muted)" />
                <YAxis stroke="var(--text-muted)" domain={['dataMin - 100', 'dataMax + 100']} />
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="users" stroke="#EC4899" strokeWidth={3} dot={{ r: 4, fill: '#EC4899', strokeWidth: 2 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass rounded-xl p-6 flex flex-col"
        >
          <h3 className="text-lg font-semibold mb-6">System Health</h3>
          <div className="flex-1 flex flex-col justify-center space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
                <span className="text-[var(--text-secondary)]">Uptime</span>
              </div>
              <span className="font-semibold text-lg">99.9%</span>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(37,99,235,0.8)]"></div>
                <span className="text-[var(--text-secondary)]">Response Time</span>
              </div>
              <span className="font-semibold text-lg">142ms</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
                <span className="text-[var(--text-secondary)]">Error Rate</span>
              </div>
              <span className="font-semibold text-lg">0.02%</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(124,58,237,0.8)]"></div>
                <span className="text-[var(--text-secondary)]">AI Accuracy</span>
              </div>
              <span className="font-semibold text-lg">94.2%</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Bottom Section: Table & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Employee Performance Table */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass rounded-xl p-6 lg:col-span-2 overflow-hidden flex flex-col"
        >
          <h3 className="text-lg font-semibold mb-6">Employee Performance</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[var(--text-muted)] border-b border-[var(--border-color)]">
                  <th className="pb-3 font-medium">Name</th>
                  <th className="pb-3 font-medium">Department</th>
                  <th className="pb-3 font-medium">Resolved</th>
                  <th className="pb-3 font-medium">Avg Time</th>
                  <th className="pb-3 font-medium">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-[var(--bg-secondary)] transition-colors">
                    <td className="py-4 font-medium">{emp.name}</td>
                    <td className="py-4 text-[var(--text-secondary)]">{emp.department}</td>
                    <td className="py-4">
                      <div className="flex items-center gap-2">
                        <span>{emp.resolved}</span>
                        <div className="w-20 h-2 bg-[var(--bg-secondary)] rounded-full overflow-hidden hidden sm:block">
                          <div 
                            className="h-full bg-blue-500" 
                            style={{ width: `${Math.min((emp.resolved / 200) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 text-[var(--text-secondary)]">{emp.avgTime}</td>
                    <td className="py-4">
                      <div className="flex items-center gap-1">
                        <span style={{ color: 'var(--warning)' }}>★</span>
                        <span>{emp.rating}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Right Column: Quick Actions & Activity */}
        <div className="space-y-6 flex flex-col">
          {/* Quick Actions */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="grid grid-cols-2 gap-4"
          >
            <button className="glass card-hover p-4 rounded-xl flex flex-col items-center justify-center gap-2 text-[var(--text-secondary)] hover:text-blue-500 transition-colors">
              <Plus size={24} />
              <span className="text-sm font-medium text-center">Add Category</span>
            </button>
            <button className="glass card-hover p-4 rounded-xl flex flex-col items-center justify-center gap-2 text-[var(--text-secondary)] hover:text-purple-500 transition-colors">
              <Users size={24} />
              <span className="text-sm font-medium text-center">Manage Users</span>
            </button>
            <button className="glass card-hover p-4 rounded-xl flex flex-col items-center justify-center gap-2 text-[var(--text-secondary)] hover:text-emerald-500 transition-colors">
              <Settings size={24} />
              <span className="text-sm font-medium text-center">System Config</span>
            </button>
            <button className="glass card-hover p-4 rounded-xl flex flex-col items-center justify-center gap-2 text-[var(--text-secondary)] hover:text-pink-500 transition-colors">
              <List size={24} />
              <span className="text-sm font-medium text-center">All Complaints</span>
            </button>
          </motion.div>

          {/* Recent Activity Feed */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass rounded-xl p-6 flex-1"
          >
            <h3 className="text-lg font-semibold mb-6">Recent Activity</h3>
            <div className="space-y-6">
              {RECENT_ACTIVITY.map((activity, index) => (
                <div key={activity.id} className="flex gap-4 relative">
                  {index !== RECENT_ACTIVITY.length - 1 && (
                    <div className="absolute left-[11px] top-8 bottom-[-16px] w-[2px] bg-[var(--border-color)]"></div>
                  )}
                  <div className={`mt-1 bg-[var(--bg-secondary)] p-1.5 rounded-full z-10 ${activity.color}`}>
                    <activity.icon size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">{activity.title}</p>
                    <p className="text-xs text-[var(--text-muted)] mt-1">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
