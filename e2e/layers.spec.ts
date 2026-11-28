import { expect, test } from "@playwright/test";

async function openPlayer(page: import("@playwright/test").Page) {
  await page.goto("/course/#/lecture/speyer-1a");
  await page.waitForFunction(() => {
    const video = document.querySelector("video");
    return video !== null && video.readyState >= 1;
  });
}

test("the filmstrip seeks to a real slide and keeps the clock in sync", async ({ page }) => {
  await openPlayer(page);
  await page.getByRole("button", { name: "Go to slide 6" }).click();
  await expect(page.getByAltText(/slide 6 of 11/i)).toBeVisible();
  await expect
    .poll(async () =>
      page.evaluate(() => document.querySelector("video")?.currentTime ?? 0),
    )
    .toBeGreaterThan(166);

  await page.getByRole("button", { name: "Go to slide 3" }).click();
  await expect(page.getByAltText(/slide 3 of 11/i)).toBeVisible();
});

test("markdown notes save, preview, and seek back to a pinned second", async ({ page }) => {
  await openPlayer(page);
  await page.getByRole("button", { name: "Notes" }).click();
  const notes = page.getByRole("region", { name: "Lecture notes" });
  await notes.getByRole("textbox", { name: /lecture notes/i }).fill(
    "# E2E note\n\nA tangent is local.\n\n[2:58](#t=178)",
  );
  await expect(notes.getByRole("status")).toHaveText("Saved");
  await notes.getByRole("tab", { name: "Preview" }).click();
  await notes.getByRole("link", { name: "2:58" }).click();
  await expect
    .poll(async () =>
      page.evaluate(() => document.querySelector("video")?.currentTime ?? 0),
    )
    .toBeGreaterThan(177);

  await page.getByRole("button", { name: /close notes/i }).click();
  await page.reload();
  await page.getByRole("button", { name: "Notes" }).click();
  await expect(
    page
      .getByRole("region", { name: "Lecture notes" })
      .getByRole("textbox", { name: /lecture notes/i }),
  ).toHaveValue(/# E2E note/);
});

test("the guided tour opens real panels and moves through the lecture", async ({ page }) => {
  await openPlayer(page);
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: /guided tour/i }).click();

  const tour = page.getByRole("dialog", { name: "Guided tour" });
  await expect(tour).toBeVisible();
  await page.getByRole("button", { name: "Next →" }).click();
  await expect(page.getByRole("region", { name: "Transcript" })).toBeVisible();
  await page.getByRole("button", { name: "Next →" }).click();
  await expect(page.getByAltText(/slide 6 of 11/i)).toBeVisible();
  await page.getByRole("button", { name: "Exit tour" }).click();
  await expect(tour).toBeHidden();
});

test("the opening transition lands on the player board", async ({ page }) => {
  await page.goto("/course/");
  await page.getByRole("link", { name: "Open lecture" }).click();
  await expect(page).toHaveURL(/lecture\/speyer-1a/);
  await expect(page.getByAltText(/slide 1 of 11/i)).toBeVisible();
  await expect(page.locator(".open-transition")).toHaveCount(0);
});
