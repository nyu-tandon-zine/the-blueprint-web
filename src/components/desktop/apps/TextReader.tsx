"use client";

import { useEffect, useState } from "react";
import type { FSNode } from "../fs";
import styles from "../desktop.module.css";

// Fetches the text only when the window opens, so the desktop loads fast.
// For Markdown formatting: `npm i react-markdown` and render <ReactMarkdown>{text}</ReactMarkdown>.
export default function TextReader({ node }: { node: FSNode }) {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!node.src) return;
    let cancelled = false;
    fetch(node.src)
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((t) => !cancelled && setText(t))
      .catch(() => !cancelled && setError(true));
    return () => { cancelled = true; };
  }, [node.src]);

  if (error) return <p className={styles.empty}>Couldn’t open this file.</p>;
  if (text === null) return <p className={styles.empty}>Loading…</p>;
  return <article className={styles.textReader}>{text}</article>;
}
