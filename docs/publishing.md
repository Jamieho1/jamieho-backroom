# Publishing content

Jamie approves content in the working conversation; it is then written straight to the content tables. There is no review page or draft preview. The manual editors (/articles/manage, /guides/manage, /content/series/manage, /projects/manage) still work.

1. Read the current row and note its stable ID.
2. Validate the new values against the editor schema (`articleSchema`, `guideSchema`, `seriesSchema`, `projectSchema` in lib/) and the database constraints. `site_sections`, `experience_items`, `experience_bullets` and `about_photos` have no editor: use the database constraints, and for What I build the parser in lib/journey/.
3. Write only the approved fields in one narrow transaction guarded on the old value, so a changed row is not overwritten. Keep row IDs, published flags and unrelated fields.
4. Read the values back, then check the live page.

## When pages refresh

A direct database write triggers no revalidation. `/articles/<slug>` and `/guides/<slug>` render per request, so they change at once. Cached pages rebuild on the first visit after their window, and that visit still gets the old page:

- `/`, `/about`, `/projects`, `/projects/<slug>`: 1 day.
- `/content`, `/content/series`, `/content/series/<slug>`, `/content/guides`: 1 hour.
- `/p/<code>`: 5 minutes.

To refresh sooner, redeploy, or save in an owner editor (which revalidates only its own routes).

Live photos stored under `drafts/` paths in the `home-media` and `project-media` buckets are in use: never delete or move them as leftovers.
