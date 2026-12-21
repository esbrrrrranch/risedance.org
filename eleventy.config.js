import { existsSync } from "node:fs";
import { readdir, rm } from "node:fs/promises";
import path from "node:path";

import { HtmlBasePlugin } from "@11ty/eleventy";

export default (config) => {
  config.addPlugin(HtmlBasePlugin);
  const development = process.env.RISE_PREVIEW === "1";
  const preview = development && existsSync("src/_includes/preview/demo.js");
  const output = development ? ".preview" : "dist";
  const assets = [
    ".nojekyll",
    "assets",
    "slideshow.js",
    "styles.css",
    "theme.js",
  ];
  config.addGlobalData("preview", preview);
  config.addGlobalData("layout", "base.njk");
  config.setNunjucksEnvironmentOptions({
    autoescape: true,
    throwOnUndefined: true,
  });
  for (const asset of assets) {
    config.addPassthroughCopy(`src/${asset}`);
  }
  if (preview) {
    config.addPassthroughCopy({
      "src/_includes/preview/demo.js": "demo.js",
      "src/_includes/preview/*.avif": "assets/photos",
    });
  }

  // Clean obsolete files only after a successful full build.
  config.on(
    "eleventy.after",
    async ({ directories, incremental, outputMode, results }) => {
      if (
        incremental ||
        outputMode !== "fs" ||
        path.resolve(directories.output) !== path.resolve(output)
      )
        return;
      const keep = new Set(
        results.map(({ outputPath }) => path.resolve(outputPath)),
      );
      const files = await readdir("src", { recursive: true });
      for (const file of files) {
        if (assets.includes(file.split(path.sep)[0]))
          keep.add(path.resolve(output, file));
        if (preview && file.startsWith("_includes/preview/")) {
          if (file.endsWith(".avif"))
            keep.add(
              path.resolve(output, "assets/photos", path.basename(file)),
            );
          if (file.endsWith("/demo.js"))
            keep.add(path.resolve(output, "demo.js"));
        }
      }
      const built = await readdir(output, {
        recursive: true,
        withFileTypes: true,
      });
      for (const entry of built) {
        const file = path.resolve(entry.parentPath, entry.name);
        if (entry.isFile() && !keep.has(file)) await rm(file);
      }
    },
  );

  return {
    dir: { input: "src", output },
    htmlTemplateEngine: "njk",
    templateFormats: ["html"],
  };
};
