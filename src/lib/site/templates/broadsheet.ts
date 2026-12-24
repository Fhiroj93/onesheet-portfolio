import type { SectionId } from "../../draft/types";
import type { Design } from "../design";
import { emWidth, fit } from "../fit";
import { html, type Html } from "../html";
import { credit, link, nameOf, paragraphs, picture, place, projectLinks, sectionLinks, tagList, themeButton } from "../parts";
import type { SiteProject, SiteView, SiteWork } from "../view";
import styles from "./broadsheet.css?raw";

/** The front page of a newspaper: a name as wide as the page, one lead story, and everything else in columns. */

/** The skills stand beside a lead story with a picture when they and the text about the person are not longer than it. */
function hasSkillsBeside(view: SiteView): boolean {
  const lines = view.about.join(" ").length / 48 + view.skills.reduce((sum, group) => sum + 2.4 + group.items.join(", ").length / 48, 0);
  return view.sections.includes("skills") && !view.photo && !!view.projects[0]?.picture && lines < 24;
}

const size = (title: string) => (title.length <= 12 ? "short" : title.length <= 30 ? "medium" : "long");

const leadProject = (project: SiteProject) => html`
<article class="lead" id="projects">
<h2 class="${size(project.title)}" dir="auto">${project.title}</h2>
${project.picture && html`<figure>${picture(project.picture, true)}</figure>`}
<div class="lead-text">
<div>
${project.result && html`<p class="deck" dir="auto">${project.result}</p>`}
${tagList(project.tags)}
</div>
<div>
${paragraphs(project.summary)}
${projectLinks(project)}
</div>
</div>
</article>`;

const leadJob = (job: SiteWork) => html`
<article class="lead" id="work">
<h2 class="${size(job.role || job.company)}" dir="auto">${job.role || job.company}</h2>
<div class="lead-text">
<div><p class="deck" dir="auto">${job.role && place(job.company, job.place)}</p><p class="date">${job.dates}</p></div>
<div>${paragraphs(job.points)}</div>
</div>
</article>`;

const story = (project: SiteProject) => html`
<article class="story">
${project.picture && html`<figure>${picture(project.picture)}</figure>`}
<div>
<h3 dir="auto">${project.title}</h3>
${paragraphs(project.summary)}
${project.result && html`<p class="deck" dir="auto">${project.result}</p>`}
${tagList(project.tags)}
${projectLinks(project)}
</div>
</article>`;

const job = (item: SiteWork) => html`
<li><p class="date">${item.dates}</p>
<div><h3 dir="auto">${item.role || item.company}</h3>
${item.role && (item.company || item.place) && html`<p class="deck" dir="auto">${place(item.company, item.place)}</p>`}
${item.points.length > 0 && html`<ul class="points">${item.points.map((point) => html`<li dir="auto">${point}</li>`)}</ul>`}</div></li>`;

function column(view: SiteView, section: SectionId, jobs: SiteWork[]): Html {
  switch (section) {
    case "work":
      return html`<ol class="jobs">${jobs.map(job)}</ol>`;
    case "skills":
      return html`<dl class="skills">${view.skills.map((group) => html`<div><dt dir="auto">${group.name || "Skills"}</dt><dd dir="auto">${group.items.join(", ")}</dd></div>`)}</dl>`;
    case "education":
      return html`<ol class="jobs">${view.education.map((item) => html`<li><p class="date">${item.dates}</p><div><h3 dir="auto">${item.degree || item.school}</h3>${item.degree && item.school && html`<p class="deck" dir="auto">${item.school}</p>`}${item.note && html`<p dir="auto">${item.note}</p>`}</div></li>`)}</ol>`;
    case "awards":
      return html`<ul class="notes">${view.awards.map((item) => html`<li><h3 dir="auto">${item.title}</h3><p dir="auto">${place(item.note, item.date)}</p></li>`)}</ul>`;
    case "writing":
      return html`<ul class="notes">${view.writing.map((item) => html`<li><h3 dir="auto">${item.link ? link(item.link, item.title) : item.title}</h3>${item.note && html`<p dir="auto">${item.note}</p>`}</li>`)}</ul>`;
    default:
      return html`<div class="plain">${paragraphs(section === "about" ? view.about : view.more.text)}</div>`;
  }
}

/** Fills rows of three columns without holes. A long timeline gets two of them, and the last part of a row takes what is left. */
function spread(sections: SectionId[], view: SiteView, jobs: number): { section: SectionId; span: number }[] {
  const result: { section: SectionId; span: number }[] = [];
  let used = 0;
  for (const section of sections) {
    const wanted = section === "work" && (jobs > 1 || view.work.some((item) => item.points.length > 1)) ? 2 : 1;
    if (used + wanted > 3) {
      result[result.length - 1].span += 3 - used;
      used = 0;
    }
    result.push({ section, span: wanted });
    used = (used + wanted) % 3;
  }
  if (used) result[result.length - 1].span += 3 - used;
  return result;
}

