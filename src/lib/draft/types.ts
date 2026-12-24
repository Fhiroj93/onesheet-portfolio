/** Everything a visitor can put on their site. It is plain data, so it can be saved, opened again and tested. */

export const SECTIONS = ["about", "projects", "work", "skills", "education", "awards", "writing", "more"] as const;
export type SectionId = (typeof SECTIONS)[number];

export const SECTION_NAMES: Record<SectionId, string> = {
  about: "About",
  projects: "Projects",
  work: "Experience",
  skills: "Skills",
  education: "Education",
  awards: "Awards and certificates",
  writing: "Writing and talks",
  more: "Something else",
};

/** A picture lives in the image store of this browser. The draft only knows its name and size. */
export interface PictureRef {
  id: string;
  width: number;
  height: number;
  /** What the picture shows, for people who cannot see it. */
  alt: string;
}

export interface Work {
  id: string;
  role: string;
  company: string;
  place: string;
  /** As written by the visitor: "Jan 2024 – Present". The timeline reads the years out of it. */
  dates: string;
  /** One thing they did on each line. */
  points: string;
}

export interface Project {
  id: string;
  title: string;
  /** What it is and what they did. */
  summary: string;
  /** What came out of it, in one line. */
  result: string;
  /** Separated by commas. */
  tags: string;
  link: string;
  code: string;
  date: string;
  picture: PictureRef | null;
}

export interface SkillGroup {
  id: string;
  name: string;
  /** Separated by commas. */
  items: string;
}

export interface Education {
  id: string;
  degree: string;
  school: string;
  dates: string;
  note: string;
}

export interface Award {
  id: string;
  title: string;
  note: string;
  date: string;
}

export interface Writing {
  id: string;
  title: string;
  link: string;
  note: string;
}

export interface ContactLink {
  id: string;
  label: string;
  url: string;
}

export const TEMPLATE_IDS = ["broadsheet", "timetable", "ledger", "flyer"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];
/** "both" follows the device of the reader and gives them a switch. */
export type Mode = "both" | "light" | "dark";

export interface Design {
  template: TemplateId;
  /** The name of one of the colour pairs of the template. */
  colours: string;
  mode: Mode;
}

export interface Draft {
  version: 1;
  name: string;
  role: string;
  place: string;
  intro: string;
  photo: PictureRef | null;
  about: string;
  projects: Project[];
  work: Work[];
  skills: SkillGroup[];
  education: Education[];
  awards: Award[];
  writing: Writing[];
  more: { title: string; text: string };
  email: string;
  phone: string;
  links: ContactLink[];
  order: SectionId[];
  hidden: SectionId[];
  design: Design;
  /** The address of the finished site, if it is known. Link previews need it. */
  address: string;
  /** A small "made with" line. Off unless the visitor wants it. */
  credit: boolean;
  /** True while the texts are still those of our invented person. */
  isSample: boolean;
}

/** The parts of a draft that are lists of entries. */
export type ListId = "projects" | "work" | "skills" | "education" | "awards" | "writing" | "links";
export type EntryOf<L extends ListId> = Draft[L][number];
