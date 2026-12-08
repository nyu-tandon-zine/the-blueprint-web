import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import IssueFlipbook from '@/components/IssueFlipbook'
import { getIssueBySlug } from '@/lib/issues'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const found = await getIssueBySlug(slug)
  if (!found) return { title: 'Issue not found — The Blueprint' }
  return {
    title: `${found.issue.title} (Flipbook) — The Blueprint`,
    ...(found.preview && { robots: { index: false, follow: false } }),
  }
}

export default async function IssueReadPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const found = await getIssueBySlug(slug)
  if (!found) notFound()

  return <IssueFlipbook issue={found.issue} preview={found.preview} />
}
