"use client";

import { useRef } from "react";
import type { FSNode } from "../fs";
import styles from "../desktop.module.css";

// Runs any HTML5 game export (Godot, Unity WebGL, PICO-8, Bitsy, Twine...) in an iframe.
export default function GameApp({ node }: { node: FSNode }) {
  const frame = useRef<HTMLIFrameElement>(null);
  return (
    <div className={styles.gameApp}>
      <iframe
        ref={frame}
        src={node.src}
        title={node.name}
        allow="autoplay; fullscreen; gamepad"
      />
      <button className={styles.fullscreenBtn} onClick={() => frame.current?.requestFullscreen()}>
        ⛶ Fullscreen
      </button>
    </div>
  );
}
