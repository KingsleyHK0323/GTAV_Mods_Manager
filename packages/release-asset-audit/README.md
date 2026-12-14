# GTAV Mods Manager release asset audit

<!-- OpenAI-Codex_Release & DevOps Manager -->

This offline CLI creates and verifies SHA-256 manifests for GTAV Mods Manager release files. The npm package and GHCR image contain the verifier only. The package is private by default and the publication template is unregistered.

## Local verification

Use Node.js 22 or later with a stable, trusted input directory. From this package directory, run the CLI with a directory of release assets. Supply the manifest from an independent trusted source for verification.

```sh
node bin/gtavmm-release-assets.mjs manifest --directory ./assets
node bin/gtavmm-release-assets.mjs verify --directory ./assets --manifest ./expected.json
```

The first command writes a version 1 JSON manifest to standard output. The second checks the exact set of supported filenames, sizes in bytes and SHA-256 values. A mismatch exits with a nonzero status. The CLI reads subdirectories, ignores files with other extensions and rejects empty assets, symbolic links, unsafe filenames and duplicate names across folders, including case-only duplicates. It supports `.exe`, `.msi`, `.dmg`, `.AppImage`, `.deb`, `.rpm` and `.tar.gz`. The manifest size limit is 4 MiB.

A match establishes consistency with the supplied manifest. Artifact provenance, installer behavior, platform compatibility and signature verification require separate checks.

## Publication controls

[The review template](../../.github/examples/publish-private-release-audit.yml.example) has no registered triggers. Its proposed targets are `@kingsleyhk0323/gtavmm-release-assets` on GitHub Packages and `ghcr.io/kingsleyhk0323/gtavmm-release-assets` on GHCR. This example does not set registry visibility. A maintainer must verify access and visibility for both targets before any publication.

A future activation requires owner approval, code review, a protected `release-package-publishing` environment with required reviewers, and registration of the template in a separate change. The repository variable `GTAVMM_ENABLE_RELEASE_PACKAGE_PUBLISH` and the relevant destination variable `GTAVMM_PUBLISH_NPM` or `GTAVMM_PUBLISH_GHCR` must each be `true`. The npm target additionally requires an approved change to `private: false`. GHCR requires a reviewed Node 24 Alpine digest in `GTAVMM_NODE_ALPINE_DIGEST`, including the `sha256:` prefix.

The example requires a stable published `vMAJOR.MINOR.PATCH` release whose tag matches the package version and resolves to a commit reachable from `Source_Code`. A read-only job stages the CLI and the repository license. Each publisher rechecks the release and tag after environment approval. To suspend future publishing, disable the master variable. If a published version needs to be withdrawn, first pin consumers to the last verified package version or image digest. Registry changes require separate approval.

## License

Copyright Kingsley. [PolyForm Noncommercial License 1.0.0](../../LICENSE). A packaged copy is staged as `LICENSE`.
