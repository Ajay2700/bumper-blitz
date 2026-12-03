// The racers are drawn in a shared 100-unit coordinate system, with their boots at zero.
(() => {
  const suits = [
    ['#ffe2f5', '#ff72bd', '#f33585', '#b0165f', '#730e4f', '#fff1a3'],
    ['#cbffff', '#57f1ed', '#0bbbcf', '#137eaf', '#145483', '#ffdc87'],
    ['#fff3ce', '#ffbc65', '#ff8737', '#d74a24', '#902933', '#d9ff98'],
    ['#f4ffd2', '#d6fa6c', '#9fd546', '#57a14c', '#326947', '#fff8cb'],
  ];
  const outline = '#211832';
  const paths = new Map();
  function shape(ctx, d, fill, line = 2.2, edge = outline) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    ctx.fillStyle = fill;
    ctx.fill(path);
    if (line) {
      ctx.lineWidth = line;
      ctx.strokeStyle = edge;
      ctx.stroke(path);
    }
  }
  function gradient(ctx, x1, y1, x2, y2, stops) {
    const result = ctx.createLinearGradient(x1, y1, x2, y2);
    stops.forEach(([position, color]) => result.addColorStop(position, color));
    return result;
  }
  function drawRacer(ctx, x, y, size, variant = 0, time = 0) {
    const id = ((Math.trunc(Number(variant) || 0) % 4) + 4) % 4;
    const [glint, light, main, shade, deep, accent] = suits[id];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 100, size / 100);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Layering the soles and cuffs keeps the pose readable at race scale.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      shape(ctx, 'M4 -20 Q10 -22 15 -18 L17 -8 Q15 -4 6 -5 Z', '#353047');
      shape(ctx, 'M6 -12 Q12 -15 18 -12 Q23 -9 23 -4 Q22 -1 8 -1 Q3 -2 4 -7 Z', shade);
      shape(ctx, 'M7 -11 Q13 -14 18 -11 L19 -9 Q13 -10 7 -8 Z', light, 0);
      shape(ctx, 'M5 -5 Q12 -3 22 -6 L22 -3 Q17 0 7 -1 Z', outline, 0);
      ctx.restore();
    }
    ctx.translate(0, Math.sin(time * 3.2) * 0.65);
    const shell = gradient(ctx, -24, -91, 25, -46, [[0, light], [.43, main], [.82, shade], [1, deep]]);
    const torso = gradient(ctx, -14, -44, 16, -14, [[0, light], [.37, main], [1, deep]]);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      shape(ctx, 'M14 -42 Q21 -44 25 -37 L30 -29 Q32 -24 26 -21 Q21 -19 18 -24 L12 -34 Z', main);
      shape(ctx, 'M22 -32 Q28 -34 31 -29 Q34 -23 30 -20 Q25 -16 21 -21 Q17 -24 19 -28 Z', '#39344b');
      shape(ctx, 'M22 -30 Q26 -33 29 -29 L30 -27 Q26 -29 23 -26 Z', '#69617c', 0);
      ctx.restore();
    }
    shape(ctx, 'M-12 -46 Q-22 -40 -19 -28 L-17 -19 Q-9 -13 5 -14 Q16 -14 19 -21 Q21 -32 16 -41 L10 -46 Z', torso);
    shape(ctx, 'M-16 -24 Q-1 -19 17 -24 L16 -19 Q2 -14 -15 -19 Z', '#302a41', 1.2);
    shape(ctx, 'M-4 -22 L4 -22 L4 -18 L-4 -18 Z', accent, 1);
    shape(ctx, 'M-11 -42 Q-1 -37 11 -42 L12 -37 Q1 -32 -12 -37 Z', '#29253b', 1.2);
    shape(ctx, 'M-5 -33 L2 -33 L0 -30 L5 -30 L-4 -24 L-1 -29 L-6 -29 Z', accent, 0);

    // Helmet silhouettes carry different crests in addition to the four liveries.
    ctx.save();
    ctx.rotate(-0.045);
    if (id === 0) {
      shape(ctx, 'M-27 -77 Q-29 -88 -23 -98 Q-12 -94 -9 -83 Z', shell);
      shape(ctx, 'M10 -83 Q15 -95 24 -97 Q29 -87 26 -77 Z', shell);
      shape(ctx, 'M-24 -87 L-23 -94 L-17 -88 Z M17 -87 L23 -93 L24 -85 Z', glint, 0);
    } else if (id === 1) {
      shape(ctx, 'M-17 -81 Q-16 -92 -3 -98 L-5 -91 Q2 -96 9 -96 L6 -84 Z', shell);
    } else if (id === 2) {
      shape(ctx, 'M-23 -82 L-29 -92 Q-23 -96 -14 -90 L-8 -84 Z M10 -84 Q17 -96 27 -94 Q28 -87 22 -80 Z', shell);
    } else {
      shape(ctx, 'M-10 -84 Q-13 -94 -5 -98 Q2 -94 0 -85 Z M0 -85 Q3 -95 11 -96 Q15 -87 7 -82 Z', shell);
    }
    shape(ctx, 'M-31 -66 C-32 -82 -20 -90 -3 -90 C17 -92 30 -84 32 -69 L32 -59 C30 -46 19 -40 2 -40 C-16 -39 -29 -46 -32 -57 Z', shell, 2.7);
    shape(ctx, 'M-29 -72 Q-26 -86 -9 -88 Q-2 -90 5 -88 Q-15 -87 -21 -77 Z', glint, 0);
    shape(ctx, 'M2 -89 Q9 -90 13 -88 L9 -78 L2 -78 Z', accent, 0);
    shape(ctx, 'M-29 -62 C-29 -72 -18 -77 -7 -77 L11 -78 C24 -79 30 -73 30 -64 C30 -52 20 -47 4 -47 L-7 -47 C-22 -48 -28 -53 -29 -62 Z', deep, 2);
    const glass = gradient(ctx, -10, -76, 6, -47, [[0, '#535278'], [.34, '#333950'], [.75, '#1b243a'], [1, '#2c3048']]);
    shape(ctx, 'M-26 -64 C-25 -72 -16 -74 -5 -74 L12 -75 Q26 -76 27 -65 C27 -55 18 -50 4 -50 L-6 -50 Q-24 -50 -26 -64 Z', glass, 1.5);
    shape(ctx, 'M-23 -66 Q-21 -73 -10 -73 L-2 -73 L-14 -63 Q-20 -61 -23 -63 Z', '#747997', 0);
    shape(ctx, 'M-20 -68 Q-17 -71 -12 -71 L-16 -68 Z', '#c7d7ec', 0);
    shape(ctx, 'M-12 -61 Q-12 -65 -9 -65 Q-6 -65 -6 -62 L-6 -59 Q-6 -56 -9 -56 Q-12 -56 -12 -59 Z M9 -62 Q9 -66 12 -66 Q15 -66 15 -63 L15 -60 Q15 -57 12 -57 Q9 -57 9 -60 Z', '#d4fffc', 0);
    shape(ctx, 'M-20 -48 Q-8 -42 8 -44 Q-7 -39 -19 -45 Z', light, 0);
    ctx.restore();
    ctx.restore();
  }
  globalThis.drawRacer = drawRacer;
})();
