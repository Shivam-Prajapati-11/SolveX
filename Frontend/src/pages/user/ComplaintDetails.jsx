import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Paperclip, Send, CheckCircle, Clock } from 'lucide-react';

export default function ComplaintDetails() {
  const { id = 'CMP-101' } = useParams();
  const navigate = useNavigate();

  const steps = ['Submitted', 'Categorized', 'Assigned', 'In Progress', 'Resolved'];
  const currentStep = 3;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 glass hover:bg-[var(--bg-subtle)] rounded-full transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-3xl font-bold gradient-text">Complaint {id}</h1>
            <p className="text-sm text-[var(--text-muted)]">Dashboard / Complaints / {id}</p>
          </div>
        </div>
        <button className="btn btn-secondary flex items-center gap-2">
          <Download size={18} /> Download Report
        </button>
      </div>

      <div className="glass p-6 rounded-xl overflow-hidden">
        <div className="flex justify-between items-center relative max-w-4xl mx-auto">
          <div className="absolute top-1/2 left-0 w-full h-1 bg-[var(--border)] -z-10 -translate-y-1/2"></div>
          <div className="absolute top-1/2 left-0 h-1 -z-10 -translate-y-1/2 transition-all duration-500" style={{ width: `${(currentStep / (steps.length - 1)) * 100}%`, background: 'var(--accent)' }}></div>
          
          {steps.map((step, i) => (
            <div key={step} className="flex flex-col items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-300 ${i <= currentStep ? 'shadow-[0_0_15px_rgba(79,70,229,0.5)]' : ''}`}
                style={{
                  background: i <= currentStep ? 'var(--accent)' : 'var(--bg-subtle)',
                  color: i <= currentStep ? '#fff' : 'var(--text-muted)',
                  border: i <= currentStep ? 'none' : '1px solid var(--border)',
                }}
              >
                {i < currentStep ? <CheckCircle size={16} /> : (i === currentStep ? <Clock size={16} className="animate-pulse" /> : <div className="w-2 h-2 rounded-full" style={{ background: 'var(--text-muted)' }}></div>)}
              </div>
              <span className={`text-xs font-medium hidden sm:block`} style={{ color: i <= currentStep ? 'var(--text-1)' : 'var(--text-muted)' }}>{step}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="glass p-6 rounded-xl space-y-4">
            <h2 className="text-xl font-semibold border-b border-[var(--glass-border)] pb-3">Description</h2>
            <h3 className="font-medium text-lg">Network connectivity issues on 4th floor</h3>
            <p className="text-[var(--text-secondary)] leading-relaxed">The office network has been down since morning on the entire 4th floor. We are unable to access internal portals or external sites. This is severely affecting work for the operations team. We have tried restarting the routers but it did not help.</p>
            
            <h3 className="font-semibold pt-4">Attachments</h3>
            <div className="flex gap-4 flex-wrap">
              <div className="flex items-center gap-2 bg-[var(--bg-subtle)] p-3 rounded-lg border border-[var(--glass-border)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors">
                 <Paperclip size={16} style={{ color: 'var(--info)' }} /> 
                 <span className="text-sm">screenshot_error.png</span>
              </div>
            </div>
          </div>

          <div className="glass p-6 rounded-xl space-y-4">
            <h2 className="text-xl font-semibold border-b border-[var(--glass-border)] pb-3">Comments</h2>
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
              <div className="bg-[var(--bg-subtle)] p-4 rounded-lg border border-[var(--glass-border)]">
                <div className="flex justify-between items-start mb-2">
                   <p className="text-sm font-semibold" style={{ color: 'var(--info)' }}>System</p>
                   <p className="text-xs text-[var(--text-muted)]">2 hours ago</p>
                </div>
                <p className="text-sm">Complaint auto-assigned to IT Department based on smart categorization.</p>
              </div>
              <div className="bg-[var(--bg-subtle)] p-4 rounded-lg border border-[var(--glass-border)]">
                <div className="flex justify-between items-start mb-2">
                   <p className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>John Doe (IT Support)</p>
                   <p className="text-xs text-[var(--text-muted)]">1 hour ago</p>
                </div>
                <p className="text-sm">I'm looking into this right now. It seems to be a switch failure in the server room.</p>
              </div>
            </div>
            <div className="flex gap-2 pt-4">
              <input type="text" placeholder="Add a comment..." className="form-input flex-1" />
              <button className="btn btn-primary px-4"><Send size={18} /></button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="glass p-6 rounded-xl space-y-4">
            <h2 className="text-xl font-semibold border-b border-[var(--glass-border)] pb-3">Information</h2>
            <div className="space-y-4 text-sm">
              <div className="flex justify-between items-center"><span className="text-[var(--text-muted)]">Category</span> <span className="bg-[var(--info-soft)] px-2 py-1 rounded-md font-medium" style={{ color: 'var(--info)' }}>IT & Network</span></div>
              <div className="flex justify-between items-center"><span className="text-[var(--text-muted)]">Priority</span> <span className="badge-high px-2 py-1 rounded-md">High</span></div>
              <div className="flex justify-between items-center"><span className="text-[var(--text-muted)]">Department</span> <span>Operations</span></div>
              <div className="flex justify-between items-center"><span className="text-[var(--text-muted)]">Assigned To</span> <span>John Doe</span></div>
              <div className="flex justify-between items-center"><span className="text-[var(--text-muted)]">Created</span> <span>Aug 6, 2026</span></div>
              <div className="flex justify-between items-center"><span className="text-[var(--text-muted)]">Updated</span> <span>Aug 6, 2026 (1 hour ago)</span></div>
            </div>
          </div>

          <div className="glass p-6 rounded-xl space-y-4 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-[var(--accent-soft)] blur-3xl rounded-full"></div>
            <h2 className="text-xl font-semibold flex items-center gap-2" style={{ color: 'var(--accent)' }}>
               <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
               AI Prediction
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Based on the description, this was automatically categorized as <b style={{ color: 'var(--text-1)' }}>IT & Network</b> with <b style={{ color: 'var(--danger)' }}>High</b> priority. 
              <br/><br/>
              Keywords detected: <span className="bg-[var(--bg-subtle)] px-1 rounded text-xs">network down</span> <span className="bg-[var(--bg-subtle)] px-1 rounded text-xs">severely affecting</span>
            </p>
          </div>
          
          <div className="glass p-6 rounded-xl">
             <h2 className="text-xl font-semibold mb-4 border-b border-[var(--glass-border)] pb-3">Timeline</h2>
             <div className="space-y-6 border-l-2 ml-3 pl-5 relative py-2" style={{ borderColor: 'var(--border)' }}>
                <div className="relative">
                   <div className="absolute -left-[27px] top-1 w-3 h-3 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.8)] ring-4 ring-[var(--glass-bg)]" style={{ background: 'var(--info)' }}></div>
                   <p className="text-sm font-medium">In Progress</p>
                   <p className="text-xs text-[var(--text-muted)]">Aug 6, 11:15 AM</p>
                </div>
                <div className="relative">
                   <div className="absolute -left-[27px] top-1 w-3 h-3 rounded-full ring-4 ring-[var(--glass-bg)]" style={{ background: 'var(--text-muted)' }}></div>
                   <p className="text-sm font-medium">Assigned to John Doe</p>
                   <p className="text-xs text-[var(--text-muted)]">Aug 6, 10:30 AM</p>
                </div>
                <div className="relative">
                   <div className="absolute -left-[27px] top-1 w-3 h-3 rounded-full ring-4 ring-[var(--glass-bg)]" style={{ background: 'var(--text-muted)' }}></div>
                   <p className="text-sm font-medium">AI Categorized</p>
                   <p className="text-xs text-[var(--text-muted)]">Aug 6, 09:05 AM</p>
                </div>
                <div className="relative">
                   <div className="absolute -left-[27px] top-1 w-3 h-3 rounded-full ring-4 ring-[var(--glass-bg)]" style={{ background: 'var(--text-muted)' }}></div>
                   <p className="text-sm font-medium">Complaint Submitted</p>
                   <p className="text-xs text-[var(--text-muted)]">Aug 6, 09:00 AM</p>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
