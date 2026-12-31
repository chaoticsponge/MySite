/*
 * The About page walk: a small block world drawn with WebGL. Scrolling moves
 * the walker from stop to stop, and each place builds itself on arrival.
 * The dark theme is night.
 *
 * STOPS sets where each place is and how the camera sees it; the functions in
 * PLACES build them from boxes. Units are blocks, x runs along the walk,
 * y is up, and buildings stand behind the path at negative z.
 */
(function () {
  const canvas = document.querySelector(".world");
  const sections = Array.from(document.querySelectorAll(".stop"));
  if (!canvas || !sections.length) return;
  // Without 3D graphics the page is a plain read
  function plain() {
    canvas.remove();
    document.body.classList.add("no-world");
  }
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) return plain();
  // Phones can take the graphics away from a page left in the background
  canvas.addEventListener("webglcontextlost", (event) => event.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => window.location.reload());
  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // span: blocks seen from top to bottom; wide: blocks that must fit across;
  // look: camera height; turn: camera angle in degrees
  const STOPS = [
    { x: 0, z: 0, span: 22, wide: 20, look: 4, turn: 32 },
    { x: 50, z: -6, span: 36, wide: 32, look: 6.5, turn: 24 },
    { x: 102, z: 4, span: 33, wide: 30, look: 6, turn: 38 },
    { x: 158, z: -4, span: 50, wide: 42, look: 12, turn: 22 },
    { x: 214, z: 6, span: 70, wide: 38, look: 23.5, turn: 36 },
    { x: 270, z: -2, span: 84, wide: 44, look: 29, turn: 26 },
    { x: 324, z: 3, span: 38, wide: 38, look: 5.5, turn: 34 },
    { x: 378, z: -2, span: 30, wide: 30, look: 6.5, turn: 28 },
  ];
  const PLAIN = 0, WINDOWS = 1, LAMP = 2, WATER = 3, SCREEN = 4, TERMINAL = 5;

  /* ---------- Building the world ---------- */

  const data = []; // per box: position 3, size 3, colour 3, birth, material
  const random = (n) => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5453) % 1;
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  let place = 0;
  let tallest = 1;

  // A box from its lowest corner. Boxes land in order of height.
  function box(x, y, z, w, h, d, colour, material = PLAIN, order) {
    const at = STOPS[place];
    const when = order === undefined ? Math.max(0, y) / tallest + random(data.length) * 0.08 : order;
    data.push(at.x + x, y, at.z + z, w, h, d, ...rgb(colour), place - 0.5 + Math.min(1, when) * 0.5, material);
  }
  // A tall box in slices, so that it goes up floor by floor
  function tower(x, y, z, w, h, d, colour, material, slice = 2) {
    for (let up = 0; up < h; up += slice) box(x, y + up, z, w, Math.min(slice, h - up), d, colour, material);
  }
  function island(left, right, back, front, top, under, seed) {
    for (let z = back; z < front; z += 1) {
      const across = (z - back + 0.5) / (front - back) * 2 - 1;
      const round = Math.pow(1 - Math.pow(Math.abs(across), 3.2), 0.4);
      const a = Math.round((left - (left + right) / 2) * round + random(z + seed) * 1.6);
      const b = Math.round((right - (left + right) / 2) * round - random(z + seed + 50) * 1.6);
      const middle = Math.round((left + right) / 2);
      const order = random(z + seed) * 0.12 - 0.05;
      box(middle + a, -1, z, b - a, 1, 1, top, PLAIN, order);
      box(middle + a + 1, -2, z, b - a - 2, 1, 1, under, PLAIN, order);
      if (Math.abs(across) < 0.75) box(middle + a + 3, -3, z, b - a - 6, 1, 1, under, PLAIN, order);
    }
  }
  function tree(x, z, h = 4, leaf = "#7da35a") {
    tower(x, 0, z, 1, h, 1, "#8a6242", PLAIN, 1);
    box(x - 2, h - 1, z - 1, 5, 2, 3, leaf);
    box(x - 1, h - 1, z - 2, 3, 2, 5, leaf);
    box(x - 1, h + 1, z - 1, 3, 1, 3, leaf);
    box(x, h + 2, z, 1, 1, 1, leaf);
  }
  function palm(x, z, h) {
    tower(x, 0, z, 1, h, 1, "#a37c50", PLAIN, 1);
    const g = "#6f9a4e";
    box(x - 3, h, z, 7, 1, 1, g);
    box(x, h, z - 3, 1, 1, 7, g);
    [[-4, 0], [4, 0], [0, -4], [0, 4]].forEach(([a, b]) => box(x + a, h - 1, z + b, 1, 1, 1, g));
    box(x, h + 1, z, 1, 1, 1, g);
  }
  function person(x, y, z, shirt, hair) {
    box(x, y, z, 0.9, 1, 0.6, "#3a4152");
    box(x - 0.05, y + 1, z - 0.05, 1, 1.1, 0.7, shirt);
    box(x + 0.05, y + 2.1, z - 0.1, 0.8, 0.8, 0.8, hair);
  }

  const PLACES = [
    function start() {
      tallest = 9;
      island(-10, 11, -9, 7, "#86ab5f", "#9a7653", 1);
      tree(-6, -5, 5);
      tree(6, -6, 4, "#94b565");
      // A signpost pointing down the path
      tower(4, 0, -2, 0.5, 4, 0.5, "#8a6242", PLAIN, 1);
      box(3.4, 2.7, -1.6, 4, 1.1, 0.3, "#c99a62");
      box(7.4, 2.95, -1.6, 0.6, 0.6, 0.3, "#c99a62");
      [[-3, 2, "#e8b84a"], [-8, 1, "#e0805f"], [2, -5, "#d394ab"], [-1, -7, "#e8b84a"], [8, 2, "#8f97cf"]].forEach(([x, z, c]) => {
        box(x + 0.35, 0, z + 0.35, 0.3, 0.6, 0.3, "#5f8a45");
        box(x + 0.2, 0.6, z + 0.2, 0.6, 0.5, 0.6, c);
      });
    },
    function university() {
      tallest = 17;
      island(-16, 18, -20, 7, "#86ab5f", "#9a7653", 2);
      box(-2, 0, -7, 6, 0.15, 10, "#d9cfbd");
      const wall = "#e7d8bd";
      [-13, 5].forEach((x) => {
        tower(x, 0, -16, 10, 8, 8, wall, WINDOWS);
        box(x - 0.5, 8, -16.5, 11, 1, 9, "#b85f48");
        box(x + 1, 9, -15, 8, 1, 6, "#b85f48");
      });
      tower(-3, 0, -16, 8, 10, 7, "#efe4cf", PLAIN);
      [-3, -1, 2, 4].forEach((x) => tower(x, 1, -8.6, 1, 8, 1, "#fbf7ee", PLAIN));
      box(-4, 0, -9, 10, 1, 2.6, "#d9cfbd");
      box(-0.4, 1, -9.1, 2.8, 4.5, 0.3, "#7a4a35");
      for (let i = 0; i < 4; i += 1) box(-4 + i * 1.3, 9 + i, -16, 10 - i * 2.6, 1, 8.6, "#fbf7ee");
      tower(-1, 13, -14, 4, 5, 4, "#efe4cf", PLAIN);
      box(-0.2, 14.4, -10.1, 2.4, 2.4, 0.3, "#fbf7ee", LAMP);
      // Clock hands, then marks at 12, 3, 6 and 9
      box(0.9, 15.5, -9.85, 0.2, 0.7, 0.12, "#2a2a2e");
      box(0.9, 15.5, -9.85, 0.6, 0.2, 0.12, "#2a2a2e");
      [[0.92, 16.5], [1.95, 15.52], [0.92, 14.55], [-0.1, 15.52]].forEach(([x, y]) => box(x, y, -9.85, 0.16, 0.16, 0.12, "#2a2a2e"));
      box(-1.5, 18, -14.5, 5, 1, 5, "#b85f48");
      box(-0.5, 19, -13.5, 3, 1, 3, "#b85f48");
      // Books, with a graduation cap on top
      box(9, 0, -4, 6, 1.4, 4.4, "#8f97cf");
      box(9.4, 1.4, -3.8, 5.4, 1.4, 4, "#e8b84a");
      box(9.1, 2.8, -4, 5.6, 1.4, 4.2, "#e0805f");
      box(10.4, 4.2, -3.2, 3, 1.2, 2.6, "#2f3340");
      box(9.2, 5.4, -4.2, 5.4, 0.4, 4.6, "#3b4050");
      box(14.2, 3.9, 0, 0.3, 1.6, 0.3, "#e8b84a");
      tree(-13, -3, 4);
      tree(-9, -5, 3, "#94b565");
    },
    function stage() {
      tallest = 14;
      island(-16, 17, -19, 8, "#c9c2b4", "#8e8578", 3);
      box(-11, 0, -17, 23, 2, 11, "#33343c");
      box(-3, 2, -13, 7, 0.2, 5, "#d1493f");
      box(-2, 2, -14, 5, 0.2, 7, "#d1493f");
      tower(-9, 2, -17, 19, 11, 1, "#24252c", PLAIN);
      box(-8, 3.5, -16, 17, 8.5, 0.3, "#8f97cf", SCREEN, 0.95);
      [-11, 10.5].forEach((x) => {
        tower(x, 2, -16, 1.4, 12, 1.4, "#55575f", PLAIN);
        box(x, 2, -13.5, 1.6, 4, 1.6, "#1d1e23");
      });
      box(-11, 14, -16, 23, 1.2, 1.4, "#55575f");
      for (let x = -9; x <= 9; x += 3) box(x, 13, -15.8, 1.2, 1, 1.2, "#ffd98a", LAMP);
      person(0, 2.2, -11, "#e8b84a", "#2b2320");
      const shirts = ["#e0805f", "#7fb39a", "#8f97cf", "#d394ab", "#8dbbd6", "#b3bf6a", "#e8b84a"];
      const hair = ["#2b2320", "#4a3426", "#1f1d22", "#6b4a30"];
      let n = 0;
      for (let row = 0; row < 3; row += 1) {
        for (let x = -9; x <= 9; x += 2) {
          n += 1;
          if (random(n + 9) > 0.14) person(x + (row % 2) * 0.9, 0, -4.6 + row * 1.7, shirts[n % 7], hair[n % 4]);
        }
      }
    },
    function singapore() {
      tallest = 29;
      island(-21, 22, -21, 7, "#a9b98a", "#8e8578", 4);
      box(-15, 0, -7, 32, 0.15, 4, "#8dbbd6", WATER);
      // Three towers under one long roof garden
      [-13, -3, 7].forEach((x) => {
        for (let y = 0; y < 23; y += 1) {
          const lean = Math.pow(Math.max(0, 14 - y) / 14, 1.6) * 3;
          box(x, y, -14 + lean, 6, 1, 2.6, "#dfe6ea", WINDOWS);
          box(x, y, -16.6, 6, 1, 2.6, "#cfd8de", WINDOWS);
        }
      });
      box(-16, 23, -17.4, 32, 1, 6.6, "#f4f2ec");
      box(-18, 24, -17.8, 37, 1.2, 7.4, "#f4f2ec");
      box(-16, 25.2, -16.6, 20, 0.2, 3, "#8dbbd6", WATER);
      for (let x = -16; x < 18; x += 3) box(x, 25.2, -12.6, 1.8, 1.6, 1.4, "#6f9a4e");
      // Supertrees
      [[15, -5, 11], [18.5, -9, 8], [-18, -6, 9]].forEach(([x, z, h]) => {
        tower(x, 0, z, 1, h, 1, "#a05a86", PLAIN, 1);
        box(x - 1, h - 2, z - 1, 3, 1, 3, "#b86f9b");
        box(x - 2, h - 1, z - 2, 5, 1, 5, "#c884ab");
        box(x - 3, h, z - 3, 7, 0.6, 7, "#d394ab", LAMP);
      });
      // A chain of blocks
      [-10, -5, 0].forEach((x, i) => {
        box(x, 0.6, -2.4, 2.6, 2.6, 2.6, "#e8b84a", PLAIN, 0.7 + i * 0.1);
        box(x + 0.7, 1.3, 0.2, 1.2, 1.2, 0.1, "#fbf0cf", LAMP, 0.72 + i * 0.1);
        if (i < 2) box(x + 2.6, 1.6, -1.4, 2.4, 0.6, 0.6, "#6d6f78", PLAIN, 0.8 + i * 0.1);
      });
    },
    function kualaLumpur() {
      tallest = 47;
      island(-17, 18, -22, 7, "#8fae6b", "#9a7653", 5);
      box(-13, 0, -18, 27, 1, 12, "#d6d8d6");
      [-10, 4].forEach((x) => {
        [[0, 24, 0], [24, 10, 1], [34, 6, 2], [40, 3, 2.8]].forEach(([y, h, inset]) => {
          const a = 7.4 - inset * 2;
          for (let up = 0; up < h; up += 2) {
            box(x + inset, 1 + y + up, -16 + inset + 1.2, a, 1.6, a - 2.4, "#c3d0d6", WINDOWS);
            box(x + inset + 1.2, 1 + y + up, -16 + inset, a - 2.4, 1.6, a, "#c3d0d6", WINDOWS);
            box(x + inset - 0.15, 2.6 + y + up, -16 + inset + 1, a + 0.3, 0.4, a - 2, "#eef2f3");
            box(x + inset + 1, 2.6 + y + up, -16 + inset - 0.15, a - 2, 0.4, a + 0.3, "#eef2f3");
          }
        });
        tower(x + 3.2, 44, -12.8, 1, 5, 1, "#eef2f3", PLAIN);
        box(x + 3.45, 49, -12.55, 0.5, 4, 0.5, "#f4c766", LAMP);
      });
      box(-2.8, 21, -13.4, 7, 2, 2.2, "#eef2f3");
      box(-0.2, 17, -12.8, 0.6, 4, 0.6, "#c3d0d6");
      box(1.2, 17, -12.8, 0.6, 4, 0.6, "#c3d0d6");
      // Digital signage
      [[-13, -4, "#e0805f"], [-4.5, -4, "#8dbbd6"], [8, -4, "#e8b84a"]].forEach(([x, z, c]) => {
        tower(x + 2.6, 0, z, 0.8, 2, 0.8, "#55575f", PLAIN, 1);
        box(x, 2, z - 0.1, 6, 4.4, 0.8, "#24252c", PLAIN, 0.5);
        box(x + 0.3, 2.3, z + 0.7, 5.4, 3.8, 0.1, c, SCREEN, 0.55);
      });
      tree(14, -8, 4);
      tree(-16, -9, 4);
    },
    function dubai() {
      tallest = 62;
      island(-21, 23, -24, 7, "#e6cb97", "#c9a56c", 6);
      const glass = "#c9d8e0";
      const cx = -1.5, cz = -14;
      // A core and three wings that step back as they rise
      [[4, 56, 0, 0], [4, 44, 3.4, 0], [4, 36, -3.4, 0], [4, 28, 0, 3.4], [3.4, 27, 6.6, 0.3], [3.4, 20, -6.2, 0.3], [3.4, 13, 0.3, 6.6]].forEach(([w, h, x, z]) => {
        tower(cx + x, 0, cz + z, w, h, w, glass, WINDOWS);
        box(cx + x - 0.1, h, cz + z - 0.1, w + 0.2, 0.5, w + 0.2, "#f2f5f6");
      });
      tower(cx + 1, 56, cz + 1, 2, 4, 2, "#e4ecf0", PLAIN);
      tower(cx + 1.6, 60, cz + 1.6, 0.8, 6, 0.8, "#f2f5f6", PLAIN);
      box(cx + 1.75, 66, cz + 1.75, 0.5, 1, 0.5, "#e0805f", LAMP);
      box(-8, 0, -6, 18, 0.15, 3, "#8dbbd6", WATER);
      // The sail
      for (let y = 0; y < 22; y += 1) {
        const w = 8 * Math.sqrt(1 - Math.pow(y / 23, 2));
        box(12, y, -14, w, 1, 3, y % 4 === 3 ? "#8dbbd6" : "#fbfaf6");
      }
      tower(11, 0, -13.2, 1, 26, 1.4, "#dfe6ea", PLAIN);
      box(9.5, 19, -13.4, 2.5, 0.6, 2, "#dfe6ea");
      // Old town houses
      [[-18, -13, 5, 6], [-13, -17, 5, 8], [-18, -19, 5, 5]].forEach(([x, z, w, h]) => {
        tower(x, 0, z, w, h, w, "#d9b27c", WINDOWS);
        box(x + 1, h, z + 1, 2, 3, 2, "#caa069");
      });
      palm(-12, -4, 6);
      palm(11, -4, 7);
      palm(16, -7, 5);
      palm(-16, -6, 5);
      // A camel
      const c = "#c08d56";
      [[0, 0], [2.4, 0], [0, 0.9], [2.4, 0.9]].forEach(([x, z]) => box(5 + x, 0, -1.9 + z, 0.5, 1.6, 0.5, c));
      box(4.8, 1.6, -2, 3.3, 1.3, 1.5, c);
      box(5.7, 2.9, -1.8, 1.4, 0.8, 1.1, c);
      box(7.9, 2.2, -1.6, 0.7, 2.2, 0.7, c);
      box(7.9, 4, -1.7, 1.5, 0.8, 0.9, c);
    },
    function learningLab() {
      tallest = 13;
      island(-17, 18, -19, 7, "#8fae6b", "#9a7653", 8);
      // An open classroom
      box(-13, 0, -16, 27, 0.3, 14, "#e2c69a");
      tower(-13, 0.3, -17, 27, 10, 1, "#f1e7d3", PLAIN);
      tower(-14, 0.3, -17, 1, 10, 8, "#f1e7d3", WINDOWS);
      box(-14, 10.3, -17, 28, 0.7, 1.2, "#4f8f7a");
      box(-14, 10.3, -15.8, 1.2, 0.7, 6.8, "#4f8f7a");
      box(-4.5, 3.4, -16, 11, 6, 0.3, "#24252c");
      box(-4.1, 3.8, -15.7, 10.2, 5.2, 0.1, "#8dbbd6", SCREEN, 0.95);
      // A planning board covered in notes
      box(-12, 3.4, -16, 6, 5.6, 0.3, "#fbfaf6");
      const notes = ["#e8b84a", "#d394ab", "#7fb39a", "#e0805f", "#8dbbd6"];
      for (let i = 0; i < 12; i += 1) {
        if (random(i + 70) > 0.2) box(-11.6 + (i % 4) * 1.4, 7.4 - Math.floor(i / 4) * 1.6, -15.7, 1, 1, 0.1, notes[i % 5], PLAIN, 0.7 + i * 0.02);
      }
      // Students at their desks
      const shirts = ["#e0805f", "#8f97cf", "#e8b84a", "#d394ab", "#7fb39a", "#8dbbd6"];
      for (let i = 0; i < 6; i += 1) {
        const x = -10.5 + (i % 3) * 5.4, z = -12.4 + Math.floor(i / 3) * 5;
        person(x + 1.4, 0.3, z - 0.9, shirts[i], ["#2b2320", "#4a3426", "#1f1d22"][i % 3]);
        box(x, 1.7, z, 3.8, 0.3, 1.8, "#c99a62");
        [0.1, 3.3].forEach((leg) => box(x + leg, 0.3, z + 0.7, 0.4, 1.4, 0.4, "#55575f"));
        box(x + 1.2, 2, z + 0.3, 1.5, 0.12, 0.9, "#b9bec6");
        box(x + 1.2, 2.1, z + 1.1, 1.5, 0.9, 0.12, "#b9bec6");
      }
      // Automations: a robot arm loading a conveyor belt
      box(8, 0.3, -9.4, 9, 1.3, 2.6, "#33343c");
      box(8, 1.6, -9.2, 9, 0.2, 2.2, "#55575f");
      [8.6, 11, 13.4].forEach((x, i) => box(x, 1.8, -8.8, 1.4, 1.4, 1.4, notes[i], PLAIN, 0.75 + i * 0.06));
      box(14.4, 0.3, -13.4, 2.4, 1.2, 2.4, "#474a54");
      box(15.1, 1.5, -12.7, 1, 5, 1, "#e0805f");
      box(15, 6.3, -12.8, 1.2, 1, 5, "#e0805f");
      box(15.3, 4.6, -8.6, 0.6, 1.8, 0.6, "#474a54");
      box(14.9, 3.2, -8.9, 1.4, 1.4, 1.4, "#8dbbd6", PLAIN, 0.95);
      box(15.2, 7.3, -12.6, 0.8, 0.6, 0.8, "#7fd08a", LAMP);
      // Bunting for the next event
      [-13.6, 13.4].forEach((x) => tower(x, 0, -3, 0.5, 11, 0.5, "#f2f2ee", PLAIN, 1));
      for (let i = 0; i < 14; i += 1) {
        const drop = 10.6 - Math.sin((i + 0.5) / 14 * Math.PI) * 1.8;
        box(-13.1 + i * 1.9, drop, -2.85, 1.9, 0.15, 0.15, "#f2f2ee", PLAIN, 0.9);
        box(-12.7 + i * 1.9, drop - 1.1, -2.85, 1.1, 1.1, 0.15, notes[i % 5], PLAIN, 0.92 + random(i) * 0.06);
      }
      tree(-15, -4, 4);
    },
    function now() {
      tallest = 13;
      island(-16, 17, -18, 8, "#d8b98d", "#a98258", 7);
      // A laptop to walk up to
      box(-9, 0, -12, 19, 0.8, 10, "#b9bec6");
      for (let row = 0; row < 4; row += 1) {
        for (let key = 0; key < 11; key += 1) box(-7.6 + key * 1.5, 0.8, -10.6 + row * 1.5, 1.2, 0.35, 1.2, "#4a4e58", PLAIN, 0.2 + random(row * 11 + key) * 0.3);
      }
      tower(-9, 0.8, -13, 19, 13, 1, "#b9bec6", PLAIN);
      box(-8, 1.8, -12, 17, 11, 0.2, "#1b1c22", TERMINAL, 0.98);
      // Server rack
      tower(11, 0, -12, 4, 11, 4, "#2f3138", PLAIN);
      for (let y = 1; y < 10; y += 1.5) {
        box(11.3, y, -8, 3.4, 1, 0.15, "#474a54");
        box(11.6, y + 0.35, -7.85, 0.35, 0.35, 0.1, y % 2 ? "#7fd08a" : "#f0b64a", LAMP);
        box(12.2, y + 0.35, -7.85, 0.35, 0.35, 0.1, "#7fd08a", LAMP);
      }
      // A mug
      box(-14, 0, -9, 3, 3.4, 3, "#e0805f");
      box(-13.6, 3.4, -8.6, 2.2, 0.1, 2.2, "#4b2e20");
      box(-11, 0.9, -7.9, 1, 1.7, 0.7, "#e0805f");
    },
  ];
  PLACES.forEach((build, i) => { place = i; build(); });

  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // Where the walk is at time t, in stops
  function along(t) {
    const i = Math.min(STOPS.length - 2, Math.max(0, Math.floor(t)));
    const f = Math.min(1, t - i);
    const a = STOPS[i], b = STOPS[i + 1];
    return [a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * smooth(0.15, 0.85, f)];
  }
  // Paths and bridges between the places
  const laid = new Set();
  for (let t = -0.12; t <= STOPS.length - 1; t += 0.008) {
    const [x, z] = along(Math.max(0, t));
    const stop = Math.floor(Math.max(0, t));
    for (let side = -1; side <= 1; side += 1) {
      const px = Math.round(t < 0 ? t * 52 : x), pz = Math.round(z) + side;
      if (laid.has(px + "," + pz)) continue;
      laid.add(px + "," + pz);
      const f = t - stop;
      data.push(px - 0.5, -0.85, pz - 0.5, 1, 1, 1, ...rgb(side ? "#d9c39a" : "#e6d4b0"), t <= 0 ? -0.4 : stop + 0.4 + f * 0.48, PLAIN);
    }
  }
  const boxes = new Float32Array(data);
  const boxCount = boxes.length / 11;

  /* ---------- Drawing it ---------- */

  const ANIMATE = `
    layout(location=0) in vec3 corner;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 at;
    layout(location=3) in vec3 size;
    layout(location=4) in vec3 colour;
    layout(location=5) in vec2 extra;
    uniform mat4 view, model;
    uniform float built;
    vec3 world() {
      float k = clamp((built - extra.x) / 0.1, 0.0, 1.0);
      float grow = smoothstep(0.0, 0.5, k);
      vec3 p = at + size * (0.5 + (corner - 0.5) * grow);
      p.y += (1.0 - k) * (1.0 - k) * 9.0;
      return (model * vec4(p, 1.0)).xyz;
    }`;
  const LIGHT = [-0.42, 0.78, 0.46];
  const PROGRAMS = {
    main: [`#version 300 es
      precision highp float; ${ANIMATE}
      uniform mat4 lightView;
      out vec3 spot, seen, tint, facing; out vec4 shade; flat out float kind;
      void main() {
        vec3 p = world();
        seen = p; spot = at + size * corner; tint = colour; kind = extra.y;
        facing = mat3(model) * normal;
        shade = lightView * vec4(p + facing * 0.08, 1.0);
        gl_Position = view * vec4(p, 1.0);
      }`, `#version 300 es
      precision highp float; precision highp sampler2DShadow;
      in vec3 spot, seen, tint, facing; in vec4 shade; flat in float kind;
      uniform sampler2DShadow shadows; uniform vec3 light, paper; uniform float night, time;
      out vec4 result;
      float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float lit() {
        vec3 s = shade.xyz / shade.w * 0.5 + 0.5;
        if (s.z > 1.0 || min(s.x, s.y) < 0.002 || max(s.x, s.y) > 0.998) return 1.0;
        float sum = 0.0, texel = 1.0 / 2048.0;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++)
          sum += texture(shadows, vec3(s.xy + vec2(x, y) * texel * 1.3, s.z - 0.0012));
        return sum / 9.0;
      }
      void main() {
        vec3 n = normalize(facing);
        float sun = lit();
        if (kind > 8.5) { // the paper everything stands on
          vec2 g = abs(fract(seen.xz / 4.0) - 0.5) * 4.0;
          vec2 w = fwidth(seen.xz);
          float line = max(smoothstep(w.x * 1.2, 0.0, 2.0 - g.x), smoothstep(w.y * 1.2, 0.0, 2.0 - g.y));
          vec3 c = mix(paper, mix(vec3(0.0), vec3(1.0), night), line * 0.045 * smoothstep(1.9, 0.8, length(shade.xy)));
          c *= 1.0 - (1.0 - sun) * mix(0.1, 0.35, night);
          result = vec4(c, 1.0); return;
        }
        vec3 cell = floor(spot - n * 0.02);
        vec3 c = tint * (0.94 + 0.12 * hash(cell));
        // Block seams, faded out where they get too fine to draw
        vec3 f = fract(spot - n * 0.02), e = min(f, 1.0 - f) + abs(n);
        float width = max(length(fwidth(spot)), 0.0001);
        float seam = smoothstep(0.03 + width * 0.6, 0.0, min(e.x, min(e.y, e.z)));
        c *= 1.0 - seam * 0.16 * clamp(1.6 - width * 6.0, 0.0, 1.0);
        float glow = 0.0; vec3 shine = tint;
        bool wall = abs(n.y) < 0.5;
        vec2 uv = abs(n.x) > 0.5 ? spot.zy : spot.xy;
        if (kind == 1.0 && wall) {
          vec2 q = fract(uv);
          float pane = step(0.2, q.x) * step(q.x, 0.84) * step(0.22, q.y) * step(q.y, 0.82);
          float h = hash(vec3(floor(uv), n.x + 3.0));
          c = mix(c, mix(vec3(0.36, 0.5, 0.6), vec3(0.55, 0.7, 0.78), h), pane * 0.72);
          glow = pane * step(0.42, h) * night * (0.75 + 0.25 * h); shine = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.9, 0.7), h);
        } else if (kind == 2.0) { glow = 0.25 + 0.75 * night; shine = tint * 1.05;
        } else if (kind == 3.0) {
          float wave = sin(spot.x * 1.7 + time) * sin(spot.z * 2.3 - time * 0.7 + spot.x * 0.4);
          c = tint * (1.0 + smoothstep(0.55, 0.75, wave) * 0.22);
        } else if (kind == 4.0) { // moving signs
          vec2 b = floor(uv * 1.0);
          float band = fract((b.x + b.y) * 0.125 - floor(time * 1.4) * 0.125);
          vec3 other = tint.brg;
          c = band < 0.38 ? tint : band < 0.62 ? mix(tint, vec3(1.0), 0.65) : other;
          glow = 0.55 + 0.4 * night; shine = c;
        } else if (kind == 5.0) { // a terminal typing
          vec2 q = vec2(spot.x, 12.6 - spot.y); float row = floor(q.y / 0.95);
          float start = floor(spot.x / 18.0) * 0.0; float x = q.x - floor(q.x / 1000.0) * 1000.0 - (378.0 - 7.2);
          float len = 3.0 + hash(vec3(row, 4.0, 2.0)) * 10.0;
          float typed = 20.0 + mod(time * 9.0, 110.0) - row * 11.0;
          float ink = step(0.0, x) * step(x, min(len, typed)) * step(0.3, fract(q.y / 0.95)) * step(fract(q.y / 0.95), 0.75);
          ink *= step(0.18, hash(vec3(floor(x * 1.6), row, 7.0))) * step(row, 9.5) * step(0.0, row);
          vec3 text = x < 1.2 ? vec3(0.5, 0.85, 0.58) : vec3(0.86, 0.89, 0.93);
          c = mix(tint, text, ink); glow = 1.0; shine = c;
        }
        float day = 0.62 + 0.13 * n.y + 0.3 * max(dot(n, light), 0.0) * sun + 0.06 * n.z;
        vec3 dayLight = vec3(day) * mix(vec3(0.95, 0.97, 1.04), vec3(1.04, 1.02, 0.96), sun);
        vec3 nightLight = vec3(0.33, 0.37, 0.52) * (0.75 + 0.5 * max(dot(n, light), 0.0) * sun + 0.2 * n.y);
        vec3 lightNow = mix(dayLight, nightLight, night);
        result = vec4(mix(c * lightNow, shine, clamp(glow, 0.0, 1.0)), 1.0);
      }`],
    shadow: [`#version 300 es
      precision highp float; ${ANIMATE}
      void main() { gl_Position = view * vec4(world(), 1.0); }`,
      `#version 300 es
      precision highp float; void main() {}`],
  };
  function compile([vertex, fragment]) {
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    const names = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i += 1) {
      const { name } = gl.getActiveUniform(program, i);
      names[name] = gl.getUniformLocation(program, name);
    }
    return { program, names };
  }
  let main, shadow;
  try {
    main = compile(PROGRAMS.main);
    shadow = compile(PROGRAMS.shadow);
  } catch (error) {
    console.error(error);
    return plain();
  }

  // One cube, drawn once for every box
  const cube = [];
  [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(([n, u, v]) => [0, 1].forEach((side) => {
    const corners = side ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]];
    corners.forEach(([a, b]) => {
      const p = [0, 0, 0], normal = [0, 0, 0];
      p[n] = side; p[u] = a; p[v] = b; normal[n] = side ? 1 : -1;
      cube.push(...p, ...normal);
    });
  }));
  const cubeBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cubeBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cube), gl.STATIC_DRAW);
  function boxesFrom(array) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, cubeBuffer);
    [0, 1].forEach((i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, array, gl.STATIC_DRAW);
    [[2, 3, 0], [3, 3, 12], [4, 3, 24], [5, 2, 36]].forEach(([i, n, offset]) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, offset);
      gl.vertexAttribDivisor(i, 1);
    });
    return vao;
  }
  const worldBoxes = boxesFrom(boxes);
  const paperBox = boxesFrom(new Float32Array([-400, -4.2, -400, 1100, 0.2, 800, 1, 1, 1, -9, 9]));

  // The walker: each part turns around its own joint
  const part = (joint, list) => ({
    joint,
    count: list.length,
    vao: boxesFrom(new Float32Array(list.flatMap(([x, y, z, w, h, d, c]) => [x, y, z, w, h, d, ...rgb(c), -9, 0]))),
  });
  const HOODIE = "#4f8f7a", TROUSERS = "#343a4a", SKIN = "#c68e63", HAIR = "#29211f";
  const walker = {
    body: part([0, 0, 0], [
      [-0.6, 1.4, -0.35, 1.2, 1.5, 0.7, HOODIE],
      [-0.35, 1.5, 0.35, 0.7, 0.45, 0.08, "#417a67"],
      [-0.5, 1.5, -0.75, 1, 1.2, 0.4, "#e0805f"],
    ]),
    head: part([0, 2.9, 0], [
      [-0.55, 0, -0.55, 1.1, 1.1, 1.1, SKIN],
      [-0.6, 0.72, -0.6, 1.2, 0.5, 1.2, HAIR],
      [-0.6, 0.2, -0.6, 1.2, 0.6, 0.5, HAIR],
      [-0.33, 0.4, 0.52, 0.16, 0.2, 0.06, "#1c1a1c"],
      [0.17, 0.4, 0.52, 0.16, 0.2, 0.06, "#1c1a1c"],
    ]),
    cap: part([0, 4.1, 0], [
      [-0.6, 0, -0.6, 1.2, 0.35, 1.2, "#2f3340"],
      [-0.95, 0.35, -0.95, 1.9, 0.15, 1.9, "#3b4050"],
      [0.75, -0.3, 0.75, 0.13, 0.7, 0.13, "#e8b84a"],
    ]),
    leftArm: part([-0.8, 2.8, 0], [[-0.2, -1.4, -0.22, 0.4, 1.45, 0.44, HOODIE], [-0.18, -1.6, -0.2, 0.36, 0.25, 0.4, SKIN]]),
    rightArm: part([0.8, 2.8, 0], [[-0.2, -1.4, -0.22, 0.4, 1.45, 0.44, HOODIE], [-0.18, -1.6, -0.2, 0.36, 0.25, 0.4, SKIN]]),
    leftLeg: part([-0.3, 1.45, 0], [[-0.27, -1.2, -0.28, 0.54, 1.25, 0.56, TROUSERS], [-0.28, -1.45, -0.3, 0.56, 0.3, 0.75, "#f1efe9"]]),
    rightLeg: part([0.3, 1.45, 0], [[-0.27, -1.2, -0.28, 0.54, 1.25, 0.56, TROUSERS], [-0.28, -1.45, -0.3, 0.56, 0.3, 0.75, "#f1efe9"]]),
  };

  const SHADOW = 2048;
  const shadowMap = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowMap);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const shadowBuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowMap, 0);
  gl.drawBuffers([gl.NONE]);

  /* ---------- Small matrix kit (column by column) ---------- */

  function multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c += 1) for (let r = 0; r < 4; r += 1) {
      for (let k = 0; k < 4; k += 1) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    }
    return out;
  }
  const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const turnY = (a) => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1]);
  const turnX = (a) => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1]);
  const turnZ = (a) => new Float32Array([Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const still = move(0, 0, 0);
  function lookAt(eye, to) {
    const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = unit([eye[0] - to[0], eye[1] - to[1], eye[2] - to[2]]);
    const x = unit(cross([0, 1, 0], z));
    const y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  }

  /* ---------- Scroll, camera and frame loop ---------- */

  const FOV = 26 * Math.PI / 180;
  let width = 0, height = 0, narrow = false;
  let goal = 0, now = 0, night = 0, frame = 0, last = 0, stride = 0, lastX = 0, opened = 0;
  let quality = 1, slow = 0, drawn = 0, shown = "";

  function readScroll() {
    let t = sections.length - 1;
    for (let i = 0; i < sections.length - 1; i += 1) {
      const area = sections[i].getBoundingClientRect();
      if (area.bottom > 0) { t = i + Math.max(0, -area.top) / area.height; break; }
    }
    goal = t;
    links.forEach((link, i) => {
      if (i === Math.round(t - 0.15)) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    narrow = getComputedStyle(document.querySelector(".stops")).display === "none";
    const ratio = Math.min(window.devicePixelRatio || 1, narrow ? 2 : 1.75) * quality;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    shown = "";
    readScroll();
  }

  // Standing at a stop first, then walking to the next
  const pace = (t) => { const i = Math.floor(t); return i + smooth(0.42, 0.98, t - i); };

  function render(time) {
    const walk = Math.min(STOPS.length - 1, pace(now));
    const i = Math.min(STOPS.length - 2, Math.floor(walk));
    const f = walk - i;
    const a = STOPS[i], b = STOPS[i + 1];
    const mix = (key) => a[key] + (b[key] - a[key]) * smooth(0, 1, f);
    const [x, z] = along(walk);

    // Camera: the scene sits right of the text, or above it on small screens
    const aspect = width / height;
    const shiftX = narrow ? 0 : 0.3;
    const shiftY = narrow ? 0.46 : 0;
    const roomX = narrow ? 1 : 0.66, roomY = narrow ? 0.5 : 1;
    const span = Math.max(mix("span") / roomY, mix("wide") / (aspect * roomX)) * (1 - 0.22 * Math.sin(Math.PI * f));
    const turn = (mix("turn") + (now - Math.floor(now)) * 9 - 4) * Math.PI / 180;
    const tilt = 0.4;
    const distance = span / 2 / Math.tan(FOV / 2);
    const target = [x + 1, mix("look") * (1 - 0.35 * Math.sin(Math.PI * f)), z - 6];
    const eye = [
      target[0] + Math.sin(turn) * Math.cos(tilt) * distance,
      target[1] + Math.sin(tilt) * distance,
      target[2] + Math.cos(turn) * Math.cos(tilt) * distance,
    ];
    const near = Math.max(1, distance - 110), far = distance + 260, s = 1 / Math.tan(FOV / 2);
    const lens = new Float32Array([s / aspect, 0, 0, 0, 0, s, 0, 0, -shiftX, -shiftY, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
    const view = multiply(lens, lookAt(eye, target));

    const reach = Math.min(95, Math.max(34, span * 0.95));
    const sunEye = LIGHT.map((c, k) => target[k] + c * 130);
    const flat = new Float32Array([1 / reach, 0, 0, 0, 0, 1 / reach, 0, 0, 0, 0, -1 / 130, 0, 0, 0, -1, 1]);
    const lightView = multiply(flat, lookAt(sunEye, target));

    // The walker
    const [ax, az] = along(Math.min(STOPS.length - 1, walk + 0.01));
    const moving = smooth(0, 0.05, f) * (1 - smooth(0.95, 1, f));
    stride += Math.abs(x - lastX) * 0.75;
    lastX = x;
    const heading = moving * Math.atan2(ax - x || 0.001, az - z) + (1 - moving) * turn;
    const swing = Math.sin(stride) * 0.75 * moving;
    const hop = Math.abs(Math.cos(stride)) * 0.18 * moving;
    const wave = !moving && now < 0.4 ? 1 : 0;
    const stand = multiply(move(x, 0.15 + hop, z), turnY(heading));
    const poses = {
      body: still, head: turnZ(wave * 0.12), cap: still,
      leftLeg: turnX(swing), rightLeg: turnX(-swing), leftArm: turnX(-swing),
      rightArm: wave ? turnZ(2.5 + Math.sin(time * 0.006) * 0.35) : turnX(swing),
    };
    const capped = walk > 0.96 && walk < 1.04;

    const built = opened < 1 ? -0.55 + opened * 0.75 : now + 0.2;
    function drawAll(p, withPaper) {
      gl.uniform1f(p.names.built, built);
      gl.uniformMatrix4fv(p.names.model, false, still);
      gl.bindVertexArray(worldBoxes);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, boxCount);
      if (withPaper) {
        gl.bindVertexArray(paperBox);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, 1);
      }
      Object.keys(walker).forEach((name) => {
        if (name === "cap" && !capped) return;
        const { joint, count, vao } = walker[name];
        gl.uniformMatrix4fv(p.names.model, false, multiply(multiply(stand, move(...joint)), poses[name]));
        gl.bindVertexArray(vao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
      });
    }

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowBuffer);
    gl.viewport(0, 0, SHADOW, SHADOW);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(shadow.program);
    gl.uniformMatrix4fv(shadow.names.view, false, lightView);
    drawAll(shadow, false);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const paper = [[1, 1, 1], [10 / 255, 10 / 255, 13 / 255]].reduce((d, n) => d.map((c, k) => c + (n[k] - c) * night));
    gl.clearColor(...paper, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(main.program);
    gl.uniformMatrix4fv(main.names.view, false, view);
    gl.uniformMatrix4fv(main.names.lightView, false, lightView);
    gl.uniform3fv(main.names.light, LIGHT);
    gl.uniform3fv(main.names.paper, paper);
    gl.uniform1f(main.names.night, night);
    gl.uniform1f(main.names.time, reducedMotion.matches ? 8 : time / 1000 % 1000);
    drawAll(main, true);
  }

  function tick(time) {
    frame = 0;
    const gap = time - last;
    const passed = Math.min(0.05, gap / 1000 || 0.016);
    // On a slow graphics card, draw fewer pixels rather than fewer frames
    slow = gap > 26 && gap < 400 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24 && quality > 0.55) {
      quality *= 0.8;
      slow = 0;
      resize();
    }
    last = time;
    const dark = root.dataset.theme === "dark" ? 1 : 0;
    if (reducedMotion.matches) {
      // No travelling: change place once the reader reaches the next one
      now = Math.floor(goal + 0.3);
      night = dark;
      opened = 1;
    } else {
      now += (goal - now) * (1 - Math.exp(-passed * 6));
      if (Math.abs(goal - now) < 0.0004) now = goal;
      night += (dark - night) * (1 - Math.exp(-passed * 5));
      opened = Math.min(1, opened + passed / 1.5);
    }
    // Standing still needs half the frames, and none with reduced motion
    const state = [now, night, opened].map((n) => n.toFixed(3)).join();
    if (state !== shown || (!reducedMotion.matches && time - drawn > 30)) {
      render(time);
      drawn = time;
      shown = state;
    }
    request();
  }
  function request() {
    if (!frame && !document.hidden) frame = window.requestAnimationFrame(tick);
  }

  const nav = document.querySelector(".stops");
  const links = sections.map((section) => {
    const link = document.createElement("a");
    link.href = `#${section.id}`;
    link.title = section.dataset.name;
    link.setAttribute("aria-label", section.dataset.name);
    link.addEventListener("click", (event) => {
      event.preventDefault();
      section.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
    });
    nav.append(link);
    return link;
  });
  window.addEventListener("scroll", readScroll, { passive: true });
  document.addEventListener("visibilitychange", request);
  new ResizeObserver(resize).observe(canvas);
  // about.css pins each text by its height, so long ones show their last line
  const heights = new ResizeObserver((entries) => {
    entries.forEach(({ target }) => target.style.setProperty("--text-height", `${target.offsetHeight}px`));
  });
  sections.forEach((section) => heights.observe(section.querySelector(".stop-text")));
  resize();
  now = goal;
  night = root.dataset.theme === "dark" ? 1 : 0;
  if (goal > 0.1) opened = 1;
  request();
})();
