"use client";

import { useRef } from "react";
import { defaultIcons, type FSNode } from "./fs";
import styles from "./desktop.module.css";

interface Props {
  node: FSNode;
  onOpen: (node: FSNode) => void;
}

// Double-click to open with a mouse; single tap opens on touch screens.
export default function Icon({ node, onOpen }: Props) {
  const pointerType = useRef<string>("mouse");

  return (
    <button
      className={styles.icon}
      onPointerDown={(e) => (pointerType.current = e.pointerType)}
      onClick={() => pointerType.current !== "mouse" && onOpen(node)}
      onDoubleClick={() => onOpen(node)}
      onKeyDown={(e) => e.key === "Enter" && onOpen(node)}
      title={node.name}
    >
      {node.icon ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={node.icon} alt="" className={styles.iconImg} />
      ) : (
        <span className={styles.iconEmoji} aria-hidden>{defaultIcons[node.type]}</span>
      )}
      <span className={styles.iconLabel}>{node.name}</span>
    </button>
  );
}
