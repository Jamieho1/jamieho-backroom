import {beforeAll,afterAll,it,expect} from 'vitest';
import type {PGlite} from '@electric-sql/pglite';
import {freshDb,as,addUser} from './harness';
const user={id:'00000000-0000-4000-8000-000000000a10',email:'prep-owner@example.test'};
const owner={role:'authenticated' as const,sub:user.id};let db:PGlite;
const cid='00000000-0000-4000-8000-000000000a01',eid='00000000-0000-4000-8000-000000000a02';
beforeAll(async()=>{db=await freshDb();await db.query("insert into private.settings(key,value) values ('owner_email',$1)",[user.email]);await addUser(db,user);
 await db.query("insert into public.companies(id,slug,name,public) values ($1,'prep-company','Prep Company',true)",[cid]);
 await db.query("insert into public.interview_experiences(id,company_id,slug,title,role,published,published_at,prep_links) values ($1,$2,'prep-story','Prep story','Engineer',true,now(),$3)",[eid,cid,JSON.stringify([{kind:'question',ref:'146'},{kind:'note',ref:'full-stack-locking',label:'Locking'}])]);});
afterAll(async()=>{await db?.close();});
const insertLinks=(links:unknown)=>db.query("insert into public.interview_experiences(company_id,slug,title,role,prep_links) values ($1,$2,'T','R',$3)",[cid,'s-'+Math.random().toString(16).slice(2),JSON.stringify(links)]);
it('adds prep_links with an empty default and public readers see only published rows',async()=>{
 await db.query("insert into public.interview_experiences(company_id,slug,title,role) values ($1,'plain','Plain','R')",[cid]);
 expect((await db.query<{prep_links:unknown}>("select prep_links from public.interview_experiences where slug='plain'")).rows[0].prep_links).toEqual([]);
 await as(db,{role:'anon'},async q=>{const rows=await q<{slug:string;prep_links:unknown[]}>('select slug,prep_links from public.interview_experiences order by slug');expect(rows).toEqual([{slug:'prep-story',prep_links:[{kind:'question',ref:'146'},{kind:'note',ref:'full-stack-locking',label:'Locking'}]}]);});
});
it('shape constraint accepts valid ordered links and refuses malformed ones',async()=>{
 await insertLinks([{kind:'behavioral_theme',ref:'conflict'},{kind:'note',ref:'arrays-hashing',label:'Arrays'},{kind:'question',ref:'217'}]);
 for(const bad of [{},'x',[1],[{kind:'other',ref:'a'}],[{kind:'note'}],[{kind:'note',ref:'Bad Ref'}],[{kind:'note',ref:'a',extra:1}],[{kind:'note',ref:'a',label:''}],[{kind:'note',ref:'a',label:' lead'}],[{kind:'note',ref:'a',label:'x'.repeat(81)}],[{kind:'note',ref:'a',label:5}],[{kind:'note',ref:'a'.repeat(81)}],[{kind:'note',ref:5}],Array.from({length:21},(_,i)=>({kind:'note',ref:'n'+i}))])
  await expect(insertLinks(bad),JSON.stringify(bad).slice(0,60)).rejects.toThrow();
 await insertLinks(Array.from({length:20},(_,i)=>({kind:'note',ref:'n'+i,label:'x'.repeat(80)})));
});
