{
/* ---------- small helpers ---------- */
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const add=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((pd(a)-pd(b))/864e5);
const dow=s=>pd(s).getDay()||7;
const mon=s=>add(s,1-dow(s));
const week=s=>{const th=add(mon(s),3),y=pd(th).getFullYear();return{w:Math.floor(diff(th,y+'-01-01')/7)+1,y}};
const wid=s=>{const k=week(s);return k.y+'-'+pad(k.w)};
const MN='Leden Únor Březen Duben Květen Červen Červenec Srpen Září Říjen Listopad Prosinec'.split(' ');
const MG='ledna února března dubna května června července srpna září října listopadu prosince'.split(' '),ML='lednu únoru březnu dubnu květnu červnu červenci srpnu září říjnu listopadu prosinci'.split(' ');
const DN=['Po','Út','St','Čt','Pá','So','Ne'],DL=['Pondělí','Úterý','Středa','Čtvrtek','Pátek','Sobota','Neděle'];
const pl=(n,a,b,c)=>n+' '+(n===1?a:n>1&&n<5?b:c);
const dm=s=>pd(s).getDate()+'.\u00a0'+MG[pd(s).getMonth()];
const today=()=>iso(new Date());
const isDate=s=>/^\d{4}-\d\d-\d\d$/.test(s||'');

/* ---------- the look of each month: change photo, motto and accent here ---------- */
const LOOK=[
 ['01','Clean space, clear mind.','#7A2E33','center 7%'],
 ['02','Speak less, listen more.','#5B2A44','center 72%'],
 ['03','Results require routine.','#3F4A3A','center 38%'],
 ['04','Buy less. Buy better.','#6B4A1F','center 4%'],
 ['05','I am reliable.','#7A2E33','center 62%'],
 ['06','Take the long way home.','#2F4858','center 14%'],
 ['07','Slow mornings count.','#8A4B2A','center 42%'],
 ['08','Leave room for nothing.','#5B2A44','center 52%'],
 ['09','Begin again, lightly.','#3F4A3A','center 34%'],
 ['10','Finish what matters.','#6B4A1F','center 82%'],
 ['11','Strong looks good.','#7A2E33','center 9%'],
 ['12','You did this on purpose.','#4A2F24','center 27%']];

/* ---------- what can be a monthly goal ---------- */
const WORK=[['circuit','Kruháč',1],['weights','Gym, činky',1],['walk','Chůze do kopce',0],['pilates','Pilates',0],['other','Něco jiného',0]];
const HAB={
 move:{n:'Tréninky',u:'times',c:d=>works(d).length},
 strength:{n:'Silové tréninky',u:'times',c:d=>works(d).filter(k=>WORK.find(w=>w[0]===k)?.[2]).length},
 steps:{n:'Dny nad 7 000 kroků',u:'days',c:d=>+stepsOk(d)},
 lunch:{n:'Pořádný oběd v práci',u:'office days',c:d=>+!!D(d).lunch,days:[1,2,3,4]},
 protein:{n:'Bílkoviny ve třech jídlech',u:'days',c:d=>+(D(d).pB&&D(d).lunch&&D(d).pD?1:0)},
 home:{n:'Deset minut pro domov',u:'days',c:d=>+!!D(d).home},
 french:{n:'Francouzština v autě',u:'mornings',c:d=>+!!D(d).french,days:[1,2,3,4]},
 nik:{n:'Angličtina s malou',u:'days',c:d=>+!!D(d).nik,days:[1,2,3,4,5]},
 squats:{n:'100 dřepů',u:'days',c:d=>+!!D(d).squats},
 sweet:{n:'Jedno vybrané sladké',u:'days',c:d=>+!!D(d).sweetOk}};
/* the weekend: pick two small things, no more */
const WEND={protein:'Bílkoviny ve dvou jídlech',walk:'Procházka',water:'Dva litry vody',treat:'Jedna dobrota, na kterou se těším',move:'Cvičení, které v týdnu nevyšlo'};

/* ---------- data ---------- */
const S={days:{},events:{},months:{},weeks:{},settings:{},garmin:{},items:{},plans:{}};
const FIRE=!!window.fireStore;if(FIRE)S.media={};
const COL=Object.keys(S);
/* pictures: files beside the page, or private documents when the page is public */
const pic=k=>{const m=FIRE?S.media[k]?.img||'':'img/'+(k[0]==='v'?'v/'+k.slice(1):k)+'.jpg';return FIRE&&!/^data:image\/[a-z]+;base64,[\w+/=]+$/.test(m)?'':m};
let store=null,ready=false;
const D=d=>S.days[d]||{};
const cfg=()=>S.settings.main||{};
const steps=d=>S.garmin.days?.[d]?.steps??D(d).steps;
const stepsOk=d=>+steps(d)>=7000||!!D(d).stepsOk;
/* Garmin activities of 15 minutes or more tick the movement by themselves */
const autoWork=d=>[...new Set((S.garmin.acts?.[d]||[]).filter(a=>a.m>=15).map(a=>/kruh|fit4all/i.test(a.n)?'circuit':/pilates/i.test(a.n)?'pilates':/do kopce|12 ?%/i.test(a.n)?'walk':a.k==='silový'?'weights':'').filter(Boolean))];
const works=d=>[...new Set([...(D(d).work||[]),...autoWork(d)])];
const kidWeek=d=>{const k=cfg().kid;return!!k&&week(d).w%2===(k.parity==='odd'?1:0)};

let sel=today(),cur,editing=false,openBlock={},pending=false,edId=null;
const startMonth=()=>today()<'2027-01-01'?'2027-01':today().slice(0,7);
cur=startMonth();

function save(col,id,data){
 if(!ready){toast('Tvoje data se ještě načítají. Zkus to za chvilku.');return false}
 const was=S[col][id];
 if(data===null)delete S[col][id];else S[col][id]=data;
 draw();
 store.set(col,id,data).catch(()=>{if(was===undefined)delete S[col][id];else S[col][id]=was;draw();toast('Tohle se neuložilo. Zkus to prosím znovu.')});
 return true}
const setDay=ch=>save('days',sel,{...D(sel),...ch});
const setMonth=ch=>save('months',cur,{...S.months[cur],...ch});
let tt;function toast(m,undo){const t=$('#toast');t.textContent=m;if(undo){const b=document.createElement('button');b.textContent='Vrátit';b.onclick=()=>{t.hidden=true;undo()};t.append(b)}t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,undo?7000:4000)}

/* ---------- calendar ---------- */
function occurs(e,d){
 if(!isDate(e.date)||d<e.date)return false;
 const last=isDate(e.end)&&e.end>e.date?e.end:e.date;
 if(d<=last)return true;
 if(e.rep!=='weekly'||(isDate(e.until)&&d>e.until))return false;
 return diff(d,e.date)%7<=diff(last,e.date)}
const evs=d=>[...Object.entries(S.events).map(([id,e])=>({id,...e})),...items('ep').map(e=>({...e,id:'i:'+e.id,type:'podcast'}))].filter(e=>occurs(e,d)).sort((a,b)=>(a.time||'')<(b.time||'')?-1:1);
const level=d=>{const x=D(d);return Math.min(4,[x.lunch,works(d).length,stepsOk(d),x.home,x.french].filter(Boolean).length)};
const evTitle=(e,d)=>e.type==='travel'&&d!==e.date&&dow(d)!==1?'':e.title;
function calendar(){
 const first=cur+'-01',end=iso(new Date(+cur.slice(0,4),+cur.slice(5),0)),t=today();let h='';
 for(let m=mon(first);m<=end;m=add(m,7)){
  const kid=kidWeek(m);h+=`<div class="wk ${kid?'kid':''}">`;
  for(let i=0;i<7;i++){const d=add(m,i),es=evs(d),lv=level(d);
   h+=`<button class="c v${lv} ${d.slice(0,7)!==cur?'out':''} ${d===t?'today':''} ${d===sel?'sel':''}" data-day="${d}" aria-pressed="${d===sel}" aria-label="${DL[i]} ${dm(d)}${es.length?': '+E(es.map(e=>e.title).join(', ')):''}${lv?', splněno: '+lv:''}"><span class="n"><b>${pd(d).getDate()}</b>${kid&&!i?`<small>${E(cfg().kid.name)}</small>`:''}</span>${es.slice(0,2).map(e=>{const T=evTitle(e,d);return`<span class="ev ${E(e.type)}">${T?`${e.time?`<i>${E(e.time)}</i> `:''}${E(T)}`:'&nbsp;'}</span>`}).join('')}${es.length>2?`<span class="ev">a další ${es.length-2}</span>`:''}</button>`}
  h+='</div>'}
 $('#cal').innerHTML=h;const kk=$('#kidkey');if(kk){kk.hidden=!cfg().kid;kk.lastChild.textContent=(cfg().kid?.name||'')+' je tady'}}

