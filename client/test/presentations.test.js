import test from "node:test";
import assert from "node:assert";
import { boxes, cropped, move } from "../src/features/presentations/deck.js";

const slide = { layout: "split", title: "T", bullets: ["a", " ", "b"], image: "" };

test("a layout without its picture becomes a plain bullet slide", () => {
  const plain = boxes(slide);
  assert.deepEqual(plain.map((item) => item.kind), ["accent", "title", "bullets"]);
  assert.deepEqual(plain[2].items, ["a", "b"]);
  assert.equal(boxes({ ...slide, image: "u" }).at(-1).kind, "image");
});

test("every box stays on the slide", () => {
  for (const layout of ["title", "bullets", "split", "image"]) {
    for (const item of boxes({ ...slide, layout, image: "u" })) {
      assert.ok(item.x + item.w <= 10 && item.y + item.h <= 5.625, `${layout} ${item.kind}`);
    }
  }
});

test("slides move and pictures are cropped by the image host", () => {
  assert.deepEqual(move([1, 2, 3], 2, 0), [3, 1, 2]);
  assert.match(cropped("https://res.cloudinary.com/x/image/upload/v1/a.png", 5, 2.5), /upload\/c_fill,w_800,h_400,f_jpg\/v1/);
});
