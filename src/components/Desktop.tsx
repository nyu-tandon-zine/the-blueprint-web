'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Jacquard_12, Jacquard_24, IM_Fell_DW_Pica } from 'next/font/google'
import type { TreeNode } from '@/types'

// Brand type: Jacquard 12 for titles, Jacquard 24 for headings, IM Fell for body.
const jacquard12 = Jacquard_12({ weight: '400', subsets: ['latin'], variable: '--font-j12' })
const jacquard24 = Jacquard_24({ weight: '400', subsets: ['latin'], variable: '--font-j24' })
const fell = IM_Fell_DW_Pica({ weight: '400', style: ['normal', 'italic'], subsets: ['latin'], variable: '--font-fell' })

const J12 = 'font-[family-name:var(--font-j12)]'
const J24 = 'font-[family-name:var(--font-j24)]'
const FELL = 'font-[family-name:var(--font-fell)]'

// Brand palette, one colour family per kind of work:
// blue = folders/structure, pink-red = writing, yellow = visual art,
// teal = film, green = audio, electric teal = games.
type Swatch = { bar: string; text: string; glow: string }
const SWATCHES: Record<string, Swatch> = {
  Folder: { bar: '#1C5BD1', text: '#FFFFFF', glow: '#4F8BFF' },
  prose: { bar: '#E8304A', text: '#FFFFFF', glow: '#FF4D6D' },
  poetry: { bar: '#E8304A', text: '#FFFFFF', glow: '#FF4D6D' },
  'visual-art': { bar: '#FFF833', text: '#1A1600', glow: '#FFF833' },
  film: { bar: '#0E5F5F', text: '#FFFFFF', glow: '#00F5D4' },
  audio: { bar: '#A3EE00', text: '#0F1F00', glow: '#13FF00' },
  game: { bar: '#00F5D4', text: '#00201C', glow: '#7FF7F2' },
}
const DEFAULT_SWATCH: Swatch = { bar: '#E8304A', text: '#FFFFFF', glow: '#FF4D6D' }

function swatchFor(node: TreeNode): Swatch {
  if (node.type === 'Folder') return SWATCHES.Folder
  return SWATCHES[node.work?.media_type ?? ''] ?? DEFAULT_SWATCH
}

// Decorative glowing pixel blocks (grid cells), echoing the brand sheet.
const PIXELS: [number, number][] = [
  [3, 0], [4, 0], [4, 1], [5, 1], [2, 2], [5, 2], [6, 2], [1, 3], [2, 3], [6, 3],
  [3, 4], [4, 4], [0, 5], [4, 5], [5, 5], [2, 6], [3, 6], [5, 7], [1, 8], [2, 8],
]

type Win = { id: number; node: TreeNode; x: number; y: number; z: number }

// Our own icon images (public/icons), so every OS shows the same thing
// instead of its own emoji font.
const MEDIA_ICONS: Record<string, string> = {
  prose: '/icons/text.png',
  poetry: '/icons/text.png',
  'visual-art': '/icons/image.svg',
  film: '/icons/film.svg',
  audio: '/icons/audio.png',
  game: '/icons/game.svg',
}

function iconFor(node: TreeNode): string {
  if (node.type === 'Folder') return '/icons/folder.png'
  return MEDIA_ICONS[node.work?.media_type ?? ''] ?? '/icons/file.svg'
}

// First picture of a visual-art work, used for its thumbnail icon.
function previewFor(node: TreeNode): string | null {
  const work = node.work
  if (!work || work.media_type !== 'visual-art') return null
  const first = [...(work.work_images ?? [])].sort((a, b) => a.position - b.position)[0]
  return first?.image_url ?? work.media_url ?? null
}

// How many pixels across the thumbnail is before it's blown up. Lower = chunkier.
const THUMB_PIXELS = 24

