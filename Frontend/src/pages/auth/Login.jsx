import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, Mail, Lock, Unlock, Key, Loader2, Info, MessageSquareWarning, CheckCircle, ArrowLeft, Star } from 'lucide-react';
import Swal from 'sweetalert2';
import { dashboardService } from '../../services/api';

const Login = () => {
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  // Cheatsheet state (opens when password is known: admin123)
  const [isCheatsheetUnlocked, setIsCheatsheetUnlocked] = useState(false);
  const [isPromptingPassword, setIsPromptingPassword] = useState(false);
  const [cheatsheetPassInput, setCheatsheetPassInput] = useState('');
  const [cheatsheetError, setCheatsheetError] = useState('');
  const [justApplied, setJustApplied] = useState('');

  // Auto-open cheatsheet if user types the known demo password into the login form
  const watchedPassword = watch('password');
  useEffect(() => {
    if (watchedPassword === 'admin123' && !isCheatsheetUnlocked) {
      setIsCheatsheetUnlocked(true);
    }
  }, [watchedPassword, isCheatsheetUnlocked]);

  const handleUnlockCheatsheet = (e) => {
    if (e) e.preventDefault();
    const normalized = cheatsheetPassInput.trim();
    if (normalized === 'admin123' || normalized.toLowerCase() === 'admin') {
      setIsCheatsheetUnlocked(true);
      setIsPromptingPassword(false);
      setCheatsheetError('');
    } else {
      setCheatsheetError('Incorrect password. Access denied.');
    }
  };

  const applyCredentials = (email, password, roleName) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
    setJustApplied(roleName);
    setTimeout(() => setJustApplied(''), 2000);
  };

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const user = await login(data.email, data.password);
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (error) {
      let errorTitle = 'Login Failed'
      let errorText = error.message || 'Invalid email or password'
      
      // Better error messages for network issues
      if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
        errorTitle = 'Network Error'
        errorText += '\n\nPlease ensure:\n1. Your internet connection is working\n2. The backend server is running\n3. The API URL is correct: ' + (import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
      } else if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        errorTitle = 'Connection Timeout'
        errorText = 'The server is not responding. Make sure the backend server is running.'
      }
      
      Swal.fire({
        icon: 'error',
        title: errorTitle,
        text: errorText,
        confirmButtonColor: '#4F46E5',
        width: 500,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const [aiAccuracy, setAiAccuracy] = useState('83.6%');

  React.useEffect(() => {
    dashboardService.getModelMetrics()
      .then(m => {
        if (m?.accuracyFormatted) setAiAccuracy(m.accuracyFormatted);
      })
      .catch(() => {});
  }, []);

  const PERKS = [
    `AI categorization with ${aiAccuracy} accuracy`,
    'Auto-routing to the right agent',
    'Real-time tracking & notifications',
    'Analytics & performance insights',
  ];

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--bg-primary)' }}>

      {/* ── Left panel ── */}
      <div
        className="auth-side-panel hidden lg:flex lg:w-2/5 flex-col justify-between p-10 relative overflow-hidden"
        style={{ borderRight: '1px solid var(--border-color)' }}
      >
        {/* Soft blobs */}
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full" style={{ background: '#E0E7FF', filter: 'blur(60px)', opacity: 0.7 }} />
        <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full" style={{ background: '#D1FAE5', filter: 'blur(50px)', opacity: 0.6 }} />

        {/* Logo */}
        <Link to="/" className="relative z-10 flex items-center gap-2.5 group w-fit no-underline">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm" style={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}>
            <Star size={15} className="text-white fill-white" />
          </div>
          <span className="font-bold text-base" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.01em' }}>
            SolveX
          </span>
        </Link>

        {/* Main content */}
        <div className="relative z-10">
          <h2 className="text-3xl font-bold mb-2 leading-tight" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.03em' }}>
            The smarter way to handle complaints
          </h2>
          <p className="text-sm mb-8" style={{ color: 'var(--text-secondary)' }}>
            Join growing teams resolving customer issues 10× faster.
          </p>
          <ul className="space-y-3">
            {PERKS.map((p, i) => (
              <li key={i} className="flex items-center gap-2.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                <CheckCircle size={15} style={{ color: '#4F46E5', flexShrink: 0 }} />
                {p}
              </li>
            ))}
          </ul>
        </div>

        {/* Stats */}
        <div className="relative z-10 grid grid-cols-2 gap-3">
          {[
            { val: aiAccuracy, label: 'AI Accuracy' },
            { val: '10×', label: 'Faster Resolution' },
            { val: '18+', label: 'Active Teams' },
            { val: '536+', label: 'Issues Resolved' },
          ].map((s, i) => (
            <div
              key={i}
              className="rounded-xl p-3"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <p className="text-lg font-bold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>{s.val}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 flex items-center justify-center p-6" style={{ background: 'var(--bg-primary)' }}>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm"
        >
          {/* Back to Home Button */}
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors mb-6 group py-1.5 px-3 rounded-lg hover:bg-[var(--bg-card)] border border-transparent hover:border-[var(--border)] w-fit"
          >
            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
            <span>Back to Home</span>
          </Link>

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-6">
            <Link to="/" className="flex items-center gap-2 no-underline">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}>
                <Star size={14} className="text-white fill-white" />
              </div>
              <span className="font-bold text-sm" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif' }}>SolveX</span>
            </Link>
          </div>

          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)', letterSpacing: '-0.025em' }}>
            Welcome back
          </h1>
          <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
            Sign in to your account to continue
          </p>

          {/* Demo Credentials Cheatsheet (Password Protected) */}
          <div className="mb-5">
            <AnimatePresence mode="wait">
              {!isCheatsheetUnlocked ? (
                !isPromptingPassword ? (
                  /* Compact Locked Trigger */
                  <motion.div
                    key="locked-bar"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="p-2.5 rounded-xl text-xs flex items-center justify-between border transition-all"
                    style={{
                      background: 'var(--bg-card)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                      >
                        <Key size={14} />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 font-semibold text-[11px]" style={{ color: 'var(--text-primary)' }}>
                          <span>Demo Accounts Cheatsheet</span>
                        </div>
                        <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          Protected · Authorized access only
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPromptingPassword(true);
                        setCheatsheetError('');
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all hover:scale-[1.02] active:scale-[0.98]"
                      style={{
                        background: 'var(--accent-light)',
                        color: 'var(--accent)',
                        border: '1px solid var(--accent-border)',
                      }}
                    >
                      <Lock size={12} />
                      <span>Unlock</span>
                    </button>
                  </motion.div>
                ) : (
                  /* Password Prompt Box */
                  <motion.form
                    key="prompt-box"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    onSubmit={handleUnlockCheatsheet}
                    className="p-3 rounded-xl border text-xs space-y-2.5"
                    style={{
                      background: 'var(--bg-card)',
                      borderColor: 'var(--accent-border)',
                      boxShadow: 'var(--shadow-sm)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-semibold text-[11px]" style={{ color: 'var(--text-primary)' }}>
                        <Lock size={13} style={{ color: 'var(--accent)' }} />
                        <span>Enter Password to Open Cheatsheet</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsPromptingPassword(false);
                          setCheatsheetError('');
                          setCheatsheetPassInput('');
                        }}
                        className="text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="password"
                        autoFocus
                        value={cheatsheetPassInput}
                        onChange={(e) => {
                          setCheatsheetPassInput(e.target.value);
                          setCheatsheetError('');
                        }}
                        placeholder="Enter password..."
                        className="form-input text-xs flex-1 px-3 py-1.5 rounded-lg"
                        style={{ height: '34px' }}
                      />
                      <button
                        type="submit"
                        className="btn btn-primary text-xs px-3 rounded-lg font-semibold flex items-center gap-1"
                        style={{ height: '34px' }}
                      >
                        <Unlock size={12} />
                        <span>Open</span>
                      </button>
                    </div>

                    {cheatsheetError && (
                      <p className="text-[10px] text-red-500 font-medium">{cheatsheetError}</p>
                    )}
                  </motion.form>
                )
              ) : (
                /* Unlocked Cheatsheet View */
                <motion.div
                  key="unlocked-cheatsheet"
                  initial={{ opacity: 0, scale: 0.98, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98, y: -4 }}
                  className="p-3.5 rounded-xl text-xs space-y-2"
                  style={{ background: 'var(--accent-light)', border: '1px solid var(--accent-border)' }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-semibold text-[var(--accent)]">
                      <Unlock size={14} className="flex-shrink-0 text-emerald-500" />
                      <span>Quick Login & Demo Cheatsheet</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        Open
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCheatsheetUnlocked(false);
                          setIsPromptingPassword(false);
                          setCheatsheetPassInput('');
                        }}
                        className="p-1 rounded text-[var(--text-muted)] hover:text-red-500 hover:bg-[var(--bg-card)] transition-colors flex items-center gap-1"
                        title="Lock and hide cheatsheet"
                      >
                        <Lock size={12} />
                        <span className="text-[10px]">Lock</span>
                      </button>
                    </div>
                  </div>

                  {justApplied && (
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                      <CheckCircle size={11} />
                      <span>Filled credentials for {justApplied}!</span>
                    </div>
                  )}

                  <div className="max-h-56 overflow-y-auto pr-1 space-y-1.5 custom-scrollbar pt-1">
                    <p className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                      Department-Wise Admins (Pass: <code className="text-indigo-400 font-mono">admin123</code>)
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { name: 'QA Team Admin', email: 'admin.qa@example.com', dept: 'QA Team' },
                        { name: 'Logistics Admin', email: 'admin.logistics@example.com', dept: 'Logistics' },
                        { name: 'Fulfillment Admin', email: 'admin.fulfillment@example.com', dept: 'Fulfillment' },
                        { name: 'Returns Admin', email: 'admin.returns@example.com', dept: 'Returns' },
                        { name: 'Service Admin', email: 'admin.service@example.com', dept: 'Service' },
                        { name: 'IT Support Admin', email: 'admin.it@example.com', dept: 'IT Support' },
                        { name: 'Operations Admin', email: 'admin@demo.com', dept: 'Operations' },
                        { name: 'System Admin', email: 'admin@example.com', dept: 'General' },
                      ].map((adm) => (
                        <button
                          key={adm.email}
                          type="button"
                          onClick={() => applyCredentials(adm.email, 'admin123', adm.name)}
                          className="text-left px-2 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] hover:border-indigo-500 transition-colors group"
                        >
                          <div className="font-bold text-[11px] text-[var(--text-primary)] group-hover:text-indigo-400 truncate">{adm.name}</div>
                          <div className="text-[9px] text-[var(--text-muted)] truncate">{adm.email}</div>
                          <span className="inline-block text-[8px] px-1 rounded bg-blue-500/10 text-blue-400 mt-0.5">{adm.dept}</span>
                        </button>
                      ))}
                    </div>

                    <div className="pt-1.5 border-t border-[var(--border)] mt-2">
                      <button
                        type="button"
                        onClick={() => applyCredentials('abc@demo.com', 'password123', 'Standard User')}
                        className="w-full text-left px-2 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] hover:border-indigo-500 transition-colors group flex items-center justify-between"
                      >
                        <div>
                          <div className="font-bold text-[11px] text-[var(--text-primary)] group-hover:text-indigo-400">Standard User</div>
                          <div className="text-[9px] text-[var(--text-muted)]">abc@demo.com (pass: password123)</div>
                        </div>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-medium">User</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Email address
              </label>
              <div className="relative">
                <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input
                  {...register('email', { required: 'Email is required', pattern: { value: /^\S+@\S+$/i, message: 'Invalid email' } })}
                  className="form-input pl-9"
                  placeholder="you@example.com"
                  style={{ height: '40px' }}
                />
              </div>
              {errors.email && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Password</label>
                <Link to="/forgot-password" className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password', { required: 'Password is required', minLength: { value: 6, message: 'Min 6 characters' } })}
                  className="form-input pl-9 pr-10"
                  placeholder="••••••••"
                  style={{ height: '40px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color: 'var(--text-muted)' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {errors.password && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>{errors.password.message}</p>}
            </div>

            {/* Remember me */}
            <div className="flex items-center gap-2">
              <input type="checkbox" id="remember" className="w-3.5 h-3.5 rounded accent-indigo-600" />
              <label htmlFor="remember" className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Stay signed in
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary w-full justify-center"
              style={{ height: '40px' }}
            >
              {isLoading
                ? <><Loader2 size={15} className="animate-spin" /> Signing in…</>
                : 'Sign in'
              }
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px" style={{ background: 'var(--border-color)' }} />
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>or continue with</span>
            <div className="flex-1 h-px" style={{ background: 'var(--border-color)' }} />
          </div>

          {/* Social logins */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Google', icon: (
                <svg viewBox="0 0 24 24" className="w-4 h-4">
                  <path fill="currentColor" d="M12.545 10.239v3.821h5.445c-.712 2.315-2.647 3.972-5.445 3.972a6.033 6.033 0 110-12.064c1.498 0 2.866.549 3.921 1.453l2.814-2.814A9.969 9.969 0 0012.545 2C7.021 2 2.543 6.477 2.543 12s4.478 10 10.002 10c8.396 0 10.249-7.85 9.426-11.748l-9.426-.013z"/>
                </svg>
              )},
              { label: 'GitHub', icon: (
                <svg viewBox="0 0 24 24" className="w-4 h-4">
                  <path fill="currentColor" fillRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.379.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.161 22 16.418 22 12c0-5.523-4.477-10-10-10z" clipRule="evenodd"/>
                </svg>
              )},
            ].map(s => (
              <button
                key={s.label}
                className="btn btn-secondary text-xs"
                style={{ height: '38px' }}
              >
                {s.icon}
                {s.label}
              </button>
            ))}
          </div>

          <p className="mt-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold" style={{ color: 'var(--accent)' }}>
              Sign up free
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
