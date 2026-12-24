import { SAMPLE_PICTURES, sampleDraft } from "../draft/sample";
import type { TemplateId } from "../draft/types";
import { pageOf } from "./page";
import { frameOf } from "./preview";

/** A finished page for the wall: the texts of our invented person, with the visitor's name on top. */
export function stillOf(template: TemplateId, name: string, theme: "light" | "dark"): string {
  const sample = sampleDraft();
  const draft = { ...sample, name: name || sample.name, design: { template, colours: "", mode: "both" as const } };
  const files = new Map(Object.entries(SAMPLE_PICTURES).map(([id, path]) => [id, `${location.origin}${path}`]));
  return frameOf(pageOf(draft, new Date(), files), location.origin, { isStill: true, theme });
}
