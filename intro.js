// Map outlines: us-atlas 3.0.1 (US Census Bureau data, ISC license), simplified.
// Units: longitude x cos(43.5deg), and -latitude.
const SHAPES = {"mn":[[[-70.527,-49.001],[-69.022,-48.999],[-69.022,-49.385],[-68.879,-49.37],[-68.783,-49.294],[-68.65,-48.741],[-68.377,-48.699],[-68.348,-48.649],[-68.064,-48.625],[-68.036,-48.516],[-67.796,-48.546],[-67.799,-48.587],[-67.713,-48.627],[-67.45,-48.624],[-67.195,-48.543],[-67.252,-48.463],[-67.104,-48.447],[-67.002,-48.221],[-66.937,-48.244],[-66.924,-48.355],[-66.776,-48.359],[-66.695,-48.23],[-66.528,-48.199],[-66.526,-48.115],[-66.414,-48.108],[-66.421,-48.044],[-66.19,-48.084],[-65.927,-48.246],[-65.836,-48.099],[-65.38,-48.112],[-65.193,-47.985],[-64.914,-48.014],[-65.817,-47.624],[-66.356,-47.125],[-66.802,-46.789],[-66.744,-46.706],[-66.799,-46.749],[-66.885,-46.703],[-66.89,-46.649],[-66.947,-46.663],[-66.947,-46.075],[-66.989,-46.015],[-67.052,-46.021],[-67.252,-45.892],[-67.361,-45.723],[-67.377,-45.579],[-67.26,-45.541],[-67.203,-45.442],[-67.286,-45.291],[-67.275,-45.107],[-67.317,-45.058],[-67.278,-44.937],[-67.32,-44.768],[-67.127,-44.567],[-66.966,-44.545],[-66.903,-44.445],[-66.716,-44.368],[-66.645,-44.203],[-66.429,-44.027],[-66.328,-44.002],[-66.187,-43.773],[-66.166,-43.5],[-69.965,-43.5],[-69.965,-45.302],[-69.991,-45.357],[-70.132,-45.412],[-70.259,-45.606],[-70.056,-45.826],[-70.04,-46.058],[-70.072,-46.331],[-70.158,-46.438],[-70.21,-46.631],[-70.189,-46.935],[-70.233,-46.969],[-70.257,-47.611],[-70.457,-48.14],[-70.48,-48.547],[-70.431,-48.686],[-70.527,-49.001]]],"ny":[[[-57.858,-42.27],[-57.413,-42.553],[-57.34,-42.689],[-57.197,-42.784],[-57.254,-42.955],[-57.314,-42.986],[-57.312,-43.065],[-57.358,-43.077],[-57.356,-43.262],[-56.848,-43.376],[-56.432,-43.339],[-56.241,-43.235],[-56.137,-43.277],[-55.82,-43.271],[-55.635,-43.345],[-55.432,-43.522],[-55.299,-43.529],[-55.27,-43.65],[-55.294,-43.804],[-55.346,-43.839],[-55.221,-43.898],[-55.401,-44.032],[-55.356,-44.199],[-55.065,-44.368],[-54.627,-44.837],[-54.278,-45.016],[-53.201,-45.011],[-53.234,-44.636],[-53.164,-44.441],[-53.177,-44.274],[-53.271,-44.045],[-53.206,-43.772],[-53.266,-43.59],[-53.24,-43.568],[-53.221,-43.625],[-53.172,-43.625],[-53.133,-43.554],[-53.143,-42.746],[-53.32,-42.086],[-53.352,-41.296],[-53.302,-41.212],[-53.479,-41.101],[-53.43,-40.985],[-53.542,-40.846],[-53.518,-40.795],[-53.471,-40.87],[-53.305,-40.946],[-53.12,-40.905],[-53.055,-40.966],[-52.688,-40.982],[-52.43,-41.158],[-52.469,-41.107],[-52.302,-40.992],[-52.198,-41.072],[-52.123,-41.071],[-53.104,-40.631],[-53.635,-40.543],[-53.627,-40.576],[-53.687,-40.574],[-53.711,-40.69],[-53.609,-40.998],[-54.182,-41.358],[-54.213,-41.431],[-54.39,-41.48],[-54.458,-41.606],[-54.458,-41.798],[-54.593,-41.866],[-54.664,-41.999],[-57.856,-41.998],[-57.858,-42.27]],[[-53.729,-40.661],[-53.739,-40.57],[-53.867,-40.502],[-53.825,-40.631],[-53.729,-40.661]]],"start":[-68.41,-46.317],"nyc":[-53.682,-40.713]};