/* ---------- goals ---------- */
const range=g=>{const last=iso(new Date(+cur.slice(0,4),+cur.slice(5),0)),a=[];for(let d=isDate(g.from)&&g.from>cur+'-01'?g.from:cur+'-01';d<=last;d=add(d,1))if(!HAB[g.k].days||HAB[g.k].days.includes(dow(d)))a.push(d);return a};
function stat(g){
 const R=range(g),t=today(),n=R.reduce((s,d)=>s+HAB[g.k].c(d),0),past=R.filter(d=>d<t).length,left=R.length-past,free=R.filter(d=>d>=t&&!HAB[g.k].c(d)).length;
 let offer=0;
 if(!g.eased&&past>=R.length/2&&n<g.t&&left>0){const pace=n/Math.max(1,past);if(n+pace*left<g.t*.85||(g.k!=='move'&&n+free<g.t))offer=Math.min(g.t-1,Math.max(n+1,Math.ceil(n+Math.max(pace,.25)*left)))}
 return{n,left,offer:offer>n?offer:0}}
function goals(){
 const M=S.months[cur]||{},G=M.goals||[];
 $('#gh').textContent='V '+ML[+cur.slice(5)-1];$('#editgoals').textContent=editing?'Hotovo':'Upravit cíle';
 let offered=false;let h=G.map((g,i)=>{
  if(g.k==='once')return`<div class="g ${g.done?'done':''}"><div class="t"><span>${E(g.n)}</span></div><div class="two"><button data-once="${i}:planned" aria-pressed="${!!g.planned}"><span class="bx"></span>Naplánováno</button><button data-once="${i}:done" aria-pressed="${!!g.done}"><span class="bx"></span>Prožito</button></div>${editing?`<button class="lk" data-gdel="${i}">Odebrat</button>`:''}</div>`;
  if(!HAB[g.k])return'';
  const s=stat(g),ok=s.n>=g.t;if(s.offer){if(offered)s.offer=0;else offered=true}
  return`<div class="g ${ok?'done':''}"><div class="t"><span>${HAB[g.k].n}</span><b>${s.n} <small>z ${E(g.t)}</small></b></div><div class="bar"><i style="width:${Math.min(100,s.n/g.t*100)}%"></i></div>${editing?`<div class="step"><button data-gt="${i}:-1" aria-label="Snížit: ${HAB[g.k].n}">−</button><button data-gt="${i}:1" aria-label="Zvýšit: ${HAB[g.k].n}">+</button><button class="lk" style="width:auto;border:0;font-size:15px" data-gdel="${i}">Odebrat</button></div>`:ok?'<p>Splněno. Cokoli navíc je bonus.</p>':s.offer?`<div class="offer">Měsíc se zaplnil. I ${s.offer} bude pěkný výsledek. <button class="lk" data-gset="${i}:${s.offer}">Změnit na ${s.offer}</button></div>`:''}</div>`}).join('');
 if(!G.length)h=`<p class="empty">Na ${MN[+cur.slice(5)-1].toLowerCase()} zatím nic nemáš. Vyber pár drobností, ze kterých budeš mít na konci měsíce radost.</p>`;
 $('#goals').innerHTML=h;
 let x=$('#gadd');if(!x){x=document.createElement('div');x.id='gadd';$('#goalsec').append(x)}
 const free=Object.keys(HAB).filter(k=>!G.some(g=>g.k===k)),pm=prevGoals();
 x.innerHTML=editing||!G.length?`<div class="chips" style="margin-top:18px">${pm&&!G.length?'<button data-gcopy="1">Převzít z minulého měsíce</button>':''}${free.map(k=>`<button data-gadd="${k}">Přidat: ${HAB[k].n}</button>`).join('')}</div>${G.length>5?'<p class="key">Na jeden měsíc je toho už dost.</p>':''}`:''}
const prevGoals=()=>{const p=pd(cur+'-01');p.setMonth(p.getMonth()-1);return S.months[iso(p).slice(0,7)]?.goals?.filter(g=>g.k!=='once')};
function lines(){
 const a=Object.keys(S.days).filter(d=>d.slice(0,7)===cur&&D(d).line).sort();
 $('#lines').innerHTML=a.length?a.map(d=>`<div><span>${DN[dow(d)-1]} ${pd(d).getDate()}.</span><p>${E(D(d).line)}</p></div>`).join(''):'<p class="empty">Každý večer jedna věta. V prosinci tu uvidíš, kam ten rok šel.</p>'}

/* ---------- the day ---------- */
const block=()=>{const h=new Date().getHours();return h<9?'morning':h<15?'midday':h<19?'afternoon':'evening'};
const join=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' a '+a.at(-1);
const tick=(k,label,note,on)=>`<button class="tk" data-tk="${k}" aria-pressed="${on??!!D(sel)[k]}"><span class="bx"></span><span>${label}${note?`<small>${note}</small>`:''}</span></button>`;
function glowPlan(){const c=cfg();GLOW.set({...c.glow,noRetinol:!!c.noRet,led:c.led||'',trips:Object.values(S.events).filter(e=>e.type==='travel'&&isDate(e.date)).map(e=>({from:e.date,fs:'pm',to:e.end||e.date,ts:'am'}))});return GLOW.plan(pd(sel))}
function glowSay(p,sl){const a=[...new Set(p.tags.filter(t=>!t.sl||t.sl===sl).map(t=>t.t))];return(sl==='am'?'Ráno: ':'Večer: ')+(a.length?join(a):'jen základ')+'.'}
function glow(p,sl){const L=p[sl],dn=D(sel)['glow_'+sl]||[],mins=L.reduce((s,x)=>s+x.min,0),k='glow_'+sl;
 return`<details class="gl" data-b="${k}" ${openBlock[k]?'open':''}><summary><p>${E(glowSay(p,sl))}<br><small class="m">${dn.length>=L.length?'Hotovo':`${pl(L.length,'krok','kroky','kroků')}, asi ${mins} min`} · ${openBlock[k]?'skrýt':'ukázat kroky'}</small></p></summary>${p.notes.map(n=>`<p class="note">${E(n)}</p>`).join('')}${[...new Set(L.map(x=>x.group))].map(g=>`<h4>${E(g)}</h4>`+L.filter(x=>x.group===g).map(x=>`<button class="tk" data-gs="${sl}:${E(x.id)}" aria-pressed="${dn.includes(x.id)}"><span class="bx"></span><span>${E(x.text)}${x.note?`<small>${E(x.note)}</small>`:''}</span></button>`).join('')).join('')}${sl==='pm'?`<h4>Nastavení</h4>${tick('set:noRet','Pauza od retinolu','Retinol je z rutiny vypnutý',!!cfg().noRet)}${tick('set:led','LED maska','V úterý, v pátek a v neděli večer',!!cfg().led)}`:''}</details>`}
function kidLine(){const k=cfg().kid;if(!k)return'';
 if(kidWeek(sel))return`Tento týden je tu ${E(k.name)}.`;
 let d=mon(sel);while(!kidWeek(d))d=add(d,7);d=add(d,-1);const n=diff(d,sel);
 return n<=0?`${E(k.name)} přijede dnes.`:n===1?`${E(k.name)} přijede zítra.`:`${E(k.name)} přijede za ${pl(n,'den','dny','dní')}.`}
/* shown from Friday, so there is time to choose */
function wend(w){if(w<5)return'';const A=S.weeks[wid(sel)]?.we||{},on=Object.keys(WEND).filter(k=>k in A);
 return`<div id="wend"><h3>Víkend</h3><p class="note">${on.length<2?'Vyber si dvě věci. Víc jich není potřeba.':on.every(k=>A[k])?'Obojí máš. Zbytek víkendu je volno.':'Tyhle dvě stačí.'}</p>${on.map(k=>`<button class="tk" data-we="${k}" aria-pressed="${!!A[k]}"><span class="bx"></span><span>${WEND[k]}</span></button>`).join('')}${on.length<2?`<div class="chips">${Object.keys(WEND).filter(k=>!(k in A)).map(k=>`<button data-we="${k}">${WEND[k]}</button>`).join('')}</div>`:'<button class="lk" data-we="reset">Vybrat jiné</button>'}</div>`}
