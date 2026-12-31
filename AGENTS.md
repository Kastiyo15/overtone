# MySpace application development conventions

Read STANDARDS.md and the versioned contracts before implementing platform changes. Follow repository-specific rules first and preserve legacy compatibility.
- Keep apps independently deployable at GitHub Pages subpaths; standalone and trusted MySpace iframe modes.
- Use vanilla HTML, CSS and JavaScript by default unless the existing app or an approved task requires something else. Keep feature modules separate. Use pinned, vendored dashboard-core release assets, not floating URLs.
- Preserve the app's visual identity. Reuse semantic tokens, accessible controls, reduced-motion-aware transitions, 0.97 press/entrance scales, origin-aware menus, smooth accordions, and useful status feedback. No gratuitous redesign.
- Keep app-specific data authority and storage namespaces. No localStorage.clear(), destructive migration, direct reads of sibling private stores or cross-app cache deletion. Validate and recover before writing; distinguish save from sync, handle stale tabs and quota errors.
- Do not expose PATs, private records, financial values or credentials in public files or widget/message data. Widgets default off and local only. Validate all input and use exact origin/source/session checks for viewer messages.
- Keep the app manifest capability flags truthful. Do not enable a capability before it is implemented and tested.
- Test with synthetic data, including standalone and embedded modes, small screens, offline/reconnect, backup/restore and malformed input. Rebuild generated files where needed, verify tests, and report limitations and changed files.
- Prefer incremental batches, backwards compatibility and concise handoffs. Never deploy or move live user data without explicit authorisation.
