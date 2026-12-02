"use strict";

const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";

const form = document.querySelector("#chart-form");
const nameInput = document.querySelector("#name");
const monthInput = document.querySelector("#month");
const dayInput = document.querySelector("#day");
const yearInput = document.querySelector("#year");
const timeInput = document.querySelector("#time");
const unknownInput = document.querySelector("#time-unknown");
const placeInput = document.querySelector("#place");
const placeList = document.querySelector("#place-list");
const placePicked = document.querySelector("#place-picked");
const castButton = document.querySelector("#cast");
const readingTabs = [...document.querySelectorAll(".reading-tabs [role='tab']")];
const genePanel = document.querySelector("#genes");
const designPanel = document.querySelector("#design");
let activeReading = "chart";

const TAB_LABEL = {
  chart: "Cast the chart",
  angels: "Show my angels",
  genes: "Show the Gene chart",
  design: "Show Human Design",
};
const statusLine = document.querySelector("#status");
const reading = document.querySelector("#reading");
const angelsPanel = document.querySelector("#angels");

keepDigits(dayInput, 2);
keepDigits(yearInput, 4);

let selectedPlace = null;
let placeQuery = 0;
let placeController = null;
let chartController = null;
let requestSeq = 0;
let highlighted = -1;

unknownInput.addEventListener("change", () => {
  const unknown = unknownInput.checked;
  timeInput.disabled = unknown;
  timeInput.required = !unknown;
  if (unknown) timeInput.value = "";
});

let natalSaveTimer = 0;
let restoringNatal = false;

function scheduleNatalSave() {
  if (restoringNatal) return;
  window.clearTimeout(natalSaveTimer);
  natalSaveTimer = window.setTimeout(saveNatalForm, 200);
}

function saveNatalForm() {
  const clock = BMFChart.parseClock(timeInput.value);
  writeNatalCookie({
    name: nameInput.value,
    month: monthInput.value,
    day: dayInput.value,
    year: yearInput.value,
    time: clock ? `${String(clock.hour).padStart(2, "0")}:${String(clock.minute).padStart(2, "0")}` : "",
    timeUnknown: unknownInput.checked,
    placeText: selectedPlace ? "" : placeInput.value,
    place: selectedPlace,
  });
}

form.addEventListener("input", scheduleNatalSave);
form.addEventListener("change", scheduleNatalSave);

placeInput.addEventListener("input", () => {
  selectedPlace = null;
  placePicked.textContent = "Choose a place from the list so the chart has coordinates.";
  const query = placeInput.value.trim();
  if (query.length < 2) {
    closePlaces();
    return;
  }
  const ticket = ++placeQuery;
  window.setTimeout(() => {
    if (ticket === placeQuery) searchPlaces(query, ticket);
  }, 250);
});

placeInput.addEventListener("keydown", (event) => {
  const options = [...placeList.querySelectorAll("button")];
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    if (placeList.hidden || !options.length) return;
    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    highlighted = (highlighted + direction + options.length) % options.length;
    markHighlighted(options);
  } else if (event.key === "Enter" && !placeList.hidden && options[highlighted]) {
    event.preventDefault();
    options[highlighted].click();
  } else if (event.key === "Escape") {
    closePlaces();
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".combo")) closePlaces();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  showActiveReading();
});

readingTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectReading(tab.dataset.reading));
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const next = readingTabs[(index + direction + readingTabs.length) % readingTabs.length];
    selectReading(next.dataset.reading);
    next.focus();
  });
});

function selectReading(reading) {
  activeReading = reading;
  readingTabs.forEach((tab) => {
    const on = tab.dataset.reading === reading;
    tab.setAttribute("aria-selected", on ? "true" : "false");
    tab.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    if (panel) panel.hidden = !on;
  });
  castButton.textContent = TAB_LABEL[reading];
  const needsPlace = reading !== "angels";
  nameInput.required = needsPlace;
  placeInput.required = needsPlace;
}

function showActiveReading() {
  if (activeReading === "chart") castChart();
  else if (activeReading === "angels") showMyAngels();
  else showSymbolReading(activeReading);
}

let angelIndex = null;

function birthMoment() {
  const birth = BMFChart.parseBirthDate(monthInput.value, dayInput.value, yearInput.value);
  if (birth.error) return { error: birth.error };
  const timeKnown = !unknownInput.checked;
  let hour = 12;
  let minute = 0;
  if (timeKnown) {
    const clock = BMFChart.parseClock(timeInput.value);
    if (!clock) return { error: "Enter a birth time such as 3:15 pm, or mark the time as unknown." };
    hour = clock.hour;
    minute = clock.minute;
  }
  return {
    date: new Date(birth.year, birth.month - 1, birth.day, hour, minute),
    timeKnown,
  };
}

async function showMyAngels() {
  const birth = birthMoment();
  if (birth.error) {
    setStatus(birth.error, "error");
    return;
  }
  castButton.disabled = true;
  setStatus("");
  try {
    if (!angelIndex) angelIndex = createAngelIndex(await loadAngelCatalog());
    const sets = [
      angelSet("My angels", "The angels for this birth", birth.date, birth.timeKnown ? "" : "The birth time is missing, so these angels are read for noon."),
    ];
    if (effectiveShowCurrentAngels()) {
      sets.push(angelSet("This moment", "The angels for the current time", new Date(), ""));
    }
    hideOtherReadings("angels");
    angelsPanel.replaceChildren(...sets);
    angelsPanel.hidden = false;
    angelsPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch {
    setStatus("The angel list could not be read.", "error");
  } finally {
    castButton.disabled = false;
  }
}

function hideOtherReadings(keep) {
  if (keep !== "angels") angelsPanel.hidden = true;
  if (keep !== "chart") reading.hidden = true;
  if (keep !== "genes") genePanel.hidden = true;
  if (keep !== "design") designPanel.hidden = true;
}

function showSymbolReading(kind) {
  const person = readPerson();
  if (person.error) {
    setStatus(person.error, "error");
    return;
  }
  const chart = BMFDesign.fromBirth(person);
  if (chart.error) {
    setStatus(chart.error, "error");
    return;
  }
  setStatus("");
  hideOtherReadings(kind);
  if (kind === "genes") renderGeneChart(chart, person);
  else renderHumanDesign(chart, person);
}

const CENTER_LABEL = {
  Head: "Head",
  Ajna: "Ajna",
  Throat: "Throat",
  G: "G",
  Heart: "Heart",
  Sacral: "Sacral",
  Spleen: "Spleen",
  Solar: "Solar Plexus",
  Root: "Root",
};

const PLANET_LABEL = {
  Sun: "Sun",
  Earth: "Earth",
  Moon: "Moon",
  NorthNode: "North Node",
  SouthNode: "South Node",
  Mercury: "Mercury",
  Venus: "Venus",
  Mars: "Mars",
  Jupiter: "Jupiter",
  Saturn: "Saturn",
  Uranus: "Uranus",
  Neptune: "Neptune",
  Pluto: "Pluto",
};

function symbolNote(person) {
  if (person.timeKnown) return "";
  return "The birth time is missing, so this reading uses noon at the birthplace. The Moon and the design moment can move when the clock time is known.";
}

function formatZoneTime(date, timeZone) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: timeZone || "UTC",
      dateStyle: "long",
      timeStyle: "short",
    }).format(date);
  } catch {
    return date.toUTCString();
  }
}

