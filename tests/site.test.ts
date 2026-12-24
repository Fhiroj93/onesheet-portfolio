import { describe, expect, it } from "vitest";
import { emptyDraft, entry } from "../src/lib/draft/empty";
import { sampleDraft, SAMPLE_PICTURES } from "../src/lib/draft/sample";
import { TEMPLATE_IDS, type Draft } from "../src/lib/draft/types";
import { filesOf, oneFile, siteName, type Sources } from "../src/lib/site/bundle";
import { emWidth, fit } from "../src/lib/site/fit";
import { html, safeUrl } from "../src/lib/site/html";
import { pageOf } from "../src/lib/site/page";
import { frameOf, previewOf } from "../src/lib/site/preview";
import { scaleOf } from "../src/lib/site/templates/ledger";
import { bigYear } from "../src/lib/site/templates/timetable";
import { spanOf, viewOf } from "../src/lib/site/view";

const NOW = new Date("2026-12-24T10:00:00");
const EVIL = `"><script>alert(1)</script><img src=x onerror=alert(2)>' onmouseover='alert(3) \${7*7} </style></title>`;
const sources: Sources = {
  font: async () => new Uint8Array([1, 2, 3]),
  picture: async (id) => (SAMPLE_PICTURES[id] ? { data: new Uint8Array([4, 5]), type: "image/svg+xml" } : null),
  share: async () => new Uint8Array([6]),
};

/** Puts the same text into every field of a draft. */
function filledWith(text: string, address: string): Draft {
  return {
    ...emptyDraft(),
    name: text,
    role: text,
    place: text,
    intro: text,
    about: text,
    photo: { id: "sample-bus", width: 10, height: 10, alt: text },
    projects: [1, 2, 3, 4].map(() => entry("projects", { title: text, summary: text, result: text, tags: `${text}, Python`, date: text, link: address, code: address, picture: { id: "sample-kolam", width: 10, height: 10, alt: text } })),
    work: [entry("work", { role: text, company: text, place: text, dates: `2020 – 2024 ${text}`, points: `${text}\n${text}` })],
    skills: [entry("skills", { name: text, items: text })],
    education: [entry("education", { degree: text, school: text, dates: text, note: text })],
    awards: [entry("awards", { title: text, note: text, date: text })],
    writing: [entry("writing", { title: text, link: address, note: text })],
    more: { title: text, text },
    email: "me@example.com",
    phone: "+91 98765 43210",
    links: [entry("links", { label: text, url: address })],
    address,
  };
}

/** A small reader of tags. It follows the rules of HTML closely enough to notice a value that breaks out of its place. */
function tagsIn(page: string): { name: string; attributes: Map<string, string> }[] {
  const plain = page.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, "<$1>");
  return [...plain.matchAll(/<([a-z][a-z\d]*)((?:\s+[a-z:-]+(?:="[^"]*")?)*)\s*\/?>/gi)].map(([, name, rest]) => ({ name: name.toLowerCase(), attributes: new Map([...rest.matchAll(/([a-z:-]+)(?:="([^"]*)")?/gi)].map(([, key, value]) => [key.toLowerCase(), value ?? ""])) }));
}

