import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { Mail, ArrowLeft, Loader2, KeyRound } from 'lucide-react';
import Swal from 'sweetalert2';
import { authService } from '../../services/api';

const ForgotPassword = () => {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const response = await authService.forgotPassword(data.email);

      // Keep the email so the OTP + reset steps know which account it is
      sessionStorage.setItem('resetEmail', data.email.trim().toLowerCase());

      Swal.fire({
        icon: 'success',
        title: 'Reset Code Sent',
        text: `We've sent a 6-digit verification code to ${data.email}`,
        confirmButtonColor: '#4F46E5',
      });

      // Dev-mode convenience: the backend returns the code directly (no mail server)
      if (response.devCode) {
        sessionStorage.setItem('resetDevCode', String(response.devCode));
        Swal.fire({
          icon: 'info',
          title: 'Development Mode',
          text: `Your verification code is ${response.devCode}`,
          confirmButtonColor: '#4F46E5',
          timer: 5000,
        });
      }

      navigate('/otp-verification');
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Request Failed',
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
            style={{ background: 'var(--accent-light)' }}
          >
            <KeyRound size={22} style={{ color: 'var(--accent)' }} />
          </div>

          <h1 className="text-xl font-bold mb-1" style={{ color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Forgot password?
          </h1>
          <p className="text-xs mb-6 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Enter your email address and we'll send you a 6-digit verification code to reset your password.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Email address
              </label>
              <div className="relative">
                <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  {...register("email", { required: "Email is required", pattern: { value: /^\S+@\S+$/i, message: "Invalid email" } })}
                  className="form-input pl-9"
                  placeholder="name@example.com"
                  style={{ height: '40px' }}
                />
              </div>
              {errors.email && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>{errors.email.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary w-full justify-center"
              style={{ height: '40px' }}
            >
              {isLoading
                ? <><Loader2 size={15} className="animate-spin" /> Sending code…</>
                : 'Send reset code'
              }
            </button>
          </form>

          <div className="mt-6 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ArrowLeft size={14} />
              Back to sign in
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
