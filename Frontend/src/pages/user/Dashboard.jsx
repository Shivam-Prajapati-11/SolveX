import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import { dashboardService, complaintService } from '../../services/api'
import {
  AreaChart, Area, PieChart, Pie, Cell,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
  TrendingUp, Clock, CheckCircle, AlertCircle,
  Plus, ArrowRight, Activity, FileText,
  ArrowUpRight, ArrowDownRight, Building2
} from 'lucide-react'

const AREA_COLORS  = ['#4F46E5', '#10B981']
const PIE_COLORS   = ['#4F46E5','#10B981','#F59E0B','#EF4444','#8B5CF6']

const getGreeting = () => {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

const statusClass = s => {
  const m = { resolved:'badge-resolved', pending:'badge-pending', 'in progress':'badge-progress' }
  return m[s?.toLowerCase()] || 'badge-pending'
}

/* ─── Skeleton ──────────────────────────────── */
const Skeleton = ({ h='16px', w='100%', r='8px' }) => (
  <div className="shimmer" style={{ height: h, width: w, borderRadius: r }} />
)

/* ─── Custom Tooltip ────────────────────────── */
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="card p-3 text-xs" style={{ minWidth: 120 }}>
      <p className="font-semibold mb-1" style={{ color: 'var(--text-2)' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></p>
      ))}
    </div>
  )
}

/* ─── Stat Card ─────────────────────────────── */
const StatCard = ({ icon: Icon, label, value, trend, trendLabel, color, loading, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay }}
    className="card p-5 card-hover"
  >
    {loading ? (
      <div className="space-y-3">
        <Skeleton h="14px" w="60%" />
        <Skeleton h="28px" w="40%" />
        <Skeleton h="12px" w="50%" />
      </div>
    ) : (
      <>
        <div className="flex items-start justify-between mb-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${color}18` }}>
            <Icon size={17} style={{ color }} />
          </div>
          <span
            className="text-xs font-semibold flex items-center gap-0.5 px-1.5 py-0.5 rounded-md"
            style={{
              background: trend >= 0 ? 'var(--success-soft)' : 'var(--danger-soft)',
              color: trend >= 0 ? '#065F46' : '#991B1B',
            }}
          >
            {trend >= 0
              ? <ArrowUpRight size={11} />
              : <ArrowDownRight size={11} />
            }
            {Math.abs(trend)}%
          </span>
        </div>
        <p className="text-2xl font-bold mb-0.5" style={{ color: 'var(--text-1)', letterSpacing: '-0.03em' }}>
          {typeof value === 'number' ? value.toLocaleString() : value}
        </p>
        <p className="text-xs font-medium" style={{ color: 'var(--text-3)' }}>{label}</p>
        {trendLabel && (
          <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>{trendLabel}</p>
        )}
      </>
    )}
  </motion.div>
)