function day(){
 const x=D(sel),w=dow(sel),W=S.weeks[wid(sel)]||{},p=glowPlan(),isT=sel===today(),nowB=isT?block():'morning',es=evs(sel),st=S.garmin.days?.[sel]?.steps;
 const nk=nikOn(sel),due=[...items('wk').filter(t=>t.week===wid(sel)&&+t.day===w).map(t=>({...t,date:add(mon(sel),t.day-1),wk:1})),...items('todo').filter(t=>!t.done&&t.date&&(t.date===sel||(isT&&t.date<sel)))];
 const office=w<=4&&!es.some(e=>e.type==='travel'),sum={
  morning:[office&&(x.french?'francouzština hotová':'francouzština'),x.sweet&&E(x.sweet)],
  midday:[x.lunch?'oběd splněn':'oběd'],
  afternoon:[x.home?'domov splněn':'deset minut pro domov'],
  evening:[E(glowSay(p,'pm').replace('Večer: ','').replace(/\.$/,''))]};
 const B={
  morning:tick('pB','Bílkoviny ke snídani')+glow(p,'am')+(office?tick('french','Francouzština v autě'):'')+`<label class="fl" for="d-sweet">Moje dnešní sladké</label><input type="text" id="d-sweet" data-f="sweet" maxlength="80" value="${E(x.sweet)}" placeholder="Vyber si teď, dej si později" autocomplete="off">`,
  midday:tick('lunch','Pořádný oběd','S pořádnou porcí bílkovin')+`<label class="fl" for="d-food">Co to bylo, když to chci zapsat</label><input type="text" id="d-food" data-f="food" maxlength="200" value="${E(x.food)}" autocomplete="off">`,
  afternoon:tick('snack','Dobrá svačina')+tick('sweetOk',x.sweet?`Vychutnala jsem si: ${E(x.sweet)}`:'Vychutnala jsem si svoje sladké')+tick('home','Deset minut pro domov')+(nk?tick('nik',`${E(cfg().baby||'Malá')}: ${E(nk.t)}`,`${E(nk.do)} <i lang="en">${E(nk.say)}</i>`):'')+`<p class="sub">Tento týden je moje</p>`+tick('wk:laundry','Prádlo, od pračky až po skříň','',!!W.laundry)+tick('wk:beds','Povlečení a ručníky','',!!W.beds)+(kidWeek(sel)||(w===7&&kidWeek(add(sel,1)))?two('d-two',kidWeek(sel)?wid(sel):wid(add(sel,1)),!kidWeek(sel)):''),
  evening:tick('pD','Bílkoviny k večeři')+(st!=null?tick('stepsOk',`${(+st).toLocaleString('cs-CZ')} kroků`,'Z Garminu',stepsOk(sel)):tick('stepsOk','7 000 kroků'))+tick('squats','100 dřepů','Bonus')+tick('stretch','Protažení nebo lehké činky','Bonus')+glow(p,'pm')+`<label class="fl" for="d-line">Dnes jsem udělala důležitou věc, a to:</label><textarea id="d-line" data-f="line" maxlength="280">${E(x.line)}</textarea>`};
 const names={morning:'Ráno',midday:'Poledne',afternoon:'Odpoledne',evening:'Večer'},order=['morning','midday','afternoon','evening'],i=order.indexOf(nowB);
 $('#day').innerHTML=`<h2>${isT?'Dnes':DL[w-1]}</h2><p id="kidline">${isT?DL[w-1]+', ':''}${dm(sel)}. ${kidLine()}</p><div class="evs">${es.map(e=>`<button class="e" data-ev="${E(e.id)}"><span>${E(e.time||(e.type==='travel'?'Cesta':''))}</span><span>${E(e.title)}${e.note?`<br><small class="m">${E(e.note)}</small>`:''}</span></button>`).join('')}${due.map(t=>`<button class="tk" data-idone="${E(t.id)}" aria-pressed="${!!t.done}"><span class="bx"></span><span>${E(t.title)}<small>${t.wk?'Z týdenního seznamu':'Podcast'}${t.date<sel?', mělo být '+(t.wk?'':'do ')+dm(t.date):''}</small></span></button>`).join('')}${packs().filter(p=>sel>=add(p.e.date,-1)&&sel<=(p.e.end||p.e.date)).map(p=>`<button class="e" data-go="s-pack"><span>Kufr</span><span>Sbaleno ${packN(p.list)}</span></button>`).join('')}<button class="lk" style="padding-left:0" id="addev">Přidat událost</button></div><div id="mov"><h3>Pohyb</h3><div class="chips">${WORK.map(([k,n])=>`<button data-work="${k}" aria-pressed="${works(sel).includes(k)}">${n}</button>`).join('')}</div>${(S.garmin.acts?.[sel]||[]).length?`<p class="note">Z Garminu: ${S.garmin.acts[sel].map(a=>`${E(a.n)}, ${E(a.m)} min`).join('; ')}</p>`:''}</div>`+wend(w)
 +[...order.slice(i),...order.slice(0,i)].map(k=>`<details data-b="${k}" ${(openBlock[k]??k===nowB)?'open':''}><summary><h3>${names[k]}</h3><span class="m">${sum[k].filter(Boolean).join(', ')}</span></summary><div class="in">${B[k]}</div></details>`).join('')}

function look(){const i=+cur.slice(5)-1,[ph,mo,ac,po]=LOOK[i];$('#mname').textContent=MN[i];$('#motto').textContent=mo;$('#brand').textContent=cur.slice(0,4);document.documentElement.style.setProperty('--acc',ac);$('#photo').style.backgroundImage=pic(ph)?`url(${pic(ph)})`:'';$('#photo').style.backgroundPosition=po||''}
let raf,down=false;
function draw(){if(down){pending=true;return}
 if(document.activeElement?.closest?.('#page')&&/INPUT|TEXTAREA/.test(document.activeElement.tagName)){pending=true;calendar();goals();lines();return}
 cancelAnimationFrame(raf);raf=requestAnimationFrame(paint)}
function paint(){const qv=[...document.querySelectorAll('[data-q] input,[data-pq] input,[data-pn] textarea')].map(i=>[i.id,i.value]);const a=document.activeElement,key=a?.closest?.('#page')&&[...a.attributes].find(t=>/^data-/.test(t.name));pending=false;look();calendar();goals();lines();day();weekList();more();for(const[i,v]of qv){const el=document.getElementById(i);if(el)el.value=v}
 if(key)document.querySelector(`#page [${key.name}="${CSS.escape(key.value)}"]`)?.focus({preventScroll:true})}

/* ---------- actions ---------- */
function openEv(id,date){edId=id||null;const e=id?S.events[id]:{date,type:'family'};$('#edh').textContent=id?'Upravit událost':'Přidat do měsíce';
 for(const k of['title','date','end','time','type','rep','until','note'])$('#e-'+k).value=e[k]||(k==='type'?'other':'');
 $('#e-del').hidden=!id;$('#unl').hidden=!e.rep;$('#e-err').textContent='';$('#ed').showModal();if(!id)$('#e-title').focus()}
$('#e-rep').onchange=e=>$('#unl').hidden=!e.target.value;
$('#e-cancel').onclick=()=>$('#ed').close();
$('#e-del').onclick=()=>{const id=edId,was=S.events[id];$('#ed').close();if(save('events',id,null))toast('Smazáno',()=>save('events',id,was))};
$('#ef').onsubmit=e=>{e.preventDefault();const v={};for(const k of['title','date','end','time','type','rep','until','note'])v[k]=$('#e-'+k).value.trim();
 if(!v.title||!isDate(v.date))return $('#e-err').textContent='Chybí název nebo datum.';
 if(v.end&&v.end<v.date)return $('#e-err').textContent='Poslední den je dřív než první.';
 if(v.until&&v.until<v.date)return $('#e-err').textContent='Opakování končí dřív, než začne.';
 if(!v.rep)v.until='';
 if(save('events',edId||Date.now().toString(36)+Math.random().toString(36).slice(2,6),v)){sel=v.date;cur=sel>='2027-01-01'?sel.slice(0,7):cur;$('#ed').close();draw()}};
