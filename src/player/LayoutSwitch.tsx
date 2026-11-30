import type { PlayerLayout } from "../lib/playerLayout";

const OPTIONS: { id: PlayerLayout; label: string }[] = [
  { id: "slides", label: "Slides" },
  { id: "video", label: "Video" },
  { id: "dual", label: "Side by side" },
];

type LayoutSwitchProps = {
  layout: PlayerLayout;
  onChange: (layout: PlayerLayout) => void;
};

export function LayoutSwitch({ layout, onChange }: LayoutSwitchProps) {
  return (
    <div className="layout-switch" role="group" aria-label="Layout">
      {OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={layout === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
