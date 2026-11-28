import { useEffect, useRef, useState } from "react";

export type MoreAction = {
  id: string;
  label: string;
  /** Present for toggles such as video or lens. */
  checked?: boolean;
  onSelect: () => void;
};

type MoreMenuProps = {
  actions: MoreAction[];
  active?: boolean;
};

export function MoreMenu({ actions, active = false }: MoreMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="more" ref={rootRef}>
      <button
        type="button"
        className={`more-button${active || open ? " is-active" : ""}`}
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        More
      </button>
      {open ? (
        <div className="more-menu" role="menu" aria-label="More lecture tools">
          {actions.map((action) => (
            <button
              key={action.id}
              type="button"
              role={action.checked === undefined ? "menuitem" : "menuitemcheckbox"}
              aria-checked={action.checked === undefined ? undefined : action.checked}
              className={action.checked ? "is-checked" : undefined}
              onClick={() => {
                action.onSelect();
                setOpen(false);
              }}
            >
              <span>{action.label}</span>
              {action.checked !== undefined ? (
                <span className="more-check" aria-hidden="true">
                  {action.checked ? "On" : "Off"}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
