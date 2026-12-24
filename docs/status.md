# Current state

## Implementation

- Every page is navy; the opening artwork follows the visitor's computer clock (day 07:00–19:00); the home Creator section is light.
- Content hub (H1–H5): owner editors, /content, series and free-guide pages, the post page and `/p/<code>` short links. See [architecture.md](architecture.md).
- PassLoop lives in its own repo; this site links and redirects to it.
- Content Drafts and /manage/review are removed: approved content is published directly ([publishing.md](publishing.md)). Cached pages now pick up a direct database write on their revalidation window, not at once.

## Database and deployment

- `20261224150000_drop_content_changes.sql` is **prepared, NOT applied**; apply after both sites are deployed. An identical copy is in the PassLoop repo.
- `20261125100000_content_hub.sql` is applied live (remote 20261125130615).
- Earlier local migrations (S1–S3, C4, SQL, notes visuals) are recorded as not applied and belong to PassLoop's sequence; check the live catalogue when unsure.
- Nothing from this removal is pushed or deployed.

## Checks (2026-12-24)

`tsc`, `next build`, assert-static, Vitest (640 tests) and the Playwright suite (232 passed, 36 skipped by design) pass; the loopback contact and feedback specs pass (13, 1 skipped). Nothing was run against the live database.
