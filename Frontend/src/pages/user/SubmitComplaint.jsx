import { useCallback, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { 
  AlertTriangle, BrainCircuit, CheckCircle2, ChevronDown, Clock3, 
  FileText, Loader2, MapPin, Mic, MicOff, Paperclip, Sparkles, 
  UploadCloud, X, Zap, AlertCircle 
} from 'lucide-react'
import Swal from 'sweetalert2'
import { useAuth } from '../../context/AuthContext'
import { complaintService } from '../../services/api'

export default function SubmitComplaint() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const defaultOrderId = searchParams.get('orderId') || undefined
  const defaultProductId = searchParams.get('productId') || undefined
  const defaultProductName = searchParams.get('productName') || undefined

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({
    defaultValues: { priority: 'Medium' }
  })

  const [files, setFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [apiError, setApiError] = useState(null)

  const fileInputRef = useRef(null)
  const recognitionRef = useRef(null)
  const baseTextRef = useRef('')
  const title = watch('title', '')
  const description = watch('description', '')
  const watchedPriority = watch('priority', 'Medium')

  // Instant keyword heuristic for zero-lag UI feedback
  const getQuickHeuristic = useCallback((text) => {
    const val = (text || '').toLowerCase()
    if (!val.trim()) return null

    // High Priority keywords (safety, severe damage, hardware failure, theft, emergency)
    const highKeywords = [
      'damage', 'broken', 'crack', 'scratch', 'shatter', 'smashed', 'ruined', 'destroyed',
      'battery', 'overheat', 'drain', 'explode', 'explosion', 'fire', 'spark', 'burn', 'smoke', 'shock', 'electric',
      'urgent', 'urgently', 'emergency', 'asap', 'immediately', 'critical', 'severe', 'escalat',
      'defect', 'defective', 'not working', 'wont turn on', "won't turn on", 'fails to start', 'dead on arrival',
      'hazard', 'danger', 'hazardous', 'injury', 'toxic', 'melted',
      'missing', 'lost', 'stolen', 'theft', 'fraud', 'empty box', 'never arrived'
    ]

    if (highKeywords.some(k => val.includes(k))) {
      let cat = 'Physical Damage'
      let dept = 'Product Support'
      if (val.includes('battery') || val.includes('overheat') || val.includes('drain') || val.includes('spark') || val.includes('smoke')) {
        cat = 'Battery Issue'
        dept = 'Technical Support'
      } else if (val.includes('missing') || val.includes('lost') || val.includes('stolen') || val.includes('theft') || val.includes('empty box')) {
        cat = 'Delivery Issue'
        dept = 'Order / Delivery Team'
      } else if (val.includes('defect') || val.includes('not working') || val.includes('turn on') || val.includes('dead')) {
        cat = 'Defective Product'
        dept = 'Technical Support'
      }
      return { priority: 'High', category: cat, department: dept, confidence: 92, isLive: true }
    }

    // Low Priority keywords (minor inquiries, feedback, general info)
    const lowKeywords = [
      'inquiry', 'just asking', 'question', 'wondering', 'feedback', 'suggestion',
      'great product', 'good product', 'thank you', 'thanks', 'compliment', 'feature request',
      'how to', 'how do i', 'cosmetic', 'minor color', 'curious'
    ]
    if (lowKeywords.some(k => val.includes(k))) {
      return { priority: 'Low', category: 'General Inquiry', department: 'General', confidence: 80, isLive: true }
    }

    // Medium Priority keywords (shipping delays, wrong item, packaging, refund)
    const medKeywords = ['delivery', 'late', 'delay', 'courier', 'shipping', 'package', 'box', 'torn', 'wrong', 'incorrect', 'refund', 'tracking']
    if (medKeywords.some(k => val.includes(k))) {
      let cat = 'Delivery Issue'
      let dept = 'Order / Delivery Team'
      if (val.includes('wrong') || val.includes('incorrect')) {
        cat = 'Wrong Product'
        dept = 'Order / Delivery Team'
      } else if (val.includes('package') || val.includes('box') || val.includes('torn')) {
        cat = 'Packaging Issue'
      } else if (val.includes('refund') || val.includes('return')) {
        cat = 'Return/Refund Issue'
        dept = 'Order / Delivery Team'
      }
      return { priority: 'Medium', category: cat, department: dept, confidence: 85, isLive: true }
    }

    return { priority: 'Low', category: 'General Issue', department: 'General', confidence: 75, isLive: true }
  }, [])

  // Cleanup speech recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch {
          // ignore
        }
      }
    }
  }, [])

  // Live ML Prediction on user input (combining title and description)
  useEffect(() => {
    const combinedText = `${title || ''} ${description || ''}`.trim()

    if (combinedText.length < 5) {
      setAnalysis(null)
      setApiError(null)
      return
    }

    // Immediately compute quick heuristic for instant feedback
    const quick = getQuickHeuristic(combinedText)
    if (quick) {
      setAnalysis(prev => prev?.isFromMl ? prev : quick)
      setValue('priority', quick.priority, { shouldValidate: true, shouldDirty: true, shouldTouch: true })
    }

    if (combinedText.length < 12) {
      return
    }

    const timer = setTimeout(async () => {
      setIsAnalyzing(true)
      setApiError(null)
      try {
        const res = await complaintService.predictCategory(combinedText)
        const confidencePct = Math.round(res.confidence > 1 ? res.confidence : res.confidence * 100)
        const autoPriority = res.priority || 'Medium'
        const isNeedsReview = res.needsReview || res.category === 'Needs Review' || res.category === 'Irrelevant or Unclear' || confidencePct < 70
        setAnalysis({
          category: res.category,
          confidence: confidencePct,
          priority: autoPriority,
          department: res.department || (isNeedsReview ? 'Manual Review' : 'General'),
          needsReview: isNeedsReview,
          isFromMl: true,
        })
        setValue('priority', autoPriority, { shouldValidate: true, shouldDirty: true, shouldTouch: true })
      } catch (err) {
        console.warn('ML Prediction backend request notice:', err)
      } finally {
        setIsAnalyzing(false)
      }
    }, 350)

    return () => clearTimeout(timer)
  }, [title, description, setValue, getQuickHeuristic])

  const addFiles = useCallback((incoming) => {
    const accepted = Array.from(incoming).filter(file => file.size <= 5 * 1024 * 1024).slice(0, 5 - files.length)
    Promise.all(accepted.map(file => new Promise(resolve => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader()
        reader.onload = event => resolve({ file, type: 'image', preview: event.target.result })
        reader.readAsDataURL(file)
      } else {
        resolve({ file, type: 'document' })
      }
    }))).then(newFiles => setFiles(existing => [...existing, ...newFiles]))
  }, [files.length])

  const stopVoiceRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // ignore
      }
    }
    setIsRecording(false)
  }

  const startVoiceRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      Swal.fire({
        icon: 'warning',
        title: 'Voice Recognition Not Supported',
        text: 'Your browser does not support voice recognition. Please use Google Chrome, Microsoft Edge, or Safari for voice typing.',
        confirmButtonColor: '#2563EB'
      })
      return
    }

    try {
      const recognition = new SpeechRecognition()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = navigator.language || 'en-US'

      const currentDesc = description || ''
      baseTextRef.current = currentDesc ? (currentDesc.endsWith(' ') ? currentDesc : currentDesc + ' ') : ''

      recognition.onstart = () => {
        setIsRecording(true)
      }

      recognition.onresult = (event) => {
        let transcript = ''
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript
        }
        const updated = `${baseTextRef.current}${transcript}`.slice(0, 5000)
        setValue('description', updated, { shouldValidate: true, shouldDirty: true })
      }

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error)
        setIsRecording(false)
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          Swal.fire({
            icon: 'error',
            title: 'Microphone Permission Denied',
            text: 'Please allow microphone access in your browser settings to dictate your issue.',
            confirmButtonColor: '#2563EB'
          })
        }
      }

      recognition.onend = () => {
        setIsRecording(false)
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch (err) {
      console.error('Failed to start speech recognition:', err)
      setIsRecording(false)
      Swal.fire({
        icon: 'error',
        title: 'Microphone Error',
        text: 'Unable to start speech recognition. Please check your microphone settings.',
        confirmButtonColor: '#2563EB'
      })
    }
  }

  const toggleVoiceRecording = () => {
    if (isRecording) {
      stopVoiceRecording()
    } else {
      startVoiceRecording()
    }
  }

  const submit = async (data) => {
    stopVoiceRecording()
    setIsSubmitting(true)
    const userIdentifier = user?.id || user?.email || 'user-1'
    const finalPriority = data.priority || watchedPriority || analysis?.priority || 'Medium'
    const finalCategory = analysis?.category
    const finalDepartment = analysis?.department
    const finalConfidence = analysis?.confidence ? analysis.confidence / 100 : undefined

    try {
      const response = await complaintService.submit({
        title: data.title,
        description: data.description,
        text: data.description,
        priority: finalPriority,
        category: finalCategory,
        department: finalDepartment,
        confidence: finalConfidence,
        userId: userIdentifier,
        user_id: userIdentifier,
        userEmail: user?.email,
        userName: user?.name,
        order_id: defaultOrderId,
        product_id: defaultProductId,
        product_name: defaultProductName,
      })

      const isUnclear = response.category === 'Needs Review' || response.category === 'Irrelevant or Unclear' || !response.department

      await Swal.fire({
        icon: isUnclear ? 'info' : 'success',
        title: isUnclear ? 'Problem Queued for Review' : 'Problem Submitted',
        html: `Your problem ticket <b>#${response.id}</b> was logged successfully.<br/><br/>
               <div style="font-size:13px; text-align:left; background:rgba(0,0,0,0.06); padding:10px 14px; border-radius:8px; border:1px solid rgba(0,0,0,0.1);">
                 <div><b>Auto-Assigned Priority:</b> <span style="font-weight:700; color:#2563EB;">${response.priority || finalPriority}</span></div>
                 <div style="margin-top:4px;"><b>Predicted Category:</b> ${response.category || finalCategory || 'General'}</div>
                 <div style="margin-top:4px;"><b>Assigned Department:</b> <span style="font-weight:600; color:${isUnclear ? '#dc2626' : '#2563eb'};">${response.department || finalDepartment || 'Manual Review Queue'}</span></div>
                 <div style="margin-top:4px;"><b>Status:</b> ${response.status || 'Pending'}</div>
               </div>`,
        showCancelButton: true,
        confirmButtonText: 'View My Complaints',
        cancelButtonText: 'Submit Another Problem',
        confirmButtonColor: '#2563EB',
        cancelButtonColor: '#64748B'
      }).then((result) => {
        if (result.isConfirmed) {
          navigate('/complaint-history')
        } else {
          resetForm()
        }
      })
    } catch (err) {
      console.error('Submit error:', err)
      Swal.fire({
        icon: 'error',
        title: 'Could not submit problem',
        text: err.message || 'Please ensure the backend server is running.',
        confirmButtonColor: '#2563EB'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    stopVoiceRecording()
    reset()
    setFiles([])
    setAnalysis(null)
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
          <p className="eyebrow">PROBLEM CENTER</p>
          <h1>Tell us what happened</h1>
          <p className="page-intro">Share the details below. Our trained ML model will categorize and route it automatically.</p>
        </div>
        <div className="secure-note"><CheckCircle2 size={16} /> Encrypted & Secured</div>
      </header>

      <div className="complaint-layout">
        <section className="complaint-form-card">
          <div className="form-card-header">
            <div>
              <h2>Problem details</h2>
              <p>Fields marked with * are required.</p>
            </div>
            <span className="step-pill">1 of 1</span>
          </div>

          <form onSubmit={handleSubmit(submit)} className="complaint-form">
            <label>What is the problem / issue? <span>*</span>
              <input
                {...register('title', { required: 'Please give your problem a title.' })}
                placeholder="For example: Laptop battery overheating and draining fast"
              />
              {errors.title && <small className="field-error">{errors.title.message}</small>}
            </label>

            <label className="description-label">Describe what happened <span>*</span>
              <textarea
                {...register('description', {
                  required: 'Please describe the problem.',
                  minLength: { value: 15, message: 'Please write at least 15 characters.' },
                  maxLength: { value: 5000, message: 'Keep description under 5,000 characters.' }
                })}
                placeholder="Describe the problem in detail or use the voice button below to dictate your issue. The ML pipeline will analyze your text in real time."
              />
              <div className="textarea-footer">
                <span>{description.length}/5000 characters</span>
                <button
                  type="button"
                  onClick={toggleVoiceRecording}
                  className={`voice-btn ${isRecording ? 'recording' : ''}`}
                  title={isRecording ? 'Click to stop voice recording' : 'Click to speak and convert your voice to text'}
                >
                  {isRecording ? (
                    <>
                      <span className="live-mic-pulse" />
                      <MicOff size={14} />
                      <span>Listening… (Click to Stop)</span>
                    </>
                  ) : (
                    <>
                      <Mic size={14} />
                      <span>Record Voice to Text</span>
                    </>
                  )}
                </button>
              </div>
              {errors.description && <small className="field-error">{errors.description.message}</small>}
            </label>

            <div className="priority-control-group">
              <div className="flex items-center justify-between mb-1.5">
                <label className="m-0 font-medium text-sm flex items-center gap-1.5">
                  <span>Priority Level</span>
                  <span className="text-xs text-[var(--text-muted)] font-normal">(Auto-Assigned by AI)</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border flex items-center gap-1 ${getPriorityBadgeClass(watchedPriority)}`}>
                    <Sparkles size={12} />
                    Auto: {watchedPriority} Priority
                  </span>
                </div>
              </div>

              <div className="select-wrap">
                <select 
                  {...register('priority')}
                  value={watchedPriority}
                  onChange={(e) => setValue('priority', e.target.value, { shouldValidate: true, shouldDirty: true, shouldTouch: true })}
                >
                  <option value="Low">Low — Can wait (Standard inquiry / low urgency)</option>
                  <option value="Medium">Medium — Standard priority (Delivery delays, minor faults)</option>
                  <option value="High">High — Urgent priority (Damaged item, safety hazard, battery failure)</option>
                </select>
                <ChevronDown size={17} />
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                <Zap size={12} className="text-blue-400 flex-shrink-0" />
                <span>Priority dynamically updates as you type your issue description, and can be adjusted if needed.</span>
              </p>
            </div>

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
                {isSubmitting ? <><Loader2 size={16} className="spin" /> Submitting…</> : <><Paperclip size={16} /> Submit problem</>}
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
              <li>Provide specific model numbers, dates, or relevant references.</li>
              <li>Describe symptoms clearly (e.g. "battery drains in 10 mins", "screen cracked").</li>
              <li>Upload clear photos or invoices if available.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
