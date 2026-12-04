# JFS — Unified Desktop & Mobile Production RC01
Date: 2026-12-03. Status: draft candidate; NO-GO until candidate verification and approval.
## Baseline and scope
Desktop PR #73 (a09dc68538581cc8da2d724291327c7a1429b6c9) and Mobile PR #74 (c88a4648a799215d5b6eb4038d01770d938a3982), both based on 2c9f03bf00d7fbee9b48a9dc417f65cf91e247ad, each had six successful workflow runs before integration. These are separate-branch results, not evidence for this candidate. Retain both original PRs and PR #71. New branch starts at desktop head and carries mobile changes; no merge to main.
## Reconciliation
- fitness-app.tsx: retain desktop class and mobile data attribute, Explore route dispatch and path-aware bottom navigation.
- today-minimal-v3.tsx: retain both sets of responsive presentation components and desktop trends, using the existing shared Store, selectors and save handlers.
- app-navigation.tsx: retain desktop content shortcuts and mobile five-tab navigation.
- Existing desktop CSS entry and mobile CSS entry both retained, with mutually exclusive >=1024px and <=1023px breakpoint rules. No new HTML prototype.
- All other mobile changes carried over; no changes to Training Core, Auth, Store, database migrations or Supabase settings. No approved content assets added in this batch.
## Verification
Retain both candidates' existing Playwright suites. Add unified regression at 390,1023,1024,1440 and back to 390px: add water via existing Today handler, ensure the same value in both presentations, verify mutually exclusive navigation/summary visibility, no horizontal overflow. Synthetic account fixture only; no real OAuth/cloud sync claim. Candidate CI, actual visual screenshot comparison, full subpage parity, physical iPhone Safari and true cross-device sync remain unverified until evidence available. The new test must actually pass; no PASS based solely on code creation.
## Release gates
P0: candidate TypeScript, unit, static build, Chromium and WebKit regression; inspect generated screenshots; resolve failures. P0: complete remaining core page and 35-view fidelity review against V0.6/V0.4; training, nutrition, history, account/backup workflows; no unrelated feature expansion. P1: approved JFS-02/03/04 independent content assets with manifest and QA. P1: physical iPhone safe-area, keyboard, scroll, touch, accessibility, offline and actual authenticated sync. Separately evaluate PR #71; no implicit integration. No merge/deploy before explicit release approval.
## Safeguards
One website, one shared account/data model; independent desktop/mobile presentations only. No production DB change, user data deletion, reset, paid service, or main branch modification. Keep original PRs and Git history.
