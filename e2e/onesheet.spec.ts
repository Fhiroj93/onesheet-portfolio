import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import JSZip from "jszip";

/** On a phone there is room for the form or the page, not for both. */
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 900;
const preview = (page: Page) => page.frameLocator('iframe[title^="Preview"]');

test("from a name to a website that works on its own", async ({ page, context }, info) => {
  await page.goto("/");
  await page.getByLabel("Your name").fill("Asha <b>Namuna</b>");
  await page.getByRole("button", { name: "Start my site" }).click();
  await expect(page).toHaveURL(/\/make$/);

  await page.getByLabel("What you do").fill('Baker "& engineer"');
  await page.getByRole("button", { name: /^Projects/ }).click();
  await page.getByRole("button", { name: "Add a project" }).click();
  await page.getByLabel("Name of the project").fill("Bread clock");
  await page.getByLabel("What it is, and what you did").fill("Tells you when the oven is ready.");
  await page.getByLabel("Address of the project").fill("javascript:alert(1)");
  if (isPhone(page)) await page.getByRole("button", { name: "See the page" }).click();
  await expect(preview(page).locator("h1")).toHaveText("Asha <b>Namuna</b>");
  await expect(preview(page).getByText("Bread clock").first()).toBeVisible();

  // The draft is still there after a reload.
  await page.reload();
  await expect(preview(page).getByText("Tells you when the oven is ready.")).toHaveCount(1);
  await page.getByRole("button", { name: "Design", exact: true }).click();
  await page.locator('label[data-design="flyer"]').click();
  await page.getByRole("button", { name: "Take it home" }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download the site as a ZIP" }).click()]);
  expect(download.suggestedFilename()).toMatch(/\.zip$/);

  // Unpack it and open it from the disk, as people do.
  const zip = await JSZip.loadAsync(await readFile(await download.path()));
  const folder = info.outputPath("site");
  for (const file of Object.values(zip.files).filter((item) => !item.dir)) {
    const target = path.join(folder, file.name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, await file.async("nodebuffer"));
  }
  const site = await context.newPage();
  const problems: string[] = [];
  site.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  site.on("request", (request) => !request.url().startsWith("file:") && !request.url().startsWith("data:") && problems.push(request.url()));
  await site.goto(pathToFileURL(path.join(folder, "index.html")).href);
  await expect(site).toHaveTitle('Asha <b>Namuna</b> | Baker "& engineer"');
  await expect(site.getByRole("heading", { name: "Bread clock" })).toBeVisible();
  await expect(site.locator('a[href^="javascript"]')).toHaveCount(0);
  const paper = () => site.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const before = await paper();
  await site.getByRole("button", { name: /colours$/ }).click();
  expect(await paper()).not.toBe(before);
  expect(problems).toEqual([]);
});

test("GitHub's hourly limit is explained, and a profile becomes a page", async ({ page }) => {
  let isUsedUp = true;
  await page.route("https://api.github.com/**", (route) => {
    const headers = { "access-control-allow-origin": "*", "access-control-expose-headers": "x-ratelimit-remaining, x-ratelimit-reset", "x-ratelimit-remaining": isUsedUp ? "0" : "58", "x-ratelimit-reset": "1798110000" };
    if (isUsedUp) return route.fulfill({ status: 403, headers, json: { message: "API rate limit exceeded" } });
    const user = { login: "asha", name: "Asha Namuna", bio: "Builds things", location: null, blog: "", email: null, html_url: "https://github.com/asha", avatar_url: "https://avatars.githubusercontent.com/u/0", public_repos: 1 };
    const repo = { name: "next-bus", html_url: "https://github.com/asha/next-bus", description: "A live map of buses", homepage: null, language: "TypeScript", topics: [], stargazers_count: 7, fork: false, archived: false, pushed_at: "2026-11-01T00:00:00Z", created_at: null };
    return route.fulfill({ headers, json: route.request().url().includes("/repos") ? [repo] : user });
  });
  await page.route("https://avatars.githubusercontent.com/**", (route) => route.abort());
  await page.goto("/");
  await page.getByRole("button", { name: "My GitHub" }).click();
  await page.getByLabel("Your GitHub username").fill("@asha");
  await page.getByRole("button", { name: "Get my projects" }).click();
  await expect(page.locator(".press-bar").getByRole("alert")).toContainText("60 requests an hour");

  isUsedUp = false;
  await page.getByLabel("Your GitHub username").fill("@asha");
  await page.getByRole("button", { name: "Get my projects" }).click();
  await expect(page).toHaveURL(/\/make$/);
  await expect(page.getByText(/That took 2 of the 60 requests/)).toBeVisible();
  await expect(preview(page).locator("h1")).toHaveText("Asha Namuna");
  await expect(preview(page).getByText("A live map of buses")).toHaveCount(1);
  // One button deletes everything.
  await page.getByRole("button", { name: "Delete my draft" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByLabel("Your name")).toHaveValue("");
  expect(await page.evaluate(() => localStorage.getItem("onesheet-draft"))).toBeNull();
});

test("the sheet turns over, and the choice stays", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  const before = await html.getAttribute("data-theme");
  await page.getByRole("button", { name: /Switch to the/ }).click();
  await expect(html).not.toHaveAttribute("data-theme", before ?? "");
  const after = await html.getAttribute("data-theme");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", after ?? "");
});

test("no accessibility problems in both themes", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const check = async (place: string) => {
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(violations.map(({ id, nodes }) => `${place}: ${id} ${nodes[0].target}`)).toEqual([]);
  };
  for (const theme of ["light", "dark"] as const) {
    await page.goto("/");
    await page.evaluate((next) => localStorage.setItem("theme", next), theme);
    await page.reload();
    await page.getByRole("heading", { name: "Pick the one that looks like you" }).scrollIntoViewIfNeeded();
    await check(`home ${theme}`);
    await page.getByRole("button", { name: "A sample" }).click();
    await expect(page).toHaveURL(/\/make$/);
    if (!isPhone(page)) await expect.poll(() => preview(page).locator("img").first().evaluate((image: HTMLImageElement) => image.currentSrc.slice(0, 5) + (image.naturalWidth > 200))).toBe("blob:true");
    await page.getByRole("button", { name: /^Projects/ }).click();
    await page.getByRole("button", { name: "Next Bus", exact: true }).click();
    await check(`write ${theme}`);
    await page.getByRole("button", { name: "Design", exact: true }).click();
    await check(`design ${theme}`);
    await page.getByRole("button", { name: "Take it home" }).click();
    await check(`take home ${theme}`);
    await page.goto("/privacy");
    await check(`privacy ${theme}`);
  }
});
