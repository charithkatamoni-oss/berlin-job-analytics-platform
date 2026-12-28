import * as T from "three";

// Stylized Berlin, batched into a few meshes. No map coordinates or market data.
export function city(canvas, paused) {
  const R = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  R.setPixelRatio(Math.min(1.7, devicePixelRatio || 1));
  R.setClearColor(0x080d16, 0);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-12, 12, 5, -5, 0.1, 80);
  const group = new T.Group();
  scene.add(group);
  let seed = 4444;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const tau = Math.PI * 2;
  const faces = [],
    faceColors = [],
    strokes = [],
    strokeColors = [],
    dots = [],
    dColors = [],
    curves = [];
  const cold = new T.Color("#fa818e"),
    teal = new T.Color("#ff2a42"),
    purple = new T.Color("#fff5f5");
  const col = (c) => (c?.isColor ? c : new T.Color(c));
  function tone(x) {
    return x < 1
      ? teal.clone().lerp(cold, Math.min(1, Math.abs(x) / 8))
      : cold.clone().lerp(purple, Math.min(1, (x - 1) / 5));
  }
  function color(c, k) {
    return col(c).clone().multiplyScalar(k);
  }
  function seg(p, q, c) {
    strokes.push(...p, ...q);
    const l = col(c).toArray();
    strokeColors.push(...l, ...l);
  }
  function dot(p, c) {
    dots.push(...p);
    dColors.push(...col(c).toArray());
  }
  function quad(a, b, c, d, shade) {
    faces.push(...a, ...b, ...c, ...a, ...c, ...d);
    const rgb = col(shade).toArray();
    for (let j = 0; j < 6; j++) faceColors.push(...rgb);
  }
  function ring(x, y, z, rx, rz, c, n = 48) {
    for (let i = 0; i < n; i++) {
      let a = (tau * i) / n,
        b = (tau * (i + 1)) / n;
      seg(
        [x + rx * Math.cos(a), y, z + rz * Math.sin(a)],
        [x + rx * Math.cos(b), y, z + rz * Math.sin(b)],
        c,
      );
    }
  }
  function box(x, y, z, w, h, d, c, lit = 1, windows = false) {
    const a = x - w / 2,
      b = x + w / 2,
      f = z + d / 2,
      k = z - d / 2,
      t = y + h;
    const roof = [
        [a, t, f],
        [b, t, f],
        [b, t, k],
        [a, t, k],
      ],
      base = roof.map(([X, Y, Z]) => [X, y, Z]);
    quad(...roof, color(c, 0.08 * lit));
    for (let j = 0; j < 4; j++) {
      let l = (j + 1) % 4;
      quad(
        base[j],
        base[l],
        roof[l],
        roof[j],
        color(c, [0.024, 0.054, 0.03, 0.012][j] * lit),
      );
      seg(roof[j], roof[l], color(c, lit * 0.72));
      seg(base[j], roof[j], color(c, lit * 0.29));
    }
    if (!windows) return;
    const style = rnd(),
      step = h > 1.4 ? 0.115 : 0.085;
    for (let sy = y + 0.065; sy < t - 0.04; sy += step) {
      if (style < 0.34) {
        seg(
          [a + 0.025, sy, f + 0.005],
          [b - 0.025, sy, f + 0.005],
          color(c, (0.12 + rnd() * 0.42) * lit),
        );
      } else
        for (let sx = a + 0.055; sx < b - 0.02; sx += 0.09)
          if (rnd() < 0.58) {
            const sh = color(c, (0.18 + rnd() * 0.86) * lit);
            seg([sx, sy, f + 0.004], [sx + 0.035, sy, f + 0.004], sh);
          }
      for (let sz = k + 0.05; sz < f - 0.05; sz += 0.14)
        if (rnd() < 0.47) dot([b + 0.003, sy, sz], color(c, lit * 0.52));
    }
    if (style > 0.83)
      for (let sx = a + 0.08; sx < b; sx += 0.12)
        seg([sx, y, f + 0.009], [sx, t, f + 0.009], color(c, 0.36 * lit));
  }
  function lathe(x, z, rows, c, n = 24, bright = 0.65) {
    for (let i = 1; i < rows.length; i++) {
      let [y0, r0] = rows[i - 1],
        [y, r] = rows[i];
      for (let j = 0; j < n; j++) {
        const p = (h, r, k) => [
          x + r * Math.cos((k * tau) / n),
          h,
          z + r * Math.sin((k * tau) / n),
        ];
        const a = p(y0, r0, j),
          b = p(y0, r0, j + 1),
          cc = p(y, r, j + 1),
          d = p(y, r, j);
        let g = Math.sin((j * tau) / n + 1.6) * 0.5 + 0.5;
        quad(a, b, cc, d, color(c, bright * (0.08 + 0.36 * g * g * g)));
        seg(d, cc, color(c, bright));
        seg(a, d, color(c, bright * (0.23 + g * 0.6)));
      }
    }
  }
  const map = document.createElement("canvas");
  map.width = map.height = 128;
  const cx = map.getContext("2d"),
    gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
  [1, 0.62, 0.22, 0.07, 0].forEach((a, i) =>
    gr.addColorStop(
      [0, 0.045, 0.18, 0.46, 1][i],
      "rgba(255,255,255," + a + ")",
    ),
  );
  cx.fillStyle = gr;
  cx.fillRect(0, 0, 128, 128);
  const texture = new T.CanvasTexture(map);
  function glow(p, c, size, opacity = 0.7) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: texture,
        color: c,
        depthWrite: false,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
      }),
    );
    sprite.position.set(...p);
    sprite.scale.set(size, size, 1);
    group.add(sprite);
    return sprite;
  }
  // River curves and luminous street grid.
  const river = (x) => 4.65 + 0.95 * Math.sin(0.53 * x) - 0.04 * x;
  for (let j = -13; j <= 13; j++) {
    const z = j * 0.72;
    for (let i = -34; i < 34; i++) {
      const x = i * 0.46,
        rz = river(x),
        c = tone(x);
      if (Math.abs(rz - z) < 0.88) continue;
      seg([x, 0, z], [x + 0.46, 0, z], color(c, 0.055));
      if (i % 2 === 0) seg([x, 0, z], [x, 0, z + 0.72], color(c, 0.13));
      if (rnd() < 0.5) dot([x, 0, z], color(c, 0.9));
    }
  }
  for (let i = 0; i < 270; i++) {
    const x = -14 + i * 0.105,
      z = river(x),
      end = river(x + 0.105);
    for (let j = -8; j <= 8; j++)
      seg(
        [x, 0.03, z + 0.1 * j],
        [x + 0.105, 0.03, end + 0.1 * j],
        color(tone(x), Math.abs(j) === 8 ? 0.84 : rnd() * 0.21),
      );
    if (i % 3 === 0) dot([x, 0.06, z + 0.75], tone(x));
  }
  for (const x of [-6.4, -1.9, 3.8, 7.5]) {
    box(x, 0.05, river(x), 0.41, 0.1, 2.35, tone(x));
    for (const d of [-0.18, 0.18])
      seg(
        [x + d, 0.21, river(x) - 1.2],
        [x + d, 0.21, river(x) + 1.2],
        "#fff3ed",
      );
  }
  for (let j = -17; j <= 10; j++) {
    for (let i = -16; i < 16; i++) {
      const x = i * 0.81 + rnd() * 0.21,
        z = j * 0.77 + rnd() * 0.22;
      if (
        Math.abs(z - river(x)) < 1.38 ||
        (z > -0.95 && z < 3.9 && Math.abs(x) < 7.5) ||
        (Math.abs(x - 1) < 1.25 && z > -4.7) ||
        rnd() < 0.12
      )
        continue;
      let h = 0.12 + rnd() * 0.66 + (rnd() < 0.12 ? rnd() * 1.35 : 0);
      if (z < -1) h += rnd() * Math.max(0, 1.9 + z * 0.095);
      if (z > 3.9) h *= 0.5;
      const w = 0.27 + 0.42 * rnd(),
        d = 0.32 + rnd() * 0.31,
        c = tone(x),
        lit = (0.39 + rnd() * 0.5) * (z < -6 ? 0.45 : 1);
      box(x, 0, z, w, h, d, c, lit, true);
      if (rnd() < 0.27) box(x, h, z, w * 0.63, 0.12, d * 0.7, c, lit);
      if (h > 1.5 && rnd() < 0.32) {
        seg([x, h, z], [x, h + 0.35, z], c);
        glow([x, h + 0.36, z], c, 0.47);
      }
    }
  }
  // Fernsehturm, a lit lattice sphere, window band and striped spire.
  const tx = 0.77,
    tz = -0.35;
  lathe(
    tx,
    tz,
    [
      [0, 0.44],
      [0.28, 0.44],
      [0.38, 0.29],
      [0.57, 0.18],
      [4.43, 0.094],
      [4.65, 0.124],
      [4.79, 0.215],
    ],
    "#fae6e6",
    22,
    0.93,
  );
  for (let i = 1; i < 6; i++) ring(tx, 4.41 + i * 0.058, tz, 0.17, 0.17, teal);
  const ball = [];
  for (let i = -7; i <= 7; i++) {
    const ang = (i * Math.PI) / 16;
    ball.push([5.29 + 0.59 * Math.sin(ang), 0.59 * Math.cos(ang)]);
  }
  lathe(tx, tz, ball, "#ff153b", 32, 1);
  for (let i = -2; i < 3; i++)
    ring(
      tx,
      5.325 + i * 0.04,
      tz,
      0.601,
      0.601,
      i === 0 ? "#14213e" : "#d3fbff",
    );
  lathe(
    tx,
    tz,
    [
      [5.84, 0.163],
      [6.02, 0.16],
      [6.04, 0.114],
      [6.53, 0.085],
      [6.65, 0.056],
      [7.83, 0.023],
    ],
    "#ffcaca",
    12,
    1,
  );
  for (let i = 0; i < 9; i++)
    ring(
      tx,
      6.42 + 0.153 * i,
      tz,
      0.085 - 0.006 * i,
      0.08,
      i % 2 ? "#ff8b82" : "#ffffff",
    );
  seg([tx, 7.77, tz], [tx, 8.15, tz], "#fff4fc");
  const beacon = glow([tx, 8.15, tz], "#ff927b", 1.18);
  glow([tx, 8.15, tz], "#ffffff", 0.24);
  glow([tx - 0.27, 5.38, tz + 0.6], teal, 2.7, 0.76);
  glow([tx + 0.34, 5.26, tz + 0.58], cold, 2.25, 0.78);
  // Brandenburg Gate, portico and quadriga.
  const gx = -4.08,
    gz = 2.1,
    stone = col("#ff98a5");
  box(gx, 0.02, gz, 4.32, 0.16, 1.27, stone);
  box(gx, 0.2, gz, 4.08, 0.1, 1.08, stone);
  for (let i of [-1.76, -1.12, -0.51, 0.51, 1.12, 1.76]) {
    for (let z of [gz - 0.39, gz + 0.38]) {
      lathe(
        gx + i,
        z,
        [
          [0.27, 0.17],
          [0.4, 0.15],
          [1.84, 0.11],
          [1.94, 0.163],
        ],
        stone,
        10,
        0.74,
      );
      box(gx + i, 1.94, z, 0.34, 0.09, 0.34, stone);
    }
    glow([gx + i, 0.38, gz + 0.54], teal, 0.68, 0.59);
  }
  for (let [y, w, h] of [
    [2.03, 4.18, 0.16],
    [2.19, 4.28, 0.055],
    [2.245, 4.06, 0.22],
    [2.465, 4.42, 0.09],
    [2.555, 3.93, 0.105],
    [2.66, 1.69, 0.13],
  ])
    box(gx, y, gz, w, h, 1.23, stone, 1.18);
  for (let i = -19; i <= 19; i++)
    seg(
      [gx + 0.099 * i, 2.26, gz + 0.622],
      [gx + 0.099 * i, 2.46, gz + 0.622],
      stone,
    );
  for (let i of [-0.48, -0.22, 0.22, 0.48]) {
    lathe(
      gx + i,
      gz,
      [
        [2.75, 0.056],
        [2.98, 0.11],
        [3.22, 0.05],
        [3.28, 0.068],
      ],
      stone,
      8,
    );
    seg([gx + i, 3, gz], [gx + i * 1.25, 2.77, gz + 0.15], stone);
  }
  seg([gx, 2.78, gz], [gx, 3.63, gz], teal);
  for (let d of [-1, 1]) seg([gx, 3.48, gz], [gx + d * 0.31, 3.58, gz], stone);
  // Berlin Cathedral and corner lanterns.
  function dome(x, y, z, r, c) {
    const a = [
      [y, r],
      [y + 0.1 * r, 0.94 * r],
      [y + 0.45 * r, 0.94 * r],
      [y + 0.52 * r, 1.04 * r],
    ];
    for (let i = 0; i < 8; i++) {
      const f = (i * Math.PI) / 16;
      a.push([y + r * (0.55 + 0.97 * Math.sin(f)), r * Math.cos(f)]);
    }
    a.push(
      [y + 1.61 * r, 0.19 * r],
      [y + 1.88 * r, 0.14 * r],
      [y + 2 * r, 0.01 * r],
    );
    lathe(x, z, a, c, 24, 0.75);
    seg([x, y + 1.98 * r, z], [x, y + 2.3 * r, z], c);
    seg([x - 0.12 * r, y + 2.16 * r, z], [x + 0.12 * r, y + 2.16 * r, z], c);
  }
  const violet = col("#ffe9e9"),
    dx = 5.1,
    dz = 1.48;
  box(dx, 0, dz, 3.32, 1.45, 2.28, violet, 0.83, true);
  box(dx, 1.48, dz, 3.5, 0.15, 2.33, violet);
  dome(dx, 1.63, dz, 1.06, violet);
  for (const d of [-1, 1]) {
    const x = dx + d * 1.42;
    box(x, 0.28, dz + 0.82, 0.68, 1.7, 0.78, violet, 0.87, true);
    dome(x, 2, dz + 0.82, 0.38, violet);
  }
  for (let i of [-1, 0, 1]) {
    const x = dx + i * 0.6;
    box(x, 0.08, dz + 1.28, 0.52, 0.85, 0.21, violet);
    for (let j = 0; j < 12; j++) {
      const P = (k) => [
        x + Math.cos((k * Math.PI) / 12) * 0.26,
        0.94 + Math.sin((k * Math.PI) / 12) * 0.37,
        dz + 1.39,
      ];
      seg(P(j), P(j + 1), violet);
    }
    glow([x, 0.75, dz + 1.4], purple, 0.8);
  }
  for (let i = 0; i < 6; i++) {
    let x = i * 0.38 + dx - 0.95;
    lathe(
      x,
      dz + 1.44,
      [
        [0.12, 0.06],
        [1.42, 0.06],
      ],
      violet,
      8,
      0.75,
    );
  }
  box(dx, 1.41, dz + 1.39, 2.24, 0.15, 0.46, violet);
  for (let i of [-1, 1])
    seg([dx + i * 1.12, 1.58, dz + 1.65], [dx, 1.93, dz + 1.65], violet);
  for (let i = 0; i < 470; i++) {
    let x = rnd() * 26 - 13,
      z = -12 * rnd(),
      y = rnd() ** 2 * 5.2 + 1;
    dot([x, y, z], color(tone(x), rnd() * 0.85));
  }
  // Flight paths carry pulses through the scene.
  for (const [a, b, lift] of [
    [[-10, 0.5, 4], [0.77, 3.3, -0.4], 2.65],
    [[-7, 0.5, -2], [7, 0.94, 3], 4.05],
    [[0.77, 2.7, -0.4], [9, 0.4, 1], 3.24],
    [[-7, 0.05, 4], [4.8, 1.25, 3.4], 0.94],
    [[1.8, 0.2, 3.25], [10, 1.1, -3], 3.55],
    [[-11, 1, -1], [-3.4, 0.16, 3.7], 2.84],
  ]) {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      C = A.clone().lerp(B, 0.53);
    C.y += lift * 2;
    const curve = new T.QuadraticBezierCurve3(A, C, B),
      points = curve.getPoints(128);
    for (let i = 0; i < 128; i++) {
      let p = points[i];
      seg(p.toArray(), points[i + 1].toArray(), color(tone(p.x), 0.4));
    }
    const ball = glow(a, tone(a[0]), 0.83),
      core = glow(a, 0xffffff, 0.25);
    curves.push([curve, ball, core, 0.044 + rnd() * 0.05, rnd()]);
  }
  function draw(pos, colors, kind, mat) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    group.add(new kind(geo, mat));
  }
  draw(
    faces,
    faceColors,
    T.Mesh,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 1,
    }),
  );
  draw(
    strokes,
    strokeColors,
    T.LineSegments,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.91,
    }),
  );
  draw(
    dots,
    dColors,
    T.Points,
    new T.PointsMaterial({
      vertexColors: true,
      size: 1.55,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: false,
    }),
  );
  let t = 1,
    frame = 0,
    last = 0,
    active = true,
    drag = null,
    spin = -0.13,
    rotate = 0,
    tilt = 0,
    over = false;
  const panel = canvas.parentElement;
  function resize() {
    let w = panel.clientWidth,
      h = panel.clientHeight;
    if (!w || !h) return;
    const half = Math.max(4.93, (8.45 * h) / w);
    camera.top = half;
    camera.bottom = -half;
    camera.left = (-half * w) / h;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    R.setSize(w, h, false);
    redraw();
  }
  function redraw() {
    camera.position.set(0, 10.45 + tilt, 23);
    camera.lookAt(0, 3.51, 0);
    group.rotation.y = spin + rotate + Math.sin(t * 0.23) * 0.042;
    beacon.material.opacity = 0.67 + 0.32 * Math.sin(4 * t);
    for (const [curve, ball, core, speed, start] of curves) {
      curve.getPoint((t * speed + start) % 1, ball.position);
      core.position.copy(ball.position);
      ball.material.color.copy(tone(ball.position.x));
    }
    R.render(scene, camera);
  }
  function tick(ts) {
    if (!active || paused.current) return;
    if (ts - last > 33) {
      t += Math.min(0.08, (ts - last) / 1000);
      last = ts;
      redraw();
    }
    frame = requestAnimationFrame(tick);
  }
  function wake() {
    cancelAnimationFrame(frame);
    last = performance.now();
    if (active && !paused.current) frame = requestAnimationFrame(tick);
    redraw();
  }
  const watch = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    wake();
  });
  watch.observe(canvas);
  const sizeWatch = new ResizeObserver(resize);
  sizeWatch.observe(panel);
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, spin];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    drag = null;
  };
  canvas.onpointermove = (e) => {
    const b = canvas.getBoundingClientRect();
    if (drag) {
      spin = Math.min(
        0.91,
        Math.max(-0.91, drag[1] + (e.clientX - drag[0]) * 0.003),
      );
      rotate = 0;
    } else if (!paused.current && e.pointerType === "mouse") {
      rotate = ((e.clientX - b.left - b.width * 0.5) / b.width) * 0.15;
      tilt = ((e.clientY - b.top - b.height * 0.5) / b.height) * 0.8;
    }
    if (paused.current || drag) redraw();
  };
  resize();
  wake();
  return {
    wake,
    view(angle) {
      spin = angle;
      tilt = rotate = 0;
      redraw();
    },
    reset() {
      spin = -0.13;
      tilt = rotate = 0;
      redraw();
    },
    destroy() {
      cancelAnimationFrame(frame);
      sizeWatch.disconnect();
      watch.disconnect();
      group.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      texture.dispose();
      R.dispose();
      canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
          null;
    },
  };
}
