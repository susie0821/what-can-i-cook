// Pixel-art ingredients that fall through the title area, behind the title.
// Each sprite is a square grid (8 × 8, or 16 × 16 for more detail): one character
// per pixel, "." for empty. Every sprite shows at the same size on screen. Most use
// the shared PIXEL_COLORS; a detailed sprite can bring its own { colors, rows }.

const PIXEL_COLORS = {
  R: "#d93a2b", // red
  G: "#3d8b37", // green
  H: "#6cc25f", // light green
  W: "#fffaf0", // white
  o: "#c9b79c", // egg outline
  Y: "#f5b82e", // yolk
  O: "#f08a24", // orange
  S: "#d9c39a", // mushroom stem
  T: "#7cae5a", // broccoli stem
  B: "#c4362c", // raw beef
  E: "#962920", // beef shading
  D: "#6e1a14", // steak outline
  M: "#f2b3ab", // marbling
  A: "#f7e1da", // fat edge
  P: "#f0b9a6", // raw chicken
  Q: "#d9967f", // chicken shading
};

const PIXEL_SPRITES = {
  tomato: ["...GG...", "..GGGG..", ".RRGGRR.", "RRRRRRRR", "RRWRRRRR", "RRRRRRRR", ".RRRRRR.", "..RRRR.."],
  egg: ["..oooo..", ".oWWWWo.", "oWWYYWWo", "oWYYYYWo", "oWYYYYWo", "oWWYYWWo", ".oWWWWo.", "..oooo.."],
  carrot: ["......GG", ".....GG.", "....OOG.", "...OOO..", "..OOO...", ".OOO....", "OO......", "O......."],
  mushroom: ["..RRRR..", ".RWRRWR.", "RRRRRRRR", "RWRRRRWR", "..SSSS..", "..SSSS..", "..SSSS..", "...SS..."],
  broccoli: [".GG.GG..", "GGGGGGG.", "GGHGGGGG", ".GGGGGG.", "..GTTG..", "...TT...", "...TT...", "...TT..."],
  chili: ["......G.", ".....GG.", "....RR..", "...RRR..", "..RRR...", ".RRR....", ".RR.....", "R......."],
  // 16 × 16, for the detail of a raw steak slab in the style of game item icons.
  steak: [
    "................",
    "..........DDD...",
    "........DDBBBD..",
    "......DDBMBBBBD.",
    "....DDBBBBMMBBD.",
    "...DBBMMBBBBBAD.",
    "..DBBBBBBMBBAAD.",
    ".DBMBBBBBBMBAD..",
    ".DBBMMBBBBBBAD..",
    ".DEBBBBMMBBAD...",
    ".DEEBBBBBBAAD...",
    "..DEEEBBBAAD....",
    "...DDEEEAAD.....",
    ".....DDDDD......",
    "................",
    "................",
  ],
  // A whole raw salmon from Shuchen's picture, with the mouth and the gap in the tail filled in.
  salmon: {
    colors: {
      A: "#58403c", // outline
      B: "#bd928b", // jaw
      C: "#99736d", // jaw shading
      E: "#66361d", // back edge
      F: "#ab3533", // body
      G: "#902928", // body shading
      H: "#be4644", // body highlight
      I: "#723530", // belly shading
      J: "#1b2a26", // dark outline
      K: "#3e4e43", // tail outline
      L: "#5d7764", // tail
      M: "#659473", // tail highlight
      N: "#171717", // tail shadow
      O: "#4c6051", // tail shading
    },
    rows: [
      "................",
      "...........AAA..",
      "...........ABBA.",
      "..........ABBCCA",
      ".....AA.EEFGCCCA",
      "....ABCEGFHICAA.",
      "....ACFFFHFJ....",
      "....EFFFHFGJ....",
      "...KLLGHFGIJ....",
      "...KKLMGFIJ.....",
      "..KLLKLLIIJ.....",
      "..KNOOLKIJ......",
      "..KOOAKKJ.......",
      "..KOOCAJ........",
      "....CC..........",
      "................",
    ],
  },
  drumstick: ["......oW", ".....oWo", "....PP..", "..PPPP..", ".PPQPP..", "PPPPPQ..", "PPPPP...", ".PPP...."],
};

// Shown bigger than the rest (.pixel-sprite-big and -medium in style.css).
const SPRITE_SIZES = { salmon: "big", steak: "medium" };
// "Medium speed": each one takes 4.5–6.5 seconds to fall through the title area.
const FALL_SECONDS_MIN = 4.5;
const FALL_SECONDS_MAX = 6.5;

