"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type DragEvent } from "react";
import { isEmpty } from "@/lib/draft/advice";
import { setTyped, useDraft, useTyped } from "@/lib/draft/store";
import type { MountedPress } from "@/lib/press/mount";
import { useTheme } from "@/lib/theme";
import { PressBar } from "./press-bar";
import { useStart } from "./use-start";

const SLOGAN = "A portfolio website you own, in about ten minutes.";
const EXAMPLE = "Your name";
/** People first see the finished sheet. A moment later the press shows how it was made. */
const OPENING = 650;

/** The first screen. The page itself comes ready from the server; the press takes over as soon as its code and typeface are here. */
export function PressStage() {
  const draft = useDraft();
  const typed = useTyped();
  const own = draft && !draft.isSample && !isEmpty(draft) ? draft : null;
  const name = typed ?? own?.name ?? "";
  const shown = name.trim() || EXAMPLE;
  const longest = Math.max(...shown.split(/\s+/).map((word) => word.length));
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const press = useRef<MountedPress | null>(null);
  const latest = useRef({ shown, isDark });
  const [isLive, setLive] = useState(false);
  const [isDropping, setDropping] = useState(false);

  useEffect(() => {
    latest.current = { shown, isDark };
    press.current?.write(shown);
    press.current?.paint(isDark);
  }, [shown, isDark]);

  useEffect(() => {
    let isGone = false;
    let opening: ReturnType<typeof setTimeout> | undefined;
    const parts = { stage: stage.current, canvas: canvas.current, bar: bar.current };
    void import("@/lib/press/mount").then(async ({ mountPress }) => {
      const { stage, canvas, bar } = parts;
      if (isGone || !stage || !canvas || !bar) return;
      const first = latest.current;
      const mounted = await mountPress({ stage, canvas, bar, slogan: SLOGAN, name: first.shown, isDark: first.isDark });
      if (isGone) return mounted.destroy();
      press.current = mounted;
      setLive(true);
      // The name or the theme may have changed while the code was loading.
      mounted.paint(latest.current.isDark);
      mounted.write(latest.current.shown);
      opening = setTimeout(mounted.print, OPENING);
    });
    return () => {
      isGone = true;
      clearTimeout(opening);
      press.current?.destroy();
      press.current = null;
    };
  }, []);

  const print = useCallback(async (text: string) => {
    if (!press.current) return;
    press.current.write(text.trim() || EXAMPLE);
    await press.current.finish();
  }, []);
  const start = useStart(own, print);

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDropping(false);
    const file = event.dataTransfer.files[0];
    if (file) void start.fromFile(file);
  };
  return (
    <section
      ref={stage}
      className={isLive ? "press is-live" : "press"}
      aria-label="Start"
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDropping(true);
      }}
      onDragLeave={(event) => event.currentTarget.contains(event.relatedTarget as Node | null) || setDropping(false)}
      onDrop={drop}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <div className="press-sheet">
        <p className="press-name" aria-hidden="true" style={{ "--longest": longest } as CSSProperties}>
          {shown}
        </p>
        <h1 className="press-line">{SLOGAN}</h1>
      </div>
      <PressBar ref={bar} start={start} name={name} onName={setTyped} hasDraft={own !== null} isDropping={isDropping} />
      <div className="press-bed" />
    </section>
  );
}
