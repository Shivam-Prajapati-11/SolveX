import { useCallback, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, BrainCircuit, CheckCircle2, ChevronDown, Clock3, FileText, Loader2, MapPin, Mic, Paperclip, Sparkles, UploadCloud, X, Zap } from 'lucide-react'
import Swal from 'sweetalert2'
import { complaintService } from '../../services/api'

const CATEGORY_RULES = [
  { name: 'Infrastructure', words: ['road', 'pothole', 'water', 'street', 'light', 'drain'], department: 'Public Works', solution: 'We will dispatch a maintenance crew to inspect the reported issue within 24 hours.' },
  { name: 'Billing', words: ['payment', 'bill', 'charge', 'refund', 'invoice'], department: 'Finance', solution: 'Our Finance team will review the transaction and provide an update.' },
  { name: 'Technical Support', words: ['app', 'internet', 'network', 'error', 'login', 'website'], department: 'IT Support', solution: 'Our technical team will investigate the issue and contact you with a resolution.' },
]

const analyzeComplaint = (text) => {
  const content = text.toLowerCase()
  const match = CATEGORY_RULES.map(rule => ({ rule, count: rule.words.filter(word => content.includes(word)).length })).sort((a, b) => b.count - a.count)[0]
  const rule = match.count ? match.rule : CATEGORY_RULES[0]
  const urgent = ['danger', 'accident', 'emergency', 'hazard', 'unsafe', 'injured'].some(word => content.includes(word))
  return { ...rule, confidence: Math.min(97, 76 + match.count * 7), priority: urgent ? 'Critical' : match.count > 1 ? 'High' : 'Medium', estimatedTime: urgent ? '4–8 hours' : '1–3 business days' }
}

