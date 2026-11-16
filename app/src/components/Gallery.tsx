import type { Work } from "../content";

type Props = {
  works: Work[];
  /** Opens the lightbox on the gallery, at the clicked work. */
  onOpen: (works: Work[], index: number) => void;
};

/** Number of works in the first row; their images load eagerly. */
const FIRST_ROW = 4;

/** Framed grid showing every work at once. */
export function Gallery(p: Props) {
  return (
    <div className="grid">
      {p.works.map((w, i) => (
        <button
          key={w.src}
          type="button"
          className={w.wide ? "frame frame--wide" : "frame"}
          style={w.bg ? { background: w.bg } : undefined}
          onClick={() => p.onOpen(p.works, i)}
          aria-label={w.title}
        >
          <img
            src={w.src}
            alt={w.title}
            loading={i < FIRST_ROW ? "eager" : "lazy"}
            decoding="async"
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            style={{ objectFit: w.fit ?? "cover" }}
          />
          <span className="frame__title">{w.title}</span>
        </button>
      ))}
    </div>
  );
}
