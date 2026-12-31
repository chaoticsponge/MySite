/*
 * Home page photo grid. Each 40px square of the page grid shows one colour of
 * a photo, and squares near the pointer sharpen into the photo itself.
 *
 * To add a photo: save a square /assets/home/NAME.webp (1400px) and a 64px
 * /assets/home/NAME-small.webp, then add a line to PHOTOS.
 * accent is the underline colour: [dark theme, light theme].
 */
(function () {
  const PHOTOS = [
    { name: "umbrellas", caption: "Umbrella street", accent: ["#f0b429", "#b7600a"] },
    { name: "sunset", caption: "Sunset over the water", accent: ["#ff9d52", "#bd4f0c"] },
    { name: "window-seat", caption: "Window seat", accent: ["#6f9dff", "#2457d6"] },
    { name: "neon", caption: "Neon hallway", accent: ["#3fd0bd", "#0c776b"] },
  ];
  const CELL = 40;
  const KEY = "home-photo";

  const box = document.querySelector(".home-photo");
  if (!box) return;
  const canvas = box.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const caption = box.querySelector(".home-photo-caption");
  const showButton = box.querySelector("[data-photo-show]");
  const nextButton = box.querySelector("[data-photo-next]");
  const name = document.querySelector(".typed-base");
  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");

  let index = 0;
  try {
    index = (Number(localStorage.getItem(KEY)) || 0) % PHOTOS.length;
  } catch (e) {}
  saveNext();

  // The next visit starts on the photo after the one on screen
  function saveNext() {
    try {
      localStorage.setItem(KEY, String((index + 1) % PHOTOS.length));
    } catch (e) {}
  }

  let cols = 0;
  let rows = 0;
  let side = false;
  let colours = [];
  let cover = []; // how much of each square its flat colour covers, 1 to 0
  let small = null;
  let photo = null;
  let photoFor = -1;
  let sharp = false;
  let pointer = null;
  let frame = 0;

  // Squares left empty, so the photo breaks up into the page grid
  function isEmpty(x, y) {
    const noise = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
    if (!side) return noise < (y - rows + 4) * 0.27;
    if (x === 0 && y < 5) return true;
    return noise < 0.66 - x * 0.2;
  }

  // The part of a square image that fills the grid without stretching
  function crop(image) {
    const scale = Math.min(image.naturalWidth / cols, image.naturalHeight / rows);
    return {
      scale,
      left: (image.naturalWidth - cols * scale) / 2,
      top: (image.naturalHeight - rows * scale) / 2,
    };
  }

  function readColours() {
    if (!small || !cols) return;
    const c = crop(small);
    const tiny = document.createElement("canvas");
    tiny.width = cols;
    tiny.height = rows;
    const t = tiny.getContext("2d");
    t.imageSmoothingQuality = "high";
    t.drawImage(small, c.left, c.top, cols * c.scale, rows * c.scale, 0, 0, cols, rows);
    const data = t.getImageData(0, 0, cols, rows).data;
    colours = [];
    for (let i = 0; i < data.length; i += 4) {
      colours.push(`rgb(${data[i]}, ${data[i + 1]}, ${data[i + 2]})`);
    }
  }

  function target(x, y) {
    if (!photo) return 1;
    if (sharp) return 0;
    if (!pointer) return 1;
    const distance = Math.hypot(x - pointer.x, y - pointer.y);
    return distance < 2.6 ? 0 : distance < 3.7 ? 0.55 : 1;
  }

  function draw() {
    frame = 0;
    if (!colours.length) return;
    const crisp = photo ? crop(photo) : null;
    let moving = false;
    ctx.clearRect(0, 0, cols * CELL, rows * CELL);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (isEmpty(x, y)) continue;
        const i = y * cols + x;
        const goal = target(x, y);
        const gap = goal - cover[i];
        if (reducedMotion.matches || Math.abs(gap) < 0.02) cover[i] = goal;
        else {
          cover[i] += gap * 0.18;
          moving = true;
        }
        // 39px squares leave the page's own grid lines visible
        const left = x * CELL + 1;
        const top = y * CELL;
        if (cover[i] < 1 && crisp) {
          const s = crisp.scale;
          ctx.drawImage(photo, crisp.left + x * s, crisp.top + y * s, s, s, left, top, 39, 39);
        }
        if (cover[i] > 0) {
          ctx.globalAlpha = cover[i];
          ctx.fillStyle = colours[i];
          ctx.fillRect(left, top, 39, 39);
          ctx.globalAlpha = 1;
        }
      }
    }
    if (moving) requestDraw();
  }

  function requestDraw() {
    if (!frame) frame = window.requestAnimationFrame(draw);
  }

  function layout() {
    side = getComputedStyle(box).position === "fixed";
    if (side && name) {
      // Start on the grid line just before the end of the name
      const end = name.getBoundingClientRect().right + window.scrollX;
      box.style.left = `${Math.floor(end / CELL) * CELL}px`;
    } else {
      box.style.left = "";
    }
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const newCols = Math.ceil(width / CELL);
    const newRows = Math.ceil(height / CELL);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (newCols !== cols || newRows !== rows) {
      cols = newCols;
      rows = newRows;
      cover = new Array(cols * rows).fill(sharp && photo ? 0 : 1);
      readColours();
    }
    draw();
  }

  function setAccent() {
    const dark = root.dataset.theme === "dark";
    document.body.style.setProperty("--home-accent", PHOTOS[index].accent[dark ? 0 : 1]);
  }

  function loadPhoto() {
    if (photoFor === index) return;
    const wanted = index;
    const image = new Image();
    photoFor = wanted;
    image.onload = () => {
      if (wanted !== index) return;
      photo = image;
      requestDraw();
    };
    image.onerror = () => {
      if (wanted === index) photoFor = -1;
    };
    image.src = `/assets/home/${PHOTOS[wanted].name}.webp`;
  }

  function loadColours() {
    const wanted = index;
    const image = new Image();
    image.onload = () => {
      if (wanted !== index) return;
      small = image;
      photo = null;
      cover.fill(1);
      caption.textContent = PHOTOS[wanted].caption;
      setAccent();
      readColours();
      box.classList.add("is-ready");
      draw();
      if (sharp) loadPhoto();
      else if (canHover.matches) whenIdle(loadPhoto);
    };
    image.src = `/assets/home/${PHOTOS[wanted].name}-small.webp`;
  }

  function whenIdle(task) {
    const go = () =>
      window.requestIdleCallback ? requestIdleCallback(task, { timeout: 2000 }) : setTimeout(task, 500);
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }

  function toggleSharp() {
    sharp = !sharp;
    showButton.textContent = sharp ? "Back to squares" : "Show the photo";
    if (sharp) loadPhoto();
    requestDraw();
  }

  function nextPhoto() {
    index = (index + 1) % PHOTOS.length;
    saveNext();
    photoFor = -1;
    loadColours();
  }

  function setPointer(next) {
    if (pointer === next) return;
    if (pointer && next && pointer.x === next.x && pointer.y === next.y) return;
    pointer = next;
    requestDraw();
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      if (!canHover.matches || event.pointerType === "touch") return;
      const area = canvas.getBoundingClientRect();
      setPointer({
        x: Math.floor((event.clientX - area.left) / CELL),
        y: Math.floor((event.clientY - area.top) / CELL),
      });
    },
    { passive: true }
  );
  root.addEventListener("mouseleave", () => setPointer(null));
  window.addEventListener("blur", () => setPointer(null));

  showButton.addEventListener("click", toggleSharp);
  nextButton.addEventListener("click", nextPhoto);
  canvas.addEventListener("click", toggleSharp);

  new MutationObserver(setAccent).observe(root, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window.addEventListener("resize", layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

  layout();
  loadColours();
})();
