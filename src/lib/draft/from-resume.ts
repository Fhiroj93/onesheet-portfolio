import type { ReadDocument } from "../documents/read-document";
import { buildSheet } from "../resume/blocks/build";
import { cityOf, EMAIL, LINK } from "../resume/blocks/contact";
import { findDates } from "../resume/blocks/dates";
import { ORGANISATION } from "../resume/blocks/entries";
import { readOutline, type Entry, type SheetSection } from "../resume/blocks/outline";
import type { Block } from "../resume/blocks/types";
import { DECLARATION, PERSONAL_DETAILS, REFERENCES_LINE, SIGNATURE } from "../resume/data/personal";
import { findSkills, isTool } from "../resume/skills";
import { ROLE_WORDS } from "../resume/words";
import { emptyDraft, entry } from "./empty";
import { contactLink } from "./links";
import type { Draft, Education, Project, Work } from "./types";

/** Turns a résumé into a first draft. Every word comes from the résumé. What does not belong on a public page is left out. */

export interface FromResume {
  draft: Draft;
  /** Details that were left out on purpose, such as "date of birth". */
  leftOut: string[];
}

const LONE_YEAR = /^(?:19|20)\d{2}$/;
const isPersonal = (text: string) => PERSONAL_DETAILS.find(({ match }) => match.test(text));
const isFormality = (text: string) => DECLARATION.test(text) || SIGNATURE.test(text) || REFERENCES_LINE.test(text);

