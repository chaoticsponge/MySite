/*
 * Builds assets/projects/medieval-house.json, the blueprint the bot reads,
 * block by block as the page scrolls. It starts as an empty plot of grass,
 * and scrolling back up takes the house down again.
 */
(function () {
  const plot = document.querySelector(".scroll-house");
  if (!plot) return;
  const canvas = plot.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const FALLING = 45; // how many blocks are in the air at once
  const COS = 0.866;
  let boxes = [];
  let order = new Map(); // cell -> when a full block fills it
  let edges, total = 0, shown = 0, frame = 0;

  function shade(hex, by) {
    return "rgb(" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by))) + ")";
  }
  const cell = (x, y, z) => x + y * 64 + z * 4096;

  function prepare(data) {
    const { size } = data;
    const colours = {};
    const tint = (c) => (colours[c] = colours[c] || [shade(c, 1.08), shade(c, 0.86), shade(c, 0.66)]);
    const add = (x, y, z, b, c, when) => {
      const box = [x + b[0] / 16, y + b[1] / 16, z + b[2] / 16, x + b[3] / 16, y + b[4] / 16, z + b[5] / 16];
      const full = b.join() === "0,0,0,16,16,16";
      if (full && !(order.get(cell(x, y, z)) <= when)) order.set(cell(x, y, z), when);
      boxes.push({ box, x, y, z, full, when, lamp: c === "#f0b64a", tint: tint(c), key: (x + y + z) * 100 + box[0] + box[1] + box[2] });
    };
    const GRASS = "#6f8f3e";
    edges = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (let i = 0; i < data.blocks.length; i += 4) {
      const [x, y, z, t] = data.blocks.slice(i, i + 4);
      const type = data.palette[t];
      edges.left = Math.min(edges.left, (x - z - 1) * COS);
      edges.right = Math.max(edges.right, (x - z + 1) * COS);
      edges.top = Math.min(edges.top, (x + z) / 2 - y - 1);
      edges.bottom = Math.max(edges.bottom, (x + z) / 2 - y + 1);
      if (y === 0) {
        add(x, y, z, [0, 0, 0, 16, 16, 16], GRASS, -FALLING); // the empty plot
        if (type.c === "#5f7a34") continue;
      }
      total += 1;
      type.b.forEach((b) => add(x, y, z, b, type.c, total));
    }
    boxes.sort((a, b) => a.key - b.key || a.when - b.when);
  }

  function face(points, colour) {
    ctx.fillStyle = ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < 8; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function draw() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !boxes.length) return;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 0.5;
    const unit = Math.min((width * 0.94) / (edges.right - edges.left), (height * 0.9) / (edges.bottom - edges.top));
    const left = width / 2 - ((edges.left + edges.right) / 2) * unit;
    const top = height / 2 - ((edges.top + edges.bottom) / 2) * unit;
    const night = document.documentElement.dataset.theme === "dark";
    const landed = shown - FALLING;
    const hidden = (x, y, z) => order.get(cell(x, y, z)) <= landed;
    const lamps = [];
    for (const item of boxes) {
      if (item.when > shown) continue;
      let lift = 0;
      let alpha = 1;
      if (item.when > landed) {
        const t = still.matches ? 1 : (shown - item.when) / FALLING;
        lift = (1 - t) * (1 - t) * 7;
        alpha = Math.min(1, t * 2.5);
      }
      const [x0, y0, z0, x1, y1, z1] = item.box;
      const X = (x, z) => left + (x - z) * COS * unit;
      const Y = (x, y, z) => top + ((x + z) / 2 - y - lift) * unit;
      ctx.globalAlpha = alpha;
      const [a, b, c] = item.lamp && night ? ["#ffe3a0", "#ffd27a", "#ffc45c"] : item.tint;
      const { x, y, z, full } = item;
      if (!(full && hidden(x, y + 1, z)))
        face([X(x0, z0), Y(x0, y1, z0), X(x1, z0), Y(x1, y1, z0), X(x1, z1), Y(x1, y1, z1), X(x0, z1), Y(x0, y1, z1)], a);
      if (!(full && hidden(x, y, z + 1)))
        face([X(x0, z1), Y(x0, y1, z1), X(x1, z1), Y(x1, y1, z1), X(x1, z1), Y(x1, y0, z1), X(x0, z1), Y(x0, y0, z1)], b);
      if (!(full && hidden(x + 1, y, z)))
        face([X(x1, z1), Y(x1, y1, z1), X(x1, z0), Y(x1, y1, z0), X(x1, z0), Y(x1, y0, z0), X(x1, z1), Y(x1, y0, z1)], c);
      // Lamps glow at night, unless a wall hides them
      if (item.lamp && night && !hidden(x + 1, y, z + 1)) lamps.push([X(x + 0.5, z + 0.5), Y(x + 0.5, y + 0.3, z + 0.5), alpha]);
    }
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, alpha] of lamps) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, unit * 3.2);
      glow.addColorStop(0, "rgba(255,180,80,.28)");
      glow.addColorStop(1, "rgba(255,150,50,0)");
      ctx.globalAlpha = alpha;
      ctx.fillStyle = glow;
      ctx.fillRect(x - unit * 4, y - unit * 4, unit * 8, unit * 8);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  function goal() {
    const room = document.documentElement.scrollHeight - innerHeight;
    if (room < 80) return total + FALLING; // nothing to scroll, so show the whole house
    // The last blocks land just before the end of the page
    return Math.min(1, Math.max(0, scrollY) / (room * 0.97)) * (total + FALLING);
  }

  function step() {
    frame = 0;
    const gap = goal() - shown;
    if (still.matches || Math.abs(gap) < 1) shown = goal();
    else {
      shown += gap * 0.14;
      frame = requestAnimationFrame(step);
    }
    draw();
  }
  function refresh() {
    if (!frame && boxes.length && canvas.clientWidth) frame = requestAnimationFrame(step);
  }

  addEventListener("scroll", refresh, { passive: true });
  new ResizeObserver(() => { draw(); refresh(); }).observe(canvas);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  fetch(canvas.dataset.src).then((r) => r.json()).then((data) => {
    prepare(data);
    draw();
    refresh();
  }).catch(() => plot.remove());
})();
