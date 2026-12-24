import {beforeAll,afterAll,it,expect} from 'vitest';
import type {PGlite} from '@electric-sql/pglite';
import {freshDb,as,addUser} from './harness';
import {JOURNEY_ICONS} from '@/lib/home-content-schema';
const user={id:'00000000-0000-4000-8000-000000001101',email:'home-owner@example.test'},member={id:'00000000-0000-4000-8000-000000001102',email:'home-member@example.test'};
const owner={role:'authenticated' as const,sub:user.id},key='00000000-0000-4000-8000-000000001103',hidden='00000000-0000-4000-8000-000000001104',added='00000000-0000-4000-8000-000000001105';
let db:PGlite;
beforeAll(async()=>{db=await freshDb({storage:true});await db.query("insert into private.settings(key,value) values ('owner_email',$1)",[user.email]);await addUser(db,user);await addUser(db,member);await db.query("insert into public.about_photos(id,path,alt,public) values ($1,'public.png','Public fixture',true),($2,'hidden.png','Hidden fixture',false)",[key,hidden]);await db.query("insert into public.experience_items(id,title,public) values ($1,'Synthetic role',true)",[key]);},30000);
afterAll(()=>db?.close());
it('anonymous and member reads return public photos only and cannot write; owner has full CRUD',async()=>{
 for(const who of [{role:'anon' as const},{role:'authenticated' as const,sub:member.id}]){
  expect(await as(db,who,q=>q('select id from public.about_photos'))).toEqual([{id:key}]);
  await expect(as(db,who,q=>q("insert into public.about_photos(path,alt) values ('x.png','Fixture')"))).rejects.toThrow();
  for(const sql of ["update public.about_photos set caption='Changed' returning id","delete from public.about_photos returning id"]){if(who.role==='anon')await expect(as(db,who,q=>q(sql))).rejects.toThrow();else expect(await as(db,who,q=>q(sql))).toEqual([]);}
  await expect(as(db,who,q=>q("insert into public.experience_items(title,show_on_journey,journey_icon) values ('Fixture',true,'code')"))).rejects.toThrow();
  if(who.role==='authenticated'){expect(await as(db,who,q=>q("update public.experience_items set show_on_journey=true returning id"))).toEqual([]);expect(await as(db,who,q=>q("update public.site_sections set body='Fixture' where key='story' returning key"))).toEqual([]);}
 }
 await as(db,owner,async q=>{expect(await q('select id from public.about_photos')).toHaveLength(2);await q("insert into public.about_photos(id,path,alt) values ($1,'new.png','Fixture')",[added]);expect(await q("update public.about_photos set caption='Edited' where id=$1 returning caption",[added])).toEqual([{caption:'Edited'}]);expect(await q('delete from public.about_photos where id=$1 returning id',[added])).toEqual([{id:added}]);});
});
it('one centre includes hidden photos; icons, paths and story keys are constrained',async()=>{
 await expect(as(db,owner,async q=>{await q('update public.about_photos set centre=true where id=$1',[key]);await q('update public.about_photos set centre=true where id=$1',[hidden]);})).rejects.toThrow(/unique/);
 await expect(as(db,owner,q=>q("update public.experience_items set journey_icon='invalid'"))).rejects.toThrow(/check/);
 for(const icon of JOURNEY_ICONS)await as(db,owner,q=>q('update public.experience_items set journey_icon=$1,show_on_journey=true',[icon]));
 expect((await db.query("select title,body from public.site_sections where key='story'")).rows).toEqual([{title:'My story',body:''}]);
 for(const path of ['../x.png','https://example.test/x.png','x.svg'])await expect(as(db,owner,q=>q('update public.about_photos set path=$1',[path]))).rejects.toThrow(/check/);
});
it('home-media upload policies remain owner only, and live photos under drafts/ paths stay valid',async()=>{
 for(const who of [{role:'anon' as const},{role:'authenticated' as const,sub:member.id}])await expect(as(db,who,q=>q("insert into storage.objects(bucket_id,name,owner_id,metadata) values ('home-media','synthetic.png',$1,'{}')",[who.sub??'']))).rejects.toThrow();
 const path=`drafts/${added}/about/photo.png`;
 await as(db,owner,async q=>{await q("insert into storage.objects(bucket_id,name,owner_id,metadata) values ('home-media',$1,$2,'{}')",[path,user.id]);expect(await q("update public.about_photos set path=$1 where id=$2 returning path",[path,key])).toEqual([{path}]);});
});
