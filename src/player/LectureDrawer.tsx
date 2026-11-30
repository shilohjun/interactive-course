import type { ReactNode } from "react";
import type { DrawerTab } from "../lib/playerLayout";

const RAIL: { id: DrawerTab; label: string }[] = [
  { id: "chapters", label: "Chapters" },
  { id: "transcript", label: "Transcript" },
  { id: "questions", label: "Questions" },
  { id: "tutor", label: "Tutor" },
  { id: "notes", label: "Notes" },
];

type LectureDrawerProps = {
  active: DrawerTab | null;
  onSelect: (tab: DrawerTab) => void;
  children: ReactNode;
};

export function LectureDrawer({ active, onSelect, children }: LectureDrawerProps) {
  const open = active !== null;
  return (
    <aside
      className={`drawer${open ? " drawer--open" : " drawer--collapsed"}`}
      data-state={open ? "open" : "collapsed"}
      aria-label="Lecture drawer"
    >
      <div className="drawer-rail">
        {RAIL.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={active === tab.id ? "is-active" : undefined}
            aria-expanded={active === tab.id}
            onClick={() => onSelect(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {open ? <div className="drawer-body">{children}</div> : null}
    </aside>
  );
}
