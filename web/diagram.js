// All geometry is drawn locally. World coordinates describe the rectangular mesh,
// while the cutaway thickness and electrode lengths are illustrative.
const number = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 3 });
const point = (x, y) => ({ x, y });
const blend = (a, b, t) => point(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
const down = (p, distance) => point(p.x, p.y + distance);

function randomSequence(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function line(ctx, a, b, color, weight) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function polygon(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, p, rx, ry, angle, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx, ry, angle, 0, 2 * Math.PI);
  ctx.fill();
}

// Sediment bands share the same phase at the front corner, so they wrap the block.
function soilFace(ctx, a, b, thickness, shaded, start, phaseRange, detail) {
  const random = randomSequence(shaded ? 271828 : 314159);
  const palette = shaded
    ? ["#c79e66", "#cfa96e", "#bc955e", "#bf9c6a", "#aa865c"]
    : ["#dfc18d", "#d6b37b", "#c9a46f", "#d2ae7b", "#bf9b6e"];
  const curves = [0, 0.11, 0.37, 0.53, 0.82, 1].map((level, i) => {
    const path = [];
    for (let j = 0; j <= 32; j++) {
      const t = j / 32;
      const phase = start + t * phaseRange;
      const noise =
        i === 0 || i === 5
          ? 0
          : 0.024 * Math.sin(phase * 18 + i * 1.5) +
            0.015 * Math.sin(phase * 43 + i);
      path.push(down(blend(a, b, t), (level + noise) * thickness));
    }
    return path;
  });
  for (let k = 0; k < palette.length; k++) {
    polygon(
      ctx,
      [...curves[k], ...curves[k + 1].slice().reverse()],
      palette[k],
    );
  }
  const span = Math.hypot(a.x - b.x, a.y - b.y);
  const grains = Math.min(
    1150,
    Math.round((span * thickness) / (12 * detail * detail)),
  );
  const angle = Math.atan((b.y - a.y) / (b.x - a.x));
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(b.x, b.y + thickness);
  ctx.lineTo(a.x, a.y + thickness);
  ctx.clip();
  for (let i = 0; i < grains; i++) {
    const p = down(blend(a, b, random()), random() * thickness);
    const r = random();
    const size =
      (r > 0.965 ? 1.2 + random() * 1.6 : 0.25 + random() * 0.65) * detail;
    ellipse(
      ctx,
      p,
      size,
      size * (0.4 + random() * 0.35),
      angle + (random() - 0.5) * 0.5,
      random() < 0.65 ? "rgba(113,77,42,.27)" : "rgba(255,244,205,.49)",
    );
  }
  ctx.restore();
  line(
    ctx,
    down(a, thickness),
    down(b, thickness),
    "rgba(92,70,43,.49)",
    0.65 * detail,
  );
}

function surfaceGrain(ctx, project, scale) {
  const random = randomSequence(5021);
  for (let i = 0; i < 2100; i++) {
    const p = project(random(), random());
    const r = random();
    const s = (r > 0.978 ? 1.25 : 0.58) * (0.4 + random() * 0.9) * scale;
    ellipse(
      ctx,
      p,
      s,
      s * 0.47,
      (random() - 0.5) * 0.7,
      random() < 0.54 ? "rgba(110,82,40,.26)" : "rgba(255,251,225,.60)",
    );
  }
}

function dimension(ctx, from, to, center, label, distance, detail) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 26 * detail) return;
  let normal = point(-dy / len, dx / len);
  const midpoint = blend(from, to, 0.5);
  if (
    (midpoint.x - center.x) * normal.x + (midpoint.y - center.y) * normal.y <
    0
  ) {
    normal = point(-normal.x, -normal.y);
  }
  const shift = (p, n) => point(p.x + normal.x * n, p.y + normal.y * n);
  const color = "#62736a";
  const a = shift(from, distance);
  const b = shift(to, distance);
  for (const endpoint of [from, to]) {
    line(
      ctx,
      shift(endpoint, distance - 4.5 * detail),
      shift(endpoint, distance + 3.5 * detail),
      color,
      0.9 * detail,
    );
    line(
      ctx,
      shift(endpoint, 4 * detail),
      shift(endpoint, distance - 6 * detail),
      "rgba(104,115,100,.48)",
      0.65 * detail,
    );
  }
  line(ctx, a, b, color, 0.8 * detail);
  const anchor = shift(midpoint, distance + 9.5 * detail);
  let angle = Math.atan2(dy, dx);
  if (Math.abs(angle) > Math.PI / 2) angle += Math.PI;
  ctx.save();
  ctx.translate(anchor.x, anchor.y);
  ctx.rotate(angle);
  ctx.fillStyle = "#465c51";
  ctx.font =
    "500 " +
    Math.max(11, 12 * detail) +
    'px ui-monospace, "SFMono-Regular", Consolas, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 0, 0);
  ctx.restore();
}

