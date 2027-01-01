import { expect, signUp, test } from "./helpers.js";

// Its own address, so the sign-up limit isn't shared with the other tests.
test.use({ extraHTTPHeaders: { "X-Forwarded-For": "10.9.9.7" } });

const file = (name, text) => ({ name, mimeType: "text/plain", buffer: Buffer.from(text) });

test("documents: upload, analyse, ask, compare, export, find and delete", async ({ page }) => {
  await signUp(page, "Dara");
  await page.goto("/ai/documents");
  await page.locator('input[type="file"]').setInputFiles(file("first.txt", "Rain plan. The tap leaks."));
  await expect(page.getByRole("heading", { name: "first.txt" })).toBeVisible();
  await page.getByRole("link", { name: "All documents" }).click();
  await page.locator('input[type="file"]').setInputFiles(file("second.txt", "Another plan about water."));

  await page.getByRole("button", { name: "Analyse" }).click();
  await expect(page.getByText("A short plan for saving water.")).toBeVisible();
  await page.getByRole("textbox", { name: "Ask about this document" }).fill("When is it due?");
  await page.getByRole("button", { name: "Ask" }).click();
  await expect(page.getByText("Fix it this week.")).toBeVisible();
  await page.getByText("Source: Part 1").click();
  await expect(page.getByRole("blockquote")).toContainText("Another plan");

  await page.getByRole("combobox", { name: "Compare with" }).selectOption({ label: "first.txt" });
  await page.getByRole("button", { name: "Compare" }).click();
  await expect(page.getByText("Only one has a date")).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Markdown" }).click();
  expect((await download).suggestedFilename()).toBe("second.md");

  await page.reload();
  await expect(page.getByText("Fix it this week.")).toBeVisible();
  await page.goto("/ai/documents");
  await page.getByRole("searchbox", { name: "Search documents" }).fill("tap leaks");
  await expect(page.getByRole("link", { name: /second\.txt/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Delete document: first.txt" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No document matches.")).toBeVisible();
});
