import { pictureBlob, picturesIn } from "../draft/pictures";
import { SECTIONS, type Draft, type SectionId } from "../draft/types";
import { prefersCalm } from "../motion/ticker";
import { pageOf } from "./page";
import { previewOf } from "./preview";
import { pictureFiles } from "./view";

/** Where a part of the page can be edited. "top" is the part with the name. */
export type Part = SectionId | "top" | "contact";
const PARTS = new Set<string>([...SECTIONS, "top", "contact"]);

export type Side = "light" | "dark";
const WAIT = 90;

/** Talks to the preview frame: sends new versions of the page and hears which part was clicked. */
export class PreviewFrame {
  private isReady = false;
  private next: { draft: Draft; side: Side } | null = null;
  private goal: Part | null = null;
  private design: string | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private round = 0;

  constructor(
    private readonly frame: HTMLIFrameElement,
    private readonly onPick: (part: Part) => void,
  ) {
    addEventListener("message", this.hear);
    // The frame says "ready" when it starts. If that was before we listened, this makes it say so again.
    frame.contentWindow?.postMessage({ kind: "hello" }, "*");
  }

  private readonly hear = (event: MessageEvent) => {
    // Only this frame may speak to us, and only in these two sentences.
    if (event.source !== this.frame.contentWindow) return;
    const data = event.data as { kind?: unknown; part?: unknown } | null;
    if (data?.kind === "ready") {
      this.isReady = true;
      void this.send();
    }
    if (data?.kind === "pick" && typeof data.part === "string" && PARTS.has(data.part)) this.onPick(data.part as Part);
  };

  /** Shows a new version. Fast typing is collected, so the page is not built for every single key. */
  update(draft: Draft, side: Side) {
    this.next = { draft, side };
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.send(), WAIT);
  }

  scrollTo(part: Part) {
    this.goal = part;
    if (this.isReady && this.timer === undefined) this.goThere();
  }

  private goThere(isAtOnce = false) {
    if (!this.goal) return;
    this.frame.contentWindow?.postMessage({ kind: "show", part: this.goal, isCalm: isAtOnce || prefersCalm() }, "*");
    this.goal = null;
  }

  private async send() {
    if (!this.isReady || !this.next) return;
    this.timer = undefined;
    const { draft, side } = this.next;
    const round = ++this.round;
    // A new design begins at the top, where it looks most like itself.
    const isNew = this.design !== undefined && this.design !== draft.design.template;
    this.design = draft.design.template;
    const paths = pictureFiles(draft);
    const pictures: [string, Blob][] = [];
    for (const { id } of picturesIn(draft)) {
      const blob = await pictureBlob(id);
      const path = paths.get(id);
      // The path stays the same when a picture is replaced, so the frame gets a name that changes with the picture.
      if (blob && path) pictures.push([`${path}?${id}`, blob]);
      else paths.delete(id);
    }
    if (round !== this.round) return;
    const named = new Map([...paths].map(([id, path]) => [id, `${path}?${id}`]));
    const page = previewOf(pageOf(draft, new Date(), named), location.origin);
    this.frame.contentWindow?.postMessage({ kind: "page", ...page, pictures, theme: draft.design.mode === "both" ? side : null }, "*");
    if (isNew) this.goal = "top";
    this.goThere(isNew);
  }

  destroy() {
    clearTimeout(this.timer);
    removeEventListener("message", this.hear);
  }
}
