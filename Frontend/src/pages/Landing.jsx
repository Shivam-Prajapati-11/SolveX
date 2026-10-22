import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import {
  MessageSquareWarning, Zap, Brain, Target, BarChart3, Globe,
  CheckCircle, ArrowRight, Star, Clock, Menu, X,
  ChevronDown, ChevronUp, Sparkles, Shield, Layers, Play, Pause, Headphones, RefreshCw
} from 'lucide-react';
import { TESTIMONIALS, FAQ } from '../utils/mockData';
import { dashboardService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

/* ─── Animated counter ─────────────────────── */
const Counter = ({ end, suffix = '' }) => {
  const [n, setN] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return;
    let frame = 0;
    const total = 80;
    const tick = () => {
      frame++;
      setN(Math.round((frame / total) * end));
      if (frame < total) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [inView, end]);
  return <span ref={ref}>{n.toLocaleString()}{suffix}</span>;
};

/* ─── Shared styles ────────────────────────── */
const S = {
  section: { padding: '80px 24px' },
  container: { maxWidth: 1080, margin: '0 auto' },
  sectionHead: { textAlign: 'center', marginBottom: 48 },
  h2: {
    fontSize: 'clamp(1.75rem, 3vw, 2.25rem)',
    fontWeight: 800,
    letterSpacing: '-0.03em',
    color: 'var(--text-1)',
    fontFamily: 'Outfit, sans-serif',
    marginBottom: 10,
  },
  sub: { fontSize: '1rem', color: 'var(--text-2)', lineHeight: 1.7 },
};

/* ─── Navbar ─────────────────────────────────── */
const Nav = () => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', f);
    return () => window.removeEventListener('scroll', f);
  }, []);

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
      background: scrolled ? 'var(--navbar-bg)' : 'transparent',
      backdropFilter: scrolled ? 'blur(16px)' : 'none',
      borderBottom: scrolled ? '1px solid var(--border)' : '1px solid transparent',
      boxShadow: scrolled ? 'var(--shadow-sm)' : 'none',
      transition: 'all 0.3s ease',
    }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
          <div style={{ width: 30, height: 30, borderRadius: 9, background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(79,70,229,0.25)' }}>
            <Star size={15} color="white" fill="white" />
          </div>
          <span style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: '1rem', color: 'var(--text-1)', letterSpacing: '-0.02em' }}>
            SolveX

          </span>
        </Link>

        {/* Desktop links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 32 }} className="hide-mobile">
          {['Features','How it Works','Testimonials','FAQ'].map(l => (
            <a key={l} href={`#${l.toLowerCase().replace(/ /g,'-')}`}
              style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-2)', textDecoration: 'none', transition: 'color 0.15s' }}
              onMouseEnter={e => e.target.style.color = 'var(--text-1)'}
              onMouseLeave={e => e.target.style.color = 'var(--text-2)'}
            >{l}</a>
          ))}
        </div>

        {/* CTA */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }} className="hide-mobile">
          {user ? (
            <>
              <Link
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="btn btn-primary"
                style={{ padding: '8px 18px', fontSize: '0.875rem' }}
              >
                {user.role === 'admin' ? 'Get Started' : 'Dashboard'}
              </Link>
              <Link
                to="/login"
                style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-2)', textDecoration: 'none', padding: '7px 14px', borderRadius: 9, transition: 'all 0.15s' }}
                onMouseEnter={e => { e.target.style.background = 'var(--bg-hover)'; e.target.style.color = 'var(--text-1)'; }}
                onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--text-2)'; }}
              >
                Sign in
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-2)', textDecoration: 'none', padding: '7px 14px', borderRadius: 9, transition: 'all 0.15s' }}
                onMouseEnter={e => { e.target.style.background = 'var(--bg-hover)'; e.target.style.color = 'var(--text-1)'; }}
                onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--text-2)'; }}
              >Sign in</Link>
              <Link to="/register" className="btn btn-primary" style={{ padding: '8px 18px', fontSize: '0.875rem' }}>Get Started</Link>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button onClick={() => setOpen(p => !p)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-2)', padding: 4 }} className="show-mobile">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            style={{ background: 'var(--bg-card)', borderTop: '1px solid var(--border)', padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 4 }}
          >
            {['Features','How it Works','Testimonials','FAQ'].map(l => (
              <a key={l} href={`#${l.toLowerCase().replace(/ /g,'-')}`} onClick={() => setOpen(false)}
                style={{ padding: '10px 12px', borderRadius: 9, fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-2)', textDecoration: 'none' }}>
                {l}
              </a>
            ))}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
              {user ? (
                <>
                  <Link
                    to={user.role === 'admin' ? '/admin' : '/dashboard'}
                    className="btn btn-primary"
                    style={{ justifyContent: 'center' }}
                    onClick={() => setOpen(false)}
                  >
                    {user.role === 'admin' ? 'Go to Admin Panel' : 'Go to Dashboard'}
                  </Link>
                  <Link
                    to="/login"
                    className="btn btn-secondary"
                    style={{ justifyContent: 'center' }}
                    onClick={() => setOpen(false)}
                  >
                    Sign in to Another Account
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-secondary" style={{ justifyContent: 'center' }} onClick={() => setOpen(false)}>Sign in</Link>
                  <Link to="/register" className="btn btn-primary" style={{ justifyContent: 'center' }} onClick={() => setOpen(false)}>Get Started Free</Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

/* ─── Hero ───────────────────────────────────── */
const Hero = () => {
  const [activeUsers, setActiveUsers] = useState(9);
  const [accuracy, setAccuracy] = useState({ end: 83, suffix: '.6%' });
  const [videoTheme, setVideoTheme] = useState('compliance'); // 'compliance' = Regulations & Law Standards, 'solver' = Support Floor, 'neural' = AI Neural Stream
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const videoRef = useRef(null);
  const { isDark } = useTheme();

  useEffect(() => {
    dashboardService.getStats()
      .then(s => {
        const real = s?.realUsers ?? s?.totalUsers ?? s?.activeUsers;
        if (typeof real === 'number') {
          setActiveUsers(real);
        }
        if (s?.modelAccuracy) {
          const accVal = Number(s.modelAccuracy);
          const integerPart = Math.floor(accVal);
          const decimalPart = (accVal - integerPart).toFixed(1).replace('0.', '.');
          setAccuracy({ end: integerPart, suffix: `${decimalPart}%` });
        }
      })
      .catch(() => {});
  }, []);

  const videoSrc = videoTheme === 'compliance'
    ? '/videos/compliance-rules.mp4'
    : videoTheme === 'solver'
      ? '/videos/problem-solver.webm'
      : '/videos/hero-bg.webm';

  const videoType = videoSrc.endsWith('.mp4') ? 'video/mp4' : 'video/webm';

  useEffect(() => {
    if (videoRef.current) {
      setVideoLoaded(false);
      videoRef.current.load();
      if (isVideoPlaying) {
        videoRef.current.play().catch(() => {});
      }
    }
  }, [videoTheme]);

  const toggleVideoPlayback = () => {
    if (!videoRef.current) return;
    if (isVideoPlaying) {
      videoRef.current.pause();
      setIsVideoPlaying(false);
    } else {
      videoRef.current.play().then(() => {
        setIsVideoPlaying(true);
      }).catch(() => {});
    }
  };

  const themes = ['compliance', 'solver', 'neural'];
  const switchTheme = () => {
    setVideoTheme(prev => {
      const idx = themes.indexOf(prev);
      return themes[(idx + 1) % themes.length];
    });
  };

  return (
    <section style={{
      position: 'relative',
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '100px 24px 60px',
      overflow: 'hidden',
      background: 'var(--landing-hero-bg)',
    }}>
      {/* ── Problem Solver & Compliance Background Video ── */}
      <video
        key={videoSrc}
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        onCanPlay={() => setVideoLoaded(true)}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          zIndex: 0,
          opacity: videoLoaded
            ? (videoTheme === 'compliance'
                ? (isDark ? 0.42 : 0.28)
                : videoTheme === 'solver'
                  ? (isDark ? 0.38 : 0.25)
                  : (isDark ? 0.35 : 0.22))
            : 0,
          filter: videoTheme === 'compliance'
            ? (isDark
                ? 'brightness(0.92) contrast(1.15) saturate(1.1)'
                : 'brightness(1.02) contrast(1.05) saturate(1.05)')
            : videoTheme === 'solver'
              ? (isDark
                  ? 'brightness(0.85) contrast(1.1) saturate(1.1)'
                  : 'brightness(1.02) contrast(1.05) saturate(1.05)')
              : (isDark
                  ? 'brightness(0.9) contrast(1.15) hue-rotate(205deg)'
                  : 'brightness(1.05) contrast(1.05) hue-rotate(205deg)'),
          transition: 'opacity 0.7s ease-in-out',
          pointerEvents: 'none',
        }}
      >
        <source src={videoSrc} type={videoType} />
      </video>

      {/* ── Thematic Mesh & Glassmorphic Overlay Layer ── */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          pointerEvents: 'none',
          background: isDark
            ? (videoTheme === 'compliance'
                ? 'radial-gradient(ellipse 90% 70% at 50% 35%, rgba(15, 23, 42, 0.72) 0%, rgba(12, 14, 20, 0.88) 80%, var(--bg-app) 100%)'
                : videoTheme === 'solver'
                  ? 'radial-gradient(ellipse 90% 70% at 50% 35%, rgba(15, 23, 42, 0.74) 0%, rgba(12, 14, 20, 0.90) 80%, var(--bg-app) 100%)'
                  : 'radial-gradient(ellipse 90% 65% at 50% 35%, rgba(30, 27, 75, 0.42) 0%, rgba(12, 14, 20, 0.82) 75%, var(--bg-app) 100%)')
            : (videoTheme === 'compliance'
                ? 'radial-gradient(ellipse 90% 70% at 50% 35%, rgba(255, 255, 255, 0.80) 0%, rgba(248, 250, 252, 0.93) 80%, var(--bg-app) 100%)'
                : videoTheme === 'solver'
                  ? 'radial-gradient(ellipse 90% 70% at 50% 35%, rgba(255, 255, 255, 0.82) 0%, rgba(248, 250, 252, 0.94) 80%, var(--bg-app) 100%)'
                  : 'radial-gradient(ellipse 90% 65% at 50% 35%, rgba(238, 242, 255, 0.55) 0%, rgba(255, 255, 255, 0.88) 75%, var(--bg-app) 100%)'),
          backdropFilter: 'blur(2px)',
          WebkitBackdropFilter: 'blur(2px)',
        }}
      />

      {/* ── Problem Solver Controls & Status Pill ── */}
      <div
        style={{
          position: 'absolute',
          bottom: 20,
          right: 24,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
        }}
      >
        {/* Toggle Theme / Scene Switcher */}
        {/* <button
          onClick={switchTheme}
          title="Switch background scene"
          aria-label="Switch background scene"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 99,
            fontSize: '0.72rem',
            fontWeight: 600,
            cursor: 'pointer',
            background: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.9)',
            color: 'var(--text-2)',
            border: '1px solid var(--border)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            boxShadow: 'var(--shadow-sm)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.color = 'var(--text-1)';
            e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.45)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.color = 'var(--text-2)';
            e.currentTarget.style.borderColor = 'var(--border)';
          }}
        >
          <RefreshCw size={11} />
          <span>
            {videoTheme === 'compliance'
              ? 'Compliance & Regulations'
              : videoTheme === 'solver'
                ? 'Problem Solvers Floor'
                : 'AI Neural Stream'}
          </span>
        </button> */}

        {/* Play / Pause Toggle Button */}
        {/* <button
          onClick={toggleVideoPlayback}
          // title={isVideoPlaying ? 'Pause background motion' : 'Resume background motion'}
          // aria-label={isVideoPlaying ? 'Pause video motion' : 'Play video motion'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 99,
            fontSize: '0.72rem',
            fontWeight: 600,
            cursor: 'pointer',
            background: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.9)',
            color: 'var(--text-2)',
            border: '1px solid var(--border)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            boxShadow: 'var(--shadow-sm)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.color = 'var(--text-1)';
            e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.45)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.color = 'var(--text-2)';
            e.currentTarget.style.borderColor = 'var(--border)';
          }}
        >
        </button> */}
      </div>

      {/* ── Hero Foreground Content ── */}
      <div style={{ position: 'relative', zIndex: 2, maxWidth: 760, margin: '0 auto', textAlign: 'center' }}>
        {/* Badge */}
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 7,
            background: 'rgba(79,70,229,0.08)', border: '1px solid rgba(79,70,229,0.2)',
            color: '#4338CA', borderRadius: 99, padding: '5px 14px',
            fontSize: '0.78rem', fontWeight: 600, marginBottom: 28,
          }}>
            <Sparkles size={13} /> Introducing SolveX
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.5 }}
          style={{ fontFamily: 'Outfit, sans-serif', fontSize: 'clamp(2.5rem, 6vw, 4rem)', fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1.1, color: 'var(--text-1)', marginBottom: 20 }}
        >
          Resolve complaints<br />
          <span style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 60%, #EC4899 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            10× faster
          </span> with AI
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}
          style={{ fontSize: '1.1rem', color: 'var(--text-2)', lineHeight: 1.75, marginBottom: 36, maxWidth: 520, margin: '0 auto 36px' }}
        >
          Automatically categorize, prioritize, and route customer complaints. Powered by machine learning — no manual sorting ever again.
        </motion.p>

        {/* CTA row */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5 }}
          style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 14 }}
        >
          <Link to="/register" className="btn btn-primary" style={{ padding: '11px 24px', fontSize: '0.95rem' }}>
            Get started for free <ArrowRight size={16} />
          </Link>
          <Link to="/login" className="btn btn-secondary" style={{ padding: '11px 24px', fontSize: '0.95rem' }}>
            Sign in to dashboard
          </Link>
        </motion.div>

        {/* Stats strip */}
        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6 }}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, maxWidth: 580, margin: '0 auto' }}
        >
          {[
            { end: 536, suffix: '+', label: 'Issues Resolved' },
            { end: accuracy.end, suffix: accuracy.suffix, label: 'AI Accuracy' },
            { end: 1, suffix: '.2d', label: 'Avg Resolution' },
            { end: activeUsers, suffix: '+', label: 'Active Users' },
          ].map((s, i) => (
            <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, padding: '16px 12px', textAlign: 'center', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-1)', fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.03em', lineHeight: 1 }}>
                <Counter end={s.end} suffix={s.suffix} />
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-3)', fontWeight: 500, marginTop: 5 }}>{s.label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

