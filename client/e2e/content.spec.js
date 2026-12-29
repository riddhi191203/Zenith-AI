import { expect, signUp, test } from "./helpers.js";

test("content studio: write, autosave, reload, save the post, find it in projects", async ({ page }) => {
  await signUp(page, "Bela");
  await page.goto("/ai/content-studio");
  await page.getByLabel("What's it about?").fill("Rainwater");
  await page.getByLabel("Your title").fill("Catching rain at home");
  await page.getByRole("button", { name: "Write article" }).click();
  await expect(page.getByLabel("Section to rewrite")).toBeVisible();

  await page.getByRole("button", { name: "Rewrite section" }).click();
  await expect(page.getByText("This section was rewritten.").first()).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Your title")).toHaveValue("Catching rain at home");
  await expect(page.getByText("This section was rewritten.").first()).toBeVisible();

  await page.evaluate(() => (window.print = () => (window.printed = document.title)));
  await page.getByRole("button", { name: "PDF" }).click();
  await expect.poll(() => page.evaluate(() => window.printed)).toBe("Catching rain at home");

  await page.getByRole("button", { name: "Save post" }).click();
  await expect(page.getByText("Post saved")).toBeVisible();

  await page.goto("/ai/projects");
  await expect(page.getByText("Saved post ·")).toBeVisible();
  await page.getByLabel("Search your work").fill("catching");
  await page.getByRole("link", { name: /Catching rain at home/ }).click();
  await page.getByLabel("Name").fill("Rain barrels");
  await page.getByRole("button", { name: "Rename" }).click();
  await expect(page.getByText("Renamed")).toBeVisible();

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/ai\/projects$/);
  await expect(page.getByRole("link", { name: /Rain barrels/ })).toHaveCount(0);
});

test("blog titles flow into content studio, and old links still work", async ({ page }) => {
  await signUp(page, "Chen");
  await page.goto("/ai/blog-titles");
  await page.getByLabel("Topic or keyword").fill("Composting");
  await page.getByRole("button", { name: "Get titles" }).click();
  await page.getByRole("button", { name: "A second idea", exact: true }).click();
  await page.getByRole("button", { name: "Write in Content Studio" }).click();
  await expect(page.getByLabel("Your title")).toHaveValue("A second idea");

  await page.goto("/ai/write-article");
  await expect(page).toHaveURL(/\/ai\/content-studio$/);
});
