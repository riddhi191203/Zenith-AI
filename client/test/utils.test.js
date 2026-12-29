import test from "node:test";
import assert from "node:assert";
import { attachmentUrl, headingTitle, readingMinutes, splitSections, thumbnail, wordCount, withoutHeadingTitle } from "../src/utils/article.js";
import { parseTags } from "../src/utils/community.js";

const article = "Intro line.\n\n## One\nText\n\n```\n## not a heading\n```\n\n### Two\nMore\n\n**Keywords:** a, b";

test("sections split at headings and keywords, and join back unchanged", () => {
  const sections = splitSections(article);
  assert.equal(sections.length, 4);
  assert.match(sections[1], /not a heading/);
  assert.equal(sections.join("\n"), article);
});

test("words are counted in any script", () => {
  assert.equal(wordCount("It's a well-known fact, 2 times."), 6);
  assert.equal(wordCount("नमस्ते दुनिया"), 2);
  assert.equal(readingMinutes("word ".repeat(600)), 3);
});

test("a leading title is read and removed", () => {
  assert.equal(headingTitle("# **Big** news\n\nBody"), "Big news");
  assert.equal(withoutHeadingTitle("# Title\n\nBody"), "Body");
});

test("only our image addresses are resized or downloaded as files", () => {
  const url = "https://res.cloudinary.com/x/image/upload/v1/a.png";
  assert.equal(thumbnail(url, 800), "https://res.cloudinary.com/x/image/upload/f_auto,q_auto,c_limit,w_800/v1/a.png");
  assert.equal(thumbnail("https://example.com/a.png", 800), "https://example.com/a.png");
  assert.equal(thumbnail(null, 800), undefined);
  assert.match(attachmentUrl(url), /upload\/fl_attachment\//);
});

test("tags are split on commas without the # sign", () => {
  assert.deepEqual(parseTags("#one, two,, #three "), ["one", "two", "three"]);
});
