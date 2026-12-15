# GTAV Mods Manager release asset audit

<!-- OpenAI-Codex_Release & DevOps Manager -->

This offline CLI creates and verifies SHA-256 manifests for GTAV Mods Manager release files. The npm package and GHCR image contain the verifier only. The source manifest is private and registry publication is disabled by default.

## Local verification

Use Node.js 22 or later with a stable, trusted input directory. From this package directory, run the CLI with a directory of release assets. Supply the manifest from an independent trusted source for verification.

```sh
node bin/gtavmm-release-assets.mjs manifest --directory ./assets
node bin/gtavmm-release-assets.mjs verify --directory ./assets --manifest ./expected.json
```

The first command writes a version 1 JSON manifest to standard output. The second checks the exact set of supported filenames, sizes in bytes and SHA-256 values. A mismatch exits with a nonzero status. The CLI reads subdirectories, ignores files with other extensions and rejects empty assets, symbolic links, unsafe filenames and duplicate names across folders, including case-only duplicates. It supports `.exe`, `.msi`, `.dmg`, `.AppImage`, `.deb`, `.rpm` and `.tar.gz`. The manifest size limit is 4 MiB.

A match establishes consistency with the supplied manifest. Artifact provenance, installer behavior, platform compatibility and signature verification require separate checks.

## Publication controls
<!-- OpenAI-Codex_Wiki & Documentation Writer -->

[Release asset audit packages](../../.github/workflows/publish-release-audit.yml) targets only `@kingsleyhk0323/gtavmm-release-assets` on GitHub Packages and `ghcr.io/kingsleyhk0323/gtavmm-release-assets` on GHCR. The [earlier example](../../.github/examples/publish-private-release-audit.yml.example) remains unregistered. The workflow never creates a tag, edits a GitHub Release, builds the desktop application or changes package visibility.

### Verify a revision

Dispatch on `Source_Code` with `expected_sha` set to the complete reviewed lowercase SHA at its current tip. Leave `dry_run` set to `true` to build both candidates on GitHub-hosted infrastructure with read-only repository access. This checks the CLI entry point and records the archive checksums in the job summary. No publication job runs and no build archives are uploaded in this mode.

### Owner-controlled publication

Configure the `release-package-publishing` environment with required reviewers. Check the registry visibility and package access policy independently. The repository's `GITHUB_TOKEN` must be allowed to write packages. No personal token is used.

| Repository variable | Effect |
| --- | --- |
| `GTAVMM_ENABLE_RELEASE_PACKAGE_PUBLISH` | Set to `true` to permit a publishing run. |
| `GTAVMM_PUBLISH_NPM` | Set to `true` to select GitHub Packages. |
| `GTAVMM_PUBLISH_GHCR` | Set to `true` to select GHCR. |
| `GTAVMM_PUBLISH_STABLE_TAGS` | Set to `true` to allow a new stable tag to trigger publishing. |
| `GTAVMM_NODE_ALPINE_DIGEST` | Optional reviewed Node 24 Alpine Linux amd64 SHA-256 digest, including the `sha256:` prefix. The workflow pins a default. |

An approved manual dispatch with `dry_run` set to `false` uses the same reviewed SHA without requiring a tag. The master switch and at least one destination must be enabled. A new stable `vMAJOR.MINOR.PATCH` tag additionally requires the tag switch, must match the tool package version and must resolve to the current `Source_Code` tip. Pre-release, forced, moved and deleted tags cannot authorize publication. Use the manual dry run for testing. Creating a test tag could trigger unrelated desktop release workflows.

Only the temporary package manifest is publishable. The staged package includes the CLI, library, README and license. Registry jobs consume only the current run's archives and verify the publisher's pinned SHA-256 before granting it a token. A reviewed update to `review/publication.mjs` also requires both checksum pins in the workflow to be updated using LF line endings.

The publisher checks for an existing version, rechecks before writing and reads back each new version. If the existing content matches, the publisher skips the write. A mismatch stops publication.

- For **GitHub Packages**, the publisher compares the staged npm archive's SHA-512 with the scoped package's integrity metadata. If the registry omits that field, the publisher hashes the tarball from the same registry.
- For **GHCR**, the publisher hashes the raw `linux/amd64` configuration from `docker save` with SHA-256. It verifies the registry manifest digest and checks the configuration digest, configuration size and layer count. Pin the image by its manifest digest.

The workflow serializes its own runs. Restrict other writers to prevent an external push racing the GHCR tag check. If a destination fails, inspect the job summary and registry before retrying. Disable the master switch to suspend new publications. Consumers can pin a previously verified package version or image digest. Withdrawals and registry policy changes require separate approval.

## License

Copyright Kingsley. [PolyForm Noncommercial License 1.0.0](../../LICENSE). A packaged copy is staged as `LICENSE`.
