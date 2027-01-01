import { useState } from 'react'
import { api } from './api.js'
import { IconChat, IconSend } from './icons.jsx'

const SUGGESTIONS = [
  'Which OWASP Top 10 risks are present?',
  'Which findings are critical and why?',
  'Show the evidence for the SQL injection',
  'What code or configuration should be changed?',
  'How can I verify that the fix worked?',
  'Which findings should we fix this week?',
]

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
    } catch (e) {
      onError(e)
    }
    setBusy(false)
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] leading-tight font-bold tracking-tight text-[#1E1F2A]">Chat</h1>
        <p className="mt-0.5 text-[13px] text-[#8B8E9B]">
          Read-only assistant grounded in stored findings and redacted project evidence.
        </p>
      </div>

      <div className="card space-y-5">
        <div>
          <p className="mb-2.5 text-[11px] font-semibold tracking-wider text-[#8B8E9B] uppercase">Suggested questions</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((q) => (
              <button
                key={q}
                disabled={busy}
                onClick={() => ask(q)}
                className="cursor-pointer rounded-full border border-[#ECEEF5] bg-[#FAF9FE] px-3.5 py-1.5 text-xs font-medium text-[#575A6B] transition-colors hover:border-[#7C69C4]/40 hover:bg-[#F1EEFA] hover:text-[#7C69C4] disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-[280px] space-y-4 border-t border-[#ECEEF5] pt-5">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#F1EEFA] text-[#7C69C4]">
                <IconChat className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-[#1E1F2A]">Ask about this project’s security posture</p>
              <p className="mt-1 max-w-sm text-xs text-[#8B8E9B]">
                Every answer cites the exact finding records and file locations it relied on.
              </p>
            </div>
          ) : (
            messages.map((m, i) => (
              <div key={i} className="space-y-3">
                <div className="flex justify-end">
                  <div className="max-w-xl rounded-[14px] rounded-tr-sm bg-[#7C69C4] px-4 py-2.5 text-sm font-medium text-white">
                    {m.question}
                  </div>
                </div>
                <div className="max-w-3xl rounded-[14px] rounded-tl-sm border border-[#ECEEF5] bg-[#F6F7FB] p-4 space-y-3">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap text-[#1E1F2A]">{m.answer}</p>
                  {m.citations.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-[#ECEEF5] pt-3 text-xs">
                      <span className="font-medium text-[#8B8E9B]">Sources ({m.mode}):</span>
                      {m.citations.map((c) => (
                        <button
                          key={c.finding_id}
                          onClick={() => onOpen(c.finding_id)}
                          className="cursor-pointer rounded-full bg-[#F1EEFA] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7C69C4] transition-colors hover:bg-[#E4DEF5]"
                        >
                          {c.file}:{c.line}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <form
          className="flex flex-wrap gap-2.5 border-t border-[#ECEEF5] pt-4 sm:flex-nowrap"
          onSubmit={(e) => {
            e.preventDefault()
            ask(text)
          }}
        >
          <input
            id="chat-question"
            name="question"
            className="input flex-1 bg-[#F5F6FA] py-2.5"
            value={text}
            maxLength={500}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask about findings, OWASP risks, evidence, or fixes…"
            aria-label="Chat question"
          />
          <button className="btn px-5" disabled={busy}>
            <IconSend className="h-4 w-4" />
            {busy ? 'Thinking…' : 'Ask'}
          </button>
        </form>
      </div>
    </div>
  )
}