function svgEl(name, attrs, parent) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value != null) node.setAttribute(key, String(value));
  }
  if (parent) parent.append(node);
  return node;
}

function skyPoint(cx, cy, radius, lon) {
  const theta = ((180 + lon) * Math.PI) / 180;
  return [cx + radius * Math.cos(theta), cy - radius * Math.sin(theta)];
}

function ringSlice(lon0, lon1, outer, inner, c) {
  const [x0, y0] = skyPoint(c, c, outer, lon0);
  const [x1, y1] = skyPoint(c, c, outer, lon1);
  const [x2, y2] = skyPoint(c, c, inner, lon1);
  const [x3, y3] = skyPoint(c, c, inner, lon0);
  return `M ${x0} ${y0} A ${outer} ${outer} 0 0 0 ${x1} ${y1} L ${x2} ${y2} A ${inner} ${inner} 0 0 1 ${x3} ${y3} Z`;
}

function mandalaFigure(chart, caption) {
  const size = 680;
  const c = 340;
  const svg = svgEl("svg", { viewBox: `0 0 ${size} ${size}`, role: "img" });
  svg.setAttribute("aria-label", caption);
  svgEl("circle", { cx: c, cy: c, r: 318, class: "wheel-paper" }, svg);
  for (let index = 0; index < 12; index += 1) {
    const sign = BMFChart.SIGNS[index];
    const path = svgEl("path", {
      d: ringSlice(index * 30, (index + 1) * 30, 312, 262, c),
      class: `sign-sector sign-${BMFChart.ELEMENT[sign]}`,
    }, svg);
    svgEl("title", {}, path).textContent = sign;
    const [x, y] = skyPoint(c, c, 288, index * 30 + 15);
    const glyph = svgEl("text", {
      x, y, class: "sign-glyph", "text-anchor": "middle", "dominant-baseline": "central",
    }, svg);
    glyph.textContent = BMFChart.SIGN_GLYPH[sign];
  }
  const born = new Set(chart.personality.map((row) => row.gate));
  const earlier = new Set(chart.design.map((row) => row.gate));
  for (let index = 0; index < 64; index += 1) {
    const start = (302 + index * 5.625) % 360;
    const gate = BMFDesign.ORDER[index];
    if (born.has(gate)) {
      svgEl("path", { d: ringSlice(start, start + 5.625, 258, 236, c), class: "mandala-birth-arc" }, svg);
    }
    if (earlier.has(gate)) {
      svgEl("path", { d: ringSlice(start, start + 5.625, 234, 214, c), class: "mandala-design-arc" }, svg);
    }
    const [x, y] = skyPoint(c, c, 246, start + 2.8125);
    const label = svgEl("text", {
      x, y,
      class: born.has(gate) || earlier.has(gate) ? "mandala-num on" : "mandala-num",
      "text-anchor": "middle",
      "dominant-baseline": "central",
    }, svg);
    label.textContent = String(gate);
  }
  placeSkyDots(svg, chart.personality, "mandala-birth", 198, c);
  placeSkyDots(svg, chart.design, "mandala-design", 176, c);
  svgEl("circle", { cx: c, cy: c, r: 78, class: "wheel-paper wheel-line" }, svg);
  const sun = chart.personality.find((row) => row.name === "Sun");
  const designSun = chart.design.find((row) => row.name === "Sun");
  const hub = svgEl("text", {
    x: c, y: c - 8, class: "mandala-hub", "text-anchor": "middle",
  }, svg);
  hub.textContent = `Birth Sun ${sun.gate}.${sun.line}`;
  const hub2 = svgEl("text", {
    x: c, y: c + 14, class: "mandala-hub design", "text-anchor": "middle",
  }, svg);
  hub2.textContent = `Design Sun ${designSun.gate}.${designSun.line}`;
  const figure = el("figure", { class: "wheel-wrap" });
  figure.append(svg);
  figure.append(el("figcaption", { text: caption }));
  return figure;
}

function placeSkyDots(svg, rows, className, radius, c) {
  const groups = new Map();
  rows.forEach((row) => {
    const key = Math.round(row.lon);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  });
  for (const list of groups.values()) {
    list.forEach((row, index) => {
      const [x, y] = skyPoint(c, c, radius - index * 12, row.lon);
      const dot = svgEl("circle", {
        cx: x,
        cy: y,
        r: row.name === "Sun" || row.name === "Earth" ? 6.5 : 4,
        class: className,
      }, svg);
      svgEl("title", {}, dot).textContent = `${PLANET_LABEL[row.name] || row.name} ${row.gate}.${row.line}`;
    });
  }
}

const BODY = {
  Head: { c: [200, 52], points: "200,16 148,92 252,92" },
  Ajna: { c: [200, 132], points: "148,104 252,104 200,168" },
  Throat: { c: [200, 228], points: "152,184 248,184 248,272 152,272" },
  G: { c: [200, 348], points: "200,286 258,348 200,410 142,348" },
  Heart: { c: [318, 338], points: "268,304 268,372 348,338" },
  Spleen: { c: [78, 392], points: "18,348 128,308 128,478" },
  Sacral: { c: [200, 478], points: "152,430 248,430 248,526 152,526" },
  Solar: { c: [318, 488], points: "268,444 368,444 318,540" },
  Root: { c: [200, 600], points: "152,556 248,556 248,644 152,644" },
};

const CENTER_FILL = {
  Head: "head", Ajna: "ajna", Throat: "throat", G: "g", Heart: "heart",
  Sacral: "sacral", Spleen: "spleen", Solar: "solar", Root: "root",
};

// Gate numbers sit on the channel they belong to, just inside their center.
const GATE_AT = {
  64: [166, 82], 61: [200, 34], 63: [234, 82],
  47: [166, 114], 24: [200, 114], 4: [234, 114],
  17: [174, 128], 43: [200, 148], 11: [226, 128],
  62: [166, 198], 23: [200, 198], 56: [224, 198],
  16: [156, 226], 20: [152, 268],
  31: [172, 252], 8: [200, 252], 33: [232, 266],
  45: [248, 210], 12: [238, 230], 35: [242, 252],
  7: [178, 312], 1: [200, 300], 13: [222, 312],
  10: [168, 330], 25: [236, 326],
  15: [186, 374], 2: [200, 396], 46: [224, 384],
  21: [290, 316], 51: [268, 316], 26: [280, 360], 40: [330, 336],
  48: [124, 318], 57: [46, 370], 44: [102, 406], 50: [120, 386],
  18: [92, 422], 28: [126, 416], 32: [118, 460],
  5: [186, 466], 14: [200, 444], 29: [224, 444],
  34: [164, 472], 59: [240, 472], 27: [230, 492],
  9: [178, 518], 3: [200, 516], 42: [224, 516],
  6: [292, 476], 22: [280, 456], 36: [358, 456],
  37: [304, 508], 55: [326, 508], 49: [314, 532], 30: [338, 472],
  52: [164, 568], 60: [196, 580], 53: [220, 568],
  58: [160, 600], 38: [202, 634], 54: [226, 602],
  39: [244, 568], 19: [186, 618], 41: [236, 632],
};

