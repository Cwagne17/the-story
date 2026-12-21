const paths = {
  target: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  scene: "M5 3h14v18H5zM9 8h6M9 12h6M9 16h4",
  copy: "M9 9h12v12H9zM15 6V3H3v12h3",
  up: "m5 15 7-7 7 7",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  places: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  routes:
    "M8 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm14 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 5h9a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h9",
  regions: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15",
  back: "M20 12H4m7-7-7 7 7 7",
  undo: "M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12h-3",
  preview: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  edit: "m15 5 4 4M4 20l4-1L21 6l-4-4L4 15Z",
  save: "M4 3h13l4 4v14H3V3Zm3 18v-8h10v8M7 3v5h9V3",
  plus: "M5 12h14M12 5v14",
  camera:
    "M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z",
  book: "M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14",
  drawer: "M3 4h18v16H3ZM14 4v16",
  previous: "m15 6-6 6 6 6",
  next: "m9 6 6 6-6 6",
  down: "m6 9 6 6 6-6",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
