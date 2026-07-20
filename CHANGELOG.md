# Changelog

All notable changes to **nexdev_elevators** are documented here. The top entry is
what gets published to the GitHub release and the Discord announcement, so keep it
curated. Format follows [Keep a Changelog](https://keepachangelog.com/) and this
project adheres to [Semantic Versioning](https://semver.org/).

> How releases work: bump `version` in `fxmanifest.lua`, add a matching
> `## vX.Y.Z` section at the top of this file, then push to `main`. The release
> workflow tags the version, pulls these notes via `detect-version-bump.mjs`
> (`curatedNotes()`), and posts them to Discord. With no matching section it falls
> back to auto-generated notes parsed from commit messages.

## v1.0.4

Full localization support — the inline English-only text table is gone.

### Added
- JSON locale system: `locales/en.json` + `locales/es.json` (76 strings) with automatic English fallback for missing keys
- Complete Spanish translation out of the box
- The elevator panel and admin panel UI receive the locale from the script, so the entire interface renders in the configured language

### Changed
- **Config migration:** `Config.Locale` is no longer a table of strings — it is now the language code (e.g. `'en'`). If you customized text in the old `Config.Locale` table, move your wording into `locales/en.json` (the keys are the same). To add a language, copy `locales/en.json`, translate the values, and set `Config.Locale` to its code
- The two FontAwesome icon names moved from the old text table to the new `Config.Icons` table

## v1.0.3

Baseline changelog entry for the current shipped release.
Premium elevator system with a custom UI — multi-framework.

_Curated, per-version notes are tracked here from this release onward — add a new
`## vX.Y.Z` section above this one on each version bump._
