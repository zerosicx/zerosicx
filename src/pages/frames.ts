type Context = CanvasRenderingContext2D;
const { round, sin, cos } = Math;

// All coordinates are on the original sprite grid, before CSS enlargement.
export function paint(c: Context, still: HTMLCanvasElement, name: string, t: number) {
  c.clearRect(0, 0, still.width, still.height);
  c.drawImage(still, 0, 0);
  function dot(x: number, y: number, colour: string, w = 1, h = 1) {
    c.fillStyle = colour;
    c.fillRect(round(x), round(y), w, h);
  }
  function copy(x: number, y: number, w: number, h: number, dx: number, dy: number) {
    c.drawImage(still, x, y, w, h, x + dx, y + dy, w, h);
  }
  // Taper the displacement back into the anchored rows. The side margins
  // are background pixels, so the moving silhouette leaves no empty edge.
  function sway(x: number, y: number, w: number, h: number, by: number) {
    for (let i = 0; i < h; i++) {
      const dx = round(by * (1 - i / h));
      if (!dx) continue;
      if (name === 'flower') c.clearRect(x, y + i, w, 1);
      copy(x, y + i, w, 1, dx, 0);
    }
  }
  // Scanline masks follow each stripe. Extend the adjacent paving only into
  // the pixels uncovered by the tail, leaving the rest of the path untouched.
  function tail(y: number, tip: number, rows: number[][]) {
    rows.forEach(([x, w], i) => {
      const dx = round(tip * (1 - i / rows.length));
      if (!dx) return;
      const edge = dx > 0 ? x - 1 : x + w;
      for (let j = 1; j <= Math.abs(dx); j++) copy(edge, y + i, 1, 1, Math.sign(dx) * j, 0);
      copy(x, y + i, w, 1, dx, 0);
    });
  }
  function blossom(x: number, y: number, w: number, h: number, delay: number) {
    const step = (t + delay) % 61;
    const dx = [1, 1, 2, 2, 1, 1, 0, -1, -1, 0, 1][step];
    if (dx) sway(x, y, w, h, dx);
  }
  function petal(x: number, y: number, ground: number, drift: number, delay: number, period: number) {
    const age = (t + delay) % period;
    const fall = period - 24;
    if (age > fall + 12) return;
    const f = Math.min(age / fall, 1);
    const px = round(x + drift * f + sin(f * 12) * 6);
    const py = round(y + f * (ground - y) + sin(f * 19) * 2);
    const flip = Math.floor(Math.min(age, fall) / 3) % 4;
    dot(px, py, '#ce638c', 3);
    dot(px + (flip === 2 ? 0 : 1), py - (flip % 2), '#ffa9c3', 2);
    if (flip === 1) dot(px + 2, py - 2, '#ffe1de');
  }
  function light(x: number, y: number, w: number, h: number, offset = 0) {
    const a = round(3 + 2 * sin((t + x) / (4 + offset)) + sin(t / 3 + y));
    dot(x, y, `rgba(255,240,153,${a * 0.065})`, w, h);
  }
  function sparkle(x: number, y: number, delay: number) {
    const age = (t + delay) % 43;
    if (age > 7) return;
    dot(x, y, '#ffefd1');
    if (age > 1 && age < 5) {
      dot(x - 1, y, '#ffe1ab', 3);
      dot(x, y - 1, '#ffe1ab', 1, 3);
    }
  }
  function steam(x: number, y: number, smoke = false) {
    for (let i = 0; i < 3; i++) {
      const age = (t + 9 * i) % 27;
      const dx = round(sin((age + i * 4) / 4) * 2 - age * (smoke ? 0.24 : 0.07));
      const size = smoke ? 2 + Math.floor(age / 8) : 1;
      dot(x + dx, y - age * 0.72, `rgba(255,250,224,${(27 - age) * 0.017})`, size, size + 1);
      dot(x + dx + 1, y - age * 0.72 - 1, '#fff8ed38', size, 1);
    }
  }
  function blink(x: number, y: number, w: number, skin: string) {
    dot(x, y, skin, w, 5);
    dot(x, y + 3, '#4b273e', w - 1);
    dot(x + 1, y + 4, '#f4b4ae', w - 2);
  }
  switch (name) {
    case 'garden': {
      blossom(294, 14, 73, 38, 1);
      blossom(260, 34, 45, 27, 3);
      blossom(350, 44, 47, 29, 0);
      petal(250, 86, 220, -42, 37, 92);
      petal(370, 100, 200, 28, 12, 78);
      petal(344, 86, 191, 12, 62, 77);
      petal(262, 105, 226, -25, 3, 95);
      for (const [i, x, y] of [
        [0, 266, 134],
        [1, 288, 127],
        [2, 357, 134],
        [3, 385, 125],
        [4, 219, 164],
        [5, 411, 164],
      ]) {
        light(x - 3, y - 2, 6, 5, i / 2);
        light(x - 2, y - 3, 4, 7, i / 2);
      }
      for (const [x, y] of [
        [284, 10],
        [402, 22],
        [443, 34],
        [186, 25],
        [467, 10],
      ])
        sparkle(x, y, x);
      for (const [x, y] of [
        [206, 126],
        [239, 165],
        [401, 151],
        [428, 195],
        [342, 226],
      ]) {
        const px = round(x + 9 * sin(t / 13 + x));
        const py = round(y + 6 * cos(t / 9 + y));
        if (sin(t / 5 + x) > -0.5) {
          dot(px - 1, py - 1, '#ffe39133', 3, 3);
          dot(px, py, '#fff2a9');
        }
      }
      steam(257, 196);
      if (t % 37 === 9 || t % 79 === 47) {
        blink(285, 168, 8, '#fadac9');
        blink(301, 168, 9, '#fadac9');
        dot(287, 173, '#f5c4b5', 5);
        dot(303, 173, '#f5c4b5', 4);
      }
      if (t % 33 < 16 && t % 4 < 2) sway(275, 190, 8, 16, -2);
      if (t % 29 < 11) {
        // Raise only the curved stripes of Yuumi’s back, anchored at her paws.
        const back = [
          [352, 359],
          [349, 361],
          [347, 366],
          [345, 368],
          [342, 369],
          [340, 371],
          [340, 373],
          [342, 373],
          [345, 375],
          [347, 376],
          [350, 376],
        ];
        back.forEach(([left, right], row) => copy(left, 206 + row, right - left + 1, 1, 0, -1));
      }
      break;
    }
    case 'branch':
      blossom(176, 6, 47, 25, 0);
      blossom(139, 20, 39, 22, 2);
      blossom(113, 38, 40, 20, 4);
      petal(163, 68, 104, -18, 11, 66);
      petal(213, 26, 98, 12, 52, 81);
      light(192, 63, 10, 12);
      sparkle(186, 34, 3);
      sparkle(138, 71, 20);
      sparkle(233, 76, 9);
      break;
    case 'path': {
      const swish = [1, 2, 3, 3, 2, 1, 0, -1, -2, -3, -2, -1, 0, 1][t % 36];
      if (swish)
        tail(360, swish, [
          [130, 4],
          [130, 4],
          [129, 5],
          [129, 4],
          [128, 5],
          [128, 4],
          [128, 4],
          [128, 4],
          [128, 4],
          [129, 3],
          [129, 5],
        ]);
      break;
    }
    case 'flower':
      sway(0, 0, 22, 28, [0, 1, 2, 1, 0, -1, -1, 0][t % 8]);
      break;
  }
}
