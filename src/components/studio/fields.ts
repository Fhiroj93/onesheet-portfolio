import type { Part } from "@/lib/site/frame";
import type { ListId } from "@/lib/draft/types";

/** The questions of the form. Everything a visitor reads in it is in this file. */

export interface FieldSpec {
  key: string;
  label: string;
  help?: string;
  placeholder?: string;
  /** Rows of a larger box. */
  rows?: number;
  /** Two short fields share one row. */
  isHalf?: boolean;
  type?: "url" | "email" | "tel";
}

export const TOP_FIELDS: FieldSpec[] = [
  { key: "name", label: "Your name" },
  { key: "role", label: "What you do", placeholder: "Frontend developer" },
  { key: "place", label: "Where you live", placeholder: "Pune, India" },
  { key: "intro", label: "One sentence about you", help: "It stands right under your name. What do you make, and for whom?", placeholder: "I build small, useful things for the places I live in.", rows: 3 },
];

export const CONTACT_FIELDS: FieldSpec[] = [
  { key: "email", label: "Email", type: "email", placeholder: "you@example.com" },
  { key: "phone", label: "Phone, if you want calls", type: "tel" },
];

export const ENTRY_FIELDS: Record<ListId, FieldSpec[]> = {
  projects: [
    { key: "title", label: "Name of the project", isHalf: true },
    { key: "date", label: "Year", placeholder: "2026", isHalf: true },
    { key: "summary", label: "What it is, and what you did", rows: 4, placeholder: "A live map of the campus buses. I built the page and the small server behind it." },
    { key: "result", label: "What came out of it", placeholder: "300 students used it in the first month." },
    { key: "tags", label: "Made with", help: "Put commas between them.", placeholder: "React, Python, Figma" },
    { key: "link", label: "Address of the project", type: "url", placeholder: "https://" },
    { key: "code", label: "Address of the code", type: "url", placeholder: "https://" },
  ],
  work: [
    { key: "role", label: "What you were", placeholder: "Software intern" },
    { key: "company", label: "Where", placeholder: "Name of the company" },
    { key: "dates", label: "From and to", placeholder: "May 2026 – Present", isHalf: true },
    { key: "place", label: "City", isHalf: true },
    { key: "points", label: "What you did", help: "One thing on each line.", rows: 5 },
  ],
  skills: [
    { key: "name", label: "Name of the group", placeholder: "Every day" },
    { key: "items", label: "Skills", help: "Put commas between them.", placeholder: "Python, SQL, Excel", rows: 2 },
  ],
  education: [
    { key: "degree", label: "What you studied", placeholder: "B.Tech in Computer Science" },
    { key: "school", label: "Where" },
    { key: "dates", label: "From and to", placeholder: "2023 – 2027", isHalf: true },
    { key: "note", label: "Anything to add", placeholder: "CGPA 8.7 / 10", isHalf: true },
  ],
  awards: [
    { key: "title", label: "Name of the award or certificate" },
    { key: "note", label: "From whom, or for what", isHalf: true },
    { key: "date", label: "Year", isHalf: true },
  ],
  writing: [
    { key: "title", label: "Title" },
    { key: "link", label: "Address", type: "url", placeholder: "https://" },
    { key: "note", label: "One line about it" },
  ],
  links: [
    { key: "label", label: "Name", placeholder: "GitHub", isHalf: true },
    { key: "url", label: "Address", type: "url", placeholder: "github.com/you", isHalf: true },
  ],
};

/** The field that gives an entry its name in the list. */
export const TITLE_KEYS: Record<ListId, string[]> = { projects: ["title"], work: ["role", "company"], skills: ["name", "items"], education: ["degree", "school"], awards: ["title"], writing: ["title"], links: ["label", "url"] };

export const LIST_WORDS: Record<ListId, { add: string; blank: string; one: string; many: string }> = {
  projects: { add: "Add a project", blank: "New project", one: "project", many: "projects" },
  work: { add: "Add a job", blank: "New job", one: "job", many: "jobs" },
  skills: { add: "Add a group of skills", blank: "New group", one: "group", many: "groups" },
  education: { add: "Add a school or degree", blank: "New school", one: "entry", many: "entries" },
  awards: { add: "Add an award or certificate", blank: "New award", one: "entry", many: "entries" },
  writing: { add: "Add a text or talk", blank: "New text", one: "entry", many: "entries" },
  links: { add: "Add a link", blank: "New link", one: "link", many: "links" },
};

/** A nudge for people who sit in front of an empty box. */
export const PROMPTS: Partial<Record<Part, string>> = {
  about: "Four sentences are plenty. How did you start? What do you like to build? What are you looking at now?",
  projects: "One small finished thing is enough. College projects count, and so does the app you made for your aunt.",
  work: "Jobs, internships and volunteer work. The newest one first.",
  skills: "Ten you can talk about beat thirty you have heard of. Groups make them easy to read.",
  education: "Your latest degree or school first.",
  awards: "Prizes, certificates, scholarships, competitions.",
  writing: "Articles, talks, videos, papers. A title and a link are enough.",
  more: "Languages, a hobby, a cause. Whatever people should know about you. One thing on each line.",
  contact: "This stands at the end of every page.",
};
