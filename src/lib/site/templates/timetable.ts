import type { SectionId } from "../../draft/types";
import type { Design } from "../design";
import { emWidth, fit } from "../fit";
import { html, type Html } from "../html";
import { credit, link, nameOf, paragraphs, picture, place, projectLinks, sectionLinks, tagList, themeButton } from "../parts";
import type { SitePicture, SiteView, Span } from "../view";
import styles from "./timetable.css?raw";

/** Signs and timetables: two colours, straight lines, and the year of everything in very large numbers. */

const TIGHT = -0.05;
const arrow = html`<svg class="arrow" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M2 10.4h15.1l-6-6L13.4 2 23 12l-9.6 10-2.3-2.4 6-6H2z"/></svg>`;

/** "2026", "2021–23" or "Now". */
export function bigYear(span: Span | null, dates: string): string {
  if (!span) return "";
  if (span.isCurrent) return "Now";
  const [from, to] = [Math.floor(span.from / 12), Math.floor(span.to / 12)];
  if (from === to || !dates.includes(String(from))) return String(to);
  return `${from}–${String(to).slice(from - (from % 100) === to - (to % 100) ? 2 : 0)}`;
}

interface Row {
  big: string;
  /** The exact dates, when the big year does not say everything. */
  small: string;
  what: Html;
  picture?: SitePicture | null;
}

const rows = (items: Row[]) => html`<ol class="rows">${items.map(
  (item) => html`
<li class="row"><p class="when">${item.big && html`<b>${item.big}</b>`}${item.small && item.small !== item.big && html` <span>${item.small}</span>`}</p>
<div class="what">${item.what}${item.picture && html`<figure>${picture(item.picture)}</figure>`}</div></li>`,
)}</ol>`;

function content(view: SiteView, section: SectionId): Html {
  switch (section) {
    case "about":
      return html`<div class="rows"><div class="row"><div class="when">${view.photo && html`<figure>${picture(view.photo)}</figure>`}</div><div class="what big">${paragraphs(view.about)}</div></div></div>`;
    case "projects":
      return rows(
        view.projects.map((project) => ({
          big: project.year ? String(project.year) : "",
          small: project.year ? "" : project.date,
          picture: project.picture,
          what: html`<h3 dir="auto">${project.title}</h3><div class="text">${paragraphs(project.summary)}${project.result && html`<p class="result" dir="auto">${project.result}</p>`}${tagList(project.tags)}${projectLinks(project, arrow)}</div>`,
        })),
      );
    case "work":
      return rows(
        view.work.map((job) => ({
          big: bigYear(job.span, job.dates),
          small: job.dates,
          what: html`<h3 dir="auto">${job.role || job.company}</h3><div class="text">${job.role && html`<p class="result" dir="auto">${place(job.company, job.place)}</p>`}${job.points.length > 0 && html`<ul class="points">${job.points.map((point) => html`<li dir="auto">${point}</li>`)}</ul>`}</div>`,
        })),
      );
    case "education":
      return rows(
        view.education.map((item) => ({
          big: bigYear(item.span, item.dates),
          small: item.dates,
          what: html`<h3 dir="auto">${item.degree || item.school}</h3><div class="text">${item.degree && item.school && html`<p class="result" dir="auto">${item.school}</p>`}${item.note && html`<p dir="auto">${item.note}</p>`}</div>`,
        })),
      );
    case "skills":
      return html`<dl class="rows">${view.skills.map((group) => html`<div class="row"><dt class="when" dir="auto">${group.name || "Skills"}</dt><dd class="what huge" dir="auto">${group.items.join(", ")}</dd></div>`)}</dl>`;
    case "awards":
      return rows(view.awards.map((award) => ({ big: award.date, small: "", what: html`<h3 dir="auto">${award.title}</h3>${award.note && html`<div class="text"><p dir="auto">${award.note}</p></div>`}` })));
    case "writing":
      return html`<ul class="rows">${view.writing.map((text) => html`<li class="row"><div class="when"></div><div class="what"><h3 dir="auto">${text.link ? link(text.link, html`${text.title} ${arrow}`) : text.title}</h3>${text.note && html`<div class="text"><p dir="auto">${text.note}</p></div>`}</div></li>`)}</ul>`;
    default:
      return html`<div class="rows"><div class="row"><div class="when"></div><div class="what big">${paragraphs(view.more.text)}</div></div></div>`;
  }
}

function body(view: SiteView, { hasBothThemes }: { hasBothThemes: boolean }): Html {
  const others = view.contact.filter((item) => item !== view.email);
  return html`
<header id="top">
<div class="sign"><p>${view.place}</p>${sectionLinks(view)}${themeButton(hasBothThemes)}</div>
<div class="name"><h1 ${fit(view.name, "archivo", { tracking: TIGHT, most: 11 })} dir="auto">${view.name}</h1></div>
${(view.role || view.intro) && html`<div class="facts"><p class="role" dir="auto">${view.role}</p>${view.intro && html`<p class="intro" dir="auto">${view.intro}</p>`}</div>`}
</header>
<main id="main">${view.sections.map(
    (section) => html`
<section id="${section}" class="block"><h2>${nameOf(view, section)}</h2>${content(view, section)}</section>`,
  )}
${view.photo && !view.sections.includes("about") && html`<figure class="alone">${picture(view.photo)}</figure>`}
</main>
<footer>
${view.contact.length > 0 && html`<section id="contact"><h2>Contact</h2>
${view.email && html`<p class="email" style="--line:${(emWidth(view.email.text, "archivo", TIGHT) * 1.03).toFixed(3)}">${link(view.email, view.email.text)}</p>`}
${others.length > 0 && html`<ul>${others.map((item) => html`<li>${link(item, html`<span>${item.href.startsWith("tel:") ? item.text : item.label}</span>${arrow}`)}</li>`)}</ul>`}
</section>`}
<div class="end"><p>${view.name}</p>${credit(view)}<p><a href="#top">Back to the top</a></p></div>
</footer>`;
}

export const timetable: Design = {
  id: "timetable",
  name: "Timetable",
  look: "A station sign with very large years",
  suits: "Good when your path and dates speak for you.",
  faces: [{ file: "archivo.woff2", family: "Archivo", weight: "400 900", by: "Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo)" }],
  colours: [
    { id: "signal", name: "Signal yellow", values: { paper: ["#ffd400", "#0d0d0b"], ink: ["#0d0d0b", "#ffd400"], plate: ["#ffd400", "#ffd400"] } },
    { id: "platform", name: "Platform blue", values: { paper: ["#1238d1", "#070b1c"], ink: ["#ffffff", "#a9beff"], plate: ["#a9beff", "#a9beff"] } },
    { id: "mint", name: "Mint", values: { paper: ["#9ff0cd", "#06231a"], ink: ["#06231a", "#9ff0cd"], plate: ["#9ff0cd", "#9ff0cd"] } },
  ],
  styles,
  body,
};
