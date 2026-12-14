# Repository policy and deferred integrations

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

The [sender](release-dispatch.yml.example) expects an approved destination repository distinct from the source, a trusted owner and an explicit comma-separated allowlist. All three repository variables use the `RELEASE_DISPATCH_` prefix. The suffixes are `DESTINATION_REPOSITORY`, `TRUSTED_DESTINATION_OWNER` and `ALLOWED_DESTINATIONS`. The switch `RELEASE_DISPATCH_ENABLED` defaults to off. The protected `release-dispatch` environment would hold a destination-scoped `GTAVMM_RELEASE_DISPATCH_TOKEN` and require review.

The [receiver](repository-dispatch-receiver.yml.example) belongs in the separate destination under its own review. Its trusted default branch must include the [shared validator](../scripts/release-dispatch/release-dispatch.mjs) at the same repository-relative path. The receiver expects `RELEASE_DISPATCH_RECEIVE_ENABLED`, `RELEASE_DISPATCH_RECEIVER_REPOSITORY`, `RELEASE_DISPATCH_TRUSTED_RECEIVER_OWNER`, `RELEASE_DISPATCH_ALLOWED_RECEIVERS` and the verified numeric `RELEASE_DISPATCH_SENDER_ID` of the configured owner. The sample requires the sender identity to be KingsleyHK0323.

Only the release ref, version and deterministic event ID are accepted. The ID supports duplicate detection but does not authenticate an event. The receiver checks the sender, destination and payload, then logs the validated ID. It performs no release or deployment. Confirm event delivery separately for the identity that actually publishes releases.

## Projects V2

The [project example](community-project-sync.yml.example) uses [community automation](../scripts/community-automation.mjs) on the trusted source branch. It never checks out a contributor branch. Both `GTAVMM_ENABLE_COMMUNITY_AUTOMATION` and `GTAVMM_ENABLE_PROJECT_SYNC` must be explicitly enabled. The template requires the exact project ID, status field ID and name, and distinct option IDs and names for the initial and completed states. The protected `project-sync` environment would require separate approval and a `GTAVMM_PROJECTS_TOKEN` scoped to the selected project.

The helper checks the current issue state and the live field options. A merged pull request qualifies only for linked, closed issues in this repository. Incomplete configuration leaves the sync disabled or blocked. No board or recipient has been selected by these examples.

## Release asset verification tools

The [publication template](publish-private-release-audit.yml.example) for the [release asset verifier](../../packages/release-asset-audit/README.md) is unregistered. It covers the verifier package and container image only. Publication requires separate registry and environment approvals. No release assets are published by these examples.
