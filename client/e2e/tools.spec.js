import { expect, pixel, signUp, test } from "./helpers.js";

// A small, valid one-page PDF with correct offsets.
const tinyPdf = (line) => {
  const stream = `BT /F1 12 Tf 50 750 Td (${line}) Tj ET`;
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>",
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
    `<</Length ${stream.length}>>\nstream\n${stream}\nendstream`,
  ];
  let text = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = text.length;
    text += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = text.length;
  const table = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  return Buffer.from(`${text}xref\n0 6\n0000000000 65535 f \n${table}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
};

test("background removal and resume review accept real files and reject fakes", async ({ page }) => {
  await signUp(page, "Dina");
  await page.goto("/ai/remove-background");
  await page.locator("input[type=file]").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: pixel });
  await expect(page.getByText("photo.png · 1×1")).toBeVisible();
  await page.getByRole("button", { name: "Remove background" }).click();
  await expect(page.getByLabel("Compare before and after")).toBeVisible();

  await page.goto("/ai/review-resume");
  const upload = page.locator("input[type=file]");
  await upload.setInputFiles({ name: "fake.pdf", mimeType: "application/pdf", buffer: Buffer.from("not a pdf") });
  await page.getByRole("button", { name: "Review resume" }).click();
  await expect(page.getByText("Upload a PDF file.")).toBeVisible();

  await upload.setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: tinyPdf("React developer") });
  await page.getByRole("button", { name: "Review resume" }).click();
  await expect(page.getByText("Estimated ATS score")).toBeVisible();
  await expect(page.getByText("Add measurable results")).toBeVisible();

  await page.goto("/ai");
  await expect(page.getByRole("link", { name: /Background remover.*1 made\s*1 in 30 days/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Resume review.*1 made\s*1 in 30 days/ })).toBeVisible();

  // Prompt Lab, on the same account.
  await page.goto("/ai/prompt-lab");
  await page.getByLabel("Your idea, in simple words").fill("trip plan for Goa");
  await page.getByLabel("AI tool").selectOption("Claude Code");
  await page.getByRole("button", { name: "Technical" }).click();
  await page.getByRole("button", { name: "Create prompt" }).click();
  await expect(page.getByText("Role: travel planner")).toBeVisible();

  await page.getByRole("button", { name: "Optimise", exact: true }).click();
  await page.getByLabel("Your prompt").fill("Could you please, if you don't mind, help me plan a trip to Goa lasting three days?");
  await page.getByRole("button", { name: "Optimise prompt" }).click();
  await expect(page.getByText(/\d+ → \d+ tokens, \d+% fewer/)).toBeVisible();

  await page.goto("/ai/projects");
  await page.getByRole("button", { name: "Prompt", exact: true }).click();
  await page.getByRole("link", { name: /trip plan for Goa/ }).click();
  await expect(page.getByText("Task: plan three days in Goa")).toBeVisible();
});

test("community: publish an image, then another person likes, saves and comments", async ({ page, browser }) => {
  await signUp(page, "Esha");
  await page.goto("/ai/generate-images");
  await page.getByLabel("Describe your image").fill("A paper boat on a pond");
  await page.getByRole("button", { name: "Generate image" }).click();
  await page.getByRole("button", { name: "Publish to Community" }).click();
  await page.getByRole("dialog").getByLabel("Caption").fill("Paper boat");
  await page.getByRole("dialog").getByLabel(/Tags/).fill("#water, craft");
  await page.getByRole("dialog").getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Published to Community")).toBeVisible();

  const context = await browser.newContext();
  await context.route(/res\.cloudinary\.com/, (route) => route.fulfill({ contentType: "image/png", body: pixel }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  const other = await context.newPage();
  await signUp(other, "Farid");
  await other.goto("/ai/community");
  await expect(other.getByRole("heading", { name: "Paper boat" })).toBeVisible();

  await other.getByRole("button", { name: /^Like \(0\)/ }).click();
  await expect(other.getByRole("button", { name: /^Like \(1\)/ })).toHaveAttribute("aria-pressed", "true");
  await expect(other.getByRole("button", { name: /^Save:/ })).toBeEnabled();
  await other.getByRole("button", { name: /^Save:/ }).click();
  await expect(other.getByRole("button", { name: /^Save:/ })).toHaveAttribute("aria-pressed", "true");

  await other.getByRole("link", { name: /0 comments/ }).click();
  await other.getByLabel("Your comment").fill("Lovely.");
  await other.getByRole("button", { name: "Comment", exact: true }).click();
  await expect(other.getByRole("heading", { name: "Comments (1)" })).toBeVisible();
  // Deleting a comment asks first.
  await other.getByRole("button", { name: /^Delete comment/ }).click();
  await other.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(other.getByRole("heading", { name: "Comments (1)" })).toBeVisible();
  // Someone else's post can be reported, not edited.
  await expect(other.getByRole("button", { name: "Report" })).toBeVisible();
  await expect(other.getByRole("button", { name: "Remove post" })).toHaveCount(0);
  await context.close();

  await page.goto("/ai/community?view=mine");
  await page.getByRole("link", { name: /1 comment/ }).click();
  await page.getByRole("button", { name: "Remove post" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("No posts yet").or(page.getByText("Nothing matches"))).toBeVisible();
});
