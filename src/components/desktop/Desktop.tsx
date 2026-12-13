"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { root, defaultIcons, defaultSize, type FSNode } from "./fs";
import Icon from "./Icon";
import Window from "./Window";
import FolderApp from "./apps/FolderApp";
import ImageViewer from "./apps/ImageViewer";
import TextReader from "./apps/TextReader";
import AudioPlayer from "./apps/AudioPlayer";
import GameApp from "./apps/GameApp";
import styles from "./desktop.module.css";

interface Win {
  node: FSNode;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  minimized: boolean;
}

// Opens README.txt on first load so visitors know what to do.
const OPEN_ON_START = ["Desktop/README.txt"];

export default function Desktop() {
  const [wins, setWins] = useState<Win[]>([]);
  const [startOpen, setStartOpen] = useState(false);
  const [clock, setClock] = useState("");
  const zTop = useRef(10);

  const open = useCallback((node: FSNode) => {
    setStartOpen(false);
    setWins((ws) => {
      const z = ++zTop.current;
      const existing = ws.find((w) => w.node.path === node.path);
      if (existing) return ws.map((w) => (w === existing ? { ...w, z, minimized: false } : w));

      const { width, height } = defaultSize(node.type);
      const cascade = (ws.length % 8) * 28;
      const x = Math.max(0, Math.min(120 + cascade, window.innerWidth - width - 8));
      const y = Math.max(0, Math.min(40 + cascade, window.innerHeight - height - 56));
      return [...ws, { node, x, y, width, height, z, minimized: false }];
    });
  }, []);

  const update = (path: string, patch: Partial<Win>) =>
    setWins((ws) => ws.map((w) => (w.node.path === path ? { ...w, ...patch } : w)));
  const close = (path: string) => setWins((ws) => ws.filter((w) => w.node.path !== path));
  const focus = (path: string) => update(path, { z: ++zTop.current, minimized: false });

  useEffect(() => {
    const find = (n: FSNode, p: string): FSNode | undefined =>
      n.path === p ? n : n.children?.map((c) => find(c, p)).find(Boolean);
    OPEN_ON_START.forEach((p) => {
      const n = find(root, p);
      if (n) open(n);
    });
  }, [open]);

  useEffect(() => {
    const tick = () =>
      setClock(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);

  const visible = wins.filter((w) => !w.minimized);
  const activePath = visible.length
    ? visible.reduce((a, b) => (a.z > b.z ? a : b)).node.path
    : null;

  const renderApp = (node: FSNode) => {
    switch (node.type) {
      case "folder": return <FolderApp node={node} onOpen={open} />;
      case "image":  return <ImageViewer node={node} />;
      case "text":   return <TextReader node={node} />;
      case "audio":  return <AudioPlayer node={node} />;
      case "game":   return <GameApp node={node} />;
    }
  };

  return (
    <div className={styles.desktop} onPointerDown={() => setStartOpen(false)}>
      <div className={styles.desktopIcons}>
        {root.children?.map((n) => <Icon key={n.path} node={n} onOpen={open} />)}
      </div>

      {wins.map((w) => (
        <Window
          key={w.node.path}
          title={w.node.name}
          status={w.node.credit}
          x={w.x}
          y={w.y}
          width={w.width}
          height={w.height}
          z={w.z}
          minimized={w.minimized}
          active={w.node.path === activePath}
          onFocus={() => focus(w.node.path)}
          onClose={() => close(w.node.path)}
          onMinimize={() => update(w.node.path, { minimized: true })}
          onMove={(x, y) => update(w.node.path, { x, y })}
        >
          {renderApp(w.node)}
        </Window>
      ))}

      <nav className={styles.taskbar} onPointerDown={(e) => e.stopPropagation()}>
        <button className={styles.startBtn} onClick={() => setStartOpen((s) => !s)}>
          ✦ Zine
        </button>

        {startOpen && (
          <ul className={styles.startMenu}>
            {root.children?.map((n) => (
              <li key={n.path}>
                <button onClick={() => open(n)}>
                  <span aria-hidden>{defaultIcons[n.type]}</span> {n.name}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className={styles.tasks}>
          {wins.map((w) => (
            <button
              key={w.node.path}
              className={w.node.path === activePath ? styles.taskActive : ""}
              onClick={() =>
                w.node.path === activePath
                  ? update(w.node.path, { minimized: true })
                  : focus(w.node.path)
              }
            >
              {defaultIcons[w.node.type]} {w.node.name}
            </button>
          ))}
        </div>

        <span className={styles.clock}>{clock}</span>
      </nav>
    </div>
  );
}
