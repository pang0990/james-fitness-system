# JFS-01M Mobile Production RC01 — 2026-12-03
Status: partial React integration candidate. NO-GO. No deployment.
Baseline: main; PR #71 and #73 both open/draft and not merged at start; #73 head a09dc68538581cc8da2d724291327c7a1429b6c9. Independent branch; no merge or rebase of desktop candidate. Read the supplied V0.4 HTML/spec/QA; original prototype 140 viewport checks and five scenarios are not production evidence.
## Implemented
- mobile-v04.css imported after existing global CSS via root layout; styles scoped to authenticated app data-mobile-design=v04 and <=1023px, with 12px narrow gutter, 12px cards, 10px gap, 16px input font, safe-area bottom dock, 44px primary touch targets, compact training workspace tabs and dark workout active card. No desktop token changes. Mobile-only summary/quick actions hidden on desktop.
- Today summary uses existing mealTotals, resolveDay, waterTotal and latest visibleMeasurements; unknown weight displays dash; quick actions reuse existing food, water and recovery/weight dialogs. No new demo state. Nutrition uses existing nutrition dashboard and meal logger. Training/Workout/Insights/Settings existing components receive mobile scoped styles. Existing state and save paths retained.
- Explore authenticated static route links to existing exercise library, knowledge and recipe routes. Five tabs with exactly one active for main/content routes; workout bottom nav remains hidden. Existing Journal navigation label retained for compatibility; content index is not yet a public editorial site.
## V0.4 screen mapping (35 views, not 35 distinct URLs)
| View | Existing route / state | RC01 status |
|---|---|---|
| Today | today | new metrics/quick actions + CSS |
| Nutrition | nutrition | CSS / existing controls |
| Training | training | CSS / existing controls |
| Workout | training/session | CSS / existing controls |
| Insights | progress | CSS / existing controls |
| Plans | training/plan | existing route |
| Plan edit | training/plan/edit alias | existing editor |
| Calendar | training/calendar | existing route |
| Warmup | training/warmups / session | existing route/state |
| Advanced sets | training/session | existing Training Core |
| History | training/history | existing route |
| History detail | training/history/session?id=... | existing route |
| Body | progress/body | existing route |
| Recovery | progress/recovery | existing route |
| Weekly | progress/check-in | existing route |
| Nutrition trend | progress/nutrition | existing route |
| Training trend | progress/training | existing route |
| Recovery trend | progress/recovery | existing metric details |
| Goals | settings/nutrition | existing route |
| Custom food | nutrition/foods | existing route |
| Settings | settings | CSS / existing controls |
| Account | settings/account | existing route |
| Backup | settings/data | existing route |
| Explore | explore | new route + links |
| Library | training/exercises | existing route |
| Exercise detail | training/exercises/detail?id=... | existing route |
| Journal | knowledge | existing route |
| Article | knowledge/<existing slug> | existing route |
| Cookbook | nutrition/recipes | existing route |
| Recipe detail | nutrition/recipes/detail | existing route |
| Login | public BrandHome / OAuth | existing; no mobile-specific redesign yet |
| Onboarding | onboarding/basic and existing wizard | existing; no redesign yet |
| Preferences | settings/general, training, nutrition | existing routes; no new persistence |
| Onboarding goals | onboarding/goal | existing wizard |
| Onboarding review | onboarding/result | existing wizard |
Existing route/state mapping does not mean screen parity or functionality passed. Food search/portion/finish dialogs remain existing components; verify against V0.4 later. All training/advanced-set semantics, history immutability, nutrition historical goals, preferences and onboarding require real regression evidence; no replacement of Training Core, Store, Auth, Supabase.
## Verification
Local git ls-remote failed DNS; local production build and Chromium/WebKit not run. New mobile-v04.spec.ts covers six routes at 320/360/390/430/768/1024/1440 and Explore navigation, scoped style visibility, no horizontal overflow, page errors, screenshots. Existing authenticated fixture uses unsigned synthetic identity and blocks Supabase requests. CI must actually execute new test file; not claim pass from test creation. Desktop PR #73 separate, combined integration conflicts / baseline parity not verified. In particular common fitness-app, navigation and Today component overlap; reconcile explicitly on integration branch before merging. Preserve old mobile and desktop history.
## Assets
Library search returned preview anatomy charts and cookbook trial sheets, not verified independent GIFs/photos + approval manifest or article packages. No new media/content imported, no fake nutrition or teaching. Retain existing IDs, published content and private access. Need content deliverables and QA manifest.
## Physical iPhone gate
Open candidate build using Safari and installed PWA, use isolated account: Google OAuth return, 320-430 layout / safe area and orientation, keyboard/scroll of meal amount and workout set fields, finish/rest/advanced sets, reopen history, edit plan while past session unchanged, nutrition goal and date consistency, sync conflict and offline reconnect, account isolation, export/backup, VoiceOver and reduced motion. Never use production personal account as destructive test. Physical device not available; NOT RUN. Do not deploy until authorized.
## Safety
No database migrations, data deletion, main or existing PR edits, merge or deployment. No paid services used. Next: CI results, full rendered screenshot comparisons, core functional QA, remaining subpage redesign, asset manifest intake, combined desktop/mobile verification and approval.