const go=n=>{const p=pd(cur+'-01');p.setMonth(p.getMonth()+n);cur=iso(p).slice(0,7);editing=false;draw()};
$('#prev').onclick=()=>go(-1);$('#next').onclick=()=>go(1);$('#now').onclick=()=>{sel=today();cur=startMonth();openBlock={};draw()};
$('#editgoals').onclick=()=>{editing=!editing;draw()};
document.addEventListener('toggle',e=>{const b=e.target.dataset?.b;if(b&&openBlock[b]!==e.target.open){openBlock[b]=e.target.open;const s=/^glow/.test(b)&&e.target.querySelector('small');if(s)s.textContent=s.textContent.replace(/(skrýt|ukázat kroky)$/,e.target.open?'skrýt':'ukázat kroky')}},true);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const s=b.dataset;
 if(b.id==='addev')return openEv(null,sel);
 if(s.go==='more')return menu(b.getAttribute('aria-expanded')!=='true');
 if(s.go){menu(false);if(s.go==='left')return scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
 if(s.go)return document.getElementById(s.go).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
 if(s.ev)return s.ev.startsWith('i:')?openIt(s.ev.slice(2)):openEv(s.ev);
 if(s.it)return openIt(s.it);
 if(s.inew)return openIt(null,s.inew);
 if(s.wgo){sel=s.wgo;const m=sel.slice(0,7);cur=m<startMonth()?startMonth():m;openBlock={};return paint()}
 if(s.wold){const free=WMAX-wkOf(wid(sel)).filter(x=>!x.done).length,L=wkOld();if(s.wold==='drop'){L.forEach(({id,...x})=>save('items',id,{...x,off:true}));return toast('Dobře, nechávám to být')}
  L.slice(0,free).forEach(({id,...x})=>save('items',id,{...x,week:wid(sel),day:'0'}));return L.length>free?toast('Přesunula jsem jen část, víc než deset věcí na týden nedávej'):undefined}
 if(s.idone){const t=S.items[s.idone];return save('items',s.idone,{...t,done:!t.done,doneAt:t.done?'':today()})}
 if(s.iep){const t=S.items[s.iep];return openIt(s.iep,'ep',t)}
 if(s.say)return say(s.say);
 if(s.lesson){openEv(null,sel>=today()?sel:today());$('#e-title').value=(cfg().kid?.name||'')+', lekce parkouru';$('#e-type').value='family';return}
 if(s.fr){const[w,i]=s.fr.split(':'),W=S.weeks[w]||{},a=W.fr||[];return save('weeks',w,{...W,fr:a.includes(+i)?a.filter(x=>x!==+i):[...a,+i]})}
 if(s.wt){const[w,k]=s.wt.split(':'),W=S.weeks[w]||{};return save('weeks',w,{...W,[k]:!W[k]})}
 if(s.day){const same=sel===s.day;sel=s.day;if(!same)openBlock={};paint();if(innerWidth<=1000)$('#day').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});return}
 if(s.tk){const[a,k]=s.tk.split(':');
  if(a==='wk'){const w=wid(sel),W=S.weeks[w]||{};return save('weeks',w,{...W,[k]:!W[k]})}
  if(a==='set')return save('settings','main',{...cfg(),[k]:k==='led'?(cfg().led?'':today()):!cfg()[k]});
  if(a==='stepsOk'&&+steps(sel)>=7000)return toast('Kroky se berou z Garminu');
  return setDay({[a]:!D(sel)[a]})}
 if(s.we){const w=wid(sel),W=S.weeks[w]||{},A={...W.we};if(s.we==='reset')return save('weeks',w,{...W,we:{}});if(s.we in A)A[s.we]=!A[s.we];else if(Object.keys(A).length<2)A[s.we]=false;return save('weeks',w,{...W,we:A})}
 if(s.fmore){foodTurn[s.fmore]=(foodTurn[s.fmore]||0)+1;return foodSec()}
 if(s.fadd){const[k,i]=s.fadd.split(':'),have=new Set(items('shop').filter(x=>!x.done).map(x=>x.title.toLowerCase())),L=(S.plans.food?.[k]?.[+i]?.s||[]).filter(x=>!have.has(x.toLowerCase()));if(!L.length)return toast('Všechno už na seznamu je');const at=Date.now();if(L.map((x,j)=>save('items',newId()+j,{kind:'shop',title:x,at:at+j})).every(Boolean))toast('Přidáno na nákupní seznam');return}
 if(s.sclear){const L=items('shop').filter(x=>x.done);L.forEach(x=>save('items',x.id,null));return toast('Koupené věci jsou pryč',()=>L.forEach(({id,...x})=>save('items',id,x)))}
 if(s.work){if(autoWork(sel).includes(s.work))return toast('Tohle se bere z Garminu');const a=D(sel).work||[];return setDay({work:a.includes(s.work)?a.filter(x=>x!==s.work):[...a,s.work]})}
 if(s.gs){const[sl,...r]=s.gs.split(':'),id=r.join(':'),k='glow_'+sl,a=D(sel)[k]||[];return setDay({[k]:a.includes(id)?a.filter(x=>x!==id):[...a,id]})}
 const G=[...(S.months[cur]?.goals||[])];
 if(s.once){const[i,k]=s.once.split(':');G[i]={...G[i],[k]:!G[i][k]};if(k==='done'&&G[i].done)G[i].planned=true;return setMonth({goals:G})}
 if(s.gt){const[i,n]=s.gt.split(':');G[i]={...G[i],t:Math.max(1,Math.min(62,G[i].t+ +n))};return setMonth({goals:G})}
 if(s.gset){const[i,n]=s.gset.split(':');G[i]={...G[i],t:+n,eased:true};return setMonth({goals:G})}
 if(s.gdel){const was=[...G];G.splice(+s.gdel,1);if(setMonth({goals:G}))toast('Odebráno',()=>setMonth({goals:was}));return}
 if(s.gadd){editing=true;return setMonth({goals:[...G,{k:s.gadd,t:s.gadd==='move'?10:s.gadd==='strength'?4:12}]})}
 if(s.gcopy)return setMonth({goals:prevGoals().map(({from,eased,...g})=>g)})});
document.addEventListener('change',e=>{const s=e.target.dataset||{},v=e.target.value?.trim();if(s.f)setDay({[s.f]:v});if(s.wf){const w=s.wk;save('weeks',w,{...S.weeks[w],[s.wf]:v})}});
addEventListener('pointerdown',()=>down=true,true);for(const x of['pointerup','pointercancel'])addEventListener(x,()=>setTimeout(()=>{down=false;if(pending)draw()},0),true);
document.addEventListener('focusout',()=>setTimeout(()=>{if(pending)draw()},0));
let seen=today();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==seen){if(sel===seen)sel=today();seen=today();draw()}});

/* ---------- everything below the month: one kind of record, one small editor ---------- */
const items=k=>Object.entries(S.items).filter(([,x])=>x.kind===k).map(([id,x])=>({id,...x}));
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const kc=n=>Math.round(+n||0).toLocaleString('cs-CZ')+' Kč';
const wmon=w=>add(mon(w.slice(0,4)+'-01-04'),(+w.slice(5)-1)*7);
const span=m=>{const e=add(m,6);return(m.slice(5,7)===e.slice(5,7)?pd(m).getDate()+'.':dm(m))+' až '+dm(e)};
const STATUS={plan:'Naplánováno',rec:'Natočeno',out:'Venku'},BOOK={want:'Chci přečíst',now:'Právě čtu',read:'Přečteno'};
const WDAY={0:'Kdykoli',1:'Pondělí',2:'Úterý',3:'Středa',4:'Čtvrtek',5:'Pátek',6:'Sobota',7:'Neděle'},WMAX=10;let wkDay='0';
const FORM={
 ep:{h:'Epizoda',f:[['title','Název nebo téma','text',1],['date','Kdy vychází','date'],['status','Stav','sel',0,STATUS],['note','Poznámka','area']]},
 topic:{h:'Téma do banky',f:[['title','Téma','text',1],['note','Poznámka, otázky, odkaz','area']]},
 tip:{h:'Tip do banky',f:[['title','Tip','text',1],['note','Odkaz, od koho, proč ho doporučuju','area']]},
 wk:{h:'Úkol na týden',f:[['title','Co chci udělat','text',1],['day','Kdy','sel',0,WDAY]]},
 shop:{h:'Na nákup',f:[['title','Co koupit','text',1]]},
 todo:{h:'Úkol k podcastu',f:[['title','Co zařídit','text',1],['date','Do kdy','date']]},
 inc:{h:'Příjem z podcastu',f:[['amt','Kolik z toho je tvoje, před zdaněním (Kč)','num',1],['date','Kdy','date',1],['note','Od koho nebo za co','text']]},
 acct:{h:'Kolik leží na účtu firmy',f:[['amt','Zůstatek (Kč)','num',1],['date','Ke dni','date',1]]},
 trick:{h:'Trik, na kterém teď pracuje',f:[['title','Trik','text',1],['date','Kdy ho dal','date']]},
 book:{h:'Knížka',f:[['title','Název','text',1],['author','Autor','text'],['status','Stav','sel',0,BOOK],['note','Proč mě zaujala','area'],['img','Obálka z telefonu nebo počítače','img']]},
 vis:{h:'Obrázek na nástěnku',f:[['title','Co na něm je','text',1],['img','Obrázek','img']]}};
