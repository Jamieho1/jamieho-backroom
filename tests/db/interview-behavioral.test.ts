import {beforeAll,afterAll,it,expect} from 'vitest';
import type {PGlite} from '@electric-sql/pglite';
import {freshDb,as,addUser} from './harness';
const owner={id:'12200000-0000-4000-8000-000000000101',email:'playbook-owner@example.test'},a={id:'12200000-0000-4000-8000-000000000102',email:'playbook-a@example.test'},b={id:'12200000-0000-4000-8000-000000000103',email:'playbook-b@example.test'};
const who=(id:string)=>({role:'authenticated' as const,sub:id});const shared='12200000-0000-4000-8000-000000000001';let db:PGlite;
beforeAll(async()=>{db=await freshDb();await db.query("insert into private.settings(key,value) values('owner_email',$1)",[owner.email]);for(const u of [owner,a,b]){await addUser(db,u);await db.query("insert into public.interview_behavioral_custom_questions(id,user_id,theme_id,prompt) values ($1,$2,'conflict','Synthetic private question')",[u.id,u.id]);await db.query("insert into public.interview_behavioral_answers(user_id,question_id,situation) values ($1,$2,'Synthetic private situation')",[u.id,shared]);}},30000);
afterAll(async()=>{await db?.close();});
it('seeds exactly nine public themes and 18 questions; guides start empty',async()=>{for(const user of [{role:'anon' as const},who(a.id)])await as(db,user,async q=>{expect(await q('select id from public.interview_behavioral_themes')).toHaveLength(9);expect(await q('select id from public.interview_behavioral_questions')).toHaveLength(18);expect(await q("select id from public.interview_behavioral_questions where sample<>''")).toHaveLength(0);});});
for(const user of [owner,a,b])it(user.email+' CRUD is own-row only, including owner',async()=>{
 const other=user.id===a.id?b:a;
 for(const table of ['interview_behavioral_custom_questions','interview_behavioral_answers']){
 await as(db,who(user.id),async q=>{expect(await q('select user_id from public.'+table)).toEqual([{user_id:user.id}]);expect(await q('update public.'+table+' set user_id=user_id where user_id=$1 returning user_id',[other.id])).toEqual([]);expect(await q('delete from public.'+table+' where user_id=$1 returning user_id',[other.id])).toEqual([]);});
 await expect(as(db,who(user.id),q=>q('update public.'+table+' set user_id=$1 where user_id=$2',[other.id,user.id]))).rejects.toThrow();
 }
 await as(db,who(user.id),async q=>{await q("update public.interview_behavioral_answers set result='Synthetic own result' where user_id=$1",[user.id]);await q("update public.interview_behavioral_custom_questions set prompt='Synthetic own question' where user_id=$1",[user.id]);await q('delete from public.interview_behavioral_answers where user_id=$1',[user.id]);await q('insert into public.interview_behavioral_answers(user_id,question_id,custom) values ($1,$2,true)',[user.id,user.id]);});
 await expect(as(db,who(user.id),q=>q('insert into public.interview_behavioral_answers(user_id,question_id) values($1,$2)',[other.id,shared]))).rejects.toThrow(/row-level security/);
 await expect(as(db,who(user.id),q=>q("insert into public.interview_behavioral_custom_questions(user_id,theme_id,prompt) values($1,'conflict','Synthetic')",[other.id]))).rejects.toThrow(/row-level security/);
});
it('anon cannot CRUD private preparation; members cannot write shared guides',async()=>{
 for(const table of ['interview_behavioral_custom_questions','interview_behavioral_answers'])for(const sql of ['select * from '+table,'update '+table+' set user_id=user_id','delete from '+table])await expect(as(db,{role:'anon'},q=>q(' '+sql.replaceAll(table,'public.'+table)))).rejects.toThrow(/permission denied/);
 await expect(as(db,{role:'anon'},q=>q("insert into public.interview_behavioral_custom_questions(theme_id,prompt) values('conflict','No')"))).rejects.toThrow(/permission denied/);
 await expect(as(db,{role:'anon'},q=>q('insert into public.interview_behavioral_answers(question_id) values ($1)',[shared]))).rejects.toThrow(/permission denied/);
 for(const table of ['interview_behavioral_themes','interview_behavioral_questions'])await as(db,who(a.id),async q=>{expect(await q('delete from public.'+table+' returning id')).toEqual([]);});
 await expect(as(db,who(a.id),q=>q("insert into public.interview_behavioral_questions(theme_id,prompt) values('conflict','No')"))).rejects.toThrow(/row-level security/);
 await as(db,who(owner.id),q=>q("update public.interview_behavioral_questions set sample='Synthetic owner guide' where id=$1",[shared]));
});
it('rejects another user’s custom question, unknown shared question and foreign resume role',async()=>{
 for(const [id,custom,role] of [[b.id,true,null],['12200000-0000-4000-8000-000000009999',false,null],[shared,false,b.id]] as const)await expect(as(db,who(a.id),q=>q('insert into public.interview_behavioral_answers(user_id,question_id,custom,role_id) values ($1,$2,$3,$4) on conflict(user_id,question_id) do update set role_id=excluded.role_id,custom=excluded.custom',[a.id,id,custom,role]))).rejects.toThrow();
 const entry={id:b.id,kind:'role',title:'Synthetic own role',org:'',dates:'',location:'',summary:'',sort:0,bullets:[]};await db.query('insert into public.user_resumes(user_id,content) values ($1,$2)',[a.id,JSON.stringify({entries:[entry]})]);await as(db,who(a.id),q=>q('update public.interview_behavioral_answers set role_id=$1 where user_id=$2',[b.id,a.id]));
 await expect(as(db,who(a.id),q=>q("update public.interview_behavioral_answers set action=$1",['x'.repeat(20001)]))).rejects.toThrow(/limit/);
});
it('owner writes shared guides directly, within the table rules',async()=>{
 await as(db,who(owner.id),async q=>{await q("insert into public.interview_behavioral_themes(id,title,color,sort) values('synthetic','Synthetic','#123456',10)");await q("insert into public.interview_behavioral_questions(id,theme_id,prompt) values($1,'synthetic','Synthetic inserted question')",[b.id]);expect(await q('update public.interview_behavioral_questions set sample=$1 where id=$2 returning id',['Synthetic sample',shared])).toHaveLength(1);});
 for(const [column,value] of [['sample','😀'.repeat(6001)],['theme_id','missing']])await expect(as(db,who(owner.id),q=>q(`update public.interview_behavioral_questions set ${column}=$1 where id=$2`,[value,shared])),column).rejects.toThrow();
});
it('deleting a custom question removes its answer; deleting an account cascades only own preparation',async()=>{await as(db,who(a.id),async q=>{await q('insert into public.interview_behavioral_answers(user_id,question_id,custom) values($1,$2,true)',[a.id,a.id]);await q('delete from public.interview_behavioral_custom_questions where id=$1',[a.id]);expect(await q('select * from public.interview_behavioral_answers where question_id=$1',[a.id])).toEqual([]);});await db.query('delete from auth.users where id=$1',[b.id]);expect((await db.query('select * from public.interview_behavioral_answers where user_id=$1',[b.id])).rows).toEqual([]);});

it('keeps new private helpers outside the API with empty search paths',async()=>{const result=await db.query<{proname:string;proconfig:string[];executable:boolean}>("select proname,proconfig,has_function_privilege('authenticated',oid,'EXECUTE') or has_function_privilege('anon',oid,'EXECUTE') as executable from pg_proc where pronamespace='private'::regnamespace and proname in ('playbook_text','validate_playbook_row','cleanup_playbook_answers')");expect(result.rows).toHaveLength(3);for(const row of result.rows){expect(row.executable).toBe(false);expect(row.proconfig).toEqual(['search_path=\"\"']);}});