const PLANET_GLYPH = {
  Sun: "☉", Earth: "⊕", Moon: "☽", NorthNode: "☊", SouthNode: "☋",
  Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄",
  Uranus: "♅", Neptune: "♆", Pluto: "♇",
};

const STRATEGY_LABEL = {
  "Wait to respond": "To respond",
  "Inform before acting": "To inform",
  "Wait for the invitation": "Wait for the invitation",
  "Wait through a lunar cycle": "Wait a lunar cycle",
};

const AUTHORITY_LABEL = {
  Emotional: "Emotional — Solar Plexus",
  Sacral: "Sacral",
  Splenic: "Splenic",
  Ego: "Ego",
  "Self-projected": "Self-projected",
  Lunar: "Lunar",
  Outer: "Outer",
};

const DEFINITION_LABEL = {
  None: "No definition",
  Single: "Single definition",
  Split: "Split definition",
  "Triple split": "Triple split definition",
  "Quadruple split": "Quadruple split definition",
};

function bodygraphFigure(chart) {
  const svg = svgEl("svg", { viewBox: "-198 -28 796 700", role: "img" });
  svg.setAttribute("aria-label", `${chart.type}. ${chart.defined.length} centers defined.`);
  const clip = svgEl("clipPath", { id: "hd-body-clip" }, svgEl("defs", {}, svg));
  svgEl("polygon", { points: "200,-20 -190,656 590,656" }, clip);
  svgEl("polygon", { points: "200,-20 -190,656 590,656", class: "body-ground" }, svg);
  svgEl("path", {
    d: [
      "M206,-12",
      "C228,4 246,32 250,60",
      "C254,88 246,110 262,126",
      "C274,140 280,156 274,174",
      "L270,210",
      "L364,250",
      "C382,266 374,288 346,306",
      "C400,390 456,500 512,630",
      "L488,648",
      "L-88,648",
      "L-112,630",
      "C-56,500 0,390 54,306",
      "C26,288 18,266 36,250",
      "L124,210",
      "L116,194",
      "L104,182",
      "L100,170",
      "L112,156",
      "L138,140",
      "C158,124 176,88 188,50",
      "C196,24 202,4 206,-12",
      "Z",
    ].join(" "),
    class: "body-figure",
    "clip-path": "url(#hd-body-clip)",
  }, svg);
  const defined = new Set(chart.defined);
  const complete = new Map();
  chart.channels.forEach((channel) => {
    complete.set(channel.gates.slice().sort((a, b) => a - b).join("-"), channel);
  });
  const personality = new Map();
  const design = new Map();
  chart.personality.forEach((row) => {
    if (!personality.has(row.gate)) personality.set(row.gate, []);
    personality.get(row.gate).push(row.line);
  });
  chart.design.forEach((row) => {
    if (!design.has(row.gate)) design.set(row.gate, []);
    design.get(row.gate).push(row.line);
  });
  function strokeFor(gate) {
    const born = personality.has(gate);
    const earlier = design.has(gate);
    if (born && earlier) return "both";
    if (born) return "personality";
    if (earlier) return "design";
    return "";
  }
  function drawSpan(x1, y1, x2, y2, tone) {
    if (!tone) {
      svgEl("line", { x1, y1, x2, y2, class: "body-channel open-edge" }, svg);
      svgEl("line", { x1, y1, x2, y2, class: "body-channel open" }, svg);
      return;
    }
    if (tone === "both") {
      svgEl("line", { x1, y1, x2, y2, class: "body-channel design" }, svg);
      svgEl("line", { x1, y1, x2, y2, class: "body-channel personality striped" }, svg);
      return;
    }
    svgEl("line", {
      x1, y1, x2, y2,
      class: tone === "design" ? "body-channel design" : "body-channel personality",
    }, svg);
  }
  function drawLink(x1, y1, x2, y2, toneA, toneB) {
    if (!toneA || !toneB) {
      drawSpan(x1, y1, x2, y2, "");
      return;
    }
    if (toneA === toneB && toneA !== "both") {
      drawSpan(x1, y1, x2, y2, toneA);
      return;
    }
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    drawSpan(x1, y1, mx, my, toneA);
    drawSpan(mx, my, x2, y2, toneB);
  }
  Object.entries(BODY).forEach(([name, shape]) => {
    const polygon = svgEl("polygon", {
      points: shape.points,
      class: defined.has(name)
        ? `body-center ${CENTER_FILL[name]} defined`
        : `body-center ${CENTER_FILL[name]} open`,
    }, svg);
    svgEl("title", {}, polygon).textContent = CENTER_LABEL[name] || name;
  });
  BMFDesign.CHANNELS.forEach(([a, b]) => {
    const key = [a, b].sort((x, y) => x - y).join("-");
    if (complete.has(key)) return;
    const [x1, y1] = GATE_AT[a];
    const [x2, y2] = GATE_AT[b];
    drawLink(x1, y1, x2, y2, "", "");
  });
  chart.channels.forEach((channel) => {
    const [a, b] = channel.gates;
    const [x1, y1] = GATE_AT[a];
    const [x2, y2] = GATE_AT[b];
    drawLink(x1, y1, x2, y2, strokeFor(a), strokeFor(b));
  });
  Object.entries(GATE_AT).forEach(([gate, point]) => {
    const number = Number(gate);
    const born = personality.get(number);
    const earlier = design.get(number);
    let x = point[0];
    let y = point[1];
    let tone = "body-gate";
    if (born && earlier) tone = "body-gate both";
    else if (born) tone = "body-gate born";
    else if (earlier) tone = "body-gate earlier";
    const text = svgEl("text", {
      x, y, class: tone, "text-anchor": "middle", "dominant-baseline": "central",
      stroke: "#fffaf3", "stroke-width": "3", "paint-order": "stroke",
    }, svg);
    text.textContent = String(number);
    const title = [];
    if (born) title.push(`Birth ${number}.${born.join(",")}`);
    if (earlier) title.push(`Design ${number}.${earlier.join(",")}`);
    if (title.length) svgEl("title", {}, text).textContent = title.join(" · ");
  });
  const figure = el("figure", { class: "bodygraph-wrap" });
  figure.append(svg);
  return figure;
}

const GK_LAYOUT = {
  "Life’s Work": { x: 400, y: 72, fill: "#4d7eae" },
  Pearl: { x: 400, y: 214, fill: "#4d7eae" },
  Culture: { x: 590, y: 246, fill: "#2f8f8a" },
  Evolution: { x: 748, y: 360, fill: "#5f8f58" },
  Vocation: { x: 214, y: 300, fill: "#c45b68" },
  Radiance: { x: 64, y: 430, fill: "#5f8f58" },
  SQ: { x: 400, y: 392, fill: "#c45b68" },
  IQ: { x: 214, y: 470, fill: "#c47a9a" },
  EQ: { x: 560, y: 470, fill: "#c45b68" },
  Attraction: { x: 150, y: 610, fill: "#5f8f58" },
  Purpose: { x: 330, y: 748, fill: "#5f8f58" },
};

