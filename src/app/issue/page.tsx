import HomepageClient from '@/components/HomepageClient'
import { getCurrentIssue, getWorksForIssue } from '@/lib/issues'

export const dynamic = 'force-dynamic'

// The regular issue page (what used to be the homepage). The landing page at
// `/` is now the entrance; this is where the desktop's logo leads.
export default async function IssuePage() {
  const issue = await getCurrentIssue()

  if (!issue) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <p style={{ color: 'rgba(255,255,255,0.4)', fontFamily: 'sans-serif' }}>
          No current issue found.
        </p>
      </main>
    )
  }

  const works = await getWorksForIssue(issue.id)
  return <HomepageClient issue={issue} works={works} />
}
