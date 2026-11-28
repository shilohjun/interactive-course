type TourCardProps = {
  step: number;
  total: number;
  title: string;
  body: string;
  onNext: () => void;
  onExit: () => void;
};

export function TourCard({ step, total, title, body, onNext, onExit }: TourCardProps) {
  const last = step >= total - 1;

  return (
    <aside className="tour-card" role="dialog" aria-label="Guided tour">
      <div className="tour-card__top">
        <span>Guided tour</span>
        <span>
          {step + 1} / {total}
        </span>
      </div>
      <h2>{title}</h2>
      <p>{body}</p>
      <div className="tour-card__dots" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <span key={index} className={index === step ? "is-active" : undefined} />
        ))}
      </div>
      <div className="tour-card__actions">
        <button type="button" className="tour-card__next" onClick={onNext}>
          {last ? "Finish" : "Next →"}
        </button>
        <button type="button" className="tour-card__exit" onClick={onExit}>
          Exit tour
        </button>
      </div>
    </aside>
  );
}
