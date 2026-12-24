import { SECTION_NAMES, type SectionId } from "../draft/types";
import { html, type Html } from "./html";
import type { SiteLink, SitePicture, SiteView } from "./view";

/** Pieces that all designs share. They carry no looks, only correct HTML. */

export const nameOf = (view: SiteView, section: SectionId) => (section === "more" ? view.more.title : SECTION_NAMES[section]);

export const link = ({ href }: SiteLink, text: string | Html, className?: string) => html`<a href="${href}"${className ? html` class="${className}"` : ""}>${text}</a>`;

/** The first picture on the page loads at once, all others when they come near. */
export const picture = ({ src, width, height, alt }: SitePicture, isFirst = false) => html`<img src="${src}" width="${width}" height="${height}" alt="${alt}"${isFirst ? "" : html` loading="lazy" decoding="async"`}>`;

export const paragraphs = (texts: string[]) => texts.map((text) => html`<p dir="auto">${text}</p>`);

export const tagList = (tags: string[]) => (tags.length ? html`<ul class="tags" aria-label="Made with">${tags.map((tag) => html`<li>${tag}</li>`)}</ul>` : "");

export function projectLinks(project: { title: string; link: SiteLink | null; code: SiteLink | null }, mark: Html | string = ""): Html | string {
  if (!project.link && !project.code) return "";
  // The title is read out as well, because four links that all say "Open" help nobody.
  return html`<p class="links">${project.link && link(project.link, html`Open<span class="hide"> ${project.title}</span>${mark}`)} ${project.code && link(project.code, html`Code<span class="hide"> of ${project.title}</span>${mark}`)}</p>`;
}

export const sectionLinks = (view: SiteView) => html`<nav aria-label="On this page">${view.sections.map((section) => html`<a href="#${section}">${section === "awards" ? "Awards" : section === "writing" ? "Writing" : nameOf(view, section)}</a>`)}${view.contact.length ? html`<a href="#contact">Contact</a>` : ""}</nav>`;

/** Shown by the script, because without it the button could do nothing. */
export const themeButton = (hasBoth: boolean) => (hasBoth ? html`<button type="button" class="theme" data-theme-button hidden>Dark</button>` : "");

export const credit = (view: SiteView) => (view.credit ? html`<p class="credit">Made with <a href="https://onesheet-portfolio.vercel.app">Onesheet</a></p>` : "");

export const place = (...parts: string[]) => parts.filter(Boolean).join(", ");