/* the short list for one week: at most ten open things, some of them tied to a day */
const wkOf=w=>items('wk').filter(x=>x.week===w).sort((a,b)=>!!a.done-!!b.done||(+a.day||8)-(+b.day||8)||(a.at||0)-(b.at||0)),wkOld=()=>items('wk').filter(x=>x.week<wid(today())&&!x.done&&!x.off).sort((a,b)=>(a.at||0)-(b.at||0));
function weekList(){const w=wid(sel),now=wid(today()),nx=wid(add(today(),7)),L=wkOf(w),open=L.filter(x=>!x.done).length,old=w===now?wkOld():[],td=dow(today());
 const chip=x=>{const d=+x.day;if(!d)return'';const late=!x.done&&(w<now||(w===now&&d<td)),t=w===now&&d===td&&!x.done;return`<i class="dy${t?' t':late?' l':''}" title="${WDAY[d]}">${t?'Dnes':DN[d-1]}</i>`};
 $('#wkl').innerHTML=`<div class="hd"><h2>${w===now?'Tento týden':w===nx?'Příští týden':'Týden '+span(mon(sel))}</h2>${w===now?`<button class="lk" data-wgo="${mon(add(today(),7))}">Příští týden</button>`:`<button class="lk" data-wgo="${today()}">Tento týden</button>`}</div>
 ${old.length?`<p class="old">Z minula zbylo: ${E(old.map(x=>x.title).join(', '))}<br><button class="lk" data-wold="move">Přesunout sem</button><button class="lk" data-wold="drop">Nechat být</button></p>`:''}
 <div class="wl">${L.map(x=>`<div><button class="ck" data-idone="${E(x.id)}" aria-pressed="${!!x.done}" aria-label="Hotovo: ${E(x.title)}"><span class="bx"></span></button><button class="tt" data-it="${E(x.id)}"><b>${E(x.title)}</b></button>${chip(x)}</div>`).join('')}</div>
 ${open>=WMAX?'<p class="mu">Deset věcí na týden stačí. Další přidáš, až něco dokončíš nebo smažeš.</p>':`<form class="quick" data-q="wk"><label class="vh" for="q-wk">Co chci udělat</label><input id="q-wk" maxlength="80" placeholder="${w===now||w===nx?`Co chci ${w===nx?'příští':'tento'} týden udělat`:'Co chci ten týden udělat'}" autocomplete="off"><label class="vh" for="wk-day">Který den</label><select id="wk-day">${Object.entries(WDAY).map(([v,n])=>`<option value="${v}"${v===wkDay?' selected':''}>${n}</option>`).join('')}</select><button>Přidat</button></form>`}`;
 $('#wk-day')?.addEventListener('change',e=>wkDay=e.target.value)}
let itId=null,itKind='',itImg='';
function openIt(id,kind,pre){const x=S.items[id]||{date:kind==='inc'||kind==='acct'?today():''};itId=id;itKind=kind||x.kind;itImg=x.img||'';const F=FORM[itKind],isNew=!S.items[id]||(pre&&pre.kind!==itKind);
 $('#itf').innerHTML=`<h2 id="ith">${F.h}</h2>`+F.f.map(([k,l,t,r,o])=>`<label class="w">${l}${t==='sel'?`<select id="i-${k}">${Object.entries(o).map(([v,n])=>`<option value="${v}" ${x[k]===v?'selected':''}>${n}</option>`).join('')}</select>`:t==='area'?`<textarea id="i-${k}" maxlength="600">${E(x[k])}</textarea>`:t==='img'?`<input id="i-img" type="file" accept="image/*">`:`<input id="i-${k}" type="${t==='date'?'date':'text'}" ${t==='num'?'inputmode="decimal"':''} maxlength="160" value="${E(x[k])}" autocomplete="off">`}</label>`).join('')
 +`<p id="i-err" class="w" role="alert"></p><div class="w row"><button class="btn">Uložit</button><button type="button" class="lk" id="i-cancel">Zrušit</button>${isNew?'':'<button type="button" class="lk" id="i-del">Smazat</button>'}</div>`;
 $('#i-cancel').onclick=()=>$('#it').close();
 if($('#i-del'))$('#i-del').onclick=()=>{const i=itId,was=S.items[i];$('#it').close();if(save('items',i,null))toast('Smazáno',()=>save('items',i,was))};
 if($('#i-img'))$('#i-img').onchange=async e=>{try{itImg=await shrink(e.target.files[0],itKind==='vis'?520:260);$('#i-err').textContent=''}catch(_){$('#i-err').textContent='Tenhle obrázek se nepodařilo otevřít. Zkus JPG nebo PNG.'}};
 $('#it').showModal();$('#itf').querySelector('input').focus()}
async function shrink(f,w){const u=URL.createObjectURL(f),im=new Image();im.src=u;try{await im.decode();const k=Math.min(1,w/im.width),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.78)}finally{URL.revokeObjectURL(u)}}
$('#itf').onsubmit=e=>{e.preventDefault();const F=FORM[itKind],v={...S.items[itId],kind:itKind};
 for(const[k,,t]of F.f){if(t==='img')v.img=itImg;else{const s=$('#i-'+k).value.trim();if(t==='num'){const n=+s.replace(/[\s\u00a0.]/g,'').replace(',','.');if(!s||!isFinite(n)||n<0)return $('#i-err').textContent='Napiš částku jako číslo, třeba 45 000.';v[k]=n}else v[k]=s}}
 if('title'in v&&!v.title)return $('#i-err').textContent='Ještě chybí název.';
 if((itKind==='inc'||itKind==='acct')&&!isDate(v.date))return $('#i-err').textContent='Ještě chybí datum.';
 if(itKind==='vis'&&!v.img)return $('#i-err').textContent='Ještě vyber obrázek.';
 if(itKind==='trick')v.done=!!v.date;
 if(save('items',itId||newId(),v)){$('#it').close();draw()}};
document.addEventListener('submit',e=>{const k=e.target.dataset?.q;if(!k)return;e.preventDefault();const i=e.target.querySelector('input'),t=i.value.trim();if(!t)return;if(save('items',newId(),{kind:k,title:t,at:Date.now(),...(k==='wk'?{week:wid(sel),day:wkDay}:{})})){i.value='';wkDay='0';paint();document.getElementById('q-'+k)?.focus({preventScroll:true})}});
const quick=(k,l,ph)=>`<form class="quick" data-q="${k}"><label class="vh" for="q-${k}">${l}</label><input id="q-${k}" maxlength="160" placeholder="${ph}" autocomplete="off"><button>Přidat</button></form>`;
const byDate=(a,b)=>(a.date||'9')<(b.date||'9')?-1:1;

/* the past week, from Garmin and from what was ticked */
function weekSec(){
 const ids=Object.keys(S.garmin).filter(k=>/^review-/.test(k)).map(k=>k.slice(7)).sort(),w=ids.filter(x=>x<=wid(sel)).at(-1)||ids[0],r=S.garmin['review-'+w];
 let h='<h2>Jak se mi dařilo</h2>';
 if(!r)h+='<p class="empty">Každou neděli večer tu bude pár čísel z hodinek, jeden závěr a jeden krok.</p>';
 else{const m=wmon(w),ds=[0,1,2,3,4,5,6].map(i=>add(m,i)),G=S.garmin.days||{},avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
  const st=ds.map(d=>+G[d]?.steps).filter(x=>x>=1000),sl=ds.map(d=>+G[d]?.sleep).filter(x=>x>0),a=avg(st),s=avg(sl),tr=ds.reduce((n,d)=>n+works(d).length,0),W=S.garmin.weight||{},wd=Object.keys(W).filter(d=>d<=ds[6]).sort().at(-1);
  h+=`<p class="mu">Týden ${span(m)}</p><dl class="nums"><div><dt>Tréninky</dt><dd>${tr}</dd></div><div><dt>Kroky za den</dt><dd>${a?(Math.round(a/100)*100).toLocaleString('cs-CZ'):'–'}</dd>${st.length&&st.length<7?`<dd class="mu">${st.length>1&&st.length<5?'ze':'z'} ${pl(st.length,'dne','dnů','dnů')} s hodinkami</dd>`:''}</div><div><dt>Spánek</dt><dd>${s?`${Math.floor(Math.round(s*60)/60)}:${pad(Math.round(s*60)%60)}`:'–'} <small>h</small></dd></div>${wd?`<div><dt>Váha</dt><dd>${W[wd].toLocaleString('cs-CZ')} <small>kg</small></dd><dd class="mu">${dm(wd)}</dd></div>`:''}</dl><p class="say">${E(r.say)}</p><p class="stp"><b>Další krok</b> ${E(r.step)}</p>`}
 $('#s-week').innerHTML=h}

