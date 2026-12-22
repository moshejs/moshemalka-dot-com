// Draws the living room's and the hall's own surfaces, all invented here:
//   living-print  one sheet: cushion, basket, coir, petals, colours, puzzle cube,
//                 the crown canvas, lamp glass, bamboo, tissue box
//   living-weave  the sofa's heathered grey cloth, which repeats
//   living-leaf   two monstera leaves with cream flecks, tip up
// living_kit.py knows where each part of the sheet is.
import { chromium } from "playwright";
import sharp from "sharp";
const browser = await chromium.launch();
const page = await browser.newPage();
const draw = (fn) => page.evaluate(fn).then((u) => Buffer.from(u.split(",")[1], "base64"));

const print = await draw(() => {
  const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d");
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const inside = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); };
  // the cushion: a white key pattern on grey, eight units a side
  inside(0, 0, 512, 512, () => {
    g.fillStyle = "#77746f"; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#efebe3"; g.lineWidth = 33; g.lineJoin = "miter"; g.lineCap = "butt";
    const L = [[[0, 32], [224, 32], [224, 240]], [[16, 96], [160, 96], [160, 256]], [[16, 160], [96, 160], [96, 256]]];
    const K = [[[16, 32], [224, 32], [224, 224], [32, 224], [32, 96], [160, 96], [160, 160], [80, 160]]];
    [[0, 0, 0, L], [1, 0, 1, K], [0, 1, 3, K], [1, 1, 2, L]].forEach(([i, j, turn, m]) => {
      g.save(); g.translate(i * 256 + 128, j * 256 + 128); g.rotate(turn * Math.PI / 2); g.translate(-128, -128);
      m.forEach((p) => { g.beginPath(); p.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }); g.restore();
    });
    for (let y = 0; y < 512; y += 2) { g.fillStyle = `rgba(${r() > .5 ? "0,0,0" : "255,255,255"},${r() * .09})`; g.fillRect(0, y, 512, 1); }
    for (let x = 0; x < 512; x += 2) { g.fillStyle = `rgba(${r() > .5 ? "0,0,0" : "255,255,255"},${r() * .09})`; g.fillRect(x, 0, 1, 512); }
  });
  // the basket: 32 stakes round, 16 courses, over one and under the next
  inside(512, 0, 512, 256, () => {
    g.fillStyle = "#6b4526"; g.fillRect(0, 0, 512, 256);
    for (let j = 0; j < 16; j++) for (let i = -1; i < 16; i++) {
      const x = i * 32 + (j % 2) * 16, y = j * 16, k = r();
      const m = g.createLinearGradient(x, 0, x + 32, 0); const hue = `${206 + k * 26},${164 + k * 26},${106 + k * 24}`;
      m.addColorStop(0, "rgba(112,72,38,1)"); m.addColorStop(.2, `rgb(${hue})`); m.addColorStop(.8, `rgb(${hue})`); m.addColorStop(1, "rgba(112,72,38,1)");
      g.fillStyle = m; g.beginPath(); g.roundRect(x + 1, y + 2, 31, 12, 5); g.fill();
      g.fillStyle = "rgba(255,240,205,.35)"; g.fillRect(x + 7, y + 4, 18, 2); g.fillStyle = "rgba(90,55,25,.3)"; g.fillRect(x + 6, y + 11, 20, 2);
    }
  });
  // twine wound on a coir pole; length runs across
  inside(512, 256, 512, 128, () => {
    g.fillStyle = "#8f6038"; g.fillRect(0, 0, 512, 128);
    for (let x = -20; x < 532; x += 11) { const k = r(); g.strokeStyle = `rgb(${172 + k * 34},${122 + k * 26},${78 + k * 20})`; g.lineWidth = 8; g.beginPath(); g.moveTo(x, -4); g.lineTo(x + 13, 132); g.stroke(); g.strokeStyle = "rgba(70,40,18,.55)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 5, -4); g.lineTo(x + 18, 132); g.stroke(); }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() > .5 ? "60,34,14" : "226,178,126"},.35)`; g.fillRect(r() * 512, r() * 128, 1 + r() * 5, 1); }
  });
  // an orchid petal, base at the bottom
  inside(0, 512, 256, 256, () => {
    const m = g.createLinearGradient(0, 256, 0, 0); m.addColorStop(0, "#a02a7c"); m.addColorStop(.3, "#c556a4"); m.addColorStop(1, "#dc86c0"); g.fillStyle = m; g.fillRect(0, 0, 256, 256);
    for (let i = -9; i <= 9; i++) { g.strokeStyle = "rgba(142,28,108,.4)"; g.lineWidth = 2; g.beginPath(); g.moveTo(128 + i * 3, 256); g.quadraticCurveTo(128 + i * 16, 130, 128 + i * 15, 10); g.stroke(); }
  });
  // plain colours, 64 px each; the order is SWATCH in living_kit.py
  ["#a8261f", "#191817", "#27516f", "#efe9dd", "#d9a72c", "#7d1a58", "#54683a", "#3a281b", "#8a8c86", "#2f4a24", "#b98a57", "#c9b9a0"].forEach((col, i) => { g.fillStyle = col; g.fillRect(256 + (i % 6) * 64, 512 + Math.floor(i / 6) * 64, 64, 64); });
  // three sides of a puzzle cube
  const st = ["#efece4", "#b3261e", "#1f4f9c", "#e0b421", "#2f7d43", "#d96a1d"];
  for (let f = 0; f < 3; f++) inside(256 + f * 128, 640, 128, 128, () => { g.fillStyle = "#0f0f0f"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 9; i++) { g.fillStyle = st[r() < .5 ? f : Math.floor(r() * 6)]; g.beginPath(); g.roundRect(7 + (i % 3) * 39, 7 + Math.floor(i / 3) * 39, 35, 35, 5); g.fill(); } });
  // a small canvas: a jester's cap on a crown, on red
  inside(736, 512, 288, 384, () => {
    g.fillStyle = "#b3202c"; g.fillRect(0, 0, 288, 384);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() > .5 ? "90,8,16" : "214,60,62"},${r() * .16})`; g.fillRect(r() * 288, r() * 384, 20 + r() * 60, 2 + r() * 3); }
    g.lineJoin = "round"; g.strokeStyle = "#141019"; g.lineWidth = 7;
    const horn = (p, col) => { g.beginPath(); g.moveTo(...p[0]); g.bezierCurveTo(...p[1], ...p[2], ...p[3]); g.bezierCurveTo(...p[4], ...p[5], ...p[6]); g.closePath(); g.fillStyle = col; g.fill(); g.stroke(); };
    horn([[92, 214], [84, 160], [58, 150], [44, 206], [60, 118], [128, 128], [144, 210]], "#22344f");
    horn([[196, 214], [206, 158], [232, 152], [246, 204], [230, 116], [160, 128], [146, 210]], "#22344f");
    horn([[112, 208], [112, 150], [140, 110], [190, 116], [168, 134], [180, 170], [178, 208]], "#344a6b");
    g.fillStyle = "#e2b32f"; [[44, 210], [246, 208], [194, 116]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); });
    g.lineWidth = 7; g.beginPath(); g.moveTo(88, 262); g.lineTo(82, 204); g.lineTo(114, 230); g.lineTo(144, 192); g.lineTo(174, 230); g.lineTo(206, 204); g.lineTo(200, 262); g.quadraticCurveTo(144, 276, 88, 262); g.closePath(); g.fillStyle = "#e2b32f"; g.fill(); g.stroke();
    g.fillStyle = "#f5dc84"; g.fillRect(100, 244, 88, 5);
  });
  // lamp glass: little flowers pressed into red
  inside(0, 768, 256, 256, () => {
    g.fillStyle = "#b01b20"; g.fillRect(0, 0, 256, 256);
    const col = ["#e8483c", "#f3e6d2", "#28519a", "#e8a92e", "#7c0f18", "#d92f3a"];
    for (let i = 0; i < 230; i++) { const x = r() * 256, y = r() * 256, R = 6 + r() * 9; [1, .68, .36].forEach((k) => { g.fillStyle = col[Math.floor(r() * 6)]; g.beginPath(); for (let a = 0; a < 6; a++) g.arc(x + Math.cos(a) * R * k * .45, y + Math.sin(a) * R * k * .45, R * k * .6, 0, 7); g.fill(); }); }
  });
  // split bamboo
  inside(256, 768, 256, 256, () => {
    for (let x = 0; x < 256; x += 12) { const k = r(); g.fillStyle = `rgb(${196 + k * 26},${152 + k * 26},${98 + k * 24})`; g.fillRect(x, 0, 12, 256); g.fillStyle = "rgba(84,52,24,.65)"; g.fillRect(x, 0, 1.6, 256); const n = r() * 256; g.fillStyle = "rgba(110,70,34,.4)"; g.fillRect(x, n, 12, 2); for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(120,80,40,.16)"; g.fillRect(x + 2 + r() * 9, 0, 1, 256); } }
  });
  // the tissue box: green water, lighter toward the bottom
  inside(512, 768, 128, 256, () => {
    const m = g.createLinearGradient(0, 0, 0, 256); m.addColorStop(0, "#2f7d74"); m.addColorStop(.6, "#4f9488"); m.addColorStop(.93, "#74ab9d"); m.addColorStop(1, "#3f7d73"); g.fillStyle = m; g.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(235,246,238,${r() * .3})`; g.lineWidth = 1 + r() * 4; const y = r() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(40, y - 10, 80, y + 10, 128, y - 3); g.stroke(); }
  });
  return c.toDataURL("image/png");
});

