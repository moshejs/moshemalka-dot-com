// Letters the real books: one atlas of every spine, plus each book's size and
// colour, for the living-room shelf. Uses the same drawing code as /study.
import { mkdirSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { chromium } from "playwright";
import sharp from "sharp";

const { outputFiles } = await build({
  stdin: {
    contents: `
      import { getSpineMaps, setTextureFont } from "./components/study/spineTexture";
      import { colorFromString } from "./lib/colorFromString";
      import lib from "./data/library.json";
      const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
      window.go = () => {
        setTextureFont("'EB Garamond', Garamond, 'Iowan Old Style', Georgia, serif");
        const atlas = document.createElement("canvas"); atlas.width = atlas.height = 4096;
        const ctx = atlas.getContext("2d"); ctx.fillStyle = "#3a2a1e"; ctx.fillRect(0, 0, 4096, 4096);
        let x = 0, y = 0; const books = [];
        for (const b of lib.books) {
          const h = hash(b.id), pages = b.pageCount ?? 260 + (h % 200);
          const hard = pages > 420 || h % 3 === 0;
          const t = Math.min(0.062, Math.max(0.021, 0.013 + pages * 0.000062)), tall = 0.205 + (h % 11) * 0.0075;
          const color = b.spineColor ?? colorFromString(b.title);
          const img = getSpineMaps({ id: b.id, title: b.title, author: b.authors[0], color, binding: hard ? "hard" : "paper", width: t, height: tall }).map.image;
          const H = 660, W = Math.round(H * t / tall);
          if (x + W + 4 > 4096) { x = 0; y += H + 4; }
          ctx.drawImage(img, x, y, W, H);
          books.push({ title: b.title, color, hard, t, h: tall, d: 0.145 + ((h >> 5) % 7) * 0.006, uv: [x / 4096, 1 - (y + H) / 4096, (x + W) / 4096, 1 - y / 4096] });
          x += W + 4;
        }
        return { png: atlas.toDataURL("image/png"), books, used: y + 664 };
      };`,
    resolveDir: process.cwd(), loader: "tsx",
  },
  bundle: true, write: false, format: "iife", alias: { "@": process.cwd() },
});
const browser = await chromium.launch();
const page = await browser.newPage();
await page.addScriptTag({ content: outputFiles[0].text });
const { png, books, used } = await page.evaluate(() => window.go());
await browser.close();
const img = Buffer.from(png.split(",")[1], "base64");
mkdirSync(".house-assets/tex", { recursive: true });
await sharp(img).jpeg({ quality: 95 }).toFile(".house-assets/tex/spines.jpg");
await sharp(img).resize(4096, 4096).webp({ quality: 80 }).toFile("public/house/tex/spines.webp");
writeFileSync(".house-assets/books.json", JSON.stringify(books));
console.log(books.length, "spines, atlas used to", used);
