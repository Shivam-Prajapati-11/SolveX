import { useCallback, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, BrainCircuit, CheckCircle2, ChevronDown, Clock3, FileText, Loader2, MapPin, Mic, Paperclip, Sparkles, UploadCloud, X, Zap, AlertCircle } from 'lucide-react'
import Swal from 'sweetalert2'
import { complaintService } from '../../services/api'

export default function SubmitComplaint() {
  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({ defaultValues: { priority: 'Medium' } })
  const [files, setFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [apiError, setApiError] = useState(null)
  const fileInputRef = useRef(null)
  const description = watch('description', '')

  // Live ML Prediction on user input
  useEffect(() => {
    if (description.trim().length < 15) {
      setAnalysis(null)
      setApiError(null)
      return
    }

    const timer = setTimeout(async () => {
      setIsAnalyzing(true)
      setApiError(null)
      try {
        const res = await complaintService.predictCategory(description)
        const confidencePct = Math.round(res.confidence > 1 ? res.confidence : res.confidence * 100)
        setAnalysis({
          category: res.category,
          confidence: confidencePct,
          priority: res.priority || 'Medium',
          department: res.department || 'General',
          needsReview: res.needsReview || confidencePct < 70,
        })
        setValue('priority', res.priority || 'Medium')
      } catch (err) {
        console.error('ML Prediction error:', err)
        setApiError('Backend ML service offline. Make sure server is running on http://localhost:5000')
      } finally {
        setIsAnalyzing(false)
      }
    }, 450)

    return () => clearTimeout(timer)
  }, [description, setValue])

  const addFiles = useCallback((incoming) => {
    const accepted = Array.from(incoming).filter(file => file.size <= 5 * 1024 * 1024).slice(0, 5 - files.length)
    Promise.all(accepted.map(file => new Promise(resolve => {
      if (!file.type.startsWith('image/')) return resolve({ file, type: 'document' })
      const reader = new FileReader()
      reader.onload = event => resolve({ file, type: 'image', preview: event.target.result })
      reader.readAsDataURL(file)
    }))).then(newFiles => setFiles(existing => [...existing, ...newFiles]))
  }, [files.length])

  const submit = async (data) => {
    setIsSubmitting(true)
    try {
      const response = await complaintService.submit({
        title: data.title,
        description: data.description,
        text: data.description,
      })
      await Swal.fire({
        icon: 'success',
        title: 'Complaint Submitted',
        text: `Your complaint #${response.id} was submitted and routed to ${response.department}.`,
        confirmButtonColor: '#2563EB'
      })
      reset()
      setFiles([])
      setAnalysis(null)
    } catch (err) {
      console.error('Submit error:', err)
      Swal.fire({
        icon: 'error',
        title: 'Could not submit',
        text: err.message || 'Please ensure backend server is running at http://localhost:5000.',
        confirmButtonColor: '#2563EB'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => { reset(); setFiles([]); setAnalysis(null) }

  const record = () => {
    setIsRecording(true)
    window.setTimeout(() => {
      setValue('description', `${description}${description ? ' ' : ''}My laptop battery drains completely within 10 minutes of unplugging.`)
      setIsRecording(false)
    }, 1500)
  }

  // Priority color styling (Red for High, Yellow for Medium, Green for Low)
  const getPriorityBadgeClass = (priority) => {
    const p = (priority || '').toLowerCase()
    if (p === 'high' || p === 'critical') return 'bg-red-500/20 text-red-400 border-red-500/30'
    if (p === 'medium') return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
    return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
  }

  return (
    <div className="complaint-page">
      <header className="complaint-heading">
        <div>
          <p className="eyebrow">COMPLAINT CENTER</p>
          <h1>Tell us what happened</h1>
          <p className="page-intro">Share the details below. Our trained ML model will categorize and route it automatically.</p>
        </div>
        <div className="secure-note"><CheckCircle2 size={16} /> Encrypted & Secured</div>
      </header>

      <div className="complaint-layout">
        <section className="complaint-form-card">
          <div className="form-card-header">
            <div>
              <h2>Complaint details</h2>
              <p>Fields marked with * are required.</p>
            </div>
            <span className="step-pill">1 of 1</span>
          </div>

          <form onSubmit={handleSubmit(submit)} className="complaint-form">
            <label>What is the issue? <span>*</span>
              <input
                {...register('title', { required: 'Please give your complaint a title.' })}
                placeholder="For example: Laptop battery overheating and draining fast"
              />
              {errors.title && <small className="field-error">{errors.title.message}</small>}
            </label>

            <label className="description-label">Describe what happened <span>*</span>
              <textarea
                {...register('description', {
                  required: 'Please describe the issue.',
                  minLength: { value: 15, message: 'Please write at least 15 characters.' },
                  maxLength: { value: 5000, message: 'Keep description under 5,000 characters.' }
                })}
                placeholder="Describe the complaint in detail. The ML pipeline will analyze your text in real time."
              />
              <div className="textarea-footer">
                <span>{description.length}/5000 characters</span>
                <button type="button" onClick={record} disabled={isRecording} className={isRecording ? 'recording' : ''}>
                  {isRecording ? <Loader2 size={15} className="spin" /> : <Mic size={15} />}
                  {isRecording ? 'Listening…' : 'Add sample voice'}
                </button>
              </div>
              {errors.description && <small className="field-error">{errors.description.message}</small>}
            </label>

            <label>Urgency Level (ML Recommended)
              <div className="select-wrap">
                <select {...register('priority')}>
                  <option value="Low">Low — Can wait</option>
                  <option value="Medium">Medium — Standard priority</option>
                  <option value="High">High — Urgent priority</option>
                </select>
                <ChevronDown size={17} />
              </div>
            </label>

            <div>
              <div className="upload-label">
                <span>Add photos or documents</span>
                <em>Optional · up to 5 files, 5 MB each</em>
              </div>
              <div
                className={`upload-zone ${isDragging ? 'is-dragging' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={e => { e.preventDefault(); setIsDragging(false); addFiles(e.dataTransfer.files) }}
              >
                <input ref={fileInputRef} type="file" multiple accept="image/*,.pdf,.doc,.docx" onChange={e => addFiles(e.target.files)} />
                <UploadCloud size={22} />
                <strong>Drop files here or <u>browse</u></strong>
                <span>PNG, JPG, PDF or DOCX</span>
              </div>
              {files.length > 0 && (
                <div className="file-list">
                  {files.map((item, index) => (
                    <div className="file-item" key={`${item.file.name}-${index}`}>
                      {item.type === 'image' ? <img src={item.preview} alt="Attachment preview" /> : <FileText size={19} />}
                      <span>{item.file.name}</span>
                      <button type="button" onClick={() => setFiles(cur => cur.filter((_, i) => i !== index))} aria-label="Remove attachment">
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={resetForm}>Clear form</button>
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? <><Loader2 size={16} className="spin" /> Submitting…</> : <><Paperclip size={16} /> Submit complaint</>}
              </button>
            </div>
          </form>
        </section>

        <aside className="ai-panel">
          <div className="ai-card">
            <div className="ai-title">
              <span><BrainCircuit size={20} /></span>
              <div>
                <p>ML MODEL PIPELINE</p>
                <h2>Real-Time Prediction</h2>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {isAnalyzing ? (
                <motion.div key="analyzing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-6 text-center text-sm text-[var(--text-muted)] flex flex-col items-center gap-2">
                  <Loader2 size={24} className="spin text-blue-500" />
                  <span>Evaluating text via ML Pipeline...</span>
                </motion.div>
              ) : apiError ? (
                <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-start gap-2">
                  <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                  <div>
                    <strong>Connection Error:</strong>
                    <p className="mt-1">{apiError}</p>
                  </div>
                </motion.div>
              ) : analysis ? (
                <motion.div key="analysis" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="analysis-result">
                  <div className="confidence">
                    <span>Predicted Category</span>
                    <strong>{analysis.confidence}% Confidence</strong>
                  </div>

                  <h3 className="text-xl font-bold mt-1 text-blue-400">{analysis.category}</h3>

                  <div className="confidence-bar mt-2">
                    <i style={{ width: `${analysis.confidence}%` }} />
                  </div>

                  <div className="tag-row mt-4 flex flex-wrap gap-2">
                    <span className={`priority-tag px-2.5 py-1 rounded-full text-xs font-semibold border flex items-center gap-1 ${getPriorityBadgeClass(analysis.priority)}`}>
                      <AlertTriangle size={13} />
                      {analysis.priority} Priority
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1">
                      <MapPin size={13} />
                      {analysis.department}
                    </span>
                  </div>

                  {analysis.needsReview && (
                    <div className="mt-3 p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
                      <AlertTriangle size={14} className="flex-shrink-0 text-amber-400" />
                      <span>Low confidence score — flagged for human review.</span>
                    </div>
                  )}

                  <div className="suggestion mt-4">
                    <Zap size={17} />
                    <div>
                      <b>Automated Routing</b>
                      <p>Routed to <strong>{analysis.department}</strong> based on ML vector classification.</p>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="ai-empty">
                  <Sparkles size={28} />
                  <h3>ML Guidance Preview</h3>
                  <p>Type at least 15 characters in the description to trigger real-time ML category, confidence score, and priority classification.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="tips-card">
            <h3><CheckCircle2 size={18} /> Help us resolve it faster</h3>
            <ul>
              <li>Provide specific model numbers, dates, or order references.</li>
              <li>Describe symptoms clearly (e.g. "battery drains in 10 mins", "screen cracked").</li>
              <li>Upload clear photos or invoices if available.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
