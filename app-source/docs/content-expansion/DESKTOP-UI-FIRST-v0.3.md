# JFS-01 — Desktop UI First v0.3

Founder decision: design desktop web independently first. Freeze existing mobile UI; no synchronized CSS changes or mobile redesign in this phase. Supersedes the simultaneous responsive implementation sequence in v0.2, not its content or data requirements.

Desktop candidate: sidebar ~218px, 32px page gutters, pale green plan header, flat white cards, muted charts, right-side calendar. Today, Nutrition, Training, active Session, Insights, Settings, Exercise index/detail, Journal index/detail, Cookbook index/detail. Cookbook retains large editorial imagery, dark green headline and compact category controls. A anatomical exercise GIF direction remains locked. No real data or media in prototype.

Desktop design review target 1280, 1440 and 1920px; no mobile viewport parity requirement in this phase. Future integration must isolate desktop styling with a desktop-only scope/breakpoint; keep mobile styles and interactions unchanged, and verify mobile non-regression separately before release. Do not change shared tokens globally unless proven safe.

Local HTML candidate generated in conversation; static JavaScript syntax check passed. Local Chromium file rendering blocked by administrator policy; no rendered visual QA claimed. Navigation is prototype-only, filters and production functions not integrated. No live changes, no deployment, no database modifications. Preserve PR #71 and existing PR #72 planning branch.
