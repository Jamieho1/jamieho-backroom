import {beforeAll,afterAll,it,expect} from 'vitest';
import type {PGlite} from '@electric-sql/pglite';
import {freshDb,as,addUser} from './harness';
const user={id:'00000000-0000-4000-8000-000000001701',email:'journey-owner@example.test'},member={id:'00000000-0000-4000-8000-000000001702',email:'journey-member@example.test'};
const owner={role:'authenticated' as const,sub:user.id},item='00000000-0000-4000-8000-000000001703';
let db:PGlite;
beforeAll(async()=>{db=await freshDb();await db.query("insert into private.settings(key,value) values ('owner_email',$1)",[user.email]);await addUser(db,user);await addUser(db,member);await db.query("insert into public.experience_items(id,title,public,show_on_journey) values ($1,'Synthetic stop',true,true)",[item]);});
afterAll(()=>db?.close());
it('journey_photo defaults to empty, is publicly readable on public rows and constrained to media paths',async()=>{
 expect(await as(db,{role:'anon'},q=>q('select journey_photo from public.experience_items where id=$1',[item]))).toEqual([{journey_photo:''}]);
 for(const ok of ['journey-koln3d.jpg','a/b_c-d.webp','x.png','drafts/00000000-0000-4000-8000-000000001705/stop/photo.jpg',''])await as(db,owner,q=>q('update public.experience_items set journey_photo=$1',[ok]));
 for(const bad of ['../x.jpg','https://example.test/x.jpg','x.svg','a b.jpg','/x.jpg',`${'x'.repeat(240)}.jpg`])await expect(as(db,owner,q=>q('update public.experience_items set journey_photo=$1',[bad])),bad).rejects.toThrow(/check/);
});
it('visitors and members cannot change journey_photo; the owner can',async()=>{
 await expect(as(db,{role:'anon'},q=>q("update public.experience_items set journey_photo='x.jpg'"))).rejects.toThrow();
 expect(await as(db,{role:'authenticated',sub:member.id},q=>q("update public.experience_items set journey_photo='x.jpg' returning id"))).toEqual([]);
 expect(await as(db,owner,q=>q("update public.experience_items set journey_photo='x.jpg' returning id"))).toHaveLength(1);
});
