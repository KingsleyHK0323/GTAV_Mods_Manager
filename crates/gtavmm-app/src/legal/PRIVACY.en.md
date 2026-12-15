# Privacy Policy

_Last updated: 2026-12-14 · Review draft_

> Legal review draft. This text has not been approved for publication. Confirm the data-flow descriptions and legal wording before release.

## 1. Scope and summary

GTAV Mods Manager is a Windows desktop application with a command-line interface (CLI). It has no project account system. This source review did not identify a first-party application server or project telemetry. Core mod-management features use files on your device and a local SQLite database. Network requests are made by features you choose, including update and GitHub mod-source lookups and optional AI functions.

This policy describes the reviewed application and CLI. It does not describe independent behavior of Windows, GitHub, an AI provider, your email provider, or software you choose to install.

## 2. Information stored locally

The application stores information used for local operation, including game and tool paths, installed-mod records, installation and removal history, user settings, and recycle-bin records. Settings include choices such as language, theme, backup preferences, and AI provider configuration. The accepted terms version is also stored in local settings. These records are not associated with a project account.

On Windows, the application database is under `%APPDATA%\SpaceSquare\GTAVModsManager\data`. The diagnostic log is under that app-specific data directory at `logs\app.log`. Game files and backups are stored at local paths used or selected by the application. The network features described here do not upload the local database as a whole.

The diagnostic log may contain operation messages, errors, or paths. It rotates by size: when the current log exceeds the configured limit, the application renames it to `app.log.1`, replacing the previous rotated file. A three-day cleanup interval is checked when logging or reading the log occurs. This is not a fixed expiry: an overdue log may remain until a later check. The first cleanup check records a baseline instead of clearing existing contents. The user-triggered Clear Log action removes the current and rotated logs and resets the timer. The application does not automatically send the log.

## 3. Network requests initiated by you

The update check runs when you request it in Settings or the CLI. It makes an unauthenticated request to the public GitHub Releases API for release information. It does not download or install an update or send your game path or mod list. GitHub receives connection metadata such as your IP address.

The mod-source release lookup runs when you request it for a mod whose source is an HTTPS GitHub repository. The request includes the repository owner and name. It does not include the local mod name, notes, install path, files, or credentials, and it displays release metadata without downloading or installing anything. GitHub receives connection metadata such as your IP address.

## 4. Optional AI features

AI is disabled by default. You must enable it and request a feature before an AI request is sent. Supported choices in the reviewed source include Ollama Local, Ollama Cloud, OpenAI, Anthropic, DeepSeek, OpenRouter, Google AI, NVIDIA, and a compatible custom endpoint.

For diagnosis, the desktop app sends the text you enter. The CLI can read a file you specify or text from standard input. Before diagnosis text is sent, the application replaces the current user's home-directory path with `<home>`. This is limited path replacement; other identifying or sensitive text may remain.

For INI/XML translation, selected file text is sent to the configured provider. For DLL translation, extracted candidate strings are sent; the DLL binary itself is not sent. Translation inputs are not de-identified and may contain paths or other sensitive text. Review selected content before sending it.

Requests go directly to the provider or endpoint you choose; the project does not relay AI requests. Ollama Local uses a service at `localhost:11434`; this describes the application's connection, not separate behavior of software you install or run. Cloud providers may process requests outside Taiwan. Their processing location, retention, and other practices vary and were not verified for this review. Review the selected provider's current terms and privacy information. API keys are stored through the operating system credential store rather than in the application database or a plaintext configuration file.

## 5. CLI issue drafts

The CLI can create a pre-filled GitHub Issue draft containing the application version, operating system, and error text. The draft replaces the current home-directory path with `<home>` but may still contain identifying or sensitive details. Creating or printing the URL does not submit an issue. Opening the URL sends its pre-filled title and report text to GitHub to display the draft; an issue is not published unless you review and submit it on GitHub. The desktop application does not automatically submit crash reports.

## 6. Requests about information and control

To privately ask about access to, a copy or export of, correction of, or deletion of information in a message you sent to the project, email `kingsleygithub@outlook.com`. Include only what is reasonably needed to locate the message, such as the sending email address, approximate date, and subject. Do not send passwords, API keys, identity documents, or unnecessary sensitive data.

The application stores local records on your device; the project cannot retrieve them through this application. Use the application's existing controls or your operating system to manage local data. The project can only assess copies of messages it controls. Email providers and GitHub separately control data held by their services; the project cannot delete or manage those service records for you. No response time, message-retention period, or outcome is promised.

## 7. Other service providers and cross-border processing

GitHub, the selected AI provider, and your email provider may process connection or request information in locations outside Taiwan. Their locations, retention practices, and handling may change and were not verified for this review. Refer to each service's current terms and privacy information before using it.

## 8. Age, changes, and contact

The application does not perform age verification. If a future version changes these data flows, this policy must be reviewed and updated before describing the changed behavior as available.

For support, privacy questions, rights reports, or accessibility feedback, email `kingsleygithub@outlook.com`. You may also open a [public GitHub issue](https://github.com/KingsleyHK0323/GTAV_Mods_Manager/issues); do not include private or sensitive information there. These contact routes are not a promise of a response time or a specific result.

<!-- OpenAI-Codex -->