// Opening animation on the home page: Minnesota is drawn in the middle of the screen,
// a line sets off toward New York with the view following its tip, New York is drawn,
// the line lands on New York City, and everything fades into the home page.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('intro-on')) return;

  const SVG = 'http://www.w3.org/2000/svg';
  const W = innerWidth;
  const H = innerHeight;

  // Rough route in map units: Minneapolis, Chicago, Cleveland, then New York City
  const K = Math.cos((43.5 * Math.PI) / 180);
  const unit = ([lon, lat]) => [lon * K, -lat];
  const minneapolis = unit([-93.265, 44.978]);
  const via = [[-87.63, 41.88], [-81.69, 41.5]].map(unit);

  // Scale so Minnesota fills about 40% of the screen height (narrower on phones)
  const scale = Math.min((H * 0.4) / 5.9, (W * 0.62) / 5.6);
  const [sx, sy] = SHAPES.start;
  const [ex, ey] = SHAPES.nyc;

  // At the states' size the real distance feels short, so the trip east is stretched to
  // TRIP_LENGTH times the real distance, and always far enough to push Minnesota out of frame.
  const TRIP_LENGTH = 2.2;
  const mnHalf = (5.6 * scale) / 2;
  const needed = W / 2 + mnHalf + 60;
  const real = (ex - sx) * scale;
  const extra = Math.max(real * (TRIP_LENGTH - 1), needed - real) / scale;
  // The stretch begins at Minneapolis, so the start point stays exactly on the city
  const [mx] = minneapolis;
  const stretch = (x) => x + extra * Math.min(1, Math.max(0, (x - mx) / (ex - mx)));

  // move: 'route' stretches along the way; 'shift' slides New York east without reshaping it
  const toPx = ([x, y], move) => [((move === 'route' ? stretch(x) : move === 'shift' ? x + extra : x) - sx) * scale, (y - sy) * scale];

  // Hand-drawn feel: split edges into short steps and nudge them with smooth noise
  function wobble(points, seed, amp, closed) {
    const out = [];
    const n = closed ? points.length : points.length - 1;
    let dist = 0;
    for (let i = 0; i < n; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const steps = Math.max(1, Math.round(len / 7));
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        const d = dist + len * t;
        const nx = Math.sin(d * 0.045 + seed) * 0.6 + Math.sin(d * 0.11 + seed * 2.3) * 0.4;
        const ny = Math.cos(d * 0.05 + seed * 1.7) * 0.6 + Math.sin(d * 0.13 + seed) * 0.4;
        out.push([a[0] + (b[0] - a[0]) * t + nx * amp, a[1] + (b[1] - a[1]) * t + ny * amp]);
      }
      dist += len;
    }
    if (!closed) out.push(points[points.length - 1]);
    return out;
  }

  // Smooth curve through points (Catmull-Rom to Bezier)
  function curve(p, closed) {
    const pts = closed ? [p[p.length - 1], ...p, p[0], p[1]] : [p[0], ...p, p[p.length - 1]];
    let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 2; i++) {
      const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return closed ? d + 'Z' : d;
  }

  const el = (tag, attrs, parent) => {
    const node = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent?.append(node);
    return node;
  };

  // Build the scene
  const overlay = document.createElement('div');
  overlay.className = 'opening';
  overlay.setAttribute('aria-hidden', 'true');
  const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, overlay);
  const world = el('g', { fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);

  // Each state: a main ink line plus a faint second pass, like a pen going over it twice
  function state(rings, move, seed) {
    return rings.flatMap((ring) => {
      const px = ring.map((p) => toPx(p, move));
      return [
        el('path', { d: curve(wobble(px, seed, 1.6, true), true), 'stroke-width': 2, pathLength: 1 }, world),
        el('path', { d: curve(wobble(px, seed + 4, 2.4, true), true), 'stroke-width': 1, opacity: 0.35, pathLength: 1 }, world),
      ];
    });
  }

  const mn = state(SHAPES.mn, null, 1);
  const ny = state(SHAPES.ny, 'shift', 7);

  const route = [minneapolis, ...via, [ex, ey]].map((p) => toPx(p, 'route'));
  // Smooth the route through its waypoints first, then give it a light hand wobble
  const smooth = [];
  const rp = [route[0], ...route, route[route.length - 1]];
  for (let i = 1; i < rp.length - 2; i++) {
    const [p0, p1, p2, p3] = [rp[i - 1], rp[i], rp[i + 1], rp[i + 2]];
    for (let k = 0; k < 24; k++) {
      const t = k / 24, t2 = t * t, t3 = t2 * t;
      smooth.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  smooth.push(route[route.length - 1]);
  const line = el('path', { d: curve(wobble(smooth, 3, 1.4, false), false), 'stroke-width': 2.2 }, world);
  const length = line.getTotalLength();
  const end = toPx([ex, ey], 'route');
  el('circle', { cx: route[0][0], cy: route[0][1], r: 3.5, fill: 'currentColor', stroke: 'none' }, world); // where the trip starts
  const dot = el('circle', { cx: end[0], cy: end[1], r: 4.5, fill: 'currentColor', stroke: 'none', opacity: 0 }, world);
  const ring = el('circle', { cx: end[0], cy: end[1], r: 4.5, 'stroke-width': 1.5, opacity: 0 }, world);

  for (const p of [...mn, ...ny]) { p.style.strokeDasharray = '1 1'; p.style.strokeDashoffset = '1'; }
  line.style.strokeDasharray = `${length} ${length}`;
  line.style.strokeDashoffset = String(length);

  document.body.append(overlay);

  // Timeline (ms)
  const T = { mn: [0, 900], line: [250, 3350], ny: [2250, 3350], hold: 3750, fade: 500 };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const span = (now, [a, b]) => Math.min(1, Math.max(0, (now - a) / (b - a)));

  let start;
  let frame;
  let finished = false;

  function draw(now) {
    start ??= now;
    const t = now - start;

    const m = easeOut(span(t, T.mn));
    for (const p of mn) p.style.strokeDashoffset = String(1 - m);

    const n = easeOut(span(t, T.ny));
    for (const p of ny) p.style.strokeDashoffset = String(1 - n);

    const progress = ease(span(t, T.line));
    line.style.strokeDashoffset = String(length * (1 - progress));
    const tip = line.getPointAtLength(length * progress);
    // The view starts centered on Minnesota, then eases over to follow the tip of the line
    const follow = ease(span(t, [T.line[0], T.line[0] + 700]));
    const camX = tip.x * follow;
    const camY = tip.y * follow;
    world.setAttribute('transform', `translate(${(W / 2 - camX).toFixed(2)} ${(H / 2 - camY).toFixed(2)})`);

    if (progress === 1) {
      const pop = span(t, [T.line[1], T.line[1] + 500]);
      dot.setAttribute('opacity', Math.min(1, pop * 3));
      ring.setAttribute('r', 4.5 + pop * 18);
      ring.setAttribute('opacity', (1 - pop) * 0.6);
    }

    if (t >= T.hold) return finish();
    frame = requestAnimationFrame(draw);
  }

  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    try { sessionStorage.setItem('intro-seen', '1'); } catch {}
    overlay.animate({ opacity: [1, 0] }, { duration: T.fade, easing: 'ease', fill: 'forwards' }).finished.then(() => overlay.remove());
    root.classList.remove('intro-on');
    dispatchEvent(new Event('intro:done'));
  }

  // Any click, key or scroll skips straight to the home page
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(type, finish, { once: true, passive: true });

  frame = requestAnimationFrame(draw);
})();
