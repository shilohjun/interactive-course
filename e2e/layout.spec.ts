import { expect, test } from "@playwright/test";

test("layout switch and drawer stay inside one screen without a lecture video", async ({ page }) => {
  await page.route("**/media/*.mp4", (route) => route.abort());
  await page.goto("/course/#/lecture/speyer-1a");
  await expect(page.getByText(/video unavailable/i)).toBeVisible();

  const player = page.locator("main.player");
  await expect(player).toHaveAttribute("data-layout", "slides");
  await expect(page.getByRole("button", { name: "Slides" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByAltText(/slide 1 of 11/i)).toBeVisible();
  await expect(page.getByRole("region", { name: "Transcript" })).toBeVisible();

  const fits = () =>
    page.evaluate(() => {
      const root = document.documentElement;
      return root.scrollHeight - root.clientHeight;
    });
  expect(await fits()).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: "Video", exact: true }).click();
  await expect(player).toHaveAttribute("data-layout", "video");
  await expect(page.locator(".slide-pane--float")).toBeVisible();
  await expect(page.locator(".stage-video video")).toBeVisible();
  await expect(page.getByAltText(/slide 1 of 11/i)).toBeVisible();
  expect(await fits()).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: "Side by side" }).click();
  await expect(player).toHaveAttribute("data-layout", "dual");
  await expect(page.getByRole("separator", { name: "Resize video and slides" })).toBeVisible();
  await expect(page.locator(".stage-video video")).toBeVisible();
  await expect(page.getByAltText(/slide 1 of 11/i)).toBeVisible();
  expect(await fits()).toBeLessThanOrEqual(1);

  const drawer = page.getByRole("complementary", { name: "Lecture drawer" });
  await drawer.getByRole("button", { name: "Transcript", exact: true }).click();
  await expect(drawer).toHaveAttribute("data-state", "collapsed");
  await expect(page.getByRole("region", { name: "Transcript" })).toHaveCount(0);
  await expect(drawer.getByRole("button", { name: "Chapters" })).toBeVisible();
  expect(await fits()).toBeLessThanOrEqual(1);

  await drawer.getByRole("button", { name: "Questions" }).click();
  await expect(page.getByRole("region", { name: "Questions" })).toBeVisible();
  await expect(page.locator('a[href*="101.33.230.189"]')).toHaveCount(0);
  expect(await fits()).toBeLessThanOrEqual(1);

  // Filmstrip clicks still ask the clock to move. Without a media file the
  // element cannot publish a new currentTime, so the slide stays put.
  await page.getByRole("button", { name: "Go to slide 6" }).click();
  await expect(page.getByAltText(/slide 1 of 11/i)).toBeVisible();
});
