/*
 * Blog list pictures, drawn in 40px squares that sit on the page grid.
 * On wide screens a picture runs to the right edge and breaks up on its left;
 * on small screens it is centred above the title and breaks up on both sides.
 * Pointing at a post fills in the missing squares.
 *
 * blog_gen.py sets data-picture: /assets/blog/SLUG.svg (a black and white
 * drawing, shown on a coloured background) or SLUG.webp (a 1200x420 photo).
 */
(function () {
  const CELL = 40;
  const GROUNDS = [
    [232, 184, 74],
    [224, 128, 95],
    [127, 179, 154],
    [143, 151, 207],
    [211, 148, 171],
    [141, 187, 214],
    [179, 191, 106],
  ];
  const list = document.querySelector(".posts-list");
  if (!list) return;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const posts = Array.from(list.querySelectorAll("li[data-picture]"));

  // The same square always gets the same number from 0 to 1
  function noise(x, y, seed) {
    return Math.abs(Math.sin(x * 12.9898 + y * 78.233 + seed * 37.7) * 43758.5453) % 1;
  }

  const pictures = posts.map(function (post, i) {
    const link = post.querySelector(".post-link");
    const canvas = document.createElement("canvas");
    canvas.className = "post-picture";
    canvas.setAttribute("aria-hidden", "true");
    link.append(canvas);
    // Counted from the oldest post, so colours stay put when a post is added
    const age = posts.length - i;
    const picture = {
      link,
      canvas,
      seed: age,
      ground: GROUNDS[age % GROUNDS.length],
      drawing: post.dataset.picture.endsWith(".svg"),
      image: null,
      open: 0, // how far the missing squares are filled in, 0 to 1
      goal: 0,
      frame: 0,
      cols: 0,
      rows: 0,
    };
    const aim = function (goal) {
      picture.goal = goal;
      if (!picture.frame) step(picture);
    };
    link.addEventListener("pointerenter", function (event) {
      if (event.pointerType !== "touch") aim(1);
    });
    link.addEventListener("pointerleave", function () { aim(0); });
    link.addEventListener("focus", function () { if (link.matches(":focus-visible")) aim(1); });
    link.addEventListener("blur", function () { aim(0); });
    return picture;
  });

  function step(picture) {
    const gap = picture.goal - picture.open;
    picture.open += reducedMotion.matches ? gap : Math.sign(gap) * Math.min(0.09, Math.abs(gap));
    draw(picture);
    picture.frame = picture.open === picture.goal
      ? 0
      : window.requestAnimationFrame(function () { step(picture); });
  }

  // Where a drawing sits in its picture
  function place(picture) {
    const side = picture.rows * CELL * 0.84;
    const middle = picture.cols * CELL * (picture.centred ? 0.5 : 0.56);
    return { side, left: middle - side / 2 };
  }

  function isEmpty(picture, x, y) {
    if (picture.drawing) {
      const { side, left } = place(picture);
      if ((x + 1) * CELL > left && x * CELL < left + side) return false;
    }
    const edge = picture.centred ? Math.min(x, picture.cols - 1 - x) : x;
    const reach = picture.centred ? 2 : 3.6;
    return noise(x, y, picture.seed) <= (reach - edge) * 0.28 - picture.open * 1.2;
  }

  function draw(picture) {
    const { canvas, image, cols, rows, seed } = picture;
    if (!cols) return;
    const width = cols * CELL;
    const height = rows * CELL;
    const context = canvas.getContext("2d");
    const ratio = canvas.width / width;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    if (!image) return;
    context.save();
    context.beginPath();
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        // 39px squares leave the page's own grid lines visible
        if (!isEmpty(picture, x, y)) context.rect(x * CELL + 1, y * CELL, 39, 39);
      }
    }
    context.clip();
    if (picture.drawing) {
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const to = noise(y, x, seed) > 0.5 ? 255 : 0;
          const by = noise(x, y, seed + 9) * 0.16;
          const colour = picture.ground.map(function (c) { return Math.round(c + (to - c) * by); });
          context.fillStyle = `rgb(${colour.join(",")})`;
          context.fillRect(x * CELL, y * CELL, CELL, CELL);
        }
      }
      const { side, left } = place(picture);
      context.drawImage(image, left, (height - side) / 2, side, side);
    } else {
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
    }
    context.restore();
  }

  const nearby = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      nearby.unobserve(entry.target);
      const picture = pictures[posts.indexOf(entry.target)];
      const image = new Image();
      image.onload = function () {
        picture.image = image;
        draw(picture);
      };
      image.src = entry.target.dataset.picture;
    });
  }, { rootMargin: "600px" });

  function layout() {
    // Rows start on a grid line
    list.style.paddingTop = "";
    const top = list.getBoundingClientRect().top + window.scrollY;
    list.style.paddingTop = `${Math.ceil(top / CELL) * CELL - top}px`;

    const page = document.documentElement.clientWidth;
    const centred = pictures.length > 0 && getComputedStyle(pictures[0].link).display === "block";
    const wide = Math.min(800, Math.max(240, page * 0.36)); // --picture-width
    let left = Math.ceil((page - wide) / CELL) * CELL;
    let cols = Math.ceil((page - left) / CELL);
    if (centred) {
      cols = Math.floor(page / CELL);
      if (cols % 2 === 0) cols -= 1;
      left = page / 2 - (cols * CELL) / 2;
    }
    document.body.style.setProperty("--picture-width", centred ? "100vw" : `${page - left}px`);
    const start = list.getBoundingClientRect().left;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    pictures.forEach(function (picture) {
      picture.centred = centred;
      picture.cols = cols;
      picture.rows = centred ? 3 : 4;
      const { canvas, rows } = picture;
      canvas.style.left = `${left - start}px`;
      canvas.style.width = `${cols * CELL}px`;
      canvas.style.height = `${rows * CELL}px`;
      canvas.width = cols * CELL * ratio;
      canvas.height = rows * CELL * ratio;
      draw(picture);
    });
  }

  let width = 0;
  window.addEventListener("resize", function () {
    // Phones also resize when their address bar hides
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    layout();
  });
  layout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  posts.forEach(function (post) { nearby.observe(post); });
})();
