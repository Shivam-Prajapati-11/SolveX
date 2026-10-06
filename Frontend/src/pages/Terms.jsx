import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldAlert, AlertTriangle, ArrowLeft, Star, FileText,
  Lock, Database, CheckCircle, Scale, Info, HelpCircle
} from 'lucide-react';

export default function Terms() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8" style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2.5 no-underline group">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform"
                style={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
              >
                <Star size={16} className="text-white fill-white" />
              </div>
              <span className="font-bold text-lg" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--text-primary)' }}>
                SolveX
              </span>
            </Link>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold" style={{ background: 'rgba(79,70,229,0.1)', color: '#4F46E5', border: '1px solid rgba(79,70,229,0.2)' }}>
              Legal Documentation
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border transition-colors cursor-pointer"
              style={{ background: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              <ArrowLeft size={14} /> Back
            </button>
            <Link
              to="/register"
              className="btn btn-primary text-xs px-4 py-2 rounded-lg no-underline font-semibold"
            >
              Create Account
            </Link>
          </div>
        </div>

        {/* Title banner */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2"
        >
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Terms & Conditions and Platform Rules
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Effective Date: September 2026 · Last Updated: September 2026
          </p>
        </motion.div>

        {/* IMPORTANT NOTICE / DATA LOSS HIGHLIGHT CARD */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-5 sm:p-6 rounded-2xl border relative overflow-hidden"
          style={{
            background: 'rgba(239, 68, 68, 0.04)',
            borderColor: 'rgba(239, 68, 68, 0.25)',
          }}
        >
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#DC2626' }}>
              <ShieldAlert size={22} />
            </div>
            <div className="space-y-2">
              <h2 className="text-base font-bold text-red-600 dark:text-red-400">
                CRITICAL NOTICE: Data Loss & Limitation of Liability
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <strong>SolveX and its operators expressly state that data loss is not our responsibility.</strong> While we employ industry-standard cloud databases and security practices, you acknowledge and agree that you are solely responsible for keeping independent offline or external backups of any critical complaint data, receipts, warranties, order IDs, images, and attachments submitted through the platform.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Document Content Sections */}
        <div className="space-y-6">

          {/* Section 1 */}
          <section className="card p-6 rounded-2xl border space-y-3" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2.5 text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              <Scale size={18} style={{ color: '#4F46E5' }} />
              <h3>1. Acceptance of Terms</h3>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              By registering an account, submitting a complaint, accessing the dashboard, or utilizing any automated machine learning features provided by SolveX ("the Service"), you agree to be bound by these Terms & Conditions. If you do not agree to all terms, you must immediately cease use of the platform.
            </p>
          </section>

          {/* Section 2 */}
          <section className="card p-6 rounded-2xl border space-y-3" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2.5 text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              <CheckCircle size={18} style={{ color: '#10B981' }} />
              <h3>2. User Conduct & Platform Rules</h3>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Users agree to abide by the following operational and behavioral standards:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
              <li><strong>Authentic Information:</strong> All complaints, contact details, product descriptions, and uploaded evidence must be truthful and accurate.</li>
              <li><strong>Prohibited Content:</strong> You must not submit harassing, defamatory, obscene, fraudulent, abusive, or unlawful material.</li>
              <li><strong>No System Abuse:</strong> Automated spamming, scraping, denial-of-service attempts, reverse engineering, or exploiting API endpoints is strictly prohibited.</li>
              <li><strong>Account Security:</strong> You are responsible for maintaining the confidentiality of your login credentials and for all activities under your account.</li>
            </ul>
          </section>

          {/* Section 3 - EXPLICIT DATA LOSS SPECIFICATION */}
          <section className="card p-6 rounded-2xl border space-y-4" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2.5 text-base font-bold text-amber-600 dark:text-amber-400">
              <Database size={18} />
              <h3>3. Data Loss, Storage, & System Availability Disclaimer</h3>
            </div>
            
            <div className="space-y-3 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              <p>
                <strong>3.1 No Liability for Data Loss:</strong> Under no circumstances shall SolveX, its developers, host providers, or affiliates be liable for any loss of data, lost tickets, deleted comments, corrupted files, missing attachments, database outages, or system resets.
              </p>
              <p>
                <strong>3.2 User Backup Obligation:</strong> The platform is designed as an interactive management and routing utility. It is not an archival record repository. You must maintain separate records of all essential transactions, proofs of purchase, serial numbers, and correspondence.
              </p>
              <p>
                <strong>3.3 Service Availability & Downtime:</strong> The Service is provided on an <em>"AS IS"</em> and <em>"AS AVAILABLE"</em> basis. Maintenance, updates, infrastructure outages, or unforeseen cyber events may result in temporary unavailability or loss of cached predictions without prior notice.
              </p>
              <p>
                <strong>3.4 Third-Party Hosting:</strong> SolveX relies on third-party cloud database and storage providers. We do not guarantee permanent or perpetual storage of uploaded images, documents, or complaint histories.
              </p>
            </div>
          </section>

          {/* Section 4 */}
          <section className="card p-6 rounded-2xl border space-y-3" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2.5 text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              <Info size={18} style={{ color: '#06B6D4' }} />
              <h3>4. AI & Machine Learning Classification Disclaimer</h3>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              SolveX incorporates automated Natural Language Processing (NLP) and Machine Learning models to evaluate and categorize text descriptions. While the model achieves a high benchmark (93.9%~ test accuracy across 22 complaint categories), automated categorizations, priority assignments, and routing suggestions are advisory. Human review may override automated recommendations at any time.
            </p>
          </section>

          {/* Section 5 */}
          <section className="card p-6 rounded-2xl border space-y-3" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2.5 text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              <Lock size={18} style={{ color: '#8B5CF6' }} />
              <h3>5. Privacy & Data Handling</h3>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              We respect your privacy. Complaint details are processed exclusively for ticket resolution, automated triage, and administrative reporting. We do not sell user personal data to third parties. For questions regarding account deletion or data cleanup, contact system administrators.
            </p>
          </section>

          {/* Section 6 */}
          <section className="card p-6 rounded-2xl border space-y-3" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2.5 text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              <HelpCircle size={18} style={{ color: '#F59E0B' }} />
              <h3>6. Termination & Modifications</h3>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              SolveX reserves the right to suspend or terminate accounts that violate these rules or engage in abusive behavior. We may update these Terms from time to time. Continued use of the platform after updates constitutes acceptance of the modified Terms.
            </p>
          </section>

        </div>

        {/* Footer info & Return button */}
        <div className="pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-4" style={{ borderColor: 'var(--border-color)' }}>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            © {new Date().getFullYear()} SolveX Platform. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-xs font-medium hover:underline" style={{ color: 'var(--accent)' }}>
              Home
            </Link>
            <Link to="/login" className="text-xs font-medium hover:underline" style={{ color: 'var(--accent)' }}>
              Sign In
            </Link>
            <Link to="/register" className="text-xs font-medium hover:underline" style={{ color: 'var(--accent)' }}>
              Register
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
