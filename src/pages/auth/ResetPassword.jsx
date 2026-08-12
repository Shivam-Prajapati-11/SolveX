import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Lock, Loader2, ShieldCheck } from 'lucide-react';
import Swal from 'sweetalert2';
import { authService } from '../../services/api';

const ResetPassword = () => {
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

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
    const email = sessionStorage.getItem('resetEmail');
    const code = sessionStorage.getItem('resetVerifiedCode');

    if (!email || !code) {
      Swal.fire({
        icon: 'error',
        title: 'Session Expired',
        text: 'Please restart the password reset process.',
        confirmButtonColor: '#4F46E5',
      });
      navigate('/forgot-password');
      return;
    }

    setIsLoading(true);
    try {
      await authService.resetPassword(email, code, data.password);
      sessionStorage.removeItem('resetEmail');
      sessionStorage.removeItem('resetDevCode');
      sessionStorage.removeItem('resetVerifiedCode');
      Swal.fire({
        icon: 'success',
        title: 'Password Reset',
        text: 'Your password has been successfully reset.',
        confirmButtonColor: '#4F46E5',
      });
      navigate('/login');
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Reset Failed',
        text: error.response?.data?.message || error.message || 'Something went wrong',
        confirmButtonColor: '#4F46E5',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg-primary)' }}>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-sm"
      >
        <div className="card p-8 shadow-lg text-center">
          <div
            className="w-12 h-12 rounded-2xl mx-auto mb-4 flex items-center justify-center"
            style={{ background: 'var(--success-soft)' }}
          >
            <ShieldCheck size={22} style={{ color: '#10B981' }} />
          </div>

          <h1 className="text-xl font-bold mb-1" style={{ color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Set new password
          </h1>
          <p className="text-xs mb-6 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Create a new, strong password for your account.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-left">
            {/* New Password */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                New Password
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
                    <span>Strength</span>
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
                Confirm New Password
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

            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary w-full justify-center mt-2"
              style={{ height: '40px' }}
            >
              {isLoading
                ? <><Loader2 size={15} className="animate-spin" /> Resetting password…</>
                : 'Reset Password'
              }
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default ResetPassword;
