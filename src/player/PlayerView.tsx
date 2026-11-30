import { useCallback, useEffect, useRef, useState } from "react";
import type { ExplorableRef, LectureMeta, Transcript } from "../types";
import type { CaptionLang } from "../lib/captions";
import type { TutorMessage } from "../lib/tutor";
import { announceBoardReady } from "../lib/openTransition";
import { regionForCue } from "../lib/highlight";
import {
  activeCueAt,
  chapterAt,
  firstTimeOfSlide,
  formatTime,
  nextSlide,
  slideAt,
} from "../lib/timeline";
import { formatCaptionForDisplay } from "../lib/captions";
import { BoardFrame } from "./BoardFrame";
import { Chapters } from "./Chapters";
import { Captions } from "./Captions";
import { CheckpointCard } from "./CheckpointCard";
import { MoreMenu, type MoreAction } from "./MoreMenu";
import { NotesPanel } from "./NotesPanel";
import { RecapPanel } from "./RecapPanel";
import { SlideStrip } from "./SlideStrip";
import { Transport } from "./Transport";
import { SlideStage } from "./SlideStage";
import { TutorPanel } from "./TutorPanel";
import { VideoPane } from "./VideoPane";
import { ExplorableOverlay } from "./ExplorableOverlay";
import { InfoPanel } from "./InfoPanel";
import { TourCard } from "./TourCard";

type Panel = "chapters" | "transcript" | "tutor" | "notes" | "info" | "recap" | null;

type ExplorableOrigin = { left: number; top: number; width: number; height: number };

const TOUR_STEPS = [
  {
    title: "One clock.",
    body: "Every panel reads the same second. Nothing here has its own timer.",
  },
  {
    title: "The transcript.",
    body: "Click any line. The board and the clock follow it.",
  },
  {
    title: "Try it.",
    body: "The tangent is the same idea at a small scale. Open the card to feel it.",
  },
  {
    title: "Check yourself.",
    body: "One question lives on this page. Hints, never the answer.",
  },
  {
    title: "Keep a note.",
    body: "Markdown notes; pin this second, then come back to it.",
  },
  {
    title: "One screen.",
    body: "Every real chapter, one jump back. The recap is the shortest way in.",
  },
];

export type PlayerViewProps = {
  meta: LectureMeta;
  transcript: Transcript;
  baseUrl: string;
  time: number;
  duration: number;
  playing: boolean;
  rate: number;
  videoRef: (element: HTMLVideoElement | null) => void;
  onLoadedMetadata: () => void;
  onVideoError?: () => void;
  onToggle: () => void;
  onSeek: (time: number) => void;
  onRate: (rate: number) => void;
  onPause: () => void;
  onPlay: () => void;
  mediaError?: boolean;
  resumedAt?: number | null;
};

