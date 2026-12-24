import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { applySuggestion, checkedSuggestion, passagesOf } from "../src/lib/assistant/improve";
import { readPlainText } from "../src/lib/documents/read-document";
import { advise, isEmpty } from "../src/lib/draft/advice";
import { addEntry, changeEntry, moveEntry, moveSection, removeEntry, toggleSection } from "../src/lib/draft/change";
import { emptyDraft } from "../src/lib/draft/empty";
import { draftFromGitHub, GitHubError, readUsername, tellAllowance, toDraft, type GitHubRepo, type GitHubUser } from "../src/lib/draft/from-github";
import { draftFromResume } from "../src/lib/draft/from-resume";
import { readDraft } from "../src/lib/draft/read";
import { sampleDraft } from "../src/lib/draft/sample";

const NOW = new Date("2026-12-24T10:00:00");
const resume = (name: string) => draftFromResume(readPlainText(readFileSync(`tests/fixtures/${name}.txt`, "utf8")), NOW);

describe("a résumé becomes a draft", () => {
  it("finds the parts of a fresher's résumé and leaves private details out", () => {
    const { draft, leftOut } = resume("fresher");
    expect(draft.name.split(" ").length).toBeGreaterThan(1);
    expect(draft.projects.length).toBeGreaterThan(0);
    expect(draft.education.length).toBeGreaterThan(0);
    expect(draft.skills.length).toBeGreaterThan(0);
    expect(draft.email).toContain("@");
    expect(leftOut.length).toBeGreaterThan(0);
    const everything = JSON.stringify(draft).toLowerCase();
    for (const word of ["date of birth", "father", "marital", "declaration"]) expect(everything).not.toContain(word);
  });

  it("knows the hospital from the ward", () => {
    const { draft } = resume("nurse");
    expect(draft.work.length).toBeGreaterThan(0);
    for (const job of draft.work) expect(job.company).not.toMatch(/^ICU$/);
    expect(draft.work[0].company).toMatch(/hospital/i);
  });

  it("never makes something up", () => {
    for (const name of ["fresher", "senior-developer", "nurse", "mba-fresher"]) {
      const { draft } = resume(name);
      // Without spaces and dots, so that "NodeJS" may become "Node.js".
      const original = readFileSync(`tests/fixtures/${name}.txt`, "utf8").toLowerCase().replace(/[^\p{L}\d]+/gu, "");
      const texts = [draft.name, draft.role, draft.about, ...draft.projects.flatMap((item) => [item.title, item.summary, ...item.tags.split(", ").map((tag) => tag.split(/[\s./]/)[0])]), ...draft.work.flatMap((item) => [item.role, item.company, item.points])];
      for (const word of texts.join(" ").toLowerCase().match(/[\p{L}\d]+/gu) ?? []) expect(original, `${name}: ${word}`).toContain(word);
    }
  });
});

const user: GitHubUser = { login: "asha", name: "Asha Namuna", bio: " Builds  things ", location: "Vizag", blog: "asha.dev", email: null, html_url: "https://github.com/asha", avatar_url: "https://avatars.githubusercontent.com/u/1", public_repos: 3 };
const repo = (known: Partial<GitHubRepo>): GitHubRepo => ({ name: "thing", html_url: "https://github.com/asha/thing", description: "A thing", homepage: null, language: "Python", topics: [], stargazers_count: 0, fork: false, archived: false, pushed_at: "2026-10-01T00:00:00Z", created_at: null, ...known });

describe("a GitHub profile becomes a draft", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads usernames the way people paste them", () => {
    expect(["asha", " @asha ", "https://github.com/asha/thing?tab=x", "github.com/asha"].map(readUsername)).toEqual(["asha", "asha", "asha", "asha"]);
    expect(["", "a--b", "-a", "a b", "x".repeat(40), "../etc"].map(readUsername)).toEqual([null, null, null, null, null, null]);
  });

  it("chooses good projects and skips forks and the profile page", () => {
    const draft = toDraft(user, [repo({ name: "asha" }), repo({ name: "forked", fork: true }), repo({ name: "old-thing", pushed_at: "2019-01-01T00:00:00Z", description: null }), repo({ name: "next-bus", stargazers_count: 12, homepage: "https://bus.example", topics: ["nextjs", "hacktoberfest"] })], NOW);
    expect(draft.projects.map((item) => item.title)).toEqual(["Next bus", "Old thing"]);
    expect(draft.projects[0]).toMatchObject({ result: "12 stars on GitHub", tags: "Python, Next.js", link: "https://bus.example", date: "2026" });
    expect(draft).toMatchObject({ name: "Asha Namuna", intro: "Builds things", place: "Vizag" });
    expect(draft.links.map((item) => item.label)).toContain("GitHub");
  });

  it("explains the hourly limit in plain words", async () => {
    const reset = Math.floor(NOW.getTime() / 1000);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(reset) } })));
    const error = await draftFromGitHub("asha", NOW).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(GitHubError);
    expect((error as Error).message).toMatch(/60 requests an hour.*works again at/);
  });

  it("counts the requests", async () => {
    const answers = [user, [repo({})]];
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(answers.shift()), { status: 200, headers: { "x-ratelimit-remaining": "41" } })));
    const { allowance } = await draftFromGitHub("asha", NOW);
    expect(allowance).toMatchObject({ used: 2, left: 41 });
    expect(tellAllowance(allowance)).toContain("41");
  });
});

