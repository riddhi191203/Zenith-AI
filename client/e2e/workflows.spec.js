import { expect, signUp, test } from "./helpers.js";

// Its own address, so the sign-up limit isn't shared with the other tests.
test.use({ extraHTTPHeaders: { "X-Forwarded-For": "10.9.9.9" } });

test("workflows: build from the example, run, edit, reload, duplicate and delete", async ({ page }) => {
  await signUp(page, "Wren");
  await page.goto("/ai/workflows");
  await page.getByRole("button", { name: "Start from the example" }).click();
  await expect(page.getByRole("listitem", { name: "Step 5: Export" })).toBeVisible();

  await page.getByRole("textbox", { name: "Topic" }).fill("Saving water at home");
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(page.getByText("5 of 5 steps done")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save to library" })).toBeVisible();

  const captions = page.getByRole("listitem", { name: "Step 3: Social captions" });
  await captions.getByRole("button", { name: "Edit" }).click();
  await captions.getByLabel("Item 1").fill("My own caption");
  await captions.getByRole("button", { name: "Save changes" }).click();
  await page.reload();
  await expect(page.getByText("My own caption")).toBeVisible();
  await expect(captions.getByText("Done, edited")).toBeVisible();
  await captions.getByRole("button", { name: "Run again" }).click();
  await expect(page.getByRole("heading", { name: "Replace your edit?" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();

  await page.getByRole("link", { name: "Article and social pack" }).click();
  await expect(page.getByText("5/5 done")).toBeVisible();

  await page.goto("/ai/workflows");
  await page.getByRole("button", { name: "Duplicate" }).click();
  await expect(page.getByRole("link", { name: /\(copy\)/ })).toBeVisible();
  await page.getByRole("button", { name: "Delete workflow: Article and social pack (copy)" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("link", { name: /\(copy\)/ })).toHaveCount(0);
});