const GK_LINKS = [
  ["Life’s Work", "Radiance"],
  ["Life’s Work", "Evolution"],
  ["Radiance", "Purpose"],
  ["Evolution", "Purpose"],
  ["Life’s Work", "Pearl"],
  ["Pearl", "Culture"],
  ["Culture", "Evolution"],
  ["Pearl", "Vocation"],
  ["Vocation", "SQ"],
  ["SQ", "EQ"],
  ["SQ", "IQ"],
  ["IQ", "Attraction"],
  ["Attraction", "Radiance"],
  ["Attraction", "Purpose"],
];

function geneSpheres(chart) {
  const map = {};
  chart.sequences.forEach((sequence) => {
    sequence.spheres.forEach((sphere) => { map[sphere.name] = sphere; });
  });
  return map;
}

function profileFigure(chart) {
  const spheres = geneSpheres(chart);
  const svg = svgEl("svg", { viewBox: "0 0 820 860", role: "img" });
  svg.setAttribute("aria-label", "The eleven Gene Keys spheres, arranged as the hologenetic profile.");
  const radius = 28;
  GK_LINKS.forEach(([from, to]) => {
    const a = GK_LAYOUT[from];
    const b = GK_LAYOUT[to];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    svgEl("line", {
      x1: a.x + (dx / len) * radius,
      y1: a.y + (dy / len) * radius,
      x2: b.x - (dx / len) * radius,
      y2: b.y - (dy / len) * radius,
      class: "gk-link",
    }, svg);
  });
  Object.entries(GK_LAYOUT).forEach(([name, place]) => {
    const sphere = spheres[name];
    if (!sphere) return;
    svgEl("circle", { cx: place.x, cy: place.y, r: radius, fill: place.fill, class: "gk-orb" }, svg);
    const key = svgEl("text", {
      x: place.x, y: place.y, class: "gk-key", "text-anchor": "middle", "dominant-baseline": "central",
    }, svg);
    key.textContent = `${sphere.gate}.${sphere.line}`;
    const title = svgEl("text", {
      x: place.x, y: place.y - radius - 8, class: "gk-name", "text-anchor": "middle",
    }, svg);
    title.textContent = name;
    const lines = [
      ["★", sphere.siddhi],
      ["△", sphere.gift],
      ["▽", sphere.shadow],
    ];
    lines.forEach(([mark, word], index) => {
      const row = svgEl("text", {
        x: place.x, y: place.y + radius + 16 + index * 12, class: "gk-freq", "text-anchor": "middle",
      }, svg);
      row.textContent = `${mark} ${word}`;
    });
  });
  const figure = el("figure", { class: "gk-profile" });
  figure.append(svg);
  figure.append(el("figcaption", {
    text: "The profile. Life’s Work, Evolution, Radiance, and Purpose form the outer triangle. Pearl, Culture, and Vocation sit inside it. Attraction, IQ, EQ, and SQ are the Venus path. A star is the siddhi, an upward triangle the gift, and a downward triangle the shadow. The names are Richard Rudd’s.",
  }));
  return figure;
}

function renderGeneChart(chart, person) {
  const header = el("header", {});
  header.append(el("p", { class: "eyebrow", text: "Gene chart" }));
  header.append(el("h2", { text: `${person.name}’s Gene Keys` }));
  header.append(el("p", { class: "reading-meta", text: `${person.dateLabel} · ${person.timeLabel} · ${person.placeLabel}` }));
  const note = symbolNote(person);
  if (note) header.append(el("p", { class: "warning", text: note }));
  header.append(el("p", {
    class: "hint",
    text: "Each key is a spectrum: the shadow, the gift, and the siddhi. The names are Richard Rudd’s. The page calculates which keys belong to this birth. It is a contemplative map, not a measurement of the body.",
  }));
  const profile = profileFigure(chart);
  const wheel = mandalaFigure(chart, "The 64 Gene Keys in order around the Sun. Aries is on the left. Blue is the birth. Pink is 88° earlier. The larger dots are the Sun and the Earth.");
  const blocks = chart.sequences.map((sequence) => {
    const block = el("section", { class: "angel-set" });
    block.append(el("h3", { text: `${sequence.name} Sequence` }));
    block.append(el("p", { class: "reading-meta", text: sequence.note }));
    const grid = el("div", { class: "big-three" });
    sequence.spheres.forEach((sphere) => {
      const card = el("article", { class: "sign-card" });
      card.append(el("p", { class: "eyebrow", text: sphere.name }));
      card.append(el("h3", { text: `${sphere.gate}.${sphere.line}` }));
      card.append(el("p", { class: "sphere-line", text: `Shadow ${sphere.shadow}` }));
      card.append(el("p", { class: "sphere-line", text: `Gift ${sphere.gift}` }));
      card.append(el("p", { class: "sphere-line", text: `Siddhi ${sphere.siddhi}` }));
      card.append(el("p", { class: "hint", text: sphere.sentence }));
      grid.append(card);
    });
    block.append(grid);
    return block;
  });
  genePanel.replaceChildren(header, profile, wheel, ...blocks);
  genePanel.hidden = false;
  genePanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderHumanDesign(chart, person) {
  const header = el("header", {});
  header.append(el("p", { class: "eyebrow", text: "Human Design" }));
  header.append(el("h2", { text: `${person.name}’s Human Design` }));
  const note = symbolNote(person);
  if (note) header.append(el("p", { class: "warning", text: note }));
  const birthUtc = BMFChart.civilToUtc(
    person.year, person.month, person.day, person.hour, person.minute, person.timezone,
  );
  const facts = el("div", { class: "hd-facts" });
  const left = el("div", {});
  [
    ["Type", chart.type],
    ["Profile", chart.profile],
    ["Definition", DEFINITION_LABEL[chart.definition] || chart.definition],
    ["Authority", AUTHORITY_LABEL[chart.authority] || chart.authority],
    ["Strategy", STRATEGY_LABEL[chart.strategy] || chart.strategy],
    ["Not-self theme", chart.notSelf],
    ["Incarnation cross", chart.cross?.text || ""],
  ].forEach(([label, value]) => left.append(sheetFact(label, value)));
  const right = el("div", {});
  [
    ["Birth, local", `${person.dateLabel}, ${person.timeLabel}`],
    ["Birth, universal", formatZoneTime(birthUtc, "UTC")],
    ["Design, universal", formatZoneTime(chart.designWhen, "UTC")],
    ["Birthplace", person.placeLabel],
    ["Time zone", zoneCaption(birthUtc, person.timezone)],
  ].forEach(([label, value]) => right.append(sheetFact(label, value)));
  facts.append(left, right);
  const board = el("div", { class: "hd-board" });
  board.append(planetColumn("Design", "design", "88° of solar arc earlier", chart.design));
  board.append(bodygraphFigure(chart));
  board.append(planetColumn("Personality", "personality", "The birth moment", chart.personality));
  const centers = el("div", { class: "center-map" });
  chart.centers.forEach((center) => {
    centers.append(el("span", {
      class: center.defined ? "center-pill defined" : "center-pill",
      text: CENTER_LABEL[center.name] || center.name,
    }));
  });
  const channels = el("p", {
    class: "reading-meta",
    text: chart.channels.length
      ? `Channels ${chart.channels.map((channel) => channel.gates.join("–")).join(", ")}`
      : "No channel is complete.",
  });
  const wheel = mandalaFigure(chart, "The 64 gates in order around the Sun. Aries is on the left. Blue is the birth. Pink is 88° earlier.");
  header.append(el("p", {
    class: "hint",
    text: "A white line joins two gates that are not both active. A black line means both gates come from the birth, and a red line means both come from the design moment. A line that changes halfway has one gate from each. Black numbers are the birth and red numbers are the design moment. An R after a gate means that planet is retrograde. The gates come from the tropical zodiac, so eastern timing does not move them. Some programs use the true lunar node, and this page uses the mean node, so a node gate can differ.",
  }));
  designPanel.replaceChildren(header, facts, board, centers, channels, wheel);
  designPanel.hidden = false;
  designPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function sheetFact(label, value) {
  const row = el("p", { class: "hd-fact" });
  row.append(el("span", { text: label }));
  row.append(document.createTextNode(value));
  return row;
}

function zoneCaption(date, timeZone) {
  if (!timeZone) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone, timeZoneName: "shortOffset", hour: "2-digit",
    }).formatToParts(date);
    const offset = (parts.find((part) => part.type === "timeZoneName")?.value || "").replace("GMT", "UT ");
    return offset ? `${timeZone} (${offset})` : timeZone;
  } catch {
    return timeZone;
  }
}

