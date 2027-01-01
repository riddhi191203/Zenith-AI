import test from "node:test";
import assert from "node:assert";
import { toMarkdown } from "../src/features/documents/export.js";

test("the export carries references and says when nothing was found", () => {
  const text = toMarkdown("plan.txt", { summary: "S", keyPoints: [{ text: "K", ref: "Page 2" }], actions: [] }, [
    { question: "Why?", answer: { found: false, answer: "", sources: [] } },
    { other: "b.txt", answer: { similarities: ["Same"], differences: ["Not"] } },
  ]);
  assert.match(text, /- K \(Page 2\)/);
  assert.match(text, /### Why\?\n\nThe document doesn't cover this\./);
  assert.match(text, /### Compared with b\.txt/);
  assert.doesNotMatch(text, /Action items/);
});
