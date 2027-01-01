import test from "node:test";
import assert from "node:assert";
import { FONTS, checks, contrast, initials, kitFiles, markSvg, palette } from "../src/features/brand/brand.js";

test("contrast follows the WCAG formula", () => {
  assert.equal(contrast("#000000", "#ffffff").toFixed(1), "21.0");
  assert.equal(contrast("#777777", "#ffffff").toFixed(2), "4.48");
});

test("the chosen colour is kept and the others can be read", () => {
  for (const color of ["#ffee00", "#1d4ed8", "#000000", "#ffffff", "#888888"]) {
    for (const scheme of ["complement", "neighbours", "triad", "single"]) {
      const colors = palette(color, scheme);
      assert.equal(colors.primary, color);
      for (const role of ["text", "secondary", "accent"]) assert.ok(contrast(colors[role], colors.background) >= 4.5, `${color} ${scheme} ${role}`);
      // Black or white always reads on the main colour.
      assert.ok(checks(colors)[1].ratio >= 4.5);
    }
  }
});

test("a name can't add markup to a logo", () => {
  const svg = markSvg("circle", '<script x="1">', palette("#1d4ed8", "triad"));
  assert.doesNotMatch(svg, /<script/);
  assert.equal(initials("  rain keep co "), "RK");
});

test("the kit holds the logos, colours and guide", () => {
  const brand = { name: "Rainkeep", tagline: "Every drop", description: "", audience: "", personality: [""], voiceDo: [], voiceDont: [], color: "#1d4ed8", scheme: "single", fonts: Object.keys(FONTS)[0], mark: "wave" };
  const files = kitFiles(brand);
  assert.deepEqual(Object.keys(files), ["logo/mark.svg", "logo/mark-one-colour.svg", "logo/lockup.svg", "colours.css", "colours.json", "guide.md"]);
  assert.match(files["colours.css"], /--brand-primary: #1d4ed8;/);
  assert.doesNotMatch(files["guide.md"], /Personality/);
});
