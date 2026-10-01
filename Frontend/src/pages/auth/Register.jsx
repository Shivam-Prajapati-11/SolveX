import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Mail, Lock, User, Loader2, MessageSquareWarning, CheckCircle, ArrowLeft, Star } from 'lucide-react';
import Swal from 'sweetalert2';
import { useAuth } from '../../context/AuthContext';

const Register = () => {
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { register: registerUser } = useAuth();

  const password = watch("password");

  const checkPasswordStrength = (pass) => {
    if (!pass) return { score: 0, text: '', color: '#E5E7EB' };
    let score = 0;
    if (pass.length > 6) score += 1;
    if (pass.match(/[A-Z]/)) score += 1;
    if (pass.match(/[0-9]/)) score += 1;
    if (pass.match(/[^A-Za-z0-9]/)) score += 1;

    if (score < 2) return { score, text: 'Weak', color: '#EF4444' };
    if (score < 4) return { score, text: 'Medium', color: '#F59E0B' };
    return { score, text: 'Strong', color: '#10B981' };
  };

  const strength = checkPasswordStrength(password);

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const authData = await registerUser(data.name.trim(), data.email, data.password, 'QA Team');
      await Swal.fire({
        icon: 'success',
        title: 'Registration Successful',
        text: 'Welcome to SolveX!',
        timer: 1500,
        timerProgressBar: true,
        showConfirmButton: false,
      });
      const targetPath = authData?.role === 'admin' ? '/admin' : '/dashboard';
      navigate(targetPath, { replace: true });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Registration Failed',
        text: error.message || 'Something went wrong',
        confirmButtonColor: '#4F46E5',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const PERKS = [
    'Automated AI categorization',
    'Fast ticket routing & priority',
    'Real-time status tracking',
    'Comprehensive team analytics',
  ];

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--bg-primary)' }}>

      {/* ── Left side illustration (light) ── */}
      <div
        className="auth-side-panel hidden lg:flex lg:w-2/5 flex-col justify-between p-10 relative overflow-hidden"
        style={{ borderRight: '1px solid var(--border-color)' }}
      >
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full" style={{ background: '#EEF2FF', filter: 'blur(60px)', opacity: 0.8 }} />
        <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full" style={{ background: '#D1FAE5', filter: 'blur(50px)', opacity: 0.7 }} />

        {/* Logo */}
        <Link to="/" className="relative z-10 flex items-center gap-2.5 group w-fit no-underline">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm" style={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}>
            <Star size={15} className="text-white fill-white" />
          </div>
          <span className="font-bold text-base" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.01em' }}>
            SolveX
          </span>
        </Link>

        {/* Text content */}
        <div className="relative z-10">
          <h2 className="text-3xl font-bold mb-2 leading-tight" style={{ color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.03em' }}>
            Join Growing Teams
          </h2>
          <p className="text-sm mb-8" style={{ color: 'var(--text-secondary)' }}>
            Start optimizing your support operations today with AI-driven intelligence.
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
        <div className="relative z-10 rounded-xl p-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>18+</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Active teams trust SolveX daily</p>
        </div>
      </div>

      {/* ── Right side form ── */}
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
            Create an account
          </h1>
          <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
            Get started with free AI complaint processing
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Full Name
              </label>
              <div className="relative">
                <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  {...register("name", { required: "Full name is required" })}
                  className="form-input pl-9"
                  placeholder="John Doe"
                  style={{ height: '40px' }}
                />
              </div>
              {errors.name && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>{errors.name.message}</p>}
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Email address
              </label>
              <div className="relative">
                <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  {...register("email", { required: "Email is required", pattern: { value: /^\S+@\S+$/i, message: "Invalid email address" } })}
                  className="form-input pl-9"
                  placeholder="name@example.com"
                  style={{ height: '40px' }}
                />
              </div>
              {errors.email && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Password
              </label>
              <div className="relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  type={showPassword ? "text" : "password"}
                  {...register("password", { required: "Password is required", minLength: { value: 6, message: "Min 6 characters" } })}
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

              {/* Password strength meter */}
              {password && (
                <div className="mt-2">
                  <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                    <span>Password strength</span>
                    <span className="font-semibold" style={{ color: strength.color }}>{strength.text}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full overflow-hidden flex gap-1" style={{ background: 'var(--border-color)' }}>
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className="h-full flex-1 rounded-full transition-all"
                        style={{ background: strength.score >= level ? strength.color : 'transparent' }}
                      />
                    ))}
                  </div>
                </div>
              )}
              {errors.password && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>{errors.password.message}</p>}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Confirm Password
              </label>
              <div className="relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  type={showPassword ? "text" : "password"}
                  {...register("confirmPassword", {
                    required: "Please confirm password",
                    validate: val => val === password || "Passwords do not match"
                  })}
                  className="form-input pl-9"
                  placeholder="••••••••"
                  style={{ height: '40px' }}
                />
              </div>
              {errors.confirmPassword && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>{errors.confirmPassword.message}</p>}
            </div>

            {/* Terms checkbox */}
            <div className="flex items-start gap-2 pt-1">
              <input
                type="checkbox"
                id="terms"
                {...register("terms", { required: "You must accept the terms" })}
                className="mt-0.5 w-3.5 h-3.5 rounded accent-indigo-600 cursor-pointer"
              />
              <label htmlFor="terms" className="text-xs cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                I agree to the{' '}
                <Link
                  to="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium underline underline-offset-2"
                  style={{ color: 'var(--accent)' }}
                >
                  Terms & Conditions
                </Link>{' '}
                
              </label>
            </div>
            {errors.terms && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>{errors.terms.message}</p>}

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary w-full justify-center mt-2"
              style={{ height: '40px' }}
            >
              {isLoading
                ? <><Loader2 size={15} className="animate-spin" /> Creating account…</>
                : 'Create Account'
              }
            </button>
          </form>

          <p className="mt-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Already have an account?{' '}
            <Link to="/login" className="font-semibold" style={{ color: 'var(--accent)' }}>
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Register;
