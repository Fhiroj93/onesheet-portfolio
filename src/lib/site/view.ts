import { findDates } from "../resume/blocks/dates";
import { placeOf, withScheme } from "../draft/links";
import type { Draft, PictureRef, SectionId } from "../draft/types";
import { safeUrl } from "./html";

/**
 * Prepares a draft for the page: empty fields and hidden sections are gone, lists are lists, addresses are checked.
 * All four designs get the same tidy data, so they only have to care about looks.
 */

export interface SiteLink {
  label: string;
  href: string;
  /** The address as people read it, without "https://". */
  text: string;
}

export interface SitePicture {
  /** The path inside the finished site. */
  src: string;
  width: number;
  height: number;
  alt: string;
}

/** A time span in months since year 0, for drawing it to scale. */
export interface Span {
  from: number;
  to: number;
  isCurrent: boolean;
}

export interface SiteProject {
  title: string;
  summary: string[];
  result: string;
  tags: string[];
  link: SiteLink | null;
  code: SiteLink | null;
  date: string;
  year: number | null;
  picture: SitePicture | null;
}

export interface SiteWork {
  role: string;
  company: string;
  place: string;
  dates: string;
  points: string[];
  year: number | null;
  span: Span | null;
}

export interface SiteEducation {
  degree: string;
  school: string;
  dates: string;
  note: string;
  year: number | null;
  span: Span | null;
}

export interface SiteView {
  name: string;
  initials: string;
  role: string;
  place: string;
  intro: string;
  about: string[];
  photo: SitePicture | null;
  projects: SiteProject[];
  work: SiteWork[];
  skills: { name: string; items: string[] }[];
  education: SiteEducation[];
  awards: { title: string; note: string; date: string }[];
  writing: { title: string; note: string; link: SiteLink | null }[];
  more: { title: string; text: string[] };
  email: SiteLink | null;
  phone: SiteLink | null;
  links: SiteLink[];
  /** Email, phone and all other links in one row. */
  contact: SiteLink[];
  /** What is on the page, in the order the visitor chose. Empty sections are not in it. */
  sections: SectionId[];
  title: string;
  description: string;
  address: string | null;
  credit: boolean;
}

const line = (text: string) => text.replace(/\s+/g, " ").trim();
const paragraphs = (text: string) => text.split(/\n\s*\n|\r\n\s*\r\n/).map(line).filter(Boolean);
const lines = (text: string) => text.split(/\r?\n/).map((item) => line(item.replace(/^\s*[-•*–]\s+/, ""))).filter(Boolean);
const list = (text: string) => [...new Set(text.split(/[,;\n]/).map(line).filter(Boolean))];

const readable = (href: string) => href.replace(/^(?:https?:\/\/(?:www\.)?|mailto:|tel:)/, "").replace(/\/$/, "");

function linkTo(address: string, label?: string): SiteLink | null {
  const href = safeUrl(address);
  if (!href) return null;
  let text = readable(href);
  try {
    text = decodeURI(text);
  } catch {
    // An address with a broken code in it is shown as it is.
  }
  return { href, label: label?.trim() || placeOf(address) || text, text };
}

const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"'.]{2,}$/;

function emailLink(email: string): SiteLink | null {
  const address = email.trim().replace(/^mailto:/i, "");
  const href = EMAIL.test(address) ? safeUrl(`mailto:${address}`) : null;
  return href ? { href, label: "Email", text: address } : null;
}

function phoneLink(phone: string): SiteLink | null {
  const number = phone.replace(/(?!^\+)[^\d]/g, "");
  const href = number.length >= 6 && number.length <= 16 ? safeUrl(`tel:${number}`) : null;
  return href ? { href, label: "Phone", text: line(phone) } : null;
}

const months = (year: number, month: number) => year * 12 + month;

/** Reads "Jan 2024 – Present" as a span of time. A lone year fills its twelve months. */
export function spanOf(dates: string, now: Date): Span | null {
  const span = findDates(dates).find(({ start }) => start) ?? findDates(dates).at(-1);
  if (!span) return null;
  const today = months(now.getFullYear(), now.getMonth());
  const start = span.start ?? span.end;
  if (!start) return null;
  const from = months(start.year, start.month ? start.month - 1 : 0);
  const to = span.current ? Math.max(today, from) : span.end ? months(span.end.year, span.end.month ? span.end.month - 1 : 11) : from;
  return to >= from && to - from < 12 * 70 ? { from, to, isCurrent: span.current } : null;
}

const yearOf = (span: Span | null) => (span ? Math.floor(span.to / 12) : null);

/** Two letters for the small icon. Works for any alphabet. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
  const first = (word: string) => word.match(/[\p{L}\p{N}]\p{M}*/u)?.[0] ?? "";
  if (!words.length) return "?";
  return (words.length > 1 ? first(words[0]) + first(words[words.length - 1]) : first(words[0])).toUpperCase();
}

