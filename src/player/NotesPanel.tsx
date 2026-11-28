import { useEffect, useRef, useState, type MouseEvent } from "react";
import { formatTime } from "../lib/timeline";
import { loadNotes, renderMarkdown, saveNotes, timeToken } from "../lib/markdown";

type NotesPanelProps = {
  lectureId: string;
  time: number;
  onSeek: (time: number) => void;
  onClose: () => void;
};

type Mode = "edit" | "preview";

export function NotesPanel({ lectureId, time, onSeek, onClose }: NotesPanelProps) {
  const [text, setText] = useState(() => loadNotes(lectureId));
  const [mode, setMode] = useState<Mode>("edit");
  const [saved, setSaved] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const textRef = useRef(text);
  textRef.current = text;

  useEffect(() => {
    setText(loadNotes(lectureId));
    setMode("edit");
    setSaved(true);
  }, [lectureId]);

  useEffect(() => {
    setSaved(false);
    const timer = window.setTimeout(() => {
      saveNotes(lectureId, text);
      setSaved(true);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [lectureId, text]);

  useEffect(
    () => () => {
      saveNotes(lectureId, textRef.current);
    },
    [lectureId],
  );

  const insertTime = () => {
    const token = timeToken(time);
    const input = textareaRef.current;
    if (!input) {
      setText((current) => `${current}${current ? "\n" : ""}${token}`);
      return;
    }
    // Pin appends: clicking the button has already moved focus away from the
    // textarea, so its old caret is not a reliable insertion point.
    const next = `${text}${text && !text.endsWith("\n") ? "\n" : ""}${token}`;
    setText(next);
    setMode("edit");
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(next.length, next.length);
    });
  };

  const onPreviewClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    const link = target?.closest("a[data-seek]");
    if (!(link instanceof HTMLAnchorElement)) return;
    event.preventDefault();
    const seconds = Number(link.dataset.seek);
    if (Number.isFinite(seconds)) onSeek(seconds);
  };

  const exportMarkdown = () => {
    if (typeof URL.createObjectURL !== "function") return;
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${lectureId}-notes.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="notes" aria-label="Lecture notes">
      <header className="panel-head notes-head">
        <p>Notes</p>
        <span className="notes-head__meta">Markdown</span>
        <button type="button" className="panel-close" onClick={onClose} aria-label="Close notes">
          Close
        </button>
      </header>

      <div className="notes-tabs" role="tablist" aria-label="Notes view">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "edit"}
          className={mode === "edit" ? "is-active" : undefined}
          onClick={() => setMode("edit")}
        >
          Edit
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "preview"}
          className={mode === "preview" ? "is-active" : undefined}
          onClick={() => setMode("preview")}
        >
          Preview
        </button>
      </div>

      {mode === "edit" ? (
        <textarea
          ref={textareaRef}
          className="notes-editor"
          aria-label="Lecture notes, Markdown"
          placeholder={"# My notes\n\nWrite what you want to remember.\n\n[2:58](#t=178) jumps back to that second."}
          value={text}
          onChange={(event) => setText(event.target.value)}
          spellCheck={false}
        />
      ) : text.trim() ? (
        <div
          className="notes-preview markdown"
          role="tabpanel"
          aria-label="Rendered notes"
          onClick={onPreviewClick}
          dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }}
        />
      ) : (
        <div className="notes-empty" role="tabpanel" aria-label="Rendered notes">
          <p>No notes yet.</p>
          <p>Pin the moment you are watching, then write what matters.</p>
        </div>
      )}

      <footer className="notes-foot">
        <button type="button" className="notes-pin" onClick={insertTime}>
          Pin {formatTime(time)}
        </button>
        <button type="button" className="notes-export" onClick={exportMarkdown}>
          Export .md
        </button>
        <span className="notes-saved" role="status">
          {saved ? "Saved" : "Saving…"}
        </span>
      </footer>
    </section>
  );
}