// Turns a sprite grid into an SVG picture with one square per pixel.
function spriteImage(rows, colors) {
  const squares = rows
    .flatMap((row, y) =>
      [...row].map((pixel, x) =>
        pixel === "." ? "" : `<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[pixel]}"/>`,
      ),
    )
    .join("");
  const size = rows.length;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${squares}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// The pixel ingredients as pictures, in PIXEL_SPRITES order; drawn once and reused.
let ingredientPictures = null;

function ingredientImages() {
  if (!ingredientPictures) {
    ingredientPictures = Object.values(PIXEL_SPRITES).map((sprite) =>
      Array.isArray(sprite) ? spriteImage(sprite, PIXEL_COLORS) : spriteImage(sprite.rows, sprite.colors),
    );
  }
  return ingredientPictures;
}

// After finishing a recipe in cooking mode: the pixel ingredients rain down over the whole
// screen for about 2 seconds, then the rain removes itself. Skipped for people who ask for less motion.
const CELEBRATION_LANES = 20;
const CELEBRATION_FALL_MS_MIN = 1200;
const CELEBRATION_FALL_MS_MAX = 1700;
const CELEBRATION_DELAY_MS_MAX = 450;
const CELEBRATION_TOTAL_MS = 2400;

function celebrateCooking() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  const rain = document.createElement("div");
  rain.className = "pixel-celebration";
  rain.setAttribute("aria-hidden", "true");
  // A popover sits on top of every open window (cooking mode opens over the recipe).
  rain.popover = "manual";
  const images = ingredientImages();
  const laneWidth = 100 / CELEBRATION_LANES;
  for (let lane = 0; lane < CELEBRATION_LANES; lane++) {
    const sprite = document.createElement("img");
    sprite.className = "celebration-sprite";
    // Each kind of ingredient appears twice, in shuffled lanes, so none overlap.
    sprite.src = images[lane % images.length];
    sprite.alt = "";
    sprite.style.left = `calc(${lane * laneWidth}% + ${Math.random().toFixed(2)} * (${laneWidth}% - 36px))`;
    sprite.style.animationDuration = `${CELEBRATION_FALL_MS_MIN + Math.random() * (CELEBRATION_FALL_MS_MAX - CELEBRATION_FALL_MS_MIN)}ms`;
    sprite.style.animationDelay = `${Math.random() * CELEBRATION_DELAY_MS_MAX}ms`;
    sprite.style.setProperty("--spin", `${Math.round(Math.random() * 360 - 180)}deg`);
    rain.append(sprite);
  }
  // Shuffle which picture falls in which lane.
  const sprites = [...rain.children];
  for (let i = sprites.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [sprites[i].src, sprites[j].src] = [sprites[j].src, sprites[i].src];
  }
  document.body.append(rain);
  rain.showPopover?.();
  setTimeout(() => rain.remove(), CELEBRATION_TOTAL_MS);
}

function startPixelRain() {
  const header = document.querySelector(".site-header");
  const sky = document.createElement("div");
  sky.className = "pixel-sky";
  sky.setAttribute("aria-hidden", "true");
  const names = Object.keys(PIXEL_SPRITES);
  const images = ingredientImages();
  // One ingredient of each kind, each in its own lane across the width, so no two
  // ever overlap. The lanes are shuffled so the order changes on every visit.
  const lanes = images.map((image, lane) => lane);
  for (let i = lanes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
  }
  const laneWidth = 100 / images.length;
  images.forEach((image, i) => {
    const sprite = document.createElement("img");
    const size = SPRITE_SIZES[names[i]];
    sprite.className = size ? `pixel-sprite pixel-sprite-${size}` : "pixel-sprite";
    sprite.src = image;
    sprite.alt = "";
    // Somewhere inside its lane, never past the lane's edge (--sprite-size is set in style.css).
    sprite.style.left = `calc(${lanes[i] * laneWidth}% + ${Math.random().toFixed(2)} * (${laneWidth}% - var(--sprite-size)))`;
    sprite.style.animationDuration = `${FALL_SECONDS_MIN + Math.random() * (FALL_SECONDS_MAX - FALL_SECONDS_MIN)}s`;
    sprite.style.animationDelay = `${Math.random() * FALL_SECONDS_MAX}s`;
    sky.append(sprite);
  });
  header.prepend(sky);
}

// The profile button's picture: a little pixel chef.
const PROFILE_ICON = {
  colors: {
    o: "#4a2b2b", // outline
    W: "#ffffff", // hat and collar
    H: "#e3dccf", // hat band
    S: "#f2c7a5", // face
    M: "#b8735a", // smile
    E: "#2a1a14", // eyes
    R: "#e8907a", // cheeks
    A: "#8a2d1f", // shirt
  },
  rows: [
    "....ooo.ooo.....",
    "...oWWWoWWWo....",
    "..oWWWWWWWWWo...",
    "..oWWWWWWWWWo...",
    "...oHWWWWWHo....",
    "...oHHHHHHHo....",
    "...oSSSSSSSo....",
    "...oSESSSESo....",
    "...oRSSSSSRo....",
    "...oSSMMMSSo....",
    "....oSSSSSo.....",
    "..ooooSSSoooo...",
    ".oAAAAWWWAAAAo..",
    ".oAAAAAWAAAAAo..",
    ".oAAAAAAAAAAAo..",
    ".ooooooooooooo..",
  ],
};

