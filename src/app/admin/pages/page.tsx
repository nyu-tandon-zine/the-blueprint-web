import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { Issue, Page } from '@/types'
import AdminPagesClient from '@/components/AdminPagesClient'
import { ISSUE_COLUMNS } from '@/lib/issues'
import { issueReadPath, isPublicIssue } from '@/lib/issue-paths'

export const dynamic = 'force-dynamic'

export default async function AdminPagesPage({
  searchParams,
}: {
  searchParams: Promise<{ issue?: string | string[] }>
}) {
  const supabase = await createClient()
  const { issue: requested } = await searchParams

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  // Every issue, newest first. ?issue=<slug> picks one; default is the live
  // issue, so staff can prep the next issue's pages before it goes current.
  const { data: issueRows, error: issuesError } = await supabase
    .from('issues')
    .select(ISSUE_COLUMNS)
    .order('published_at', { ascending: false })
  if (issuesError) throw issuesError

  const issues = (issueRows ?? []) as Issue[]
  const issue =
    issues.find((i) => i.slug === requested) ??
    issues.find((i) => i.is_current) ??
    issues[0] ??
    null

  const pages: Page[] = issue ? await (async () => {
    const { data } = await supabase
      .from('pages')
      .select('*')
      .eq('issue_id', issue.id)
      .order('page_number', { ascending: true })
    return (data ?? []) as Page[]
  })() : []

  return (
    <main className="flex-1" style={{ background: '#0a0a0a', color: '#fff', minHeight: '100vh' }}>
      <div className="max-w-5xl mx-auto px-8 py-10">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link href="/admin" style={{ color: 'rgba(255,255,255,0.4)', textDecoration: 'none', fontSize: 18 }}>←</Link>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 600, color: '#fff', marginBottom: 2 }}>Flipbook Pages</h1>
              {issue && (
                <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', fontFamily: 'sans-serif' }}>
                  {issue.semester} — {pages.length} page{pages.length !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>
          {issue && <Link
            href={issueReadPath(issue)}
            target="_blank"
            style={{
              fontSize: 13,
              color: 'rgba(255,255,255,0.5)',
              fontFamily: 'sans-serif',
              textDecoration: 'none',
              border: '0.5px solid rgba(255,255,255,0.15)',
              borderRadius: 6,
              padding: '6px 12px',
            }}
          >
            Preview flipbook ↗
          </Link>}
        </div>

        {/* Issue picker */}
        {issues.length > 1 && (
          <nav aria-label="Issue" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
            {issues.map((i) => {
              const selected = i.id === issue?.id
              const status = i.is_current ? 'live' : isPublicIssue(i) ? 'archived' : 'upcoming'
              return (
                <Link
                  key={i.id}
                  href={`/admin/pages?issue=${i.slug}`}
                  aria-current={selected ? 'page' : undefined}
                  style={{
                    fontSize: 13,
                    fontFamily: 'sans-serif',
                    textDecoration: 'none',
                    borderRadius: 999,
                    padding: '6px 14px',
                    border: `0.5px solid ${selected ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.15)'}`,
                    background: selected ? 'rgba(255,255,255,0.1)' : 'transparent',
                    color: selected ? '#fff' : 'rgba(255,255,255,0.55)',
                  }}
                >
                  {i.semester}
                  <span style={{ marginLeft: 8, fontSize: 11, color: i.is_current ? '#FF3E68' : 'rgba(255,255,255,0.35)' }}>
                    {status}
                  </span>
                </Link>
              )
            })}
          </nav>
        )}

        {!issue ? (
          <p style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'sans-serif', fontSize: 14 }}>
            No issues yet. Create one in Supabase first.
          </p>
        ) : (
          // key: remount when switching issues so the client's page state resets
          <AdminPagesClient key={issue.id} issue={issue} initialPages={pages} />
        )}
      </div>
    </main>
  )
}
