import { SECTIONS, type Draft, type EntryOf, type ListId } from "./types";

export const newId = () => Math.random().toString(36).slice(2, 10);

const BLANK: { [L in ListId]: Omit<EntryOf<L>, "id"> } = {
  projects: { title: "", summary: "", result: "", tags: "", link: "", code: "", date: "", picture: null },
  work: { role: "", company: "", place: "", dates: "", points: "" },
  skills: { name: "", items: "" },
  education: { degree: "", school: "", dates: "", note: "" },
  awards: { title: "", note: "", date: "" },
  writing: { title: "", link: "", note: "" },
  links: { label: "", url: "" },
};

/** A new entry for one of the lists, with whatever is known already. */
export function entry<L extends ListId>(list: L, known: Partial<EntryOf<L>> = {}): EntryOf<L> {
  return { id: newId(), ...BLANK[list], ...known } as EntryOf<L>;
}

export function emptyDraft(): Draft {
  return {
    version: 1,
    name: "",
    role: "",
    place: "",
    intro: "",
    photo: null,
    about: "",
    projects: [],
    work: [],
    skills: [],
    education: [],
    awards: [],
    writing: [],
    more: { title: "", text: "" },
    email: "",
    phone: "",
    links: [],
    order: [...SECTIONS],
    hidden: [],
    design: { template: "broadsheet", colours: "", mode: "both" },
    address: "",
    credit: false,
    isSample: false,
  };
}