// The chef with some rows swapped, for the hover animation.
function chefFrame(changes) {
  return PROFILE_ICON.rows.map((row, index) => changes[index] ?? row);
}

// While the cursor is on My profile, the chef hops (style.css) and blinks now and then; when
// it leaves, the chef stops on the normal face (Shuchen's idea). A big-smile face was tried
// and dropped: Shuchen found it odd.
const CHEF_BLINK = chefFrame({ 7: "...oEESSSEEo...." });
// Each step shows for CHEF_FRAME_MS.
const CHEF_FRAMES = ["normal", "normal", "normal", "normal", "normal", "blink", "normal", "normal"];
const CHEF_FRAME_MS = 180;
const profileChefPictures = [];

function showProfileIcon() {
  const icon = document.createElement("img");
  icon.className = "pixel-avatar";
  icon.alt = "";
  // Before the "My profile" words, so the button is never just a picture.
  const button = document.getElementById("profile-button");
  button.prepend(icon);
  profileChefPictures.push(...chefPictures(PROFILE_ICON.colors));
  loopPicturesOnHover(button, icon, profileChefPictures);
}

// The hover pictures in order, in these colors.
function chefPictures(colors) {
  const pictures = { normal: spriteImage(PROFILE_ICON.rows, colors), blink: spriteImage(CHEF_BLINK, colors) };
  return CHEF_FRAMES.map((name) => pictures[name]);
}

// Recolors the chef on the My profile button (profile.js), hover pictures included.
function dressProfileChef(colors) {
  profileChefPictures.splice(0, profileChefPictures.length, ...chefPictures(colors));
  document.querySelector("#profile-button .pixel-avatar").src = profileChefPictures[0];
}

