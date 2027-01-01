import fs from "node:fs";
import { expect, pixel, signUp, test } from "./helpers.js";

// Its own address, so the sign-up limit isn't shared with the other tests.
test.use({ extraHTTPHeaders: { "X-Forwarded-For": "10.9.9.6" } });

test("presentations: write, edit, reorder, add a picture, export and delete", async ({ page, context }) => {
  // The export reads pictures across origins, as the real image host allows.
  await context.route(/res\.cloudinary\.com/, (route) => route.fulfill({ contentType: "image/png", body: pixel, headers: { "Access-Control-Allow-Origin": "*" } }));
  await signUp(page, "Pia");
  await page.goto("/ai/generate-images");
  await page.getByRole("textbox", { name: /Describe/i }).fill("A rain barrel");
  await page.getByRole("button", { name: /^Generate/ }).last().click();
  await expect(page.getByRole("link", { name: "Download" })).toBeVisible();

  await page.goto("/ai/presentations");
  await page.getByRole("textbox", { name: "Topic" }).fill("Saving water");
  await page.getByRole("button", { name: "Write slides" }).click();
  await expect(page.getByRole("button", { name: "Slide 2: Fix leaks" })).toBeVisible();

  await page.getByRole("button", { name: "Slide 2: Fix leaks" }).click();
  await page.getByRole("textbox", { name: "Slide title" }).fill("Stop the leaks");
  await page.getByRole("button", { name: "Move slide later" }).click();
  await page.getByRole("combobox", { name: "Layout" }).selectOption("split");
  await page.getByRole("button", { name: /Use image/ }).first().click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Slide 3: Stop the leaks" }).click();
  await expect(page.getByRole("combobox", { name: "Layout" })).toHaveValue("split");

  await page.getByRole("button", { name: "Add slide" }).click();
  await expect(page.getByText("Slide 4 of 4")).toBeVisible();
  await page.getByRole("button", { name: "Delete slide" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("Slide 3 of 3")).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "PowerPoint" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("Saving water.pptx");
  // A PowerPoint file is a zip holding one XML file a slide, and the picture.
  const text = fs.readFileSync(await file.path()).toString("latin1");
  expect(text.startsWith("PK")).toBe(true);
  for (const part of ["ppt/slides/slide3.xml", "ppt/media/"]) expect(text).toContain(part);

  await page.evaluate(() => (window.print = () => (window.printed = document.querySelectorAll(".print-only > div").length)));
  await page.getByRole("button", { name: "PDF" }).click();
  await expect.poll(() => page.evaluate(() => window.printed)).toBe(3);

  await page.getByRole("link", { name: "All presentations" }).click();
  await page.getByRole("button", { name: "Delete presentation: Saving water" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No presentations yet")).toBeVisible();
});
