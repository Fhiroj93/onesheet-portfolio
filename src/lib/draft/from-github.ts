import { emptyDraft, entry } from "./empty";
import { contactLink } from "./links";
import type { Draft } from "./types";

/**
 * Reads a public GitHub profile straight from the visitor's browser. GitHub allows 60 such requests an hour
 * from one internet address. One profile takes two.
 */

const API = "https://api.github.com";
const MOST_PROJECTS = 6;
const DAY = 86_400_000;

export interface GitHubUser {
  login: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  blog: string | null;
  email: string | null;
  html_url: string;
  avatar_url: string;
  public_repos: number;
}

export interface GitHubRepo {
  name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  fork: boolean;
  archived: boolean;
  pushed_at: string | null;
  created_at: string | null;
}

/** What GitHub says about the hour that is running. */
export interface Allowance {
  used: number;
  left: number | null;
  /** When the count starts again, as "14:35". */
  until: string | null;
}

export interface FromGitHub {
  draft: Draft;
  avatar: string;
  allowance: Allowance;
}

export class GitHubError extends Error {}

/** Accepts "asha", "@asha" and "https://github.com/asha/some-repo". Returns null when it cannot be a username. */
export function readUsername(text: string): string | null {
  const name = text
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "")
    .replace(/^@/, "")
    .split(/[/?#]/)[0];
  return /^[a-z\d](?:-?[a-z\d]){0,38}$/i.test(name) ? name : null;
}

const clock = (seconds: number) => new Date(seconds * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function allowanceOf(response: Response, used: number): Allowance {
  const left = response.headers.get("x-ratelimit-remaining");
  const reset = Number(response.headers.get("x-ratelimit-reset"));
  return { used, left: left === null ? null : Number(left), until: reset ? clock(reset) : null };
}

function explain(response: Response, username: string): string {
  if (response.status === 404) return `GitHub has no user called “${username}”. Check the spelling. It is the name in the address of your profile.`;
  if (response.status === 403 || response.status === 429) {
    const { until } = allowanceOf(response, 0);
    return `GitHub answers 60 requests an hour for each internet address, and yours has used them all. On a college or office network everybody shares one address. It works again ${until ? `at ${until}` : "in an hour at the latest"}. You can start with a résumé or by hand until then.`;
  }
  return "GitHub did not answer the way it should. Try again in a minute.";
}

async function ask(path: string, username: string, signal?: AbortSignal): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, { headers: { Accept: "application/vnd.github+json" }, credentials: "omit", referrerPolicy: "no-referrer", signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new GitHubError("We could not reach GitHub. Check your internet connection. Some ad blockers also stop this request.");
  }
  if (!response.ok) throw new GitHubError(explain(response, username));
  return response;
}

/** Stars count, but a project from this year with a description beats an old one with a few more stars. */
export function rank(repo: GitHubRepo, now: Date): number {
  const age = repo.pushed_at ? (now.getTime() - Date.parse(repo.pushed_at)) / DAY : 9999;
  return Math.log2(1 + repo.stargazers_count) * 1.6 + (age < 365 ? 2 : age < 730 ? 1 : 0) + (repo.description ? 2 : 0) + (repo.homepage ? 1.5 : 0) + (repo.topics?.length ? 0.5 : 0) - (repo.archived ? 1.5 : 0);
}

/** "next-bus_app" -> "Next bus app". Names that already have capitals stay as they are. */
export function readableName(name: string): string {
  const words = name.replace(/[-_.]+/g, " ").trim();
  return /\p{Lu}/u.test(words) ? words : words.charAt(0).toUpperCase() + words.slice(1);
}

const TOPIC_NAMES: Record<string, string> = { nextjs: "Next.js", nodejs: "Node.js", javascript: "JavaScript", typescript: "TypeScript", css: "CSS", html: "HTML", api: "API", ai: "AI", nlp: "NLP", sql: "SQL", postgresql: "PostgreSQL", mongodb: "MongoDB", opencv: "OpenCV", tensorflow: "TensorFlow", pytorch: "PyTorch", fastapi: "FastAPI", ios: "iOS", graphql: "GraphQL", aws: "AWS" };
/** Topics that say nothing to a reader of a portfolio. */
const NOISE = /^(?:hacktoberfest.*|awesome.*|first-.*|beginner.*|project|portfolio|learning|practice|college.*)$/;

export function toDraft(user: GitHubUser, repos: GitHubRepo[], now: Date): Draft {
  const own = repos.filter((repo) => !repo.fork && repo.name.toLowerCase() !== user.login.toLowerCase() && repo.name.toLowerCase() !== `${user.login.toLowerCase()}.github.io`);
  const best = [...own].sort((a, b) => rank(b, now) - rank(a, now)).slice(0, MOST_PROJECTS);
  const languages = new Map<string, number>();
  for (const { language } of own) if (language) languages.set(language, (languages.get(language) ?? 0) + 1);
  const known = [...languages].sort((a, b) => b[1] - a[1]).map(([language]) => language);
  const web = user.blog?.trim() ? contactLink(user.blog) : null;
  return {
    ...emptyDraft(),
    name: user.name?.trim() || user.login,
    intro: user.bio?.replace(/\s+/g, " ").trim() ?? "",
    place: user.location?.trim() ?? "",
    email: user.email?.trim() ?? "",
    projects: best.map((repo) => {
      const topics = (repo.topics ?? []).filter((topic) => !NOISE.test(topic)).map((topic) => TOPIC_NAMES[topic] ?? readableName(topic));
      const tags = [...new Set([repo.language, ...topics].filter((tag): tag is string => Boolean(tag)))];
      return entry("projects", {
        title: readableName(repo.name),
        summary: repo.description?.trim() ?? "",
        result: repo.stargazers_count >= 5 ? `${repo.stargazers_count.toLocaleString("en")} stars on GitHub` : "",
        tags: tags.slice(0, 5).join(", "),
        link: repo.homepage?.trim() ?? "",
        code: repo.html_url,
        date: repo.pushed_at?.slice(0, 4) ?? "",
      });
    }),
    skills: known.length ? [entry("skills", { name: "Languages I code in", items: known.slice(0, 8).join(", ") })] : [],
    links: [contactLink(user.html_url), web].filter((link) => link !== null),
  };
}

export async function draftFromGitHub(input: string, now: Date, signal?: AbortSignal): Promise<FromGitHub> {
  const username = readUsername(input);
  if (!username) throw new GitHubError("That does not look like a GitHub username. It has letters, numbers and single hyphens, for example “octocat”.");
  const profile = await ask(`/users/${username}`, username, signal);
  const user = (await profile.json()) as GitHubUser;
  const answer = await ask(`/users/${username}/repos?per_page=100&sort=pushed`, username, signal);
  const repos = (await answer.json()) as GitHubRepo[];
  return { draft: toDraft(user, Array.isArray(repos) ? repos : [], now), avatar: user.avatar_url, allowance: allowanceOf(answer, 2) };
}

/** "That took 2 requests. GitHub allows 60 an hour from your address, and 58 are left." */
export function tellAllowance({ used, left, until }: Allowance): string {
  if (left === null) return `That took ${used} of the 60 requests GitHub allows in an hour.`;
  return `That took ${used} of the 60 requests GitHub allows in an hour from your address. ${left} ${left === 1 ? "is" : "are"} left${until ? ` until ${until}` : ""}.`;
}