describe("safety of the finished page", () => {
  it("escapes values by default and leaves its own HTML alone", () => {
    expect(html`<p title="${'a"b'}">${"<b>"}${html`<i>${"&"}</i>`}</p>`.text).toBe("<p title=\"a&quot;b\">&lt;b&gt;<i>&amp;</i></p>");
  });

  it("allows only web, email and phone addresses", () => {
    const refused = ["javascript:alert(1)", " JaVaScRiPt:alert(1)", "java\nscript:alert(1)", "\u0001javascript:alert(1)", "data:text/html,<script>", "vbscript:x", "file:///c:/x", "blob:https://a.b/c", "//", "https://", "http://user:pass@example.com", "https://noDots", "", "x".repeat(3000)];
    for (const address of refused) expect(safeUrl(address), address.slice(0, 40)).toBeNull();
    expect(safeUrl("example.com/a b")).toBe("https://example.com/a%20b");
    expect(safeUrl("mailto:me@example.com")).toBe("mailto:me@example.com");
    expect(safeUrl("tel:+911234567890")).toBe("tel:+911234567890");
  });

  for (const template of TEMPLATE_IDS) {
    it(`keeps hostile texts as texts in ${template}`, async () => {
      for (const address of ["javascript:alert(1)", 'https://example.com/"onclick="alert(1)', EVIL]) {
        const draft = { ...filledWith(EVIL, address), design: { template, colours: "", mode: "both" as const } };
        const result = await filesOf(draft, sources, NOW);
        const pages = [result.page.html, oneFile(result), frameOf(result.page, "https://onesheet.test")];
        for (const page of pages) {
          for (const { name, attributes } of tagsIn(page)) {
            for (const [key, value] of attributes) {
              expect(key.startsWith("on"), `${key} on ${name}`).toBe(false);
              if (key === "href" || key === "src") expect(value, `${key} on ${name}`).toMatch(/^(?:https:\/\/|mailto:|tel:|#[a-z]+$|images\/|favicon\.svg$|styles\.css$|script\.js$|data:(?:image|font))/);
            }
          }
          // Our own scripts, and none more. What the visitor typed never opens or closes one.
          expect(page.match(/<script\b/g)?.length).toBe(page.match(/<\/script>/g)?.length);
          expect(page).not.toContain("<script>alert");
          expect(page).not.toContain("<img src=x");
        }
        expect(result.page.html.match(/<script\b/g)).toHaveLength(2);
      }
    });
  }

  it("writes data for search engines that cannot end the script", () => {
    const { html: page } = pageOf(filledWith(EVIL, "https://example.com"), NOW);
    const data = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "";
    expect(JSON.parse(data).name).toContain("<script>alert(1)</script>");
  });
});

describe("the finished site", () => {
  const paths = (page: string) => [...page.matchAll(/\s(?:src|href)="([^"#][^"]*)"/g)].map(([, path]) => path);

  it.each(TEMPLATE_IDS)("%s is complete and asks no other website for anything", async (template) => {
    const { page, files } = await filesOf({ ...sampleDraft(), design: { template, colours: "", mode: "both" } }, sources, NOW);
    const names = files.map(({ path }) => path);
    expect(names).toEqual(expect.arrayContaining(["index.html", "styles.css", "script.js", "favicon.svg", "share.png", "README.md", ".nojekyll", ".github/workflows/pages.yml", "fonts/OFL.txt"]));
    for (const path of paths(page.html).filter((item) => !/^(?:https:|mailto:|tel:)/.test(item))) expect(names).toContain(path);
    for (const [, path] of page.css.matchAll(/url\("([^"]+)"\)/g)) expect(names).toContain(path);
    expect(page.html).not.toMatch(/<(?:script|link|img|iframe)[^>]+(?:src|href)="(?:https?:)?\/\//);
    expect(page.css).not.toMatch(/@import|url\("?https?:/);
    expect(page.js).not.toMatch(/fetch|XMLHttpRequest|https?:/);
    expect(page.html).not.toContain("Onesheet");
    // Every link inside the page leads somewhere, and no id is used twice.
    const ids = [...page.body.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, id] of page.body.matchAll(/href="#([^"]+)"/g)) expect(ids).toContain(id);
    expect(page.body.match(/<h1\b/g)).toHaveLength(1);
  });

  it.each(TEMPLATE_IDS)("%s shows only what is there, in the chosen order", (template) => {
    const design = { template, colours: "", mode: "light" as const };
    const bare = pageOf({ ...emptyDraft(), name: "Li", design }, NOW);
    expect(bare.body).toContain("Li");
    expect(bare.body).not.toMatch(/undefined|null|NaN|\[object/);
    expect(bare.body).not.toMatch(/id="(?:about|projects|work|skills|contact)"/);
    expect(bare.body).not.toContain("data-theme-button");
    const sample = { ...sampleDraft(), design, order: ["skills", "awards", "education", "work", "projects", "about", "writing", "more"] as Draft["order"], hidden: ["writing"] as Draft["hidden"] };
    const { body } = pageOf(sample, NOW);
    expect(body.indexOf('id="skills"')).toBeLessThan(body.indexOf('id="awards"'));
    expect(body).not.toContain("What my grandmother taught me");
  });

  it("puts everything into one file and keeps texts with special signs", async () => {
    const result = await filesOf({ ...sampleDraft(), intro: "Costs $& and $1, no more" }, sources, NOW);
    const page = oneFile(result);
    expect(page).toContain("Costs $&amp; and $1, no more");
    expect(page).not.toMatch(/(?:src|href)="(?:images|fonts|styles|script|favicon)/);
    expect(page).toContain("data:font/woff2;base64,AQID");
  });

  it("adds sharing tags with full addresses once the address is known", () => {
    const draft = { ...sampleDraft(), address: "asha.github.io/portfolio" };
    expect(pageOf(draft, NOW).html).toContain('<meta property="og:image" content="https://asha.github.io/portfolio/share.png">');
    expect(pageOf({ ...draft, address: "" }, NOW).html).not.toContain("og:image");
  });

  it("names the download after the person", () => {
    expect(siteName({ name: "José Ångström" })).toBe("jose-angstrom-portfolio");
    expect(siteName({ name: "आशा" })).toBe("my-portfolio");
    expect(siteName(viewOf(emptyDraft(), NOW))).toBe("my-portfolio");
  });

  it("gives the preview the same page, without any path of the finished site", () => {
    const { body, css } = previewOf(pageOf(sampleDraft(), NOW), "https://onesheet.test");
    expect(body).toContain('data-file="images/next-bus.webp"');
    expect(body).not.toContain('src="images/');
    expect(css).toContain('url("https://onesheet.test/fonts/');
  });
});

describe("reading time", () => {
  it("turns dates into spans", () => {
    expect(spanOf("May 2026 – Jul 2026", NOW)).toEqual({ from: 2026 * 12 + 4, to: 2026 * 12 + 6, isCurrent: false });
    expect(spanOf("Aug 2025 – Present", NOW)).toEqual({ from: 2025 * 12 + 7, to: 2026 * 12 + 11, isCurrent: true });
    expect(spanOf("2024", NOW)).toEqual({ from: 2024 * 12, to: 2024 * 12 + 11, isCurrent: false });
    expect(spanOf("some day", NOW)).toBeNull();
  });

  it("writes the big years", () => {
    const big = (dates: string) => bigYear(spanOf(dates, NOW), dates);
    expect([big("2021 – 2023"), big("May 2026 – Jul 2026"), big("Aug 2025 – Present"), big("1998 – 2003"), big("once")]).toEqual(["2021–23", "2026", "Now", "1998–2003", ""]);
  });

  it("puts all bars on one scale", () => {
    expect(scaleOf([null, spanOf("2021 – 2023", NOW), spanOf("May 2026", NOW)])).toEqual({ from: 2021 * 12, years: [2021, 2022, 2023, 2024, 2025, 2026] });
    expect(scaleOf([null])).toBeNull();
  });
});

describe("fitting names", () => {
  it("measures letters, accents and other alphabets", () => {
    expect(emWidth("Asha", "caslon")).toBeCloseTo(0.62 + 0.37 + 0.55 + 0.46);
    expect(emWidth("é", "caslon")).toBeCloseTo(emWidth("e", "caslon"));
    expect(emWidth("李小龙", "archivo")).toBeCloseTo(3.06);
  });
  it("knows the longest word", () => {
    const [, line, longest] = String(fit("Venkata Satyanarayana Rao", "sofia")).match(/--line:([\d.]+);--longest:([\d.]+)/) ?? [];
    expect(Number(line)).toBeGreaterThan(Number(longest) * 1.5);
  });
  it("breaks a long name into two lines that are as even as they can be", () => {
    const [, line, rows] = String(fit("Venkata Satyanarayana Rao", "archivo", { most: 11 })).match(/--line:([\d.]+).*--rows:(\d)/) ?? [];
    expect(rows).toBe("2");
    expect(Number(line)).toBeCloseTo(emWidth("Satyanarayana Rao", "archivo") * 1.012, 2);
    expect(String(fit("Asha Namuna", "archivo", { most: 11 }))).toContain("--rows:1");
  });
});
