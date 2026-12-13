import type { CSSProperties } from 'react'
import { SUBMISSION_FORM_URL, AI_POLICY_URL, DESKTOP_URL } from '@/lib/links'

const baseBtn: CSSProperties = {
  fontFamily: "'Blue Screen', 'Courier New', monospace",
  fontSize: 13,
  letterSpacing: 2,
  padding: '10px 20px',
  textDecoration: 'none',
  border: '1px solid #c0392b',
}

const primaryBtn: CSSProperties = {
  ...baseBtn,
  background: '#0c1960ff',
  color: '#fff',
}

const secondaryBtn: CSSProperties = {
  ...baseBtn,
  background: 'transparent',
  color: '#fff',
}

export default function EntrancePage() {
  return (
    <main style={{
      flex: 1,
      minHeight: 'calc(100vh - 64px)',
      background: '#0a0a0a',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 16,
      padding: '100px 24px 0',
    }}>
        <a href={DESKTOP_URL} target="_blank" rel="noopener noreferrer" style={primaryBtn}>
            TURN IT ON
        </a>
    </main>
  )
}
