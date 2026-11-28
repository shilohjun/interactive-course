import { describe, expect, it, beforeEach } from "vitest";
import {
  loadNotes,
  notesKey,
  renderMarkdown,
  saveNotes,
  timeToken,
} from "./markdown";

beforeEach(() => {
  localStorage.clear();
});

describe("renderMarkdown", () => {
  it("renders headings, emphasis, lists and quotes", () => {
    const html = renderMarkdown(
      "# Notes\n\n**Bold** and *italic*.\n\n- first\n- second\n\n> a quote",
    );
    expect(html).toContain("<h1>Notes</h1>");
    expect(html).toContain("<strong>Bold</strong>");
    expect(html).toContain("<em>italic</em>");
    expect(html).toContain("<ul><li>first</li><li>second</li></ul>");
    expect(html).toContain("<blockquote><p>a quote</p></blockquote>");
  });

  it("escapes raw HTML and code fences", () => {
    const html = renderMarkdown("<script>alert(1)</script>\n\n```js\n<b>x</b>\n```");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("<pre><code class=\"language-js\">&lt;b&gt;x&lt;/b&gt;</code></pre>");
  });

  it("marks time links as seekable chips and rejects javascript URLs", () => {
    const html = renderMarkdown("[2:58](#t=178) and [bad](javascript:alert(1))");
    expect(html).toContain('data-seek="178"');
    expect(html).toContain('class="note-time"');
    expect(html).not.toContain("javascript:");
    expect(html).toContain("bad");
  });

  it("keeps inline code literal", () => {
    const html = renderMarkdown("Use `**not bold**` here.");
    expect(html).toContain("<code>**not bold**</code>");
    expect(html).not.toContain("<strong>");
  });
});

describe("timeToken", () => {
  it("emits a standard Markdown link with the time anchor", () => {
    expect(timeToken(178.9)).toBe("[2:58](#t=178)");
    expect(timeToken(-1)).toBe("[0:00](#t=0)");
  });
});

describe("notes storage", () => {
  it("round-trips one document per lecture", () => {
    saveNotes("speyer-1a", "# My notes");
    saveNotes("another-lecture", "other");
    expect(loadNotes("speyer-1a")).toBe("# My notes");
    expect(loadNotes("another-lecture")).toBe("other");
    expect(localStorage.getItem(notesKey("speyer-1a"))).toBe("# My notes");
  });

  it("returns an empty note when nothing is saved", () => {
    expect(loadNotes("missing")).toBe("");
  });
});
