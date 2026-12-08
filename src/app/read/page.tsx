import IssueFlipbook from '@/components/IssueFlipbook'
import { getCurrentIssue } from '@/lib/issues'

export const dynamic = 'force-dynamic'

export default async function ReadPage() {
  const issue = await getCurrentIssue()

  if (!issue) {
    return (
      <main className="flex-1 bg-black flex items-center justify-center">
        <p className="text-gray-500">No current issue found.</p>
      </main>
    )
  }

  return <IssueFlipbook issue={issue} />
}
