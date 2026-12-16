# Repository policy and integration examples

<!-- OpenAI-Codex -->

The `.yml.example` files in this directory are inactive. These examples register no workflows and configure no secrets. Activation requires a separate decision by each affected repository, project or package owner.

## Offline policy review

The [governance check](../scripts/governance-policy.mjs) reads a JSON snapshot on standard input. It makes no network requests or settings changes. Its input consists of the following fields.

| Field | Evidence to supply |
| --- | --- |
| `repository` | Repository response with `full_name`, `default_branch` and the two scanning statuses under `security_and_analysis`. |
| `branch` | The `Source_Code` branch response with `name`, `protected` and `commit.sha`. |
| `protection` | Branch protection response for that branch, including the required checks with app IDs, administrator enforcement, force-push and deletion settings, and review requirements. |
| `codeOwners` | The observed base commit SHA in `revision`, the exact [CODEOWNERS](../CODEOWNERS) file in `text`, and verified booleans `ownerHasWriteAccess` and `independentOwnerAvailable`. Use an empty string for a confirmed absent file. Omit fields that could not be checked. |

Use the same repository and revision throughout. The policy checks the strict `build-and-test (windows-latest)` binding to the GitHub Actions app and reports administrator coverage separately. A matching scanning configuration does not prove that a push was intercepted. Owner routing takes effect from the pull request base branch. Code-owner approval can block a sole owner who authored a change. Verify an independent eligible owner before requiring that approval.

The command `node .github/scripts/governance-policy.mjs` exits with 0 for all checks passing, 1 for gaps or unknowns and 2 for a rejected snapshot. The output omits raw inputs. Keep snapshots private and free of credentials. This comparison covers the supplied branch protection settings. Additional rulesets and live enforcement require separate verification.

## Release notifications across repositories

The [registered release workflow](../workflows/release-dispatch.yml) is an owner-only, read-only verifier for the fixed published beta on the current protected `Source_Code` revision. It does not create a signal or contact another repository.

A cross-repository receiver pattern is not configured in this single-repository setup. No receiver repository, polling dependency, release signal or destination credential is part of the active workflow.

The [sender example](release-dispatch.yml.example) and [receiver example](repository-dispatch-receiver.yml.example) are unregistered historical templates only. Enabling any cross-repository flow would require a separate decision and validation in the receiving repository; these examples do not represent an active integration. <!-- OpenAI-Codex -->

## Projects V2

Native Projects workflows can add open issues from the selected repository, set new items to Todo, track linked PRs and set closed items to Done. A closing reference in a PR merged into the default branch closes the linked issue. Moving a card does not need to close the issue.

The [optional adapter](../workflows/community-project-sync.yml) also supports an explicit read-only check of an issue or a merged PR. Its write path requires both `GTAVMM_ENABLE_COMMUNITY_AUTOMATION` and `GTAVMM_ENABLE_PROJECT_SYNC`, a protected project credential, and exact project, field and option identifiers. It checks the live field choices and limits completion to linked closed issues from this repository. Leave the adapter disabled when native rules manage the board.

## Release asset verification tools

The [historical publication example](publish-private-release-audit.yml.example) remains inactive. The [registered workflow](../workflows/publish-release-audit.yml) packages the [offline verifier](../../packages/release-asset-audit/README.md) independently from desktop builds. Manual runs default to a dry run. Keep registry writes restricted to the protected publisher environment.
