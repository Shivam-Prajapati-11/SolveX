import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, AlertCircle, CheckCircle, ArrowLeft } from 'lucide-react'
import Swal from 'sweetalert2'
import { authService } from '../../services/api'
import { useAuth } from '../../context/AuthContext'

const OAuthCallback = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const [status, setStatus] = useState('processing')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    const processCallback = async () => {
      const code = searchParams.get('code')
      const error = searchParams.get('error')
      const errorDesc = searchParams.get('error_description')
      const providerParam = searchParams.get('provider') || (window.location.search.includes('github') ? 'github' : 'google')

      if (error) {
        setStatus('error')
        setErrorMessage(errorDesc || error || 'Authentication was denied or cancelled.')
        return
      }

      if (!code) {
        setStatus('error')
        setErrorMessage('No authorization code was received from the OAuth provider.')
        return
      }

      try {
        setStatus('processing')
        const data = await authService.handleOAuthCallback(providerParam, code)

        if (data?.user && data?.token) {
          const authData = { ...data.user, token: data.token }
          localStorage.setItem('authUser', JSON.stringify(authData))
          
          setStatus('success')
          Swal.fire({
            icon: 'success',
            title: `Welcome, ${authData.name || 'User'}!`,
            text: `Successfully authenticated via ${providerParam === 'google' ? 'Google' : 'GitHub'}.`,
            timer: 1600,
            showConfirmButton: false,
          })

          setTimeout(() => {
            window.location.href = authData.role === 'admin' ? '/admin' : '/dashboard'
          }, 800)
        } else {
          throw new Error('Invalid token response from server')
        }
      } catch (err) {
        console.error('OAuth Callback Error:', err)
        setStatus('error')
        const msg = err.response?.data?.detail || err.message || 'Failed to exchange authorization code with server'
        setErrorMessage(msg)
      }
    }

    processCallback()
  }, [searchParams, navigate])

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg-primary)' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass max-w-md w-full p-8 rounded-2xl border text-center shadow-2xl space-y-4"
        style={{
          background: 'var(--bg-card)',
          borderColor: 'var(--border)',
        }}
      >
        {status === 'processing' && (
          <div className="space-y-4 py-6">
            <Loader2 size={42} className="animate-spin mx-auto text-blue-500" />
            <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Completing Authentication
            </h2>
            <p className="text-xs text-[var(--text-muted)] max-w-xs mx-auto">
              Exchanging secure credentials with the OAuth provider and establishing your session...
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4 py-6">
            <CheckCircle size={44} className="mx-auto text-emerald-500" />
            <h2 className="text-xl font-bold text-emerald-400">
              Authenticated Successfully!
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Redirecting you to your workspace...
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4 py-4">
            <AlertCircle size={44} className="mx-auto text-red-500" />
            <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Authentication Failed
            </h2>
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-left leading-relaxed">
              {errorMessage}
            </div>
            <div className="pt-2">
              <Link
                to="/login"
                className="btn btn-primary w-full justify-center text-xs flex items-center gap-2"
                style={{ height: '38px' }}
              >
                <ArrowLeft size={14} /> Back to Sign In
              </Link>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}

export default OAuthCallback
