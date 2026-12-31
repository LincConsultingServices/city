// One modal shell for every panel.
//
// Five panels used to hand-roll this, and they had drifted: different widths,
// some with shadows and some without, one missing the entrance animation, one
// missing the backdrop blur, and close buttons that were bare glyphs with no
// hit area. Everything routes through here now so they stay consistent.
import { useEffect, type ReactNode } from "react";
import { Glyph, type GlyphName } from "./Glyph";
import { audio } from "@/framework/audio/audioManager";

export type ModalWidth = "sm" | "md" | "lg";

const WIDTH: Record<ModalWidth, string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

export function Modal({
  onClose,
  children,
  width = "md",
  /** Sits above the world HUD; the activity player stacks above other panels. */
  z = 20,
  labelledBy,
  className = "",
}: {
  onClose: () => void;
  children: ReactNode;
  width?: ModalWidth;
  z?: number;
  labelledBy?: string;
  className?: string;
}) {
  // Escape is handled globally by CityScreen for world panels, but a modal
  // opened from anywhere else still deserves it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="absolute inset-0 grid animate-fade-in place-items-center bg-[rgb(var(--c-scrim)/var(--scrim-a))] p-4 backdrop-blur-sm"
      style={{ zIndex: z }}
      onClick={() => {
        audio.play("ui_close");
        onClose();
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`max-h-[88vh] w-full ${WIDTH[width]} animate-pop-in overflow-y-auto rounded-2xl border border-line bg-surface p-6 text-text shadow-2xl ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * The top of a menu: its icon, its name, and the way out, the same on every one.
 * It stays put while a long panel scrolls, so the way out is always in reach.
 */
export function ModalHeader({
  id,
  icon,
  title,
  hint,
  onClose,
  closeLabel,
  flush = false,
}: {
  /** Pass the panel's `labelledBy`, so the title is what it is announced as. */
  id?: string;
  icon: GlyphName;
  title: string;
  hint?: ReactNode;
  onClose: () => void;
  closeLabel?: string;
  /** The panel has no padding of its own (`!p-0`). */
  flush?: boolean;
}) {
  return (
    <div
      className={`sticky z-10 flex items-center justify-between gap-4 text-left border-b border-line/70 bg-surface px-6 py-4 ${
        flush ? "top-0" : "-top-6 -mx-6 -mt-6 mb-5"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold">
          <Glyph name={icon} />
        </span>
        <div className="min-w-0">
          <h2 id={id} className="truncate font-display text-xl font-semibold text-title">
            {title}
          </h2>
          {hint && <p className="text-xs leading-relaxed text-muted">{hint}</p>}
        </div>
      </div>
      <ModalClose onClose={onClose} label={closeLabel} />
    </div>
  );
}

/** Consistent close affordance: a real target, not a bare glyph. */
export function ModalClose({ onClose, label = "Close" }: { onClose: () => void; label?: string }) {
  return (
    <button
      onClick={() => {
        audio.play("ui_close");
        onClose();
      }}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-muted transition hover:bg-line/60 hover:text-text"
      aria-label={label}
    >
      <Glyph name="close" className="h-4 w-4" />
    </button>
  );
}
