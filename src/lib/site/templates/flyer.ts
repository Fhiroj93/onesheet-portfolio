import { isRightToLeft, piecesOf } from "../../press/setting";
import type { SectionId } from "../../draft/types";
import type { Design } from "../design";
import { emWidth, measure } from "../fit";
import { html, type Html } from "../html";
import { credit, link, nameOf, paragraphs, picture, place, projectLinks, sectionLinks, tagList, themeButton } from "../parts";
import type { SiteView } from "../view";
import styles from "./flyer.css?raw";

/** A flyer from a notice board: every letter of the name is cut out of paper, and the contact hangs in strips to tear off. */

const AROUND = 0.2;
const STRIPS = 14;

/** Each letter gets its own piece of paper. Screen readers get the name as one text. */
function cutName(name: string): Html {
  const words = name.split(/\s+/).filter(Boolean);
  const width = (word: string) => piecesOf(word).reduce((sum, piece) => sum + emWidth(piece, "gasoek") + AROUND, 0);
  return html`<h1 ${measure(words.map(width), 0.3, 12.5)}><span class="hide">${name}</span><span class="cuts" aria-hidden="true"${isRightToLeft(name) ? html` dir="rtl"` : ""}>${words.map((word) => html`<span class="word">${piecesOf(word).map((piece) => html`<i>${piece}</i>`)}</span>`)}</span></h1>`;
}

function content(view: SiteView, section: SectionId): Html {
  switch (section) {
    case "about":
      return html`<div class="about">${view.photo && html`<figure class="photo">${picture(view.photo)}</figure>`}<div class="cut words">${paragraphs(view.about)}</div></div>`;
    case "projects":
      return html`<div class="projects">${view.projects.map(
        (project) => html`
<article>${project.picture && html`<figure>${picture(project.picture)}</figure>`}<div class="cut">
<h3 dir="auto">${project.title}</h3>
${paragraphs(project.summary)}
${project.result && html`<p class="result" dir="auto">${project.result}</p>`}
${tagList(project.tags)}
${projectLinks(project)}
</div></article>`,
      )}</div>`;
    case "work":
    case "education": {
      const items =
        section === "work"
          ? view.work.map((job) => ({ title: job.role || job.company, sub: job.role ? place(job.company, job.place) : job.place, dates: job.dates, points: job.points }))
          : view.education.map((item) => ({ title: item.degree || item.school, sub: item.degree ? item.school : "", dates: item.dates, points: item.note ? [item.note] : [] }));
      return html`<ol class="string">${items.map(
        (item) => html`
<li><div class="cut">${item.dates && html`<p class="dates">${item.dates}</p>`}<h3 dir="auto">${item.title}</h3>${item.sub && html`<p dir="auto">${item.sub}</p>`}${item.points.length > 0 && html`<ul>${item.points.map((point) => html`<li dir="auto">${point}</li>`)}</ul>`}</div></li>`,
      )}</ol>`;
    }
    case "skills":
      return html`<div class="skills">${view.skills.map((group) => html`<div>${group.name && html`<h3 dir="auto">${group.name}</h3>`}<ul class="scraps">${group.items.map((item) => html`<li dir="auto">${item}</li>`)}</ul></div>`)}</div>`;
    case "awards":
      return html`<ul class="cards">${view.awards.map((award) => html`<li class="cut"><h3 dir="auto">${award.title}</h3><p dir="auto">${place(award.note, award.date)}</p></li>`)}</ul>`;
    case "writing":
      return html`<ul class="cards">${view.writing.map((text) => html`<li class="cut"><h3 dir="auto">${text.link ? link(text.link, text.title) : text.title}</h3>${text.note && html`<p dir="auto">${text.note}</p>`}</li>`)}</ul>`;
    default:
      return html`<div class="cut words">${paragraphs(view.more.text)}</div>`;
  }
}

function body(view: SiteView, { hasBothThemes }: { hasBothThemes: boolean }): Html {
  const [first, ...others] = view.contact;
  return html`
<header id="top" class="page">
<div class="folio"><p>${view.place}</p>${sectionLinks(view)}${themeButton(hasBothThemes)}</div>
${cutName(view.name)}
${(view.role || view.intro) && html`<div class="hello">${view.role && html`<p class="role" dir="auto">${view.role}</p>`}${view.intro && html`<p class="intro" dir="auto">${view.intro}</p>`}</div>`}
${view.photo && !view.sections.includes("about") && html`<figure class="photo">${picture(view.photo)}</figure>`}
</header>
<main id="main" class="page">${view.sections.map(
    (section) => html`
<section id="${section}"><h2>${nameOf(view, section)}</h2>${content(view, section)}</section>`,
  )}
</main>
<footer>
${
  first &&
  html`<section id="contact"><div class="page"><h2>Contact</h2>
<p class="email" style="--line:${(emWidth(first.text, "gasoek") * 1.03).toFixed(3)}">${link(first, first.text)}</p>
${others.length > 0 && html`<ul>${others.map((item) => html`<li>${link(item, item.href.startsWith("tel:") ? item.text : item.label)}</li>`)}</ul>`}
</div>
<a class="strips" href="${first.href}" aria-hidden="true" tabindex="-1">${Array.from({ length: STRIPS }, () => html`<span><b>${view.name}</b> ${first.text}</span>`)}</a>
</section>`
}
<div class="end page"><p>${view.name}</p>${credit(view)}<p><a href="#top">Back to the top</a></p></div>
</footer>`;
}

export const flyer: Design = {
  id: "flyer",
  name: "Flyer",
  look: "Letters cut from paper, with strips to tear off",
  suits: "Good when people should smile and remember you.",
  faces: [
    { file: "gasoek-one.woff2", family: "Gasoek One", weight: "400", by: "Copyright 2022 The Gasoek Project Authors (https://github.com/JAMO-TYPEFACE/Gasoek)" },
    { file: "gabarito.woff2", family: "Gabarito", weight: "400 900", by: "Copyright 2023 The Gabarito Project Authors (https://github.com/naipefoundry/gabarito)" },
  ],
  colours: [
    { id: "market", name: "Market", values: { paper: ["#ffb000", "#23101a"], ink: ["#23101a", "#ffc64a"], black: ["#23101a", "#23101a"], a: ["#ffffff", "#f4eef1"], b: ["#ff7aa8", "#f0709d"], c: ["#0a7350", "#0c7d58"], on: ["#ffffff", "#ffffff"] } },
    { id: "sea", name: "Sea", values: { paper: ["#8fd6f7", "#0a1c36"], ink: ["#0a1c36", "#9cdcfa"], black: ["#0a1c36", "#0a1c36"], a: ["#ffffff", "#edf4f8"], b: ["#ffd338", "#ffd338"], c: ["#c9301a", "#cf3821"], on: ["#ffffff", "#ffffff"] } },
    { id: "photocopy", name: "Photocopy", values: { paper: ["#d4d4d0", "#171717"], ink: ["#121212", "#e6e6e2"], black: ["#121212", "#121212"], a: ["#ffffff", "#efefec"], b: ["#ff5a3c", "#ff5a3c"], c: ["#2b2b2b", "#454545"], on: ["#ffffff", "#ffffff"] } },
  ],
  styles,
  body,
};
