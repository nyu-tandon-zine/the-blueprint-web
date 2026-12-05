'use client'

import { useEffect, useRef, useState } from 'react'
import type { TreeNode } from '@/types'

type Win = { id: number; node: TreeNode; x: number; y: number; z: number }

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
    <div className="relative flex-1 min-h-[600px] overflow-hidden bg-[#3a6ea5] select-none text-black">
      {/* Desktop icons, stacked in columns down the left side */}
      <div className="absolute inset-0 bottom-10 p-3 flex flex-col flex-wrap content-start gap-2">
        <Icons nodes={tree.children} onOpen={open} light />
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
// `light` makes the label white so it reads on the wallpaper.
function Icons({
  nodes,
  onOpen,
  light = false,
}: {
  nodes?: TreeNode[]
  onOpen: (n: TreeNode) => void
  light?: boolean
}) {
  if (!nodes || nodes.length === 0) {
    return <p className={`text-sm ${light ? 'text-white' : 'text-gray-500'}`}>This folder is empty.</p>
  }
  return (
    <>
      {nodes.map((node, i) => (
        <button
          key={i}
          onDoubleClick={() => onOpen(node)}
          onKeyDown={(e) => e.key === 'Enter' && onOpen(node)}
          title={node.name}
          className="group w-20 flex flex-col items-center gap-1 p-1 rounded outline-none"
        >
          <span className="text-4xl leading-none" aria-hidden>
            {node.type === 'Folder' ? '📁' : '📄'}
          </span>
          <span
            className={`text-xs text-center leading-tight break-words px-1 rounded-sm line-clamp-2
              group-focus:bg-[#0a246a] group-focus:text-white
              ${light ? 'text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.8)]' : 'text-black'}`}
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

  return (
    <div
      onPointerDown={() => onFocus(win.id)}
      style={{ left: win.x, top: win.y, zIndex: win.z }}
      className="absolute w-[480px] h-[360px] min-w-[200px] min-h-[120px] flex flex-col bg-white border border-gray-400 rounded-md shadow-xl overflow-hidden resize"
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
        className={`flex items-center justify-between gap-2 px-2 h-8 shrink-0 cursor-default border-b border-gray-300
          ${active ? 'bg-gray-200' : 'bg-gray-100 text-gray-500'}`}
      >
        <span className="text-sm truncate">
          {win.node.type === 'Folder' ? '📁' : '📄'} {win.node.name}
        </span>
        {/* stopPropagation so pressing the button doesn't start a drag */}
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onClose(win.id)}
          aria-label="Close"
          className="w-6 h-6 shrink-0 rounded text-sm leading-none hover:bg-red-500 hover:text-white"
        >
          ✕
        </button>
      </div>
      <div className="flex-1 overflow-auto">{children}</div>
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
    <div className="absolute inset-x-0 bottom-0 h-10 z-[100000] flex items-center gap-1 px-2 bg-gray-200/95 border-t border-gray-400">
      <div className="flex-1 flex gap-1 overflow-x-auto min-w-0">
        {wins.map((w) => (
          <button
            key={w.id}
            onClick={() => onFocus(w.id)}
            className={`max-w-44 truncate px-3 h-7 text-xs rounded border
              ${w.id === activeId ? 'bg-white border-gray-400' : 'border-transparent hover:bg-gray-100'}`}
          >
            {w.node.name}
          </button>
        ))}
      </div>
      <span className="text-xs px-2 tabular-nums">{clock}</span>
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
          <a href={work.external_link} target="_blank" rel="noreferrer" className="text-blue-700 underline">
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
        <a href={`/works/${work.id}`} className="text-blue-700 underline">
          Open {work.title}
        </a>
      )
  }
}