function conductor(ctx, a, b, detail) {
  line(
    ctx,
    down(a, 1.5 * detail),
    down(b, 1.5 * detail),
    "rgba(115,80,45,.18)",
    3.6 * detail,
  );
  line(ctx, a, b, "#794328", 2.25 * detail);
  line(
    ctx,
    down(a, -0.42 * detail),
    down(b, -0.42 * detail),
    "#ba7243",
    1.12 * detail,
  );
}

function drawElectrodes(ctx, mesh, rodCount, thickness, detail, plan) {
  const corners = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  const count = Math.min(Math.max(Math.floor(rodCount || 0), 0), 128);
  for (let i = 0; i < count; i++) {
    // Uniform distribution along the perimeter corresponds to the schematic
    // convention for this drawing; four rods are situated exactly at the corners.
    const position = (4 * i) / count;
    const side = Math.floor(position);
    const first = corners[side];
    const last = corners[(side + 1) % 4];
    const t = position - side;
    const p = mesh(
      first[0] + (last[0] - first[0]) * t,
      first[1] + (last[1] - first[1]) * t,
    );
    if (!plan) {
      const foot = down(p, 0.82 * thickness);
      line(ctx, down(p, 1), foot, "#663f2a", 3.1 * detail);
      line(
        ctx,
        point(p.x - 0.65 * detail, p.y + 1),
        point(foot.x - 0.65 * detail, foot.y),
        "#c98554",
        1 * detail,
      );
      ellipse(ctx, foot, 1.5 * detail, 0.8 * detail, 0, "#76503d");
    }
    ellipse(ctx, p, 4.1 * detail, (plan ? 4.1 : 2.7) * detail, 0, "#244c43");
    ellipse(
      ctx,
      down(p, -0.45 * detail),
      3.15 * detail,
      (plan ? 3.15 : 2) * detail,
      0,
      "#66aa8e",
    );
    ellipse(
      ctx,
      down(p, -0.72 * detail),
      1.15 * detail,
      (plan ? 1.15 : 0.72) * detail,
      0,
      "#b0d8b9",
    );
  }
}

