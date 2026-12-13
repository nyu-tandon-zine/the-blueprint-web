'use client'

// ----------------------------------------------------------------
// VisualGallery — what the homepage "Visual" tab shows instead of the
// plain text list: a preview of every piece.
//
//   Art    justified rows — each piece at its true proportions, each row
//          stretched to fill the line.
//   Films  a reel of 16:9 screens using the YouTube thumbnail.
//
// The one hard part: the database stores only image URLs, not sizes, so a
// piece's shape isn't known up front. For each piece the gallery first
// fetches a tiny copy of the image (a couple of KB) just to read its
// proportions, lays the rows out once every piece has reported, fades in,
// and only then loads the real thumbnails into frames that already have
// the right shape — so nothing jumps around in view.
//
// Shapes are remembered in localStorage, so a returning reader skips the
// measuring. If a shape still isn't known after a short wait the gallery
// shows anyway with a 4:5 frame for that piece and keeps that layout (the
// late image is cropped to fit rather than re-flowing the rows).
//
// If image width/height are ever saved at upload, pass them in as the
// starting ratio and the measuring goes away.
// ----------------------------------------------------------------

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import Image, { getImageProps } from 'next/image'
import Link from 'next/link'
import type { Work } from '@/types'
import { sortedCredits, creditNames } from '@/lib/credits'
import { workImageUrls, youTubeThumbnail } from '@/lib/previews'
import { justifiedRows } from '@/lib/justifiedRows'
import styles from './VisualGallery.module.css'

// ── Tunables ────────────────────────────────────────────────────────────────

const DEFAULT_RATIO = 0.8          // 4:5, used until an image reports its real shape
const MIN_RATIO = 0.6              // shapes beyond these are cropped gently rather than
const MAX_RATIO = 2.4              //   allowed to make a sliver or a banner
const REVEAL_TIMEOUT_MS = 2000     // don't hold the gallery back longer than this for slow images

// Thumbnail width hint for the image optimizer, used only until the layout
// is known; after that each piece asks for exactly the width it is shown at.
const ART_SIZES = '(max-width: 600px) 50vw, (max-width: 900px) 28vw, 320px'

/** A tiny copy of an image from the optimizer — enough to read its proportions. */
function probeUrl(src: string) {
  return getImageProps({ src, alt: '', width: 64, height: 64 }).props.src
}

/** Row geometry for a given gallery width. Kept in JS so the maths and the CSS can't disagree. */
function rowGeometry(width: number) {
  const gap = width >= 836 ? 24 : width >= 540 ? 20 : 12
  const targetHeight = Math.min(340, Math.max(200, 90 + width * 0.21))
  const maxHeight = targetHeight * (width < 540 ? 1.5 : 1.3)
  return { width, gap, targetHeight, maxHeight }
}

// ── Remembered image shapes (URL → width / height) ──────────────────────────
// A tiny store read with useSyncExternalStore: shared by every mount of the
// gallery (so switching tabs back is instant) and mirrored to localStorage.

const STORAGE_KEY = 'blueprint:image-ratios'
const MAX_REMEMBERED = 400
const NO_RATIOS: Readonly<Record<string, number>> = {}

let ratios: Readonly<Record<string, number>> = NO_RATIOS
let restored = false
const listeners = new Set<() => void>()

function getRatios() {
  if (!restored) {
    restored = true
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')
      if (saved && typeof saved === 'object') {
        const clean: Record<string, number> = {}
        for (const [url, ratio] of Object.entries(saved)) {
          if (typeof ratio === 'number' && ratio >= MIN_RATIO && ratio <= MAX_RATIO) clean[url] = ratio
        }
        ratios = clean
      }
    } catch {
      // storage unavailable or corrupted — just measure again
    }
  }
  return ratios
}

function rememberRatio(url: string, ratio: number) {
  if (getRatios()[url] === ratio) return
  const entries = Object.entries({ ...ratios, [url]: ratio }).slice(-MAX_REMEMBERED)
  ratios = Object.fromEntries(entries)
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ratios))
  } catch {
    // private mode / quota — the in-memory copy still works for this visit
  }
  listeners.forEach((notify) => notify())
}

/** Read a loaded image's proportions and remember them. False if it has none. */
function rememberShape(url: string, img: HTMLImageElement) {
  const { naturalWidth, naturalHeight } = img
  if (!(naturalWidth > 0 && naturalHeight > 0)) return false
  const ratio = Math.min(MAX_RATIO, Math.max(MIN_RATIO, naturalWidth / naturalHeight))
  rememberRatio(url, Math.round(ratio * 1000) / 1000)
  return true
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}

// ── Component ───────────────────────────────────────────────────────────────

const two = (n: number) => String(n).padStart(2, '0')