const leaf = await draw(() => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d");
  let s = 23; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const ox of [0, 512]) {
    g.save(); g.beginPath(); g.rect(ox, 0, 512, 512); g.clip(); g.translate(ox, 0);
    g.fillStyle = "#2b5527"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() > .5 ? "24,56,26" : "86,132,52"},.09)`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 70, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
    g.lineCap = "round";
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { g.strokeStyle = "rgba(122,158,84,.45)"; g.lineWidth = 3; g.beginPath(); g.moveTo(256, 430 - i * 42); g.quadraticCurveTo(256 + side * 110, 430 - i * 47, 256 + side * 250, 400 - i * 52); g.stroke(); }
    g.strokeStyle = "#a9c476"; g.lineWidth = 8; g.beginPath(); g.moveTo(256, 430); g.lineTo(256, 30); g.stroke();
    // his has cream flecks: a few soft patches, and small ones around them
    for (let i = 0; i < 9; i++) {
      const x = 40 + r() * 432, y = 40 + r() * 400;
      for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(222,224,178,${.3 + r() * .4})`; g.beginPath(); g.ellipse(x + (r() - .5) * 90, y + (r() - .5) * 90, 2 + r() * (k ? 5 : 15), 2 + r() * (k ? 4 : 8), r() * 3, 0, 7); g.fill(); }
    }
    g.restore();
  }
  return c.toDataURL("image/png");
});
const weave = await draw(() => {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d");
  let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "#a39f98"; g.fillRect(0, 0, 512, 512);
  // short threads both ways, light and dark, each drawn again past the edge so it tiles
  for (let i = 0; i < 1.5e4; i++) {
    const x = r() * 512, y = r() * 512, l = 6 + r() ** 2 * 46, up = r() > .5, k = r();
    g.fillStyle = k > .55 ? `rgba(226,221,211,${.12 + r() * .34})` : `rgba(74,71,67,${.1 + r() * .34})`;
    for (const dx of [0, -512]) for (const dy of [0, -512]) up ? g.fillRect(x + dx, y + dy, 1.6, l) : g.fillRect(x + dx, y + dy, l, 1.6);
  }
  return c.toDataURL("image/png");
});
await browser.close();
for (const [n, b] of [["living-print", print], ["living-weave", weave], ["living-leaf", leaf]]) {
  await sharp(b).jpeg({ quality: 95 }).toFile(`.house-assets/tex/${n}.jpg`);
  await sharp(b).webp({ quality: 80 }).toFile(`public/house/tex/${n}.webp`);
}
