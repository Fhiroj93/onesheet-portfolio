import type { SectionId } from "../../draft/types";
import type { Design } from "../design";
import { emWidth, fit } from "../fit";
import { html, type Html } from "../html";
import { credit, link, nameOf, paragraphs, picture, place, projectLinks, sectionLinks, themeButton } from "../parts";
import filter from "../parts/filter.js?raw";
import type { SiteView, Span } from "../view";
import styles from "./ledger.css?raw";

/** A long computer printout on striped paper with holes at both edges. Projects are a table, time is drawn to scale. */

/** Tags that at least two projects share. Fewer than two such tags are not worth a row of buttons. */
export function sharedTags(view: SiteView): [tag: string, count: number][] {
  const counts = new Map<string, number>();
  for (const { tags } of view.projects) for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  const shared = [...counts].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]);
  return shared.length > 1 ? shared.slice(0, 8) : [];
}

function projects(view: SiteView): Html {
  const hasYears = view.projects.some((project) => project.date);
  const hasTags = view.projects.some((project) => project.tags.length);
  const hasPictures = view.projects.some((project) => project.picture);
  const shared = sharedTags(view);
  return html`${
    shared.length > 0 &&
    html`<div class="filter" role="group" aria-label="Show projects made with" data-filter hidden>
<button type="button" aria-pressed="true" data-tag="">All ${view.projects.length}</button>${shared.map(([tag, count]) => html`<button type="button" aria-pressed="false" data-tag="${tag}">${tag} ${count}</button>`)}
</div>`
  }
<table>
<thead><tr>${hasYears && html`<th scope="col">Year</th>`}<th scope="col">Project</th><th scope="col">What it is</th>${hasTags && html`<th scope="col">Made with</th>`}${hasPictures && html`<th scope="col">Picture</th>`}</tr></thead>
<tbody>${view.projects.map(
    (project) => html`
<tr data-tags="${project.tags.join("|")}">${hasYears && html`<td class="year">${project.date}</td>`}<th scope="row"><span dir="auto">${project.title}</span>${projectLinks(project)}</th><td>${paragraphs(project.summary)}${project.result && html`<p class="result" dir="auto">${project.result}</p>`}</td>${hasTags && html`<td class="made">${project.tags.join(", ")}</td>`}${hasPictures && html`<td class="shot">${project.picture && picture(project.picture)}</td>`}</tr>`,
  )}</tbody>
</table>`;
}

interface Scale {
  /** Months since year 0. */
  from: number;
  years: number[];
}

/** Work and education share one scale, so their bars can be compared. */
export function scaleOf(spans: (Span | null)[]): Scale | null {
  const known = spans.filter((span) => span !== null);
  if (!known.length) return null;
  const first = Math.floor(Math.min(...known.map((span) => span.from)) / 12);
  const last = Math.floor(Math.max(...known.map((span) => span.to)) / 12);
  return { from: first * 12, years: Array.from({ length: last - first + 1 }, (_, index) => first + index) };
}

function chart(items: { title: string; place: string; dates: string; span: Span | null; more: Html | string }[], scale: Scale | null): Html {
  const share = (months: number) => (scale ? (months / (scale.years.length * 12)) * 100 : 0);
  // With many years only every second, fifth or tenth one is written, so the numbers never touch.
  const step = !scale || scale.years.length <= 8 ? 1 : scale.years.length <= 16 ? 2 : scale.years.length <= 40 ? 5 : 10;
  return html`
${scale && html`<div class="axis" aria-hidden="true"><div style="--years:${scale.years.length}">${scale.years.map((year, index) => (index % step ? "" : html`<span style="--at:${share(index * 12).toFixed(2)}%">${year}</span>`))}</div></div>`}
<ol class="chart">${items.map(({ title, place, dates, span, more }) => {
    const from = scale && span ? share(span.from - scale.from) : 0;
    const to = scale && span ? share(span.to + 1 - scale.from) : 0;
    return html`
<li><div class="entry"><h3 dir="auto">${title}</h3>${place && html`<p dir="auto">${place}</p>`}${more}</div>
<div class="time" style="--years:${scale?.years.length ?? 1}"><p${from > 55 ? html` class="right" style="--at:${(100 - to).toFixed(2)}%"` : html` style="--at:${from.toFixed(2)}%"`}>${dates}</p>${span && html`<span class="bar" style="--at:${from.toFixed(2)}%;--long:${(to - from).toFixed(2)}%"></span>`}</div></li>`;
  })}</ol>`;
}

function content(view: SiteView, section: SectionId, scale: Scale | null): Html {
  switch (section) {
    case "projects":
      return projects(view);
    case "work":
      return chart(
        view.work.map((job) => ({ title: job.role || job.company, place: job.role ? place(job.company, job.place) : job.place, dates: job.dates, span: job.span, more: job.points.length ? html`<ul>${job.points.map((point) => html`<li dir="auto">${point}</li>`)}</ul>` : "" })),
        scale,
      );
    case "education":
      return chart(
        view.education.map((item) => ({ title: item.degree || item.school, place: item.degree ? item.school : "", dates: item.dates, span: item.span, more: item.note ? html`<p dir="auto">${item.note}</p>` : "" })),
        scale,
      );
    case "skills":
      return html`<dl class="list">${view.skills.map((group) => html`<div><dt dir="auto">${group.name || "Skills"}</dt><dd dir="auto">${group.items.join(", ")}</dd><dd class="count" aria-hidden="true">${group.items.length}</dd></div>`)}</dl>`;
    case "awards":
      return html`<ul class="list">${view.awards.map((award) => html`<li><h3 dir="auto">${award.title}</h3><p dir="auto">${award.note}</p><p class="count">${award.date}</p></li>`)}</ul>`;
    case "writing":
      return html`<ul class="list">${view.writing.map((text) => html`<li><h3 dir="auto">${text.link ? link(text.link, text.title) : text.title}</h3><p dir="auto">${text.note}</p></li>`)}</ul>`;
    case "about":
      return html`<div class="about">${view.photo && picture(view.photo)}<div>${paragraphs(view.about)}</div></div>`;
    default:
      return html`<div class="about"><div>${paragraphs(view.more.text)}</div></div>`;
  }
}