function podSec(){
 const eps=items('ep').filter(e=>e.date?.slice(0,7)===cur).sort(byDate),un=items('ep').filter(e=>!e.date),live=[...new Map(Object.entries(S.events).filter(([,e])=>e.type==='podcast'&&e.date?.slice(0,7)===cur).map(([id,e])=>[id,{id,...e}])).values()].sort(byDate),top=items('topic').sort((a,b)=>(b.at||0)-(a.at||0)),tips=items('tip').sort((a,b)=>(b.at||0)-(a.at||0)),tipL=x=>`<div class="ln"><button class="ck" data-idone="${E(x.id)}" aria-pressed="${!!x.done}" aria-label="Použito v epizodě: ${E(x.title)}"><span class="bx"></span></button><button class="tt" data-it="${E(x.id)}"><b>${E(x.title)}</b><i>${x.done?'použito '+dm(x.doneAt):E((x.note||'').slice(0,60))}</i></button></div>`,used=tips.filter(x=>x.done),todo=items('todo').sort((a,b)=>!!a.done-!!b.done||byDate(a,b)).filter(t=>!t.done||t.doneAt>=add(today(),-7));
 const inc=items('inc').filter(x=>x.date?.slice(0,4)==='2027').sort((a,b)=>a.date<b.date?1:-1),sum=inc.reduce((s,x)=>s+x.amt,0),GOAL=+cfg().goal||0,t=today(),left=t<'2027-01-01'?12:t>'2027-12-31'?0:12-pd(t).getMonth(),by=MN.map((_,i)=>inc.filter(x=>+x.date.slice(5,7)===i+1).reduce((s,x)=>s+x.amt,0)),mx=Math.max(GOAL/12,...by),ac=S.items.acct;
 $('#s-pod').innerHTML=`<h2>${E(cfg().pod||'Podcast')}</h2><div class="cols">
 <div><div class="hd"><h3>Epizody v ${ML[+cur.slice(5)-1]}</h3><button class="lk" data-inew="ep">Přidat epizodu</button></div>
 ${[...live.map(e=>`<button class="ln" data-ev="${E(e.id)}"><span>${pd(e.date).getDate()}. ${+e.date.slice(5,7)}.</span><b>${E(e.title)}</b><i></i></button>`),...eps.map(e=>`<button class="ln" data-it="${E(e.id)}"><span>${pd(e.date).getDate()}. ${+e.date.slice(5,7)}.</span><b>${E(e.title)}</b><i>${STATUS[e.status]||''}</i></button>`),...un.map(e=>`<button class="ln" data-it="${E(e.id)}"><span>?</span><b>${E(e.title)}</b><i>bez data</i></button>`)].join('')}${eps.length||un.length?'':'<p class="empty">Žádná epizoda tu zatím není. Přidej ji, nebo zařaď téma z banky.</p>'}</div>
 <div><h3>K zařízení</h3>${todo.map(x=>`<div class="ln"><button class="ck" data-idone="${E(x.id)}" aria-pressed="${!!x.done}" aria-label="Hotovo: ${E(x.title)}"><span class="bx"></span></button><button class="tt" data-it="${E(x.id)}"><b>${E(x.title)}</b><i>${x.date?'do '+dm(x.date):''}</i></button></div>`).join('')}${quick('todo','Nový úkol','Co je potřeba zařídit')}</div></div>
 <div class="cols"><div><h3>Banka témat</h3>${top.map(x=>`<div class="ln"><button class="tt" data-it="${E(x.id)}"><b>${E(x.title)}</b>${x.note?`<i>${E(x.note.slice(0,60))}</i>`:''}</button><button class="lk" data-iep="${E(x.id)}" aria-label="Zařadit do epizod: ${E(x.title)}">Zařadit</button></div>`).join('')||'<p class="empty">Napadne tě téma ve frontě na kafe? Patří sem.</p>'}${quick('topic','Nové téma','Nové téma')}</div>
 <div><h3>Banka tipů</h3>${tips.filter(x=>!x.done).map(tipL).join('')||'<p class="empty">Co bys doporučila posluchačkám? Knížka, místo, věc. Až tip v epizodě zazní, odškrtni ho.</p>'}${quick('tip','Nový tip','Nový tip')}${used.length?`<details id="used"${$('#used')?.open?' open':''}><summary>Použité tipy (${used.length})</summary>${used.map(tipL).join('')}</details>`:''}</div></div>`;
 $('#s-mil').hidden=$('[data-go=s-mil]').hidden=!GOAL;$('#s-mil').innerHTML=`<div id="mil"><div class="hd"><h2>${E(cfg().goalName||'Příjmy')}</h2><button class="lk" data-inew="inc">Přidat příjem</button></div><p class="big">${kc(sum)} <small>z ${kc(GOAL)} před zdaněním</small></p><div class="bar"><i style="width:${Math.min(100,sum/(GOAL||1)*100)}%"></i></div>
 <p class="mu">${sum>=GOAL?'Máš to. Cíl je splněný.':left?`Zbývá ${kc(GOAL-sum)}, to je v průměru ${kc((GOAL-sum)/left)} měsíčně do konce roku.`:`Do cíle chybělo ${kc(GOAL-sum)}.`}</p>
 <div class="yr">${by.map((v,i)=>`<div title="${MN[i]}: ${kc(v)}"><span><i style="height:${v?Math.max(4,v/mx*100):0}%"></i></span><b>${i+1}.</b><small>${v?Math.round(v/1000)+' tis.':''}</small></div>`).join('')}</div>
 ${inc.slice(0,6).map(x=>`<button class="ln" data-it="${E(x.id)}"><span>${pd(x.date).getDate()}. ${+x.date.slice(5,7)}.</span><b>${kc(x.amt)}</b><i>${E(x.note)}</i></button>`).join('')}
 <button class="ln" data-acct="1"><b>Na účtu firmy teď leží</b><i>${ac?`${kc(ac.amt)}, k ${dm(ac.date)}`:'zapsat zůstatek'}</i></button></div>`}

const planOf=(k,w)=>{const a=Object.keys(S.plans).filter(x=>S.plans[x][k]).sort();const id=a.includes(w)?w:a.find(x=>x>w)||a.at(-1);return id?{id,...S.plans[id][k]}:null};
const nikOn=d=>S.plans[wid(d)]?.nik?.items?.find(x=>x.d===dow(d));
function two(id,w,sun){const W=S.weeks[w]||{};return`<label class="fl" for="${id}">${E(cfg().kid.name)} a já, náš společný čas ${sun?'příští':'tento'} týden</label><input type="text" id="${id}" data-wf="two" data-wk="${w}" maxlength="120" value="${E(W.two)}" placeholder="Co si vybral a který den" autocomplete="off">`+(W.two?`<button class="tk" data-wt="${w}:twoOk" aria-pressed="${!!W.twoOk}"><span class="bx"></span><span>Stihli jsme to</span></button>`:'')}
function kidsSec(){const p=planOf('nik',wid(sel)),k=cfg().kid;let h='<h2>Děti</h2><div class="cols">';
 h+=`<div><h3>${E(cfg().baby||'Malá')} a angličtina</h3>${p?`<p class="mu">${E(p.theme)}, ${span(wmon(p.id))}</p>${p.items.map(x=>{const d=add(wmon(p.id),x.d-1);return`<div class="act ${d===today()?'now':''}"><span>${DN[x.d-1]}</span><div><b>${E(x.t)}</b><p>${E(x.do)}</p><p class="en" lang="en">${E(x.say)}</p></div>${D(d).nik?'<i>hotovo</i>':''}</div>`}).join('')}`:'<p class="empty">Pošli mi fotku krabic a připravím první týden.</p>'}</div>`;
 if(k){let m=mon(sel);while(!kidWeek(m))m=add(m,7);const w=wid(m),tr=items('trick'),act=tr.filter(t=>!t.done),ok=tr.filter(t=>t.done).sort((a,b)=>a.date<b.date?1:-1),les=Object.entries(S.events).filter(([,e])=>/parkour/i.test(e.title)&&(e.rep==='weekly'?(!e.until||e.until>=today()):e.date>=today())).map(([id,e])=>({id,...e})).sort(byDate),hist=Object.keys(S.weeks).filter(x=>S.weeks[x].two&&S.weeks[x].twoOk).sort().reverse();
  h+=`<div><h3>${E(k.name)}</h3><p class="mu">Týden s ním: ${span(m)}</p><div class="lt">${two('k-two',w,m>today())}</div>${hist.slice(0,5).map(x=>`<div class="ln"><b>${E(S.weeks[x].two)}</b><i>${span(wmon(x))}</i></div>`).join('')}
  <div class="hd"><h3>Parkour</h3><button class="lk" data-lesson="1">Přidat lekci</button></div>${les.slice(0,4).map(e=>`<button class="ln" data-ev="${E(e.id)}"><span>${e.rep==='weekly'?DN[dow(e.date)-1]:pd(e.date).getDate()+'. '+ +e.date.slice(5,7)+'.'}</span><b>${E(e.title)}</b><i>${E(e.time)}${e.rep==='weekly'?' každý týden':''}</i></button>`).join('')}
  ${act.map(t=>`<button class="ln" data-it="${E(t.id)}"><b>Teď pracuje na: ${E(t.title)}</b><i>dal ho?</i></button>`).join('')}${ok.map(t=>`<button class="ln" data-it="${E(t.id)}"><b>${E(t.title)}</b><i>umí od ${dm(t.date)}</i></button>`).join('')}${act.length?'':'<button class="lk" style="padding-left:0" data-inew="trick">Zapsat trik, který chce umět</button>'}</div>`}
 $('#s-kids').innerHTML=h+'</div>'}

