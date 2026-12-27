/** @jest-environment node */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * The helmet art is kept three times (the site's and the admin's public/avatar-helmet/, the backend's
 * assets/avatar-helmet/ for face thumbnails; spec player-identity-display 合成的臉部小圖). Each app checks
 * its pictures against its copy of helmet-art.sha256.json, and, checked out beside the others in the
 * umbrella repo, that the three lists are the same: change the art and the list in all three together.
 */
const APP = path.resolve(__dirname, "../..");
const ART = path.join(APP, "public/avatar-helmet");
const LIST = path.join(APP, "src/test-fixtures/helmet-art.sha256.json");
const COPIES = [
  "../xenophobia-frontend/src/test-fixtures/helmet-art.sha256.json",
  "../xenophobia-admin/src/components/avatar/helmet-art.sha256.json",
  "../xenophobia-backend/test/fixtures/avatar/helmet-art.sha256.json",
].map((file) => path.join(APP, file));

function hashes(dir: string, base = dir): Record<string, string> {
  const result: Record<string, string> = {};
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) Object.assign(result, hashes(file, base));
    else
      result[path.relative(base, file).split(path.sep).join("/")] = createHash("sha256")
        .update(readFileSync(file))
        .digest("hex");
  }
  return result;
}

const listed = JSON.parse(readFileSync(LIST, "utf8")) as Record<string, string>;

describe("helmet art copies", () => {
  it("has exactly the pictures the list names, byte for byte", () => {
    expect(hashes(ART)).toEqual(listed);
  });

  it("lists the same pictures as the other apps' copies", () => {
    for (const copy of COPIES.filter(existsSync)) {
      expect(JSON.parse(readFileSync(copy, "utf8"))).toEqual(listed);
    }
  });
});
