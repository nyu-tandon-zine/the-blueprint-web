// ─────────────────────────────────────────────────────────────
// The zine's virtual file system.
// To add a piece: drop the file in /public/zine/... and add an
// entry here. Folders can nest as deep as you like.
// ─────────────────────────────────────────────────────────────

export type FileType = "folder" | "image" | "text" | "audio" | "game";

export interface FSEntry {
  name: string;
  type: FileType;
  src?: string;        // path under /public (e.g. "/zine/art/moth.png")
  credit?: string;     // shown in the window's status bar
  icon?: string;       // optional custom icon image; falls back to emoji
  cover?: string;      // optional cover art for audio
  children?: FSEntry[];
}

export interface FSNode extends FSEntry {
  path: string;        // unique id, generated automatically
  children?: FSNode[];
}

const tree: FSEntry = {
  name: "Desktop",
  type: "folder",
  children: [
    { name: "README.txt", type: "text", src: "/zine/lit/readme.txt" },
    {
      name: "Art",
      type: "folder",
      children: [
        { name: "placeholder.svg", type: "image", src: "/zine/art/placeholder.svg", credit: "by Your Illustrator" },
      ],
    },
    {
      name: "Stories",
      type: "folder",
      children: [
        { name: "the_lighthouse.txt", type: "text", src: "/zine/lit/lighthouse.txt", credit: "by Your Writer" },
      ],
    },
    {
      name: "Music",
      type: "folder",
      children: [
        { name: "tone.wav", type: "audio", src: "/zine/music/tone.wav", credit: "by Your Musician" },
      ],
    },
    { name: "clicker.exe", type: "game", src: "/zine/games/sample-game/index.html", credit: "by Your Dev" },
  ],
};

function build(entry: FSEntry, parent = ""): FSNode {
  const path = parent ? `${parent}/${entry.name}` : entry.name;
  return { ...entry, path, children: entry.children?.map((c) => build(c, path)) };
}

export const root: FSNode = build(tree);

export const defaultIcons: Record<FileType, string> = {
  folder: "📁",
  image: "🖼️",
  text: "📄",
  audio: "🎵",
  game: "🕹️",
};

export function defaultSize(type: FileType): { width: number; height: number } {
  switch (type) {
    case "folder": return { width: 460, height: 320 };
    case "image":  return { width: 560, height: 480 };
    case "text":   return { width: 520, height: 560 };
    case "audio":  return { width: 360, height: 240 };
    case "game":   return { width: 680, height: 540 };
  }
}