function totals(view: SiteView): Html | string {
  const shown = (section: SectionId, count: number, one: string, many: string): [string, number][] => (view.sections.includes(section) && count ? [[count === 1 ? one : many, count]] : []);
  const sums = [
    ...shown("projects", view.projects.length, "project", "projects"),
    ...shown("work", view.work.length, "job", "jobs"),
    ...shown("skills", new Set(view.skills.flatMap((group) => group.items)).size, "skill", "skills"),
    ...shown("awards", view.awards.length, "award or certificate", "awards and certificates"),
  ];
  return sums.length > 1 ? html`<dl class="totals">${sums.map(([name, count]) => html`<div><dt>${name}</dt><dd>${count}</dd></div>`)}</dl>` : "";
}

function body(view: SiteView, { hasBothThemes }: { hasBothThemes: boolean }): Html {
  const shows = (section: SectionId) => view.sections.includes(section);
  const scale = scaleOf([...(shows("work") ? view.work : []), ...(shows("education") ? view.education : [])].map((item) => item.span));
  const others = view.contact.filter((item) => item !== view.email);
  return html`
<div class="printout">
<header id="top">
<div class="folio"><p>${view.place}</p>${sectionLinks(view)}${themeButton(hasBothThemes)}</div>
<div class="name"><h1 ${fit(view.name, "sofia")} dir="auto">${view.name}</h1></div>
${(view.role || view.intro) && html`<div class="lines">${view.role && html`<p class="role" dir="auto">${view.role}</p>`}${view.intro && html`<p dir="auto">${view.intro}</p>`}</div>`}
${view.photo && !shows("about") && html`<div class="about">${picture(view.photo)}</div>`}
</header>
<main id="main">${view.sections.map(
    (section) => html`
<section id="${section}"><h2>${nameOf(view, section)}</h2>${content(view, section, scale)}</section>`,
  )}
${totals(view)}
</main>
<footer>
${view.contact.length > 0 && html`<section id="contact"><h2>Contact</h2>
${view.email && html`<div class="name"><p class="email" style="--line:${(emWidth(view.email.text, "sofia") * 1.03).toFixed(3)}">${link(view.email, view.email.text)}</p></div>`}
${others.length > 0 && html`<ul class="list ways">${others.map((item) => html`<li><h3>${item.label}</h3><p>${link(item, item.text)}</p></li>`)}</ul>`}
</section>`}
<div class="folio"><p>${view.name}</p>${credit(view)}<p><a href="#top">Back to the top</a></p></div>
</footer>
</div>`;
}

export const ledger: Design = {
  id: "ledger",
  name: "Printout",
  look: "Striped computer paper with a table and a chart",
  suits: "Good for many projects, and for people who like data.",
  faces: [
    { file: "sofia-sans-extra-condensed.woff2", family: "Sofia Sans Extra Condensed", weight: "400 900", by: "Copyright 2019 The Sofia Sans Project Authors (https://github.com/lettersoup/Sofia-Sans)" },
    { file: "sofia-sans-semi-condensed.woff2", family: "Sofia Sans Semi Condensed", weight: "400 800", by: "Copyright 2019 The Sofia Sans Project Authors (https://github.com/lettersoup/Sofia-Sans)" },
  ],
  colours: [
    { id: "green", name: "Green stripes", values: { desk: ["#14452f", "#050a07"], paper: ["#fafdf8", "#0f1913"], band: ["#d9efda", "#16261c"], ink: ["#0c2a1b", "#cdebd5"], quiet: ["#3c5f4b", "#8fb59c"], mark: ["#c22a1c", "#ff8f7d"], bar: ["#14452f", "#7fd8a0"] } },
    { id: "blue", name: "Blue stripes", values: { desk: ["#1c3c96", "#04060d"], paper: ["#fbfcff", "#0e1322"], band: ["#d9e6fc", "#151d33"], ink: ["#0d1d4a", "#cfdcfb"], quiet: ["#41568d", "#93a6d6"], mark: ["#c4261d", "#ff9486"], bar: ["#1c3c96", "#8db0ff"] } },
    { id: "rose", name: "Rose stripes", values: { desk: ["#8c1c42", "#0c0407"], paper: ["#fffafb", "#1c0e13"], band: ["#fadbe3", "#2a141c"], ink: ["#3f0a1d", "#f8d3dd"], quiet: ["#7c4053", "#c993a3"], mark: ["#0d6a58", "#6fdcc4"], bar: ["#8c1c42", "#ff9bb5"] } },
  ],
  styles,
  script: filter,
  body,
};
