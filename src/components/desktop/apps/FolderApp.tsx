"use client";

import Icon from "../Icon";
import type { FSNode } from "../fs";
import styles from "../desktop.module.css";

export default function FolderApp({ node, onOpen }: { node: FSNode; onOpen: (n: FSNode) => void }) {
  if (!node.children?.length) return <p className={styles.empty}>This folder is empty.</p>;
  return (
    <div className={styles.folderGrid}>
      {node.children.map((child) => (
        <Icon key={child.path} node={child} onOpen={onOpen} />
      ))}
    </div>
  );
}
