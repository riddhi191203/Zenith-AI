import test from "node:test";
import assert from "node:assert";
import { WORK, linkTo } from "../src/features/workspace/work.js";

test("every kind of item opens somewhere", () => {
  assert.equal(Object.keys(WORK).length, 12);
  assert.deepEqual(linkTo({ type: "draft", id: "4" }), { to: "/ai/content-studio", state: { projectId: 4 } });
  assert.deepEqual(linkTo({ type: "brand", id: "2" }), { to: "/ai/brand/2", state: undefined });
});
