import { cache } from 'react'
import { supabase } from '@/lib/supabase'
import { createClient as createServerClient } from '@/lib/supabase-server'
import { CREDITS_SELECT } from '@/lib/credits'
import { isPublicIssue, todayInNewYork } from '@/lib/issue-paths'
import type { Issue, Page, Work } from '@/types'

// Server-only issue queries. Every public page that needs "an issue" goes
// through here, so the visibility rules live in one place.

export const ISSUE_COLUMNS = 'id, title, slug, semester, published_at, is_current, cover_image_url'

const FLIPBOOK_WORK_COLUMNS =
  'id, title, media_type, genre, start_page, author_id, issue_id, created_at, description, content, works_cited, media_url, external_link'

/**
 * The issue shown at `/`. Normally the one flagged is_current; if none is
 * flagged (mid-rollover, or someone unset it), fall back to the newest
 * published issue instead of blanking the homepage.
 */
export const getCurrentIssue = cache(async (): Promise<Issue | null> => {
  const { data, error } = await supabase
    .from('issues')
    .select(ISSUE_COLUMNS)
    .eq('is_current', true)
    .maybeSingle()

  if (error) throw error
  if (data) return data as Issue

  const { data: latest, error: latestError } = await supabase
    .from('issues')
    .select(ISSUE_COLUMNS)
    .lte('published_at', todayInNewYork())
    .order('published_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (latestError) throw latestError
  return (latest as Issue | null) ?? null
})

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/**
 * An issue by slug, for /issues/<slug>. Public visitors only get published
 * issues; signed-in staff also get unpublished ones (`preview: true`) so the
 * next issue can be checked before it goes live.
 */
export const getIssueBySlug = cache(
  async (slug: string): Promise<{ issue: Issue; preview: boolean } | null> => {
    if (!SLUG.test(slug)) return null

    const { data, error } = await supabase
      .from('issues')
      .select(ISSUE_COLUMNS)
      .eq('slug', slug)
      .maybeSingle()

    if (error) throw error
    if (!data) return null

    const issue = data as Issue
    if (isPublicIssue(issue)) return { issue, preview: false }

    const staff = await createServerClient()
    const { data: { user } } = await staff.auth.getUser()
    return user ? { issue, preview: true } : null
  }
)

/** Published issues other than the current one, newest first — the archive. */
export async function getPastIssues(): Promise<Issue[]> {
  const { data, error } = await supabase
    .from('issues')
    .select(ISSUE_COLUMNS)
    .eq('is_current', false)
    .lte('published_at', todayInNewYork())
    .order('published_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as Issue[]
}

/** Works for an issue's web-mode listing, in homepage order. */
export async function getWorksForIssue(issueId: string): Promise<Work[]> {
  const { data, error } = await supabase
    .from('works')
    // work_images feeds the artwork previews on the Visual tab
    .select(`*, ${CREDITS_SELECT}, work_images(*)`)
    .eq('issue_id', issueId)
    .order('position', { ascending: true })

  if (error) throw error
  return (data ?? []) as Work[]
}

/** Scanned pages plus the works that start on a page (for the jump-to menu). */
export async function getFlipbookData(issueId: string): Promise<{ pages: Page[]; works: Work[] }> {
  const [pagesRes, worksRes] = await Promise.all([
    supabase
      .from('pages')
      .select('*')
      .eq('issue_id', issueId)
      .order('page_number', { ascending: true }),
    supabase
      .from('works')
      .select(FLIPBOOK_WORK_COLUMNS)
      .eq('issue_id', issueId)
      .not('start_page', 'is', null)
      .order('start_page', { ascending: true }),
  ])

  if (pagesRes.error) throw pagesRes.error
  if (worksRes.error) throw worksRes.error
  return { pages: (pagesRes.data ?? []) as Page[], works: (worksRes.data ?? []) as Work[] }
}
