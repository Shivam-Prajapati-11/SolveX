import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Loader2, KeyRound } from 'lucide-react';
import Swal from 'sweetalert2';
import { authService } from '../../services/api';

const OTPVerification = () => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const inputRefs = useRef([]);
  const navigate = useNavigate();

  // Dev convenience: prefill the code that the backend returned (no mail server)
  useEffect(() => {
    const devCode = sessionStorage.getItem('resetDevCode');
    if (devCode) {
      setOtp(String(devCode).padEnd(6, ' ').split('').slice(0, 6).map(ch => ch.trim() || ''));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let interval;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (index, e) => {
    const value = e.target.value;
    if (isNaN(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next
    if (value !== '' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const otpString = otp.join('');
    if (otpString.length !== 6) return;

    const email = sessionStorage.getItem('resetEmail');
    if (!email) {
      Swal.fire({
        icon: 'error',
        title: 'Session Expired',
        text: 'Please request a new reset code.',
        confirmButtonColor: '#4F46E5',
      });
      navigate('/forgot-password');
      return;
    }

    setIsLoading(true);
    try {
      await authService.verifyOtp(email, otpString);
      sessionStorage.setItem('resetVerifiedCode', otpString);
      Swal.fire({
        icon: 'success',
        title: 'Verified',
        text: 'OTP code verified successfully.',
        confirmButtonColor: '#4F46E5',
        timer: 1500,
        showConfirmButton: false
      });
      navigate('/reset-password');
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Verification Failed',
        text: error.response?.data?.message || error.message || 'Invalid or expired code',
        confirmButtonColor: '#4F46E5',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    const email = sessionStorage.getItem('resetEmail');
    if (!email) {
      navigate('/forgot-password');
      return;
    }
    try {
      const response = await authService.forgotPassword(email);
      setTimer(60);
      if (response.devCode) {
        sessionStorage.setItem('resetDevCode', String(response.devCode));
        setOtp(String(response.devCode).padEnd(6, ' ').split('').slice(0, 6).map(ch => ch.trim() || ''));
      }
      Swal.fire({
        icon: 'info',
        title: 'Code Resent',
        text: response.devCode ? `Your new verification code is ${response.devCode}` : 'A new 6-digit OTP code has been sent to your email.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Could Not Resend',
        text: error.response?.data?.message || error.message || 'Something went wrong',
        confirmButtonColor: '#4F46E5',
      });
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
            Enter OTP Code
          </h1>
          <p className="text-xs mb-6 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            We've sent a 6-digit verification code to your registered email address.
          </p>

          <form onSubmit={onSubmit} className="space-y-6">
            <div className="flex justify-center gap-2">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  type="text"
                  maxLength="1"
                  ref={(el) => inputRefs.current[index] = el}
                  value={digit}
                  onChange={(e) => handleChange(index, e)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="form-input text-center text-lg font-bold"
                  style={{ width: '42px', height: '48px', padding: 0 }}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={isLoading || otp.join('').length !== 6}
              className="btn btn-primary w-full justify-center"
              style={{ height: '40px' }}
            >
              {isLoading
                ? <><Loader2 size={15} className="animate-spin" /> Verifying…</>
                : 'Verify Code'
              }
            </button>
          </form>

          <div className="mt-6 pt-4 border-t space-y-3" style={{ borderColor: 'var(--border-color)' }}>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Didn't receive the code?{' '}
              {timer > 0 ? (
                <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>Resend in {timer}s</span>
              ) : (
                <button onClick={handleResend} className="font-semibold" style={{ color: 'var(--accent)' }}>
                  Resend code
                </button>
              )}
            </p>
            <div>
              <Link
                to="/forgot-password"
                className="inline-flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                <ArrowLeft size={14} />
                Change email
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default OTPVerification;
