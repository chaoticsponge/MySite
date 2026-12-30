// Draws assets/projects/medieval-house.json, the blueprint the bot builds from.
(function () {
  const canvas = document.getElementById("house");
  const slider = document.getElementById("house-step");
  const count = document.getElementById("house-count");
  const play = document.getElementById("house-play");
  const turn = document.getElementById("house-turn");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  let blocks = [];
  let total = 0;
  let shown = 0;
  let quarter = 0;
  let frame = 0;
  let size;
  let palette;

  function shade(hex, amount) {
    const parts = [1, 3, 5].map(function (at) {
      return Math.round(parseInt(hex.slice(at, at + 2), 16) * amount);
    });
    return "rgb(" + parts.join(",") + ")";
  }

  // Turn a box around the middle of the building, a quarter at a time.
  function rotate(box) {
    let [x0, y0, z0, x1, y1, z1] = box;
    let width = size.x;
    let depth = size.z;
    for (let i = 0; i < quarter; i += 1) {
      [x0, z0, x1, z1] = [depth - z1, x0, depth - z0, x1];
      [width, depth] = [depth, width];
    }
    return [x0, y0, z0, x1, y1, z1];
  }

  function face(points, color) {
    context.fillStyle = color;
    context.strokeStyle = color;
    context.beginPath();
    points.forEach(function (point, i) {
      context[i ? "lineTo" : "moveTo"](point[0], point[1]);
    });
    context.closePath();
    context.fill();
    context.stroke();
  }

  function draw() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.lineWidth = 0.5;
    // Fit the finished building, so the view stays still while it is built.
    const edges = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    blocks.forEach(function (block) {
      const [x, y, z] = rotate([block[0], block[1], block[2], block[0] + 1, block[1] + 1, block[2] + 1]);
      edges.left = Math.min(edges.left, (x - z - 1) * 0.866);
      edges.right = Math.max(edges.right, (x - z + 1) * 0.866);
      edges.top = Math.min(edges.top, (x + z) * 0.5 - y - 1);
      edges.bottom = Math.max(edges.bottom, (x + z) * 0.5 - y + 1);
    });
    const unit = Math.min(
      width * 0.92 / (edges.right - edges.left),
      height * 0.92 / (edges.bottom - edges.top)
    );
    const left = width / 2 - (edges.left + edges.right) / 2 * unit;
    const top = height / 2 - (edges.top + edges.bottom) / 2 * unit;
    const at = function (x, y, z) {
      return [left + (x - z) * 0.866 * unit, top + ((x + z) * 0.5 - y) * unit];
    };
    const boxes = [];
    for (let i = 0; i < shown; i += 1) {
      const block = blocks[i];
      const type = palette[block[3]];
      type.b.forEach(function (b) {
        const box = rotate([
          block[0] + b[0] / 16, block[1] + b[1] / 16, block[2] + b[2] / 16,
          block[0] + b[3] / 16, block[1] + b[4] / 16, block[2] + b[5] / 16
        ]);
        const cell = Math.floor(box[0]) + Math.floor(box[1]) + Math.floor(box[2]);
        boxes.push({ box, type, order: cell * 100 + box[0] + box[1] + box[2] });
      });
    }
    boxes.sort(function (a, b) { return a.order - b.order; });
    boxes.forEach(function (item) {
      const [x0, y0, z0, x1, y1, z1] = item.box;
      face([at(x0, y1, z0), at(x1, y1, z0), at(x1, y1, z1), at(x0, y1, z1)], item.type.top);
      face([at(x0, y1, z1), at(x1, y1, z1), at(x1, y0, z1), at(x0, y0, z1)], item.type.front);
      face([at(x1, y1, z1), at(x1, y1, z0), at(x1, y0, z0), at(x1, y0, z1)], item.type.side);
    });
    count.textContent = shown.toLocaleString("en") + " of " + total.toLocaleString("en") + " blocks";
  }

  function show(number) {
    shown = Math.round(number);
    slider.value = shown;
    draw();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = "Build it";
  }

  function build() {
    const start = performance.now();
    play.textContent = "Stop";
    (function step(now) {
      const progress = Math.max(0, Math.min(1, (now - start) / 7000));
      show(progress * total);
      if (progress < 1) frame = requestAnimationFrame(step);
      else stop();
    })(start);
  }

  play.addEventListener("click", function () {
    if (frame) stop();
    else build();
  });
  slider.addEventListener("input", function () {
    stop();
    show(Number(slider.value));
  });
  turn.addEventListener("click", function () {
    quarter = (quarter + 1) % 4;
    draw();
  });

  fetch(canvas.dataset.src)
    .then(function (response) { return response.json(); })
    .then(function (data) {
      size = data.size;
      palette = data.palette;
      palette.forEach(function (type) {
        if (!type) return;
        type.top = shade(type.c, 1.08);
        type.front = shade(type.c, 0.86);
        type.side = shade(type.c, 0.66);
      });
      for (let i = 0; i < data.blocks.length; i += 4) blocks.push(data.blocks.slice(i, i + 4));
      total = blocks.length;
      slider.max = total;
      show(total);
      new ResizeObserver(draw).observe(canvas);
    })
    .catch(function () {
      count.textContent = "The drawing could not load.";
    });
})();