// Shows `src` shrunk to THUMB_PIXELS×THUMB_PIXELS, then scaled back up with
// hard edges so it looks like pixel art. Falls back to the normal icon if the
// picture can't load.
function PixelThumb({ src, fallback, size }: { src: string; fallback: string; size: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      const ctx = canvas.current?.getContext('2d')
      if (!ctx) return
      // Crop the middle square so wide or tall pictures aren't squashed.
      const side = Math.min(img.width, img.height)
      const sx = (img.width - side) / 2
      const sy = (img.height - side) / 2
      ctx.clearRect(0, 0, THUMB_PIXELS, THUMB_PIXELS)
      ctx.drawImage(img, sx, sy, side, side, 0, 0, THUMB_PIXELS, THUMB_PIXELS)
    }
    img.onerror = () => setFailed(true)
    img.src = src
  }, [src])

  if (failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={fallback} alt="" width={size} height={size} style={{ width: size, height: size }} draggable={false} />
  }
  return (
    <canvas
      ref={canvas}
      width={THUMB_PIXELS}
      height={THUMB_PIXELS}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className="border border-white/90 bg-black/40 shadow-[0_0_8px_rgba(255,255,255,0.5)]"
    />
  )
}

// A node's icon: a pixel thumbnail for pictures, otherwise the type icon.
function NodeIcon({ node, size }: { node: TreeNode; size: number }) {
  const preview = previewFor(node)
  if (preview) return <PixelThumb src={preview} fallback={iconFor(node)} size={size} />
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={iconFor(node)} alt="" width={size} height={size} style={{ width: size, height: size }} draggable={false} />
}

export default function Desktop({ tree }: { tree: TreeNode }) {
  const [wins, setWins] = useState<Win[]>([])
  const nextId = useRef(1)
  const topZ = useRef(1)

  function open(node: TreeNode) {
    // If this item is already open, just bring its window to the front.
    const existing = wins.find((w) => w.node === node)
    if (existing) return focus(existing.id)

    const id = nextId.current++
    const z = ++topZ.current
    const offset = (wins.length % 8) * 24
    setWins((ws) => [...ws, { id, node, x: 140 + offset, y: 30 + offset, z }])
  }

  function close(id: number) {
    setWins((ws) => ws.filter((w) => w.id !== id))
  }

  function focus(id: number) {
    const z = ++topZ.current
    setWins((ws) => ws.map((w) => (w.id === id ? { ...w, z } : w)))
  }

  function move(id: number, x: number, y: number) {
    setWins((ws) => ws.map((w) => (w.id === id ? { ...w, x, y } : w)))
  }

  const activeId = wins.length ? wins.reduce((a, b) => (a.z > b.z ? a : b)).id : null

  return (
    <div
      className={`${jacquard12.variable} ${jacquard24.variable} ${fell.variable} ${FELL}
        relative flex-1 min-h-[600px] overflow-hidden select-none text-white
        bg-[linear-gradient(125deg,#8A0A1E_0%,#4A0A2C_35%,#140A30_65%,#050A24_100%)]`}
    >
      {/* Wallpaper decoration: glowing pixel blocks and the masthead
      <div aria-hidden className="pointer-events-none absolute right-[6%] top-[8%] w-[196px] h-[252px] opacity-90">
        {PIXELS.map(([x, y], i) => (
          <span
            key={i}
            className="absolute w-7 h-7 bg-white shadow-[0_0_14px_rgba(255,255,255,0.85)]"
            style={{ left: x * 28, top: y * 28 }}
          />
        ))}
      </div> */}
      <p
        aria-hidden
        className={`${J12} pointer-events-none absolute right-8 bottom-16 text-7xl leading-none text-white/90
          [text-shadow:0_0_12px_rgba(255,255,255,0.6)]`}
      >
        The Blueprint
      </p>

      {/* Desktop icons, stacked in columns down the left side */}
      <div className="absolute inset-0 bottom-11 p-3 flex flex-col flex-wrap content-start gap-2">
        <Icons nodes={tree.children} onOpen={open} />
      </div>

      {wins.map((w) => (
        <Window
          key={w.id}
          win={w}
          active={w.id === activeId}
          onClose={close}
          onFocus={focus}
          onMove={move}
        >
          {w.node.type === 'Folder' ? (
            <div className="flex flex-wrap content-start gap-2 p-3">
              <Icons nodes={w.node.children} onOpen={open} />
            </div>
          ) : (
            <div className="p-4 select-text">
              <WorkContent node={w.node} />
            </div>
          )}
        </Window>
      ))}

      <Taskbar wins={wins} activeId={activeId} onFocus={focus} />
    </div>
  )
}

