"use client";

import { useEffect, useRef, useState } from "react";
import type { Draft } from "@/lib/draft/types";
import { PreviewFrame, type Part, type Side } from "@/lib/site/frame";
import { pageOf } from "@/lib/site/page";
import { frameOf } from "@/lib/site/preview";

const SIZES = [
  { id: "desktop", name: "Computer", width: 1280 },
  { id: "tablet", name: "Tablet", width: 820 },
  { id: "phone", name: "Phone", width: 390 },
] as const;

interface PreviewProps {
  draft: Draft;
  side: Side;
  onSide: (side: Side) => void;
  part: Part | null;
  onPick: (part: Part) => void;
}

/** The page itself, live. It is the same page that gets downloaded, in a frame without access to this one. */
export function Preview({ draft, side, onSide, part, onPick }: PreviewProps) {
  const place = useRef<HTMLDivElement>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const frame = useRef<PreviewFrame | null>(null);
  const [size, setSize] = useState<(typeof SIZES)[number]["id"]>("desktop");
  const [room, setRoom] = useState({ width: 0, height: 0 });
  // The first version is part of the frame. Later ones are sent into it, so it never loads twice.
  const [first] = useState(() => frameOf(pageOf(draft, new Date()), location.origin, { theme: draft.design.mode === "both" ? side : undefined }));
  const pick = useRef(onPick);

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);
  useEffect(() => {
    if (!iframe.current || !place.current) return;
    const made = new PreviewFrame(iframe.current, (picked) => pick.current(picked));
    frame.current = made;
    const sizes = new ResizeObserver(([entry]) => setRoom({ width: entry.contentRect.width, height: entry.contentRect.height }));
    sizes.observe(place.current);
    return () => {
      made.destroy();
      sizes.disconnect();
    };
  }, []);
  useEffect(() => frame.current?.update(draft, side), [draft, side]);
  useEffect(() => {
    if (part) frame.current?.scrollTo(part);
  }, [part]);

  const wanted = SIZES.find((item) => item.id === size)?.width ?? 1280;
  // On a small screen the page is simply as wide as the screen.
  const width = room.width < 700 ? Math.min(wanted, room.width) : size === "desktop" ? Math.max(wanted, room.width) : wanted;
  const scale = width ? Math.min(1, room.width / width) : 1;
  return (
    <div className="preview">
      <div className="preview-tools">
        <div role="group" aria-label="Width of the preview" className="preview-sizes">
          {SIZES.map((item) => (
            <button key={item.id} type="button" aria-pressed={size === item.id} onClick={() => setSize(item.id)}>
              {item.name}
            </button>
          ))}
        </div>
        {draft.design.mode === "both" && (
          <button type="button" onClick={() => onSide(side === "dark" ? "light" : "dark")}>
            {side === "dark" ? "See it in light" : "See it in dark"}
          </button>
        )}
      </div>
      <div className="preview-place" ref={place}>
        <iframe
          ref={iframe}
          title="Preview of your site. Click a part to edit it."
          sandbox="allow-scripts"
          srcDoc={first}
          style={{ width: width || "100%", height: room.height / scale || "100%", transform: `translateX(${Math.max(0, (room.width - width * scale) / 2)}px) scale(${scale})` }}
        />
      </div>
    </div>
  );
}
