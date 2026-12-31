// The on/off switch, one for every setting in the menus.
export function Switch({
  label,
  on,
  disabled,
  onChange,
}: {
  label: string;
  on: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative mt-0.5 h-[27px] w-12 shrink-0 rounded-full transition disabled:cursor-not-allowed ${
        on ? "bg-gold" : "bg-muted/50"
      }`}
    >
      <span
        className={`absolute top-[3px] h-[21px] w-[21px] rounded-full bg-white shadow transition-all ${
          on ? "left-6" : "left-[3px]"
        }`}
      />
    </button>
  );
}
