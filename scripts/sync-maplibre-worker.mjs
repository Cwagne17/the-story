import { copyFile, mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const output = new URL("../public/maplibre/", import.meta.url);
await mkdir(output, { recursive: true });

await Promise.all(["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"].map(async (file) => {
  const source = require.resolve(`maplibre-gl/dist/${file}`);
  const destination = new URL(file, output);
  const [bundled, published] = await Promise.all([
    readFile(source),
    readFile(destination).catch((error) => {
      if (error.code !== "ENOENT") throw error;
      return null;
    }),
  ]);
  if (!published?.equals(bundled)) await copyFile(source, destination);
}));