describe("a saved draft", () => {
  it("comes back unchanged", () => {
    const sample = sampleDraft();
    expect(readDraft(JSON.parse(JSON.stringify(sample)))).toEqual(sample);
  });

  it("survives nonsense", () => {
    expect([null, 7, "x", []].map(readDraft)).toEqual([null, null, null, null]);
    const read = readDraft({ version: 1, name: 5, projects: [{ title: "A" }, null, "x"], order: ["work", "work", "nothing"], design: { template: "missing" }, hidden: "all" });
    expect(read?.name).toBe("");
    expect(read?.projects.map((item) => item.title)).toContain("A");
    expect(new Set(read?.order).size).toBe(emptyDraft().order.length);
    expect(read?.design.template).toBe("broadsheet");
  });
});

describe("editing", () => {
  it("adds, changes, moves and removes without touching the old draft", () => {
    const old = sampleDraft();
    const before = JSON.stringify(old);
    let next = addEntry(old, "projects");
    const { id } = next.projects[4];
    next = changeEntry(next, "projects", id, { title: "New" });
    next = moveEntry(next, "projects", id, -1);
    expect(next.projects.map((item) => item.title)).toEqual(["Next Bus", "Kolam Maker", "Water Watch", "New", "Quiet Seat"]);
    next = removeEntry(next, "projects", id);
    expect(next.projects).toHaveLength(4);
    expect(moveSection(old, "about", -1).order).toEqual(old.order);
    expect(moveSection(old, "about", 1).order.slice(0, 2)).toEqual(["projects", "about"]);
    expect(toggleSection(toggleSection(old, "work"), "work").hidden).toEqual([]);
    expect(JSON.stringify(old)).toBe(before);
  });

  it("gives hints but never for hidden parts", () => {
    expect(isEmpty(emptyDraft())).toBe(true);
    expect(isEmpty(sampleDraft())).toBe(false);
    const texts = advise(emptyDraft()).map((hint) => hint.where);
    expect(texts).toEqual(expect.arrayContaining(["top", "contact", "projects"]));
    expect(advise(toggleSection(emptyDraft(), "projects")).some((hint) => hint.where === "projects")).toBe(false);
    expect(advise({ ...sampleDraft(), intro: "I made [number] sites" }).some((hint) => hint.text.includes("[number]"))).toBe(true);
  });
});

describe("suggestions from an AI", () => {
  const draft = sampleDraft();
  const passages = passagesOf(draft);
  const everything = passages.map((passage) => passage.text).join("\n");
  const bus = passages.find((passage) => passage.field === "summary")!;

  it("sends sentences, but no name and no way to reach the person", () => {
    expect(everything).not.toContain("Asha Namuna");
    expect(everything).not.toContain("example.com");
    expect(passages.map((passage) => passage.field)).toEqual(expect.arrayContaining(["intro", "about", "summary", "result", "points"]));
  });

  it("refuses new facts and marks new numbers", () => {
    expect(checkedSuggestion(bus, "A live map of the campus buses, built with Kubernetes.", everything)).toBeNull();
    expect(checkedSuggestion(bus, "A live map of 40 campus buses.", everything)).toBe("A live map of [number] campus buses.");
    expect(checkedSuggestion(bus, bus.text, everything)).toBeUndefined();
    expect(checkedSuggestion(bus, "One line\nand another one", everything)).toBeUndefined();
  });

  it("puts an accepted text where it belongs", () => {
    const next = applySuggestion(draft, { passage: bus, text: "New words" });
    expect(next.projects[0].summary).toBe("New words");
    expect(next.projects[1]).toEqual(draft.projects[1]);
  });
});