function planetColumn(title, tone, note, rows) {
  const column = el("section", { class: `hd-side ${tone}` });
  column.append(el("h3", { text: title }));
  column.append(el("p", { class: "hint", text: note }));
  const list = el("ol", {});
  rows.forEach((row) => {
    const item = el("li", {});
    item.append(el("span", { class: "hd-glyph", text: PLANET_GLYPH[row.name] || "" }));
    item.append(el("span", { text: `${row.gate}.${row.line}${row.retrograde ? " R" : ""}` }));
    item.title = `${PLANET_LABEL[row.name] || row.name}, gate ${row.gate} line ${row.line}${row.retrograde ? ", retrograde" : ""}`;
    list.append(item);
  });
  column.append(list);
  return column;
}

async function loadAngelCatalog() {
  const response = await fetch("angels.json");
  if (!response.ok) throw new Error("angels");
  return response.json();
}

function angelSet(eyebrow, heading, date, note) {
  const found = angelIndex.at(date);
  const block = el("section", { class: "angel-set" });
  const header = el("header", {});
  header.append(el("p", { class: "eyebrow", text: eyebrow }));
  header.append(el("h2", { text: heading }));
  header.append(el("p", { class: "reading-meta", text: formatAngelWhen(date) }));
  if (note) header.append(el("p", { class: "warning", text: note }));
  const grid = el("div", { class: "big-three" });
  grid.append(angelCard("Intellect", [found.intellect]));
  grid.append(angelCard("Guardian", [found.guardian]));
  grid.append(angelCard("Heart", found.heart));
  block.append(header, grid);
  return block;
}

function angelCard(kind, matches) {
  const card = el("article", { class: "sign-card angel-card" });
  card.append(el("p", { class: "eyebrow", text: kind }));
  const present = matches.filter((match) => match && match.angel);
  if (!present.length) {
    card.append(el("p", { text: "No angel is listed for this moment." }));
    return card;
  }
  present.forEach((match, index) => {
    const block = el("div", { class: index ? "angel-pair" : "" });
    block.append(el("h3", { text: match.angel.name }));
    block.append(el("p", { class: "number", text: `Angel ${match.angel.number} · ${match.angel.pronunciation}` }));
    block.append(el("p", { text: match.label }));
    block.append(el("p", { text: match.angel.quality }));
    block.append(el("p", { class: "oil", text: `${match.angel.oil} — ${match.angel.oilQuality}` }));
    card.append(block);
  });
  return card;
}

async function searchPlaces(query, ticket) {
  placeController?.abort();
  placeController = new AbortController();
  try {
    const url = new URL(GEO_URL);
    url.searchParams.set("name", query);
    url.searchParams.set("count", "6");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");
    const response = await fetch(url, { signal: placeController.signal });
    if (!response.ok) throw new Error("geocode failed");
    const data = await response.json();
    if (ticket !== placeQuery) return;
    renderPlaces(data.results || []);
  } catch (error) {
    if (error.name === "AbortError" || ticket !== placeQuery) return;
    placeList.replaceChildren();
    const item = document.createElement("li");
    item.className = "place-note";
    item.textContent = "Place search is unavailable right now.";
    placeList.append(item);
    openPlaces();
  }
}

function renderPlaces(results) {
  placeList.replaceChildren();
  highlighted = -1;
  if (!results.length) {
    const item = document.createElement("li");
    item.className = "place-note";
    item.textContent = "No matching place. Try a city and a country.";
    placeList.append(item);
    openPlaces();
    return;
  }
  results.forEach((place, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("role", "option");
    button.id = `place-option-${index}`;
    button.setAttribute("aria-selected", "false");
    const name = document.createElement("span");
    name.textContent = place.name;
    const detail = document.createElement("small");
    detail.textContent = placeDetail(place);
    button.append(name, detail);
    button.addEventListener("click", () => choosePlace(place));
    item.append(button);
    placeList.append(item);
  });
  openPlaces();
}

function placeDetail(place) {
  const bits = [];
  if (place.admin1 && place.admin1 !== place.name) bits.push(place.admin1);
  if (place.country) bits.push(place.country);
  if (place.timezone) bits.push(place.timezone);
  return bits.join(" · ");
}

function placeLabel(place) {
  const bits = [place.name];
  if (place.admin1 && place.admin1 !== place.name) bits.push(place.admin1);
  if (place.country && place.country !== place.name) bits.push(place.country);
  return bits.join(", ");
}

