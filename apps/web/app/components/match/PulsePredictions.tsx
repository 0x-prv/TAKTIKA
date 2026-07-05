'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useWalletAuth } from '../../../hooks/useWalletAuth'

type VoteOption = 'home' | 'draw' | 'away'

type VoteCounts = {
  home: number
  draw: number
  away: number
  total: number
}

function getSessionId(): string {
  if (typeof window === 'undefined') return ''
  let id = localStorage.getItem('taktika_session')
  if (!id) {
    id = Math.random().toString(36).substring(2, 15)
    localStorage.setItem('taktika_session', id)
  }
  return id
}

function getNickname(): string {
  if (typeof window === 'undefined') return ''
  return localStorage.getItem('taktika_nickname') || ''
}

function saveNickname(name: string) {
  if (typeof window === 'undefined') return
  localStorage.setItem('taktika_nickname', name)
}

export default function PulsePredictions({
  fixtureId,
  homeTeam,
  awayTeam,
}: {
  fixtureId: number
  homeTeam: string
  awayTeam: string
}) {
  const { status: authStatus, errorMessage: authError, connectAndAuthenticate } = useWalletAuth()
  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)

  const [voted, setVoted] = useState<VoteOption | null>(null)
  const [counts, setCounts] = useState<VoteCounts>({ home: 0, draw: 0, away: 0, total: 0 })
  const [loading, setLoading] = useState(true)
  const [voting, setVoting] = useState(false)
  const [nickname, setNickname] = useState('')
  const [nicknameInput, setNicknameInput] = useState('')
  const [showNicknameInput, setShowNicknameInput] = useState(false)
  const [pendingVote, setPendingVote] = useState<VoteOption | null>(null)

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

  // Kapag natapos na ang connect+sign+verify flow, i-refresh ang auth state
  // para makuha ang totoong wallet address bago magpatuloy sa vote.
  useEffect(() => {
    if (authStatus === 'success') {
      refreshAuth()
    }
  }, [authStatus])

  useEffect(() => {
    setNickname(getNickname())
    fetchVotes()
    checkExistingVote()

    const channel = supabase
      .channel(`predictions-${fixtureId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'predictions',
        filter: `fixture_id=eq.${fixtureId}`,
      }, () => { fetchVotes() })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [fixtureId])

  async function fetchVotes() {
    const { data } = await supabase
      .from('predictions')
      .select('vote')
      .eq('fixture_id', fixtureId)

    if (data) {
      const home = data.filter(d => d.vote === 'home').length
      const draw = data.filter(d => d.vote === 'draw').length
      const away = data.filter(d => d.vote === 'away').length
      setCounts({ home, draw, away, total: data.length })
    }
    setLoading(false)
  }

  async function checkExistingVote() {
    const sid = getSessionId()
    const { data } = await supabase
      .from('predictions')
      .select('vote')
      .eq('fixture_id', fixtureId)
      .eq('session_id', sid)
      .single()

    if (data) setVoted(data.vote as VoteOption)
  }

  function handleVoteClick(option: VoteOption) {
    if (voted || voting) return

    // Kailangan munang naka-connect ang wallet bago makapag-vote
    if (!walletAddress) {
      setPendingVote(option)
      connectAndAuthenticate()
      return
    }

    const saved = getNickname()
    if (!saved) {
      setPendingVote(option)
      setShowNicknameInput(true)
    } else {
      submitVote(option, saved)
    }
  }

  // Kapag natapos ang wallet connect habang may pending vote, ituloy ang
  // flow (nickname prompt kung wala pa, o direktang mag-submit)
  useEffect(() => {
    if (walletAddress && pendingVote && !showNicknameInput) {
      const saved = getNickname()
      if (!saved) {
        setShowNicknameInput(true)
      } else {
        submitVote(pendingVote, saved)
        setPendingVote(null)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walletAddress])

  async function handleNicknameSubmit() {
    const name = nicknameInput.trim()
    if (!name || name.length < 2) return
    saveNickname(name)
    setNickname(name)
    setShowNicknameInput(false)
    if (pendingVote) {
      await submitVote(pendingVote, name)
      setPendingVote(null)
    }
  }

  async function submitVote(option: VoteOption, name: string) {
    if (!walletAddress) return
    setVoting(true)
    const { error } = await supabase.from('predictions').insert({
      fixture_id: fixtureId,
      session_id: getSessionId(),
      vote: option,
      nickname: name,
      wallet_address: walletAddress,
      question: `Who wins ${homeTeam} vs ${awayTeam}?`,
      answer: option,
    })

    if (!error) {
      setVoted(option)
      fetchVotes()
    }
    setVoting(false)
  }

  function getPercent(val: number): number {
    if (counts.total === 0) return 33
    return Math.round((val / counts.total) * 100)
  }

  const options: { key: VoteOption; label: string }[] = [
    { key: 'home', label: homeTeam },
    { key: 'draw', label: 'Draw' },
    { key: 'away', label: awayTeam },
  ]

  const isConnectingWallet = authStatus === 'connecting' || authStatus === 'signing' || authStatus === 'verifying'

  return (
    <div className="rounded-xl mb-6 overflow-hidden" style={{ border: '1px solid #1f1f1f' }}>
      {/* Header */}
      <div className="px-5 py-3 flex items-center justify-between" style={{ background: 'rgba(245,158,11,0.08)', borderBottom: '1px solid #1f1f1f' }}>
        <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#F59E0B' }}>
          ⚡ Fan Pulse
        </span>
        {counts.total > 0 && (
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>
            {counts.total} {counts.total === 1 ? 'fan' : 'fans'} voted
          </span>
        )}
      </div>

      <div className="px-5 py-4" style={{ background: '#0d0d0d' }}>
        {loading || checkingAuth ? (
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full border border-amber-500 border-t-transparent animate-spin"></div>
            <p className="text-xs text-zinc-600">Loading...</p>
          </div>
        ) : isConnectingWallet ? (
          <div className="flex items-center gap-2 py-2">
            <div className="w-3 h-3 rounded-full border border-amber-500 border-t-transparent animate-spin"></div>
            <p className="text-xs text-zinc-500">
              {authStatus === 'connecting' && 'Connecting to Phantom...'}
              {authStatus === 'signing' && 'Waiting for signature...'}
              {authStatus === 'verifying' && 'Verifying...'}
            </p>
          </div>
        ) : showNicknameInput ? (
          <div>
            <p className="text-sm mb-3" style={{ color: 'rgba(255,255,255,0.7)' }}>Pick a nickname to vote:</p>
            <input
              type="text"
              value={nicknameInput}
              onChange={(e) => setNicknameInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleNicknameSubmit()}
              placeholder="e.g. FootballFan99"
              maxLength={20}
              className="w-full rounded-lg px-4 py-2.5 text-sm text-white outline-none mb-3"
              style={{ background: '#111', border: '1px solid #2a2a2a' }}
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={handleNicknameSubmit}
                disabled={nicknameInput.trim().length < 2}
                className="flex-1 rounded-lg py-2.5 text-sm font-bold transition-all"
                style={{
                  background: nicknameInput.trim().length < 2 ? '#1a1a1a' : '#F59E0B',
                  color: nicknameInput.trim().length < 2 ? '#444' : '#000',
                }}
              >
                Confirm & Vote
              </button>
              <button
                onClick={() => { setShowNicknameInput(false); setPendingVote(null) }}
                className="px-4 rounded-lg text-sm text-zinc-600 hover:text-white transition"
                style={{ background: '#111', border: '1px solid #1f1f1f' }}
              >
                Cancel
              </button>
            </div>
            <p className="text-xs text-zinc-700 mt-2 text-center">Nickname saves for future predictions</p>
          </div>
        ) : (
          <>
            <p className="text-xs text-zinc-500 mb-4">
              {voted ? (
                <>
                  You voted
                  {nickname ? (
                    <> · <span style={{ color: '#F59E0B' }}>{nickname}</span></>
                  ) : null}
                </>
              ) : (
                'Who do you think wins?'
              )}
            </p>

            {nickname && !voted && (
              <p className="text-xs mb-3" style={{ color: 'rgba(255,255,255,0.25)' }}>
                Voting as <span style={{ color: '#F59E0B' }}>{nickname}</span>
              </p>
            )}

            <div className="flex flex-col gap-3">
              {options.map(({ key, label }) => {
                const pct = getPercent(counts[key])
                const isVoted = voted === key
                const isDisabled = !!voted && !isVoted

                return (
                  <button
                    key={key}
                    onClick={() => handleVoteClick(key)}
                    disabled={!!voted || voting || isConnectingWallet}
                    className="group relative rounded-xl overflow-hidden text-left transition-all duration-300"
                    style={{
                      border: isVoted ? '1px solid rgba(245,158,11,0.5)' : '1px solid #1f1f1f',
                      background: '#111',
                      opacity: isDisabled ? 0.5 : 1,
                      cursor: voted ? 'default' : 'pointer',
                    }}
                  >
                    {voted && (
                      <div
                        className="absolute inset-y-0 left-0 transition-all duration-700"
                        style={{
                          width: `${pct}%`,
                          background: isVoted ? 'rgba(245,158,11,0.15)' : 'rgba(255,255,255,0.03)',
                        }}
                      />
                    )}
                    <div className="relative px-5 py-4 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {isVoted && <span style={{ color: '#F59E0B' }}>✓</span>}
                        <span
                          className="text-sm font-bold"
                          style={{ color: isVoted ? '#F59E0B' : 'rgba(255,255,255,0.8)' }}
                        >
                          {label}
                        </span>
                      </div>
                      {voted && (
                        <span
                          className="text-lg font-black tabular-nums"
                          style={{ color: isVoted ? '#F59E0B' : 'rgba(255,255,255,0.3)' }}
                        >
                          {pct}%
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>

            {!voted && (
              <p className="text-xs text-center mt-3" style={{ color: 'rgba(255,255,255,0.15)' }}>
                {walletAddress ? 'Free to play · Powered by TxLINE' : '👻 Connect your wallet to vote'}
              </p>
            )}

            {authStatus === 'error' && authError && (
              <p
                className="text-xs mt-3 px-3 py-2 rounded-lg text-center"
                style={{ background: 'rgba(239,68,68,0.08)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)' }}
              >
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
          </>
        )}
      </div>
    </div>
  )
}