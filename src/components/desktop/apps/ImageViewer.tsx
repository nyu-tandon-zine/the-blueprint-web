"use client";

import { useState } from "react";
import type { FSNode } from "../fs";
import styles from "../desktop.module.css";

// Click the image to toggle between "fit to window" and actual size (scroll to pan).
export default function ImageViewer({ node }: { node: FSNode }) {
  const [zoomed, setZoomed] = useState(false);
  return (
    <div className={`${styles.imageViewer} ${zoomed ? styles.zoomed : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={node.src}
        alt={node.name}
        onClick={() => setZoomed((z) => !z)}
        draggable={false}
      />
    </div>
  );
}
