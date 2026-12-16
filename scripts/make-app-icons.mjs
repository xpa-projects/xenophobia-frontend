// Makes everything the installed site shows before a page loads (spec site-pwa), from one logo:
// the app icons in public/app-icons/, the logo inside public/offline.html, and the offline page's
// version in public/sw.js. Run it after changing the logo or offline.html: npm run app:icons
// A sharper logo: replace public/brand/app-icon-source.png (or pass a path), at least 512px wide.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp"; // Comes with Next.

const publicDir = join(dirname(fileURLToPath(import.meta.url)), "../public");
const ownSource = join(publicDir, "brand/app-icon-source.png");
const source = process.argv[2] ?? (existsSync(ownSource) ? ownSource : join(publicDir, "brand/xpa-logo.png"));

/** --xpa-background in globals.css as sRGB, like app/manifest.ts; change them together. */
const BACKGROUND = "#09090b";
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

/** `share`: the logo's width as a share of the icon. 0.58 keeps its corners inside the maskable safe circle (80%). */
const ICONS = [
  { file: "icon-192.png", size: 192, share: 0.94, background: CLEAR },
  { file: "icon-512.png", size: 512, share: 0.94, background: CLEAR },
  { file: "icon-maskable-512.png", size: 512, share: 0.58, background: BACKGROUND },
  { file: "apple-icon-180.png", size: 180, share: 0.66, background: BACKGROUND },
];

const logo = await sharp(source).trim({ background: CLEAR }).png().toBuffer();
const { width } = await sharp(logo).metadata();
if (width < 512) console.warn(`The logo is only ${width}px wide: the 512px icons are enlarged and look soft.`);

async function icon(size, share, background) {
  const box = Math.round(size * share);
  const picture = await sharp(logo).resize(box, box, { fit: "inside" }).toBuffer();
  const canvas = sharp({ create: { width: size, height: size, channels: 4, background } });
  const image = sharp(
    await canvas
      .composite([{ input: picture }])
      .png()
      .toBuffer(),
  );
  // An opaque icon carries no alpha channel at all: iOS would fill transparent pixels with black.
  return (background === CLEAR ? image : image.removeAlpha()).png({ compressionLevel: 9 }).toBuffer();
}

mkdirSync(join(publicDir, "app-icons"), { recursive: true });
for (const { file, size, share, background } of ICONS) {
  writeFileSync(join(publicDir, "app-icons", file), await icon(size, share, background));
}

const offlinePath = join(publicDir, "offline.html");
const inline = (await icon(192, 1, CLEAR)).toString("base64");
const offline = readFileSync(offlinePath, "utf8")
  .replaceAll("\r\n", "\n")
  .replace(/src="data:image\/png;base64,[^"]*"/, `src="data:image/png;base64,${inline}"`);
writeFileSync(offlinePath, offline);

const workerPath = join(publicDir, "sw.js");
const version = createHash("sha256").update(offline).digest("hex").slice(0, 12);
const worker = readFileSync(workerPath, "utf8").replace(/const VERSION = "[^"]*"/, `const VERSION = "${version}"`);
writeFileSync(workerPath, worker);
console.log(`Icons made from ${source}; offline page version ${version}.`);