function formatCoord(lat, lon) {
  const north = lat >= 0 ? "N" : "S";
  const east = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(2)}°${north}, ${Math.abs(lon).toFixed(2)}°${east}`;
}

function choosePlace(place) {
  placeQuery += 1;
  placeController?.abort();
  selectedPlace = place;
  placeInput.value = placeLabel(place);
  placePicked.textContent = `${placeLabel(place)} · ${formatCoord(place.latitude, place.longitude)} · ${place.timezone || "timezone unknown"}`;
  closePlaces();
  saveNatalForm();
}

function openPlaces() {
  placeList.hidden = false;
  placeInput.setAttribute("aria-expanded", "true");
  const box = placeList.getBoundingClientRect();
  if (box.bottom > window.innerHeight - 12 || box.top < 0) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    placeInput.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }
}

function closePlaces() {
  placeList.hidden = true;
  placeInput.setAttribute("aria-expanded", "false");
  placeInput.removeAttribute("aria-activedescendant");
  highlighted = -1;
}

function markHighlighted(options) {
  options.forEach((option, index) => {
    const on = index === highlighted;
    option.setAttribute("aria-selected", on ? "true" : "false");
    if (on) {
      placeInput.setAttribute("aria-activedescendant", option.id);
      option.scrollIntoView({ block: "nearest" });
    }
  });
}

function setStatus(message, kind) {
  statusLine.textContent = message;
  statusLine.className = kind ? `status ${kind}` : "status";
}

async function castChart() {
  const person = readPerson();
  if (person.error) {
    setStatus(person.error, "error");
    return;
  }
  saveNatalForm();

  chartController?.abort();
  chartController = new AbortController();
  const seq = ++requestSeq;
  castButton.disabled = true;
  setStatus(person.timeKnown ? "Casting the chart…" : "Casting the chart for noon…");

  try {
    const chart = await requestChart(person, chartController.signal);
    if (seq !== requestSeq) return;
    if (!chart?.planets?.Sun || !chart.planets.Moon || !Number.isFinite(chart.ascendant)) {
      setStatus("The chart service returned an unexpected response.", "error");
      return;
    }
    hideOtherReadings("chart");
    renderReading(chart, person);
    setStatus("");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reading.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  } catch (error) {
    if (error.name === "AbortError" || seq !== requestSeq) return;
    if (error.status === 400 || error.status === 422) {
      setStatus(error.detail || "The chart service rejected that birth time or place.", "error");
    } else if (error.status === 404) {
      setStatus("This copy of the page has no chart server. The birth details were not sent.", "error");
    } else if (error.status === 429) {
      setStatus("The chart service is at its limit for now. Try again later.", "error");
    } else if (error.status === 503) {
      setStatus("The chart key is not on the server yet.", "error");
    } else if (error.status >= 500) {
      setStatus("The chart service had a problem. Try again in a moment.", "error");
    } else {
      setStatus("The chart service could not be reached. Check the connection and try again.", "error");
    }
    console.error(error);
  } finally {
    if (seq === requestSeq) castButton.disabled = false;
  }
}

function readPerson() {
  const name = nameInput.value.trim().replace(/\s+/g, " ");
  if (!name) return { error: "Enter a name." };
  const birth = BMFChart.parseBirthDate(monthInput.value, dayInput.value, yearInput.value);
  if (birth.error) return { error: birth.error };
  const { year, month, day } = birth;
  const timeKnown = !unknownInput.checked;
  let hour = 12;
  let minute = 0;
  if (timeKnown) {
    const clock = BMFChart.parseClock(timeInput.value);
    if (!clock) return { error: "Enter a birth time such as 3:15 pm, or mark the time as unknown." };
    hour = clock.hour;
    minute = clock.minute;
  }
  if (!selectedPlace || !Number.isFinite(selectedPlace.latitude) || !Number.isFinite(selectedPlace.longitude)) {
    return { error: "Choose a birthplace from the list." };
  }
  const when = new Date(year, month - 1, day);
  const dateLabel = when.toLocaleDateString(undefined, { dateStyle: "long" });
  const timeLabel = timeKnown
    ? formatClock(hour, minute)
    : "time unknown, chart cast for noon";
  return {
    name,
    year,
    month,
    day,
    hour,
    minute,
    timeKnown,
    place: selectedPlace,
    dateLabel,
    timeLabel,
    placeLabel: placeLabel(selectedPlace),
    coordLabel: formatCoord(selectedPlace.latitude, selectedPlace.longitude),
    timezone: selectedPlace.timezone || "",
    timing: effectiveTiming(),
  };
}

function restoreNatalForm() {
  const saved = readNatalCookie();
  if (!saved) return;
  restoringNatal = true;
  nameInput.value = saved.name;
  if (saved.month) monthInput.value = saved.month;
  dayInput.value = saved.day;
  yearInput.value = saved.year;
  unknownInput.checked = saved.timeUnknown;
  timeInput.disabled = saved.timeUnknown;
  timeInput.required = !saved.timeUnknown;
  timeInput.value = saved.timeUnknown ? "" : clockText(saved.time);
  if (saved.place) {
    selectedPlace = saved.place;
    placeInput.value = placeLabel(saved.place);
    placePicked.textContent = `${placeLabel(saved.place)} · ${formatCoord(saved.place.latitude, saved.place.longitude)} · ${saved.place.timezone || "timezone unknown"}`;
  } else if (saved.placeText) {
    placeInput.value = saved.placeText;
  }
  restoringNatal = false;
}

restoreNatalForm();

function keepDigits(input, maxLength) {
  input.addEventListener("beforeinput", (event) => {
    if (event.inputType !== "insertText" || !/^\d$/.test(event.data || "")) return;
    const entire = input.selectionStart === 0 && input.selectionEnd === input.value.length && input.value.length > 0;
    if (entire) return;
    // A full day or year has no room for another digit. Start the number again
    // so the field can be corrected after the month has already been chosen.
    if (input.value.length >= maxLength) {
      event.preventDefault();
      input.value = event.data;
      input.setSelectionRange(1, 1);
    }
  });
  input.addEventListener("input", () => {
    const digits = input.value.replace(/\D/g, "").slice(0, maxLength);
    if (digits !== input.value) input.value = digits;
  });
}

function clockText(value) {
  const clock = BMFChart.parseClock(value);
  if (!clock) return "";
  const suffix = clock.hour >= 12 ? "pm" : "am";
  const hour = clock.hour % 12 || 12;
  return `${hour}:${String(clock.minute).padStart(2, "0")} ${suffix}`;
}

function formatClock(hour, minute) {
  const stamp = new Date(2000, 0, 1, hour, minute);
  return stamp.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function usesOwnCalculation() {
  return effectiveOwnCalculation();
}

function chartSource(chart) {
  return chart?.source === "iAngels" || usesOwnCalculation() ? "iAngels" : "FreeAstroAPI";
}

async function requestChart(person, signal) {
  if (usesOwnCalculation()) {
    const chart = BMFChart.castOwn(person);
    if (chart.error) {
      const error = new Error(chart.error);
      error.status = 500;
      error.detail = chart.error;
      throw error;
    }
    return chart;
  }
  const response = await fetch("api/natal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(BMFChart.natalRequest(person)),
    signal,
  });
  const text = await response.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    const error = new Error(`Natal chart failed (${response.status})`);
    error.status = response.status === 200 ? 502 : response.status;
    throw error;
  }
  if (!response.ok) {
    const error = new Error(`Natal chart failed (${response.status})`);
    error.status = response.status;
    if (typeof payload?.error === "string") error.detail = payload.error;
    throw error;
  }
  const chart = BMFChart.fromFreeAstro(payload);
  if (chart.error) {
    const error = new Error(chart.error);
    error.status = 502;
    error.detail = chart.error;
    throw error;
  }
  chart.timing = person.timing;
  return chart;
}

function renderReading(chart, person) {
  reading.replaceChildren(
    renderHeader(chart, person),
    renderBigThree(chart, person),
    renderWheelSection(chart, person),
    renderBalance(chart, person),
    renderHouses(chart, person),
    renderPlanets(chart, person),
    renderAspects(chart),
    renderReadings(chart),
    editButton(),
  );
  reading.hidden = false;
  document.title = `${person.name} · iAngels`;
}

function renderHeader(chart, person) {
  const header = el("header", {});
  header.append(el("p", { class: "eyebrow", text: "Natal chart" }));
  header.append(el("h2", { text: `${person.name}’s natal chart` }));
  const meta = el("p", { class: "reading-meta" });
  meta.textContent = `${person.dateLabel} · ${person.timeLabel} · ${person.placeLabel} · ${person.coordLabel}`;
  if (person.timezone) meta.textContent += ` · ${person.timezone}`;
  header.append(meta);
  if (!person.timeKnown) {
    header.append(el("p", {
      class: "warning",
      text: "The birth time is missing, so this chart is cast for noon at the birthplace. The Sun is usually reliable. The Moon can shift sign on the day of birth. The Ascendant, houses, and chart ruler need a clock time.",
    }));
  } else if (nearSignEdge(chart.planets.Sun)) {
    header.append(el("p", {
      class: "warning",
      text: "The Sun is within a degree of a sign boundary. A small error in the recorded time can change the Sun sign.",
    }));
  }
  const gap = BMFChart.minForwardGap(chart.cusps);
  if (gap != null && gap < 8) {
    header.append(el("p", {
      class: "warning",
      text: "The house cusps are tightly bunched. That can happen at high latitudes in the Placidus system.",
    }));
  }
  return header;
}

function zodiacSentence(chart, timeKnown) {
  const eastern = chart.timing === "eastern";
  const offset = eastern && Number.isFinite(chart.ayanamsa) ? `, ${BMFChart.formatArc(chart.ayanamsa)} behind the seasonal zodiac` : "";
  const zodiac = eastern
    ? `Eastern sidereal zodiac${offset}. Placidus houses.`
    : "Western tropical zodiac, measured from the equinox. Placidus houses.";
  const turn = timeKnown
    ? " The wheel is turned so the Ascendant is on the left."
    : " The wheel is turned so the noon Ascendant is on the left. Treat the angles and houses as uncertain.";
  return `${zodiac}${turn} Positions calculated by ${chartSource(chart)}.`;
}

function nearSignEdge(body) {
  return body && (body.degInSign < 1 || body.degInSign > 29);
}

function renderBigThree(chart, person) {
  const wrap = el("div", { class: "big-three" });
  wrap.append(signCard("Sun", chart.planets.Sun, person.timeKnown, false));
  wrap.append(signCard("Moon", chart.planets.Moon, person.timeKnown, false));
  const rising = BMFChart.placement(chart.ascendant);
  wrap.append(signCard("Rising", {
    sign: rising.sign,
    lon: chart.ascendant,
    degInSign: null,
  }, person.timeKnown, true));
  return wrap;
}

function signCard(kind, body, timeKnown, isAngle) {
  const card = el("article", { class: "sign-card" });
  const place = BMFChart.placement(body.lon);
  card.append(el("span", { class: "glyph", text: BMFChart.SIGN_GLYPH[place.sign] || "" }));
  const title = kind === "Rising" ? "Rising" : kind;
  card.append(el("h3", { text: `${title} in ${place.sign}` }));
  let where = place.degree;
  if (!isAngle && Number.isFinite(body.house)) {
    where += timeKnown
      ? ` · ${BMFChart.ordinal(body.house)} house`
      : " · house needs a birth time";
  }
  if (isAngle && !timeKnown) where += " · noon";
  card.append(el("p", { class: "where", text: where }));
  card.append(el("p", { text: BMFChart.portrait(kind, place.sign, isAngle && !timeKnown) }));
  return card;
}

function renderWheelSection(chart, person) {
  const section = el("section", { class: "section" });
  section.append(el("h3", { text: "Chart wheel" }));
  const figure = document.createElement("figure");
  const wrap = el("div", { class: "wheel-wrap" });
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  BMFChart.buildWheel(svg, chart, { name: person.name, timeKnown: person.timeKnown });
  wrap.append(svg);
  figure.append(wrap);
  const caption = document.createElement("figcaption");
  caption.textContent = zodiacSentence(chart, person.timeKnown);
  figure.append(caption);
  section.append(figure);
  const legend = document.createElement("ul");
  legend.className = "legend";
  for (const [name, key] of [["Trine", "trine"], ["Sextile", "sextile"], ["Square", "square"], ["Opposition", "opposition"]]) {
    const item = document.createElement("li");
    const swatch = document.createElement("span");
    swatch.className = `swatch ${key}`;
    swatch.setAttribute("aria-hidden", "true");
    item.append(swatch, document.createTextNode(name));
    legend.append(item);
  }
  section.append(legend);
  section.append(el("p", {
    class: "note",
    text: "Conjunctions sit together on the wheel and are listed with the aspects. Minor aspects are in the table only.",
  }));
  return section;
}

function renderBalance(chart, person) {
  const tally = BMFChart.balance(chart, person.timeKnown);
  const section = el("section", { class: "section" });
  section.append(el("h3", { text: "Element and mode" }));
  const summary = el("p", { class: "summary", text: balanceSentence(tally) });
  section.append(summary);
  const grid = el("div", { class: "balance" });
  grid.append(meter("Element", tally.elements, [
    ["fire", "Fire"], ["earth", "Earth"], ["air", "Air"], ["water", "Water"],
  ]));
  grid.append(meter("Mode", tally.modes, [
    ["cardinal", "Cardinal"], ["fixed", "Fixed"], ["mutable", "Mutable"],
  ]));
  section.append(grid);
  section.append(el("p", {
    class: "note",
    text: person.timeKnown
      ? "Sun, Moon, and the Ascendant each count twice. Mercury through Saturn count once. Uranus, Neptune, Pluto, and the nodes are left out of this tally."
      : "Sun and Moon each count twice. Mercury through Saturn count once. The Ascendant is left out because the birth time is unknown.",
  }));
  return section;
}

function balanceSentence(tally) {
  const elementText = joinLeaders(tally.elementLeaders);
  const modeText = joinLeaders(tally.modeLeaders);
  const elementVerb = tally.elementLeaders.length > 1 ? "are even at the top" : "leads";
  const modeVerb = tally.modeLeaders.length > 1 ? "are even" : "leads";
  return `${capitalize(elementText)} ${elementVerb} this element count. ${capitalize(modeText)} ${modeVerb} the modes.`;
}

function joinLeaders(names) {
  if (!names.length) return "nothing";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function meter(title, scores, rows) {
  const block = document.createElement("div");
  block.append(el("h4", { text: title }));
  const total = Object.values(scores).reduce((sum, value) => sum + value, 0) || 1;
  for (const [key, label] of rows) {
    const row = el("div", { class: "meter-row" });
    row.append(el("span", { text: label }));
    const track = el("span", { class: "track" });
    const fill = document.createElement("span");
    fill.className = `fill ${key}`;
    fill.style.width = `${(scores[key] / total) * 100}%`;
    track.append(fill);
    row.append(track);
    row.append(el("span", { text: String(scores[key]) }));
    block.append(row);
  }
  return block;
}

function renderHouses(chart, person) {
  const section = el("section", { class: "section" });
  section.append(el("h3", { text: "Angles and houses" }));
  const angles = el("div", { class: "angles" });
  const pairs = [
    ["Ascendant", chart.ascendant],
    ["Midheaven", chart.midheaven],
    ["Descendant", Number.isFinite(chart.ascendant) ? BMFChart.normLon(chart.ascendant + 180) : null],
    ["Imum coeli", Number.isFinite(chart.midheaven) ? BMFChart.normLon(chart.midheaven + 180) : null],
  ];
  for (const [label, lon] of pairs) {
    const cell = document.createElement("div");
    cell.append(el("h4", { text: label }));
    const place = Number.isFinite(lon) ? BMFChart.placement(lon) : null;
    cell.append(el("p", {
      text: place ? `${BMFChart.SIGN_GLYPH[place.sign]} ${place.sign} ${place.degree}` : "—",
    }));
    angles.append(cell);
  }
  section.append(angles);
  section.append(el("p", { class: "ruler", text: rulerSentence(chart, person.timeKnown) }));

  if (Array.isArray(chart.cusps) && chart.cusps.length === 12) {
    const list = el("dl", { class: "houses" });
    chart.cusps.forEach((cusp, index) => {
      const place = BMFChart.placement(cusp);
      const term = el("dt", { text: BMFChart.ordinal(index + 1) });
      const detail = el("dd", {
        text: `${place.sign} ${place.degree} · ${BMFChart.HOUSE_TOPIC[index]}`,
      });
      const row = document.createElement("div");
      row.append(term, detail);
      list.append(row);
    });
    section.append(list);
  }
  return section;
}

function rulerSentence(chart, timeKnown) {
  const ruler = BMFChart.chartRuler(chart);
  if (!ruler) return "";
  if (!timeKnown) {
    return `A traditional chart ruler depends on the rising sign. At noon that would be ${ruler.ruler}, ruler of ${ruler.rising}, but it will change once a birth time is known.`;
  }
  const body = ruler.body;
  if (!body) return `${ruler.ruler} traditionally rules the rising sign, ${ruler.rising}.`;
  const place = BMFChart.placement(body.lon);
  const house = Number.isFinite(body.house) ? ` in the ${BMFChart.ordinal(body.house)} house` : "";
  const dignity = body.dignity && body.dignity !== "neutral" && BMFChart.DIGNITY[body.dignity]
    ? `, ${BMFChart.DIGNITY[body.dignity].toLowerCase()}`
    : "";
  return `Traditional chart ruler: ${ruler.ruler}, because ${ruler.rising} is rising. ${ruler.ruler} is in ${place.sign} at ${place.degree}${house}${dignity}.`;
}

function renderPlanets(chart, person) {
  const section = el("section", { class: "section" });
  section.append(el("h3", { text: "Bodies" }));
  const wrap = el("div", { class: "table-wrap" });
  const table = document.createElement("table");
  const head = document.createElement("thead");
  head.append(row(["Body", "Placement", "House", "Condition"], "th"));
  table.append(head);
  const body = document.createElement("tbody");
  for (const [key, label, glyph] of BMFChart.BODIES) {
    const planet = chart.planets[key];
    if (!planet || !Number.isFinite(planet.lon)) continue;
    const place = BMFChart.placement(planet.lon);
    const house = Number.isFinite(planet.house)
      ? (person.timeKnown ? BMFChart.ordinal(planet.house) : "Uncertain")
      : "—";
    body.append(row([
      `${glyph} ${label}`,
      `${place.sign} ${place.degree}`,
      house,
      BMFChart.condition(planet),
    ], "td"));
  }
  table.append(body);
  wrap.append(table);
  section.append(wrap);
  return section;
}

function renderAspects(chart) {
  const section = el("section", { class: "section" });
  const tools = el("div", { class: "aspect-tools" });
  tools.append(el("h3", { text: "Aspects" }));
  const toggle = document.createElement("label");
  toggle.className = "check";
  const box = document.createElement("input");
  box.type = "checkbox";
  const toggleText = document.createElement("span");
  toggleText.textContent = "Show minor aspects";
  toggle.append(box, toggleText);
  tools.append(toggle);
  section.append(tools);

  const aspects = BMFChart.sortAspects(chart.aspects);
  if (!aspects.length) {
    section.append(el("p", { text: "No aspects were returned for this chart." }));
    return section;
  }
  const wrap = el("div", { class: "table-wrap" });
  const table = document.createElement("table");
  const head = document.createElement("thead");
  head.append(row(["Aspect", "Between", "Orb", "Motion"], "th"));
  table.append(head);
  const body = document.createElement("tbody");
  for (const aspect of aspects) {
    const major = BMFChart.MAJOR_ASPECTS.has(aspect.type);
    const tr = document.createElement("tr");
    if (!major) tr.className = "minor";
    for (const value of [
      BMFChart.aspectLabel(aspect.type),
      `${BMFChart.bodyLabel(aspect.a)} and ${BMFChart.bodyLabel(aspect.b)}`,
      BMFChart.formatArc(aspect.delta),
      aspect.applying == null ? "—" : (aspect.applying ? "Applying" : "Separating"),
    ]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      tr.append(cell);
    }
    body.append(tr);
  }
  table.append(body);
  box.addEventListener("change", () => {
    for (const minor of table.querySelectorAll(".minor")) minor.hidden = !box.checked;
  });
  for (const minor of body.querySelectorAll(".minor")) minor.hidden = true;
  wrap.append(table);
  section.append(wrap);
  return section;
}

function renderReadings(chart) {
  const section = el("section", { class: "section" });
  section.append(el("h3", { text: "Reading" }));
  const readings = Array.isArray(chart.readings) ? chart.readings : [];
  if (!readings.length) {
    section.append(el("p", { text: "The positions are above. A written reading was not included with this chart." }));
    return section;
  }
  section.append(el("p", {
    class: "note",
    text: "These notes describe the chart that was just cast. They are not a forecast of the next week or month.",
  }));
  for (const group of readings) {
    section.append(el("h4", { text: group.heading }));
    for (const note of group.notes) {
      if (note.title) section.append(el("h4", { text: note.title }));
      if (note.body) section.append(prose(note.body));
    }
  }
  return section;
}

function prose(text) {
  const wrap = el("div", { class: "prose" });
  if (!text) return wrap;
  for (const block of String(text).split(/\n{2,}/)) {
    const paragraph = document.createElement("p");
    paragraph.textContent = block;
    wrap.append(paragraph);
  }
  return wrap;
}

function editButton() {
  const wrap = el("p", { class: "no-print" });
  const button = document.createElement("button");
  button.type = "button";
  button.className = "text-button";
  button.textContent = "Edit birth details";
  button.addEventListener("click", () => {
    nameInput.focus();
    form.scrollIntoView({ block: "start" });
  });
  wrap.append(button);
  return wrap;
}

function row(values, cellName) {
  const tr = document.createElement("tr");
  for (const value of values) {
    const cell = document.createElement(cellName === "th" ? "th" : "td");
    cell.textContent = value;
    tr.append(cell);
  }
  return tr;
}

function el(tag, attrs) {
  const node = document.createElement(tag);
  if (attrs.class) node.className = attrs.class;
  if (attrs.text != null) node.textContent = attrs.text;
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class" || key === "text") continue;
    node.setAttribute(key, String(value));
  }
  return node;
}