// Double-clickable icons (used on the desktop and inside folders).
function Icons({ nodes, onOpen }: { nodes?: TreeNode[]; onOpen: (n: TreeNode) => void }) {
  if (!nodes || nodes.length === 0) {
    return <p className="text-sm italic text-white/60">This folder is empty.</p>
  }
  return (
    <>
      {nodes.map((node, i) => (
        <button
          key={i}
          onDoubleClick={() => onOpen(node)}
          onKeyDown={(e) => e.key === 'Enter' && onOpen(node)}
          title={node.name}
          className="group w-20 flex flex-col items-center gap-1 p-1 outline-none"
        >
          <span className="transition-[filter] group-hover:drop-shadow-[0_0_6px_rgba(0,255,255,0.7)] group-focus:drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]">
            <NodeIcon node={node} size={40} />
          </span>
          <span
            className="text-[13px] text-center leading-tight break-words px-1 line-clamp-2 text-white
              [text-shadow:0_0_4px_rgba(0,0,0,0.9)]
              group-focus:bg-[#E8304A] group-focus:[text-shadow:none]"
          >
            {node.name}
          </span>
        </button>
      ))}
    </>
  )
}

function Window({
  win,
  active,
  onClose,
  onFocus,
  onMove,
  children,
}: {
  win: Win
  active: boolean
  onClose: (id: number) => void
  onFocus: (id: number) => void
  onMove: (id: number, x: number, y: number) => void
  children: React.ReactNode
}) {
  // Where inside the title bar the pointer grabbed it; null when not dragging.
  const grab = useRef<{ dx: number; dy: number } | null>(null)
  const sw = swatchFor(win.node)

  return (
    <div
      onPointerDown={() => onFocus(win.id)}
      style={{
        left: win.x,
        top: win.y,
        zIndex: win.z,
        boxShadow: active ? `0 0 18px ${sw.glow}99, 0 0 2px #fff` : '0 0 8px rgba(255,255,255,0.25)',
      }}
      className={`absolute w-[480px] h-[360px] min-w-[200px] min-h-[120px] flex flex-col overflow-hidden resize
        bg-[#0B0A22]/95 border ${active ? 'border-white' : 'border-white/40'}`}
    >
      <div
        onPointerDown={(e) => {
          grab.current = { dx: e.clientX - win.x, dy: e.clientY - win.y }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (grab.current) onMove(win.id, e.clientX - grab.current.dx, Math.max(0, e.clientY - grab.current.dy))
        }}
        onPointerUp={() => {
          grab.current = null
        }}
        style={{ background: sw.bar, color: sw.text }}
        className={`flex items-center justify-between gap-2 px-2 h-9 shrink-0 cursor-default border-b border-white/70
          ${active ? '' : 'saturate-[0.35] brightness-75'}`}
      >
        <span className={`${J24} flex items-center gap-1.5 min-w-0 text-xl leading-none`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={iconFor(win.node)} alt="" width={16} height={16} className="w-4 h-4 shrink-0" draggable={false} />
          <span className="truncate">{win.node.name}</span>
        </span>
        {/* stopPropagation so pressing the button doesn't start a drag */}
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onClose(win.id)}
          aria-label="Close"
          className="w-6 h-6 shrink-0 border border-current text-xs leading-none hover:bg-[#FF0040] hover:text-white hover:border-white"
        >
          ✕
        </button>
      </div>
      <div className="flex-1 overflow-auto text-[15px] leading-relaxed text-[#F8F1E2]">{children}</div>
    </div>
  )
}

function Taskbar({
  wins,
  activeId,
  onFocus,
}: {
  wins: Win[]
  activeId: number | null
  onFocus: (id: number) => void
}) {
  // Start empty so the server and browser render the same thing, then fill in.
  const [clock, setClock] = useState('')
  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))
    tick()
    const id = setInterval(tick, 10_000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="absolute inset-x-0 bottom-0 h-11 z-[100000] flex items-center gap-2 px-2 bg-[#06051A]/95 border-t border-white/80 shadow-[0_-2px_12px_rgba(255,255,255,0.25)]">
      {/* Like a Start button: leaves the desktop for the regular issue page. */}
      <Link
        href="/issue"
        title="Go to the issue page"
        className={`${J12} px-2 text-2xl leading-none text-white no-underline [text-shadow:0_0_8px_rgba(255,255,255,0.6)]
          hover:[text-shadow:0_0_12px_rgba(255,255,255,1)]`}
      >
        Blueprint
      </Link>
      <div className="flex-1 flex gap-1 overflow-x-auto min-w-0">
        {wins.map((w) => {
          const sw = swatchFor(w.node)
          const active = w.id === activeId
          return (
            <button
              key={w.id}
              onClick={() => onFocus(w.id)}
              style={{ borderBottomColor: sw.bar }}
              className={`max-w-44 truncate px-3 h-8 text-[13px] border border-b-4
                ${active ? 'bg-white/15 border-white' : 'border-white/30 text-white/70 hover:bg-white/10'}`}
            >
              {w.node.name}
            </button>
          )
        })}
      </div>
      <span className="text-sm px-2 tabular-nums">{clock}</span>
    </div>
  )
}

