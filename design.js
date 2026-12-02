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

  function activations(longitudes, moving) {
    return PLANETS.map((name) => {
      const hit = gateOf(longitudes[name]);
      return {
        name,
        gate: hit.gate,
        line: hit.line,
        lon: longitudes[name],
        retrograde: !!(moving && moving[name]),
      };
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

  const NOT_SELF = {
    Generator: "Frustration",
    "Manifesting Generator": "Frustration",
    Projector: "Bitterness",
    Manifestor: "Anger",
    Reflector: "Disappointment",
  };

  // Name, then the four gates, for the right-angle, juxtaposition, and left-angle cross of each Sun gate.
  const CROSSES = {
    1: [["the Sphinx", "1/2 | 7/13"], ["Self-Expression", "1/2 | 4/49"], ["Defiance", "1/2 | 4/49"]],
    2: [["the Sphinx", "2/1 | 13/7"], ["the Driver", "2/1 | 49/4"], ["Defiance", "2/1 | 49/4"]],
    3: [["Laws", "3/50 | 60/56"], ["Mutation", "3/50 | 41/31"], ["Wishes", "3/50 | 41/31"]],
    4: [["Explanation", "4/49 | 23/43"], ["Formulization", "4/49 | 8/14"], ["Revolution", "4/49 | 8/14"]],
    5: [["Consciousness", "5/35 | 64/63"], ["Habits", "5/35 | 47/22"], ["Separation", "5/35 | 47/22"]],
    6: [["Eden", "6/36 | 12/11"], ["Conflict", "6/36 | 15/10"], ["the Plane", "6/36 | 15/10"]],
    7: [["the Sphinx", "7/13 | 2/1"], ["Interaction", "7/13 | 23/43"], ["Masks", "7/13 | 23/43"]],
    8: [["Contagion", "8/14 | 30/29"], ["Contribution", "8/14 | 55/59"], ["Uncertainty", "8/14 | 55/59"]],
    9: [["Planning", "9/16 | 40/37"], ["Focus", "9/16 | 64/63"], ["Identification", "9/16 | 64/63"]],
    10: [["the Vessel of Love", "10/15 | 46/25"], ["Behavior", "10/15 | 18/17"], ["Prevention", "10/15 | 18/17"]],
    11: [["Eden", "11/12 | 6/36"], ["Ideas", "11/12 | 46/25"], ["Education", "11/12 | 46/25"]],
    12: [["Eden", "12/11 | 36/6"], ["Articulation", "12/11 | 25/46"], ["Education", "12/11 | 25/46"]],
    13: [["the Sphinx", "13/7 | 1/2"], ["Listening", "13/7 | 43/23"], ["Masks", "13/7 | 43/23"]],
    14: [["Contagion", "14/8 | 29/30"], ["Empowering", "14/8 | 59/55"], ["Uncertainty", "14/8 | 59/55"]],
    15: [["the Vessel of Love", "15/10 | 25/46"], ["Extremes", "15/10 | 17/18"], ["Prevention", "15/10 | 17/18"]],
    16: [["Planning", "16/9 | 37/40"], ["Experimentation", "16/9 | 63/64"], ["Identification", "16/9 | 63/64"]],
    17: [["Service", "17/18 | 58/52"], ["Opinions", "17/18 | 38/39"], ["Upheaval", "17/18 | 38/39"]],
    18: [["Service", "18/17 | 52/58"], ["Correction", "18/17 | 39/38"], ["Upheaval", "18/17 | 39/38"]],
    19: [["the Four Ways", "19/33 | 44/24"], ["Need", "19/33 | 1/2"], ["Refinement", "19/33 | 1/2"]],
    20: [["the Sleeping Phoenix", "20/34 | 55/59"], ["the Now", "20/34 | 37/40"], ["Duality", "20/34 | 37/40"]],
    21: [["Tension", "21/48 | 38/39"], ["Control", "21/48 | 54/53"], ["Endeavor", "21/48 | 54/53"]],
    22: [["Rulership", "22/47 | 26/45"], ["Grace", "22/47 | 11/12"], ["Informing", "22/47 | 11/12"]],
    23: [["Explanation", "23/43 | 49/4"], ["Assimilation", "23/43 | 30/29"], ["Dedication", "23/43 | 30/29"]],
    24: [["the Four Ways", "24/44 | 19/33"], ["Rationalization", "24/44 | 13/7"], ["Incarnation", "24/44 | 13/7"]],
    25: [["the Vessel of Love", "25/46 | 10/15"], ["Innocence", "25/46 | 58/52"], ["Healing", "25/46 | 58/52"]],
    26: [["Rulership", "26/45 | 47/22"], ["the Trickster", "26/45 | 6/36"], ["Confrontation", "26/45 | 6/36"]],
    27: [["the Unexpected", "27/28 | 41/31"], ["Caring", "27/28 | 19/33"], ["Alignment", "27/28 | 19/33"]],
    28: [["the Unexpected", "28/27 | 31/41"], ["Risks", "28/27 | 33/19"], ["Alignment", "28/27 | 33/19"]],
    29: [["Contagion", "29/30 | 8/14"], ["Commitment", "29/30 | 20/34"], ["Industry", "29/30 | 20/34"]],
    30: [["Contagion", "30/29 | 14/8"], ["Fates", "30/29 | 34/20"], ["Industry", "30/29 | 34/20"]],
    31: [["the Unexpected", "31/41 | 27/28"], ["Influence", "31/41 | 24/44"], ["the Alpha", "31/41 | 24/44"]],
    32: [["Maya", "32/42 | 62/61"], ["Conservation", "32/42 | 56/60"], ["Limitation", "32/42 | 56/60"]],
    33: [["the Four Ways", "33/19 | 24/44"], ["Retreat", "33/19 | 2/1"], ["Refinement", "33/19 | 2/1"]],
    34: [["the Sleeping Phoenix", "34/20 | 59/55"], ["Power", "34/20 | 40/37"], ["Duality", "34/20 | 40/37"]],
    35: [["Consciousness", "35/5 | 63/64"], ["Experience", "35/5 | 22/47"], ["Separation", "35/5 | 22/47"]],
    36: [["Eden", "36/6 | 11/12"], ["Crisis", "36/6 | 10/15"], ["the Plane", "36/6 | 10/15"]],
    37: [["Planning", "37/40 | 9/16"], ["Bargains", "37/40 | 5/35"], ["Migration", "37/40 | 5/35"]],
    38: [["Tension", "38/39 | 48/21"], ["Opposition", "38/39 | 57/51"], ["Individualism", "38/39 | 57/51"]],
    39: [["Tension", "39/38 | 21/48"], ["Provocation", "39/38 | 51/57"], ["Individualism", "39/38 | 51/57"]],
    40: [["Planning", "40/37 | 16/9"], ["Denial", "40/37 | 35/5"], ["Migration", "40/37 | 35/5"]],
    41: [["the Unexpected", "41/31 | 28/27"], ["Fantasy", "41/31 | 44/24"], ["the Alpha", "41/31 | 44/24"]],
    42: [["Maya", "42/32 | 61/62"], ["Completion", "42/32 | 60/56"], ["Limitation", "42/32 | 60/56"]],
    43: [["Explanation", "43/23 | 4/49"], ["Insight", "43/23 | 29/30"], ["Dedication", "43/23 | 29/30"]],
    44: [["the Four Ways", "44/24 | 33/19"], ["Alertness", "44/24 | 7/13"], ["Incarnation", "44/24 | 7/13"]],
    45: [["Rulership", "45/26 | 22/47"], ["Possession", "45/26 | 36/6"], ["Confrontation", "45/26 | 36/6"]],
    46: [["the Vessel of Love", "46/25 | 15/10"], ["Serendipity", "46/25 | 52/58"], ["Healing", "46/25 | 52/58"]],
    47: [["Rulership", "47/22 | 45/26"], ["Oppression", "47/22 | 12/11"], ["Informing", "47/22 | 12/11"]],
    48: [["Tension", "48/21 | 39/38"], ["Depth", "48/21 | 53/54"], ["Endeavor", "48/21 | 53/54"]],
    49: [["Explanation", "49/4 | 43/23"], ["Principles", "49/4 | 14/8"], ["Revolution", "49/4 | 14/8"]],
    50: [["Laws", "50/3 | 56/60"], ["Values", "50/3 | 31/41"], ["Wishes", "50/3 | 31/41"]],
    51: [["Penetration", "51/57 | 54/53"], ["Shock", "51/57 | 61/62"], ["the Clarion", "51/57 | 61/62"]],
    52: [["Service", "52/58 | 17/18"], ["Stillness", "52/58 | 21/48"], ["Demands", "52/58 | 21/48"]],
    53: [["Penetration", "53/54 | 51/57"], ["Beginnings", "53/54 | 42/32"], ["Cycles", "53/54 | 42/32"]],
    54: [["Penetration", "54/53 | 57/51"], ["Ambition", "54/53 | 32/42"], ["Cycles", "54/53 | 32/42"]],
    55: [["the Sleeping Phoenix", "55/59 | 34/20"], ["Moods", "55/59 | 9/16"], ["Spirit", "55/59 | 9/16"]],
    56: [["Laws", "56/60 | 3/50"], ["Stimulation", "56/60 | 27/28"], ["Distraction", "56/60 | 27/28"]],
    57: [["Penetration", "57/51 | 53/54"], ["Intuition", "57/51 | 62/61"], ["the Clarion", "57/51 | 62/61"]],
    58: [["Service", "58/52 | 18/17"], ["Vitality", "58/52 | 48/21"], ["Demands", "58/52 | 48/21"]],
    59: [["the Sleeping Phoenix", "59/55 | 20/34"], ["Strategy", "59/55 | 16/9"], ["Spirit", "59/55 | 16/9"]],
    60: [["Laws", "60/56 | 50/3"], ["Limitation", "60/56 | 28/27"], ["Distraction", "60/56 | 28/27"]],
    61: [["Maya", "61/62 | 32/42"], ["Thinking", "61/62 | 50/3"], ["Obscuration", "61/62 | 50/3"]],
    62: [["Maya", "62/61 | 42/32"], ["Detail", "62/61 | 3/50"], ["Obscuration", "62/61 | 3/50"]],
    63: [["Consciousness", "63/64 | 5/35"], ["Doubts", "63/64 | 26/45"], ["Dominion", "63/64 | 26/45"]],
    64: [["Consciousness", "64/63 | 35/5"], ["Confusion", "64/63 | 45/26"], ["Dominion", "64/63 | 45/26"]],
  };

  function incarnationCross(personality, design, angle) {
    const sun = personality.find((row) => row.name === "Sun");
    const earth = personality.find((row) => row.name === "Earth");
    const designSun = design.find((row) => row.name === "Sun");
    const designEarth = design.find((row) => row.name === "Earth");
    const gates = `${sun.gate}/${earth.gate} | ${designSun.gate}/${designEarth.gate}`;
    const index = angle === "Juxtaposition" ? 1 : angle === "Left angle" ? 2 : 0;
    const prefix = angle === "Juxtaposition" ? "Juxtaposition Cross" : angle === "Left angle" ? "Left Angle Cross" : "Right Angle Cross";
    const known = CROSSES[sun.gate] && CROSSES[sun.gate][index];
    const named = known && known[1] === gates;
    return {
      gates,
      name: named ? `${prefix} of ${known[0]}` : prefix,
      text: named ? `${prefix} of ${known[0]} (${gates})` : `${prefix} (${gates})`,
    };
  }
  function keyOf(gate) {
    const names = GENE_KEYS[gate] || ["", "", ""];
    return { shadow: names[0], gift: names[1], siddhi: names[2] };
  }

  function assemble(personalitySky, designSky, personalityMotion, designMotion, designWhen) {
    const personality = activations(personalitySky, personalityMotion);
    const design = activations(designSky, designMotion);
    const gates = activeGates(personality, design);
    const channels = channelsOf(gates);
    const { links, defined } = linksFrom(channels);
    const kind = typeOf(defined, links);
    const sun = personality.find((row) => row.name === "Sun");
    const designSun = design.find((row) => row.name === "Sun");
    const profile = `${sun.line}/${designSun.line}`;
    const angle = profileAngle(profile);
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
      angle,
      definition: definitionName(definitionCount(defined, links)),
      notSelf: NOT_SELF[kind.type] || "",
      cross: incarnationCross(personality, design, angle),
      designWhen,
      sequences,
    };
  }

  function skyMotion(date) {
    const longs = BMFChart.tropicalSky(date);
    const ahead = BMFChart.tropicalSky(new Date(date.getTime() + 60 * 60 * 1000));
    const moving = {};
    if (longs && ahead) {
      for (const name of Object.keys(longs)) {
        let delta = ((ahead[name] - longs[name]) % 360 + 360) % 360;
        if (delta > 180) delta -= 360;
        moving[name] = delta < 0;
      }
    }
    return { longs, moving };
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
    const personality = skyMotion(when);
    const designWhen = BMFChart.designInstant(when);
    const design = designWhen && skyMotion(designWhen);
    if (!personality.longs || !design || !design.longs) return { error: "The calculation library did not load." };
    return assemble(personality.longs, design.longs, personality.moving, design.moving, designWhen);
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
