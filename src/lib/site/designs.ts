import { TEMPLATE_IDS, type Design as Chosen, type TemplateId } from "../draft/types";
import type { Colours, Design } from "./design";
import { broadsheet } from "./templates/broadsheet";
import { flyer } from "./templates/flyer";
import { ledger } from "./templates/ledger";
import { timetable } from "./templates/timetable";

export const DESIGNS: Record<TemplateId, Design> = { broadsheet, timetable, ledger, flyer };
export const designList = TEMPLATE_IDS.map((id) => DESIGNS[id]);

export const coloursOf = ({ template, colours }: Pick<Chosen, "template" | "colours">): Colours => {
  const { colours: all } = DESIGNS[template];
  return all.find((item) => item.id === colours) ?? all[0];
};