function WorkContent({ node }: { node: TreeNode }) {
  const work = node.work
  if (!work) return <p>{node.name}</p>

  switch (work.media_type) {
    case 'prose':
    case 'poetry':
      return <p style={{ whiteSpace: 'pre-wrap' }}>{work.content}</p>
    case 'visual-art': {
      // Images live in work_images; media_url is the old single-image field.
      const images = [...(work.work_images ?? [])].sort((a, b) => a.position - b.position)
      if (images.length === 0 && work.media_url) {
        return <img src={work.media_url} alt={work.title} className="max-w-full" />
      }
      if (images.length === 0) return <p>No image</p>
      return (
        <div className="flex flex-col gap-2">
          {images.map((img) => (
            <img key={img.id} src={img.image_url} alt={work.title} className="max-w-full" />
          ))}
        </div>
      )
    }
    case 'film':
      if (work.media_url) return <video src={work.media_url} controls className="max-w-full" />
      if (work.external_link) {
        return (
          <a href={work.external_link} target="_blank" rel="noreferrer" className="text-[#7FF7F2] underline">
            Watch {work.title}
          </a>
        )
      }
      return <p>No video</p>
    case 'audio': {
      // Tracks live in work_audio_files; media_url is the old single-file field.
      const tracks = [...(work.work_audio_files ?? [])].sort((a, b) => a.position - b.position)
      if (tracks.length === 0 && work.media_url) return <audio src={work.media_url} controls />
      if (tracks.length === 0) return <p>No audio</p>
      return (
        <ul className="flex flex-col gap-3">
          {tracks.map((t) => (
            <li key={t.id}>
              {t.track_title}
              <br />
              <audio src={t.audio_url} controls />
            </li>
          ))}
        </ul>
      )
    }
    default:
      return (
        <a href={`/works/${work.id}`} className="text-[#7FF7F2] underline">
          Open {work.title}
        </a>
      )
  }
}