export function drawGrid(canvas, model = {}) {
  const bounds = canvas.getBoundingClientRect();
  const w = bounds.width;
  const h = bounds.height;
  if (w < 1 || h < 1) return;
  const dpr = Math.min(globalThis.devicePixelRatio || 1, 3);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const { length, width, nx, ny, rodCount, view } = model || {};
  if (![length, width].every((n) => Number.isFinite(n) && n > 0)) return;
  const plan = view === "plan";
  const detail = Math.min(1.24, Math.max(0.7, w / 650));
  const zoom = Number.isFinite(model.zoom)
    ? Math.max(0.35, Math.min(4, model.zoom))
    : 1;
  const dims = model.showDimensions !== false;
  const dimSpace = (dims ? 28 : 8) * detail;
  const maxLength = Math.max(length, width);
  const lx = length / maxLength;
  const ly = width / maxLength;
  const xAxis = plan ? point(lx, 0) : point(lx * 0.94, -lx * 0.32);
  const yAxis = plan ? point(0, ly) : point(ly * 0.8, ly * 0.405);
  const unscaledThickness = plan ? 0 : 0.105;
  const worldWidth = xAxis.x + yAxis.x;
  const worldHeight = Math.abs(xAxis.y) + Math.abs(yAxis.y) + unscaledThickness;
  const scale =
    Math.min(
      (w * 0.85 - dimSpace * 1.2) / worldWidth,
      (h * 0.88 - dimSpace * 1.2) / worldHeight,
    ) * zoom;
  if (scale <= 0) return;
  const thickness = unscaledThickness * scale;
  const left = (w - worldWidth * scale) / 2 + (plan && dims ? 5 * detail : 0);
  const top =
    (h - worldHeight * scale) / 2 + (dims ? 6 * detail : 0) - xAxis.y * scale;
  const project = (x, y) =>
    point(
      left + (xAxis.x * x + yAxis.x * y) * scale,
      top + (xAxis.y * x + yAxis.y * y) * scale,
    );
  const a = project(0, 0),
    b = project(1, 0),
    c = project(1, 1),
    d = project(0, 1);
  // The bevel is drawn relative to the shorter edge so the grid remains correctly proportioned.
  const insetX = 0.052 * Math.min(1, ly / lx);
  const insetY = 0.052 * Math.min(1, lx / ly);
  const mesh = (x, y) =>
    project(insetX + (1 - 2 * insetX) * x, insetY + (1 - 2 * insetY) * y);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (!plan) {
    ctx.save();
    ctx.shadowColor = "rgba(68,55,32,.16)";
    ctx.shadowBlur = 11 * detail;
    ctx.shadowOffsetY = 4 * detail;
    polygon(
      ctx,
      [
        down(a, thickness),
        down(b, thickness),
        down(c, thickness),
        down(d, thickness),
      ],
      "#ccb38a",
    );
    ctx.restore();
    soilFace(ctx, a, d, thickness, true, 0, 0.46, detail);
    soilFace(ctx, d, c, thickness, false, 0.46, 0.54, detail);
    line(ctx, d, down(d, thickness), "rgba(112,81,45,.3)", 0.7 * detail);
  }
  const topFill = ctx.createLinearGradient(a.x, b.y, c.x, d.y + 1);
  topFill.addColorStop(0, "#e9d5ad");
  topFill.addColorStop(0.5, "#efdcba");
  topFill.addColorStop(1, "#ddc495");
  polygon(ctx, [a, b, c, d], topFill);
  ctx.save();
  ctx.clip();
  surfaceGrain(ctx, project, detail);
  ctx.restore();
  for (const [p, q] of [
    [a, b],
    [b, c],
    [c, d],
    [d, a],
  ])
    line(ctx, p, q, "#aa956f", 0.7 * detail);

  const counts = [nx, ny].map((n) => (Number.isInteger(n) && n >= 2 ? n : 0));
  const wireDetail = detail * Math.max(0.55, Math.min(1.15, zoom));
  // Skip subpixel lines when a dense input would alias into a solid polygon.
  function samples(count, pixels) {
    if (count === 0) return [];
    const step = Math.max(
      1,
      Math.ceil(
        (count - 1) / Math.max(2, Math.min(160, pixels / (4 * wireDetail))),
      ),
    );
    const list = [];
    for (let i = 0; i < count - 1; i += step) list.push(i / (count - 1));
    list.push(1);
    return list;
  }
  const xs = samples(counts[0], Math.hypot(xAxis.x, xAxis.y) * scale);
  const ys = samples(counts[1], Math.hypot(yAxis.x, yAxis.y) * scale);
  for (const x of xs) conductor(ctx, mesh(x, 0), mesh(x, 1), wireDetail);
  for (const y of ys) conductor(ctx, mesh(0, y), mesh(1, y), wireDetail);
  for (const x of xs) {
    for (const y of ys) {
      const p = mesh(x, y);
      ellipse(
        ctx,
        p,
        2 * wireDetail,
        (plan ? 2 : 1.35) * wireDetail,
        0,
        "#855232",
      );
      ellipse(
        ctx,
        down(p, -0.22 * wireDetail),
        1.2 * wireDetail,
        0.74 * wireDetail,
        0,
        "#c5915c",
      );
    }
  }
  if (model.showRods !== false)
    drawElectrodes(ctx, mesh, rodCount, thickness, wireDetail, plan);
  if (dims) {
    const center = project(0.5, 0.5);
    const format = (value) => number.format(value) + " m";
    dimension(
      ctx,
      mesh(0, 0),
      mesh(1, 0),
      center,
      format(length),
      21 * detail,
      detail,
    );
    if (plan)
      dimension(
        ctx,
        mesh(0, 0),
        mesh(0, 1),
        center,
        format(width),
        21 * detail,
        detail,
      );
    else
      dimension(
        ctx,
        mesh(1, 0),
        mesh(1, 1),
        center,
        format(width),
        21 * detail,
        detail,
      );
    if (!plan && Number.isFinite(model.depth) && model.depth > 0 && w > 360) {
      // A local grade witness above the exposed mesh explains burial depth.
      // Keep the vertical callout legible, independently of the horizontal scale.
      const at = mesh(0, 0.17);
      const grade = down(
        at,
        -Math.min(
          0.15 * scale,
          Math.max(12 * detail, (model.depth / maxLength) * scale),
        ),
      );
      const post = point(at.x - 23 * detail, at.y);
      const upper = point(post.x, grade.y);
      ctx.save();
      ctx.setLineDash([2 * detail, 2.8 * detail]);
      line(ctx, post, at, "#687668", 0.8 * detail);
      line(ctx, upper, grade, "#687668", 0.8 * detail);
      ctx.restore();
      line(ctx, post, upper, "#687668", 0.8 * detail);
      for (const p of [post, upper]) {
        line(
          ctx,
          point(p.x - 2.5 * detail, p.y),
          point(p.x + 2.5 * detail, p.y),
          "#687668",
          detail,
        );
      }
      ctx.save();
      ctx.font =
        "500 " +
        Math.max(10, 11 * detail) +
        "px ui-monospace, Consolas, monospace";
      ctx.fillStyle = "#53675b";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const label = "h " + format(model.depth);
      if (post.x - 5 * detail >= ctx.measureText(label).width + 2) {
        ctx.fillText(label, post.x - 5 * detail, (post.y + upper.y) / 2);
      }
      ctx.restore();
    }
  }
}
