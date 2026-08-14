import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, X, Send, Sparkles, MessageCircle } from 'lucide-react'

const QUICK_RESPONSES = [
  { q: 'How to submit a complaint?', a: 'Click "Submit Complaint" in the sidebar, describe your issue in detail, and our AI will automatically categorize it and route it to the right department.' },
  { q: 'Check complaint status?', a: 'Go to "My Complaints" in the sidebar to see the real-time status, timeline, and any updates on all your complaints.' },
  { q: 'What is AI categorization?', a: 'Our AI analyzes your complaint text using NLP and automatically assigns it the most accurate category with a confidence score, ensuring faster resolution.' },
  { q: 'How long for resolution?', a: 'Average resolution time is 2.4 days. Technical issues: 1-3 days. Billing: 3-5 days. You\'ll get notified at every step.' },
]

const AIAssistantButton = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'ai', text: '👋 Hi! I\'m your AI assistant. How can I help you today?' }
  ])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)

  const handleSend = async (text) => {
    const userMsg = text || input.trim()
    if (!userMsg) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: userMsg }])
    setTyping(true)
    await new Promise(r => setTimeout(r, 1000))
    const match = QUICK_RESPONSES.find(r => userMsg.toLowerCase().includes(r.q.toLowerCase().split(' ')[0]))
    const response = match?.a || 'I\'m here to help! For specific account issues, please submit a complaint or contact our support team directly.'
    setMessages(prev => [...prev, { role: 'ai', text: response }])
    setTyping(false)
  }

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed bottom-24 right-6 w-80 rounded-2xl shadow-2xl border overflow-hidden z-50"
            style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
          >
            {/* Header */}
            <div className="flex items-center gap-3 p-4" style={{ background: 'linear-gradient(135deg, #2563EB, #7C3AED)' }}>
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Bot size={16} className="text-white" />
              </div>
              <div>
                <p className="font-semibold text-sm text-white">AI Assistant</p>
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 bg-green-400 rounded-full pulse-dot" />
                  <span className="text-xs text-white/70">Online</span>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="ml-auto text-white/70 hover:text-white">
                <X size={16} />
              </button>
            </div>

            {/* Messages */}
            <div className="p-3 space-y-2 max-h-60 overflow-y-auto">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className="rounded-xl px-3 py-2 text-xs max-w-[85%]"
                    style={{
                      background: msg.role === 'user' ? 'linear-gradient(135deg, #2563EB, #7C3AED)' : 'var(--glass-bg)',
                      color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                      border: msg.role !== 'user' ? '1px solid var(--border-color)' : 'none',
                    }}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {typing && (
                <div className="flex justify-start">
                  <div className="rounded-xl px-3 py-2 text-xs" style={{ background: 'var(--glass-bg)', border: '1px solid var(--border-color)' }}>
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick questions */}
            <div className="px-3 pb-2 flex gap-1 flex-wrap">
              {QUICK_RESPONSES.slice(0, 2).map(q => (
                <button
                  key={q.q}
                  onClick={() => handleSend(q.q)}
                  className="text-xs px-2 py-1 rounded-lg border transition-colors hover:bg-[rgba(37,99,235,0.1)]"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
                >
                  {q.q}
                </button>
              ))}
            </div>

            {/* Input */}
            <div className="p-3 border-t flex gap-2" style={{ borderColor: 'var(--border-color)' }}>
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder="Ask me anything..."
                className="flex-1 text-xs rounded-xl px-3 py-2 border outline-none"
                style={{ background: 'var(--glass-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              />
              <button
                onClick={() => handleSend()}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-white flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #2563EB, #7C3AED)' }}
              >
                <Send size={13} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={() => setIsOpen(p => !p)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-2xl text-white shadow-2xl flex items-center justify-center z-50 glow-blue"
        style={{ background: 'linear-gradient(135deg, #2563EB, #7C3AED)' }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        animate={{ y: isOpen ? 0 : [0, -4, 0] }}
        transition={{ repeat: isOpen ? 0 : Infinity, duration: 2 }}
      >
        {isOpen ? <X size={22} /> : <Sparkles size={22} />}
      </motion.button>
    </>
  )
}

export default AIAssistantButton
