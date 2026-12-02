"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
global.Astronomy = require("./astronomy.browser.min.js");
const { BMFChart } = require("./chart.js");
global.BMFChart = BMFChart;
const { BMFDesign } = require("./design.js");

test("gate 41 line 1 starts at 2° Aquarius", () => {
  assert.deepEqual(BMFDesign.gateOf(302), { gate: 41, line: 1 });
  assert.deepEqual(BMFDesign.gateOf(84.05), { gate: 12, line: 2 });
  assert.deepEqual(BMFDesign.gateOf(356.05), { gate: 36, line: 4 });
});

test("a noon birth in Paris finds the published profile", () => {
  const chart = BMFDesign.fromBirth({
    year: 1990,
    month: 6,
    day: 15,
    hour: 12,
    minute: 0,
    place: { latitude: 48.86, longitude: 2.35, timezone: "Europe/Paris" },
  });
  const sun = chart.personality.find((row) => row.name === "Sun");
  const designSun = chart.design.find((row) => row.name === "Sun");
  assert.equal(sun.gate, 12);
  assert.equal(sun.line, 2);
  assert.equal(designSun.gate, 36);
  assert.equal(designSun.line, 4);
  assert.equal(chart.profile, "2/4");
  assert.equal(chart.type, "Manifesting Generator");
  assert.equal(chart.authority, "Sacral");
  assert.equal(chart.cross.text, "Right Angle Cross of Eden (12/11 | 36/6)");
});

test("a Melbourne afternoon matches a printed Generator chart", () => {
  const chart = BMFDesign.fromBirth({
    year: 1973,
    month: 9,
    day: 1,
    hour: 12,
    minute: 30,
    place: { latitude: -37.8136, longitude: 144.9631, timezone: "Australia/Melbourne" },
  });
  const sun = chart.personality.find((row) => row.name === "Sun");
  const earth = chart.personality.find((row) => row.name === "Earth");
  const designSun = chart.design.find((row) => row.name === "Sun");
  const designEarth = chart.design.find((row) => row.name === "Earth");
  assert.equal(`${sun.gate}.${sun.line}`, "40.3");
  assert.equal(`${earth.gate}.${earth.line}`, "37.3");
  assert.equal(`${designSun.gate}.${designSun.line}`, "16.6");
  assert.equal(`${designEarth.gate}.${designEarth.line}`, "9.6");
  assert.equal(chart.profile, "3/6");
  assert.equal(chart.type, "Generator");
  assert.equal(chart.authority, "Emotional");
  assert.equal(chart.definition, "Split");
  assert.equal(chart.notSelf, "Frustration");
  assert.equal(chart.cross.text, "Right Angle Cross of Planning (40/37 | 16/9)");
  assert.equal(chart.designWhen.toISOString().slice(0, 16), "1973-06-01T03:49");
});
