import { emptyDraft, newId } from "./empty";
import { SECTIONS, TEMPLATE_IDS, type Draft, type ListId, type Mode, type PictureRef, type SectionId, type TemplateId } from "./types";

/**
 * Reads a draft that comes from outside: this browser's storage or a file someone opens.
 * It may be old, cut off or made by hand, so every value is checked and anything unknown is dropped.
 */

const LONGEST_TEXT = 8000;
const MOST_ENTRIES = 60;

type Loose = Record<string, unknown>;
const isObject = (value: unknown): value is Loose => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown): string => (typeof value === "string" ? value.slice(0, LONGEST_TEXT) : "");
const size = (value: unknown): number => (typeof value === "number" && value > 0 && value < 20_000 ? Math.round(value) : 0);

function picture(value: unknown): PictureRef | null {
  if (!isObject(value) || !/^[\w-]{1,40}$/.test(text(value.id)) || !size(value.width) || !size(value.height)) return null;
  return { id: text(value.id), width: size(value.width), height: size(value.height), alt: text(value.alt) };
}

/** The names of the text fields of each list. Pictures are read on their own. */
const FIELDS: Record<ListId, string[]> = {
  projects: ["title", "summary", "result", "tags", "link", "code", "date"],
  work: ["role", "company", "place", "dates", "points"],
  skills: ["name", "items"],
  education: ["degree", "school", "dates", "note"],
  awards: ["title", "note", "date"],
  writing: ["title", "link", "note"],
  links: ["label", "url"],
};

function list<L extends ListId>(name: L, value: unknown): Draft[L] {
  if (!Array.isArray(value)) return [] as unknown as Draft[L];
  const entries = value.filter(isObject).slice(0, MOST_ENTRIES);
  return entries.map((item) => ({
    id: /^[\w-]{1,40}$/.test(text(item.id)) ? text(item.id) : newId(),
    ...Object.fromEntries(FIELDS[name].map((field) => [field, text(item[field])])),
    ...(name === "projects" ? { picture: picture(item.picture) } : {}),
  })) as unknown as Draft[L];
}

const isSection = (value: unknown): value is SectionId => SECTIONS.includes(value as SectionId);
const sections = (value: unknown): SectionId[] => (Array.isArray(value) ? [...new Set(value.filter(isSection))] : []);
const MODES: Mode[] = ["both", "light", "dark"];

/** Returns null when the value is no draft at all. */
export function readDraft(value: unknown): Draft | null {
  if (!isObject(value) || value.version !== 1) return null;
  const empty = emptyDraft();
  const design = isObject(value.design) ? value.design : {};
  const more = isObject(value.more) ? value.more : {};
  const order = sections(value.order);
  return {
    ...empty,
    name: text(value.name),
    role: text(value.role),
    place: text(value.place),
    intro: text(value.intro),
    about: text(value.about),
    photo: picture(value.photo),
    projects: list("projects", value.projects),
    work: list("work", value.work),
    skills: list("skills", value.skills),
    education: list("education", value.education),
    awards: list("awards", value.awards),
    writing: list("writing", value.writing),
    links: list("links", value.links),
    more: { title: text(more.title), text: text(more.text) },
    email: text(value.email),
    phone: text(value.phone),
    // A section that is missing from an old draft goes to the end.
    order: [...order, ...SECTIONS.filter((section) => !order.includes(section))],
    hidden: sections(value.hidden),
    design: {
      template: TEMPLATE_IDS.includes(design.template as TemplateId) ? (design.template as TemplateId) : empty.design.template,
      colours: text(design.colours),
      mode: MODES.includes(design.mode as Mode) ? (design.mode as Mode) : "both",
    },
    address: text(value.address),
    credit: value.credit === true,
    isSample: value.isSample === true,
  };
}
