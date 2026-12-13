import type { Issue } from '@/types'

// Client-safe issue helpers (no Supabase, no next/headers) so client
// components like the viewers can import them. Data fetching lives in
// lib/issues.ts.

/** Today as YYYY-MM-DD in New York — same shape as issues.published_at (a `date`). */
export function todayInNewYork(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date())
}

/** Visible to the public: the current issue, or any issue whose publish date has arrived. */
export function isPublicIssue(issue: Pick<Issue, 'is_current' | 'published_at'>): boolean {
  return issue.is_current || issue.published_at <= todayInNewYork()
}

/** Web-mode home of an issue. The current issue lives at `/`. */
export function issuePath(issue: Pick<Issue, 'slug' | 'is_current'> | null | undefined): string {
  if (!issue || issue.is_current) return '/'
  return `/issues/${issue.slug}`
}

/** Flipbook of an issue. The current issue's flipbook lives at `/read`. */
export function issueReadPath(issue: Pick<Issue, 'slug' | 'is_current'>): string {
  return issue.is_current ? '/read' : `/issues/${issue.slug}/read`
}