export default function SubmitComplaint() {
  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({ defaultValues: { priority: 'Medium' } })
  const [files, setFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const fileInputRef = useRef(null)
  const description = watch('description', '')

  useEffect(() => {
    if (description.trim().length < 25) return setAnalysis(null)
    const timer = setTimeout(() => {
      const result = analyzeComplaint(description)
      setAnalysis(result)
      setValue('priority', result.priority === 'Critical' ? 'High' : result.priority)
    }, 450)
    return () => clearTimeout(timer)
  }, [description, setValue])

  const addFiles = useCallback((incoming) => {
    const accepted = Array.from(incoming).filter(file => file.size <= 5 * 1024 * 1024).slice(0, 5 - files.length)
    Promise.all(accepted.map(file => new Promise(resolve => {
      if (!file.type.startsWith('image/')) return resolve({ file, type: 'document' })
      const reader = new FileReader(); reader.onload = event => resolve({ file, type: 'image', preview: event.target.result }); reader.readAsDataURL(file)
    }))).then(newFiles => setFiles(existing => [...existing, ...newFiles]))
  }, [files.length])

  const submit = async (data) => {
    setIsSubmitting(true)
    try {
      const response = await complaintService.submit({ ...data, category: analysis?.name || 'Infrastructure', department: analysis?.department || 'Public Works', attachments: files.map(item => item.file.name) })
      await Swal.fire({ icon: 'success', title: 'Complaint submitted', text: `Your reference is ${response.id}. We’ll keep you updated.`, confirmButtonColor: '#4F46E5' })
      reset(); setFiles([]); setAnalysis(null)
    } catch {
      Swal.fire({ icon: 'error', title: 'Could not submit', text: 'Please check your connection and try again.', confirmButtonColor: '#4F46E5' })
    } finally { setIsSubmitting(false) }
  }

  const resetForm = () => { reset(); setFiles([]); setAnalysis(null) }
  const record = () => {
    setIsRecording(true)
    window.setTimeout(() => { setValue('description', `${description}${description ? ' ' : ''}There is a large pothole on Main Street causing traffic delays.`); setIsRecording(false) }, 1500)
  }

  return (
    <div className="complaint-page">
      <header className="complaint-heading">
        <div>
          <p className="eyebrow">COMPLAINT CENTER</p>
          <h1>Tell us what happened</h1>
          <p className="page-intro">Share the details below. Our AI will help route your complaint to the right team.</p>
        </div>
        <div className="secure-note"><CheckCircle2 size={16} /> Your report is saved securely</div>
      </header>

      <div className="complaint-layout">
        <section className="complaint-form-card">
          <div className="form-card-header"><div><h2>Complaint details</h2><p>Fields marked with * are required.</p></div><span className="step-pill">1 of 1</span></div>
          <form onSubmit={handleSubmit(submit)} className="complaint-form">
            <label>What is the issue? <span>*</span>
              <input {...register('title', { required: 'Please give your complaint a short title.' })} placeholder="For example: Pothole on Main Street" />
              {errors.title && <small className="field-error">{errors.title.message}</small>}
            </label>
            <label className="description-label">Describe what happened <span>*</span>
              <textarea {...register('description', { required: 'Please describe the issue.', minLength: { value: 20, message: 'Please add at least 20 characters.' }, maxLength: { value: 2000, message: 'Keep the description under 2,000 characters.' } })} placeholder="Include the location, when it happened, and any details that will help us resolve it faster." />
              <div className="textarea-footer"><span>{description.length}/2000 characters</span><button type="button" onClick={record} disabled={isRecording} className={isRecording ? 'recording' : ''}>{isRecording ? <Loader2 size={15} className="spin" /> : <Mic size={15} />}{isRecording ? 'Listening…' : 'Add by voice'}</button></div>
              {errors.description && <small className="field-error">{errors.description.message}</small>}
            </label>
            <label>How urgent is it?
              <div className="select-wrap"><select {...register('priority')}><option value="Low">Low — can wait</option><option value="Medium">Medium — needs attention</option><option value="High">High — needs prompt attention</option></select><ChevronDown size={17} /></div>
            </label>
            <div><div className="upload-label"><span>Add photos or documents</span><em>Optional · up to 5 files, 5 MB each</em></div>
              <div className={`upload-zone ${isDragging ? 'is-dragging' : ''}`} onClick={() => fileInputRef.current?.click()} onDragOver={event => { event.preventDefault(); setIsDragging(true) }} onDragLeave={() => setIsDragging(false)} onDrop={event => { event.preventDefault(); setIsDragging(false); addFiles(event.dataTransfer.files) }}>
                <input ref={fileInputRef} type="file" multiple accept="image/*,.pdf,.doc,.docx" onChange={event => addFiles(event.target.files)} />
                <UploadCloud size={22} /><strong>Drop files here or <u>browse</u></strong><span>PNG, JPG, PDF or DOCX</span>
              </div>
              {files.length > 0 && <div className="file-list">{files.map((item, index) => <div className="file-item" key={`${item.file.name}-${index}`}>{item.type === 'image' ? <img src={item.preview} alt="Attachment preview" /> : <FileText size={19} />}<span>{item.file.name}</span><button type="button" onClick={() => setFiles(current => current.filter((_, i) => i !== index))} aria-label="Remove attachment"><X size={16} /></button></div>)}</div>}
            </div>
            <div className="form-actions"><button type="button" className="btn btn-secondary" onClick={resetForm}>Clear form</button><button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? <><Loader2 size={16} className="spin" /> Sending…</> : <><Paperclip size={16} /> Submit complaint</>}</button></div>
          </form>
        </section>

        <aside className="ai-panel">
          <div className="ai-card"><div className="ai-title"><span><BrainCircuit size={20} /></span><div><p>SMARTRESOLVE AI</p><h2>Live routing preview</h2></div></div>
            <AnimatePresence mode="wait">{analysis ? <motion.div key="analysis" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="analysis-result"><div className="confidence"><span>Predicted category</span><strong>{analysis.confidence}% confident</strong></div><h3>{analysis.name}</h3><div className="confidence-bar"><i style={{ width: `${analysis.confidence}%` }} /></div><div className="tag-row"><span className={`priority-tag ${analysis.priority.toLowerCase()}`}><AlertTriangle size={13} />{analysis.priority} priority</span><span><MapPin size={13} />{analysis.department}</span><span><Clock3 size={13} />{analysis.estimatedTime}</span></div><div className="suggestion"><Zap size={17} /><div><b>Recommended next step</b><p>{analysis.solution}</p></div></div></motion.div> : <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="ai-empty"><Sparkles size={28} /><h3>AI guidance will appear here</h3><p>Start with a clear description of at least 25 characters to see category, urgency, and routing guidance.</p></motion.div>}</AnimatePresence>
          </div>
          <div className="tips-card"><h3><CheckCircle2 size={18} /> Help us resolve it faster</h3><ul><li>Share a precise location or order reference.</li><li>Include dates, times, and what you have already tried.</li><li>Upload a clear photo if the issue is visible.</li></ul></div>
        </aside>
      </div>
    </div>
  )
}
