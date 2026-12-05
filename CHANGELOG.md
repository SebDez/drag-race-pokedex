# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [9.0.0] - 2026-12-05

### Added

- **Dream Cast** (Cast Generator): compose a 6–10 queen All Stars cast, preview a share card, download/share PNG
- Surprise-me random cast and fun season title pool
- QR code linking back to the app on the share card

### Fixed

- Share cancel no longer shown as an export/CORS failure
- Export waits for portraits to load before capturing PNG
- Multi-select a11y (`aria-pressed`) and load-more retry on Dream Cast
- Stale “cast locked” status after clearing the cast

### Changed

- Dream Cast copy and i18n (EN/FR/ES), including localized nav labels

## [8.0.0] - 2026-12-03

### Added

- App branding as **DRQ — Drag Race Queendex**
- Filter to hide seasons without a tagged winner (Queendex + quiz pool eligibility)
- Background quiz image prefetch during play
- GitHub Actions CI (lint, unit tests, production build)
- Shared focus-trap helpers and broader unit coverage (quiz prefs/play/recap/setup)

### Fixed

- Season franchise filters, unique counts, and quiz quit confirmation a11y
- Multi-crown winners listed under each franchise they won (winners-only + Franchise group)
- Home unit tests missing `ContestantsService` mock (CI)
- Quiz recap image preview now uses the shared lightbox
- Load-more errors and quiz start race conditions

### Changed

- Extracted `ContestantQueryEngine` for filter/sort/group pagination
- Angular runtime patched; package renamed to `drag-race-queendex`

## [7.0.0] - 2026-11-02

### Added

- Quiz mode (setup, play, recap) with animated per-answer feedback and catchphrases
- Full-page image lightbox with hover loupe / zoom
- About page with app/extract versions, welcome story, and feedback form
- Master-detail layout (desktop split-pane, mobile fullscreen modal)
- Franchise logos from local assets
- Contestant detail bio fields (age from DOB, pronouns, gender, ethnicity, places)

### Changed

- Contestants extract updated (`meta`/`queens` payload with DTO mapping and richer queen bios)
- List and quiz thumbnails now use `imageUrl`
- Filters dialog UX and empty states improved
- Quiz setup/play polish
- Contestant detail layout redesigned (larger promo, wiki CTA, full-width season rankings, mobile-friendly)

## [6.0.0] - 2026-10-28

### Added

- Filter dialog focus trap and accessibility polish
- Lazy-loaded card details
- Infinite-scroll hints
- Badge legend
- Pink-gold glam theme

### Changed

- Expand-click performance (mini images + OnPush)

## [5.0.0] - 2026-04-21

### Changed

- App architecture refactor (store / services / providers structure)
- Contestants extract data update

## [4.0.0] - 2026-04-09

### Added

- Image lazy-loading
- Infinite scroll with paginated data

### Changed

- Store, services, and providers rework for performance

## [3.0.0] - 2026-03-12

### Added

- Filters selector
- Search queens by name

### Fixed

- Queen count update when filters change

## [2.0.0] - 2026-03-11

### Added

- Filters block
- Sort by attributes
- Group by franchise and season

### Changed

- View model managed from the store

## [1.0.0] - 2026-03-10

### Added

- Initial project setup
- First contestants grid / table
- Contestant detail display
- Badges
- Country display and mapping
- Table tests
- Linter

[Unreleased]: https://github.com/SebDez/drag-race-pokedex/compare/9.0.0...HEAD
[9.0.0]: https://github.com/SebDez/drag-race-pokedex/compare/8.0.0...9.0.0
[8.0.0]: https://github.com/SebDez/drag-race-pokedex/compare/7.0.0...8.0.0
[7.0.0]: https://github.com/SebDez/drag-race-pokedex/compare/6.0.0...7.0.0
[6.0.0]: https://github.com/SebDez/drag-race-pokedex/compare/5.0.0...6.0.0
[5.0.0]: https://github.com/SebDez/drag-race-pokedex/compare/4.0.0...5.0.0
[4.0.0]: https://github.com/SebDez/drag-race-pokedex/compare/3.0.0...4.0.0
[3.0.0]: https://github.com/SebDez/drag-race-pokedex/compare/2.0.0...3.0.0
[2.0.0]: https://github.com/SebDez/drag-race-pokedex/compare/1.0.0...2.0.0
[1.0.0]: https://github.com/SebDez/drag-race-pokedex/releases/tag/1.0.0
