import {it,expect} from 'vitest';
import {freshDb} from './harness';
it('after all migrations Content Drafts is gone and the content tables remain',async()=>{
 const db=await freshDb();
 try{
  const tables=await db.query<{name:string|null}>("select to_regclass(t)::text as name from unnest(array['public.content_changes','public.system_design_questions','public.projects','public.articles','public.guides','public.site_sections']) t");
  expect(tables.rows.map(r=>r.name)).toEqual([null,'system_design_questions','projects','articles','guides','site_sections']);
  const functions=await db.query<{proname:string}>("select proname from pg_proc where proname in ('approve_passloop_quiz_draft','apply_content_change','content_change_site','draft_https','draft_media_url','valid_draft_problem') or proname like 'apply\\_%\\_draft' or proname='apply_draft_photos'");
  expect(functions.rows).toEqual([]);
 }finally{await db.close();}
},30000);
