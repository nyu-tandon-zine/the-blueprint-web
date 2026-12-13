import type { Work } from '@/types'

// ----------------------------------------------------------------
// Preview images for work listings (the homepage Visual tab).
//
// A visual-art work previews with its own images; a film previews with
// its YouTube thumbnail. Everything here is derived from fields the work
// already has — no extra columns or uploads needed.
// ----------------------------------------------------------------

/** The video id from a YouTube link (watch, youtu.be, embed, shorts), or null. */
export function youTubeId(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const { hostname, pathname, searchParams } = new URL(url)
    const host = hostname.replace(/^www\.|^m\./, '')

    let id: string | null = null
    if (host === 'youtu.be') {
      id = pathname.split('/')[1] ?? null
    } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const [, first, second] = pathname.split('/')
      id = first === 'embed' || first === 'shorts' || first === 'live' ? second : searchParams.get('v')
    }

    // Ids are 11 chars today; accept any sane length rather than break on a change.
    return id && /^[\w-]{6,20}$/.test(id) ? id : null
  } catch {
    return null
  }
}

/**
 * YouTube's `hqdefault` still (480×360). It exists for every video, unlike
 * the larger sizes. It is 4:3 with black bars around a 16:9 picture, so show
 * it in a 16:9 box with `object-fit: cover` to crop the bars away.
 */
export function youTubeThumbnail(url: string | null | undefined): string | null {
  const id = youTubeId(url)
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null
}

/** A visual-art work's image URLs in display order (legacy `media_url` as fallback). */
export function workImageUrls(work: Pick<Work, 'work_images' | 'media_url'>): string[] {
  const images = (work.work_images ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((img) => img.image_url)
    .filter(Boolean)

  if (images.length > 0) return images
  return work.media_url ? [work.media_url] : []
}