/** Cuts at a word, never in the middle of one. */
function shorten(text: string, most: number): string {
  if (text.length <= most) return text;
  const cut = text.slice(0, most - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), most * 0.6)).replace(/[\s,;:.–—-]+$/, "")}…`;
}

/** "Next Bus" -> "next-bus". Letters outside a to z become nothing, because some servers trip over them. */
export function fileName(text: string, fallback: string): string {
  const plain = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z\d]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return plain.replace(/-+$/, "") || fallback;
}

/** Which file each picture gets. Used for the page and for the download, so both agree. */
export function pictureFiles(draft: Draft, extensions: Record<string, string> = {}): Map<string, string> {
  const files = new Map<string, string>();
  const taken = new Set<string>();
  const add = (picture: PictureRef | null, name: string) => {
    if (!picture || files.has(picture.id)) return;
    let free = name;
    for (let number = 2; taken.has(free); number++) free = `${name}-${number}`;
    taken.add(free);
    files.set(picture.id, `images/${free}.${extensions[picture.id] ?? "webp"}`);
  };
  add(draft.photo, `photo-of-${fileName(draft.name, "me")}`);
  draft.projects.forEach((project, index) => add(project.picture, fileName(project.title, `project-${index + 1}`)));
  return files;
}

export function viewOf(draft: Draft, now: Date, files = pictureFiles(draft)): SiteView {
  const pictureOf = (picture: PictureRef | null, name: string): SitePicture | null => {
    const src = picture && files.get(picture.id);
    return picture && src ? { src, width: picture.width, height: picture.height, alt: line(picture.alt) || name } : null;
  };
  const name = line(draft.name) || "Your name";
  const role = line(draft.role);
  const intro = line(draft.intro);
  const about = paragraphs(draft.about);

  const projects = draft.projects.map((project): SiteProject => {
    const title = line(project.title);
    return {
      title: title || "Untitled project",
      summary: paragraphs(project.summary),
      result: line(project.result),
      tags: list(project.tags),
      link: linkTo(project.link),
      code: linkTo(project.code),
      date: line(project.date),
      year: yearOf(spanOf(project.date, now)),
      picture: pictureOf(project.picture, `Picture of ${title || "the project"}`),
    };
  });
  const work = draft.work.map((job): SiteWork => {
    const span = spanOf(job.dates, now);
    return { role: line(job.role), company: line(job.company), place: line(job.place), dates: line(job.dates), points: lines(job.points), year: yearOf(span), span };
  });
  const education = draft.education.map((degree): SiteEducation => {
    const span = spanOf(degree.dates, now);
    return { degree: line(degree.degree), school: line(degree.school), dates: line(degree.dates), note: line(degree.note), year: yearOf(span), span };
  });
  const email = emailLink(draft.email);
  const phone = phoneLink(draft.phone);
  const links = draft.links.flatMap(({ label, url }) => (url.trim() ? (EMAIL.test(url.trim()) ? emailLink(url) : linkTo(withScheme(url), label)) ?? [] : []));

  const view = {
    projects: projects.filter((project, index) => draft.projects[index].title.trim() || project.summary.length || project.picture),
    work: work.filter((job) => job.role || job.company || job.points.length),
    skills: draft.skills.map((group) => ({ name: line(group.name), items: list(group.items) })).filter((group) => group.items.length),
    education: education.filter((degree) => degree.degree || degree.school),
    awards: draft.awards.map((award) => ({ title: line(award.title), note: line(award.note), date: line(award.date) })).filter((award) => award.title),
    writing: draft.writing.map((text) => ({ title: line(text.title), note: line(text.note), link: linkTo(text.link) })).filter((text) => text.title),
    more: { title: line(draft.more.title) || "And also", text: paragraphs(draft.more.text).length > 1 ? paragraphs(draft.more.text) : lines(draft.more.text) },
  };
  const isFilled: Record<SectionId, boolean> = {
    about: about.length > 0,
    projects: view.projects.length > 0,
    work: view.work.length > 0,
    skills: view.skills.length > 0,
    education: view.education.length > 0,
    awards: view.awards.length > 0,
    writing: view.writing.length > 0,
    more: view.more.text.length > 0,
  };
  return {
    ...view,
    name,
    initials: initialsOf(name),
    role,
    place: line(draft.place),
    intro,
    about,
    photo: pictureOf(draft.photo, `Photo of ${name}`),
    email,
    phone,
    links,
    contact: [email, phone, ...links].filter((link) => link !== null),
    sections: draft.order.filter((section) => isFilled[section] && !draft.hidden.includes(section)),
    title: role ? `${name} | ${role}` : name,
    description: shorten(intro || about[0] || (role ? `${name}. ${role}.` : `The website of ${name}.`), 160),
    address: safeUrl(draft.address),
    credit: draft.credit,
  };
}
