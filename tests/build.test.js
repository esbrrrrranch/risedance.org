import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { promisify } from "node:util";

const execute = promisify(execFile);
const root = path.resolve(import.meta.dirname, "..");
const command = path.join(root, "node_modules/@11ty/eleventy/cmd.cjs");

const files = async (directory) => {
  const entries = await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter(
      (entry) =>
        entry.isFile() && ![".DS_Store", "Thumbs.db"].includes(entry.name),
    )
    .map((entry) =>
      path.relative(directory, path.join(entry.parentPath, entry.name)),
    )
    .sort();
};

test("build preserves routes, renders shared content, and cleans stale output", async (t) => {
  const fixture = await mkdtemp(path.join(os.tmpdir(), "rise-build-"));
  t.after(() => rm(fixture, { force: true, recursive: true }));
  const input = path.join(fixture, "src");
  const output = path.join(fixture, "dist");
  const preview = path.join(fixture, ".preview");
  await cp(path.join(root, "src"), input, { recursive: true });
  const publicFiles = async () =>
    (await files(input)).filter((file) => !file.startsWith("_includes/"));
  await cp(
    path.join(root, "eleventy.config.js"),
    path.join(fixture, "eleventy.config.mjs"),
  );
  await symlink(
    path.join(root, "node_modules"),
    path.join(fixture, "node_modules"),
    "dir",
  );
  const build = (sample = false) =>
    execute(process.execPath, [command, "--config=eleventy.config.mjs"], {
      cwd: fixture,
      env: { ...process.env, RISE_PREVIEW: sample ? "1" : "0" },
    });
  await mkdir(path.join(fixture, "dist"));
  await writeFile(path.join(fixture, "dist/stale.html"), "obsolete page");
  await build();
  assert.deepEqual(await files(output), await publicFiles());
  for (const filename of await publicFiles()) {
    const rendered = await readFile(path.join(output, filename));
    if (!filename.endsWith(".html")) {
      assert.deepEqual(rendered, await readFile(path.join(input, filename)));
      continue;
    }
    const html = rendered.toString();
    assert.doesNotMatch(html, /\{%|\{\{/);
    assert.doesNotMatch(html, /data-demo|demo\.js|class="apply-form"|href="#"/);
    assert.match(html, /class="button enroll"\s+href="\/enrollment\/"/);
    assert.match(html, /class="theme-toggle"/);
    assert.match(html, /<h1>[\s\S]*?[^.\s]<\/h1>/);
    assert.equal((html.match(/<header class="site-header">/g) || []).length, 1);
    assert.equal((html.match(/<footer class="site-footer">/g) || []).length, 1);
  }
  for (const route of ["schedule", "enrollment", "artists", "about"]) {
    const html = await readFile(path.join(output, route, "index.html"), "utf8");
    assert.match(
      html,
      new RegExp(`aria-current="page"[^>]*\\shref="/${route}/"`),
    );
  }
  const missing = await readFile(path.join(output, "404.html"), "utf8");
  assert.doesNotMatch(missing, /aria-current="page"/);
  assert.match(missing, /noindex/);
  await execute(
    process.execPath,
    [command, "--config=eleventy.config.mjs", "--pathprefix=/risedance.org/"],
    {
      cwd: fixture,
      env: { ...process.env, RISE_PREVIEW: "0" },
    },
  );
  for (const file of (await publicFiles()).filter((name) =>
    name.endsWith(".html"),
  )) {
    const html = await readFile(path.join(output, file), "utf8");
    assert.match(html, /href="\/risedance\.org\/enrollment\/"/);
    assert.doesNotMatch(html, /(?:href|src)="\/(?!risedance\.org\/)/);
  }
  await build();
  await build(true);
  const application = await readFile(
    path.join(preview, "enrollment/index.html"),
    "utf8",
  );
  if ((await files(input)).includes("_includes/preview/demo.js")) {
    assert.match(application, /class="apply-form"/);
    assert.match(application, /noindex/);
    assert.match(
      await readFile(path.join(preview, "schedule/index.html"), "utf8"),
      /class="calendar"/,
    );
  } else {
    assert.deepEqual(await files(preview), await files(output));
    assert.equal(
      application,
      await readFile(path.join(output, "enrollment/index.html"), "utf8"),
    );
  }
  for (const directory of [output, preview]) {
    const paths = await files(directory);
    for (const filename of paths.filter((name) => name.endsWith(".html"))) {
      const html = await readFile(path.join(directory, filename), "utf8");
      for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
        const [route, anchor] = url.slice(1).split("#");
        const target =
          !route || route.endsWith("/") ? route + "index.html" : route;
        assert.ok(
          paths.includes(target),
          `${filename} links to missing ${url}`,
        );
        if (anchor) {
          const linked = await readFile(path.join(directory, target), "utf8");
          assert.ok(
            linked.includes(`id="${anchor}"`),
            `missing anchor in ${url}`,
          );
        }
      }
    }
  }
  const header = path.join(input, "_includes/header.html");
  const original = await readFile(header, "utf8");
  await writeFile(header, "{% invalid %}");
  await assert.rejects(build());
  await writeFile(
    header,
    original.replace("Skip to content", "Skip to main content"),
  );
  await rm(path.join(input, "artists/index.html"));
  await build();
  assert.deepEqual(await files(output), await publicFiles());
  assert.match(
    await readFile(path.join(output, "index.html"), "utf8"),
    /Skip to main content/,
  );
});
