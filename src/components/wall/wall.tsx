"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef, useState } from "react";
import { emptyDraft } from "@/lib/draft/empty";
import { isEmpty } from "@/lib/draft/advice";
import { sampleDraft } from "@/lib/draft/sample";
import { changeDraft, putDraft, useDraft, useTyped } from "@/lib/draft/store";
import { TEMPLATE_IDS, type TemplateId } from "@/lib/draft/types";
import { rollWall } from "@/lib/motion/roll";
import { useTheme } from "@/lib/theme";

const POSTERS: Record<TemplateId, { name: string; text: string }> = {
  broadsheet: { name: "Broadsheet", text: "The front page of a newspaper. For projects with a story to tell." },
  timetable: { name: "Timetable", text: "A station sign with very large years. For people whose path speaks for them." },
  ledger: { name: "Printout", text: "Striped computer paper with a table and a chart. For many projects." },
  flyer: { name: "Flyer", text: "Letters cut from paper, with strips to tear off. For people who want a smile." },
};

/** Milliseconds between two posters */
const PAUSE = 90;

/** The four designs, pasted on a wall. They are real pages in small frames, not pictures of pages. */
export function Wall() {
  const router = useRouter();
  const typed = useTyped()?.trim() ?? "";
  const draft = useDraft();
  const own = draft && !draft.isSample && !isEmpty(draft) ? draft : null;
  const name = typed || own?.name.trim() || "";
  const { theme } = useTheme();
  const wall = useRef<HTMLElement>(null);
  const paint = useRef<HTMLDivElement>(null);
  const way = useRef<HTMLDivElement>(null);
  const grain = useRef<HTMLElement>(null);
  const posters = useRef<HTMLUListElement>(null);
  const [isNear, setNear] = useState(false);
  const [pages, setPages] = useState<Partial<Record<TemplateId, string>>>({});

  useEffect(() => {
    if (!wall.current || !paint.current || !way.current || !grain.current || !posters.current) return;
    const sight = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "400px" });
    sight.observe(posters.current);
    const stop = rollWall({ wall: wall.current, paint: paint.current, way: way.current, grain: grain.current });
    return () => {
      sight.disconnect();
      stop();
    };
  }, []);

  // Each poster is a whole website. They are made only when somebody is near, and one after the other, so the page keeps moving smoothly.
  useEffect(() => {
    if (!isNear) return;
    let isGone = false;
    const hang = async () => {
      const { stillOf } = await import("@/lib/site/still");
      for (const id of TEMPLATE_IDS) {
        if (isGone) return;
        const page = stillOf(id, name, theme);
        setPages((now) => ({ ...now, [id]: page }));
        await new Promise((resolve) => setTimeout(resolve, PAUSE));
      }
    };
    void hang();
    return () => {
      isGone = true;
    };
  }, [isNear, name, theme]);

  const choose = (template: TemplateId) => {
    const design = { template, colours: "", mode: "both" as const };
    if (own) changeDraft((now) => ({ ...now, name: typed || now.name, design }));
    else if (typed) putDraft({ ...emptyDraft(), name: typed, design });
    else putDraft({ ...sampleDraft(), design }, ["The texts are from Asha Namuna, an invented person. Type your own over them, or delete the draft and start with your name."]);
    startTransition(() => router.push("/make"));
  };

  return (
    <section id="designs" className="wall" ref={wall} aria-labelledby="wall-title">
      <div className="wall-paint" ref={paint} aria-hidden="true" />
      <div className="wall-inner">
        <header>
          <h2 id="wall-title">Pick the one that looks like you</h2>
          <p>
            {name ? `Four finished pages, already with your name. The other texts are examples.` : "Four finished pages of an invented person. Type your name at the top, and they change."} You can switch at any time without losing a word.
          </p>
        </header>
        <ul className="posters" ref={posters}>
          {TEMPLATE_IDS.map((id) => (
            <li key={id}>
              <button type="button" onClick={() => choose(id)} aria-label={`${POSTERS[id].name}. ${POSTERS[id].text} Use this design`}>
                <span className="poster">{pages[id] && <iframe srcDoc={pages[id]} title={`${POSTERS[id].name}, example`} sandbox="allow-scripts" tabIndex={-1} aria-hidden="true" inert />}</span>
                <b>{POSTERS[id].name}</b>
                <span>{POSTERS[id].text}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="yours">
          <h2>Then take it home</h2>
          <div>
            <p>You download a folder with your page, your pictures and the typefaces. It works when you double-click it, and it works on any web space. A short guide shows three places that publish it for free.</p>
            <p>No account, no monthly fee, and no line that says who made it. The page belongs to you.</p>
            <button
              type="button"
              className="button-line"
              onClick={() => {
                scrollTo({ top: 0, behavior: "smooth" });
                document.querySelector<HTMLInputElement>(".press-form input")?.focus({ preventScroll: true });
              }}
            >
              Go up and type your name
            </button>
          </div>
        </div>
      </div>
      <div className="roller-way" ref={way} aria-hidden="true">
        <div className="roller">
          <i ref={grain} />
        </div>
      </div>
    </section>
  );
}
