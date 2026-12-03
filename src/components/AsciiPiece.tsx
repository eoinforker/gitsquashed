import { useEffect, useRef, useState } from "react";
import { canvas as coloured, load, mount, type Piece, type PieceName } from "ascii.rest";

/**
 * One animated ASCII picture from the ascii.rest library, fitted to the box it sits in.
 * Coloured pieces draw on a canvas; the rest are text, in the box's own text colour.
 */
export default function AsciiPiece({ name, width, height }: { name: PieceName; width: number; height: number }) {
  const ref = useRef<HTMLElement>(null);
  const [piece, setPiece] = useState<Piece | null>(null);

  useEffect(() => {
    let live = true;
    setPiece(null);
    load[name]()
      .then((mod) => live && setPiece(mod as Piece))
      .catch(() => {
        /* the stamp stays plain */
      });
    return () => {
      live = false;
    };
  }, [name]);

  useEffect(() => {
    if (!piece || !ref.current) return;
    return mount(ref.current, piece);
  }, [piece]);

  if (!piece) return null;
  const { cols, rows } = piece.meta;
  if (coloured.has(name)) {
    // A scene is wider than a stamp: fill the height and let the sides run off.
    const wide = Math.max(width, (height * cols) / rows);
    return (
      <canvas
        ref={ref as React.RefObject<HTMLCanvasElement>}
        style={{ position: "absolute", left: "50%", top: "50%", width: wide, maxWidth: "none", transform: "translate(-50%, -50%)" }}
      />
    );
  }

  // Text: size the type so the whole frame fits inside the box, whichever side is tighter.
  const size = Math.min(width / (cols * 0.6), height / (rows * 1.18)) * 0.94;
  return (
    <pre
      ref={ref as React.RefObject<HTMLPreElement>}
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        margin: 0,
        fontFamily: '"Diatype Mono", ui-monospace, Menlo, monospace',
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.18,
        whiteSpace: "pre",
      }}
    />
  );
}