/* food: ideas, never a plan. The texts are private (plans/food); each week shows another few of them */
const foodTurn={},FOOD=[['b','Snídaně',2],['l','Oběd',2],['d','Večeře',4],['s','Svačina',2]];
const few=(a,n,turn)=>{const L=a.length,from=(diff(mon(sel),'2026-12-28')/7+turn)*n;return Array.from({length:Math.min(n,L)},(_,i)=>(((from+i)%L)+L)%L)};
function foodSec(){const F=S.plans.food||{},shop=items('shop').sort((a,b)=>!!a.done-!!b.done||(a.at||0)-(b.at||0)),tips=F.tips||[],kid=cfg().kid&&kidWeek(sel),any=FOOD.some(([k])=>F[k]?.length);
 $('#s-food').innerHTML=`<h2>Jídlo</h2><p class="mu">Jen inspirace, žádný plán. Vezmi si, co se ti hodí.${kid?` ${E(cfg().kid.name)} je tenhle týden tady, počítej s porcí navíc.`:''}</p>
 ${tips.length?`<div class="tips">${few(tips,3,foodTurn.tips||0).map(i=>`<p>${E(tips[i])}</p>`).join('')}</div><button class="lk" data-fmore="tips">Ukázat jiné tři</button>`:''}
 <div class="cols"><div><div class="hd"><h3>Na co mít chuť</h3>${any?'<button class="lk" data-fmore="ideas">Jiné nápady</button>':''}</div>${any?FOOD.filter(([k])=>F[k]?.length).map(([k,n,c])=>`<h4>${n}</h4>${few(F[k],c,foodTurn.ideas||0).map(i=>{const x=F[k][i];return`<div class="ln"><div class="fd"><b>${E(x.n)}</b><p>${E(x.h)}</p></div>${x.s?.length?`<button class="lk" data-fadd="${k}:${i}" aria-label="Přidat na nákup: ${E(x.n)}">Na nákup</button>`:''}</div>`}).join('')}`).join(''):'<p class="empty">Nápady sem teprve přijdou.</p>'}</div>
 <div><div class="hd"><h3>Nákupní seznam</h3>${shop.some(x=>x.done)?'<button class="lk" data-sclear="1">Smazat koupené</button>':''}</div>${shop.map(x=>`<div class="ln"><button class="ck" data-idone="${E(x.id)}" aria-pressed="${!!x.done}" aria-label="Koupeno: ${E(x.title)}"><span class="bx"></span></button><button class="tt" data-it="${E(x.id)}"><b>${E(x.title)}</b></button></div>`).join('')||'<p class="empty">Seznam je prázdný. Napiš, co chybí, nebo přidej suroviny u nápadu.</p>'}${quick('shop','Co koupit','Co koupit')}</div></div>`}

