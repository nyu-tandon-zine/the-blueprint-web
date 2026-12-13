import type { Issue } from '@/types'

/** Shown to signed-in staff viewing an issue the public can't see yet. */
export default function PreviewBanner({ issue }: { issue: Issue }) {
  return (
    <div
      role="status"
      style={{
        background: '#E5042C',
        color: '#fff',
        fontFamily: 'sans-serif',
        fontSize: 13,
        letterSpacing: '0.03em',
        textAlign: 'center',
        padding: '8px 16px',
      }}
    >
      Staff preview — {issue.title} isn&apos;t public yet (publishes {issue.published_at}
      {issue.is_current ? '' : ', and it isn’t the current issue'}).
    </div>
  )
}
