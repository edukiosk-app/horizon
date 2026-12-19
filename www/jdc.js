/* Treadverse : jeu du chat et de la souris, à deux, dans l'onglet Dehors.
   Seul le chat appuie (« Fini, je pars », puis « Rattrapé ») ; le téléphone de la souris suit tout seul.
   Salon partagé : rooms/_jdc/CODE sur le même serveur que les courses en direct. */
(()=>{
const EXOS=[['Squats',0],['Gainage',30],['Pompes',0],['Fentes',0],['Mountain climbers',0],['Squats sautés',0],['Jumping jacks',0],['Chaise',30],["Touches d'épaules",0],['Montées de genoux',0],['Burpees',0],['Talons-fesses',0]];
const J={code:store.get('jdcCode','')||null,data:null,es:null,lastSend:0,seen:'',busy:false,endArm:0,msg:''};
const me=()=>LIVE.id;
const myName=()=>(($('jdcName')&&$('jdcName').value)||store.get('liveName','')||'').trim()||'Coureur';
const R=()=>J.data||{};
const other=()=>Object.keys(R().p||{}).find(k=>k!==me())||null;
const nameOf=id=>id===me()?'Toi':((R().p||{})[id]||{}).n||'L\'autre';
const total=()=>R().mode==='exo'?2*(R().nExo||12):(R().rounds||6);
const exoOf=r=>{if(R().mode!=='exo')return null;const e=EXOS[Math.floor((r-1)/2)%(R().nExo||12)];return{name:e[0],hold:e[1],txt:e[1]?`${e[0]} : ${e[1]} secondes`:`${e[0]} : ${R().reps||10} répétitions`}};
const myD=()=>Math.round(O.d||0);
const path=()=>'rooms/_jdc/'+J.code;
const TS={'.sv':'timestamp'};

/* ---------- interface ---------- */
const css=document.createElement('style');
css.textContent=`#jdc,#jdcPlay{display:grid;gap:12px;min-width:0}#jdc>[hidden],#jdcPlay[hidden]{display:none}#jdc .panel{min-width:0}
#view-out.jdc-on .jdc-hide{display:none!important}#view-out.jdc-on #oStart,#view-out.jdc-on #oPause,#view-out.jdc-on #oStop{display:none}
.jdc-code{font:700 clamp(40px,14vw,64px)/1 var(--display);letter-spacing:.12em;text-align:center;margin:6px 0}
.jdc-big{width:100%;padding:18px 10px;font-size:22px;font-weight:700;margin-top:10px}
.jdc-tab{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}.jdc-tab th{color:var(--muted);font-weight:600;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.05em}
.jdc-tab td,.jdc-tab th{padding:5px 4px;border-bottom:1px solid var(--line)}.jdc-tab td.me{color:#fb923c;font-weight:700}
.jdc-role{font-weight:700;text-transform:uppercase;letter-spacing:.06em}.jdc-wait .duo-gap{font-size:clamp(20px,6vw,30px)}`;
document.head.append(css);
const view=$('view-out'),first=view.querySelector('.panel');
const box=document.createElement('div');box.id='jdc';
box.innerHTML=`
<div class="panel" id="jdcHome">
  <h2>Jeu du chat</h2>
  <p class="hint" style="margin-top:0">À deux sur la même piste. La souris part devant, le chat fait son exercice puis la poursuit. Quand il la rattrape, il appuie sur « Rattrapé » et les rôles s'inversent sur les deux téléphones.</p>
  <div class="settings">
    <label>Ton prénom<input id="jdcName" type="text" maxlength="16" placeholder="ex. Alexis"></label>
    <label>Mode<select id="jdcMode"><option value="exo">Chat avec exercices</option><option value="simple">Chat sans exercice</option></select></label>
    <label id="jdcNExoBox">Exercices<select id="jdcNExo"><option value="12">12 exercices, 24 manches</option><option value="10">10 exercices, 20 manches</option><option value="6">6 exercices, 12 manches</option><option value="3">3 exercices, 6 manches</option></select></label>
    <label id="jdcRepsBox">Répétitions<input id="jdcReps" type="number" min="5" max="50" value="10"></label>
    <label id="jdcRoundsBox" hidden>Manches<input id="jdcRounds" type="number" min="2" max="40" value="6"></label>
    <label id="jdcHeadBox" hidden>Avance de la souris (s)<input id="jdcHead" type="number" min="5" max="300" value="30"></label>
  </div>
  <div class="row" style="margin-top:10px"><button class="primary" id="jdcCreate">Créer une partie</button>
    <input id="jdcCodeIn" type="text" maxlength="4" placeholder="CODE" style="width:6em;text-transform:uppercase"><button id="jdcJoin">Rejoindre</button></div>
  <p id="jdcMsg" class="hint"></p>
</div>
<div class="panel" id="jdcLobby" hidden>
  <h2>Jeu du chat : en attente</h2>
  <p class="hint" style="margin-top:0">Donne ce code à l'autre coureur. Il ouvre Dehors, tape le code et touche « Rejoindre ».</p>
  <div class="jdc-code" id="jdcCode"></div>
  <p id="jdcWho" class="hint" style="text-align:center"></p>
  <div class="settings" id="jdcFirstBox"><label>Qui part souris ?<select id="jdcFirst"></select></label></div>
  <div class="row" style="justify-content:space-between;margin-top:8px"><span id="jdcHrPill" class="pill">Montre non connectée</span><button id="jdcHr">Connecter la montre (cardio)</button></div>
  <div class="row" style="margin-top:10px"><button class="primary" id="jdcStart" disabled>Démarrer la partie</button><button id="jdcLeave">Quitter</button></div>
  <p id="jdcMsg2" class="hint"></p>
</div>
<div id="jdcPlay" hidden>
  <div class="panel duo-panel" id="jdcDuoP">
    <div class="duo">
      <div class="duo-me"><small id="jdcMeLab">Toi</small><b id="jdcMe">0:00</b></div>
      <div class="duo-ref"><small id="jdcOtLab">–</small><b id="jdcOt">–</b></div>
    </div>
    <div class="duo-gap" id="jdcGap">–</div>
    <button class="primary jdc-big" id="jdcAct" hidden></button>
    <p id="jdcNet" class="hint" style="text-align:center"></p>
  </div>
  <div class="panel stats">
    <div class="stat"><small>Distance km</small><b id="jdcDist">0,00</b></div>
    <div class="stat"><small>Allure /km</small><b id="jdcPace">–</b></div>
    <div class="stat"><small>Cardio</small><b id="jdcHrV">–</b></div>
    <div class="stat"><small>Manche</small><b id="jdcRound" style="font-size:clamp(22px,6vw,36px)">–</b></div>
    <div class="stat"><small id="jdcHr2Lab">Cardio</small><b id="jdcHr2">–</b></div>
    <div class="stat"><small>GPS</small><b id="jdcGps" style="font-size:22px">–</b></div>
  </div>
  <div class="panel">
    <h2 id="jdcTabTitle">Manches</h2>
    <p id="jdcScore" class="hint" style="margin-top:0"></p>
    <div style="overflow-x:auto"><table class="jdc-tab"><thead><tr><th>N°</th><th>Chat</th><th>Exercice</th><th>Poursuite</th><th>Dist.</th><th>Allure</th><th>Cardio</th></tr></thead><tbody id="jdcRows"></tbody></table></div>
    <div class="row" style="margin-top:10px"><button id="jdcUndo" class="mini">Annuler la dernière manche</button><button id="jdcEnd" class="mini danger">Terminer la partie</button><button id="jdcNew" class="primary" hidden>Nouvelle partie</button></div>
  </div>
</div>`;
view.insertBefore(box,first);
first.classList.add('jdc-hide');view.querySelector('.duo-panel:not(#jdcDuoP)').classList.add('jdc-hide');$('oDistV').closest('.stats').classList.add('jdc-hide');
$('jdcName').value=store.get('liveName','');$('jdcName').onchange=()=>{store.set('liveName',$('jdcName').value.trim());if($('liveName'))$('liveName').value=$('jdcName').value.trim()};
const modeUI=()=>{const ex=$('jdcMode').value==='exo';$('jdcNExoBox').hidden=$('jdcRepsBox').hidden=!ex;$('jdcRoundsBox').hidden=$('jdcHeadBox').hidden=ex};$('jdcMode').onchange=modeUI;
$('jdcHr').onclick=()=>$('hrconnect').onclick();
const setMsg=t=>{$('jdcMsg').textContent=t;$('jdcMsg2').textContent=t;$('jdcNet').textContent=t};

/* ---------- voix, vibration, notification (téléphone, puis montre par Zepp ou Garmin Connect) ---------- */
function tell(title,fr,en){try{say(fr,en)}catch(e){}try{navigator.vibrate&&navigator.vibrate([300,120,300])}catch(e){}
  try{if(window.NativeNotify)window.NativeNotify.show(title,fr);else if(window.Notification&&Notification.permission==='granted')new Notification(title,{body:fr})}catch(e){}}

/* ---------- salon ---------- */
function apply(pth,data){const k=pth.split('/').filter(Boolean);if(!k.length){J.data=data||null;return}J.data=J.data||{};let o=J.data;
  for(let i=0;i<k.length-1;i++){if(!o[k[i]]||typeof o[k[i]]!=='object')o[k[i]]={};o=o[k[i]]}const last=k[k.length-1];if(data===null)delete o[last];else o[last]=data}
function listen(){if(J.es)J.es.close();const es=new EventSource(`${LIVE.url()}/${path()}.json`);J.es=es;
  const on=patch=>e=>{try{const m=JSON.parse(e.data);if(patch)Object.entries(m.data||{}).forEach(([c,v])=>apply(m.path.replace(/\/$/,'')+'/'+c,v));else apply(m.path,m.data);J.net=true;changed()}catch(err){}};
  es.addEventListener('put',on(false));es.addEventListener('patch',on(true));es.onopen=()=>{J.net=true;if($('jdcNet').textContent.startsWith('Réseau'))setMsg('')};es.onerror=()=>{J.net=false;setMsg('Réseau interrompu, nouvelle tentative…')}}
function leave(){if(J.es)J.es.close();J.es=null;J.code=null;J.data=null;J.seen='';store.set('jdcCode','');render()}
async function enter(code){J.code=code;store.set('jdcCode',code);try{window.NativeNotify&&window.NativeNotify.ask()}catch(e){}listen()}
const newCode=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ';let s='';for(let i=0;i<4;i++)s+=A[Math.floor(Math.random()*A.length)];return s};
$('jdcCreate').onclick=async()=>{if(J.busy)return;J.busy=true;setMsg('Création…');store.set('liveName',$('jdcName').value.trim());
  try{await liveClock();const code=newCode(),ex=$('jdcMode').value==='exo';
    await fb('rooms/_jdc/'+code,'PUT',{host:me(),created:TS,phase:'lobby',mode:ex?'exo':'simple',nExo:+$('jdcNExo').value||12,reps:Math.max(1,+$('jdcReps').value||10),rounds:Math.max(2,+$('jdcRounds').value||6),head:Math.max(5,+$('jdcHead').value||30),
      p:{[me()]:{n:myName(),d:myD(),hr:run.hr||0,at:TS}}});
    setMsg('');await enter(code)}catch(e){setMsg('Création impossible : '+e.message+'. Vérifie la connexion internet.')}J.busy=false};
$('jdcJoin').onclick=async()=>{if(J.busy)return;const code=$('jdcCodeIn').value.trim().toUpperCase();if(code.length!==4){setMsg('Tape le code de 4 lettres donné par l\'autre coureur.');return}
  J.busy=true;setMsg('Connexion…');store.set('liveName',$('jdcName').value.trim());
  try{await liveClock();const r=await fb('rooms/_jdc/'+code);if(!r||!r.phase){setMsg('Aucune partie avec le code '+code+'.');J.busy=false;return}
    const ids=Object.keys(r.p||{});if(!ids.includes(me())&&ids.length>=2){setMsg('Cette partie a déjà deux coureurs.');J.busy=false;return}
    if(r.phase==='fin'){setMsg('Cette partie est terminée.');J.busy=false;return}
    await fb(`rooms/_jdc/${code}/p/${me()}`,'PATCH',{n:myName(),d:myD(),hr:run.hr||0,at:TS});setMsg('');await enter(code)}catch(e){setMsg('Connexion impossible : '+e.message+'.')}J.busy=false};
$('jdcLeave').onclick=async()=>{const c=J.code,host=R().host===me();leave();try{if(host)await fb('rooms/_jdc/'+c,'DELETE');else await fb(`rooms/_jdc/${c}/p/${me()}`,'DELETE')}catch(e){}};
$('jdcStart').onclick=async()=>{const o=other();if(!o||J.busy)return;J.busy=true;const s=$('jdcFirst').value||o,c=s===me()?o:me();
  try{await fb(path(),'PATCH',{phase:'play',chat:c,souris:s,round:1,t0:TS,go:0,dgo:0,d0:{[me()]:myD(),[o]:((R().p||{})[o]||{}).d||0},hist:null,prev:null})}catch(e){setMsg('Démarrage impossible : '+e.message+'.')}J.busy=false};

/* ---------- actions du chat ---------- */
async function send(patch,label){if(J.busy)return;J.busy=true;$('jdcAct').disabled=true;
  for(let i=0;i<3;i++){try{await fb(path(),'PATCH',patch);J.busy=false;setMsg('');return true}catch(e){setMsg(`Réseau : ${label} pas encore envoyé, nouvelle tentative…`);await new Promise(r=>setTimeout(r,1500))}}
  J.busy=false;$('jdcAct').disabled=false;setMsg(`Réseau : ${label} non envoyé. Réessaie.`);return false}
function go(){const r=R();if(r.chat!==me()||r.go)return;send({go:TS,dgo:myD()},'départ')}
function caught(){const r=R();if(r.chat!==me()||!r.go)return;const now=srvNow();if(now-r.go<3000)return;
  const s=r.souris,ps=(r.p||{})[s]||{},d0=r.d0||{},ex=exoOf(r.round);
  const e={c:me(),cn:myName(),s,sn:ps.n||'',ex:ex?ex.name:'',w:Math.max(0,Math.round((r.go-r.t0)/1000)),t:Math.max(1,Math.round((now-r.go)/1000)),dc:Math.max(0,myD()-(r.dgo||0)),ds:Math.max(0,(ps.d||0)-(d0[s]||0)),hc:run.hr||0,hs:ps.hr||0};
  const prev=JSON.stringify({chat:r.chat,souris:r.souris,round:r.round,t0:r.t0,go:r.go,dgo:r.dgo||0,d0});
  const patch={['hist/r'+r.round]:e,prev};
  if(r.round>=total())Object.assign(patch,{phase:'fin',end:TS});
  else Object.assign(patch,{chat:s,souris:me(),round:r.round+1,t0:TS,go:0,dgo:0,d0:{[me()]:myD(),[s]:ps.d||0}});
  send(patch,'rattrapage')}
$('jdcAct').onclick=()=>{const r=R();if(r.phase!=='play'||r.chat!==me())return;if(r.go)caught();else go()};
$('jdcUndo').onclick=async()=>{const r=R();if(!r.prev||J.busy)return;let p;try{p=JSON.parse(r.prev)}catch(e){return}
  send({phase:'play',chat:p.chat,souris:p.souris,round:p.round,t0:p.t0,go:p.go,dgo:p.dgo,d0:p.d0,['hist/r'+p.round]:null,prev:null,end:null},'annulation')};
$('jdcEnd').onclick=()=>{const b=$('jdcEnd');if(Date.now()-J.endArm<4000){J.endArm=0;b.textContent='Terminer la partie';send({phase:'fin',end:TS},'fin de partie');return}
  J.endArm=Date.now();b.textContent='Confirmer : terminer';setTimeout(()=>{if(J.endArm&&Date.now()-J.endArm>=3900){J.endArm=0;b.textContent='Terminer la partie'}},4000)};
$('jdcNew').onclick=()=>leave();

/* ---------- annonces à chaque changement ---------- */
function changed(){const r=R();
  if(J.code&&!J.data){setMsg('');const c=J.code;leave();$('jdcMsg').textContent=`La partie ${c} n'existe plus.`;return}
  const role=r.chat===me()?'chat':r.souris===me()?'souris':'';const key=[r.phase,r.round,role,r.go?1:0].join('|');
  if(key!==J.seen){const old=J.seen;J.seen=key;const o=other(),on=nameOf(o);
    if(r.phase==='play'){if(O.state==='idle'){try{$('oStart').onclick()}catch(e){}}
      const ex=exoOf(r.round),was=old.split('|');
      if(was[0]==='play'&&+was[1]>r.round&&r.go){if(role==='chat')tell('Manche annulée',`Manche annulée. Rattrape ${on}.`,'Round cancelled. Keep chasing.');else tell('Manche annulée',`Manche annulée. ${on} te poursuit encore.`,'Round cancelled. Keep running.')}
      else if(was[1]!==String(r.round)||was[2]!==role||was[0]!=='play'){
        if(role==='chat'){const t=ex?`${ex.txt}, puis pars.`:`Attends ${r.head} secondes, puis pars.`;tell('Tu es le chat',`Tu es le chat. ${t}`,`You are the cat. ${ex?ex.name:'Wait'}, then go.`)}
        else if(role==='souris')tell('Tu es la souris',r.round===1?`Tu es la souris. Pars maintenant, ${on} te poursuivra.`:`Tu es la souris. Continue, ${on} te poursuivra.`,'You are the mouse. Keep running.')}
      else if(r.go&&was[3]==='0'){if(role==='souris')tell('Le chat est parti',`${on} est parti. Il te poursuit.`,'The cat is chasing you.')}}
    if(r.phase==='fin'&&old&&!old.startsWith('fin')){tell('Partie terminée','Partie terminée. Bravo.','Game over. Well done.');try{if(O.state==='running'||O.state==='paused')$('oStop').onclick()}catch(e){}}}
  render()}

/* ---------- affichage ---------- */
function render(){const r=R(),ph=J.code?r.phase:null,inGame=ph==='play'||ph==='fin';
  $('jdcHome').hidden=!!J.code&&!!ph;$('jdcLobby').hidden=ph!=='lobby';$('jdcPlay').hidden=!inGame;view.classList.toggle('jdc-on',ph==='play');
  const watch=run.hrSrc==='watch';$('jdcHrPill').textContent=watch?'Montre connectée':'Montre non connectée';$('jdcHrPill').className='pill'+(watch?' on':'');
  if(ph==='lobby'){const o=other(),host=r.host===me();$('jdcCode').textContent=J.code;
    $('jdcWho').textContent=o?`${nameOf(o)} a rejoint la partie.`:'En attente du deuxième coureur…';
    $('jdcFirstBox').hidden=!host||!o;$('jdcStart').hidden=!host;$('jdcStart').disabled=!o;
    if(host&&o){const f=$('jdcFirst'),cur=f.value;f.innerHTML=`<option value="${esc(o)}">${esc(nameOf(o))}</option><option value="${esc(me())}">Moi</option>`;if(cur)f.value=cur}
    if(!host)$('jdcMsg2').textContent=o?`${nameOf(o)} lance la partie quand vous êtes prêts.`:''}
  if(!inGame)return;
  const o=other(),on=nameOf(o),po=(r.p||{})[o]||{},role=r.chat===me()?'chat':'souris',now=srvNow(),d0=r.d0||{},ex=exoOf(r.round),act=$('jdcAct');
  $('jdcRound').textContent=`${Math.min(r.round||0,total())} / ${total()}`;$('jdcDist').textContent=fmt(O.d/1000,2);$('jdcHrV').textContent=run.hr?run.hr:'–';
  $('jdcHr2Lab').textContent='Cardio '+on;$('jdcHr2').textContent=po.hr?po.hr:'–';$('jdcGps').textContent=O.acc==null?'–':O.acc<=15?'bon':O.acc<=35?'moyen':'faible';
  const back=O.s.filter(x=>x[0]>=O.t-30),pd=back.length>1?(O.d-back[0][1])/((O.t-back[0][0])||1):0;$('jdcPace').textContent=pd>0.8?clock(1000/pd):'–';
  $('jdcDuoP').classList.toggle('jdc-wait',ph==='play'&&role==='chat'&&!r.go);
  if(ph==='play'){const el=Math.max(0,(now-r.t0)/1000),ch=r.go?Math.max(0,(now-r.go)/1000):0;
    const sId=r.souris,ds=Math.max(0,(sId===me()?myD():(po.d||0))-(d0[sId]||0)),cId=r.chat,dc=r.go?Math.max(0,(cId===me()?myD():(po.d||0))-(r.dgo||0)):0,gap=Math.round(ds-dc);
    $('jdcMeLab').innerHTML=`Toi · <span class="jdc-role">${role}</span>`;$('jdcOtLab').innerHTML=`${esc(on)} · <span class="jdc-role">${role==='chat'?'souris':'chat'}</span>`;
    if(role==='chat'){act.hidden=false;
      if(!r.go){if(ex){const left=ex.hold?Math.max(0,Math.ceil(ex.hold-el)):null;$('jdcMe').textContent=left!=null?left+' s':clock(el);$('jdcGap').textContent=ex.txt;act.textContent='Fini, je pars';act.disabled=J.busy}
        else{const left=Math.max(0,Math.ceil((r.head||30)-el));$('jdcMe').textContent=left+' s';$('jdcGap').textContent=`${on} prend de l'avance`;act.textContent='Je pars';act.disabled=J.busy||left>0;if(left<=0&&!J.busy&&!J.auto){J.auto=r.round;go()}}
        $('jdcOt').textContent=ds?ds+' m':'–'}
      else{J.auto=0;$('jdcMe').textContent=clock(ch);$('jdcOt').textContent=(ds||dc)?Math.max(0,gap)+' m':'–';$('jdcGap').textContent='Rattrape '+on;act.textContent='Rattrapé';act.disabled=J.busy||now-r.go<3000}}
    else{act.hidden=true;$('jdcMe').textContent=clock(el);
      if(!r.go){$('jdcOt').textContent=ex?ex.name:'attend';$('jdcGap').textContent=ex?`${on} fait son exercice`:`${on} va partir`}
      else{$('jdcOt').textContent=(ds||dc)?Math.max(0,gap)+' m':clock(ch);$('jdcGap').textContent=`${on} te poursuit`}}}
  else{act.hidden=true;$('jdcMeLab').textContent='Toi';$('jdcOtLab').textContent=on;$('jdcMe').textContent=clock(O.t);$('jdcOt').textContent='–';$('jdcGap').textContent='Partie terminée'}
  const H=Object.entries(r.hist||{}).map(([k,v])=>[+k.slice(1),v]).sort((a,b)=>a[0]-b[0]);
  $('jdcRows').innerHTML=H.length?H.map(([n,e])=>`<tr><td>${n}</td><td class="${e.c===me()?'me':''}">${esc(e.c===me()?'Toi':e.cn||'')}</td><td>${esc(e.ex||'–')}</td><td>${clock(e.t)}</td><td>${e.dc?e.dc+' m':'–'}</td><td>${e.dc>20?clock(e.t/(e.dc/1000)):'–'}</td><td>${e.hc||'–'}</td></tr>`).join(''):'<tr><td colspan="7" style="color:var(--muted)">Aucune manche pour l\'instant.</td></tr>';
  const mine=H.filter(x=>x[1].c===me()).length;$('jdcScore').textContent=H.length?`Rattrapages : toi ${mine}, ${on} ${H.length-mine}.`:'';
  $('jdcTabTitle').textContent=ph==='fin'?'Résultats':'Manches';$('jdcUndo').hidden=!r.prev;$('jdcEnd').hidden=ph==='fin';$('jdcNew').hidden=ph!=='fin'}

/* ---------- battement : envoi de ma distance et de mon cardio, rafraîchissement ---------- */
setInterval(()=>{if(!J.code||!J.data)return;const r=R(),now=Date.now();
  if((r.phase==='play'||r.phase==='lobby')&&now-J.lastSend>2000){J.lastSend=now;fb(`${path()}/p/${me()}`,'PATCH',{n:myName(),d:myD(),hr:run.hr||0,at:TS}).catch(()=>{})}
  if(!view.hidden)render()},500);

/* reprise après fermeture de l'application en pleine partie */
if(J.code){const c=J.code;J.code=null;(async()=>{try{await liveClock();const r=await fb('rooms/_jdc/'+c);if(r&&r.phase&&r.phase!=='fin'&&(r.p||{})[me()])await enter(c);else store.set('jdcCode','')}catch(e){}})()}
modeUI();render();
window.JDC=J;
})();