const canSay='speechSynthesis'in window&&'SpeechSynthesisUtterance'in window;
function say(t){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';u.rate=.85;const v=speechSynthesis.getVoices().find(v=>/^fr/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}
function frSec(){const p=planOf('fr',wid(sel));if(!p)return $('#s-fr').innerHTML='<h2>Francouzština</h2><p class="empty">Fráze na tenhle týden ještě nejsou připravené.</p>';const kn=S.weeks[p.id]?.fr||[],even=+p.id.slice(5)%2===0;
 $('#s-fr').innerHTML=`<h2>Francouzština</h2><p class="mu">${E(p.topic)}, ${span(wmon(p.id))}. ${even?'V autě máš lekci s Claudem.':'V autě máš Fluently.'}</p><div class="phr">${p.items.map(([f,c],i)=>`<div><p lang="fr">${E(f)}</p><p class="mu">${E(c)}</p><div class="row">${canSay?`<button class="lk" data-say="${E(f)}" aria-label="Přehrát: ${E(f)}">Přehrát</button>`:''}<button class="lk kn" data-fr="${p.id}:${i}" aria-pressed="${kn.includes(i)}">${kn.includes(i)?'Umím':'Už to umím'}</button></div></div>`).join('')}</div>`}

function bookSec(){const a=items('book').sort((x,y)=>['now','want','read'].indexOf(x.status)-['now','want','read'].indexOf(y.status)),C=['#35231B','#7A2E33','#7B5A47','#3F4A3A','#2F4858'];
 $('#s-books').innerHTML=`<div class="hd"><h2>Knížky, ke kterým se chci vrátit</h2><button class="lk" data-inew="book">Přidat knížku</button></div>${a.length?`<div class="shelf">${a.map(b=>`<button data-it="${E(b.id)}"><span class="cov" style="background:${C[[...b.title].reduce((s,c)=>s+c.charCodeAt(0),0)%5]}">${/^data:image\/|^img\//.test(b.img||'')?`<img src="${E(b.img)}" alt="">`:`<b>${E(b.title)}</b><small>${E(b.author)}</small>`}</span><span class="cap">${E(b.title)}<small>${BOOK[b.status]||''}</small></span></button>`).join('')}</div>`:'<p class="empty">Polička čeká na první knížku. Přidej ji tady, nebo mi napiš název do chatu a dodám ji i s obálkou.</p>'}`}

/* the pins of the Pinterest board "2027 vision board", in its order */
const BOARD=[['02','Cleaning and decluttering'],['03','Večer s LED maskou'],['04','Speak less, listen more. React less, observe more.'],['05','Buy less. Buy better.'],['06','Results require routine.'],['07','Clean space, clear mind.'],['08','I am reliable.'],['09','Žena v kanceláři'],['10','Kluk ve skoku přes zábradlí'],['11','Miminko s knížkou'],['12','Žena na běžeckém pásu'],['13','Dlouhé vlasy a černé sako'],['14','Žena v kavárně'],['15','Káva a čas pro sebe'],['16','Dlouhý vínový kabát'],['17','Elle parle français.'],['18','5 ways to raise a bilingual child'],['19','Knížka v posteli'],['20','Investice, svíčky a zápisník'],['21','Víno u ohně před chatou'],['22','Dětská ruka na okénku letadla'],['23','Dva mikrofony na dece'],['25','Loď na tyrkysovém moři'],['26','Žena na plachetnici'],['27','Pilates'],['28','Žena v posilovně'],['29','Dvě kamarádky s kávou']];
function visSec(){const own=items('vis');$('#s-vis').innerHTML=`<div class="hd"><h2>Moje nástěnka</h2><button class="lk" data-inew="vis">Přidat obrázek</button></div><div class="board">${own.map(v=>`<button data-it="${E(v.id)}"><img src="${/^data:image\//.test(v.img||'')?E(v.img):''}" alt="${E(v.title)}"></button>`).join('')}${BOARD.map(([f,a])=>`${pic('v'+f)?`<img src="${pic('v'+f)}" alt="${E(a)}" loading="lazy">`:''}`).join('')}</div>`}
/* the menu: on a phone the rest of the sections open above the bar; the current section is marked while scrolling */
function menu(on){$('#sec').classList.toggle('open',on);$('[data-go=more]').setAttribute('aria-expanded',on)}
document.addEventListener('click',e=>{if(!e.target.closest('#sec'))menu(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
function spy(){const B=[...document.querySelectorAll('#sec [data-go]')].filter(b=>b.dataset.go!=='more'&&!b.hidden&&(b.dataset.go!=='day'||innerWidth<=1000)),y=Math.min(innerHeight*.25,150),end=innerHeight+scrollY>=document.documentElement.scrollHeight-4;
 let on=B[0],top=-1e9;for(const b of B.slice(1)){const r=document.getElementById(b.dataset.go).getBoundingClientRect();if(r.height&&r.top<=y&&r.top>top){on=b;top=r.top}}if(end&&scrollY>0)on=B.at(-1);
 for(const b of B)b===on?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current');$('[data-go=more]').classList.toggle('in',on.classList.contains('x'))}
let spyT;const spyQ=()=>{cancelAnimationFrame(spyT);spyT=requestAnimationFrame(spy)};addEventListener('scroll',spyQ,{passive:true});addEventListener('resize',spyQ);
let visKey;
/* packing: one record per trip, shown until the trip ends. The list is pasted as plain text:
   "Poznámka: …", "Outfit Let: …", a group as "Oblečení:", then one thing per line, with an optional note in brackets */
const trips=()=>Object.entries(S.events).map(([id,e])=>({id,...e})).filter(e=>e.type==='travel'&&isDate(e.date)&&(e.end||e.date)>=today()).sort((a,b)=>a.date<b.date?-1:1);
const packs=()=>items('pack').map(p=>({...p,e:S.events[p.ev]})).filter(p=>p.e&&(p.e.end||p.e.date)>=today()).sort((a,b)=>a.e.date<b.e.date?-1:1);
const packN=l=>`${l.filter(x=>x.done).length} z ${l.length}`;
function packRead(t){const o={note:'',fits:[],list:[]};let g='Do kufru',n=0;for(let L of t.split(/\r?\n/)){L=L.trim();if(!L)continue;let m;
 if(m=/^Poznámka:\s*(.+)/i.exec(L))o.note=m[1];else if(m=/^Outfit\s+([^:]+):\s*(.+)/i.exec(L))o.fits.push({n:m[1],t:m[2]});else if(m=/^([^:]+):$/.exec(L))g=m[1];
 else{L=L.replace(/^[-–•*]\s*/,'');if(!L)continue;m=/^(.+?)\s*\(([^)]+)\)$/.exec(L);o.list.push({id:'p'+n++,g,t:m?m[1]:L,...(m?{n:m[2]}:{})})}}return o}
function packSec(){const a=packs(),nw=trips().filter(e=>e.date<=add(today(),14)&&!a.some(p=>p.ev===e.id)),el=$('#s-pack');el.hidden=$('#packnav').hidden=!a.length&&!nw.length;
 el.innerHTML=a.map(p=>`<div class="hd"><h2>Kufr: ${E(p.e.title)}</h2><button class="lk" data-pkill="${E(p.id)}">Smazat seznam</button></div><p class="mu">Sbaleno ${packN(p.list)}. ${E(p.note)}</p>${p.fits?.length?`<h3>Outfity</h3><div class="fits">${p.fits.map(f=>`<div><b>${E(f.n)}</b><p>${E(f.t)}</p></div>`).join('')}</div>`:''}<div class="pks">${[...new Set(p.list.map(x=>x.g))].map(g=>{const l=p.list.filter(x=>x.g===g);return`<div><h3>${E(g)} <small>${packN(l)}</small></h3>${l.map(x=>`<div class="pr"><button class="pk" data-pk="${E(p.id)}:${E(x.id)}" aria-pressed="${!!x.done}"><span class="bx"></span><span>${E(x.t)}${x.n?`<small>${E(x.n)}</small>`:''}</span></button>${x.own?`<button class="lk" data-pdel="${E(p.id)}:${E(x.id)}" aria-label="Odebrat: ${E(x.t)}">Odebrat</button>`:''}</div>`).join('')}</div>`}).join('')}</div><form class="quick" data-pq="${E(p.id)}"><label class="vh" for="pq-${E(p.id)}">Přidat do kufru</label><input id="pq-${E(p.id)}" maxlength="120" placeholder="Co ještě sbalit" autocomplete="off"><button>Přidat</button></form>`).join('')
 +nw.map(e=>`<form class="pn" data-pn="${E(e.id)}"><h2>Kufr: ${E(e.title)}</h2><label for="pn-${E(e.id)}">Vlož sem seznam z chatu, nebo napiš každou věc na nový řádek.</label><textarea id="pn-${E(e.id)}" rows="6"></textarea><button class="btn">Uložit seznam</button></form>`).join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pk],[data-pdel],[data-pkill]');if(!b)return;const s=b.dataset,[id,x]=(s.pkill||s.pdel||s.pk).split(':'),p=S.items[id];if(!p)return;const back=()=>save('items',id,p);
 if(s.pkill){if(save('items',id,null))toast('Seznam je smazaný',back);return}
 if(save('items',id,{...p,list:s.pdel?p.list.filter(i=>i.id!==x):p.list.map(i=>i.id===x?{...i,done:!i.done}:i)})&&s.pdel)toast('Odebráno',back)});
document.addEventListener('submit',e=>{const {pq,pn}=e.target.dataset||{};if(!pq&&!pn)return;e.preventDefault();
 if(pn){const t=e.target.querySelector('textarea'),o=packRead(t.value);if(!o.list.length)return toast('Seznam je zatím prázdný');if(save('items','pack-'+pn,{kind:'pack',ev:pn,...o})){t.value='';t.blur();paint()}return}
 const i=e.target.querySelector('input'),t=i.value.trim(),p=S.items[pq];if(!t||!p)return;if(save('items',pq,{...p,list:[...p.list,{id:newId(),g:'Ještě',t,own:true}]})){i.value='';paint();document.getElementById('pq-'+pq)?.focus({preventScroll:true})}});
function more(){packSec();foodSec();weekSec();podSec();kidsSec();frSec();bookSec();const k=JSON.stringify([items('vis').map(v=>[v.id,v.title,(v.img||'').length]),Object.keys(S.media||{}).length]);if(k!==visKey){visKey=k;visSec()}spyQ()}
document.addEventListener('click',e=>{if(e.target.closest('[data-acct]'))openIt('acct','acct')});

/* ---------- where the data lives. Swap this part to move to another host ---------- */
function localStore(){const K='y2027:',mem={};
 return{name:'local',start(cb){for(const c of COL){try{cb(c,JSON.parse(localStorage.getItem(K+c)||'{}'))}catch(_){cb(c,{})}}},
  async set(c,id,v){const o=JSON.parse(localStorage.getItem(K+c)||'{}');if(v===null)delete o[id];else o[id]=v;localStorage.setItem(K+c,JSON.stringify(o))}}}
async function claudeStore(){const[db,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!u)return null;const id=await u.id();if(!id)return null;
 const root='data/users/'+id+'/lists/',q={};
 return{name:'claude',start(cb,bad){for(const c of COL)db.collection(root+c).limit(1000).onSnapshot(s=>{if(s.metadata?.hasPendingWrites)return;cb(c,Object.fromEntries(s.docs.map(x=>[x.id,x.data()])),s.metadata?.fromCache)},bad)},
  set(c,k,v){const path=root+c+'/'+k,p=(q[path]||Promise.resolve()).catch(()=>{}).then(()=>v===null?db.doc(path).delete():db.doc(path).set(JSON.parse(JSON.stringify(v))));q[path]=p;return p}}}
const got=new Set();
function take(c,data,cached){S[c]=data;if(!cached)got.add(c);if(!ready&&got.size===COL.length){ready=true;$('#foot').textContent='';$('#foot').className='';if(FIRE)account()}draw()}
/* only on the public address: sign out, and the one-time move of the data */
function account(){const f=$('#foot');f.innerHTML='<button class="lk" id="out" style="padding-left:0">Odhlásit</button>';$('#out').onclick=()=>window.fireOut();
 if(S.settings.main)return;
 const d=document.createElement('section');d.id='move';d.innerHTML='<h2>Přenést data</h2><p>Vyber soubor 2027-data.json, který jsi dostala. Stačí to udělat jednou.</p><label class="btn">Vybrat soubor<input type="file" id="mv" accept=".json,application/json"></label><p id="mvs" role="status"></p>';$('#left').prepend(d);
 $('#mv').onchange=async e=>{const st=$('#mvs');try{const o=JSON.parse(await e.target.files[0].text()),L=[];if(!o.settings?.main)throw 1;for(const c of COL)for(const k in o[c]||{})if(!S[c][k]&&!(c==='settings'&&k==='main'))L.push([c,k,o[c][k]]);let n=0;const T=L.length;$('#mv').disabled=true;const run=async()=>{for(let x;x=L.shift();){await store.set(...x);st.textContent=`Nahráno ${++n} z ${T}`}};await Promise.all([run(),run(),run(),run()]);await store.set('settings','main',o.settings.main);d.remove();toast('Hotovo, všechno je přenesené.')}catch(x){$('#mv').disabled=false;st.textContent=x===1||x instanceof SyntaxError?'Tohle není ten správný soubor.':'Přenos se zastavil. Vyber soubor znovu, naváže tam, kde skončil.'}}}
async function boot(){
 $('#dow').innerHTML=DN.map(x=>`<span>${x}</span>`).join('');
 $('#calwrap').insertAdjacentHTML('beforeend','<div class="key"><span>Povedený den je tmavší</span><span aria-hidden="true">'+[1,2,3,4].map(n=>`<i class="v${n}"></i>`).join('')+'</span><span id="kidkey" hidden><i style="background:var(--acc);width:4px"></i><span></span></span></div>');
 paint();$('#foot').className='load';$('#foot').textContent='Načítám tvoje data…';
 const bad=()=>{$('#foot').textContent='Data se nepodařilo načíst. Zkus stránku načíst znovu.'};
 const slow=setTimeout(()=>{if(!ready)$('#foot').textContent='Načítání dat trvá déle než obvykle.'},10000);
 try{store=FIRE?await window.fireStore():window.claude?.use?await claudeStore():localStore();if(!store)throw 0;store.start((...a)=>{take(...a);if(ready)clearTimeout(slow)},bad)}catch(_){clearTimeout(slow);bad()}}
const hot=window.claude?.hot,EF=['title','date','end','time','type','rep','until','note'];
hot?.snapshot?.(()=>{const a=document.activeElement;return{sel,cur,openBlock,ed:$('#ed').open?{id:edId,v:EF.map(k=>$('#e-'+k).value)}:null,t:a?.dataset?.f||a?.dataset?.wf?{id:a.id,v:a.value}:null}});
const start=h=>{if(isDate(h?.sel)){sel=h.sel;cur=h.cur;openBlock=h.openBlock||{}}boot().then(()=>{if(h?.ed){openEv(null,sel);edId=h.ed.id;EF.forEach((k,i)=>$('#e-'+k).value=h.ed.v[i]);$('#e-del').hidden=!edId}if(h?.t){const el=document.getElementById(h.t.id);if(el){el.value=h.t.v;el.focus()}}})};
hot?.ready?hot.ready(start):start(hot?.data??{});
}
