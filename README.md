<!-- OpenAI-Codex -->
<!-- OpenAI-Codex_Responsible: Website -->
<!-- Anthropic-Claude_Code_Responsible: Website -->
# GTAV Mods Manager Website

Version `0.2.0` is the current Astro and Starlight website draft for GTAV Mods Manager. The redesigned bilingual home page, interactive desktop preview, and existing product documentation run within the same Astro site.

> **Visit the website:** [Open the GTAV Mods Manager website](https://kingsleyhk0323.github.io/GTAV_Mods_Manager/)

Copyright © Kingsley.

## What is included

- Traditional Chinese and English documentation, with Starlight search and navigation retained.
- The home page and 404 interface are available in 18 website locales. The lightweight `/demo/` route is a fictional, in-memory product walkthrough; it does not access game or system files, download packages, collect credentials, or make network requests, and its changes reset on reload.
- Separate `/desktop/` and `/en/desktop/` routes embed the React desktop interface from App commit `9d18595b638855102b63222c84c87d5698f33301`. This App preview is available in Traditional Chinese and English, runs in a sandboxed iframe against an in-memory fixture, and does not perform real file, network, credential, or legal-acceptance actions.
- Full product guides and website policy drafts remain available in Traditional Chinese and English; website legal text is a draft for owner review.
- Bilingual product documentation for getting started, mod installation, mod translation, installed mod management, downloads, privacy, supported modes, safety, and licenses, including current mode restrictions and recovery and data-flow limits.
- Light and dark themes, system theme behavior, keyboard-accessible controls, and increased-contrast styles.
- Astro 7.4.7, Starlight 0.42.7, and sitemap 3.7.4 pinned in `package.json` and `package-lock.json`, with `css-what` fixed at 8.1.0 through an npm override.
- GitHub Actions workflow that installs from the lockfile, audits dependencies, builds, and verifies bilingual SEO output. Pull requests also run offline Node tests and an isolated, loopback-only ChromeDriver check; only guarded website-branch events can upload and deploy Pages.

## Versioning

The website uses Semantic Versioning (`MAJOR.MINOR.PATCH`). `MAJOR` marks incompatible changes, `MINOR` adds functionality or content compatibly, and `PATCH` covers backward-compatible fixes. The current version is `0.2.0`.

## Build automation

The workflow in `.github/workflows/site-build.yml` runs `npm ci --ignore-scripts`, a separate `npm audit --audit-level=high`, and `node scripts/build-site.mjs`, followed by pull-request-only offline Node tests, a loopback-only hosted ChromeDriver check, and bilingual SEO and sitemap checks on GitHub-hosted runners. The browser check serves only generated files from `dist/`, rejects non-local requests, and requires a GitHub-hosted Linux pull-request environment. The workflow checks out only the `crates/gtavmm-app` frontend at commit `9d18595b638855102b63222c84c87d5698f33301` with checkout credentials disabled, then installs that crate from its lockfile. Pull requests targeting `GTAV_Mods_Manager_Website` build and verify only. Pages configuration, artifact upload, and deployment require a non-pull-request event on the website branch. The repository Pages source must be set to **GitHub Actions** before any deployment. Dependency resolution is pinned by `package-lock.json`; the `css-what` override is also recorded in the manifest and lockfile.

The documentation-only build needs the website dependencies installed from this site's `package-lock.json`; run `npm run build`. A complete desktop-preview build also needs a checkout of the fixed App commit and the App crate dependencies installed from its own `package-lock.json`. Point `GTAVMM_DESKTOP_APP_ROOT` at that crate directory, set `GTAVMM_REQUIRE_DESKTOP_PREVIEW=1`, and run `node scripts/build-site.mjs`. For example, in PowerShell:

```powershell
$env:GTAVMM_DESKTOP_APP_ROOT = 'D:\path\to\gtavmm-app'
$env:GTAVMM_REQUIRE_DESKTOP_PREVIEW = '1'
node scripts/build-site.mjs
```

The desktop bundle is generated into `dist/desktop/`; neither App source nor generated bundle is added to the website source. Run the offline unit tests separately with `node --test tests/*.test.mjs`. The hosted workflow installs website and pinned App dependencies from their respective lockfiles.

## Search engines

Each localized page has a canonical URL, language alternate links, and page-specific Open Graph and Twitter metadata. The sitemap integration publishes a localized sitemap index. Pages remain indexable by default; the project site is served under `/GTAV_Mods_Manager/`, so this repository does not publish a `robots.txt` file at the domain root.

## Visual assets

The project owner supplied JPG versions of the app icon and social preview. The app icon is copied byte-for-byte to `src/assets/app-icon.jpg` for the Starlight logo and `public/assets/app-icon.jpg` for the browser icon. The social preview is copied to `public/assets/social-preview.jpg` for the home page hero and Open Graph/Twitter metadata. The source image is 1730 × 909 pixels and is used without editing.

## Licenses

- Website source code: [PolyForm Noncommercial License 1.0.0](./LICENSE.md).
- All website content, including text and visual assets such as the supplied app icon and social preview, is licensed under [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International](./LICENSE-CONTENT.md).
- Website copyright: Kingsley.
- The license text comes from the [official PolyForm plain-text license](https://polyformproject.org/licenses/noncommercial/1.0.0.txt) and [official Creative Commons legal code](https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode.txt). A trailing HTML comment identifies the implementation signature without changing the license wording.

These terms make this project source-available under noncommercial licenses.

## Project links

- [GTAV Mods Manager repository](https://github.com/KingsleyHK0323/GTAV_Mods_Manager)
- [Changelog](./Change%20Log.md)
