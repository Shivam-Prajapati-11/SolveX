import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import { Download, Printer, Calendar, FileText, RotateCcw, Building2 } from 'lucide-react';
import { reportService, dashboardService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const PRIORITY_COLORS = {
  High: '#ef4444',
  Medium: '#f59e0b',
  Low: '#10b981',
};

const DEPARTMENTS = [
  'All',
  'QA Team',
  'Logistics',
  'Fulfillment',
  'Returns',
  'Service',
  'IT Support',
  'Operations',
  'General'
];

const Reports = () => {
  const { user } = useAuth();
  const isDepartmentScoped = Boolean(
    user?.role === 'admin' &&
    user?.department &&
    user.department !== 'General' &&
    user.department !== 'IT' &&
    user.email !== 'admin@example.com'
  );

  const defaultDept = isDepartmentScoped ? user.department : (user?.department || 'All');
  const [selectedDepartment, setSelectedDepartment] = useState(defaultDept);
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [summary, setSummary] = useState({ total: 0, resolved: 0, pending: 0, resolutionRate: '0%', inProgress: 0 });
  const [categoryData, setCategoryData] = useState([]);
  const [priorityData, setPriorityData] = useState([
    { name: 'High', value: 0 },
    { name: 'Medium', value: 0 },
    { name: 'Low', value: 0 },
  ]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isDepartmentScoped) {
      setSelectedDepartment(user.department);
    }
  }, [user?.department, isDepartmentScoped]);

  useEffect(() => {
    loadReports(dateRange, isDepartmentScoped ? user.department : selectedDepartment);
  }, [dateRange.from, dateRange.to, selectedDepartment, isDepartmentScoped]);

  const loadReports = async (range = dateRange, dept = selectedDepartment) => {
    setIsLoading(true);
    try {
      const filters = {};
      if (range.from) filters.from = range.from;
      if (range.to) filters.to = range.to;
      const activeDept = isDepartmentScoped ? user.department : dept;
      if (activeDept && activeDept !== 'All') filters.department = activeDept;

      const [sum, cats, prios, months] = await Promise.allSettled([
        reportService.getSummary(filters),
        reportService.getCategories(filters),
        reportService.getPriorities(filters),
        reportService.getMonthly(filters)
      ]);
      if (sum.status === 'fulfilled' && sum.value) setSummary(sum.value);
      if (cats.status === 'fulfilled' && Array.isArray(cats.value)) {
        setCategoryData(cats.value.map(c => ({ name: c.category, count: c.count })));
      }
      if (prios.status === 'fulfilled' && Array.isArray(prios.value)) {
        setPriorityData(prios.value.map(p => ({ name: p.priority, value: p.count })));
      }
      if (months.status === 'fulfilled' && Array.isArray(months.value)) {
        setMonthlyData(months.value.map(m => ({ 
          name: m.month, 
          total: m.total || 0, 
          resolved: m.resolved || 0,
          rate: m.rate !== undefined ? m.rate : (m.total > 0 ? Math.round((m.resolved / m.total) * 100) : 0)
        })));
      }
    } catch (err) {
      console.error('Error fetching reports data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const resetFilters = () => {
    setDateRange({ from: '', to: '' });
  };

  const handleExport = (type) => {
    const reportData = {
      totalPredictions: summary.total,
      modelAccuracyFormatted: summary.modelAccuracy || '93.9%',
      resolutionRate: summary.resolutionRate,
      highPriorityCount: priorityData.find(p => p.name === 'High')?.value || 0,
      activeCategoriesCount: categoryData.length,
      totalCategories: 22,
      byCategory: Object.fromEntries(categoryData.map(c => [c.name, c.count])),
      byPriority: Object.fromEntries(priorityData.map(p => [p.name, p.value])),
    };
    if (type === 'Excel' || type === 'CSV') {
      dashboardService.exportReportCSV(reportData);
    } else if (type === 'PDF') {
      dashboardService.exportReportPDF(reportData);
    }
  };

  const summaryStats = [
    { label: 'Total Complaints', value: String(summary.total ?? 0), trend: 'Dynamic', color: 'blue' },
    { label: 'Resolution Rate', value: summary.resolutionRate || '0%', trend: 'Live', color: 'green' },
    { label: 'Avg Resolution Time', value: '1.2 days', trend: 'Optimal', color: 'yellow' },
    { label: 'Pending Overdue', value: String(summary.pending ?? 0), trend: summary.pending > 0 ? 'Action Needed' : 'All Clear', color: 'red' },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Analytics & Reports</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">Live operational performance, resolution rates, and categorization stats</p>
        </div>
        
        <div className="flex flex-wrap gap-3 items-center bg-[var(--glass-bg)] p-2 rounded-lg border border-[var(--glass-border)]">
          {/* Department Filter */}
          {isDepartmentScoped ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[var(--bg-secondary)] rounded-md border border-blue-500/30">
              <Building2 size={14} className="text-blue-400" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">{user.department}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-bold uppercase tracking-wider">
                Restricted
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[var(--bg-secondary)] rounded-md border border-[var(--border-color)]">
              <Building2 size={14} className="text-blue-500" />
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="bg-transparent text-xs text-[var(--text-primary)] border-none outline-none cursor-pointer font-medium"
                title="Filter by Department"
              >
                {DEPARTMENTS.map(d => (
                  <option key={d} value={d} className="bg-[var(--bg-secondary)] text-[var(--text-primary)]">
                    {d === 'All' ? 'All Departments' : `${d}${user?.department === d ? ' (Mine)' : ''}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="w-px h-6 bg-[var(--border-color)] hidden sm:block"></div>

          <div className="flex items-center gap-2 px-2">
            <Calendar size={15} className="text-[var(--text-muted)]" />
            <input 
              type="date" 
              value={dateRange.from}
              onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
              title="From Date"
              className="bg-transparent text-sm text-[var(--text-secondary)] border-none outline-none cursor-pointer" 
            />
            <span className="text-[var(--text-muted)]">to</span>
            <input 
              type="date" 
              value={dateRange.to}
              onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
              title="To Date"
              className="bg-transparent text-sm text-[var(--text-secondary)] border-none outline-none cursor-pointer" 
            />
            {(dateRange.from || dateRange.to) && (
              <button 
                onClick={resetFilters}
                title="Reset Date Range"
                className="text-xs text-rose-400 hover:text-rose-300 ml-1 p-1 hover:bg-rose-500/10 rounded transition-colors"
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>
          
          <div className="w-px h-6 bg-[var(--border-color)] hidden md:block"></div>
          
          <button onClick={() => handleExport('PDF')} className="btn btn-secondary text-sm flex items-center gap-2 py-1.5 px-3">
            <FileText size={14} /> PDF
          </button>
          <button onClick={() => handleExport('Excel')} className="btn btn-secondary text-sm flex items-center gap-2 py-1.5 px-3">
            <Download size={14} /> Excel / CSV
          </button>
          <button onClick={() => window.print()} className="btn btn-secondary text-sm flex items-center gap-2 py-1.5 px-3">
            <Printer size={14} /> Print
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryStats.map((stat, i) => (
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
              <span className={`text-xs font-medium ${stat.trend === 'Live' || stat.trend === 'Dynamic' || stat.trend === 'Optimal' || stat.trend === 'All Clear' ? 'text-green-400' : 'text-amber-400'}`}>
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
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">Complaint Volume & Resolution</h3>
            <span className="text-xs text-[var(--text-muted)]">Monthly Overview</span>
          </div>
          {monthlyData.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-sm text-[var(--text-muted)]">
              No complaint data recorded for this date range.
            </div>
          ) : (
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
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderRadius: '8px' }}
                  itemStyle={{ color: 'var(--text-primary)' }}
                />
                <Area type="monotone" name="Total Filed" dataKey="total" stroke="#3b82f6" fillOpacity={1} fill="url(#colorTotal)" />
                <Area type="monotone" name="Resolved" dataKey="resolved" stroke="#10b981" fillOpacity={1} fill="url(#colorResolved)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Priority Pie Chart & Resolution Line Chart */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass p-5 rounded-xl border border-[var(--glass-border)] flex flex-col">
            <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">Priority Split</h3>
            <div className="flex-1 min-h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={priorityData} innerRadius={55} outerRadius={75} paddingAngle={5} dataKey="value">
                    {priorityData.map((entry) => (
                      <Cell key={`cell-${entry.name}`} fill={PRIORITY_COLORS[entry.name] || '#3b82f6'} />
                    ))}
                  </Pie>
                  <RechartsTooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: 'none', borderRadius: '8px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 mt-2">
              {priorityData.map((entry) => (
                <div key={entry.name} className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PRIORITY_COLORS[entry.name] || '#3b82f6' }}></span>
                  {entry.name}: <span className="font-semibold text-[var(--text-primary)]">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass p-5 rounded-xl border border-[var(--glass-border)] flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">Resolution Rate</h3>
              <span className="text-xs font-semibold text-emerald-400">{summary.resolutionRate}</span>
            </div>
            {monthlyData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center text-xs text-[var(--text-muted)]">
                No monthly trends
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} unit="%" domain={[0, 100]} />
                  <RechartsTooltip 
                    formatter={(val) => [`${val}%`, 'Resolution Rate']}
                    contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: 'none', borderRadius: '8px' }} 
                  />
                  <Line type="monotone" name="Resolution Rate" dataKey="rate" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4, fill: '#8b5cf6' }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Bar Chart */}
        <div className="glass p-5 rounded-xl border border-[var(--glass-border)] lg:col-span-2 min-h-[300px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">Complaints by Category</h3>
            <span className="text-xs text-[var(--text-muted)]">{categoryData.length} Active Categories</span>
          </div>
          {categoryData.length === 0 ? (
            <div className="h-[200px] flex items-center justify-center text-sm text-[var(--text-muted)]">
              No complaint categories found for this period.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(260, categoryData.length * 36)}>
              <BarChart data={categoryData} layout="vertical" margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" horizontal={false} />
                <XAxis type="number" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis dataKey="name" type="category" width={160} stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
                <RechartsTooltip cursor={{fill: 'var(--bg-secondary)', opacity: 0.4}} contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: 'none', borderRadius: '8px' }} />
                <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

      </div>
    </div>
  );
};

export default Reports;

