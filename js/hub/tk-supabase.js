'use strict';
// Round 8.4 (8.5: A1 · A2 · H1 of the Round 8.4 independent review) · DRAFT connection of the TK Life page to the school's
// EXISTING Supabase project and Auth (the same sign-in, accounts and session every department site already shares on
// student69-debug.github.io). Never run against the real project yet: unit-tested with a fake client (auth84 / auth85).
// Same interface as tk-sandbox.js, so app.js does not change.
// Use: the page that already owns the client (created with the site's own config and auth storage: Student Life's authStorage
// keeps the session in localStorage when "remember me" is on, sessionStorage when it is off) does
//   window.TK = TKSupabase(sb, { scope: 'local', counts });   // before app.js runs
//   counts (optional) = the page's own function that reads hub_my_counts() (TK Life's js/app.js fetchCounts): the version
//   check then uses that SAME request instead of a second one (H1). Without it, concurrent checks still share one request.
// No new sign-in: TK.signIn is null. Nothing here reads browser storage: the session always comes from the client itself.
// Every request pins {account, session} BEFORE it is sent and checks them again AFTER the answer, reads included (A1): an
// answer from a session that is no longer in is never used. "Cannot tell" (getSession error, throw or no answer in time) is
// never taken as "nobody signed in" (A2). The page is told at once when the session really changes (onSession).
(()=>{
  const claims=t=>{try{return JSON.parse(atob(String(t).split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch{return null}};
  // the session id the server sees = the session_id claim of the access token (helps tell sessions apart; the server is the judge)
  const UNK=Object.freeze({unknown:true});   // the client could not tell (error / throw / no answer in time / damaged session)
  // Round 8.6 (R3): only session === null is "nobody". A session without a token, a session id, a user, or whose user.id
  // differs from the token subject is damaged = UNK (never "signed out", never used)
  // Round 8.7 (P2): ids and the access token have DIFFERENT rules. An id (account / session) = 1–200 of A–Z a–z 0–9 _ -
  // (no blank, no space); the account id must be in BOTH user.id and the token subject and they must be equal. The token =
  // three base64url parts (header.payload.signature) up to 16 KB: long tokens (custom claims) are fine. The SDK still owns
  // the sign-in; this only refuses a session it cannot read. The token itself is never logged or stored here.
  const ID=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(v);
  const TOKEN=v=>typeof v==='string'&&v.length<=16384&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(v);   // 8.8: the signature part may not be empty (never verified here: SDK / server)
  const who=s=>{if(s===null)return null;if(!s||typeof s!=='object'||!TOKEN(s.access_token))return UNK;
    const c=claims(s.access_token),uid=s.user?.id,sub=c?.sub,sid=c?.session_id;
    if(!ID(uid)||!ID(sub)||uid!==sub||!ID(sid))return UNK;return {uid,sid}};
  const same=(a,b)=>!!a&&!!b&&a!==UNK&&b!==UNK&&a.uid===b.uid&&a.sid===b.sid;
  // RC: the registry writes a manager page may send, with their exact argument names (hub_registry_draft.sql v1.2.6 +
  // hub_registry_v130_additions.sql). Anything not listed here cannot be sent. hub_prefs_save (old full list) is left out on purpose.
  const WRITES={draft:['hub_app_draft','p_id p_settings p_reason p_expected p_audience'],publish:['hub_app_publish','p_id p_reason p_expected'],
    unpublish:['hub_app_unpublish','p_id p_reason p_expected'],restore:['hub_app_restore','p_log_id p_reason p_expected'],legacy_confirm:['hub_app_confirm','p_id p_reason p_expected'],
    suspend:['hub_app_suspend','p_id p_on p_reason p_expected'],sync:['hub_app_sync_snapshot','p_dept p_snapshot p_digest p_channel p_expected p_remove p_reason'],
    import_legacy:['hub_app_import_legacy','p_dept p_items'],hold_confirm:['hub_hold_confirm','p_ids p_note'],dept_save:['hub_dept_save','p'],
    dept_admin:['hub_dept_admin_set','p_dept p_user p_on p_reason'],
    // v1.4.0 drafts: many menus in one request · one confirmation decision
    bulk:['hub_app_bulk','p_action p_items p_reason'],kill:['hub_rollout_kill',''],topic:['hub_confirm_act','p_id p_rev p_digest p_srev p_key p_action p_reason'],
    // v1.5.0 draft: read the department's own file · put the earlier list back · save stale menus again
    ask:['hub_source_ask','p_dept'],take:['hub_source_take','p_dept'],source_undo:['hub_source_undo','p_dept p_last p_reason'],renew:['hub_app_renew','p_items p_reason'],
    // v1.6.0 draft (B2): who is responsible for a department
    delegate:['hub_delegation_set','p_dept p_user p_side p_scopes p_starts p_ends p_reason'],delegate_end:['hub_delegation_end','p_id p_reason'],mode:['hub_dept_mode_set','p_dept p_mode p_reason'],
    // v1.8.0 draft (one approver): one press on / off · back to a line of the history · requests
    place:['hub_menu_set','p_items p_reason'],menu:['hub_menu_save','p_id p_expected p p_reason'],own:['hub_group_confirm','p_id p_groups p_reason p_expected'],switch:['hub_app_switch','p_id p_on p_groups p_home p_reason p_expected'],back:['hub_app_back','p_log_id p_reason p_expected'],
    request:['hub_request_put','p_id p_on p_groups p_reason p_expected'],decide:['hub_request_decide','p_id p_ok p_reason p_expected'],withdraw:['hub_request_withdraw','p_id'],
    // v2.3.0: the owner's watch page
    watch_act:['hub_watch_act','p_action']};
  const READS={managed:['hub_managed_departments',''],apps:['hub_dept_apps','p_dept'],app:['hub_app_get','p_id'],diff:['hub_source_diff','p_dept'],meta:['hub_source_meta','p_dept'],
    log:['hub_app_log_list','p_dept p_before p_limit p_app'],preview:['hub_preview','p_dept p_group p_id p_settings p_at p_many'],holds:['hub_hold_list','p_dept'],
    past:['hub_source_past','p_dept'],topics:['hub_confirm_list',''],topic_log:['hub_confirm_log_list','p_dept p_before p_topic'],
    summary:['hub_central_summary',''],people:['hub_delegation_list','p_dept'],staff:['hub_staff_find','p_text p_central'],preview_all:['hub_preview_all','p_group p_role'],requests:['hub_request_list',''],watch:['hub_watch_get','']};
  const EPOCH=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  // the epoch goes with THIS request only: the builder's own headers are copied first, the client's shared headers are never
  // changed. A client version that offers neither way = no write is sent (null).
  function withEpoch(q,e){
    try{
      if(typeof q?.setHeader==='function')return q.setHeader('x-tklife-epoch',e)||q;
      const h=q?.headers;if(!h||typeof h!=='object')return null;
      if(typeof h.set==='function'){const c=new h.constructor(h);c.set('x-tklife-epoch',e);q.headers=c}else q.headers={...h,'x-tklife-epoch':e};
      return q;
    }catch{return null}
  }
  // leave = the page's one way out (js/app.js): when given, TK.signOut uses it (device row first, then the session)
  // writes = the release allows registry writes at all (the database decides again on every write)
  window.TKSupabase=function(sb,{scope='local',counts=null,leave=null,writes=false,pinTimeout=8000,waitTimeout=10000,flightTimeout=15000}={}){
    let cur,known;   // cur: undefined = unknown · null = nobody · {uid, sid}. known = the last state the client really told
    const subs=new Set();
    // a real change of account or session (not a token refresh of the same session) is told to the page at once
    const tell=v=>{for(const f of subs)try{f(v)}catch{}};
    // a damaged session: the page is told once ("cannot verify" = false), nothing is known until a good answer comes again
    const bad=()=>{if(known!==undefined&&known!==UNK)tell(false);known=UNK;cur=undefined;return UNK};
    const note=s=>{if(s===UNK)return bad();if(known!==undefined&&known!==UNK&&!(s===null&&known===null)&&!same(s,known))tell(s?.sid??null);known=s;cur=s;return s};
    // sign-in / sign-out / token refresh in this tab, and (auth-js broadcast) in other tabs sharing the same storage
    sb.auth.onAuthStateChange((_e,s)=>{note(who(s))});
    const pin=async()=>{
      let res,to;
      try{res=await Promise.race([sb.auth.getSession(),new Promise(r=>{to=setTimeout(()=>r(UNK),pinTimeout)})])}catch{res=UNK}
      finally{clearTimeout(to)}
      if(res===UNK||res?.error){cur=undefined;return UNK}
      // a successful answer must SAY session (null or an object): {data:{}} / {} / no data = cannot tell
      if(!res||typeof res!=='object'||!res.data||typeof res.data!=='object'||!('session' in res.data))return bad();
      return note(who(res.data.session));
    };
    const ready=pin();
    // PostgREST / Auth answer → the HTTP-like status app.js understands; HTTP status kept when the client gives one
    const status=(e,st)=>e.code==='42501'?403:e.code==='PT409'?409:e.code==='PGRST301'||/jwt/i.test(e.message||'')?401:
      e.code==='PGRST202'?404:st>=400?st:400;
    const detail=e=>{try{const d=JSON.parse(e.details||'null');return d&&typeof d==='object'&&!Array.isArray(d)?d:{}}catch{return {}}};
    const net=m=>Object.assign(Error(m),{net:true});
    async function rpc(fn,args,signal,epoch){
      let q=sb.rpc(fn,args);if(epoch){q=withEpoch(q,epoch);if(!q)return noHeader}
      const {data,error,status:st}=await(signal&&q.abortSignal?q.abortSignal(signal):q);
      if(error){
        if(error.name==='AbortError'||!st||/fetch|network/i.test(error.message||''))throw net(error.message||'เชื่อมต่อไม่ได้');
        return {status:status(error,st),ok:false,j:{...detail(error),message:error.message}}}
      return {status:200,ok:true,j:data};
    }
    const gone={status:401,ok:false,j:{message:'ยังไม่ได้เข้าสู่ระบบ'}};
    const changed={status:409,ok:false,j:{reason:'session',message:'รอบการเข้าสู่ระบบเปลี่ยนระหว่างรอ ไม่ได้ใช้ผลนี้'}};
    const notMine={status:409,ok:false,j:{reason:'owner',message:'ผลที่ได้ไม่ใช่ของบัญชีนี้ ไม่ได้ใช้'}};
    // refused by rights or by the rollout switch: never read as a network problem, never asked again another way
    const denied={status:403,ok:false,j:{reason:'denied',message:'บัญชีนี้ไม่มีสิทธิ์อ่านข้อมูลนี้'}};
    const noHeader={status:501,ok:false,j:{reason:'no_header',message:'รุ่นของตัวเชื่อมฐานข้อมูลส่งรุ่นข้อมูล (epoch) ต่อคำขอไม่ได้ จึงไม่ส่งคำสั่งบันทึก'}};
    const unsure=()=>net('ยังยืนยันการเข้าสู่ระบบในเบราว์เซอร์นี้ไม่ได้');
    // H1 + Round 8.6 (R4): ONE version request per account + session at a time. The flight has its own limit (flightTimeout:
    // then it is forgotten so the next check starts a new one; a late answer is dropped), every waiter has its own limit
    // (waitTimeout) and its own abort signal, so one waiter giving up never cancels the others. Version = the page's counts
    // read when ITS cycle is due (counts.due(), H1: the same request), else the light hub_versions. Reads only, never a write.
    const flights=new Map();
    const limit=(ms,m)=>{let t;const p=new Promise((_,j)=>{t=setTimeout(()=>j(net(m)),ms)});p.stop=()=>clearTimeout(t);return p};
    function versionOf(s){
      const k=s.uid+' '+s.sid;let f=flights.get(k);
      if(!f){
        const useCounts=typeof counts==='function'&&typeof counts.due==='function'&&counts.due()===true;
        const light=()=>rpc('hub_versions',{});
        // RC: counts(s) is asked for ONE account + session and says how it went: {st:'ok',c} · 'net' (could not read: the page backs
        // off, no second request) · 'denied' (no fallback) · 'gone' (that session ended) · 'owner' (another account's answer). Raw
        // data / null = the older contract (ok / net). Counts without a hub part (today's definition): one light read, and only
        // when this session is still the one signed in, so a read of an ended round is never sent as the next person.
        const run=useCounts?Promise.resolve().then(()=>counts(s)).catch(()=>null).then(async d=>{
            const r=d&&typeof d==='object'&&typeof d.st==='string'?d:d?{st:'ok',c:d}:{st:'net'};
            if(r.st==='denied')return denied;if(r.st==='owner')return notMine;if(r.st==='gone')return changed;
            if(r.st!=='ok'||!r.c)throw net('อ่านจำนวนแจ้งเตือนไม่ได้');
            if(r.c.hub)return {status:200,ok:true,j:{...r.c.hub}};
            const now=await pin();if(now===UNK)throw unsure();if(!same(now,s))return now?changed:gone;
            return light()})
          :light();
        const lim=limit(flightTimeout,'ตรวจเมนูล่าสุดใช้เวลานานเกินไป');lim.catch(()=>{});
        f=Promise.race([run,lim]);
        f.catch(()=>{}).finally(()=>{lim.stop();if(flights.get(k)===f)flights.delete(k)});flights.set(k,f)}
      return f;
    }
    function wait(f,signal){
      if(signal?.aborted)return Promise.reject(net('ยกเลิกแล้ว'));
      let off;const ab=new Promise((_,j)=>{if(signal){const h=()=>j(net('ยกเลิกแล้ว'));signal.addEventListener('abort',h,{once:true});off=()=>signal.removeEventListener('abort',h)}});
      const lim=limit(waitTimeout,'ตรวจเมนูล่าสุดใช้เวลานานเกินไป');lim.catch(()=>{});ab.catch(()=>{});
      return Promise.race([f,lim,ab]).finally(()=>{off?.();lim.stop()});
    }
    return {
      sandbox:false,ready,
      async call(name,body,signal){
        const s0=await pin();if(s0===UNK)throw unsure();if(!s0)return gone;
        if(name!=='data'&&name!=='ver'&&body?.sid!==s0.sid)return changed;   // a write only as the session that made it
        let r;
        if(name==='data')r=await rpc('hub_home',{},signal);
        else if(name==='ver')r=await wait(versionOf(s0),signal);
        else if(name==='open')r=await rpc('hub_open_check',{p_key:body.k},signal);
        else if(name==='prefs')r=await rpc('hub_prefs_apply',{p_ops:body.ops,p_base:body.base??null,p_epoch:body.epoch??null},signal);
        else throw Error('unknown call '+name);
        // A1: whatever the answer, it is used only if the SAME account + session is still in now
        const s1=await pin();if(s1===UNK)throw unsure();if(!same(s0,s1))return s1?changed:gone;
        if(!r.ok)return r;
        if(name==='data'){if(r.j?.me?.id!==s0.uid)return notMine;return {...r,j:{...r.j,me:{...r.j.me,sid:s0.sid}}}}
        if(name==='ver'){const v=r.j;if(v===null)return denied;if(!v||v.uid!==s0.uid)return notMine;
          return {...r,j:{sid:s0.sid,ver:v.ver??null,perm:v.perm??null,rev:v.rev??'0',epoch:v.epoch??null,...(v.req==null?{}:{req:v.req}),...(v.watch==null?{}:{watch:v.watch})}}}
        if(name==='prefs'&&r.j?.uid!==s0.uid)return notMine;
        return r;
      },
      // ── RC · manager page. A read is used only by the session that asked; a write needs the session it was made in and the epoch
      // the page read, is sent at most once, and is never repeated here (whoever pressed the button decides after looking again).
      async read(name,args={},signal){
        const d=Object.hasOwn(READS,name)?READS[name]:null;if(!d||Object.keys(args).some(k=>!d[1].split(' ').includes(k)))throw Error('unknown read '+name);
        const s0=await pin();if(s0===UNK)throw unsure();if(!s0)return gone;
        const r=await rpc(d[0],args,signal);const s1=await pin();if(s1===UNK)throw unsure();return same(s0,s1)?r:s1?changed:gone;
      },
      async write(name,args,{sid,epoch}={},signal){
        const d=Object.hasOwn(WRITES,name)?WRITES[name]:null;if(!d||!args||Object.keys(args).some(k=>!d[1].split(' ').includes(k)))throw Error('unknown write '+name);
        if(writes!==true)return {status:403,ok:false,j:{reason:'writes_closed',message:'ยังไม่เปิดให้บันทึก'}};
        if(typeof epoch!=='string'||!EPOCH.test(epoch))return {status:409,ok:false,j:{reason:'epoch_required',message:'หน้านี้ยังไม่รู้รุ่นของข้อมูล โหลดใหม่ก่อนบันทึก'}};
        const s0=await pin();if(s0===UNK)throw unsure();if(!s0)return gone;if(s0.sid!==sid)return changed;
        const r=await rpc(d[0],args,signal,epoch);const s1=await pin();if(s1===UNK)throw unsure();return same(s0,s1)?r:s1?changed:gone;
      },
      signIn:null,
      // "done" only when the client SAYS this session is gone. Cannot tell before or after = not done (A2); the page keeps the
      // data hidden and the person presses "ออกจากระบบอีกครั้ง". Never sent on a guess, never re-sent by itself.
      // scope: 'local' = this browser's session only (owner decides 'global' = every device, see SHARED_AUTH_INTEGRATION_PLAN.md)
      async signOut(sid){
        const s0=await pin();
        if(s0===UNK)return {ok:false,error:'ยังยืนยันการเข้าสู่ระบบไม่ได้'};
        if(!s0||s0.sid!==sid)return {ok:true};   // that session is no longer in this browser (another person may be signed in)
        if(leave){const r=await leave();return r&&r.ok===false?{ok:false,error:r.error||'ออกจากระบบไม่สำเร็จ'}:{ok:true}}
        let error=null,to;
        try{({error}=await Promise.race([sb.auth.signOut({scope}),new Promise((_,j)=>{to=setTimeout(()=>j(Error('ใช้เวลานานเกินไป')),pinTimeout)})]))}
        catch(e){error={message:e.message}}finally{clearTimeout(to)}
        const s1=await pin();
        if(s1===UNK)return {ok:false,error:'ยังยืนยันการออกจากระบบไม่ได้'};
        if(s1&&s1.sid===sid)return {ok:false,error:error?.message||'ออกจากระบบไม่สำเร็จ'};
        if(error&&!(error.status===401||error.status===403||error.status===404))return {ok:false,error:error.message||'ออกจากระบบไม่สำเร็จ'};
        return {ok:true};
      },
      // the page is told when the account / session in this browser really changes: f(new sid | null). Returns "stop".
      onSession(f){subs.add(f);return ()=>subs.delete(f)},
      marker:()=>cur===undefined?undefined:(cur?.sid??null),
      setMarker(){}   // supabase-js keeps the session in the site's own storage
    };
  };
})();
