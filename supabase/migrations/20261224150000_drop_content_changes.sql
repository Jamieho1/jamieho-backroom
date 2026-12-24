-- Content Drafts is retired on both sites: approved content is written directly to its table.
-- Removes the shared review table, its approval trigger and the helpers only that trigger used.
-- No CASCADE: the migration fails if anything else still depends on them. Storage objects are untouched
-- (published photos still live under `drafts/` paths in home-media and project-media).
-- Apply only after both sites are deployed without Content Drafts.
drop table if exists public.content_changes;
drop function if exists public.approve_passloop_quiz_draft(uuid, jsonb, jsonb);
drop function if exists private.apply_content_change();
drop function if exists private.content_change_site(text);
drop function if exists private.apply_draft_photos(uuid, jsonb);
drop function if exists private.apply_about_photo_draft(jsonb);
drop function if exists private.apply_app_draft(jsonb);
drop function if exists private.apply_company_draft(jsonb);
drop function if exists private.apply_experience_draft(jsonb);
drop function if exists private.apply_playbook_draft(jsonb);
drop function if exists private.apply_publishing_draft(jsonb);
drop function if exists private.apply_resume_template_draft(jsonb);
drop function if exists private.apply_system_design_draft(jsonb);
drop function if exists private.draft_https(text);
drop function if exists private.draft_media_url(text, text);
drop function if exists private.valid_draft_problem(integer);
