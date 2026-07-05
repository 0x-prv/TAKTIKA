'use client'

import { useState, useRef, useEffect } from 'react'
import { useWalletAuth } from '../../hooks/useWalletAuth'

type Message = {
  role: 'user' | 'assistant'
  content: string
}

const SUGGESTIONS = [
  'Any live matches now?',
  'Who plays next?',
  'Who is favored to win?',
  'Summarize the latest match',
]

export default function AIChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const { status: authStatus, errorMessage: authError, connectAndAuthenticate } = useWalletAuth()
  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)

  async function refreshAuth() {
    try {
      const res = await fetch('/api/auth/me')
      if (res.ok) {
        const data = await res.json()
        setWalletAddress(data.walletAddress)
      } else {
        setWalletAddress(null)
      }
    } finally {
      setCheckingAuth(false)
    }
  }

  useEffect(() => {
    refreshAuth()
  }, [])

  useEffect(() => {
    if (authStatus === 'success') refreshAuth()
  }, [authStatus])

  const isConnectingWallet = authStatus === 'connecting' || authStatus === 'signing' || authStatus === 'verifying'

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{
        role: 'assistant',
      content: "Hello! I'm TAKTIKA AI 👋 I provide real-time World Cup 2026 insights powered by TxLine's live data stream. Ask me about live scores, fixtures, betting odds, match momentum, or tournament statistics."
      }])
    }
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [open])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function sendMessage(text?: string) {
    const msg = (text || input).trim()
    if (!msg || loading) return

    const userMessage: Message = { role: 'user', content: msg }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          history: messages.slice(-6),
        }),
      })
      const data = await res.json()
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.reply || 'Sorry, I could not get a response. Try again!'
      }])
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Something went wrong. Please try again!'
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setOpen(prev => !prev)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-2xl font-bold text-sm transition-all duration-300 shadow-lg"
        style={{
          background: open ? '#1a1a1a' : '#F59E0B',
          color: open ? 'rgba(255,255,255,0.6)' : '#000',
          border: open ? '1px solid #2a2a2a' : 'none',
        }}
      >
        {open ? (
          <>
            <span>✕</span>
            <span>Close</span>
          </>
        ) : (
          <>
            <span>⚡</span>
            <span>Ask TAKTIKA</span>
          </>
        )}
      </button>

      {/* Chat Panel */}
      {open && (
        <div
          className="fixed bottom-20 right-6 z-50 flex flex-col rounded-2xl overflow-hidden"
          style={{
            width: '360px',
            height: '520px',
            background: '#0d0d0d',
            border: '1px solid #1f1f1f',
            boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
          }}
        >
          {/* Header */}
          <div
            className="px-4 py-3 flex items-center justify-between shrink-0"
            style={{ background: 'rgba(245,158,11,0.08)', borderBottom: '1px solid #1f1f1f' }}
          >
            <div className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center text-black font-black text-xs"
                style={{ background: '#F59E0B' }}
              >
                T
              </div>
              <div>
                <p className="text-xs font-bold text-white leading-none">TAKTIKA AI</p>
                <p className="text-xs leading-none mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>
                  Powered by TxLINE live data
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#10B981' }}></span>
              <span className="text-xs" style={{ color: '#10B981' }}>Live</span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className="rounded-xl px-3 py-2 text-xs leading-relaxed max-w-[80%]"
                  style={{
                    background: msg.role === 'user'
                      ? 'rgba(245,158,11,0.15)'
                      : '#1a1a1a',
                    color: msg.role === 'user'
                      ? '#F59E0B'
                      : 'rgba(255,255,255,0.8)',
                    border: msg.role === 'user'
                      ? '1px solid rgba(245,158,11,0.3)'
                      : '1px solid #2a2a2a',
                  }}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {/* Loading */}
            {loading && (
              <div className="flex justify-start">
                <div
                  className="rounded-xl px-3 py-2 flex items-center gap-2"
                  style={{ background: '#1a1a1a', border: '1px solid #2a2a2a' }}
                >
                  <div className="flex gap-1">
                    {[0, 1, 2].map(i => (
                      <div
                        key={i}
                        className="w-1.5 h-1.5 rounded-full animate-bounce"
                        style={{
                          background: '#F59E0B',
                          animationDelay: `${i * 0.15}s`
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    Fetching TxLINE data...
                  </span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions — show only at start, kapag naka-connect na */}
          {messages.length === 1 && walletAddress && (
            <div className="px-4 pb-2 flex flex-wrap gap-1.5 shrink-0">
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => sendMessage(s)}
                  className="text-xs px-3 py-1.5 rounded-lg transition-all"
                  style={{
                    background: '#1a1a1a',
                    border: '1px solid #2a2a2a',
                    color: 'rgba(255,255,255,0.5)',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input / Connect Wallet gate */}
          {checkingAuth ? (
            <div className="px-3 py-4 flex items-center justify-center shrink-0" style={{ borderTop: '1px solid #1f1f1f' }}>
              <div className="w-3 h-3 rounded-full border border-amber-500 border-t-transparent animate-spin" />
            </div>
          ) : !walletAddress ? (
            <div className="px-4 py-4 flex flex-col items-center gap-2 shrink-0" style={{ borderTop: '1px solid #1f1f1f' }}>
              <p className="text-xs text-center" style={{ color: 'rgba(255,255,255,0.4)' }}>
                👻 Connect your Solana wallet to chat with TAKTIKA AI
              </p>
              <button
                onClick={() => connectAndAuthenticate()}
                disabled={isConnectingWallet}
                className="w-full rounded-xl px-3 py-2.5 text-xs font-bold transition-all flex items-center justify-center gap-2"
                style={{
                  background: isConnectingWallet ? '#1a1a1a' : '#F59E0B',
                  color: isConnectingWallet ? 'rgba(255,255,255,0.4)' : '#000',
                }}
              >
                {isConnectingWallet ? (
                  <>
                    <span className="w-3 h-3 rounded-full border-2 animate-spin" style={{ borderColor: 'rgba(0,0,0,0.2)', borderTopColor: '#000' }} />
                    {authStatus === 'connecting' && 'Connecting...'}
                    {authStatus === 'signing' && 'Waiting for signature...'}
                    {authStatus === 'verifying' && 'Verifying...'}
                  </>
                ) : (
                  'Connect Phantom Wallet'
                )}
              </button>
              {authStatus === 'error' && authError && (
                <p className="text-xs text-center" style={{ color: '#EF4444' }}>
                  {authError}
                  {authError.includes('not installed') && (
                    <>
                      {' '}
                      <a href="https://phantom.app/" target="_blank" rel="noopener noreferrer" className="underline">
                        Get Phantom →
                      </a>
                    </>
                  )}
                </p>
              )}
            </div>
          ) : (
            <div
              className="px-3 py-3 flex gap-2 shrink-0"
              style={{ borderTop: '1px solid #1f1f1f' }}
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage()}
                placeholder="Ask anything about the World Cup..."
                className="flex-1 rounded-xl px-3 py-2 text-xs text-white outline-none"
                style={{
                  background: '#1a1a1a',
                  border: '1px solid #2a2a2a',
                }}
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                className="rounded-xl px-3 py-2 text-xs font-bold transition-all"
                style={{
                  background: !input.trim() || loading ? '#1a1a1a' : '#F59E0B',
                  color: !input.trim() || loading ? '#444' : '#000',
                  border: '1px solid #2a2a2a',
                }}
              >
                Send
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}