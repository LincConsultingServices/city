// Line icons for the city's menus, drawn rather than masked from the icon pack:
// the pack has no map, bag, wallet or speaker that reads at this size. They
// follow the text colour, and are decoration — the label beside them is the name.
const PATHS = {
  sound: "M4 9v6h4l5 4V5L8 9zM16 9q2 3 0 6M18.5 6.5q4 5.5 0 11",
  mute: "M4 9v6h4l5 4V5L8 9zM16.5 9.5l5 5M21.5 9.5l-5 5",
  map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
  save: "M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6",
  bag: "M5 8h14v12H5zM9 8V6a3 3 0 0 1 6 0v2",
  gear: "M15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2",
  leave: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  close: "M6 6l12 12M18 6L6 18",
  all: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  card: "M3 6h18v12H3zM3 10h18",
  paper: "M6 3h9l4 4v14H6zM9 12h7M9 16h7",
  star: "M12 4l2.4 5 5.6.7-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.6-.7z",
  wallet: "M4 7h15v12H4zM4 7l11-3v3M15 12h4v3h-4z",
  pin: "M12 21q-6-7-6-11a6 6 0 0 1 12 0q0 4-6 11zM14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  lock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3",
  trophy: "M8 4h8v6a4 4 0 0 1-8 0zM8 6H4q0 5 4 5M16 6h4q0 5-4 5M12 14v4M8 20h8",
  news: "M4 5h13v14H4zM17 9h3v8a2 2 0 0 1-3 2M7 9h7M7 13h7M7 16h4",
  hat: "M3.5 16.5h17M6 16.5V14a6 6 0 0 1 12 0v2.5M6 13.5h12M12 8V6.5",
  shirt: "M8 4l4 2 4-2 5 4-3 4-2-1v9H8v-9l-2 1-3-4z",
  picture: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4",
  paw: "M12 12c-3 0-5.5 3-5.5 5.2 0 3 3 2.3 5.5 2.3s5.5.7 5.5-2.3c0-2.2-2.5-5.2-5.5-5.2zM5.5 9v1.5M9.5 5.5v2M14.5 5.5v2M18.5 9v1.5",
} as const;

export type GlyphName = keyof typeof PATHS;

export function Glyph({ name, className = "h-5 w-5" }: { name: GlyphName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