// While the cursor is on the button, the icon steps through the pictures (the first one is the
// still picture) every CHEF_FRAME_MS, over and over; moving away stops it on the first one.
// Nothing moves for people whose device asks for less motion.
function loopPicturesOnHover(button, icon, pictures) {
  icon.src = pictures[0];
  let timer = null;
  let step = 0;
  button.addEventListener("mouseenter", () => {
    if (timer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    step = 0;
    timer = setInterval(() => {
      step = (step + 1) % pictures.length;
      icon.src = pictures[step];
    }, CHEF_FRAME_MS);
  });
  button.addEventListener("mouseleave", () => {
    clearInterval(timer);
    timer = null;
    icon.src = pictures[0];
  });
}

// 👥 Two little chefs chatting, for the Community button (Shuchen's idea): the left one talks
// (open mouth, a speech bubble), the right one is its mirror image in a green shirt.
// A tall, puffy chef's hat (a short one looked like a sushi chef's, Shuchen said).
const MINI_CHEF_ROWS = [
  "..oo.oo...",
  ".oWWoWWo..",
  "oWWWWWWWo.",
  "oWWWWWWWo.",
  "oWWWWWWWo.",
  ".oWWWWWo..",
  ".oWWWWWo..",
  ".oHHHHHo..",
  ".oSSSSSo..",
  ".oSSESEo..",
  ".oRSSSRo..",
  ".oSSSMMo..",
  "..oSSSo...",
  ".oAAWAAo..",
  "oAAAWAAAo.",
  "oAAAAAAAo.",
  "ooooooooo.",
];
const CHAT_BUBBLE_ROWS = [
  "..oooooooo..",
  ".oWWWWWWWWo.",
  "oWWDWWDWWDWo",
  ".oWWWWWWWWo.",
  "..oWoooooo..",
  "..oo........",
];
const MINI_CHEF_EYES_ROW = 9;
const MINI_CHEF_CLOSED_EYES = ".oEESEEo..";
// The bubble's dots are in its row 2, every third pixel; the inside of that row is columns 1–10.
const CHAT_DOTS_ROW = 2;
const CHAT_INSIDE = { from: 1, to: 10 };

// The bubble with its dots scrolled sideways by dotShift pixels (0–2), like a moving sign.
// The dots stay in their row (Shuchen didn't want them hopping).
function chatBubbleRows(dotShift = 0) {
  return CHAT_BUBBLE_ROWS.map((row, index) => {
    if (index !== CHAT_DOTS_ROW) {
      return row;
    }
    return [...row]
      .map((pixel, column) =>
        column < CHAT_INSIDE.from || column > CHAT_INSIDE.to ? pixel : (column - dotShift) % 3 === 0 ? "D" : "W",
      )
      .join("");
  });
}

// The whole 24×24 picture: the bubble (one row lower when bobbed down), then the two chefs,
// the right one a mirror image in green; blink closes both chefs' eyes.
function communityRows({ dotShift = 0, bobDown = false, blink = false } = {}) {
  const blankRow = ".".repeat(24);
  const bubble = chatBubbleRows(dotShift).map((row) => `......${row}......`);
  const chef = MINI_CHEF_ROWS.map((row, index) => (blink && index === MINI_CHEF_EYES_ROW ? MINI_CHEF_CLOSED_EYES : row));
  return [
    ...(bobDown ? [blankRow] : []),
    ...bubble,
    ...(bobDown ? [] : [blankRow]),
    ...chef.map((row) => `${row}....${[...row].reverse().join("").replace(/A/g, "B")}`),
  ];
}

const COMMUNITY_ICON = {
  colors: { ...PROFILE_ICON.colors, B: "#3d6b47", D: "#a0522d" },
  rows: communityRows(),
};

// While the cursor is on Community (Shuchen's idea): the whole bubble bounces (up for two
// steps, down for two), its dots scroll sideways, and the chefs blink once a round.
const COMMUNITY_FRAMES = Array.from({ length: 12 }, (_, step) => ({
  dotShift: step % 3,
  bobDown: Math.floor(step / 2) % 2 === 1,
  blink: step === 9,
}));

function showCommunityIcon() {
  const icon = document.createElement("img");
  icon.className = "pixel-avatar";
  icon.alt = "";
  const button = document.getElementById("community-button");
  button.prepend(icon);
  loopPicturesOnHover(
    button,
    icon,
    COMMUNITY_FRAMES.map((frame) => spriteImage(communityRows(frame), COMMUNITY_ICON.colors)),
  );
}

// A small fridge for "Always in my fridge" (there's no fridge emoji).
const FRIDGE_ICON = {
  colors: {
    o: "#4f5b66", // outline
    W: "#f4f8fb", // door
    S: "#c5d2dc", // shade
    H: "#8b98a5", // handles
  },
  rows: [
    "...oooooooooo...",
    "..oWWWWWWWWWSo..",
    "..oWHWWWWWWWSo..",
    "..oWHWWWWWWWSo..",
    "..oWWWWWWWWWSo..",
    "..oooooooooooo..",
    "..oWWWWWWWWWSo..",
    "..oWHWWWWWWWSo..",
    "..oWHWWWWWWWSo..",
    "..oWHWWWWWWWSo..",
    "..oWWWWWWWWWSo..",
    "..oWWWWWWWWWSo..",
    "..oWWWWWWWWWSo..",
    "..oSSSSSSSSSSo..",
    "...oooooooooo...",
    "...oo......oo...",
  ],
};

// A pot of tomato soup, shown while recipes are being searched (bubbles are added in CSS).
const POT_ICON = {
  colors: {
    o: "#3b2f2f", // outline
    R: "#d9622b", // soup
    Y: "#f0a35e", // soup highlights
    H: "#c3c8cf", // pot highlight
    P: "#8a8f98", // pot
    S: "#5f646c", // pot shade
  },
  rows: [
    "................",
    "................",
    "................",
    "................",
    "................",
    "...oooooooooo...",
    "..oRRYRRRRYRRo..",
    "oooHPPPPPPPPSooo",
    "o.oHPPPPPPPPSo.o",
    "oooHPPPPPPPPSooo",
    "..oHPPPPPPPPSo..",
    "..oHPPPPPPPPSo..",
    "..oSPPPPPPPPSo..",
    "...oSSSSSSSSo...",
    "....oooooooo....",
    "................",
  ],
};

// A round, chubby red alarm clock with gold bells, shown ringing when a cooking timer finishes.
const ALARM_ICON = {
  colors: {
    o: "#3b2f2f", // outline and hands
    R: "#d9443b", // body
    H: "#f08a80", // shine on the body
    D: "#9e2b25", // feet
    W: "#fffaf0", // face
    Y: "#f2c14e", // bells
  },
  rows: [
    "..YY........YY..",
    ".YYYY..oo..YYYY.",
    ".YYYY.oooo.YYYY.",
    "....oooooooo....",
    "..ooRRHHRRRRoo..",
    ".oRRHRRRRRRRRRo.",
    ".oRRRWWWWWWRRRo.",
    "oRRRWWWoWWWWRRRo",
    "oRRWWWWoWWWWWRRo",
    "oRRWWWWooooWWRRo",
    "oRRRWWWWWWWWRRRo",
    ".oRRRWWWWWWRRRo.",
    ".oRRRRRRRRRRRRo.",
    "..ooRRRRRRRRoo..",
    "....oooooooo....",
    "...oDo....oDo...",
  ],
};

// The pixel icons that replace emoji in My profile, on Light meals and on the shopping button.
const OUTLINE = "#3b2f2f";

// A white bowl of salad with a tomato, for 🥗 Light meals.
const SALAD_ICON = {
  colors: { o: OUTLINE, G: "#5fae4e", L: "#8fd16a", R: "#d9443b", B: "#f4f8fb", S: "#c5d2dc" },
  rows: [
    "................",
    "................",
    "................",
    "......LL..G.....",
    "....LLGGLGGG....",
    "...GGLRRGLLGG...",
    "..GLGRRRRGGLGG..",
    "..GGLLRRLGLLGG..",
    ".oooooooooooooo.",
    ".oBBBBBBBBBBBSo.",
    "..oGGGGGGGGGSo..",
    "..oBBBBBBBBBSo..",
    "...oBBBBBBBSo...",
    "....ooSSSSoo....",
    ".....oooooo.....",
    "................",
  ],
};

// A ruled notebook with rings and a red ribbon, for ✍️ My recipes.
const NOTEBOOK_ICON = {
  colors: { o: OUTLINE, K: "#8b98a5", W: "#fffaf0", l: "#9fb6c9", S: "#e3dccb", R: "#d9443b" },
  rows: [
    "................",
    "...K.K.K.K.K....",
    "..oKoKoKoKoKoo..",
    "..oWWWWWWWWWWo..",
    "..oWllllllllWo..",
    "..oWWWWWWWWWWo..",
    "..oWllllllWWWo..",
    "..oWWWWWWWWWWo..",
    "..oWllllllllWo..",
    "..oWWWWWWWWWWo..",
    "..oWllllWWWWWo..",
    "..oWWWWWWWWWWo..",
    "..oWWWWWWWWWWo..",
    "..oSSSSSSSSSSo..",
    "...ooooooRooo...",
    ".........R......",
  ],
};

// A brown paper grocery bag with greens and a loaf of bread, for 🛒 the shopping list
// (Shuchen didn't like the cart).
const BAG_ICON = {
  colors: { o: OUTLINE, K: "#d6a066", D: "#a8743f", G: "#5fae4e", L: "#8fd16a", Y: "#f0c27a", B: "#c58a3e" },
  rows: [
    "...........oo...",
    "..........oYYo..",
    "...L..G..oYBo...",
    "...LG.GL.oYYo...",
    "....GLGL.oYBo...",
    "..ooGGGGooYYoo..",
    "..oKKKKKKKKKDo..",
    "..oDDDDDDDDDDo..",
    "..oKKKKKKKKKDo..",
    "..oKKKKKKKKKDo..",
    "..oKKKKKKKKKDo..",
    "..oKKKKKKKKKDo..",
    "..oKKKKKKKKKDo..",
    "..oKKKKKKKKKDo..",
    "..oooooooooooo..",
    "................",
  ],
};

// A red heart with a shine, for ♥ My favorites.
const HEART_ICON = {
  colors: { o: OUTLINE, R: "#d9443b", H: "#f08a80", D: "#9e2b25" },
  rows: [
    "................",
    "................",
    "..oooo....oooo..",
    ".oRRRRo..oRRRRo.",
    "oRHHRRRooRRRRRRo",
    "oRHRRRRRRRRRRRRo",
    "oRRRRRRRRRRRRRRo",
    "oRRRRRRRRRRRRRDo",
    ".oRRRRRRRRRRRDo.",
    "..oRRRRRRRRRDo..",
    "...oRRRRRRRDo...",
    "....oRRRRRDo....",
    ".....oRRRDo.....",
    "......oRDo......",
    ".......oo.......",
    "................",
  ],
};

// A round blue clock, for 🕘 History.
const CLOCK_ICON = {
  colors: { o: OUTLINE, B: "#6aa9d9", W: "#fffaf0" },
  rows: [
    "................",
    ".....oooooo.....",
    "...ooBBBBBBoo...",
    "..oBBWWWWWWBBo..",
    ".oBWWWWoWWWWWBo.",
    ".oBWWWWoWWWWWBo.",
    "oBWWWWWoWWWWWWBo",
    "oBWWWWWoWWWWWWBo",
    "oBWWWWWoooooWWBo",
    "oBWWWWWWWWWWWWBo",
    ".oBWWWWWWWWWWBo.",
    ".oBWWWWWWWWWWBo.",
    "..oBBWWWWWWBBo..",
    "...ooBBBBBBoo...",
    ".....oooooo.....",
    "................",
  ],
};

// The same heart, empty (cream inside), for dishes not saved yet.
const HEART_EMPTY_ICON = {
  colors: { o: OUTLINE, R: "#fffaf0", H: "#fffaf0", D: "#eadfcd" },
  rows: HEART_ICON.rows,
};

// A blue rice bowl with chopsticks, for "Show N dishes".
const BOWL_ICON = {
  colors: { o: OUTLINE, W: "#fffaf0", S: "#e3dccb", B: "#6aa9d9", D: "#3f7fb0", C: "#a8743f" },
  rows: [
    "..............C.",
    ".............C.C",
    "............C.C.",
    ".....ooooooC.C..",
    "...ooWWWWWCoCo..",
    "..oWWWSWWCWCWo..",
    ".oWWSWWWCWCWWWo.",
    "oooooooooooooooo",
    "oBBBBBBBBBBBBBDo",
    ".oBBWBBBBWBBBDo.",
    "..oBBBBBBBBBDo..",
    "...oBBBBBBBDo...",
    "....oDDDDDDo....",
    ".....oooooo.....",
    "................",
    "................",
  ],
};

// An open book with a red cover, for "Story behind the dish".
const BOOK_ICON = {
  colors: { o: OUTLINE, W: "#fffaf0", l: "#9fb6c9", R: "#d9443b" },
  rows: [
    "................",
    "................",
    "................",
    ".oooooo..oooooo.",
    "oWWWWWWooWWWWWWo",
    "oWllllWooWllllWo",
    "oWWWWWWooWWWWWWo",
    "oWllllWooWllllWo",
    "oWWWWWWooWWWWWWo",
    "oWlllWWooWllllWo",
    "oWWWWWWooWWWWWWo",
    "oooooooooooooooo",
    "oRRRRRRRRRRRRRRo",
    ".oooooooooooooo.",
    "................",
    "................",
  ],
};

// A paper plane, for Share.
const PLANE_ICON = {
  colors: { o: OUTLINE, W: "#fffaf0", S: "#c5d2dc" },
  rows: [
    "................",
    "............ooo.",
    ".........oooWWo.",
    "......oooWWWWo..",
    "...oooWWWWWWSo..",
    ".ooWWWWWWWWSo...",
    "..ooWWWWWWSSo...",
    "....ooWWWSSo....",
    ".....oWWSoSo....",
    ".....oWSo.So....",
    ".....oSo..oo....",
    ".....oo.........",
    "................",
    "................",
    "................",
    "................",
  ],
};

// A magnifying glass, for festival foods you can search.
const SEARCH_ICON = {
  colors: { o: OUTLINE, G: "#cfe8f5", H: "#ffffff", K: "#a8743f" },
  rows: [
    "................",
    "...oooo.........",
    "..oGGGGo........",
    ".oGHGGGGo.......",
    ".oHGGGGGo.......",
    ".oGGGGGGo.......",
    ".oGGGGGGo.......",
    "..oGGGGo........",
    "...ooooKK.......",
    ".......KKK......",
    "........KKK.....",
    ".........KKK....",
    "..........KK....",
    "................",
    "................",
    "................",
  ],
};

// A shop receipt with a torn bottom, for Scan a Receipt.
const RECEIPT_ICON = {
  colors: { o: OUTLINE, W: "#fffaf0", l: "#9fb6c9" },
  rows: [
    "................",
    "...oooooooooo...",
    "...oWWWWWWWWo...",
    "...oWllllWlWo...",
    "...oWWWWWWWWo...",
    "...oWlllWWlWo...",
    "...oWWWWWWWWo...",
    "...oWllllWlWo...",
    "...oWWWWWWWWo...",
    "...oWllllllWo...",
    "...oWWWWWWWWo...",
    "...oWWWWWWWWo...",
    "...oWooWooWWo...",
    "................",
    "................",
    "................",
  ],
};

// A grey bin, for deleting one of my recipes.
const TRASH_ICON = {
  colors: { o: OUTLINE, H: "#c5d2dc", K: "#8b98a5", D: "#5f646c" },
  rows: [
    "................",
    "......oooo......",
    "..oooooooooooo..",
    "..oHHHHHHHHHKo..",
    "..oooooooooooo..",
    "...oHKDKKDKKo...",
    "...oHKDKKDKKo...",
    "...oHKDKKDKKo...",
    "...oHKDKKDKKo...",
    "...oHKDKKDKKo...",
    "...oHKDKKDKKo...",
    "...oHKDKKDKKo...",
    "...oHKDKKDKKo...",
    "...oooooooooo...",
    "................",
    "................",
  ],
};

// The bin opening, for the delete animation in community.js: the lid lifts straight up, then tips back.
const TRASH_BODY_ROWS = [
  "...oHKDKKDKKo...",
  "...oHKDKKDKKo...",
  "...oHKDKKDKKo...",
  "...oHKDKKDKKo...",
  "...oHKDKKDKKo...",
  "...oHKDKKDKKo...",
  "...oooooooooo...",
  "................",
  "................",
];
const TRASH_LIFTED_ICON = {
  colors: TRASH_ICON.colors,
  rows: [
    "......oooo......",
    "..oooooooooooo..",
    "..oHHHHHHHHHKo..",
    "..oooooooooooo..",
    "................",
    "...oooooooooo...",
    "...oHKDKKDKKo...",
    ...TRASH_BODY_ROWS,
  ],
};
const TRASH_OPEN_ICON = {
  colors: TRASH_ICON.colors,
  rows: [
    ".ooo............",
    ".oHHooo.........",
    ".ooHHHHooo......",
    "...oooHHHHooo...",
    "......oooHHKKoo.",
    ".........ooooo..",
    "...oooooooooo...",
    ...TRASH_BODY_ROWS,
  ],
};

// A yellow pencil with a pink eraser, for editing one of my recipes.
const PENCIL_ICON = {
  colors: { o: OUTLINE, Y: "#f2c14e", B: "#d9a032", P: "#f08a80", K: "#8b98a5", W: "#f0d2a8" },
  rows: [
    "................",
    "............oo..",
    "...........oPPo.",
    "..........oKKPo.",
    ".........oYKKo..",
    "........oYYBo...",
    ".......oYYBo....",
    "......oYYBo.....",
    ".....oYYBo......",
    "....oYYBo.......",
    "...oWWBo........",
    "...oWWo.........",
    "...ooo..........",
    "................",
    "................",
    "................",
  ],
};

// A green tick, as the title of the pixel shopping note.
const TICK_ICON = {
  colors: { o: OUTLINE, G: "#5fae4e", L: "#8fd16a" },
  rows: [
    "................",
    "................",
    "............ooo.",
    "...........oGLo.",
    "..........oGGo..",
    ".ooo.....oGGo...",
    "oGLo....oGGo....",
    "oGGGo..oGGo.....",
    ".oGGGooGGo......",
    "..oGGGGGo.......",
    "...oGGGo........",
    "....oGo.........",
    ".....o..........",
    "................",
    "................",
    "................",
  ],
};

// 💬 A cream speech bubble with three dots, for Community comments (instead of the emoji).
const COMMENT_ICON = {
  colors: { o: OUTLINE, W: "#fffcf7", S: "#e9dcc8", D: "#a0522d" },
  rows: [
    "................",
    "..oooooooooooo..",
    ".oWWWWWWWWWWWWo.",
    "oWWWWWWWWWWWWWWo",
    "oWWWWWWWWWWWWWWo",
    "oWWDDWWDDWWDDWWo",
    "oWWDDWWDDWWDDWWo",
    "oWWWWWWWWWWWWWWo",
    "oSWWWWWWWWWWWWSo",
    ".oSSSSSSSSSSSSo.",
    "..ooSSoooooooo..",
    "...oSo..........",
    "..oSo...........",
    ".oo.............",
    "................",
    "................",
  ],
};

// ☀️ / 🌙 The day/night button (theme.js): a sun with rays, and a crescent moon with a star.
// (Shuchen tried a second version with longer rays and kept this first one.)
const SUN_ICON = {
  colors: { o: OUTLINE, Y: "#ffd84a", O: "#f2a33a", R: "#f2a33a" },
  rows: [
    "................",
    ".......RR.......",
    "..R....RR....R..",
    "...R........R...",
    "......oooo......",
    ".....oYYYYo.....",
    "....oYYYYYYo....",
    ".RR.oYYYYYYo.RR.",
    ".RR.oYYYYYYo.RR.",
    "....oOYYYYOo....",
    ".....oOOOOo.....",
    "......oooo......",
    "...R........R...",
    "..R....RR....R..",
    ".......RR.......",
    "................",
  ],
};

// A moon mostly in shadow: a thin lit crescent curves along the left edge, and the rest is
// dark (Shuchen's choice, after a crescent, a full moon, and a straight-edged half moon).
const MOON_ICON = {
  colors: { o: OUTLINE, Y: "#f6efc9", c: "#ddd2a3", D: "#4b4f66", d: "#3a3d52" },
  rows: [
    "................",
    ".....oooooo.....",
    "...ooYYYDDDoo...",
    "..oYYYYDDDDDDo..",
    ".oYYYYDDDDDDDDo.",
    ".oYYYYDDDdDDDDo.",
    "oYYYYDDDDDDDDDDo",
    "oYcYYDDDDDDdDDDo",
    "oYYYYDDdDDDDDDDo",
    "oYYcYDDDDDDDDDDo",
    "oYYYYDDDDDdDDDDo",
    ".oYYYYDDDDDDDDo.",
    ".oYYYYDDDDDDDDo.",
    "..oYYYYDDDDDDo..",
    "...ooYYYDDDoo...",
    ".....oooooo.....",
  ],
};

// A cream instant camera with a rainbow stripe, for "Take a photo" in the Community (it replaced a
// grey camera Shuchen wanted changed).
const CAMERA_ICON = {
  colors: {
    o: OUTLINE, C: "#f7f1e3", S: "#e3d7bf", K: "#2f3640", W: "#ffffff",
    R: "#e5533d", O: "#f2a33a", Y: "#f6d04d", G: "#5fae4e", B: "#4f8fd6",
  },
  rows: [
    "................",
    "................",
    ".oooooooooooooo.",
    "oCCCCCCCCCCooCRo",
    "oCCCCooooCCooCCo",
    "oCCCoKKKKoCCCCCo",
    "oCCoKKWKKKoCCCCo",
    "oCCoKWKKKKoCCCCo",
    "oCCoKKKKKKoCCCCo",
    "oCCCoKKKKoCCCCCo",
    "oCCCCooooCCCCCCo",
    "oRROOYYGGBBCCCCo",
    "oSSSSSSSSSSSSSSo",
    "oSSoooooooooSSSo",
    ".oooooooooooooo.",
    "................",
  ],
};

const PIXEL_ICONS = {
  camera: CAMERA_ICON,
  sun: SUN_ICON,
  moon: MOON_ICON,
  comment: COMMENT_ICON,
  tick: TICK_ICON,
  "heart-empty": HEART_EMPTY_ICON,
  bowl: BOWL_ICON,
  book: BOOK_ICON,
  plane: PLANE_ICON,
  search: SEARCH_ICON,
  receipt: RECEIPT_ICON,
  trash: TRASH_ICON,
  "trash-lifted": TRASH_LIFTED_ICON,
  "trash-open": TRASH_OPEN_ICON,
  pencil: PENCIL_ICON,
  fridge: FRIDGE_ICON,
  pot: POT_ICON,
  alarm: ALARM_ICON,
  salad: SALAD_ICON,
  notebook: NOTEBOOK_ICON,
  bag: BAG_ICON,
  heart: HEART_ICON,
  clock: CLOCK_ICON,
};

// Shared as CSS variables, so elements app.js draws before this file loads still show them.
function showPixelIcons() {
  for (const [name, icon] of Object.entries(PIXEL_ICONS)) {
    document.documentElement.style.setProperty(`--${name}-icon`, `url("${spriteImage(icon.rows, icon.colors)}")`);
  }
}

startPixelRain();
showProfileIcon();
showCommunityIcon();
showPixelIcons();

// 🌓 Moon phases on the day/night button (Shuchen's idea): while the mouse is over it, the lit
// part sweeps round, from a thin crescent to full and back to dark, over and over. The frames
// are worked out from MOON_ICON's outline and craters, so they match the resting moon.
const MOON_PHASE_FRAMES = 16;

// phase: 0 is a new moon (all dark), 0.5 full, and the lit side grows from the right before 0.5
// and shrinks to the left after it, as the real moon does.
function moonPhaseRows(phase) {
  // Where the shadow's edge is, from the right (1) to the left (-1) and back,
  // moving the same amount every frame so no phase lingers.
  const edge = phase < 0.5 ? 1 - 4 * phase : -1 + 4 * (phase - 0.5);
  return MOON_ICON.rows.map((row) => {
    // How far across the moon a pixel is (-1 left edge, 1 right edge), measured against this
    // row's own width, so the new moon is all dark and the full moon all lit.
    const inside = [...row].flatMap((pixel, x) => (pixel === "." || pixel === "o" ? [] : [Math.abs(x - 7.5)]));
    const halfWidth = Math.max(...inside, 0) + 0.01;
    return [...row]
      .map((pixel, x) => {
        if (pixel === "." || pixel === "o") {
          return pixel;
        }
        const across = (x - 7.5) / halfWidth;
        const lit = phase < 0.5 ? across > edge : across < -edge;
        const crater = pixel === "c" || pixel === "d";
        return lit ? (crater ? "c" : "Y") : crater ? "d" : "D";
      })
      .join("");
  });
}

function showMoonPhasesOnHover() {
  const button = document.getElementById("theme-button");
  const icon = button.querySelector(".pixel-icon");
  // Starts just past the resting moon's thin left crescent, so the first frames follow on from it.
  const pictures = Array.from({ length: MOON_PHASE_FRAMES }, (_, index) =>
    spriteImage(moonPhaseRows((0.875 + index / MOON_PHASE_FRAMES) % 1), MOON_ICON.colors),
  );
  let timer = null;
  button.addEventListener("mouseenter", () => {
    // Not on touch screens, where there's no mouse to move away and stop it.
    if (timer || !window.matchMedia("(hover: hover)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    let step = 0;
    icon.style.backgroundImage = `url("${pictures[0]}")`;
    timer = setInterval(() => {
      step = (step + 1) % pictures.length;
      icon.style.backgroundImage = `url("${pictures[step]}")`;
    }, CHEF_FRAME_MS);
  });
  button.addEventListener("mouseleave", () => {
    clearInterval(timer);
    timer = null;
    icon.style.backgroundImage = "";
  });
}

showMoonPhasesOnHover();