export default function VisualGallery({ works }: { works: Work[] }) {
  // Films get their own room; everything else on this tab is still art.
  const art = useMemo(
    () => works.filter((w) => w.media_type !== 'film').map((work) => ({ work, images: workImageUrls(work) })),
    [works]
  )
  const films = useMemo(() => works.filter((w) => w.media_type === 'film'), [works])

  const known = useSyncExternalStore(subscribe, getRatios, () => NO_RATIOS)
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set())
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(new Set())
  const [waitedLongEnough, setWaitedLongEnough] = useState(false)
  const [width, setWidth] = useState(0)
  const rowsRef = useRef<HTMLUListElement>(null)

  const [unmeasurable, setUnmeasurable] = useState<ReadonlySet<string>>(new Set())

  // Track the width available to a row. Measured before the first paint so
  // the page already has its final height when the browser restores scroll
  // (coming Back from a work).
  useLayoutEffect(() => {
    const el = rowsRef.current
    if (!el) return
    setWidth(Math.round(el.getBoundingClientRect().width))
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Measure every piece whose shape isn't remembered yet, from a tiny copy.
  const toMeasure = art.map(({ images }) => images[0]).filter(Boolean).join('\n')
  useEffect(() => {
    const giveUp = (src: string) => setUnmeasurable((prev) => (prev.has(src) ? prev : new Set(prev).add(src)))
    const probes = (toMeasure ? toMeasure.split('\n') : [])
      .filter((src) => !(src in getRatios()))
      .map((src) => {
        const probe = new window.Image()
        probe.onload = () => {
          if (!rememberShape(src, probe)) giveUp(src)
        }
        probe.onerror = () => giveUp(src)   // the real image gets a try; its own error marks it failed
        probe.src = probeUrl(src)
        return probe
      })
    return () => probes.forEach((probe) => { probe.onload = null; probe.onerror = null })
  }, [toMeasure])

  useEffect(() => {
    const timer = window.setTimeout(() => setWaitedLongEnough(true), REVEAL_TIMEOUT_MS)
    return () => window.clearTimeout(timer)
  }, [])

  const everyShapeKnown = art.every(({ images }) => !images[0] || images[0] in known || failed.has(images[0]))
  const ready = (art.length === 0 || width > 0) && (everyShapeKnown || waitedLongEnough)

  // Once the gallery is on screen its layout is frozen. An image that arrives
  // after that is fitted into the frame it was given (a gentle crop) rather
  // than re-flowing rows under the reader. Its true shape is used the next
  // time the layout changes anyway (a resize) and on every later visit.
  const [frozen, setFrozen] = useState<{ width: number; shapes: Readonly<Record<string, number>> } | null>(null)
  if (ready && frozen?.width !== width) setFrozen({ width, shapes: known })
  const shapes = ready && frozen ? frozen.shapes : known

  // Each piece's shape: measured, remembered, or the default until we know.
  const artRatios = art.map(({ images }) => (images[0] && shapes[images[0]]) || DEFAULT_RATIO)

  // Lay the rows out: where each row breaks, and how wide each piece ends up.
  const geometry = rowGeometry(width)
  const rowStarts = new Set<number>()
  const tileWidths: number[] = []
  let first = 0
  for (const count of justifiedRows(artRatios, geometry)) {
    if (first > 0) rowStarts.add(first)
    const inRow = artRatios.slice(first, first + count)
    const fill = (width - (count - 1) * geometry.gap) / inRow.reduce((sum, r) => sum + r, 0)
    const height = Math.min(geometry.maxHeight, fill)
    for (const ratio of inRow) tileWidths.push(ratio * height)
    first += count
  }

  // The real thumbnail waits until its frame has the right shape (or we've stopped waiting).
  const canLoad = (src: string) => src in known || unmeasurable.has(src) || waitedLongEnough

  const markLoaded = (url: string) => setLoaded((prev) => (prev.has(url) ? prev : new Set(prev).add(url)))
  const markFailed = (url: string) => setFailed((prev) => (prev.has(url) ? prev : new Set(prev).add(url)))

  const showRoomHeads = art.length > 0 && films.length > 0

  return (
    <div className={styles.gallery} data-ready={ready}>
      {art.length > 0 && (
        <section className={styles.room} aria-label="Art">
          {showRoomHeads && <RoomHead title="Art" first={1} last={art.length} />}

          <ul
            ref={rowsRef}
            className={styles.rows}
            style={{ '--gap': `${geometry.gap}px`, '--max-h': `${geometry.maxHeight}px` } as CSSProperties}
          >
            {art.flatMap(({ work, images }, i) => {
              const src = images[0]
              const broken = !!src && failed.has(src)
              const item = (
                <li
                  key={work.id}
                  className={styles.item}
                  style={{ '--r': artRatios[i], '--i': i } as CSSProperties}
                >
                  <Link
                    href={`/works/${work.id}`}
                    className={styles.link}
                    aria-label={describe(work, images.length > 1 ? `${images.length} images` : undefined)}
                  >
                    <span className={styles.frame} data-stack={images.length > 1} aria-hidden>
                      {images.length > 1 && (
                        <>
                          <span className={`${styles.sheet} ${styles.sheetFar}`} />
                          <span className={`${styles.sheet} ${styles.sheetNear}`} />
                        </>
                      )}
                      <span className={styles.plate} data-empty={!src || broken}>
                        {!src || broken ? (
                          <span className={styles.note}>{broken ? 'Image unavailable' : 'Image to come'}</span>
                        ) : canLoad(src) ? (
                          <Image
                            src={src}
                            alt=""   /* the link is named by its aria-label */
                            fill
                            sizes={width > 0 ? `${Math.ceil(tileWidths[i])}px` : ART_SIZES}
                            // Shape known → load as it nears the screen. Unknown → load now: it is the fallback measurement.
                            loading={src in known ? 'lazy' : 'eager'}
                            className={styles.img}
                            data-loaded={loaded.has(src)}
                            onLoad={(e) => {
                              if (!(src in getRatios())) rememberShape(src, e.currentTarget)
                              markLoaded(src)
                            }}
                            onError={() => markFailed(src)}
                          />
                        ) : null}
                      </span>
                    </span>

                    <Caption
                      number={i + 1}
                      work={work}
                      extra={images.length > 1 ? `${images.length} images` : undefined}
                      action="View"
                    />
                  </Link>
                </li>
              )

              return rowStarts.has(i)
                ? [<li key={`break-${work.id}`} className={styles.break} aria-hidden />, item]
                : [item]
            })}
          </ul>
        </section>
      )}

      {films.length > 0 && (
        <section className={styles.room} aria-label="Films">
          {showRoomHeads && <RoomHead title="Films" first={art.length + 1} last={art.length + films.length} />}

          <ul className={styles.reel} data-count={films.length}>
            {films.map((work, i) => {
              const thumb = youTubeThumbnail(work.external_link)
              return (
                <li key={work.id} className={styles.cell} style={{ '--i': art.length + i } as CSSProperties}>
                  <Link href={`/works/${work.id}`} className={styles.link} aria-label={describe(work)}>
                    <span className={styles.screen} aria-hidden>
                      {thumb && !failed.has(thumb) && (
                        <Image
                          src={thumb}
                          alt=""
                          fill
                          unoptimized   /* already a small JPEG on YouTube's CDN */
                          loading="eager"   /* a few KB each; avoids empty screens when scrolling down */
                          className={styles.thumb}
                          data-loaded={loaded.has(thumb)}
                          onLoad={(e) => {
                            // A removed video answers with a 120px grey placeholder, not an error.
                            if (e.currentTarget.naturalWidth > 120) markLoaded(thumb)
                            else markFailed(thumb)
                          }}
                          onError={() => markFailed(thumb)}
                        />
                      )}
                      <span className={styles.play}>
                        <svg viewBox="0 0 13 14"><path d="M0 0l13 7L0 14z" /></svg>
                      </span>
                    </span>

                    <Caption number={art.length + i + 1} work={work} action="Watch" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

/** A tile's accessible name, title first: "Swim, Painting, by Emily Bonner, 5 images". */
function describe(work: Work, extra?: string) {
  const byline = creditNames(sortedCredits(work))
  return [work.title || 'Untitled', work.genre, byline && `by ${byline}`, extra].filter(Boolean).join(', ')
}

function RoomHead({ title, first, last }: { title: string; first: number; last: number }) {
  return (
    <header className={styles.roomHead}>
      <h2 className={styles.roomTitle}>{title}</h2>
      <span className={styles.roomRange} aria-hidden>
        {first === last ? two(first) : <>{two(first)}<i />{two(last)}</>}
      </span>
    </header>
  )
}

/** Number · genre (· "5 images"), title, byline. Plain text: it sits inside the tile's link. */
function Caption({
  number,
  work,
  extra,
  action,
}: {
  number: number
  work: Work
  extra?: string
  action: 'View' | 'Watch'
}) {
  const byline = creditNames(sortedCredits(work))

  return (
    <span className={styles.cap}>
      <span className={styles.kick}>
        <span className={styles.no}>{two(number)}</span>
        {work.genre && <span className={styles.genre}>{work.genre}</span>}
        {extra && <span className={styles.count}>{extra}</span>}
        <span className={styles.go} aria-hidden>
          <span className={styles.goWord}>{action} </span>→
        </span>
      </span>
      <span className={styles.title}>{work.title || 'Untitled'}</span>
      {byline && <span className={styles.by}>{byline}</span>}
    </span>
  )
}