/* ─── Features ───────────────────────────────── */
const FEATURES = [
  { icon: Brain,    color: '#4F46E5', bg: '#EEF2FF', title: 'AI Categorization',     desc: 'NLP automatically classifies complaints into departments with 93.9% accuracy.' },
  { icon: Zap,      color: '#D97706', bg: '#FEF3C7', title: 'Auto Priority',          desc: 'Detect urgency from tone and keywords — critical issues skip the queue.' },
  { icon: Target,   color: '#DC2626', bg: '#FEE2E2', title: 'Smart Routing',          desc: 'Instantly dispatch tickets to the best-equipped agent or team.' },
  { icon: Clock,    color: '#059669', bg: '#D1FAE5', title: 'Real-time Tracking',     desc: 'Live status updates keep customers informed at every step.' },
  { icon: BarChart3,color: '#7C3AED', bg: '#EDE9FE', title: 'Analytics Dashboard',   desc: 'Actionable insights on resolution times and agent performance.' },
  { icon: Globe,    color: '#0EA5E9', bg: '#E0F2FE', title: 'Multi-language Support', desc: 'Translate and handle complaints from 40+ languages automatically.' },
];

const Features = () => (
  <section id="features" style={{ ...S.section, background: 'var(--bg-card)' }}>
    <div style={S.container}>
      <div style={S.sectionHead}>
        <motion.h2 initial={{ opacity:0,y:16 }} whileInView={{ opacity:1,y:0 }} viewport={{ once:true }} style={S.h2}>
          Everything you need
        </motion.h2>
        <p style={S.sub}>One platform to handle every complaint, end to end.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        {FEATURES.map((f, i) => (
          <motion.div
            key={i}
            initial={{ opacity:0, y:16 }}
            whileInView={{ opacity:1, y:0 }}
            viewport={{ once:true }}
            transition={{ delay: i * 0.07 }}
            className="card-hover"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: '24px', boxShadow: 'var(--shadow-sm)' }}
          >
            <div style={{ width: 44, height: 44, borderRadius: 12, background: f.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <f.icon size={20} color={f.color} />
            </div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-1)', marginBottom: 8, fontFamily: 'Outfit, sans-serif' }}>{f.title}</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-2)', lineHeight: 1.65 }}>{f.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

/* ─── How It Works ───────────────────────────── */
const STEPS = [
  { num: '01', icon: MessageSquareWarning, title: 'Submit',     desc: 'Customer submits via web, email, or API.' },
  { num: '02', icon: Brain,               title: 'AI Analysis', desc: 'Engine reads, understands, and categorizes.' },
  { num: '03', icon: Target,              title: 'Auto-Route',  desc: 'Ticket dispatched to the right agent.' },
  { num: '04', icon: CheckCircle,         title: 'Resolved',    desc: 'Agent resolves with AI-suggested responses.' },
];

const HowItWorks = () => (
  <section id="how-it-works" style={{ ...S.section, background: 'var(--bg-app)' }}>
    <div style={S.container}>
      <div style={S.sectionHead}>
        <motion.h2 initial={{ opacity:0,y:16 }} whileInView={{ opacity:1,y:0 }} viewport={{ once:true }} style={S.h2}>
          How it works
        </motion.h2>
        <p style={S.sub}>From submission to resolution in four simple steps.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 24, position: 'relative' }}>
        {STEPS.map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity:0, y:20 }}
            whileInView={{ opacity:1, y:0 }}
            viewport={{ once:true }}
            transition={{ delay: i * 0.1 }}
            style={{ textAlign: 'center' }}
          >
            <div style={{
              width: 56, height: 56, borderRadius: '50%', margin: '0 auto 20px',
              background: 'var(--bg-card)', border: '2px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: 'var(--shadow-md)',
              fontSize: '0.9rem', fontWeight: 800, color: '#4F46E5', fontFamily: 'Outfit, sans-serif',
            }}>{s.num}</div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-1)', marginBottom: 8, fontFamily: 'Outfit, sans-serif' }}>{s.title}</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-2)', lineHeight: 1.6 }}>{s.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

/* ─── Social Proof / Logos strip ─────────────── */
const SocialProof = () => (
  <section style={{ padding: '40px 24px', background: 'var(--bg-card)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
    <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center' }}>
      <p style={{ fontSize: '0.78rem', color: 'var(--text-3)', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 28 }}>
        Trusted by teams at
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 48, flexWrap: 'wrap' }}>
        {['TechCorp', 'RetailHub', 'GlobalBank', 'StartupX', 'MediaGroup'].map(name => (
          <span key={name} style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: '1rem', color: 'var(--text-3)', letterSpacing: '-0.02em' }}>{name}</span>
        ))}
      </div>
    </div>
  </section>
);

