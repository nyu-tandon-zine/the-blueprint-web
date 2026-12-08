'use client'

import type { Work } from '@/types'
import Byline from '@/components/Byline'
import { sortedCredits, creditNames } from '@/lib/credits'
import Link from 'next/link'
import { issuePath } from '@/lib/issue-paths'
import AudioPlayer from './AudioPlayer/Player'

export default function AudioViewer({ work }: { work: Work }) {
  const author = creditNames(sortedCredits(work)) || 'Unknown'

  // Build track list — prefer work_audio_files, fall back to single media_url
  const tracks = (() => {
    const files = work.work_audio_files ?? []
    if (files.length > 0) {
      return files
        .sort((a, b) => a.position - b.position)
        .map((f) => ({ artist: author, track: f.track_title, src: f.audio_url }))
    }
    if (work.media_url) {
      return [{ artist: author, track: work.title, src: work.media_url }]
    }
    return []
  })()

  return (
    <main className="max-w-3xl mx-auto px-5 sm:px-8 py-10 w-full">
      {/* Back link */}
      <Link
        href={issuePath(work.issue)}
        className="inline-block text-gray-500 hover:text-white mb-8 transition-colors"
        aria-label="Back to homepage"
      >
        ←
      </Link>

      {/* Genre label */}
      <p className="text-sm text-gray-500 mb-3 capitalize">{work.genre}</p>

      {/* Title + author */}
      <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight mb-2 break-words">
        {work.title}
      </h1>
      <p className="text-lg text-gray-400 mb-8">By <Byline credits={sortedCredits(work)} /></p>

      {/* Audio player */}
      {tracks.length > 0 ? (
        <div className="mb-8">
          <AudioPlayer tracks={tracks} />
        </div>
      ) : (
        <div className="w-full bg-white/5 rounded p-6 flex items-center justify-center mb-8">
          <p className="text-gray-500 text-sm">Audio not yet available</p>
        </div>
      )}

      {/* Description */}
      {work.description && (
        <p className="text-gray-300 leading-relaxed mb-8">{work.description}</p>
      )}

      {/* External link (Spotify, SoundCloud, etc.) */}
      {work.external_link && (
        <a
          href={work.external_link}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-gray-500 hover:text-white underline underline-offset-4 transition-colors"
        >
          Listen in New Tab →
        </a>
      )}
    </main>
  )
}
