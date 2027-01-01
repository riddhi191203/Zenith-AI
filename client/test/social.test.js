import test from "node:test";
import assert from "node:assert";
import { filterDrafts, fromLocalInput, length, monthDays, toCsv, toLocalInput, toMarkdown } from "../src/features/social/social.js";

const drafts = [
  { platform: "X", campaign: "Launch", body: 'Say "hi"', scheduled_at: "2027-03-05T10:00:00.000Z" },
  { platform: "LinkedIn", campaign: "", body: "=SUM(A1)", scheduled_at: null },
];

test("drafts are searched and filtered together", () => {
  assert.equal(filterDrafts(drafts, {}).length, 2);
  assert.deepEqual(filterDrafts(drafts, { q: "LAUNCH", platform: "X", when: "planned" }), [drafts[0]]);
  assert.deepEqual(filterDrafts(drafts, { when: "unplanned" }), [drafts[1]]);
});

test("CSV escapes quotes and disarms formulas", () => {
  const csv = toCsv(drafts);
  assert.match(csv, /"Say ""hi"""/);
  assert.match(csv, /"'=SUM\(A1\)"/);
  assert.match(toMarkdown(drafts), /^## X \(Launch, planned for /);
});

test("a planned time survives the trip to the date field and back", () => {
  assert.equal(fromLocalInput(toLocalInput(drafts[0].scheduled_at)), drafts[0].scheduled_at);
  assert.equal(fromLocalInput(""), null);
});

test("a month is whole weeks starting on Monday", () => {
  const days = monthDays(2027, 1);
  assert.equal(days.length % 7, 0);
  assert.equal(days[0].getDay(), 1);
  assert.equal(days.filter((day) => day.getMonth() === 1).length, 28);
  assert.equal(length("a👍"), 2);
});
