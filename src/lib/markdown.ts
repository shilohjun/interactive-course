import { formatTime } from "./timeline";

const NOTES_PREFIX = "ic:v1:notes:";

/** Storage key for one lecture's Markdown notebook. */
export function notesKey(lectureId: string): string {
  return `${NOTES_PREFIX}${lectureId}`;
}

/** Read a lecture's notebook. Missing or blocked storage reads as an empty note. */
export function loadNotes(lectureId: string): string {
  try {
    return window.localStorage.getItem(notesKey(lectureId)) ?? "";
  } catch {
    return "";
  }
}

/** Persist a lecture's notebook. Losing a save is better than blocking the editor. */
export function saveNotes(lectureId: string, markdown: string): void {
  try {
    window.localStorage.setItem(notesKey(lectureId), markdown);
  } catch {
    // Storage can be full or disabled; the editor keeps working in memory.
  }
}

/** A portable Markdown link that the preview turns into a seek chip. */
export function timeToken(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  return `[${formatTime(safe)}](#t=${safe})`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHref(raw: string): string | null {
  const href = raw.trim();
  if (/^#t=\d+$/.test(href)) return href;
  if (/^https?:\/\//i.test(href)) return href;
  if (/^mailto:[^\s]+$/i.test(href)) return href;
  return null;
}

/**
 * Render the small Markdown subset the notebook promises. Everything is
 * escaped before formatting, and links are restricted to http(s), mailto and
 * local time anchors — user notes cannot inject markup or javascript: URLs.
 */
export function renderMarkdown(source: string): string {
  const codeSpans: string[] = [];
  const protectCode = (value: string): string => {
    let text = escapeHtml(value);
    text = text.replace(/`([^`\n]+)`/g, (_match, code: string) => {
      const index = codeSpans.push(`<code>${code}</code>`) - 1;
      return `\u0000CODE${index}\u0000`;
    });
    return text;
  };

  const inline = (value: string): string => {
    let text = protectCode(value);

    text = text.replace(
      /\[([^\]]+)\]\(([^)\s]+)\)/g,
      (_match, label: string, href: string) => {
        const safe = safeHref(href);
        if (!safe) return label;
        if (safe.startsWith("#t=")) {
          const seconds = safe.slice(3);
          return `<a href="${safe}" data-seek="${seconds}" class="note-time">${label}</a>`;
        }
        const external = /^https?:\/\//i.test(safe);
        const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : "";
        return `<a href="${safe}"${attrs}>${label}</a>`;
      },
    );

    text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/(^|[^\*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    text = text.replace(/(^|[^_])_([^_\n]+)_(?!_)/g, "$1<em>$2</em>");

    return text.replace(/\u0000CODE(\d+)\u0000/g, (_match, index: string) => codeSpans[Number(index)] ?? "");
  };

  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (/^\s*$/.test(line)) {
      index += 1;
      continue;
    }

    const fence = line.match(/^```([\w-]*)\s*$/);
    if (fence) {
      const language = fence[1];
      const body: string[] = [];
      index += 1;
      while (index < lines.length && !/^```\s*$/.test(lines[index])) {
        body.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      const className = language ? ` class="language-${escapeHtml(language)}"` : "";
      out.push(`<pre><code${className}>${escapeHtml(body.join("\n"))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^\s*(---|\*\*\*)\s*$/.test(line)) {
      out.push("<hr />");
      index += 1;
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
        quote.push(lines[index].replace(/^\s*>\s?/, ""));
        index += 1;
      }
      out.push(`<blockquote><p>${inline(quote.join(" "))}</p></blockquote>`);
      continue;
    }

    const unordered = /^\s*[-*]\s+/.test(line);
    const ordered = /^\s*\d+\.\s+/.test(line);
    if (unordered || ordered) {
      const pattern = unordered ? /^\s*[-*]\s+/ : /^\s*\d+\.\s+/;
      const items: string[] = [];
      while (index < lines.length && pattern.test(lines[index])) {
        items.push(`<li>${inline(lines[index].replace(pattern, ""))}</li>`);
        index += 1;
      }
      out.push(`<${unordered ? "ul" : "ol"}>${items.join("")}</${unordered ? "ul" : "ol"}>`);
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length) {
      const current = lines[index];
      if (
        /^\s*$/.test(current) ||
        /^```/.test(current) ||
        /^#{1,3}\s+/.test(current) ||
        /^\s*>\s?/.test(current) ||
        /^\s*[-*]\s+/.test(current) ||
        /^\s*\d+\.\s+/.test(current) ||
        /^\s*(---|\*\*\*)\s*$/.test(current)
      ) {
        break;
      }
      paragraph.push(current);
      index += 1;
    }
    out.push(`<p>${inline(paragraph.join(" "))}</p>`);
  }

  return out.join("\n");
}
