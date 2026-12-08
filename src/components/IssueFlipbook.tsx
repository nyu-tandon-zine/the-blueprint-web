import FlipbookViewer from '@/components/FlipbookViewer'
import PreviewBanner from '@/components/PreviewBanner'
import { getFlipbookData } from '@/lib/issues'
import type { Issue } from '@/types'

/** Server component: one issue's flipbook. Shared by /read and /issues/<slug>/read. */
export default async function IssueFlipbook({ issue, preview = false }: { issue: Issue; preview?: boolean }) {
  const { pages, works } = await getFlipbookData(issue.id)

  return (
    <main className="flex-1 bg-black">
      {preview && <PreviewBanner issue={issue} />}
      {pages.length === 0 ? (
        <div className="flex items-center justify-center" style={{ minHeight: '60vh' }}>
          <p className="text-gray-500">This issue doesn&apos;t have any pages yet.</p>
        </div>
      ) : (
        <FlipbookViewer pages={pages} issue={issue} works={works} />
      )}
    </main>
  )
}
