"use client";

import { useRef, type ReactNode, type PointerEvent } from "react";
import styles from "./desktop.module.css";

interface Props {
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  active: boolean;
  minimized: boolean;
  status?: string;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onMove: (x: number, y: number) => void;
  children: ReactNode;
}

export default function Window(p: Props) {
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  const startDrag = (e: PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { dx: e.clientX - p.x, dy: e.clientY - p.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const moveDrag = (e: PointerEvent<HTMLElement>) => {
    if (!drag.current) return;
    // Keep at least part of the title bar on screen.
    const x = Math.min(Math.max(e.clientX - drag.current.dx, 80 - p.width), window.innerWidth - 80);
    const y = Math.min(Math.max(e.clientY - drag.current.dy, 0), window.innerHeight - 80);
    p.onMove(x, y);
  };

  const endDrag = () => (drag.current = null);

  return (
    <section
      role="dialog"
      aria-label={p.title}
      className={`${styles.window} ${p.active ? styles.active : ""}`}
      style={{
        left: p.x,
        top: p.y,
        width: p.width,
        height: p.height,
        zIndex: p.z,
        display: p.minimized ? "none" : undefined, // hidden, not unmounted: music keeps playing
      }}
      onPointerDownCapture={p.onFocus}
    >
      <header
        className={styles.titlebar}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <span className={styles.title}>{p.title}</span>
        <div className={styles.controls}>
          <button onClick={p.onMinimize} aria-label="Minimize">–</button>
          <button onClick={p.onClose} aria-label="Close">×</button>
        </div>
      </header>

      <div className={styles.body}>
        {p.children}
        {!p.active && <div className={styles.shield} />}
      </div>

      {p.status && <footer className={styles.status}>{p.status}</footer>}
    </section>
  );
}