/** "KARTHIK REDDY" is how forms want a name, and "STRENGTHS" a heading. On a page both read as shouting. */
export function calm(name: string): string {
  const hasSmall = /\p{Ll}/u.test(name);
  const words = name.trim().split(/\s+/);
  if (hasSmall || !/\p{Lu}{3}/u.test(name)) return words.join(" ");
  return words.map((word) => (word.length < 3 && !/^(?:de|da|la|el|al)$/i.test(word) ? word : word.toLowerCase().replace(/(^|[-'’.])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase()))).join(" ");
}

const clean = (text: string) => text.replace(/^[\s|•·,;–—-]+|[\s|•·,;–—-]+$/g, "").replace(/\s{2,}/g, " ");
/** Splits "Web Intern, Codeline Solutions, Pune" and "Nurse at Kaveri Hospital" into parts. */
const partsOf = (text: string) =>
  text
    .split(/\s+(?:at|@)\s+(?=\p{Lu})|\s+[|•·]\s+|\s+[–—-]\s+|,\s+/u)
    .map(clean)
    .filter(Boolean);

function workFrom(job: Entry): Work {
  const details = job.details.map((block) => block.text).filter((text) => !findDates(text).some((span) => span.start));
  // Some people write the company first, others the role. ROLE_WORDS decides which one is which.
  const parts = [job.head?.text ?? "", ...details].flatMap(partsOf);
  const found = Math.max(0, parts.findIndex((part) => ROLE_WORDS.test(part)));
  let role = parts[found] ?? "";
  let rest = parts.filter((_, index) => index !== found);
  // "Staff Nurse, ICU, Lakeview Hospital": the ward belongs to the role, the hospital is the employer.
  const employer = rest.findIndex((part) => ORGANISATION.test(part));
  if (employer > 0 && rest.slice(0, employer).every((part) => part.split(" ").length < 4)) {
    role = [role, ...rest.slice(0, employer)].join(", ");
    rest = rest.slice(employer);
  }
  const [company = "", ...place] = rest;
  return entry("work", {
    role,
    company,
    place: place.join(", ").slice(0, 80),
    dates: job.dates?.text ?? "",
    points: job.lines.map((line) => clean(line.text)).filter(Boolean).join("\n"),
  });
}

/** A line that says what came out of a project: it has a number and a word such as "reduced" or "used by". */
const RESULT = /\b(?:reduc|increas|cut|sav|improv|grew|grow|won|reach|used by|users|accura|faster|downloads|down from|up from|from \d.* to \d)/i;
const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

function projectFrom(project: Entry): Project {
  const all = [project.head, ...project.details, ...project.lines].filter((block): block is Block => Boolean(block)).map((block) => block.text);
  const links = all.flatMap((text) => text.replace(new RegExp(EMAIL, "g"), " ").match(new RegExp(LINK, "gi")) ?? []);
  const code = links.find((link) => /github\.com|gitlab\.com|bitbucket\.org/i.test(link)) ?? "";
  const link = links.find((other) => other !== code) ?? "";
  const without = (text: string) => clean(links.reduce((rest, address) => rest.replace(address, " "), text).replace(/\(\s*\)|\b(?:link|github|demo|live)\s*:?\s*$/gi, ""));
  const lines = project.lines.map((line) => without(line.text)).filter((line) => line.length > 3);
  const result = lines.find((line) => /\d/.test(line) && RESULT.test(line)) ?? "";
  // "React, Node, MongoDB" under the title is the list of tools. Anything else there is part of the story.
  const details = project.details.map((block) => without(block.text)).filter(Boolean);
  const tools = details.filter((detail) => findSkills(detail).length > 1 || /^(?:tech|tools|built|stack|using)/i.test(detail));
  const written = [...all, project.head?.text ?? ""].join("\n");
  // "Face recognition" also counts as computer vision, but nobody wrote that. Only names that are really there become tags.
  const found = findSkills(written).filter((skill) => isTool(skill) && written.toLowerCase().includes(skill.name.toLowerCase().split(/[\s./]/)[0]));
  const [title = "", ...rest] = [without(project.head?.text ?? "")].filter(Boolean);
  const story = [...rest, ...details.filter((detail) => !tools.includes(detail) && !findDates(detail).length), ...lines.filter((line) => line !== result)];
  return entry("projects", { title, summary: story.map(sentence).join(" "), result, tags: found.slice(0, 6).map((skill) => skill.name).join(", "), link, code, date: project.dates?.text ?? "" });
}

function skillsFrom(sections: SheetSection[]): Draft["skills"] {
  const groups = sections.flatMap((section) => {
    const isLanguages = section.kind === "languages";
    const plain: string[] = [];
    const named = section.blocks.flatMap(({ text }) => {
      const pair = text.match(/^([^:,]{2,40}):\s*(.+)$/);
      if (pair) return [entry("skills", { name: clean(pair[1]), items: clean(pair[2]) })];
      plain.push(...text.split(/\s*[,;|•]\s*/));
      return [];
    });
    const heading = calm(section.heading.text.replace(/[:\s]+$/, ""));
    const name = isLanguages ? "Languages I speak" : sections.length > 1 && !/^(?:technical |key |core )?skills$/i.test(heading) ? heading : "";
    const items = [...new Set(plain.map(clean).filter(Boolean))].join(", ");
    return items ? [entry("skills", { name, items }), ...named] : named;
  });
  return groups.slice(0, 12);
}

/** "CGPA: 7.8", "92%" and "9.5 GPA" say how it went, not where. */
const MARKS = /\d\s*%|\b(?:c?gpa|sgpa|percentage|first class|distinction)\b/i;

function educationFrom(degree: Entry): Education {
  const [first = "", ...others] = clean(degree.head?.text ?? "").split(/,\s+/);
  const all = [...others, ...degree.details.flatMap((block) => block.text.split(/,\s+/)), ...degree.lines.map((line) => line.text)].map(clean).filter(Boolean);
  const marks = all.filter((part) => MARKS.test(part));
  const school = all.filter((part) => !marks.includes(part) && part.length < 90);
  const story = all.filter((part) => !marks.includes(part) && !school.includes(part));
  return entry("education", { degree: first, school: school.join(", "), dates: degree.dates?.text ?? "", note: [...marks, ...story].join(", ") });
}

const listItem = (text: string) => {
  const span = findDates(text).at(-1);
  const rest = clean(span ? `${text.slice(0, span.from)} ${text.slice(span.to)}`.replace(/\(\s*\)/g, "") : text);
  const [title, ...note] = rest.split(/\s+[–—-]\s+|\s*\|\s*|,\s+(?=\p{Lu})/u);
  return { title: clean(title), note: note.map(clean).join(", "), date: span?.text ?? "" };
};

export function draftFromResume(document: ReadDocument, now: Date): FromResume {
  const sheet = buildSheet(document);
  const leftOut = new Set<string>();
  sheet.blocks = sheet.blocks.filter(({ role, text }) => {
    if (role === "heading" || role === "contact") return true;
    const personal = isPersonal(text);
    if (personal) leftOut.add(personal.name);
    return !personal && !isFormality(text);
  });
  const outline = readOutline(sheet, now);
  const of = (...kinds: string[]) => outline.sections.filter((section) => kinds.includes(section.kind));
  const lines = (sections: SheetSection[]) => sections.flatMap((section) => section.blocks).map((block) => clean(block.text)).filter(Boolean);

  const { city, wasLonger } = cityOf(outline.place?.place ?? "");
  if (wasLonger) leftOut.add("street address");
  const current = outline.jobs.find((job) => job.current);
  const about = [...outline.intro.map((block) => block.text), ...lines(of("summary"))].join("\n\n");
  const addresses = [...document.links, ...outline.links].filter((link) => !/^mailto:|^tel:/i.test(link));
  const projects = outline.projects.map(projectFrom).filter((project) => project.title);
  const projectLinks = new Set(projects.flatMap((project) => [project.link, project.code]).filter(Boolean));
  const links = addresses.filter((link) => !projectLinks.has(link)).flatMap((link) => contactLink(link) ?? []);
  const extra = of("volunteering", "interests");
  const papers = lines(of("publications"));

  const draft: Draft = {
    ...emptyDraft(),
    name: calm(outline.name?.text ?? ""),
    role: outline.title?.text ?? (current ? workFrom(current).role : ""),
    place: city,
    about,
    work: outline.jobs.map(workFrom).filter((job) => job.role || job.company),
    projects,
    skills: skillsFrom(of("skills", "languages")),
    education: outline.degrees.filter((degree) => degree.head).map(educationFrom),
    awards: [...lines(of("achievements")), ...lines(of("certifications"))].filter((line) => !LONE_YEAR.test(line)).map((line) => entry("awards", listItem(line))),
    writing: papers.map((line) => {
      const link = line.match(LINK)?.[0] ?? "";
      return entry("writing", { title: clean(line.replace(link, "")), link });
    }),
    more: { title: calm(extra[0]?.heading.text ?? ""), text: lines(extra).join("\n") },
    email: outline.email ?? "",
    phone: outline.phone ?? "",
    links: links.filter((link, index, all) => all.findIndex((other) => other.url === link.url) === index).slice(0, 8),
  };
  return { draft, leftOut: [...leftOut] };
}
