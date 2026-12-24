// Disposable loopback Supabase-shaped API backed by the real migration chain in PGlite.
// For local integration checks only. No live database, keys, accounts or test hooks in app code.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const root = process.cwd();
const port = Number(process.env.LOCAL_API_PORT || 3208);
const users = {
  owner: { id: '00000000-0000-4000-8000-000000000101', email: 'local-owner@example.test' },
  member: { id: '00000000-0000-4000-8000-000000000102', email: 'local-member@example.test' },
};
const tokenFor = user => Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url') + '.' + Buffer.from(JSON.stringify({ sub: user.id, role: 'authenticated', exp: Math.floor(Date.now()/1000)+86400 })).toString('base64url') + '.local-test-signature';
const sessions = Object.fromEntries(Object.entries(users).map(([role, user]) => [role, {
  access_token: tokenFor(user), refresh_token: 'local-only-refresh', expires_at: Math.floor(Date.now()/1000)+86400, expires_in: 86400, token_type: 'bearer',
  user: { ...user, aud: 'authenticated', role: 'authenticated', email_confirmed_at: '2026-11-14T00:00:00Z', app_metadata: { provider: 'google' }, user_metadata: {}, created_at: '2026-11-14T00:00:00Z' },
}]));
(async () => {
  const db = new PGlite();
  const bootstrap = fs.readFileSync(path.join(root, 'tests/db/harness.ts'), 'utf8').match(/const BOOTSTRAP = `([\s\S]*?)`;/)[1];
  await db.exec(bootstrap);
  await db.exec(fs.readFileSync(path.join(root,"tests/support/storage-bootstrap.sql"),"utf8"));
  for (const file of fs.readdirSync(path.join(root, 'supabase/migrations')).filter(f => f.endsWith('.sql')).sort()) await db.exec(fs.readFileSync(path.join(root, 'supabase/migrations', file), 'utf8'));
  await db.query("insert into private.settings(key,value) values ('owner_email',$1)", [users.owner.email]);
  for (const user of Object.values(users)) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [user.id,user.email]);
  const columns = {};
  for (const row of (await db.query("select table_name, column_name from information_schema.columns where table_schema='public'")).rows) (columns[row.table_name] ??= []).push(row.column_name);
  const send = (res,status,data) => { res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(data)); };
  const server = http.createServer(async (req,res) => {
    if (/^http:\/\/127\.0\.0\.1:\d+$/.test(req.headers.origin || '')) {
      res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
      res.setHeader('Access-Control-Allow-Headers','authorization, apikey, x-client-info, content-type, prefer, range, x-supabase-api-version, accept-profile, content-profile, x-retry-count');
      res.setHeader('Access-Control-Allow-Methods','GET,HEAD,PATCH,POST,DELETE,OPTIONS');
      res.setHeader('Access-Control-Expose-Headers','Content-Range');
    }
    if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
    const chunks=[]; for await(const chunk of req)chunks.push(chunk); const body=Buffer.concat(chunks).toString('utf8');
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    try {
      if(url.pathname==='/__feedback_reset'&&req.method==='POST'){await db.exec('delete from public.messages');return send(res,200,{ok:true});}
      if(url.pathname==='/__feedback_limit'&&req.method==='POST'){await db.exec("insert into public.messages(kind,need) select 'idea','Synthetic limit fixture' from generate_series(1,30)");return send(res,200,{ok:true});}
      if(url.pathname==='/__brief_state')return send(res,200,(await db.query('select reason,needs,budget,timeline,need,name,email from public.messages order by created_at')).rows);
      if(url.pathname==='/__feedback_state')return send(res,200,(await db.query('select kind,need,page_path,name,email from public.messages order by created_at')).rows);
      if (url.pathname === '/__session') {
        const session = sessions[url.searchParams.get('role') || 'owner'];
        if (!session) return send(res,400,{});
        return send(res,200,{ cookie: {name:'sb-127-auth-token',value:'base64-'+Buffer.from(JSON.stringify(session)).toString('base64url')} });
      }
      const session=Object.values(sessions).find(s=>req.headers.authorization==='Bearer '+s.access_token);
      if (url.pathname === '/auth/v1/user') return session ? send(res,200,session.user) : send(res,401,{message:'No local session'});
      if (!url.pathname.startsWith('/rest/v1/')) return send(res,404,{});
      const table=url.pathname.slice('/rest/v1/'.length);
      if (!columns[table]) return send(res,200,[]);
      const rows=await db.transaction(async tx=>{
        await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:session?.user.id || '',role:session?'authenticated':'anon'})]);
        await tx.exec('set local role '+(session?'authenticated':'anon'));
        if (table==='profiles') return (await tx.query('select * from public.profiles where id=$1',[session?.user.id || users.member.id])).rows;
        const where=[],params=[];
        for (const col of columns[table]) {
          const value=url.searchParams.get(col);
          if (value?.startsWith('eq.')) { params.push(value.slice(3));where.push(col+'=$'+params.length); }
        }
        const clause=where.length?' where '+where.join(' and '):'';
        if (table==='messages' && req.method==='POST') {
          const row=JSON.parse(body);const keys=Object.keys(row);if(keys.some(k=>!columns.messages.includes(k)))throw Error('Unknown message field');
          await tx.query('insert into public.messages('+keys.join(',')+') values ('+keys.map((_,i)=>'$'+(i+1)).join(',')+')',keys.map(k=>row[k]));return [];
        }
        if (req.method!=='GET' && req.method!=='HEAD') throw Error('Unsupported local request');
        return (await tx.query('select * from public.'+table+clause,params)).rows;
      });
      if(req.method==='HEAD'){res.writeHead(200,{'Content-Range':`0-${Math.max(0,rows.length-1)}/${rows.length}`});return res.end();}
      const single=(req.headers.accept||'').includes('application/vnd.pgrst.object+json');
      send(res,200,single?(rows[0] || null):rows);
    } catch(error) { send(res,400,{code:error.code || 'XX000',message:error.message,details:null,hint:null}); }
  });
  server.listen(port,'127.0.0.1',()=>console.log(`Disposable local API ready on 127.0.0.1:${port}`));
  for (const signal of ['SIGTERM','SIGINT']) process.on(signal,()=>server.close(()=>db.close().then(()=>process.exit())));
})().catch(error=>{ console.error(error.message);process.exitCode=1; });
