# Changelog

## 1.0.0 — INF-2
- Initial versioned, dependency-free shared core.
- Scoped theme tokens and component styling; origin menu, native dialog/sheet, toast/undo and motion helpers.
- Namespaced small stores with explicit failure, compare-before-write and Web Locks helper; no migrations.
- Bounded JSON fetch, backoff, explicit backup selection and preview.
- INF-1 manifest/widget/viewer validation and local opt-in snapshot publisher.
- Examples, demo, source tests, schema checks, CI and pinned vendor output.

Limitations: no real browser verification in this environment if Chromium is unavailable; UI mounting needs testing in INF-3. Full handshake, registry, widget rendering, offline template, IDB data adapter and app-specific sync engines are not implemented here. No existing apps or GitHub repositories modified.
