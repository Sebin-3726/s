/* SkillBridge AI — Supabase browser backend adapter
 * Use only the Supabase anon/publishable key in the browser. NEVER put service_role here.
 * Include @supabase/supabase-js v2 before this file, then set SUPABASE_URL and SUPABASE_ANON_KEY.
 */
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const sbError = (error) => {
  if (!error) return;
  const e = new Error(error.code || '400');
  e.msg = error.message || 'Request failed';
  throw e;
};
const meProfile = async () => {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== 'AuthSessionMissingError') sbError(authError);
  if (!user) return null;
  const { data, error } = await supabase.from('profiles').select('id,user_id,name,role').eq('id', user.id).single();
  sbError(error);
  return { ...data, email: user.email };
};
const skillWords = (text) => {
  const terms = ['python','html','css','javascript','web development','graphic design','video editing','social media','cooking','mobile repair','tutoring','photography'];
  const value = String(text || '').toLowerCase();
  return terms.filter(term => value.includes(term));
};
const profileWorker = (row, uid) => ({
  id: row.id, name: row.name, desc: row.description, avail: row.available,
  ratings: row.ratings || [], mine: row.owner === uid, owner: row.owner,
  portfolio: row.portfolio || []
});

async function sbApi(path, method='GET', body={}) {
  method = method.toUpperCase();
  const me = await meProfile();
  const uid = me?.id;
  if (path === '/me' && method === 'GET') return { user: me ? {id:me.id,name:me.name,user_id:me.user_id,email:me.email,role:me.role} : null };

  if (path === '/signup' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const user_id = String(body.user_id || '').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Object.assign(new Error('400'),{msg:'Enter a valid email address.'});
    if (String(body.password || '').length < 8) throw Object.assign(new Error('400'),{msg:'Password must contain at least 8 characters.'});
    if (!/^[A-Za-z0-9_]{3,20}$/.test(user_id)) throw Object.assign(new Error('400'),{msg:'User ID must be 3–20 letters, numbers or underscores.'});
    const { data, error } = await supabase.auth.signUp({ email, password: body.password, options:{data:{name:body.name,user_id,role:body.role || 'both'}} });
    sbError(error);
    if (data.user && !data.session) return { user:null, message:'Check your email to confirm your account, then sign in.' };
    return { user: await meProfile() };
  }
  if (path === '/login' && method === 'POST') {
    // Login UI must provide email, not the old local-demo username.
    const loginEmail = String(body.email || '').trim().toLowerCase();
    if (!loginEmail) throw Object.assign(new Error('400'),{msg:'Enter the email address used when creating your account.'});
    const { error } = await supabase.auth.signInWithPassword({ email:loginEmail, password:body.password || '' });
    sbError(error);
    return { user: await meProfile() };
  }
  if (path === '/logout' && method === 'POST') { const {error}=await supabase.auth.signOut(); sbError(error); return {ok:true}; }
  if (path === '/state' && method === 'GET') {
    if (!uid) throw Object.assign(new Error('401'),{msg:'Please sign in.'});
    const [wr,tr,hr,br,mr] = await Promise.all([
      supabase.from('workers').select('*').order('id',{ascending:false}),
      supabase.from('tasks').select('*').order('id',{ascending:false}),
      supabase.from('hires').select('*'),
      supabase.from('bookings').select('*'),
      supabase.from('messages').select('*').order('created_at')
    ]);
    [wr,tr,hr,br,mr].forEach(x=>sbError(x.error));
    return {
      workers:(wr.data||[]).map(x=>profileWorker(x,uid)),
      tasks:(tr.data||[]).map(x=>({id:x.id,title:x.title,desc:x.description,owner:x.owner})),
      hires:(hr.data||[]).map(x=>({id:x.id,t:x.task_id,w:x.worker_id,r:x.rating||0})),
      bookings:(br.data||[]).map(x=>({id:x.id,w:x.worker_id,customer:x.customer_name,slot:x.slot,customer_id:x.customer_id})),
      messages:(mr.data||[]).map(x=>({id:x.id,b:x.booking_id,from:x.sender_role,text:x.text,kind:x.kind,file:x.attachment_url,name:x.attachment_name,lat:x.latitude,lng:x.longitude}))
    };
  }
  if (!uid) throw Object.assign(new Error('401'),{msg:'Please sign in.'});

  // One login account can own many separate service/provider profiles.
  if (path === '/my-profiles' && method === 'GET') {
    const { data, error } = await supabase.from('workers').select('*').eq('owner', uid).order('created_at', { ascending: false });
    sbError(error);
    return (data || []).map(x => profileWorker(x, uid));
  }
  if (path === '/workers' && method === 'GET') {
    const { data, error } = await supabase.from('workers').select('*').eq('owner', uid).order('created_at', { ascending: false });
    sbError(error);
    return (data || []).map(x => profileWorker(x, uid));
  }
  if (path === '/workers' && method === 'POST') {
    const {data,error}=await supabase.from('workers').insert({owner:uid,name:body.name,description:body.desc,available:body.avail!==false}).select('id').single(); sbError(error); return {id:data.id,skills:skillWords(body.desc)};
  }
  let m=path.match(/^\/workers\/(\d+)$/);
  if (m && method === 'PATCH') { const patch={}; if(body.name!==undefined)patch.name=body.name; if(body.desc!==undefined)patch.description=body.desc; if(body.avail!==undefined)patch.available=!!body.avail; const {error}=await supabase.from('workers').update(patch).eq('id',+m[1]).eq('owner',uid);sbError(error);return {ok:true}; }
  if (m && method === 'DELETE') {const {error}=await supabase.from('workers').delete().eq('id',+m[1]).eq('owner',uid);sbError(error);return {ok:true};}
  if (path === '/tasks' && method === 'POST') {const {data,error}=await supabase.from('tasks').insert({owner:uid,title:body.title,description:body.desc}).select('id').single();sbError(error);return {id:data.id,skills:skillWords(body.title+' '+body.desc)};}
  m=path.match(/^\/tasks\/(\d+)$/); if(m&&method==='DELETE'){const {error}=await supabase.from('tasks').delete().eq('id',+m[1]).eq('owner',uid);sbError(error);return {ok:true};}
  m=path.match(/^\/tasks\/(\d+)\/matches$/); if(m&&method==='GET'){
    const {data:t,error:te}=await supabase.from('tasks').select('*').eq('id',+m[1]).single();sbError(te);
    const ts=skillWords(t.title+' '+t.description); const {data:ws,error}=await supabase.from('workers').select('*');sbError(error);
    return (ws||[]).map(w=>{const hit=ts.filter(s=>skillWords(w.description).includes(s));const rating=w.ratings?.length?w.ratings.reduce((a,b)=>a+b,0)/w.ratings.length/5:.6;return {worker_id:w.id,score:+(.6*(ts.length?hit.length/ts.length:0)+.2*rating+.2*(w.available?1:0)).toFixed(3),semantic:0,skill_overlap:ts.length?hit.length/ts.length:0,matched_skills:hit};}).sort((a,b)=>b.score-a.score).slice(0,5);
  }
  if(path==='/hires'&&method==='POST'){const {error}=await supabase.from('hires').upsert({task_id:+body.t,worker_id:+body.w,customer_id:uid},{onConflict:'task_id,worker_id'});sbError(error);return {ok:true};}
  if(path==='/hires/rate'&&method==='POST'){const rating=+body.r;if(rating<1||rating>5)throw Object.assign(new Error('400'),{msg:'Rating must be 1–5.'});const {data,error}=await supabase.from('hires').update({rating}).eq('task_id',+body.t).eq('worker_id',+body.w).select('worker_id').single();sbError(error);const {data:w}=await supabase.from('workers').select('ratings').eq('id',data.worker_id).single();await supabase.from('workers').update({ratings:[...(w?.ratings||[]),rating]}).eq('id',data.worker_id);return {ok:true};}
  if(path==='/portfolio'&&method==='POST'){const {data,error}=await supabase.from('workers').select('portfolio').eq('id',+body.w).eq('owner',uid).single();sbError(error);const items=data.portfolio||[];items.push({id:crypto.randomUUID(),title:body.title,desc:body.desc,link:body.link||''});const {error:ue}=await supabase.from('workers').update({portfolio:items}).eq('id',+body.w).eq('owner',uid);sbError(ue);return {ok:true};}
  m=path.match(/^\/portfolio\/(.+)$/);if(m&&method==='DELETE'){const {data,error}=await supabase.from('workers').select('id,portfolio').eq('owner',uid);sbError(error);for(const w of data||[]){const items=(w.portfolio||[]).filter(p=>String(p.id)!==m[1]);if(items.length!==(w.portfolio||[]).length){const {error:ue}=await supabase.from('workers').update({portfolio:items}).eq('id',w.id);sbError(ue);}}return {ok:true};}
  if(path==='/bookings'&&method==='POST'){const {data,error}=await supabase.from('bookings').insert({worker_id:+body.w,customer_id:uid,customer_name:body.customer,slot:body.slot}).select('id').single();sbError(error);return {id:data.id};}
  if(path==='/messages'&&method==='POST'){
    let attachment_url=null;
    if(body.file){const parts=String(body.file).split(',');const mime=(parts[0].match(/data:(.*?);base64/)||[])[1]||'application/octet-stream';const blob=await (await fetch(body.file)).blob();const ext=mime.split('/')[1]||'bin';const name=`${uid}/${crypto.randomUUID()}.${ext}`;const {error:up}=await supabase.storage.from('skillbridge-files').upload(name,blob,{contentType:mime,upsert:false});sbError(up);const {data:sd}=supabase.storage.from('skillbridge-files').getPublicUrl(name);attachment_url=sd.publicUrl;}
    const {error}=await supabase.from('messages').insert({booking_id:+body.b,sender_id:uid,sender_role:body.from,kind:body.kind||'text',text:body.text||'',attachment_url,attachment_name:body.name||null,latitude:body.lat??null,longitude:body.lng??null});sbError(error);return {ok:true};
  }
  if(path.startsWith('/search?')&&method==='GET'){const p=new URLSearchParams(path.split('?')[1]);const q=(p.get('q')||'').trim();const type=p.get('type');const table=type==='tasks'?'tasks':'workers';const fields=type==='tasks'?'title,description':'name,description';const {data,error}=await supabase.from(table).select('id,'+fields);sbError(error);const ids=(data||[]).filter(x=>(type==='tasks'?x.title+' '+x.description:x.name+' '+x.description).toLowerCase().includes(q.toLowerCase())).map(x=>x.id);return {ids,skills:skillWords(q)};}
  if(path==='/improve'||path==='/portfolio/improve'||path==='/portfolio/summary'||path==='/polish') return {text:String(body.desc||body.text||'').trim(),mode:'basic'};
  throw Object.assign(new Error('501'),{msg:'This backend action is not implemented.'});
}
