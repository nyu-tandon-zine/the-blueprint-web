"use client";

import { useRef, useState } from "react";
import type { FSNode } from "../fs";
import styles from "../desktop.module.css";

const fmt = (s: number) =>
  Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00";

export default function AudioPlayer({ node }: { node: FSNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play();
    else a.pause();
  };

  return (
    <div className={styles.audioPlayer}>
      <audio
        ref={audio}
        src={node.src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
      />
      {node.cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={node.cover} alt="" className={styles.cover} />
      ) : (
        <div className={`${styles.cover} ${playing ? styles.spinning : ""}`} aria-hidden>💿</div>
      )}
      <div className={styles.trackName}>{node.name}</div>
      <input
        type="range"
        min={0}
        max={duration || 0}
        step={0.1}
        value={time}
        onChange={(e) => audio.current && (audio.current.currentTime = Number(e.target.value))}
        aria-label="Seek"
      />
      <div className={styles.transport}>
        <span>{fmt(time)}</span>
        <button onClick={toggle}>{playing ? "❚❚ Pause" : "▶ Play"}</button>
        <span>{fmt(duration)}</span>
      </div>
    </div>
  );
}