export function PlayerView({
  meta,
  transcript,
  baseUrl,
  time,
  duration,
  playing,
  rate,
  videoRef,
  onLoadedMetadata,
  onVideoError,
  onToggle,
  onSeek,
  onRate,
  onPause,
  onPlay,
  mediaError = false,
  resumedAt = null,
}: PlayerViewProps) {
  const cues = transcript.cues;
  const slide = slideAt(cues, time);
  const playingCue = activeCueAt(cues, time);
  const activeCue =
    playingCue ?? (cues.length > 0 && time < cues[0].start ? cues[0] : null);
  const region = regionForCue(playingCue, transcript.highlights, slide);
  const currentChapter = chapterAt(meta.chapters, time);

  const [panel, setPanel] = useState<Panel>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return "transcript";
    }
    return window.matchMedia("(max-width: 900px)").matches ? null : "transcript";
  });
  const [videoOpen, setVideoOpen] = useState(false);
  const [lensOn, setLensOn] = useState(false);
  const [activeExplorable, setActiveExplorable] = useState<ExplorableRef | null>(null);
  const [explorableOrigin, setExplorableOrigin] = useState<ExplorableOrigin | null>(null);
  const [resumePoint, setResumePoint] = useState<{ time: number; playing: boolean } | null>(null);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [captionLang, setCaptionLang] = useState<CaptionLang>(() => {
    const saved = localStorage.getItem("caption-lang");
    return (saved === "en" || saved === "zh" || saved === "both") ? saved : "en";
  });
  const [slideRatio, setSlideRatio] = useState(4 / 3);
  const [dismissedQuestions, setDismissedQuestions] = useState<string[]>([]);
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>([]);
  const [tutorDraft, setTutorDraft] = useState<string | null>(null);
  const playerRef = useRef<HTMLElement>(null);

  const handleIntrinsicSize = useCallback((width: number, height: number) => {
    if (width > 0 && height > 0) setSlideRatio(width / height);
  }, []);

  // Save caption language preference
  useEffect(() => {
    localStorage.setItem("caption-lang", captionLang);
  }, [captionLang]);

  // A different lecture is a different conversation.
  useEffect(() => {
    setTutorMessages([]);
    setDismissedQuestions([]);
  }, [meta.id]);

  // Tell the opening transition where the real board landed. The transition
  // waits for this instead of assuming the player is instantly mounted.
  useEffect(() => {
    let frame = 0;
    let attempts = 0;
    const findBoard = () => {
      const board = playerRef.current?.querySelector<HTMLElement>(".board");
      if (board) {
        const rect = board.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          announceBoardReady({
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          });
          return;
        }
      }
      if (attempts < 60) {
        attempts += 1;
        frame = requestAnimationFrame(findBoard);
      }
    };
    frame = requestAnimationFrame(findBoard);
    return () => cancelAnimationFrame(frame);
  }, [meta.id]);

  const checkpoint = (transcript.checkpoints ?? []).find((item) => item.after_slide === slide) ?? null;
  const checkpointKey = checkpoint ? `${meta.id}:cp:${checkpoint.after_slide}` : null;
  const showCheckpoint = checkpoint !== null && checkpointKey !== null && !dismissedQuestions.includes(checkpointKey);
  const explorable =
    transcript.explorables.find((item) => item.slide === slide && time >= item.at) ?? null;

  const dismiss = (key: string | null) => {
    if (!key) return;
    setDismissedQuestions((current) => (current.includes(key) ? current : [...current, key]));
  };

  const askTutor = (question: string) => {
    setTutorDraft(question);
    setPanel("tutor");
  };

  const togglePanel = (next: Exclude<Panel, null>) => {
    if (panel !== next) setLensOn(false);
    setPanel((current) => (current === next ? null : next));
  };

  const step = (direction: 1 | -1) => {
    const target = nextSlide(cues, slide, direction, meta.slides.count);
    const at = firstTimeOfSlide(cues, target);
    if (at !== null) onSeek(at);
  };

  const goToChapter = (chapter: { slide: number; start: number }) => {
    const at = firstTimeOfSlide(cues, chapter.slide);
    onSeek(at ?? chapter.start);
  };

  const openExplorable = (item: ExplorableRef, origin: ExplorableOrigin | null = null) => {
    setResumePoint({ time, playing });
    onPause();
    setExplorableOrigin(origin);
    setActiveExplorable(item);
  };

  const closeExplorable = () => {
    const saved = resumePoint;
    setResumePoint(null);
    setExplorableOrigin(null);
    setActiveExplorable(null);
    if (saved) {
      onSeek(saved.time);
      if (saved.playing) onPlay();
    }
  };

  const applyTourStep = (index: number) => {
    const atSlide = (number: number) => firstTimeOfSlide(cues, number) ?? 0;
    setVideoOpen(false);
    setLensOn(false);
    setTourStep(index);

    if (index === 0) {
      setPanel(null);
      onSeek(0);
      return;
    }
    if (index === 1) {
      setPanel("transcript");
      onSeek(atSlide(6));
      return;
    }
    if (index === 2) {
      setPanel(null);
      onSeek(atSlide(6));
      return;
    }
    if (index === 3) {
      setPanel(null);
      const practiceSlide = transcript.checkpoints?.[0]?.after_slide ?? 3;
      onSeek(atSlide(practiceSlide));
      return;
    }
    if (index === 4) {
      setPanel("notes");
      return;
    }
    setPanel("recap");
  };

  const startTour = () => {
    onPause();
    applyTourStep(0);
  };

  const nextTour = () => {
    if (tourStep === null) return;
    if (tourStep >= TOUR_STEPS.length - 1) {
      setTourStep(null);
      return;
    }
    applyTourStep(tourStep + 1);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (activeExplorable) return;
      if (event.key === "Escape") {
        if (tourStep !== null) {
          setTourStep(null);
          return;
        }
        if (lensOn) {
          setLensOn(false);
          return;
        }
        setPanel(null);
        setVideoOpen(false);
        return;
      }
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag && ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(tag)) return;

      if (event.key === " ") {
        event.preventDefault();
        onToggle();
        return;
      }
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        // Modified arrows belong to the board's move/resize bindings.
        if (event.altKey || event.shiftKey) return;
        event.preventDefault();
        const direction = event.key === "ArrowRight" ? 1 : -1;
        const target = nextSlide(cues, slide, direction, meta.slides.count);
        const at = firstTimeOfSlide(cues, target);
        if (at !== null) onSeek(at);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    activeExplorable,
    cues,
    lensOn,
    meta.slides.count,
    onSeek,
    onToggle,
    slide,
    tourStep,
  ]);

  const pdfHref = `${baseUrl}course/lectures/${meta.id}/${meta.slides.pdf}`;

  const moreActions: MoreAction[] = [
    {
      id: "video",
      label: "Lecture video",
      checked: videoOpen,
      onSelect: () => setVideoOpen((open) => !open),
    },
    {
      id: "info",
      label: "Info",
      onSelect: () => {
        setLensOn(false);
        setPanel("info");
      },
    },
    {
      id: "lens",
      label: "Lens",
      checked: lensOn,
      onSelect: () => {
        if (lensOn) {
          setLensOn(false);
          return;
        }
        setPanel(null);
        setVideoOpen(false);
        setLensOn(true);
      },
    },
    {
      id: "tour",
      label: "Guided tour",
      onSelect: startTour,
    },
    {
      id: "recap",
      label: "Recap",
      onSelect: () => {
        setLensOn(false);
        setPanel("recap");
      },
    },
  ];
  const moreActive =
    videoOpen || lensOn || tourStep !== null || panel === "info" || panel === "recap";

  return (
    <main className={`player${panel ? " player--panel" : ""}`} ref={playerRef}>
      <h1 className="sr-only">{meta.title}</h1>

      <header className="bar player-bar">
        <a className="brand" href="#/">
          ← Courses
        </a>
        <p className="player-crumb">
          {meta.source.course} <span>/</span> {meta.title}
        </p>
        <div className="bar-actions">
          <button
            type="button"
            className={panel === "chapters" ? "is-active" : undefined}
            onClick={() => togglePanel("chapters")}
            aria-expanded={panel === "chapters"}
          >
            Chapters
          </button>
          <button
            type="button"
            className={panel === "transcript" ? "is-active" : undefined}
            onClick={() => togglePanel("transcript")}
            aria-expanded={panel === "transcript"}
          >
            Transcript
          </button>
          <button
            type="button"
            className={panel === "tutor" ? "is-active" : undefined}
            onClick={() => togglePanel("tutor")}
            aria-expanded={panel === "tutor"}
          >
            Tutor
          </button>
          <button
            type="button"
            className={panel === "notes" ? "is-active" : undefined}
            onClick={() => togglePanel("notes")}
            aria-expanded={panel === "notes"}
          >
            Notes
          </button>
          <MoreMenu actions={moreActions} active={moreActive} />
        </div>
      </header>

      <div className="player-body">
        <div className="board-area">
          <BoardFrame
            storageKey={`board-box:${meta.id}`}
            ratio={slideRatio}
            label={`Slide ${slide} / ${meta.slides.count}`}
          >
            <SlideStage
              meta={meta}
              baseUrl={baseUrl}
              slide={slide}
              onIntrinsicSize={handleIntrinsicSize}
              lens={lensOn}
              region={region}
            />

            {showCheckpoint && checkpoint ? (
              <CheckpointCard
                checkpoint={checkpoint}
                onAsk={askTutor}
                onDismiss={() => dismiss(checkpointKey)}
              />
            ) : null}

            {explorable ? (
              <button
                type="button"
                className="try"
                onClick={(event) =>
                  openExplorable(explorable, event.currentTarget.getBoundingClientRect())
                }
              >
                {explorable.label}
              </button>
            ) : null}
          </BoardFrame>

          {lensOn ? (
            <div className="lens-hud" role="status">
              <span className="lens-hud__title">Lens · 2×</span>
              <span className="lens-hud__hint">Move over the slide · Esc to close</span>
              <button type="button" onClick={() => setLensOn(false)}>
                Close lens
              </button>
            </div>
          ) : null}

          <VideoPane
            meta={meta}
            baseUrl={baseUrl}
            videoRef={videoRef}
            onLoadedMetadata={onLoadedMetadata}
            onVideoError={onVideoError ?? (() => {})}
            visible={videoOpen}
            onToggle={() => setVideoOpen(false)}
          />

          {mediaError ? (
            <p className="player-notice" role="status">
              Video unavailable. The slides and transcript still work.
            </p>
          ) : null}
        </div>

        {panel ? (
          <aside className={`side-panel side-panel--${panel}`}>
            {panel === "chapters" ? (
              <Chapters
                chapters={meta.chapters}
                current={currentChapter}
                onSelect={goToChapter}
                onClose={() => setPanel(null)}
              />
            ) : null}
            {panel === "transcript" ? (
              <Captions
                cues={cues}
                active={activeCue}
                lang={captionLang}
                onSeek={onSeek}
                onLangChange={setCaptionLang}
                onClose={() => setPanel(null)}
              />
            ) : null}
            {panel === "tutor" ? (
              <TutorPanel
                meta={meta}
                transcript={transcript}
                time={time}
                slide={slide}
                chapter={currentChapter}
                messages={tutorMessages}
                onMessagesChange={setTutorMessages}
                onClose={() => setPanel(null)}
                draft={tutorDraft}
                onDraftConsumed={() => setTutorDraft(null)}
              />
            ) : null}
            {panel === "notes" ? (
              <NotesPanel
                lectureId={meta.id}
                time={time}
                onSeek={onSeek}
                onClose={() => setPanel(null)}
              />
            ) : null}
            {panel === "info" ? (
              <InfoPanel meta={meta} pdfHref={pdfHref} onClose={() => setPanel(null)} />
            ) : null}
            {panel === "recap" ? (
              <RecapPanel
                chapters={meta.chapters}
                current={currentChapter}
                onSeek={(at) => {
                  onSeek(at);
                  setPanel(null);
                }}
                onClose={() => setPanel(null)}
              />
            ) : null}
          </aside>
        ) : null}
      </div>

      <div className="player-bottom">
        <div className="caption">
          <span className="caption__time">
            {activeCue ? formatTime(activeCue.start) : formatTime(time)}
          </span>
          <div className="caption__content">
            {activeCue ? (
              (() => {
                const display = formatCaptionForDisplay(activeCue, captionLang);
                return (
                  <>
                    <p className="caption__text">{display.primary}</p>
                    {display.secondary && (
                      <p className="caption__text caption__text--secondary">{display.secondary}</p>
                    )}
                  </>
                );
              })()
            ) : (
              <p className="caption__text">No transcript line at this point.</p>
            )}
          </div>
          <div className="caption__controls">
            <div className="caption__lang-switch">
              <button
                type="button"
                className={captionLang === "en" ? "is-active" : undefined}
                onClick={() => setCaptionLang("en")}
                aria-label="English captions"
                title="English"
              >
                EN
              </button>
              {cues.some((c) => c.text_zh) && (
                <>
                  <button
                    type="button"
                    className={captionLang === "zh" ? "is-active" : undefined}
                    onClick={() => setCaptionLang("zh")}
                    aria-label="Chinese captions"
                    title="中文"
                  >
                    中
                  </button>
                  <button
                    type="button"
                    className={captionLang === "both" ? "is-active" : undefined}
                    onClick={() => setCaptionLang("both")}
                    aria-label="Bilingual captions"
                    title="双语"
                  >
                    双语
                  </button>
                </>
              )}
            </div>
            <button
              type="button"
              className="caption__open"
              onClick={() => togglePanel("transcript")}
            >
              Transcript
            </button>
          </div>
        </div>

        <SlideStrip
          meta={meta}
          baseUrl={baseUrl}
          slide={slide}
          cues={cues}
          chapters={meta.chapters}
          onSeek={onSeek}
        />

        <Transport
          time={time}
          duration={duration}
          playing={playing}
          rate={rate}
          chapters={meta.chapters}
          currentChapter={currentChapter}
          onToggle={onToggle}
          onSeek={onSeek}
          onRate={onRate}
          onStep={step}
        />
      </div>

      {tourStep !== null ? (
        <TourCard
          step={tourStep}
          total={TOUR_STEPS.length}
          title={TOUR_STEPS[tourStep].title}
          body={TOUR_STEPS[tourStep].body}
          onNext={nextTour}
          onExit={() => setTourStep(null)}
        />
      ) : null}

      {activeExplorable ? (
        <ExplorableOverlay
          explorable={activeExplorable}
          origin={explorableOrigin}
          onClose={closeExplorable}
        />
      ) : null}

      {resumedAt !== null ? (
        <div className="toast" role="status">
          Resumed at {formatTime(resumedAt)}
        </div>
      ) : null}
    </main>
  );
}