/* ─── Testimonials ───────────────────────────── */
const Testimonials = () => {
  const items = TESTIMONIALS?.length ? TESTIMONIALS : [
    { name:'Sarah Jenkins', role:'Support Lead, TechCorp',       text:'SmartResolve cut our response time by 40%. The AI accuracy is outstanding.' },
    { name:'Mark Liu',      role:'CEO, RetailHub',               text:'We handle 500+ complaints daily. Nothing falls through the cracks anymore.' },
    { name:'Priya Nair',    role:'Customer Success, GlobalBank', text:'The dashboard insights transformed how we measure our support team KPIs.' },
    { name:'James Okafor',  role:'Ops Director, StartupX',      text:'Setup took 10 minutes. We saw clear ROI within the first week of use.' },
  ];

  return (
    <section id="testimonials" style={{ ...S.section, background: 'var(--bg-app)' }}>
      <div style={S.container}>
        <div style={S.sectionHead}>
          <motion.h2 initial={{ opacity:0,y:16 }} whileInView={{ opacity:1,y:0 }} viewport={{ once:true }} style={S.h2}>
            Trusted by teams worldwide
          </motion.h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
          {items.slice(0, 4).map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity:0, y:16 }}
              whileInView={{ opacity:1, y:0 }}
              viewport={{ once:true }}
              transition={{ delay: i * 0.08 }}
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, boxShadow: 'var(--shadow-sm)' }}
            >
              <div style={{ display: 'flex', gap: 2, marginBottom: 14 }}>
                {[...Array(5)].map((_,si) => <Star key={si} size={14} fill="#F59E0B" color="#F59E0B" />)}
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-2)', lineHeight: 1.7, marginBottom: 18 }}>
                "{t.text || t.content}"
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#4F46E5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '0.8rem', fontWeight: 700, flexShrink: 0 }}>
                  {(t.name || t.author || 'U').split(' ').map(n=>n[0]).join('').slice(0,2)}
                </div>
                <div>
                  <p style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-1)' }}>{t.name || t.author}</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-3)' }}>{t.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ─── FAQ ────────────────────────────────────── */
const FaqSection = () => {
  const [open, setOpen] = useState(null);
  const faqs = FAQ?.length ? FAQ.map(f => ({ q: f.q || f.question, a: f.a || f.answer })) : [
    { q:'How accurate is the AI categorization?', a:'Our AI achieves 93.9% test accuracy (0.73 macro-F1) trained on real e-commerce complaint data across 22 categories.' },
    { q:'Can it integrate with our existing tools?', a:'Yes — Salesforce, Zendesk, Intercom out of the box, plus a full REST API for custom integrations.' },
    { q:'What languages are supported?', a:'We support 40+ languages with automatic detection and translation built in.' },
    { q:'Is my data secure?', a:'Enterprise-grade AES-256 encryption. SOC2 compliant and GDPR-ready. Your data is never used for model training without consent.' },
  ];

  return (
    <section id="faq" style={{ ...S.section, background: 'var(--bg-card)' }}>
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '0 24px' }}>
        <div style={S.sectionHead}>
          <motion.h2 initial={{ opacity:0,y:16 }} whileInView={{ opacity:1,y:0 }} viewport={{ once:true }} style={S.h2}>
            Frequently asked questions
          </motion.h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {faqs.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity:0 }} whileInView={{ opacity:1 }} viewport={{ once:true }} transition={{ delay: i * 0.05 }}
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', boxShadow: 'var(--shadow-xs)' }}
            >
              <button
                onClick={() => setOpen(open === i ? null : i)}
                style={{ width: '100%', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', gap: 16 }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-subtle)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-1)', flex: 1 }}>{f.q}</span>
                {open === i
                  ? <ChevronUp size={16} color="var(--text-3)" style={{ flexShrink: 0 }} />
                  : <ChevronDown size={16} color="var(--text-3)" style={{ flexShrink: 0 }} />
                }
              </button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    initial={{ height:0, opacity:0 }} animate={{ height:'auto', opacity:1 }} exit={{ height:0, opacity:0 }}
                    transition={{ duration:0.2 }} style={{ overflow:'hidden' }}
                  >
                    <p style={{ padding: '4px 20px 18px', fontSize: '0.875rem', color: 'var(--text-2)', lineHeight: 1.7 }}>{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ─── CTA Banner ─────────────────────────────── */
const CTABanner = () => (
  <section style={{ padding: '80px 24px', background: '#4F46E5' }}>
    <div style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
      <motion.div initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }}>
        <h2 style={{ fontFamily:'Outfit, sans-serif', fontSize:'clamp(1.75rem,3vw,2.25rem)', fontWeight:900, letterSpacing:'-0.03em', color:'#FFFFFF', marginBottom:14 }}>
          Ready to transform your support?
        </h2>
        <p style={{ fontSize:'1rem', color:'rgba(255,255,255,0.75)', marginBottom:32 }}>
          Join 1,200+ teams already resolving complaints 10× faster.
        </p>
        <div style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
          <Link to="/register" style={{ display:'inline-flex', alignItems:'center', gap:8, background:'#FFFFFF', color:'#4F46E5', padding:'11px 24px', borderRadius:10, fontWeight:700, fontSize:'0.95rem', textDecoration:'none', boxShadow:'0 4px 14px rgba(0,0,0,0.15)' }}>
            Get Started Free <ArrowRight size={16} />
          </Link>
          <Link to="/login" style={{ display:'inline-flex', alignItems:'center', gap:8, background:'rgba(255,255,255,0.12)', color:'#FFFFFF', padding:'11px 24px', borderRadius:10, fontWeight:600, fontSize:'0.95rem', textDecoration:'none', border:'1px solid rgba(255,255,255,0.25)' }}>
            Sign in
          </Link>
        </div>
      </motion.div>
    </div>
  </section>
);

