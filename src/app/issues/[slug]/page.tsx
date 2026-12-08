import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import HomepageClient from '@/components/HomepageClient'
import { getIssueBySlug, getWorksForIssue } from '@/lib/issues'

export const dynamic = 'force-dynamic'

// Any issue in web mode — the same template as the homepage. The current
// issue is also reachable here, so links to it keep working after rollover.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const found = await getIssueBySlug(slug)
  if (!found) return { title: 'Issue not found — The Blueprint' }
  return {
    title: `${found.issue.title} — The Blueprint`,
    ...(found.preview && { robots: { index: false, follow: false } }),
  }
}

export default async function IssuePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const found = await getIssueBySlug(slug)
  if (!found) notFound()

  const works = await getWorksForIssue(found.issue.id)
  return <HomepageClient issue={found.issue} works={works} preview={found.preview} />
}