/* ─── Main ──────────────────────────────────── */
export default function Dashboard() {
  const { user } = useAuth()
  const [loading, setLoading]     = useState(true)
  const [stats, setStats]         = useState(null)
  const [monthly, setMonthly]     = useState([])
  const [complaints, setComplaints] = useState([])

  const userDepartment = user?.department || undefined

  useEffect(() => {
    const userIdentifier = user?.id || user?.email
    const load = async () => {
      try {
        const [s, m, c] = await Promise.all([
          dashboardService.getStats(userIdentifier, userDepartment),
          dashboardService.getMonthlyData(userDepartment),
          complaintService.getAll({ userId: userIdentifier, limit: 10 }),
        ])
        setStats(s)
        setMonthly(m)
        const rawList = Array.isArray(c?.data || c) ? (c?.data || c) : []
        const userComplaints = userIdentifier
          ? rawList.filter(item => item.userId === userIdentifier || item.userId === user?.id || item.userId === user?.email || (item.userId === 'user-1' && user?.email === 'user@demo.com'))
          : rawList
        setComplaints(userComplaints.slice(0, 5))
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user, userDepartment])

  const categoryData = stats?.categoryData || [
    { name:'Battery Issue', value:0 },
    { name:'Charging Issue', value:0 },
    { name:'Power Issue', value:0 },
    { name:'Performance Issue', value:0 },
    { name:'Connectivity Issue', value:0 },
    { name:'Software Issue', value:0 },
    { name:'Display Issue', value:0 },
    { name:'Audio Issue', value:0 },
    { name:'Physical Damage', value:0 },
    { name:'Defective Product', value:0 },
    { name:'Build Quality Issue', value:0 },
    { name:'Product Quality Issue', value:0 },
    { name:'Packaging Issue', value:0 },
    { name:'Delivery Issue', value:0 },
    { name:'Wrong Product', value:0 },
    { name:'Missing Item', value:0 },
    { name:'Compatibility Issue', value:0 },
    { name:'Feature Issue', value:0 },
    { name:'Product Information Issue', value:0 },
    { name:'Return/Refund Issue', value:0 },
    { name:'Warranty/Service Issue', value:0 },
    { name:'Irrelevant or Unclear', value:0 },
  ]

  const STATS = [
    { label:'Total Complaints', value: stats?.total         ?? 0,    trend:+12, color:'#4F46E5', icon:FileText    },
    { label:'Resolved',         value: stats?.resolved      ?? 0,    trend:+8,  color:'#10B981', icon:CheckCircle },
    { label:'Pending',          value: stats?.pending       ?? 0,    trend:-3,  color:'#F59E0B', icon:Clock       },
    { label:'In Progress',      value: stats?.inProgress    ?? 0,    trend:+5,  color:'#8B5CF6', icon:Activity    },
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-6">

      {/* ── Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <p className="text-sm font-medium mb-0.5" style={{ color: 'var(--text-3)' }}>
            {getGreeting()} 👋
          </p>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold" style={{ color: 'var(--text-1)', letterSpacing: '-0.025em' }}>
              {(user?.name ? user.name.split(' ')[0] : 'User')}'s Dashboard
            </h1>
            {user?.role === 'admin' && user?.department && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                <Building2 size={12} />
                {user.department}
              </span>
            )}
          </div>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-3)' }}>
            {new Date().toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' })}
          </p>
        </div>
        <Link to="/submit-complaint" className="btn btn-primary gap-2">
          <Plus size={15} />
          New Complaint
        </Link>
      </motion.div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STATS.map((s, i) => (
          <StatCard key={s.label} {...s} loading={loading} delay={i * 0.06} />
        ))}
      </div>

      {/* ── Charts Row ── */}
      <div className="grid lg:grid-cols-3 gap-4">

        {/* Area Chart */}
        <motion.div
          initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
          transition={{ delay:0.25 }} className="card p-5 lg:col-span-2"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold" style={{ color:'var(--text-1)' }}>Monthly Overview</h3>
              <p className="text-xs mt-0.5" style={{ color:'var(--text-3)' }}>Complaints vs Resolved</p>
            </div>
            <span className="text-xs px-2 py-1 rounded-md" style={{ background:'var(--bg-subtle)', color:'var(--text-3)' }}>Last 6 months</span>
          </div>
          {loading ? <Skeleton h="180px" r="10px" /> : (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={monthly} margin={{ top:5, right:5, left:-20, bottom:0 }}>
                <defs>
                  <linearGradient id="gComp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#4F46E5" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="gRes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#10B981" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize:11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="complaints" name="Complaints" stroke="#4F46E5" fill="url(#gComp)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="resolved"   name="Resolved"   stroke="#10B981" fill="url(#gRes)"  strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Pie Chart */}
        <motion.div
          initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
          transition={{ delay:0.3 }} className="card p-5"
        >
          <h3 className="text-sm font-semibold mb-1" style={{ color:'var(--text-1)' }}>Categories</h3>
          <p className="text-xs mb-4" style={{ color:'var(--text-3)' }}>By complaint type</p>
          {loading ? <Skeleton h="180px" r="10px" /> : (
            <>
              <ResponsiveContainer width="100%" height={130}>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" innerRadius={38} outerRadius={58} paddingAngle={3} dataKey="value">
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v}%`, '']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {categoryData.slice(0, 4).map((d, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full" style={{ background: PIE_COLORS[i] }} />
                      <span style={{ color:'var(--text-2)' }}>{d.name}</span>
                    </div>
                    <span className="font-semibold" style={{ color:'var(--text-1)' }}>{d.value}%</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>
      </div>

      {/* ── Recent Complaints ── */}
      <motion.div
        initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
        transition={{ delay:0.35 }} className="card overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor:'var(--border)' }}>
          <div>
            <h3 className="text-sm font-semibold" style={{ color:'var(--text-1)' }}>Recent Complaints</h3>
            <p className="text-xs mt-0.5" style={{ color:'var(--text-3)' }}>Your latest submissions</p>
          </div>
          <Link to="/complaint-history" className="btn btn-secondary text-xs px-3 py-1.5 gap-1.5">
            View all <ArrowRight size={12} />
          </Link>
        </div>

        {loading ? (
          <div className="p-5 space-y-4">
            {[1,2,3].map(i => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton h="12px" w="80px" />
                <Skeleton h="12px" />
                <Skeleton h="20px" w="70px" r="99px" />
                <Skeleton h="20px" w="60px" r="99px" />
              </div>
            ))}
          </div>
        ) : complaints.length === 0 ? (
          <div className="py-12 text-center">
            <FileText size={28} className="mx-auto mb-3" style={{ color:'var(--text-4)' }} />
            <p className="text-sm font-medium mb-1" style={{ color:'var(--text-2)' }}>No complaints yet</p>
            <p className="text-xs mb-4" style={{ color:'var(--text-3)' }}>Submit your first complaint to get started</p>
            <Link to="/submit-complaint" className="btn btn-primary text-xs">Submit Complaint</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {complaints.map((c, i) => (
                  <motion.tr
                    key={c.id}
                    initial={{ opacity:0, x:-8 }}
                    animate={{ opacity:1, x:0 }}
                    transition={{ delay: 0.4 + i * 0.05 }}
                  >
                    <td>
                      <span className="text-xs font-mono font-semibold" style={{ color:'var(--accent)' }}>
                        {c.id?.slice(0, 8)}
                      </span>
                    </td>
                    <td>
                      <span className="text-sm font-medium line-clamp-1" style={{ color:'var(--text-1)', maxWidth:'220px', display:'block' }}>
                        {c.title}
                      </span>
                    </td>
                    <td>
                      <span className="text-xs px-2 py-0.5 rounded-md font-medium" style={{ background:'var(--accent-soft)', color:'var(--accent)' }}>
                        {c.category}
                      </span>
                    </td>
                    <td><span className={statusClass(c.status)}>{c.status}</span></td>
                    <td>
                      <span className={`badge-${c.priority?.toLowerCase()}`}>{c.priority}</span>
                    </td>
                    <td>
                      <span className="text-xs" style={{ color:'var(--text-3)' }}>
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}
                      </span>
                    </td>
                    <td>
                      <Link
                        to={`/complaint/${c.id}`}
                        className="text-xs font-semibold flex items-center gap-1"
                        style={{ color:'var(--accent)' }}
                      >
                        View <ArrowRight size={11} />
                      </Link>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* ── Quick Actions ── */}
      <motion.div
        initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
        transition={{ delay:0.4 }}
      >
        <h3 className="text-sm font-semibold mb-3" style={{ color:'var(--text-1)' }}>Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label:'Submit Complaint', icon:Plus,         to:'/submit-complaint',   color:'#4F46E5', bg:'#EEF2FF' },
            { label:'View History',     icon:FileText,      to:'/complaint-history',  color:'#10B981', bg:'#D1FAE5' },
            { label:'Notifications',    icon:Activity,      to:'/notifications',      color:'#F59E0B', bg:'#FEF3C7' },
            { label:'My Profile',       icon:TrendingUp,    to:'/profile',            color:'#8B5CF6', bg:'#EDE9FE' },
          ].map((a, i) => (
            <Link
              key={i}
              to={a.to}
              className="card p-4 card-hover flex flex-col items-center text-center gap-2.5 no-underline"
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: a.bg }}>
                <a.icon size={18} style={{ color: a.color }} />
              </div>
              <span className="text-xs font-semibold" style={{ color:'var(--text-1)' }}>{a.label}</span>
            </Link>
          ))}
        </div>
      </motion.div>

    </div>
  )
}
