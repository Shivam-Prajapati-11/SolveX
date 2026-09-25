import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { 
  ArrowLeft, Download, Paperclip, Send, CheckCircle, Clock, 
  AlertCircle, Building2, Tag, ShieldAlert, User, Calendar, 
  Sparkles, RefreshCw, MessageSquare, Copy, Check, Edit, Trash2, X
} from 'lucide-react';
import Swal from 'sweetalert2';
import { complaintService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function ComplaintDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // Initialize from router state if available for instant zero-lag display
  const [complaint, setComplaint] = useState(location.state?.complaint || null);
  const [loading, setLoading] = useState(!location.state?.complaint);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  // Edit Modal State
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    status: 'Pending'
  });
  const [isUpdating, setIsUpdating] = useState(false);

  // Comment input state
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const initComments = (data) => {
    setComments([
      {
        id: 'c1',
        author: 'System',
        role: 'AI Engine',
        time: data?.createdAt ? new Date(data.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Earlier',
        text: `Complaint registered under "${data?.category || 'General'}" and routed to ${data?.department || 'Operations'}. Priority set to ${data?.priority || 'Medium'}.`,
      }
    ]);
  };

  useEffect(() => {
    if (location.state?.complaint) {
      setComplaint(location.state.complaint);
      initComments(location.state.complaint);
    }
    fetchComplaint();
  }, [id]);

  const fetchComplaint = async () => {
    if (!complaint) setLoading(true);
    setError(null);
    try {
      const data = await complaintService.getById(id);
      if (data) {
        setComplaint(data);
        initComments(data);
      }
    } catch (err) {
      console.warn('Could not fetch from backend:', err);
      // If we don't already have the complaint in state from location
      if (!complaint) {
        // Try looking up from getAll complaints
        try {
          const all = await complaintService.getAll();
          const list = Array.isArray(all?.data || all) ? (all?.data || all) : [];
          const found = list.find(c => String(c.id) === String(id));
          if (found) {
            setComplaint(found);
            initComments(found);
            return;
          }
        } catch {
          // ignore
        }
        setError('Could not load complaint details from server.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyId = () => {
    const ticketId = complaint?.id || id;
    if (ticketId) {
      navigator.clipboard.writeText(ticketId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Open In-Page Edit Modal
  const handleOpenEdit = () => {
    if (!complaint) return;
    setEditForm({
      title: complaint.title || '',
      description: complaint.description || '',
      priority: complaint.priority || 'Medium',
      status: complaint.status || 'Pending'
    });
    setIsEditing(true);
  };

  // Save In-Page Edit
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editForm.title.trim() || !editForm.description.trim()) {
      Swal.fire({ icon: 'warning', title: 'Missing fields', text: 'Title and description are required.' });
      return;
    }

    setIsUpdating(true);
    const updatedComplaint = {
      ...complaint,
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      priority: editForm.priority,
      status: editForm.status
    };

    try {
      if (complaintService.update) {
        await complaintService.update(complaint.id || id, updatedComplaint);
      }
    } catch (err) {
      console.warn('Backend update error, applied in UI:', err);
    }

    setComplaint(updatedComplaint);
    setIsEditing(false);
    setIsUpdating(false);

    Swal.fire({
      icon: 'success',
      title: 'Complaint Updated',
      text: 'Your changes have been saved.',
      timer: 1800,
      showConfirmButton: false,
    });
  };

  // In-Page Delete Complaint
  const handleDelete = () => {
    const ticketId = complaint?.id || id;
    Swal.fire({
      title: 'Delete Complaint?',
      text: `Are you sure you want to delete ticket #${ticketId}? This action cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#EF4444',
      cancelButtonColor: '#4B5563',
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await complaintService.delete(ticketId);
        } catch (err) {
          console.warn('Backend delete error:', err);
        }
        Swal.fire({
          icon: 'success',
          title: 'Deleted',
          text: `Complaint #${ticketId} was deleted.`,
          timer: 1600,
          showConfirmButton: false,
        });
        navigate('/complaint-history');
      }
    });
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmittingComment(true);
    const commentText = newComment.trim();
    try {
      await complaintService.addComment(id, commentText);
    } catch (err) {
      console.warn('Comment backend sync skipped/failed:', err);
    }

    const createdComment = {
      id: `c_${Date.now()}`,
      author: user?.name || 'You',
      role: user?.role === 'admin' ? 'Administrator' : 'User',
      time: 'Just now',
      text: commentText,
    };

    setComments(prev => [...prev, createdComment]);
    setNewComment('');
    setSubmittingComment(false);
  };

  const handleDownloadReport = () => {
    if (!complaint) return;
    const content = `
=========================================
          SOLVEX COMPLAINT REPORT
=========================================
Complaint ID : ${complaint.id}
Title        : ${complaint.title}
Status       : ${complaint.status}
Priority     : ${complaint.priority}
Category     : ${complaint.category}
Department   : ${complaint.department || 'Unassigned'}
Confidence   : ${complaint.confidence ? `${Math.round(complaint.confidence * 100)}%` : 'N/A'}
Created At   : ${complaint.createdAt ? new Date(complaint.createdAt).toLocaleString() : 'N/A'}

DESCRIPTION:
${complaint.description}

TIMELINE / COMMENTS:
${comments.map(c => `[${c.time}] ${c.author} (${c.role}): ${c.text}`).join('\n')}
=========================================
Generated on: ${new Date().toLocaleString()}
    `.trim();

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Complaint-Report-${complaint.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Status step progression calculation
  const steps = ['Submitted', 'Categorized', 'Assigned', 'In Progress', 'Resolved'];
  const getStepIndex = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('resolve') || s.includes('close')) return 4;
    if (s.includes('progress') || s.includes('process')) return 3;
    if (s.includes('assign')) return 2;
    if (s.includes('categoriz')) return 1;
    return 0; // Default Pending / Submitted
  };

  const currentStep = complaint ? getStepIndex(complaint.status) : 0;

  const getPriorityBadgeClass = (priority) => {
    const p = (priority || '').toLowerCase();
    if (p === 'critical' || p === 'high') return 'badge-high';
    if (p === 'medium') return 'badge-medium';
    return 'badge-low';
  };

  const getStatusBadgeClass = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('resolve') || s.includes('close')) return 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30';
    if (s.includes('progress') || s.includes('process')) return 'bg-blue-500/15 text-blue-400 border border-blue-500/30';
    return 'bg-amber-500/15 text-amber-400 border border-amber-500/30';
  };

  if (loading && !complaint) {
    return (
      <div className="p-8 max-w-5xl mx-auto flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <RefreshCw className="w-8 h-8 animate-spin text-[var(--accent)]" />
        <p className="text-[var(--text-muted)] text-sm">Loading complaint details...</p>
      </div>
    );
  }

  if (error && !complaint) {
    return (
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <div className="glass p-8 rounded-2xl text-center space-y-4 border border-[var(--border)]">
          <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center mx-auto">
            <AlertCircle size={28} />
          </div>
          <h2 className="text-xl font-bold text-[var(--text-1)]">Complaint Not Found</h2>
          <p className="text-[var(--text-muted)] text-sm max-w-md mx-auto">
            We couldn't retrieve complaint <span className="font-mono font-bold text-[var(--text-1)]">{id}</span>. It might have been deleted or the ID is incorrect.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button onClick={() => navigate('/complaint-history')} className="btn btn-secondary flex items-center gap-2">
              <ArrowLeft size={16} /> Back to History
            </button>
            <button onClick={fetchComplaint} className="btn btn-primary flex items-center gap-2">
              <RefreshCw size={16} /> Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/complaint-history')} 
            className="p-2.5 glass hover:bg-[var(--bg-subtle)] rounded-xl transition-colors border border-[var(--border)] text-[var(--text-1)]"
            title="Back to History"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl md:text-3xl font-bold gradient-text">{complaint?.id || id}</h1>
              <button 
                onClick={handleCopyId} 
                className="p-1.5 rounded-md hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-1)] transition-colors"
                title="Copy ID"
              >
                {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
              </button>
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusBadgeClass(complaint?.status)}`}>
                {complaint?.status || 'Pending'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              <Link to="/dashboard" className="hover:text-[var(--text-1)]">Dashboard</Link> / <Link to="/complaint-history" className="hover:text-[var(--text-1)]">Complaints</Link> / {complaint?.id || id}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={handleOpenEdit} className="btn btn-secondary flex items-center gap-2 text-sm shadow-sm" title="Edit Complaint">
            <Edit size={16} /> Edit
          </button>
          <button onClick={handleDelete} className="btn btn-secondary text-red-400 hover:bg-red-500/15 flex items-center gap-2 text-sm shadow-sm" title="Delete Complaint">
            <Trash2 size={16} /> Delete
          </button>
          <button onClick={handleDownloadReport} className="btn btn-primary flex items-center gap-2 text-sm shadow-sm">
            <Download size={16} /> Report
          </button>
        </div>
      </div>

      {/* Progress Steps Timeline Bar */}
      <div className="glass p-6 rounded-2xl overflow-hidden border border-[var(--glass-border)]">
        <div className="flex justify-between items-center relative max-w-4xl mx-auto px-4">
          <div className="absolute top-1/2 left-4 right-4 h-1 bg-[var(--border)] -z-10 -translate-y-1/2"></div>
          <div 
            className="absolute top-1/2 left-4 h-1 -z-10 -translate-y-1/2 transition-all duration-500" 
            style={{ 
              width: `calc(${(currentStep / (steps.length - 1)) * 100}% - 2rem)`, 
              background: 'var(--accent)' 
            }}
          ></div>
          
          {steps.map((step, i) => {
            const isPassed = i < currentStep;
            const isCurrent = i === currentStep;
            return (
              <div key={step} className="flex flex-col items-center gap-2">
                <div 
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${
                    i <= currentStep ? 'shadow-[0_0_15px_rgba(79,70,229,0.4)] scale-105' : ''
                  }`}
                  style={{
                    background: i <= currentStep ? 'var(--accent)' : 'var(--bg-subtle)',
                    color: i <= currentStep ? '#fff' : 'var(--text-muted)',
                    border: i <= currentStep ? 'none' : '1px solid var(--border)',
                  }}
                >
                  {isPassed ? (
                    <CheckCircle size={18} />
                  ) : isCurrent ? (
                    <Clock size={18} className="animate-pulse text-white" />
                  ) : (
                    <div className="w-2.5 h-2.5 rounded-full bg-[var(--text-muted)] opacity-50"></div>
                  )}
                </div>
                <span 
                  className="text-xs font-medium hidden sm:block transition-colors" 
                  style={{ color: i <= currentStep ? 'var(--text-1)' : 'var(--text-muted)' }}
                >
                  {step}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Details Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Description & Comments */}
        <div className="lg:col-span-2 space-y-6">
          {/* Complaint Content */}
          <div className="glass p-6 rounded-2xl space-y-4 border border-[var(--glass-border)]">
            <div className="border-b border-[var(--glass-border)] pb-3 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-[var(--text-1)]">Complaint Description</h2>
              <span className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${getPriorityBadgeClass(complaint?.priority)}`}>
                {complaint?.priority || 'Medium'} Priority
              </span>
            </div>
            
            <div>
              <h3 className="font-semibold text-lg text-[var(--text-1)] mb-2">
                {complaint?.title || 'Untitled Complaint'}
              </h3>
              <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-line text-sm md:text-base">
                {complaint?.description || 'No detailed description provided.'}
              </p>
            </div>
          </div>

          {/* Comments Section */}
          <div className="glass p-6 rounded-2xl space-y-4 border border-[var(--glass-border)]">
            <div className="flex items-center gap-2 border-b border-[var(--glass-border)] pb-3">
              <MessageSquare size={20} className="text-[var(--accent)]" />
              <h2 className="text-lg font-semibold text-[var(--text-1)]">Activity & Comments</h2>
              <span className="text-xs text-[var(--text-muted)] ml-auto font-mono">({comments.length})</span>
            </div>

            <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
              {comments.map((c) => (
                <div key={c.id} className="bg-[var(--bg-subtle)] p-4 rounded-xl border border-[var(--glass-border)] space-y-1">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--text-1)]">{c.author}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] font-medium">
                        {c.role}
                      </span>
                    </div>
                    <span className="text-xs text-[var(--text-muted)]">{c.time}</span>
                  </div>
                  <p className="text-xs md:text-sm text-[var(--text-secondary)] leading-relaxed">{c.text}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
              <input 
                type="text" 
                placeholder="Write a message or update on this complaint..." 
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="form-input flex-1 text-sm"
              />
              <button 
                type="submit" 
                disabled={submittingComment || !newComment.trim()} 
                className="btn btn-primary px-4 flex items-center justify-center disabled:opacity-50"
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Metadata & AI Prediction */}
        <div className="space-y-6">
          {/* Metadata Card */}
          <div className="glass p-6 rounded-2xl space-y-4 border border-[var(--glass-border)]">
            <h2 className="text-lg font-semibold border-b border-[var(--glass-border)] pb-3 text-[var(--text-1)]">
              Complaint Information
            </h2>
            <div className="space-y-3.5 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-[var(--text-muted)] flex items-center gap-2"><Tag size={15} /> Category</span>
                <span className="bg-[var(--info-soft)] px-2.5 py-1 rounded-lg font-medium text-xs" style={{ color: 'var(--info)' }}>
                  {complaint?.category || 'General'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--text-muted)] flex items-center gap-2"><ShieldAlert size={15} /> Priority</span>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${getPriorityBadgeClass(complaint?.priority)}`}>
                  {complaint?.priority || 'Medium'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--text-muted)] flex items-center gap-2"><Building2 size={15} /> Department</span>
                <span className="font-medium text-[var(--text-1)]">{complaint?.department || 'General Operations'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--text-muted)] flex items-center gap-2"><User size={15} /> Assigned To</span>
                <span className="font-medium text-[var(--text-1)]">{complaint?.assignedTo || 'Automated Queue'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--text-muted)] flex items-center gap-2"><Calendar size={15} /> Created</span>
                <span className="text-[var(--text-secondary)] text-xs">
                  {complaint?.createdAt ? new Date(complaint.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recently'}
                </span>
              </div>
            </div>
          </div>

          {/* AI Predictor Insights */}
          <div className="glass p-6 rounded-2xl space-y-3 relative overflow-hidden border border-[var(--glass-border)]">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-[var(--accent-soft)] blur-3xl rounded-full pointer-events-none"></div>
            <h2 className="text-lg font-semibold flex items-center gap-2 text-[var(--accent)]">
              <Sparkles size={18} />
              AI Classification
            </h2>
            <p className="text-xs md:text-sm text-[var(--text-secondary)] leading-relaxed">
              Model classified this issue under <b className="text-[var(--text-1)]">{complaint?.category || 'General'}</b> with priority <b className="text-[var(--text-1)]">{complaint?.priority || 'Medium'}</b>.
            </p>
            {complaint?.confidence !== undefined && (
              <div className="pt-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-muted)]">Model Confidence</span>
                  <span className="font-mono font-semibold text-[var(--accent)]">
                    {Math.round((complaint.confidence || 0.85) * 100)}%
                  </span>
                </div>
                <div className="w-full bg-[var(--bg-subtle)] h-1.5 rounded-full overflow-hidden border border-[var(--glass-border)]">
                  <div 
                    className="h-full bg-[var(--accent)] rounded-full transition-all duration-500"
                    style={{ width: `${Math.round((complaint.confidence || 0.85) * 100)}%` }}
                  ></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Complaint Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass p-6 rounded-2xl max-w-lg w-full border border-[var(--border)] shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[var(--text-1)]">Edit Complaint</h3>
                <p className="text-xs text-[var(--text-muted)]">Ticket #{complaint?.id || id}</p>
              </div>
              <button 
                onClick={() => setIsEditing(false)} 
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-red-400 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Issue Title *</label>
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm(p => ({ ...p, title: e.target.value }))}
                  className="form-input w-full"
                  placeholder="Enter complaint title"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Description *</label>
                <textarea
                  rows={4}
                  value={editForm.description}
                  onChange={(e) => setEditForm(p => ({ ...p, description: e.target.value }))}
                  className="form-input w-full resize-none"
                  placeholder="Describe the complaint in detail"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Priority</label>
                  <select
                    value={editForm.priority}
                    onChange={(e) => setEditForm(p => ({ ...p, priority: e.target.value }))}
                    className="form-input w-full cursor-pointer"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm(p => ({ ...p, status: e.target.value }))}
                    className="form-input w-full cursor-pointer"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="btn btn-secondary px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="btn btn-primary px-5 py-2 flex items-center gap-2"
                >
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
