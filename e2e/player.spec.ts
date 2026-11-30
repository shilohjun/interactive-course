import { expect, test } from "@playwright/test";

test("the media clock drives slides, captions, and chapters", async ({ page }) => {
  await page.goto("/course/#/lecture/speyer-1a");
  const video = page.locator("video");
  await page.waitForFunction(() => {
    const element = document.querySelector("video");
    return element !== null && element.readyState >= 1;
  });

  await expect(page.getByAltText(/slide 1 of 11/i)).toBeVisible();
  await page.getByRole("button", { name: "Play" }).click();
  await page.waitForTimeout(1500);
  expect(await video.evaluate((element) => element.currentTime)).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Pause", exact: true }).click();

  const captions = page.getByRole("region", { name: "Transcript" });
  await captions.getByRole("button", { name: /We can have some very complicated/i }).click();
  await expect(page.getByAltText(/slide 6 of 11/i)).toBeVisible();
  await expect
    .poll(async () => video.evaluate((element) => element.currentTime))
    .toBeGreaterThan(177);

  const chapters = page.getByRole("navigation", { name: "Chapters" });
  await page.getByRole("button", { name: "Chapters" }).click();
  await expect(chapters).toBeVisible();
  await chapters.getByRole("button", { name: /Light travels in straight lines/i }).click();
  await expect(page.getByAltText(/slide 9 of 11/i)).toBeVisible();

  await page.getByRole("button", { name: "Next slide" }).click();
  await expect(page.getByAltText(/slide 10 of 11/i)).toBeVisible();
});

test("practice stays inside the player: nothing jumps to an external tutor", async ({ page }) => {
  await page.goto("/course/#/lecture/speyer-1a");
  await page.waitForFunction(() => {
    const element = document.querySelector("video");
    return element !== null && element.readyState >= 1;
  });

  await page.evaluate(() => {
    const video = document.querySelector("video");
    if (video) video.currentTime = 80;
    (window as unknown as { __opened: string[] }).__opened = [];
    window.open = (url?: string | URL) => {
      (window as unknown as { __opened: string[] }).__opened.push(String(url));
      return null;
    };
  });

  // Slide 3 used to open the external tutor. Nothing there now.
  await expect(page.getByAltText(/slide 3 of 11/i)).toBeVisible();
  await expect(page.getByRole("complementary", { name: /question/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /start a question/i })).toHaveCount(0);
  await expect(page.locator('a[href*="101.33.230.189"]')).toHaveCount(0);

  // Practice lives on the checkpoint slide, and solving it keeps the reader put.
  await page.evaluate(() => {
    const video = document.querySelector("video");
    if (video) video.currentTime = 40;
  });
  const card = page.getByRole("complementary", { name: "Checkpoint question" });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "5x + 3y + z = 7" }).click();
  await expect(card.getByRole("status")).toContainText(/no squares, no products of variables/i);
  const opened = await page.evaluate(
    () => (window as unknown as { __opened: string[] }).__opened,
  );
  expect(opened).toEqual([]);
});

test("the explorable pauses, then restores time and play state", async ({ page }) => {
  await page.goto("/course/#/lecture/speyer-1a");
  const video = page.locator("video");
  await page.waitForFunction(() => {
    const element = document.querySelector("video");
    return element !== null && element.readyState >= 1;
  });

  await page.getByRole("button", { name: "Play" }).click();
  await page.evaluate(() => {
    const element = document.querySelector("video");
    if (element) element.currentTime = 180;
  });
  await page.waitForTimeout(500);

  await page.getByRole("button", { name: /try it/i }).click();
  const dialog = page.getByRole("dialog", { name: /explorable/i });
  await expect(dialog).toBeVisible();
  await expect.poll(async () => video.evaluate((element) => element.paused)).toBe(true);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect
    .poll(async () => video.evaluate((element) => element.currentTime))
    .toBeGreaterThan(179);
  await expect.poll(async () => video.evaluate((element) => element.paused)).toBe(false);
});

test("a missing video leaves slides and captions usable", async ({ page }) => {
  await page.route("**/media/*.mp4", (route) => route.abort());
  await page.goto("/course/#/lecture/speyer-1a");
  await expect(page.getByText(/video unavailable/i)).toBeVisible();
  await expect(page.getByAltText(/slide 1 of 11/i)).toBeVisible();
  await expect(page.getByRole("region", { name: "Transcript" })).toBeVisible();
  // This pack has no region catalog, so the player stays page-level.
  await expect(page.locator("[data-region]")).toHaveCount(0);
});

test("a highlight ref draws its region without a lecture video", async ({ page }) => {
  await page.route("**/media/*.mp4", (route) => route.abort());
  await page.route("**/lectures/speyer-1a/transcript.json", async (route) => {
    const response = await route.fetch();
    const pack = await response.json();
    const cue = pack.cues[0];
    cue.start = 0;
    cue.highlight = { slide: cue.slide, ref: "fixture-region" };
    pack.highlights = [
      { ref: "fixture-region", slide: cue.slide, x: 0.08, y: 0.22, w: 0.42, h: 0.16 },
    ];
    await route.fulfill({ json: pack });
  });

  await page.goto("/course/#/lecture/speyer-1a");
  await expect(page.getByText(/video unavailable/i)).toBeVisible();
  await expect(page.getByAltText(/slide 1 of 11/i)).toBeVisible();
  await expect(page.locator("[data-region='fixture-region']")).toBeVisible();
  await expect(page.getByRole("region", { name: "Transcript" }).locator("[aria-current='true']")).toBeVisible();

  const highlights = page.getByRole("button", { name: "Highlights" });
  await expect(highlights).toHaveAttribute("aria-pressed", "true");
  await highlights.click();
  await expect(page.locator("[data-region]")).toHaveCount(0);
  await expect(page.getByAltText(/slide 1 of 11/i)).toBeVisible();

  await page.getByRole("button", { name: "Video", exact: true }).click();
  await expect(page.locator("[data-region]")).toHaveCount(0);
  await page.getByRole("button", { name: "Side by side" }).click();
  await expect(page.locator("[data-region]")).toHaveCount(0);

  await highlights.click();
  await expect(page.locator("[data-region='fixture-region']")).toBeVisible();
});
