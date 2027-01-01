import { expect, signUp, test } from "./helpers.js";

// Its own address, so the sign-up limit isn't shared with the other tests.
test.use({ extraHTTPHeaders: { "X-Forwarded-For": "10.9.9.8" } });

test("social studio: write, save, edit, plan, find, export and delete", async ({ page }) => {
  await signUp(page, "Sol");
  await page.goto("/ai/social");
  await page.getByRole("textbox", { name: "Topic or article" }).fill("Saving water at home");
  await page.getByRole("textbox", { name: /Campaign/ }).fill("Spring");
  await page.getByRole("button", { name: "Write posts" }).click();

  const first = page.getByRole("listitem", { name: "Post 1" });
  await page.getByRole("button", { name: "#water", exact: true }).click();
  await first.getByRole("button", { name: "Save draft" }).click();
  await first.getByRole("link", { name: "Open draft" }).click();

  const post = page.getByRole("textbox", { name: "Post" });
  await expect(post).toHaveValue("First caption #one\n\n#water");
  // Left straight away, before the autosave timer fires.
  await post.fill("My edited post");
  await page.getByRole("link", { name: "All drafts" }).click();
  await page.getByRole("link", { name: /My edited post/ }).click();
  await expect(post).toHaveValue("My edited post");

  await page.getByLabel(/Planned for/).fill("2027-01-15T09:30");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/Planned for/)).toHaveValue("2027-01-15T09:30");

  await page.goto("/ai/social/calendar");
  await page.clock.setFixedTime(new Date("2027-01-10T12:00:00"));
  await page.reload();
  await expect(page.getByRole("link", { name: /My edited post/ })).toBeVisible();

  await page.goto("/ai/social/drafts");
  await page.getByRole("searchbox", { name: "Search drafts" }).fill("nothing like it");
  await expect(page.getByText("No draft matches these filters.")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search drafts" }).fill("edited");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "CSV" }).click();
  expect((await download).suggestedFilename()).toBe("social-drafts.csv");
  await page.getByRole("button", { name: /Delete draft/ }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No drafts yet")).toBeVisible();
});
