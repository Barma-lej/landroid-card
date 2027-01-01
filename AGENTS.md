# Landroid Card: notes for AI agents

Custom Lovelace card for Home Assistant. It started as a Worx Landroid card and now supports the standard `lawn_mower` and `vacuum` domains.

## Language
- Talk to the maintainer in Russian.
- Code, commits, changelog, pull requests and issue replies are in English.

## Before you suggest a change
- Read the current code on the `dev` branch first. Do not rely on `master`, older chats or memory.
- Name the exact file and place, and check that the code you want to replace really exists there.
- Do not claim that a Home Assistant translation key, element or service does not exist without checking the Home Assistant source.

## Workflow
1. Branch from `dev` (`feat/...`, `fix/...`).
2. Run `npm test`. It runs lint, tests and the build.
3. Open a pull request into `dev`. Releases go from `dev` to `master`.
4. Use Conventional Commits, for example `feat(stats): add dynamic sensor display`.
5. Add user-visible changes to `CHANGELOG.md`. Versions use CalVer: `YYYY.M.N`.

## Design decisions
- Stay universal. Do not add vendor-specific data structures to the card core. Point users to `shortcuts`, `actions` or the `*_card` options first.
- Read domain constants through the domain maps in `src/constants.js`, not by hard-coding a domain.
- Reuse native Home Assistant elements, styles and translations before writing your own.
- `stats` and `shortcuts` use a list plus detail screen in the editor, like the badges of the Home Assistant heading card.
- `info_card`, `statistics_card`, `battery_card` and `settings_card` stay simple entity lists in accordions, without per-entity name or icon.
- Keep the editor split into files under `src/elements/`. Do not grow `landroid-card-editor.js`.
- Keep old released configs working and migrate them when the user edits the card. Unreleased formats need no migration.
- New UI strings go into every file in `src/translations/`.
