'use client'

import type { CSSProperties } from 'react'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

const baseBtn: CSSProperties = {
  fontFamily: "'Blue Screen', 'Courier New', monospace",
  fontSize: 13,
  letterSpacing: 2,
  padding: '10px 20px',
  textDecoration: 'none',
  border: '1px solid #ffffffff',
}

const primaryBtn: CSSProperties = {
  ...baseBtn,
  background: '#0c1960ff',
  color: '#fff',
}

// Button flicker (0.3s) + screen opening (1s), from globals.css.
const ANIMATION_MS = 1300

export default function Entrance() {
  const router = useRouter()
  const [poweringOn, setPoweringOn] = useState(false)

  // Load the desktop in the background so it's ready when the animation ends.
  useEffect(() => {
    router.prefetch('/desktop')
  }, [router])

  function turnOn(e: React.MouseEvent) {
    e.preventDefault()
    if (poweringOn) return
    // Skip the animation for people who've asked their OS for less motion.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      router.push('/desktop')
      return
    }
    setPoweringOn(true)
    setTimeout(() => router.push('/desktop'), ANIMATION_MS)
  }

  return (
    <main style={{
      flex: 1,
      minHeight: '100vh', // no navbar on this page, so use the full height
      background: '#0a0a0a',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 16,
      padding: '0 24px',
    }}>
      {/* A real link, so it still works before JavaScript loads. */}
      <Link
        href="/desktop"
        onClick={turnOn}
        aria-disabled={poweringOn}
        className={poweringOn ? 'power-btn-flicker' : undefined}
        style={primaryBtn}
      >
        TURN IT ON
      </Link>

      {poweringOn && <div aria-hidden className="power-screen" />}
    </main>
  )
}
