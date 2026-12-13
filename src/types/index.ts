// ----------------------------------------------------------------
// Domain types — the shape of data used throughout the application
// ----------------------------------------------------------------

export type MediaType = 'prose' | 'poetry' | 'visual-art' | 'audio' | 'film' | 'game' | 'research'

export type Genre = string

export interface Issue {
  id: string
  title: string           // e.g. "2026 Spring Issue"
  slug: string            // URL handle: /issues/<slug>. Set by a DB trigger on insert; never changes.
  semester: string        // e.g. "Spring 2026"
  published_at: string    // ISO date string
  is_current: boolean     // true for the issue shown on the homepage
  cover_image_url: string | null
}

export interface Author {
  id: string
  name: string
  slug: string            // URL handle: /contributors/<slug>. Set by a DB trigger on insert; never changes.
  major: string | null
  graduation_year: number | null
  bio: string | null
}

// Private contact info — admin-only table (RLS blocks anon). Never join this
// into anything a public page fetches.
export interface AuthorContact {
  author_id: string
  email: string | null
  created_at: string
}

// The author fields that are safe to send to the browser on work listings.
// Add a field here only if it's meant to be public. Never add `email`.
export type PublicAuthor = Pick<Author, 'id' | 'name' | 'slug'>

// One row of work_authors: who made a work, in byline order.
export interface Credit {
  position: number        // 0 = first in the byline
  role: string | null     // e.g. 'music'; null = plain author
  author: PublicAuthor
}

export interface Work {
  id: string
  title: string
  media_type: MediaType
  genre: Genre
  description: string | null
  content: string | null          // Full text body for prose and poetry
  works_cited: string | null      // Optional citations section for prose
  media_url: string | null        // URL to file in Supabase Storage
  external_link: string | null    // External link for audio (Spotify, SoundCloud, etc.)
  created_at: string
  issue_id: string
  author_id: string               // LEGACY: first author only. Read `credits` instead; column will be dropped.
  start_page: number | null       // Page number in the print zine where this work begins
  position: number | null         // Display order on the homepage listing
  // Joined relations (populated when fetched with select)
  issue?: Issue
  credits?: Credit[]              // from work_authors; use sortedCredits()
  work_images?: WorkImage[]
  work_audio_files?: WorkAudioFile[]
}

export interface Page {
  id: string
  issue_id: string
  page_number: number
  image_url: string
  created_at: string
}

export interface WorkImage {
  id: string
  work_id: string
  image_url: string
  position: number
  created_at: string
}

export interface WorkAudioFile {
  id: string
  work_id: string
  audio_url: string
  track_title: string
  position: number
  created_at: string
}

export type TreeNode = {
     name: string;
     type: string;
     children?: TreeNode[];
     work?: Work;
};