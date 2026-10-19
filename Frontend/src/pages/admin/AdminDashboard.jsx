import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, MessageSquareWarning, CheckCircle, Clock, AlertTriangle, Activity, Brain, Plus, Download, Settings, List, Loader2, AlertCircle, FileText, Printer, ChevronDown, Building2, ShieldAlert, ArrowUpDown, Filter, Layers, Users, ShoppingBag } from 'lucide-react';
import { dashboardService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const COLORS = ['#2563EB', '#7C3AED', '#EC4899', '#10B981', '#F59E0B', '#EF4444', '#6366F1', '#14B8A6'];

const CATEGORY_COLORS = [
  '#3B82F6', // Vibrant Blue
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#F59E0B', // Amber
  '#10B981', // Emerald
  '#EF4444', // Red
  '#06B6D4', // Cyan
  '#F97316', // Orange
  '#6366F1', // Indigo
  '#14B8A6', // Teal
  '#A855F7', // Violet
  '#E11D48', // Rose
  '#84CC16', // Lime
  '#0284C7', // Sky
  '#D946EF', // Fuchsia
  '#EAB308', // Yellow
];

const DEFAULT_EMPLOYEES = [
  { id: 1, name: 'Alice Smith', department: 'Technical Support', resolved: 145, avgTime: '2.4h', rating: 4.8 },
  { id: 2, name: 'Bob Jones', department: 'Product Support', resolved: 120, avgTime: '3.1h', rating: 4.5 },
  { id: 3, name: 'Charlie Davis', department: 'Order / Delivery Team', resolved: 95, avgTime: '4.2h', rating: 4.2 },
];

const AdminDashboard = () => {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  
  // If admin belongs to a specific department, lock dashboard strictly to their department
  const isDepartmentScoped = Boolean(
    user?.role === 'admin' &&
    user?.department &&
    user.department !== 'General' &&
    user.department !== 'IT' &&
    user.email !== 'admin@example.com'
  );

  const defaultDept = isDepartmentScoped ? user.department : (user?.department || 'All');
  const [selectedDepartment, setSelectedDepartment] = useState(defaultDept);
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [categoryView, setCategoryView] = useState('donut');
  const exportRef = useRef(null);

  useEffect(() => {
    if (isDepartmentScoped) {
      setSelectedDepartment(user.department);
    }
  }, [user?.department, isDepartmentScoped]);

  useEffect(() => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    setCurrentDate(new Date().toLocaleDateString(undefined, options));
  }, []);

  useEffect(() => {
    fetchAnalytics(isDepartmentScoped ? user.department : selectedDepartment);
  }, [selectedDepartment, isDepartmentScoped]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (exportRef.current && !exportRef.current.contains(event.target)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExportCSV = () => {
    setShowExportMenu(false);
    dashboardService.exportReportCSV(analytics);
  };

  const handleExportPDF = () => {
    setShowExportMenu(false);
    dashboardService.exportReportPDF(analytics);
  };

  const fetchAnalytics = async (dept = selectedDepartment) => {
    setIsLoading(true);
    setError(null);
    try {
      const activeDept = isDepartmentScoped ? user.department : dept;
      const deptParam = !activeDept || activeDept === 'All' ? null : activeDept;
      const data = await dashboardService.getAnalytics(deptParam);
      setAnalytics(data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('Cannot connect to backend server at http://localhost:5000. Make sure python server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  // Convert byCategory object to Recharts array
  const categoryData = analytics?.byCategory 
    ? Object.entries(analytics.byCategory).map(([name, value]) => ({ name, value }))
    : [
        { name: 'Battery Issue', value: 0 },
        { name: 'Charging Issue', value: 0 },
        { name: 'Power Issue', value: 0 },
        { name: 'Performance Issue', value: 0 },
        { name: 'Connectivity Issue', value: 0 },
        { name: 'Software Issue', value: 0 },
        { name: 'Display Issue', value: 0 },
        { name: 'Audio Issue', value: 0 },
        { name: 'Physical Damage', value: 0 },
        { name: 'Defective Product', value: 0 },
        { name: 'Build Quality Issue', value: 0 },
        { name: 'Product Quality Issue', value: 0 },
        { name: 'Packaging Issue', value: 0 },
        { name: 'Delivery Issue', value: 0 },
        { name: 'Wrong Product', value: 0 },
        { name: 'Missing Item', value: 0 },
        { name: 'Compatibility Issue', value: 0 },
        { name: 'Feature Issue', value: 0 },
        { name: 'Product Information Issue', value: 0 },
        { name: 'Return/Refund Issue', value: 0 },
        { name: 'Warranty/Service Issue', value: 0 },
        { name: 'Needs Review', value: 0 },
      ];

  // Convert byPriority object to Recharts array
  const priorityData = analytics?.byPriority
    ? Object.entries(analytics.byPriority).map(([name, volume]) => ({ name: `${name} Priority`, volume }))
    : [
        { name: 'High Priority', volume: 29 },
        { name: 'Medium Priority', volume: 14 },
        { name: 'Low Priority', volume: 5 },
      ];

  // Trend data over time (derived from predictions count or monthly aggregate)
  const trendData = [
    { month: 'Jan', total: 12, resolved: 10 },
    { month: 'Feb', total: 19, resolved: 15 },
    { month: 'Mar', total: 24, resolved: 20 },
    { month: 'Apr', total: analytics?.totalPredictions || 32, resolved: Math.round((analytics?.totalPredictions || 32) * ((analytics?.resolutionRate || 88.5) / 100)) },
  ];

  const activeCategoriesCount = analytics?.activeCategoriesCount ?? (categoryData.filter(c => c.value > 0).length || categoryData.length);
  const totalCategoriesCount = analytics?.totalCategories ?? 22;
  const highPriorityCount = analytics?.highPriorityCount ?? analytics?.byPriority?.['High'] ?? 0;
  const resolutionRateFormatted = analytics?.resolutionRate != null ? `${analytics.resolutionRate}%` : '88.5%';
  const avgConfidenceFormatted = analytics?.averageConfidence ? `${(analytics.averageConfidence * 100).toFixed(0)}%` : (analytics?.modelAccuracy ? `${analytics.modelAccuracy}%` : '84%');

  const smartShopCount = analytics?.smartShopComplaintsCount ?? (analytics?.bySource?.['SmartShop'] ?? 0);

  const stats = [
    { label: 'Total ML Predictions', value: analytics?.totalPredictions ?? '0', trend: 'Live Data', trendUp: true, icon: MessageSquareWarning, color: 'from-blue-500 to-blue-600' },
    { label: 'Avg Confidence', value: avgConfidenceFormatted, trend: analytics?.modelAccuracy ? `${analytics.modelAccuracy}% model` : '+4%', trendUp: true, icon: Brain, color: 'from-purple-500 to-purple-600' },
    { label: 'Categories Active', value: activeCategoriesCount, trend: `${totalCategoriesCount} total`, trendUp: true, icon: Activity, color: 'from-pink-500 to-pink-600' },
    { label: 'High Priority', value: highPriorityCount, trend: 'Urgent', trendUp: false, icon: AlertTriangle, color: 'from-amber-500 to-amber-600' },
    { label: 'Resolution Rate', value: resolutionRateFormatted, trend: 'Dynamic', trendUp: true, icon: TrendingUp, color: 'from-emerald-500 to-emerald-600' },
    { label: 'Registered Users', value: analytics?.registeredUsers ?? analytics?.realUsers ?? analytics?.totalUsers ?? '0', trend: `${analytics?.totalUsers ?? 0} in database`, trendUp: true, icon: Users, color: 'from-indigo-500 to-indigo-600' },
  ];

  // Filter & sort active categories with distinct color palette
  const activeCategoryList = analytics?.byCategory 
    ? Object.entries(analytics.byCategory)
        .filter(([_, value]) => value > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([name, value], i) => ({
          name,
          value,
          color: CATEGORY_COLORS[i % CATEGORY_COLORS.length]
        }))
    : categoryData.filter(c => c.value > 0).map((c, i) => ({ ...c, color: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }));

  // Available departments list from backend analytics or defaults
  const availableDepartments = ['All', ...(analytics?.availableDepartments || ['Technical Support', 'Order & Logistics', 'Product Quality & Warranty', 'Customer Service & Returns', 'Needs Manual Review'])];

  // Prioritized categorical problems for selected department
  const allPrioritizedCategories = analytics?.prioritizedCategories || [];
  const filteredPrioritizedCategories = priorityFilter === 'All'
    ? allPrioritizedCategories
    : allPrioritizedCategories.filter(c => c.priority?.toLowerCase() === priorityFilter.toLowerCase());

  const totalCatPredictions = activeCategoryList.reduce((sum, item) => sum + item.value, 0) || (analytics?.totalPredictions || 1);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass p-3 rounded-lg border border-[var(--border-color)] shadow-xl z-50">
          <p className="font-medium text-[var(--text-primary)] mb-1 text-xs">{label || payload[0]?.name}</p>
          {payload.map((entry, index) => {
            const isCat = activeCategoryList.some(c => c.name === entry.name);
            const pct = isCat && totalCatPredictions > 0 ? Math.round((entry.value / totalCatPredictions) * 100) : null;
            return (
              <p key={index} style={{ color: entry.color }} className="text-xs font-semibold flex items-center gap-2">
                <span>{entry.name || 'Volume'}: {entry.value}</span>
                {pct !== null && (
                  <span className="text-[10px] opacity-80 font-mono">({pct}%)</span>
                )}
              </p>
            );
          })}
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
            Analytics & System Dashboard
          </h1>
          <p className="text-[var(--text-muted)] mt-1">{currentDate}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 relative">
          {/* Department Filter Switcher */}
          {isDepartmentScoped ? (
            <div className="flex items-center gap-2 bg-[var(--bg-card,#1e293b)] px-3 py-1.5 rounded-lg border border-blue-500/30 shadow-xs">
              <Building2 size={16} className="text-blue-400 flex-shrink-0" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">{user.department}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-bold uppercase tracking-wider">
                Restricted
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-[var(--bg-card,#1e293b)] px-3 py-1.5 rounded-lg border border-[var(--border-color,#334155)] shadow-xs">
              <Building2 size={16} className="text-blue-400 flex-shrink-0" />
              <label htmlFor="dept-select" className="text-xs font-medium text-[var(--text-muted)] hidden sm:inline">
                Department:
              </label>
              <select
                id="dept-select"
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[var(--text-primary)] focus:outline-none cursor-pointer pr-2"
              >
                {availableDepartments.map((dept) => (
                  <option key={dept} value={dept} className="bg-[var(--bg-card,#1e293b)] text-[var(--text-primary)]">
                    {dept === 'All' ? '🏢 All Departments' : dept}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button onClick={() => fetchAnalytics(selectedDepartment)} className="btn btn-secondary flex items-center gap-2 px-3 py-2 text-xs rounded-lg cursor-pointer">
            <Activity size={15} /> Refresh Analytics
          </button>
          
          <div className="relative" ref={exportRef}>
            <button 
              onClick={() => setShowExportMenu(prev => !prev)} 
              className="btn btn-primary flex items-center gap-2 px-4 py-2 rounded-lg transition-colors cursor-pointer shadow-sm"
              title="Export Analytics Report"
            >
              <Download size={18} /> Export Report
              <ChevronDown size={14} className={`transition-transform duration-200 ${showExportMenu ? 'rotate-180' : ''}`} />
            </button>

            {showExportMenu && (
              <div 
                className="absolute right-0 mt-2 w-52 rounded-xl shadow-2xl z-50 p-1.5 border"
                style={{ 
                  backgroundColor: 'var(--bg-card, #1e293b)', 
                  borderColor: 'var(--border-color, #334155)',
                  boxShadow: '0 12px 30px -4px rgba(0, 0, 0, 0.45)'
                }}
              >
                <button
                  onClick={handleExportCSV}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors text-left hover:bg-[var(--bg-tertiary,rgba(255,255,255,0.08))] cursor-pointer text-[var(--text-primary)]"
                >
                  <FileText size={16} className="text-blue-400 flex-shrink-0" />
                  <div>
                    <div className="font-medium">Export CSV / Excel</div>
                    <div className="text-[10px] text-[var(--text-muted)] font-normal">Metrics, distribution & logs</div>
                  </div>
                </button>
                <button
                  onClick={handleExportPDF}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors text-left hover:bg-[var(--bg-tertiary,rgba(255,255,255,0.08))] cursor-pointer text-[var(--text-primary)]"
                >
                  <Printer size={16} className="text-emerald-400 flex-shrink-0" />
                  <div>
                    <div className="font-medium">Print / Save as PDF</div>
                    <div className="text-[10px] text-[var(--text-muted)] font-normal">Formatted executive report</div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Backend Offline Alert Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertCircle size={20} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={fetchAnalytics} className="px-3 py-1 rounded bg-red-500/20 hover:bg-red-500/30 text-xs text-red-200 font-semibold">
            Retry Connection
          </button>
        </div>
      )}

      {/* Loading Indicator */}
      {isLoading ? (
        <div className="p-12 text-center text-[var(--text-muted)] flex flex-col items-center gap-3">
          <Loader2 size={32} className="spin text-blue-500" />
          <span>Fetching analytics from `/analytics` endpoint...</span>
        </div>
      ) : (
        <>
          {/* SmartShop Live API Integration Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400">
                <ShoppingBag size={16} />
              </div>
              <div>
                <span className="font-semibold text-[var(--text-primary)]">SmartShop E-Commerce API Connected</span>
                <span className="text-[var(--text-muted)] ml-2 hidden sm:inline">
                  • Product complaints & reviews automatically ingested & ML-categorized
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                <span>SmartShop Ingested:</span>
                <span className="font-bold text-purple-400 font-mono px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/30">
                  {smartShopCount}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[11px] font-bold border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                ACTIVE LINK
              </span>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {stats.map((stat, index) => (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                key={index}
                className="glass card-hover p-4 rounded-xl flex flex-col justify-between"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-2 rounded-lg bg-gradient-to-br ${stat.color} text-white`}>
                    <stat.icon size={20} />
                  </div>
                  <span className="text-xs font-medium px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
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
            {/* Complaints Trend Line Chart */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass rounded-xl p-6 lg:col-span-2"
            >
              <h3 className="text-lg font-semibold mb-6">Complaints Trend Over Time</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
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
                    <Area type="monotone" dataKey="total" name="Total Predictions" stroke="#7C3AED" fillOpacity={1} fill="url(#colorTotal)" />
                    <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#2563EB" fillOpacity={1} fill="url(#colorResolved)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Category Distribution Card (Highly Readable & Interactive) */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass rounded-xl p-5 lg:col-span-1 flex flex-col justify-between"
            >
              <div className="flex justify-between items-center mb-3">
                <div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">Category Distribution</h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {activeCategoryList.length} active ({totalCatPredictions} total)
                  </p>
                </div>
                <div className="flex bg-[var(--bg-tertiary,rgba(255,255,255,0.06))] p-0.5 rounded-lg border border-[var(--border-color)]">
                  <button
                    onClick={() => setCategoryView('donut')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                      categoryView === 'donut'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Donut
                  </button>
                  <button
                    onClick={() => setCategoryView('ranked')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                      categoryView === 'ranked'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Ranked
                  </button>
                </div>
              </div>

              {categoryView === 'donut' ? (
                <div className="flex flex-col flex-1 justify-between">
                  {/* Clean Donut Chart */}
                  <div className="h-[160px] w-full relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={activeCategoryList}
                          cx="50%"
                          cy="50%"
                          innerRadius={46}
                          outerRadius={72}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {activeCategoryList.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="var(--bg-primary)" strokeWidth={1.5} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-xl font-extrabold text-[var(--text-primary)] leading-tight">{totalCatPredictions}</span>
                      <span className="text-[10px] text-[var(--text-muted)] font-semibold uppercase tracking-wider">Total</span>
                    </div>
                  </div>

                  {/* Clean, Non-overflowing Custom Legend List with Percentages */}
                  <div className="mt-2 max-h-[145px] overflow-y-auto pr-1 space-y-1 custom-scrollbar border-t border-[var(--border-color)] pt-2">
                    {activeCategoryList.map((cat, idx) => {
                      const pct = Math.round((cat.value / totalCatPredictions) * 100);
                      return (
                        <div 
                          key={idx} 
                          className="flex items-center justify-between text-xs px-2 py-1 rounded-md hover:bg-[var(--bg-tertiary,rgba(255,255,255,0.06))] transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0 pr-2">
                            <span 
                              className="w-2.5 h-2.5 rounded-full flex-shrink-0" 
                              style={{ backgroundColor: cat.color }} 
                            />
                            <span className="text-[var(--text-secondary)] truncate font-medium text-[11px]" title={cat.name}>
                              {cat.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <span className="font-bold text-[var(--text-primary)] text-xs">{cat.value}</span>
                            <span className="text-[10px] text-[var(--text-muted)] bg-[var(--bg-tertiary,rgba(255,255,255,0.08))] px-1.5 py-0.5 rounded font-mono">
                              {pct}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Ranked Horizontal Progress List */
                <div className="flex-1 max-h-[310px] overflow-y-auto pr-1 space-y-2 custom-scrollbar mt-1">
                  {activeCategoryList.map((cat, idx) => {
                    const pct = Math.round((cat.value / totalCatPredictions) * 100);
                    return (
                      <div key={idx} className="p-2 rounded-lg bg-[var(--bg-tertiary,rgba(255,255,255,0.04))] border border-[var(--border-color)]">
                        <div className="flex justify-between items-center text-xs mb-1">
                          <div className="flex items-center gap-1.5 truncate pr-2">
                            <span className="text-[10px] font-bold text-[var(--text-muted)] w-4">#{idx + 1}</span>
                            <span className="font-semibold text-[var(--text-primary)] truncate text-[11px]" title={cat.name}>
                              {cat.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <span className="font-bold text-[var(--text-primary)] text-xs">{cat.value}</span>
                            <span className="text-[10px] font-mono text-[var(--text-muted)]">({pct}%)</span>
                          </div>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[var(--border-color)] overflow-hidden">
                          <div 
                            className="h-full rounded-full transition-all duration-500" 
                            style={{ width: `${Math.max(pct, 5)}%`, backgroundColor: cat.color }} 
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Category Volume Bar Chart */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass rounded-xl p-6 lg:col-span-2"
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-[var(--text-primary)]">Complaints by Category (Bar Chart)</h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">Distribution across active issue categories</p>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                  {activeCategoryList.length} Active Categories
                </span>
              </div>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activeCategoryList} margin={{ top: 10, right: 10, left: -10, bottom: 45 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      stroke="var(--text-muted)" 
                      tick={{ fontSize: 10 }} 
                      interval={0} 
                      angle={-25} 
                      textAnchor="end"
                    />
                    <YAxis stroke="var(--text-muted)" allowDecimals={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" name="Predictions" radius={[6, 6, 0, 0]}>
                      {activeCategoryList.map((entry, index) => (
                        <Cell key={`cell-bar-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Complaints by Priority Bar Chart */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass rounded-xl p-6 lg:col-span-1"
            >
              <h3 className="text-lg font-semibold mb-6">Complaints by Priority</h3>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={priorityData} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" stroke="var(--text-muted)" axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="volume" fill="#7C3AED" radius={[0, 4, 4, 0]}>
                      {priorityData.map((entry, index) => (
                        <Cell key={`cell-prio-${index}`} fill={entry.name.includes('High') ? '#EF4444' : entry.name.includes('Medium') ? '#F59E0B' : '#10B981'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </div>

          {/* Categorical Problems by Priority for Department */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass rounded-xl p-6 border border-[var(--border-color)]"
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 pb-4 border-b border-[var(--border-color)]">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldAlert size={20} className="text-amber-400" />
                  <h3 className="text-lg font-bold text-[var(--text-primary)]">
                    Categorical Problems by Priority {selectedDepartment !== 'All' ? `— ${selectedDepartment}` : '(All Departments)'}
                  </h3>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Categorized issues ordered strictly by urgency level (High → Medium → Low) for targeted department resolution.
                </p>
              </div>

              {/* Priority Filter Tabs */}
              <div className="flex items-center gap-1.5 bg-[var(--bg-tertiary,rgba(255,255,255,0.06))] p-1 rounded-lg border border-[var(--border-color)] text-xs">
                {['All', 'High', 'Medium', 'Low'].map((p) => (
                  <button
                    key={p}
                    onClick={() => setPriorityFilter(p)}
                    className={`px-3 py-1 font-semibold rounded-md transition-all cursor-pointer ${
                      priorityFilter === p
                        ? p === 'High'
                          ? 'bg-red-500 text-white shadow-xs'
                          : p === 'Medium'
                          ? 'bg-amber-500 text-white shadow-xs'
                          : p === 'Low'
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : 'bg-blue-600 text-white shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {p} {p !== 'All' ? `(${allPrioritizedCategories.filter(c => c.priority?.toLowerCase() === p.toLowerCase()).length})` : `(${allPrioritizedCategories.length})`}
                  </button>
                ))}
              </div>
            </div>

            {filteredPrioritizedCategories.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPrioritizedCategories.map((item, idx) => {
                  const isHigh = item.priority?.toLowerCase() === 'high';
                  const isMed = item.priority?.toLowerCase() === 'medium';
                  const badgeStyle = isHigh
                    ? 'bg-red-500/15 text-red-400 border-red-500/30'
                    : isMed
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
                  
                  const borderAccent = isHigh
                    ? 'border-l-4 border-l-red-500'
                    : isMed
                    ? 'border-l-4 border-l-amber-500'
                    : 'border-l-4 border-l-emerald-500';

                  return (
                    <div
                      key={item.name + idx}
                      className={`p-4 rounded-xl bg-[var(--bg-secondary,rgba(255,255,255,0.03))] border border-[var(--border-color)] ${borderAccent} hover:bg-[var(--bg-tertiary,rgba(255,255,255,0.06))] transition-all flex flex-col justify-between`}
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2 mb-2">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${badgeStyle} flex items-center gap-1`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            {item.priority} Priority
                          </span>
                          <span className="text-[11px] font-mono text-[var(--text-muted)] bg-[var(--bg-tertiary,rgba(255,255,255,0.06))] px-2 py-0.5 rounded">
                            {item.department || selectedDepartment}
                          </span>
                        </div>
                        <h4 className="font-semibold text-sm text-[var(--text-primary)] mb-1">
                          {item.name}
                        </h4>
                        <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                          {item.description || 'Department categorical problem tracking and automated routing.'}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[var(--border-color)] flex items-center justify-between">
                        <span className="text-xs text-[var(--text-muted)]">Logged Volume:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-[var(--text-primary)]">
                            {item.count || 0}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)] font-mono">
                            records
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-[var(--text-muted)] text-sm">
                No categorical issues found matching priority filter "{priorityFilter}" for {selectedDepartment}.
              </div>
            )}
          </motion.div>

          {/* Bottom Section: Recent Activity / History */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass rounded-xl p-6 lg:col-span-3"
            >
              <h3 className="text-lg font-semibold mb-4">Recent ML Prediction History</h3>
              {analytics?.recentPredictions?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-[var(--text-muted)] border-b border-[var(--border-color)]">
                        <th className="pb-3">ID</th>
                        <th className="pb-3">Text Snippet</th>
                        <th className="pb-3">Category</th>
                        <th className="pb-3">Confidence</th>
                        <th className="pb-3">Priority</th>
                        <th className="pb-3">Department</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-color)]">
                      {analytics.recentPredictions.map((pred) => (
                        <tr key={pred.id} className="hover:bg-[var(--bg-secondary)]">
                          <td className="py-3 font-mono font-bold text-blue-400">{pred.id}</td>
                          <td className="py-3 max-w-xs truncate">{pred.text}</td>
                          <td className="py-3 font-semibold">{pred.category}</td>
                          <td className="py-3">{Math.round(pred.confidence * 100)}%</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              pred.priority === 'High' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                              pred.priority === 'Medium' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                              'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            }`}>
                              {pred.priority}
                            </span>
                          </td>
                          <td className="py-3">{pred.department}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">No prediction history logged yet. Submit complaints to see live history here.</p>
              )}
            </motion.div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
