/*
 * Shared design of the tech and explainer posts, styled by /assets/post.css.
 * Colours the code blocks and draws the pictures at the top and in "read next",
 * in 40px squares like the blog list (/scripts/blog-pictures.js).
 *
 * blog_gen.py sets data-picture, data-seed and --ground so they match the list.
 */
(function () {
  const CELL = 40;

  // Code colours come from the text, so posts need no extra markup
  function escape(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  document.querySelectorAll(".mac-terminal code").forEach(function (code) {
    if (code.children.length) return;
    // Leave out blank lines around the code and any indent that every line shares
    const lines = code.textContent.replace(/^(\s*\n)+/, "").trimEnd().split("\n");
    const indent = Math.min(...lines.filter(function (l) { return l.trim(); }).map(function (l) { return l.search(/\S/); }));
    code.innerHTML = lines.map(function (full) {
      const line = full.slice(indent);
      if (/^\s*#/.test(line)) return `<span class="c">${escape(line)}</span>`;
      // Words such as "and" are only operators inside a Wireshark filter
      const filter = /==|^(frame|host) /.test(line);
      const pieces = filter
        ? /("[^"]*"|==|→|\b(?:and|or|not|contains)\b)/
        : /("[^"]*"|&&|→|\bsudo\b)/;
      return line.split(pieces).map(function (part, i) {
        return i % 2 ? `<span class="${part[0] === '"' ? "s" : "o"}">${escape(part)}</span>` : escape(part);
      }).join("");
    }).join("\n");
  });

  // The same square always gets the same number from 0 to 1
  function noise(x, y, seed) {
    return Math.abs(Math.sin(x * 12.9898 + y * 78.233 + seed * 37.7) * 43758.5453) % 1;
  }

  const pictures = Array.from(document.querySelectorAll("[data-picture]"), function (box) {
    const canvas = document.createElement("canvas");
    canvas.className = "post-picture";
    canvas.setAttribute("aria-hidden", "true");
    box.append(canvas);
    const picture = {
      box,
      canvas,
      image: new Image(),
      seed: Number(box.dataset.seed),
      ground: getComputedStyle(box).getPropertyValue("--ground").trim().split(/\s+/).map(Number),
      drawing: box.dataset.picture.endsWith(".svg"),
      top: box.classList.contains("post-head"),
      cols: 0,
      rows: 0,
      centred: false,
    };
    picture.image.onload = function () { draw(picture); };
    picture.image.src = box.dataset.picture;
    return picture;
  });

  function draw(picture) {
    const { canvas, image, seed, ground, drawing, cols, rows, centred } = picture;
    if (!cols || !image.naturalWidth) return;
    const width = cols * CELL;
    const height = rows * CELL;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * ratio; // also clears it
    canvas.height = height * ratio;
    const context = canvas.getContext("2d");
    context.scale(ratio, ratio);
    const side = height * 0.84;
    const left = width * (centred ? 0.5 : 0.56) - side / 2;
    context.beginPath();
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const behind = drawing && (x + 1) * CELL > left && x * CELL < left + side;
        const edge = centred ? Math.min(x, cols - 1 - x) : x;
        const missing = noise(x, y, seed) <= ((centred ? 2 : 3.6) - edge) * 0.28;
        // 39px squares leave the page's own grid lines visible
        if (behind || !missing) context.rect(x * CELL + 1, y * CELL, 39, 39);
      }
    }
    context.clip();
    if (!drawing) {
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
      return;
    }
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const to = noise(y, x, seed) > 0.5 ? 255 : 0;
        const by = noise(x, y, seed + 9) * 0.16;
        const colour = ground.map(function (c) { return Math.round(c + (to - c) * by); });
        context.fillStyle = `rgb(${colour.join(",")})`;
        context.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    }
    context.drawImage(image, left, (height - side) / 2, side, side);
  }

  function layout() {
    const page = document.documentElement.clientWidth;
    pictures.forEach(function (picture) {
      const { box, canvas, top } = picture;
      const start = box.getBoundingClientRect().left;
      const centred = getComputedStyle(box).display === "block";
      let cols;
      let left;
      if (centred) {
        cols = Math.floor(page / CELL);
        if (cols % 2 === 0) cols -= 1;
        left = page / 2 - (cols * CELL) / 2;
      } else {
        const wide = top ? Math.min(960, (page - start) * 0.56) : Math.min(560, (page - start) * 0.5);
        left = Math.ceil((page - wide) / CELL) * CELL;
        cols = Math.ceil((page - left) / CELL);
      }
      const rows = top ? (centred ? 5 : 8) : (centred ? 3 : 4);
      box.style.setProperty("--copy", centred ? "100%" : `${left - start - 16}px`);
      canvas.style.left = `${left - start}px`;
      canvas.style.width = `${cols * CELL}px`;
      canvas.style.height = `${rows * CELL}px`;
      // Sit on the page's grid lines
      canvas.style.top = "0px";
      const y = canvas.getBoundingClientRect().top + window.scrollY;
      canvas.style.top = `${(centred && top ? Math.floor(y / CELL) : Math.round(y / CELL)) * CELL - y}px`;
      if (picture.cols === cols && picture.rows === rows && picture.centred === centred) return;
      Object.assign(picture, { cols, rows, centred });
      draw(picture);
    });
  }

  layout();
  window.addEventListener("resize", layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  // Text size and reading width can move "read next"
  if (window.ResizeObserver) new ResizeObserver(layout).observe(document.querySelector("article"));
})();
