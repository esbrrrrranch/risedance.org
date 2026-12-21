# RISE

RISE is a two-week dance intensive at Western Washington University in
Bellingham, produced by Inlet Arts. Eleventy builds the site from `src/`.

## Local development

Use Node.js 24 and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the development site](http://localhost:8080/). Eleventy watches the
source and reloads the browser on save. Stop the server with Ctrl+C.

| Command | Purpose | Output |
| --- | --- | --- |
| `pnpm dev` | Develop locally with live reload. | `.preview/` |
| `pnpm dev:public` | Review the public pages at [localhost:8081](http://localhost:8081/). | `dist/` |
| `pnpm build` | Build the public site once. | `dist/` |
| `pnpm test` | Build both variants in a temporary directory and check links, templates, and output isolation. | Temporary files |
| `pnpm format` | Format JavaScript, HTML, and CSS. | Source files |
| `pnpm format:check` | Check formatting without writing files. | Terminal |

A clean checkout shows the same content in both modes. Optional local
preview files in `src/_includes/preview/` are ignored by Git and used only
by `pnpm dev`. Use fictitious details in any demonstration forms.

## Editing

- Edit `src/index.html`, `src/schedule/index.html`, `src/enrollment/index.html`,
  `src/artists/index.html`, or `src/404.html`. Each file starts with page
  metadata and contains the content of its main element.
- The shared layout, navigation, and footer live in `src/_includes/`.
  The header marks the current page using Eleventy’s page URL.
- Edit `src/styles.css` for both themes. The footer switch overrides the
  system theme for 12 hours. The homepage gallery starts paused for visitors
  who prefer reduced motion.
- Use optimized photos in `src/assets/photos/` and credit photographers
  using [the photo credits](images/attribution.json).
- See the [color palette](docs/palette-v2.html) for examples.

## Publishing

[The GitHub Pages workflow](.github/workflows/deploy.yml) checks formatting,
runs tests, builds the public pages, verifies the 404 page, and uploads only
`dist/` on the default branch. The [public preview](https://esbrrrrranch.github.io/risedance.org/)
uses the repository path. Remove the path prefix from the workflow
when switching to a custom domain at launch.
