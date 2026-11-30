import { expect, test } from "@playwright/test";

const KEY = "sk-1234567890abcdef1234";

async function openLecture(page: import("@playwright/test").Page) {
  await page.goto("/course/#/lecture/speyer-1a");
  await page.waitForFunction(() => {
    const video = document.querySelector("video");
    return video !== null && video.readyState >= 1;
  });
}

test("a checkpoint answers a wrong pick with a hint, then explains the right one", async ({
  page,
}) => {
  await openLecture(page);
  // Slide 2 carries a checkpoint.
  await page.evaluate(() => {
    const video = document.querySelector("video");
    if (video) video.currentTime = 40;
  });

  const card = page.getByRole("complementary", { name: "Checkpoint question" });
  await expect(card).toBeVisible();
  await expect(page.getByAltText(/slide 2 of 11/i)).toBeVisible();
  await expect(card.getByText(/which of these is a linear equation/i)).toBeVisible();

  // A wrong option gets its own hint, and the explanation stays hidden.
  await card.getByRole("button", { name: "x² + y = 1" }).click();
  await expect(card.getByRole("status")).toContainText(/raised to a power other than the first/i);
  await expect(card.getByText(/no squares, no products of variables/i)).toHaveCount(0);

  // Retrying with the right option explains it and locks the choices.
  await card.getByRole("button", { name: "5x + 3y + z = 7" }).click();
  await expect(card.getByRole("status")).toContainText(/no squares, no products of variables/i);
  await expect(card.getByRole("button", { name: "x² + y = 1" })).toBeDisabled();

  // The card hands the question to the tutor.
  await card.getByRole("button", { name: /ask the tutor why/i }).click();
  await expect(page.getByRole("region", { name: "Tutor" })).toBeVisible();
});

test("the tutor streams a Socratic answer and sends the slide context", async ({ page }) => {
  await page.addInitScript((key) => {
    window.localStorage.setItem("deepseek-api-key", key);
  }, KEY);

  let sentBody: { messages: { role: string; content: string }[]; model: string } | null = null;
  let sentAuth: string | null = null;

  await page.route("https://api.deepseek.com/**", async (route) => {
    sentAuth = route.request().headers()["authorization"] ?? null;
    sentBody = route.request().postDataJSON();
    const frames = [
      'data: {"choices":[{"delta":{"content":"Before I answer — "}}]}',
      'data: {"choices":[{"delta":{"content":"what does each variable in that equation do?"}}]}',
      "data: [DONE]",
      "",
    ].join("\n\n");
    await route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream" },
      body: frames,
    });
  });

  await openLecture(page);
  await page.evaluate(() => {
    const video = document.querySelector("video");
    if (video) video.currentTime = 40;
  });
  // Let the media clock publish the new time before anything reads the slide.
  await expect(page.getByAltText(/slide 2 of 11/i)).toBeVisible();

  await page.locator(".drawer-rail").getByRole("button", { name: "Tutor" }).click();
  const tutor = page.getByRole("region", { name: "Tutor" });
  await expect(tutor).toBeVisible();

  await tutor.getByRole("textbox", { name: "Your question" }).fill("Why is xy not linear?");
  await tutor.getByRole("button", { name: "Ask", exact: true }).click();

  await expect(tutor.getByText(/what does each variable in that equation do\?/i)).toBeVisible({
    timeout: 10_000,
  });
  await expect(tutor.getByText("Why is xy not linear?")).toBeVisible();

  // The request carried the reader's key, the model name, and the slide context.
  expect(sentAuth).toBe(`Bearer ${KEY}`);
  expect(sentBody?.model).toBe("deepseek-chat");
  const system = sentBody?.messages[0]?.content ?? "";
  expect(system).toContain("Introduction to linear algebra");
  expect(system).toContain("Never hand over the final answer");
  expect(system).toMatch(/Slide 2 of 11|slide 2 of 11/);
  expect(sentBody?.messages.at(-1)).toEqual({
    role: "user",
    content: "Why is xy not linear?",
  });
});

test("a rejected key explains itself instead of failing silently", async ({ page }) => {
  await page.addInitScript((key) => {
    window.localStorage.setItem("deepseek-api-key", key);
  }, KEY);

  await page.route("https://api.deepseek.com/**", (route) =>
    route.fulfill({
      status: 401,
      headers: { "content-type": "application/json" },
      body: '{"error":{"message":"Authentication Fails"}}',
    }),
  );

  await openLecture(page);
  await page.locator(".drawer-rail").getByRole("button", { name: "Tutor" }).click();
  const tutor = page.getByRole("region", { name: "Tutor" });
  await tutor.getByRole("textbox", { name: "Your question" }).fill("hello");
  await tutor.getByRole("button", { name: "Ask", exact: true }).click();

  await expect(tutor.getByRole("alert")).toContainText(/key was rejected/i);
  await expect(tutor.getByRole("button", { name: /change key/i })).toBeVisible();
});

test("without a key the tutor asks for one instead of erroring", async ({ page }) => {
  await openLecture(page);
  await page.locator(".drawer-rail").getByRole("button", { name: "Tutor" }).click();
  const tutor = page.getByRole("region", { name: "Tutor" });
  await expect(tutor.getByText(/connect your deepseek key/i)).toBeVisible();
  await expect(tutor.getByLabel("API key")).toBeVisible();
  await expect(tutor.getByRole("textbox", { name: "Your question" })).toHaveCount(0);
});