/* ─── Footer ─────────────────────────────────── */
const Footer = () => (
  <footer style={{ background: '#0D0F14', color: '#8B92A5', padding: '56px 24px 32px' }}>
    <div style={{ maxWidth: 1080, margin: '0 auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 40, marginBottom: 48 }}>
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:9, marginBottom:14 }}>
            <div style={{ width:28, height:28, borderRadius:8, background:'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Star size={13} color="white" fill="white" />
            </div>
            <span style={{ fontFamily:'Outfit, sans-serif', fontWeight:800, fontSize:'0.95rem', color:'#F2F4F8' }}>SolveX</span>
          </div>
          <p style={{ fontSize:'0.825rem', lineHeight:1.7 }}>AI-powered complaint management that resolves issues faster.</p>
        </div>
        {[
          { title:'Product', links:['Features','Integrations','Pricing','Changelog'] },
          { title:'Company', links:['About','Blog','Careers','Contact'] },
          { title:'Legal',   links:['Privacy','Terms','Security','Cookies'] },
        ].map(col => (
          <div key={col.title}>
            <p style={{ fontSize:'0.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'#566175', marginBottom:16 }}>{col.title}</p>
            {col.links.map(l => {
              if (l === 'Terms') {
                return (
                  <Link key={l} to="/terms" style={{ display:'block', fontSize:'0.825rem', color:'#8B92A5', textDecoration:'none', marginBottom:10, transition:'color 0.15s' }}
                    onMouseEnter={e => e.target.style.color='#F2F4F8'}
                    onMouseLeave={e => e.target.style.color='#8B92A5'}
                  >{l}</Link>
                );
              }
              return (
                <a key={l} href="#" style={{ display:'block', fontSize:'0.825rem', color:'#8B92A5', textDecoration:'none', marginBottom:10, transition:'color 0.15s' }}
                  onMouseEnter={e => e.target.style.color='#F2F4F8'}
                  onMouseLeave={e => e.target.style.color='#8B92A5'}
                >{l}</a>
              );
            })}
          </div>
        ))}
      </div>
      <div style={{ borderTop:'1px solid #252D3D', paddingTop:24, display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:12 }}>
        <p style={{ fontSize:'0.78rem' }}>© {new Date().getFullYear()} SolveX. All rights reserved.</p>

        <p style={{ fontSize:'0.78rem' }}>Built with ❤️ using React & Vite</p>
      </div>
    </div>
  </footer>
);

/* ─── Page ───────────────────────────────────── */
const Landing = () => (
  <div style={{ minHeight: '100vh', overflowX: 'hidden', fontFamily: 'Inter, sans-serif' }}>
    <Nav />
    <Hero />
    <SocialProof />
    <Features />
    <HowItWorks />
    <Testimonials />
    <FaqSection />
    <CTABanner />
    <Footer />
  </div>
);

export default Landing;
