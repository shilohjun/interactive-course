import { useEffect, useRef, useState } from "react";
import type { Chapter, LectureMeta, Transcript } from "../types";
import {
  TUTOR_ENDPOINT,
  TUTOR_MODEL,
  buildTutorMessages,
  describeFailure,
  looksLikeApiKey,
  readApiKey,
  readSseDelta,
  saveApiKey,
  type TutorError,
  type TutorMessage,
} from "../lib/tutor";

type TutorPanelProps = {
  meta: LectureMeta;
  transcript: Transcript;
  time: number;
  slide: number;
  chapter: Chapter | null;
  messages: TutorMessage[];
  onMessagesChange: (messages: TutorMessage[]) => void;
  onClose: () => void;
  /** A question handed over from a checkpoint card. */
  draft: string | null;
  onDraftConsumed: () => void;
};

const SUGGESTIONS = [
  "Explain this slide with a concrete example.",
  "Why does this matter for the rest of the lecture?",
  "What is the most common mistake here?",
];

export function TutorPanel({
  meta,
  transcript,
  time,
  slide,
  chapter,
  messages,
  onMessagesChange,
  onClose,
  draft,
  onDraftConsumed,
}: TutorPanelProps) {
  const [apiKey, setApiKey] = useState(() => readApiKey());
  const [keyDraft, setKeyDraft] = useState("");
  const [editingKey, setEditingKey] = useState(() => readApiKey() === "");
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<TutorError | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const hasKey = apiKey !== "";

  // A checkpoint can hand a question straight to the panel.
  useEffect(() => {
    if (draft === null) return;
    setInput(draft);
    onDraftConsumed();
  }, [draft, onDraftConsumed]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, streaming]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const saveKey = () => {
    const next = keyDraft.trim();
    if (!looksLikeApiKey(next)) {
      setError({ kind: "auth", detail: "That does not look like a DeepSeek key (sk-…)." });
      return;
    }
    saveApiKey(next);
    setApiKey(next);
    setKeyDraft("");
    setEditingKey(false);
    setError(null);
  };

  const forgetKey = () => {
    saveApiKey("");
    setApiKey("");
    setEditingKey(true);
    setError(null);
  };

  const stop = () => abortRef.current?.abort();

  const send = async (question: string) => {
    const text = question.trim();
    if (!text || streaming || !hasKey) return;

    setError(null);
    setInput("");
    const next: TutorMessage[] = [...messages, { role: "user", content: text }];
    onMessagesChange([...next, { role: "assistant", content: "" }]);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let answer = "";

    try {
      const response = await fetch(TUTOR_ENDPOINT, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: TUTOR_MODEL,
          stream: true,
          temperature: 0.4,
          max_tokens: 400,
          messages: buildTutorMessages(
            { meta, transcript, time, slide, chapter },
            next,
          ),
        }),
      });

      if (!response.ok || !response.body) {
        const body = await response.text().catch(() => "");
        setError(describeFailure(response.status, body));
        onMessagesChange(next);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const delta = readSseDelta(line);
          if (!delta) continue;
          answer += delta;
          onMessagesChange([...next, { role: "assistant", content: answer }]);
        }
      }
      if (answer.trim() === "") {
        setError({
          kind: "server",
          detail: "The model returned nothing. Try asking again.",
        });
        onMessagesChange(next);
      }
    } catch (reason) {
      if ((reason as Error)?.name === "AbortError") {
        onMessagesChange([...next, { role: "assistant", content: answer }]);
      } else {
        setError({
          kind: "network",
          detail:
            "Could not reach api.deepseek.com. Check the connection (a local proxy can block it) and try again.",
        });
        onMessagesChange(next);
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    void send(input);
  };

  return (
    <section className="tutor" role="region" aria-label="Tutor">
      <header className="transcript__head">
        <span>Tutor</span>
        <span className="tutor__where">
          slide {slide} / {meta.slides.count}
        </span>
        <button type="button" className="panel-close" onClick={onClose} aria-label="Close tutor">
          Close
        </button>
      </header>

      {editingKey || !hasKey ? (
        <div className="tutor__setup">
          <p className="tutor__setup-title">Connect your DeepSeek key</p>
          <p className="tutor__setup-body">
            The tutor runs in your browser and calls <code>api.deepseek.com</code> directly
            with your own key. The key is kept in this browser&apos;s localStorage — it is not
            in the repository, not in the build, and never sent anywhere else.
          </p>
          <label className="tutor__setup-field">
            <span>API key</span>
            <input
              type="password"
              value={keyDraft}
              placeholder="sk-…"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setKeyDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  saveKey();
                }
              }}
            />
          </label>
          <div className="tutor__setup-actions">
            <button type="button" onClick={saveKey}>
              Save on this device
            </button>
            {hasKey ? (
              <button type="button" className="tutor__ghost" onClick={() => setEditingKey(false)}>
                Cancel
              </button>
            ) : null}
            <a
              className="tutor__setup-link"
              href="https://platform.deepseek.com/api_keys"
              target="_blank"
              rel="noopener noreferrer"
            >
              Get a key
            </a>
          </div>
        </div>
      ) : null}

      {hasKey ? (
        <>
          <div className="tutor__log" ref={listRef}>
            {messages.length === 0 ? (
              <div className="tutor__empty">
                <p>
                  Ask about what is on screen. The tutor gives hints and questions, not
                  final answers.
                </p>
                <ul className="tutor__chips">
                  {SUGGESTIONS.map((suggestion) => (
                    <li key={suggestion}>
                      <button type="button" onClick={() => void send(suggestion)}>
                        {suggestion}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`tutor__msg tutor__msg--${message.role}`}
                >
                  <span className="tutor__role">
                    {message.role === "user" ? "You" : "Tutor"}
                  </span>
                  <p>
                    {message.content ||
                      (streaming && index === messages.length - 1 ? "…" : "")}
                  </p>
                </div>
              ))
            )}
          </div>

          {error ? (
            <p className="tutor__error" role="alert">
              {error.detail}
              {error.kind === "auth" ? (
                <button type="button" className="tutor__ghost" onClick={() => setEditingKey(true)}>
                  Change key
                </button>
              ) : null}
            </p>
          ) : null}

          <div className="tutor__compose">
            <textarea
              value={input}
              rows={2}
              placeholder="Ask a question about this slide…"
              aria-label="Your question"
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={onKeyDown}
            />
            <div className="tutor__compose-actions">
              <button
                type="button"
                className="tutor__key-link"
                onClick={() => setEditingKey(true)}
                title="Uses your own DeepSeek key, stored in this browser"
              >
                key
              </button>
              {streaming ? (
                <button type="button" className="tutor__stop" onClick={stop}>
                  Stop
                </button>
              ) : (
                <button type="button" onClick={() => void send(input)} disabled={!input.trim()}>
                  Ask
                </button>
              )}
            </div>
          </div>
          <p className="tutor__foot">
            <button type="button" className="tutor__ghost" onClick={forgetKey}>
              Forget key on this device
            </button>
          </p>
        </>
      ) : null}
    </section>
  );
}
