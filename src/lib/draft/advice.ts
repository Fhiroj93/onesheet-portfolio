import type { Draft, SectionId } from "./types";

/** Friendly hints about what is still missing. They never stop anybody from publishing. */

export interface Hint {
  /** Where to fix it. "top" is the part with the name, "contact" the part at the end. */
  where: SectionId | "top" | "contact";
  /** The entry it is about, if there is one. */
  entry?: string;
  text: string;
}

/** A blank that a person or the AI left to fill in: "[number]", "[your city]". */
export const BLANK = /\[[^\][]{1,60}\]/;
const OBJECTIVE = /^(?:to\s+(?:obtain|secure|work|get|seek|be|achieve|build a career)|seeking|looking for|aspiring to)\b/i;
const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const quote = (text: string) => `“${text.trim().slice(0, 40)}${text.trim().length > 40 ? "…" : ""}”`;

export function advise(draft: Draft): Hint[] {
  const hints: Hint[] = [];
  const add = (where: Hint["where"], text: string, entry?: string) => hints.push({ where, text, ...(entry ? { entry } : {}) });
  const isShown = (section: SectionId) => !draft.hidden.includes(section);

  if (!draft.name.trim()) add("top", "Your name is missing. It is the biggest word on the page.");
  if (!draft.role.trim()) add("top", "Say what you do in two or three words, for example “Frontend developer” or “Civil engineering student”.");
  if (!draft.intro.trim()) add("top", "One sentence under your name helps people decide to read on. What do you make, and for whom?");
  else if (words(draft.intro) > 40) add("top", "The sentence under your name is long. Move half of it to About.");
  if (draft.photo && !draft.photo.alt.trim()) add("top", "Describe your photo in a few words for people who cannot see it.");

  if (!draft.email.trim() && !draft.phone.trim() && !draft.links.some((link) => link.url.trim())) add("contact", "Nobody can reach you yet. Add an email address or one link.");
  else if (!draft.email.trim()) add("contact", "An email address is the easiest way for a stranger to write to you.");
  if (draft.phone.trim()) add("contact", "Your phone number will be public, and programs collect such numbers. Leave it out if an email address is enough.");

  if (isShown("about")) {
    if (OBJECTIVE.test(draft.about.trim())) add("about", "This says what you want from a company. Start with what you can already do.");
    if (words(draft.about) > 180) add("about", "Most people stop reading after about 120 words. Keep the best part.");
    if (draft.about.trim() && draft.about.trim() === draft.intro.trim()) add("about", "This is the same text as the line under your name.");
  }

  if (isShown("projects")) {
    if (!draft.projects.length) add("projects", "Projects are what people look at first. One small finished thing is enough. A college project counts.");
    for (const project of draft.projects) {
      const name = project.title.trim() ? quote(project.title) : "This project";
      if (!project.title.trim()) add("projects", "This project has no name yet.", project.id);
      else if (!project.summary.trim()) add("projects", `${name} has no description. What does it do, and what was your part?`, project.id);
      else if (!project.result.trim()) add("projects", `${name} has no result. What works now, or who uses it?`, project.id);
      if (project.picture && !project.picture.alt.trim()) add("projects", `Describe the picture of ${name} for people who cannot see it.`, project.id);
    }
  }
  if (isShown("work")) {
    for (const job of draft.work) {
      const name = job.role.trim() || job.company.trim() ? quote(job.role || job.company) : "This job";
      if (!job.dates.trim()) add("work", `${name} has no dates, so it cannot stand on the timeline.`, job.id);
      else if (!job.points.trim()) add("work", `Write one or two lines about what you did as ${name}.`, job.id);
    }
  }
  if (isShown("skills") && draft.skills.flatMap((group) => group.items.split(",")).length > 30) add("skills", "That is a long list. People trust ten skills more than thirty.");

  const texts: [Hint["where"], string, string?][] = [
    ["top", `${draft.role} ${draft.intro}`],
    ["about", draft.about],
    ["more", draft.more.text],
    ...draft.projects.map((project): [Hint["where"], string, string] => ["projects", `${project.summary} ${project.result}`, project.id]),
    ...draft.work.map((job): [Hint["where"], string, string] => ["work", job.points, job.id]),
  ];
  for (const [where, text, entry] of texts) {
    const blank = text.match(BLANK)?.[0];
    if (blank) add(where, `There is still a blank to fill in: ${blank}`, entry);
  }
  return hints;
}

/** True when there is nothing to lose: nobody typed anything yet. */
export function isEmpty(draft: Draft): boolean {
  const texts = [draft.name, draft.role, draft.place, draft.intro, draft.about, draft.email, draft.phone, draft.more.text];
  const lists = [draft.projects, draft.work, draft.skills, draft.education, draft.awards, draft.writing, draft.links];
  return texts.every((text) => !text.trim()) && lists.every((list) => !list.length) && !draft.photo;
}