function body(view: SiteView, { hasBothThemes }: { hasBothThemes: boolean }): Html {
  const leads = view.sections.find((section) => section === "projects" || section === "work");
  const hasAbout = view.sections.includes("about");
  const others = leads === "projects" ? view.projects.slice(1) : view.projects;
  const jobs = leads === "work" ? view.work.slice(1) : view.work;
  const isFull = leads === "projects" && hasSkillsBeside(view);
  const isLeft = (section: SectionId) => section !== "about" && !(section === "skills" && isFull) && !(section === "projects" && !others.length) && !(section === "work" && !jobs.length);
  const rest = view.sections.filter(isLeft);
  const at = rest.indexOf("projects");
  const before = at < 0 ? [] : rest.slice(0, at);
  const after = at < 0 ? rest : rest.slice(at + 1);
  const columns = (sections: SectionId[]) =>
    sections.length > 0 &&
    html`<div class="columns">${spread(sections, view, jobs.length).map(({ section, span }) => html`
<section class="span-${span}"${section === leads ? "" : html` id="${section}"`}><h2>${section === leads ? "More experience" : nameOf(view, section)}</h2>${column(view, section, jobs)}</section>`)}</div>`;

  const beside = (view.photo || hasAbout || isFull) && html`
<aside class="beside">
${view.photo && html`<figure>${picture(view.photo, true)}</figure>`}
${hasAbout && html`<section id="about"><h2>About</h2><div class="opening">${paragraphs(view.about)}</div></section>`}
${isFull && html`<section id="skills"><h2>Skills</h2>${column(view, "skills", [])}</section>`}
</aside>`;

  return html`
<header id="top" class="page">
<div class="folio"><p>${view.place}</p>${sectionLinks(view)}${themeButton(hasBothThemes)}</div>
<div class="masthead${/[gjpqyQçþ]/.test(view.name) ? " low" : ""}"><h1 ${fit(view.name, "caslon")} dir="auto">${view.name}</h1></div>
${(view.role || view.intro) && html`<div class="strap">${view.role && html`<p class="role" dir="auto">${view.role}</p>`}${view.intro && html`<p dir="auto">${view.intro}</p>`}</div>`}
</header>
<main id="main" class="page">
${(leads || beside) && html`<div class="front${leads && beside ? "" : " alone"}">
${leads === "projects" ? leadProject(view.projects[0]) : leads === "work" ? leadJob(view.work[0]) : ""}
${beside}
</div>`}
${columns(before)}
${at >= 0 && html`<section class="inside"${leads === "projects" ? "" : html` id="projects"`}><h2>${leads === "projects" ? "More projects" : "Projects"}</h2><div class="stories rest-${others.length % 3} ${others.length % 2 ? "odd" : "even"}">${others.map(story)}</div></section>`}
${columns(after)}
</main>
<footer class="page">
${view.contact.length > 0 && html`<section id="contact" class="classified"><h2>Contact</h2>
${view.email && html`<p class="email" style="--line:${(emWidth(view.email.text, "caslon") * 1.03).toFixed(3)}">${link(view.email, view.email.text)}</p>`}
${view.contact.length > (view.email ? 1 : 0) && html`<ul>${view.contact.filter((item) => item !== view.email).map((item) => html`<li>${link(item, item.href.startsWith("tel:") ? item.text : item.label)}</li>`)}</ul>`}
</section>`}
<div class="colophon"><p>${view.name}</p>${credit(view)}<p><a href="#top">Back to the top</a></p></div>
</footer>`;
}

export const broadsheet: Design = {
  id: "broadsheet",
  name: "Broadsheet",
  look: "The front page of a newspaper",
  suits: "Good when your projects have a story to tell.",
  faces: [
    { file: "libre-caslon-condensed.woff2", family: "Libre Caslon Condensed", weight: "400 700", by: "Copyright 2023 The Libre Caslon Condensed Project Authors (https://github.com/ertekinno/libre-caslon-condensed)" },
    { file: "libre-caslon-text.woff2", family: "Libre Caslon Text", weight: "400", by: "Copyright 2018 The Libre Caslon Text Project Authors (https://github.com/thundernixon/Libre-Caslon)" },
  ],
  colours: [
    { id: "morning", name: "Morning", values: { paper: ["#e7e8e4", "#141514"], ink: ["#121312", "#e7e8e4"], quiet: ["#4b4d49", "#a9aca5"], plate: ["#e7e8e4", "#c4c6c0"], spot: ["#a3151f", "#ff8b7d"] } },
    { id: "pink", name: "Pink", values: { paper: ["#f7c9c8", "#230d14"], ink: ["#200a12", "#f7c9c8"], quiet: ["#65323f", "#cf9ba0"], plate: ["#f7c9c8", "#d6a5a6"], spot: ["#1b2f86", "#a9bbff"] } },
    { id: "green", name: "Green", values: { paper: ["#c5dfc9", "#0c1c14"], ink: ["#0a1c13", "#c5dfc9"], quiet: ["#34533f", "#94b59c"], plate: ["#c5dfc9", "#a2bfa8"], spot: ["#93201a", "#ff9c86"] } },
  ],
  styles,
  body,
};
