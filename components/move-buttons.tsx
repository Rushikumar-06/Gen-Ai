export function MoveButtons({
  label,
  index,
  count,
  disabled,
  onMove,
}: {
  label: string;
  index: number;
  count: number;
  disabled?: boolean;
  onMove: (to: number) => void;
}) {
  return (
    <span className="flex gap-1">
      {([-1, 1] as const).map((step) => (
        <button
          key={step}
          type="button"
          className="button-quiet min-w-11 px-0"
          disabled={disabled || index + step < 0 || index + step >= count}
          onClick={() => onMove(index + step)}
        >
          <span aria-hidden>{step < 0 ? "↑" : "↓"}</span>
          <span className="sr-only">
            Move {label} {step < 0 ? "up" : "down"}
          </span>
        </button>
      ))}
    </span>
  );
}
