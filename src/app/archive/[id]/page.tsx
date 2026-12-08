import { notFound, permanentRedirect } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

// Old archive URLs (/archive/<uuid>) opened an issue's flipbook. Issues now
// live at /issues/<slug>; this keeps any shared links working.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function LegacyArchiveIssuePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!UUID.test(id)) notFound()

  const { data, error } = await supabase
    .from('issues')
    .select('slug')
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  const slug = (data as { slug: string } | null)?.slug
  if (!slug) notFound()

  // Visibility (published / staff preview) is enforced on the target page.
  permanentRedirect(`/issues/${slug}/read`)
}
