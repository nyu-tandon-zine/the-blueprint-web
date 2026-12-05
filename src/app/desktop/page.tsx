import { supabase } from '@/lib/supabase'
import type { Work, Issue, TreeNode } from '@/types'
import HomepageClient from '@/components/HomepageClient'
import { CREDITS_SELECT } from '@/lib/credits'
import Desktop from '@/components/Desktop'

export const dynamic = 'force-dynamic'

// app/desktop/page.tsx (no "use client", so it's a server component)
export default async function DesktopPage() {
  const issue = await getCurrentIssue();
  if (!issue) {
    return <p>No current issue found.</p>;
  }
  const works = await getWorks(issue.id);   // however your homepage gets them
  const tree = buildTree(works, issue);    // the function you'll write
  return <Desktop tree={tree} />;   // Desktop.tsx has "use client"
}

async function getWorks(issueId: string): Promise<Work[]> {
  const { data, error } = await supabase
    .from('works')
    .select(`*, ${CREDITS_SELECT}, work_images(*), work_audio_files(*)`)
    .eq('issue_id', issueId)
    .order('position', { ascending: true });
  if (error) {
    console.error('Error fetching works:', error);
    return [];
  }
  return data as Work[];
}

async function getCurrentIssue(): Promise<Issue | null> {
  const { data, error } = await supabase
    .from('issues')
    .select('*')
    .eq('is_current', true)
    .single()

  if (error) {
    console.error('Error fetching current issue:', error)
    return null
  }
  return data
}


function buildTree(works: Work[], issue: Issue): TreeNode {

    const writtenWorks = works.filter(work => work.media_type === 'prose' || work.media_type === 'poetry');
    const visualWorks = works.filter(work => work.media_type === 'visual-art' || work.media_type === 'film');
    const audioWorks = works.filter(work => work.media_type === 'audio');
    const interactiveWorks = works.filter(work => work.media_type === 'game');
    const poetryWorks = works.filter(work => work.media_type === 'poetry');
    const proseWorks = works.filter(work => work.media_type === 'prose');

    const tree = {
        name: issue.semester,
        type: "Folder",
        children: [
            {
                name: "Written Works",
                type: "Folder",
                children: [
                    {
                        name: "Prose",
                        type: "Folder",
                        children: proseWorks.map(work => ({
                            name: work.title,
                            type: "Work", work
                        }))
                    },
                    {
                        name: "Poetry",
                        type: "Folder",
                        children: poetryWorks.map(work => ({
                            name: work.title,
                            type: "Work", work
                        }))
                    }
                ]
            },
            {
                name: "Visual Works",
                type: "Folder",
                children: visualWorks.map(work => ({
                    name: work.title,
                    type: "Work", work
                }))
            },
            {
                name: "Audio Works",
                type: "Folder",
                children: audioWorks.map(work => ({
                    name: work.title,
                    type: "Work", work
                }))
            },
            {
                name: "Interactive Works",
                type: "Folder",
                children: interactiveWorks.map(work => ({
                    name: work.title,
                    type: "Work", work
                }))
            }
        ]
    }
    return tree
}