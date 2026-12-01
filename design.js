"use strict";

// Human Design and the Gene Keys share one wheel. Gate 41, line 1 begins at
// 2° tropical Aquarius (302°). Each gate is 5.625°, and each line is one
// sixth of that. The design snapshot is the sky when the Sun was 88° earlier.
// The short Gene Key names are Richard Rudd's labels for the three frequencies.
// This file calculates the gates. It does not reproduce his book.

const BMFDesign = (() => {
  const GATE_WIDTH = 5.625;
  const LINE_WIDTH = GATE_WIDTH / 6;
  const WHEEL_START = 302;
  const ORDER = [
    41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3,
    27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56,
    31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50,
    28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60,
  ];

  // Each pair is one channel, and the two centers it joins.
  const CHANNELS = [
    [64, 47, "Head", "Ajna"],
    [61, 24, "Head", "Ajna"],
    [63, 4, "Head", "Ajna"],
    [17, 62, "Ajna", "Throat"],
    [43, 23, "Ajna", "Throat"],
    [11, 56, "Ajna", "Throat"],
    [16, 48, "Throat", "Spleen"],
    [20, 57, "Throat", "Spleen"],
    [20, 34, "Throat", "Sacral"],
    [20, 10, "Throat", "G"],
    [31, 7, "Throat", "G"],
    [8, 1, "Throat", "G"],
    [33, 13, "Throat", "G"],
    [45, 21, "Throat", "Heart"],
    [12, 22, "Throat", "Solar"],
    [35, 36, "Throat", "Solar"],
    [10, 57, "G", "Spleen"],
    [10, 34, "G", "Sacral"],
    [15, 5, "G", "Sacral"],
    [2, 14, "G", "Sacral"],
    [46, 29, "G", "Sacral"],
    [25, 51, "G", "Heart"],
    [59, 6, "Sacral", "Solar"],
    [9, 52, "Sacral", "Root"],
    [3, 60, "Sacral", "Root"],
    [42, 53, "Sacral", "Root"],
    [27, 50, "Sacral", "Spleen"],
    [34, 57, "Sacral", "Spleen"],
    [44, 26, "Spleen", "Heart"],
    [32, 54, "Spleen", "Root"],
    [28, 38, "Spleen", "Root"],
    [18, 58, "Spleen", "Root"],
    [37, 40, "Solar", "Heart"],
    [30, 41, "Solar", "Root"],
    [55, 39, "Solar", "Root"],
    [49, 19, "Solar", "Root"],
  ];

  const CENTERS = ["Head", "Ajna", "Throat", "G", "Heart", "Sacral", "Spleen", "Solar", "Root"];
  const MOTORS = ["Sacral", "Root", "Solar", "Heart"];
  const PLANETS = [
    "Sun", "Earth", "Moon", "NorthNode", "SouthNode", "Mercury", "Venus", "Mars",
    "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto",
  ];

  const GENE_KEYS = [
    null,
    ["Entropy", "Freshness", "Beauty"],
    ["Dislocation", "Orientation", "Unity"],
    ["Chaos", "Innovation", "Innocence"],
    ["Intolerance", "Understanding", "Forgiveness"],
    ["Impatience", "Patience", "Timelessness"],
    ["Conflict", "Diplomacy", "Peace"],
    ["Division", "Guidance", "Virtue"],
    ["Mediocrity", "Style", "Exquisiteness"],
    ["Inertia", "Determination", "Invincibility"],
    ["Self-Obsession", "Naturalness", "Being"],
    ["Obscurity", "Idealism", "Light"],
    ["Vanity", "Discrimination", "Purity"],
    ["Discord", "Discernment", "Empathy"],
    ["Compromise", "Competence", "Bounteousness"],
    ["Dullness", "Magnetism", "Florescence"],
    ["Indifference", "Versatility", "Mastery"],
    ["Opinion", "Far-Sightedness", "Omniscience"],
    ["Judgement", "Integrity", "Perfection"],
    ["Co-Dependence", "Sensitivity", "Sacrifice"],
    ["Superficiality", "Self-Assurance", "Presence"],
    ["Control", "Authority", "Valour"],
    ["Dishonour", "Graciousness", "Grace"],
    ["Complexity", "Simplicity", "Quintessence"],
    ["Addiction", "Invention", "Silence"],
    ["Constriction", "Acceptance", "Universal Love"],
    ["Pride", "Artfulness", "Invisibility"],
    ["Selfishness", "Altruism", "Selflessness"],
    ["Purposelessness", "Totality", "Immortality"],
    ["Half-Heartedness", "Commitment", "Devotion"],
    ["Desire", "Lightness", "Rapture"],
    ["Arrogance", "Leadership", "Humility"],
    ["Failure", "Preservation", "Veneration"],
    ["Forgetting", "Mindfulness", "Revelation"],
    ["Force", "Strength", "Majesty"],
    ["Hunger", "Adventure", "Boundlessness"],
    ["Turbulence", "Humanity", "Compassion"],
    ["Weakness", "Equality", "Tenderness"],
    ["Struggle", "Perseverance", "Honour"],
    ["Provocation", "Dynamism", "Liberation"],
    ["Exhaustion", "Resolve", "Divine Will"],
    ["Fantasy", "Anticipation", "Emanation"],
    ["Expectation", "Detachment", "Celebration"],
    ["Deafness", "Insight", "Epiphany"],
    ["Interference", "Teamwork", "Synarchy"],
    ["Dominance", "Synergy", "Communion"],
    ["Seriousness", "Delight", "Ecstasy"],
    ["Oppression", "Transmutation", "Transfiguration"],
    ["Inadequacy", "Resourcefulness", "Wisdom"],
    ["Reaction", "Revolution", "Rebirth"],
    ["Corruption", "Equilibrium", "Harmony"],
    ["Agitation", "Initiative", "Awakening"],
    ["Stress", "Restraint", "Stillness"],
    ["Immaturity", "Expansion", "Superabundance"],
    ["Greed", "Aspiration", "Ascension"],
    ["Victimisation", "Freedom", "Freedom"],
    ["Distraction", "Enrichment", "Intoxication"],
    ["Unease", "Intuition", "Clarity"],
    ["Dissatisfaction", "Vitality", "Bliss"],
    ["Dishonesty", "Intimacy", "Transparency"],
    ["Limitation", "Realism", "Justice"],
    ["Psychosis", "Inspiration", "Sanctity"],
    ["Intellect", "Precision", "Impeccability"],
    ["Doubt", "Inquiry", "Truth"],
    ["Confusion", "Imagination", "Illumination"],
  ];

  const SEQUENCES = [
    {
      name: "Activation",
      note: "The Sun and the Earth, at birth and at the design moment.",
      spheres: [
        ["Life’s Work", "personality", "Sun", "The birth Sun. The key that is most visible."],
        ["Evolution", "personality", "Earth", "The birth Earth, opposite the Sun. The ground that keeps the life growing."],
        ["Radiance", "design", "Sun", "The design Sun. The key of vitality."],
        ["Purpose", "design", "Earth", "The design Earth. The key underneath the life."],
      ],
    },
    {
      name: "Venus",
      note: "The Moon, Venus, and Mars. This sequence is about how a person meets others.",
      spheres: [
        ["Attraction", "design", "Moon", "The design Moon. What draws people before a choice is made."],
        ["IQ", "personality", "Venus", "The birth Venus. How the mind meets what it values."],
        ["EQ", "personality", "Mars", "The birth Mars. How feeling moves."],
        ["SQ", "design", "Venus", "The design Venus. The older pattern of the heart."],
      ],
    },
    {
      name: "Pearl",
      note: "Mars and Jupiter. This sequence is about work and what it can offer.",
      spheres: [
        ["Vocation", "design", "Mars", "The design Mars. The work the body already leans toward."],
        ["Culture", "design", "Jupiter", "The design Jupiter. The field that work grows in."],
        ["Pearl", "personality", "Jupiter", "The birth Jupiter. What that work can give."],
      ],
    },
  ];

  function gateOf(longitude) {
    const adjusted = ((Number(longitude) - WHEEL_START) % 360 + 360) % 360;
    const index = Math.floor(adjusted / GATE_WIDTH) % 64;
    const line = Math.floor((adjusted % GATE_WIDTH) / LINE_WIDTH) + 1;
    return { gate: ORDER[index], line: Math.min(6, Math.max(1, line)) };
  }

  function activations(longitudes) {
    return PLANETS.map((name) => {
      const hit = gateOf(longitudes[name]);
      return { name, gate: hit.gate, line: hit.line, lon: longitudes[name] };
    });
  }

  function activeGates(personality, design) {
    const gates = new Set();
    for (const row of personality) gates.add(row.gate);
    for (const row of design) gates.add(row.gate);
    return gates;
  }

  function channelsOf(gates) {
    return CHANNELS.filter(([a, b]) => gates.has(a) && gates.has(b))
      .map(([a, b, left, right]) => ({ gates: [a, b], centers: [left, right] }));
  }

  function linksFrom(channels) {
    const links = new Map();
    const defined = new Set();
    for (const channel of channels) {
      const [left, right] = channel.centers;
      defined.add(left);
      defined.add(right);
      if (!links.has(left)) links.set(left, []);
      if (!links.has(right)) links.set(right, []);
      links.get(left).push(right);
      links.get(right).push(left);
    }
    return { links, defined };
  }

  function reaches(links, from, to) {
    if (!links.has(from) || !links.has(to)) return false;
    const seen = new Set([from]);
    const queue = [from];
    while (queue.length) {
      const here = queue.shift();
      if (here === to) return true;
      for (const next of links.get(here) || []) {
        if (seen.has(next)) continue;
        seen.add(next);
        queue.push(next);
      }
    }
    return false;
  }

  function definitionCount(defined, links) {
    const seen = new Set();
    let count = 0;
    for (const center of defined) {
      if (seen.has(center)) continue;
      count += 1;
      const queue = [center];
      seen.add(center);
      while (queue.length) {
        const here = queue.shift();
        for (const next of links.get(here) || []) {
          if (seen.has(next)) continue;
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return count;
  }

  function typeOf(defined, links) {
    if (!defined.size) {
      return { type: "Reflector", strategy: "Wait through a lunar cycle", authority: "Lunar" };
    }
    const sacral = defined.has("Sacral");
    const motorToThroat = MOTORS.some((motor) => motor === "Sacral"
      ? reaches(links, "Sacral", "Throat")
      : reaches(links, motor, "Throat"));
    let type = "Projector";
    let strategy = "Wait for the invitation";
    if (sacral) {
      type = reaches(links, "Sacral", "Throat") ? "Manifesting Generator" : "Generator";
      strategy = "Wait to respond";
    } else if (motorToThroat) {
      type = "Manifestor";
      strategy = "Inform before acting";
    }
    let authority = "Outer";
    if (defined.has("Solar")) authority = "Emotional";
    else if (sacral) authority = "Sacral";
    else if (defined.has("Spleen")) authority = "Splenic";
    else if (defined.has("Heart") && reaches(links, "Heart", "Throat")) authority = "Ego";
    else if (defined.has("Heart")) authority = "Ego";
    else if (defined.has("G") && reaches(links, "G", "Throat")) authority = "Self-projected";
    return { type, strategy, authority };
  }

  function profileAngle(profile) {
    const right = { "1/3": 1, "1/4": 1, "2/4": 1, "2/5": 1, "3/5": 1, "3/6": 1, "4/6": 1 };
    if (right[profile]) return "Right angle";
    if (profile === "4/1") return "Juxtaposition";
    if (profile === "5/1" || profile === "5/2" || profile === "6/2" || profile === "6/3") return "Left angle";
    return "";
  }

  function definitionName(count) {
    return ["None", "Single", "Split", "Triple split", "Quadruple split"][count] || "Split";
  }

  function keyOf(gate) {
    const names = GENE_KEYS[gate] || ["", "", ""];
    return { shadow: names[0], gift: names[1], siddhi: names[2] };
  }

  function assemble(personalitySky, designSky, designWhen) {
    const personality = activations(personalitySky);
    const design = activations(designSky);
    const gates = activeGates(personality, design);
    const channels = channelsOf(gates);
    const { links, defined } = linksFrom(channels);
    const kind = typeOf(defined, links);
    const sun = personality.find((row) => row.name === "Sun");
    const designSun = design.find((row) => row.name === "Sun");
    const profile = `${sun.line}/${designSun.line}`;
    const sequences = SEQUENCES.map((sequence) => ({
      name: sequence.name,
      note: sequence.note,
      spheres: sequence.spheres.map(([name, side, planet, sentence]) => {
        const row = (side === "design" ? design : personality).find((item) => item.name === planet);
        return { name, planet, side, sentence, gate: row.gate, line: row.line, ...keyOf(row.gate) };
      }),
    }));
    return {
      personality,
      design,
      channels,
      centers: CENTERS.map((name) => ({ name, defined: defined.has(name) })),
      defined: [...defined],
      type: kind.type,
      strategy: kind.strategy,
      authority: kind.authority,
      profile,
      angle: profileAngle(profile),
      definition: definitionName(definitionCount(defined, links)),
      designWhen,
      sequences,
    };
  }

  function fromBirth(person) {
    if (typeof BMFChart === "undefined") return { error: "The chart library did not load." };
    const place = person?.place || {};
    const when = BMFChart.civilToUtc(
      person.year,
      person.month,
      person.day,
      person.hour,
      person.minute,
      place.timezone,
    );
    const personality = BMFChart.tropicalSky(when);
    const designWhen = BMFChart.designInstant(when);
    const design = designWhen && BMFChart.tropicalSky(designWhen);
    if (!personality || !design) return { error: "The calculation library did not load." };
    return assemble(personality, design, designWhen);
  }

  return {
    ORDER,
    gateOf,
    CHANNELS,
    assemble,
    fromBirth,
    keyOf,
  };
})();

if (typeof window !== "undefined") window.BMFDesign = BMFDesign;

if (typeof module !== "undefined" && module.exports) {
  module.exports = { BMFDesign };
}
