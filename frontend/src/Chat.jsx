import { useState } from 'react'
import { api } from './api.js'

const SUGGESTIONS = ['Which OWASP Top 10 risks are present?', 'Which findings are critical and why?',
  'Show the evidence for the SQL injection', 'What code or configuration should be changed?',
  'How can I verify that the fix worked?', 'Which findings should we fix this week?']

export default function Chat({ project, onOpen, onError }) {
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  async function ask(question) {
    if (question.trim().length < 2 || busy) return
    setBusy(true)
    setText('')
    try {
      const reply = await api(`/api/projects/${project}/chat`, { method: 'POST', json: { question } })
      setMessages((all) => [...all, { question, ...reply }])
    } catch (e) { onError(e) }
    setBusy(false)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((q) => <button key={q} className="btn-light" onClick={() => ask(q)}>{q}</button>)}</div>
      {messages.map((m, i) => (
        <div key={i} className="card space-y-2">
          <p className="font-semibold">{m.question}</p>
          <p className="text-sm whitespace-pre-wrap">{m.answer}</p>
          {m.citations.length > 0 && (
            <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2 text-xs">
              <span className="text-slate-500">Sources ({m.mode}):</span>
              {m.citations.map((c) => <button key={c.finding_id} className="cursor-pointer text-indigo-700 underline" onClick={() => onOpen(c.finding_id)}>{c.file}:{c.line}</button>)}
            </div>
          )}
        </div>
      ))}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(text) }}>
        <input className="input flex-1" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Ask about this project's findings" />
        <button className="btn" disabled={busy}>{busy ? 'Thinking…' : 'Ask'}</button>
      </form>
    </div>
  )
}
