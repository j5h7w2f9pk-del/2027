import{initializeApp}from'firebase/app';
import{initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,onAuthStateChanged,signInWithEmailAndPassword,sendPasswordResetEmail,signOut,connectAuthEmulator}from'firebase/auth';
import{initializeFirestore,memoryLocalCache,collection,doc,onSnapshot,setDoc,deleteDoc,connectFirestoreEmulator}from'firebase/firestore';
/* These values only name the project. Access is decided by the login and the database rules. */
const app=initializeApp({apiKey:'AIzaSyDFg9wLwCcfDKhqWj4YzFtIuz9AkuAWF5o',authDomain:'project-5038796788696224107.firebaseapp.com',projectId:'project-5038796788696224107',appId:'1:1098090060862:web:f66ea172fe869d0e14456f'});
const auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence]});auth.languageCode='cs';
/* memory only: nothing from the diary stays on the disk of a shared or work computer */
const db=initializeFirestore(app,{localCache:memoryLocalCache()});
if(process.env.EMU){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8080)}
const $=s=>document.querySelector(s),gate=$('#gate'),page=$('#page'),msg=t=>$('#g-msg').textContent=t;
const WHY={'auth/invalid-credential':'E-mail nebo heslo nesedí.','auth/wrong-password':'E-mail nebo heslo nesedí.','auth/user-not-found':'E-mail nebo heslo nesedí.','auth/invalid-email':'Zkontroluj, jestli je e-mail správně.','auth/too-many-requests':'Moc pokusů za sebou. Zkus to za pár minut.','auth/network-request-failed':'Nejde se připojit. Zkontroluj internet.','auth/configuration-not-found':'Přihlášení ještě není ve Firebase zapnuté.','auth/operation-not-allowed':'Přihlášení ještě není ve Firebase zapnuté.'};
const why=e=>WHY[e.code]||'Přihlášení se nepovedlo. Zkus to prosím znovu.';
$('#g-form').onsubmit=async e=>{e.preventDefault();const b=$('#g-go');b.disabled=true;msg('');try{await signInWithEmailAndPassword(auth,$('#g-mail').value.trim(),$('#g-pass').value);$('#g-pass').value=''}catch(x){msg(why(x))}b.disabled=false};
$('#g-lost').onclick=async()=>{const m=$('#g-mail').value.trim();if(!m)return msg('Nejdřív napiš svůj e-mail.');try{await sendPasswordResetEmail(auth,m);msg('Pokud tu ten účet je, přijde ti e-mail s odkazem na nové heslo.')}catch(x){msg(why(x))}};
window.fireOut=()=>signOut(auth).then(()=>location.reload());
window.fireStore=()=>new Promise(res=>{let done=false;onAuthStateChanged(auth,u=>{if(!u){if(done)return location.reload();gate.hidden=false;page.hidden=true;return}if(done)return;done=true;gate.hidden=true;page.hidden=false;
 const root=['users',u.uid],q={},own={},got={};
 /* the evening task cannot sign in, so it leaves Garmin numbers and weekly content in a letter box that opens only with a long key */
 const mix=c=>{const o={...own[c]};for(const k in got[c])o[k]={...o[k],...got[c][k]};
  if(c==='garmin'&&phone){const d=o.days={...o.days};for(const k in phone)if(phone[k]>(+d[k]?.steps||0))d[k]={...d[k],steps:phone[k]}}return o};
 /* the iPhone shortcut sends plain text: start times, a line of dashes, then the steps of the same days */
 let phone=null;
 const read=t=>{const L=String(t).split(/\r?\n/).map(x=>x.trim()),i=L.findIndex(x=>/^[-–—]+$/.test(x)),o={};if(i<0)return o;const v=L.slice(i+1).filter(Boolean),ds=L.slice(0,i).filter(Boolean);if(v.length!==ds.length)return o;
  ds.forEach((x,j)=>{const m=/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/.exec(x),n=Math.round(+v[j].replace(/\s/g,'').replace(',','.'));if(m&&n>0&&n<1e5)o[`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`]=n});return o};
 let on='',told='',tm;
 const link=cb=>{const m=own.settings?.main;if(!m)return;const h=/^#spojit=([\w-]{40,60})$/.exec(location.hash)?.[1];
  if(h){history.replaceState(null,'',location.pathname);if(h!==m.inbox){m.inbox=h;setDoc(doc(db,...root,'settings','main'),{v:JSON.stringify(m)}).catch(()=>{})}}
  if(!m.inbox||on===m.inbox)return;on=m.inbox;
  onSnapshot(doc(db,'inbox',on,'phone','steps'),d=>{phone=read(d.data()?.v);if(own.garmin)cb('garmin',mix('garmin'),false)},()=>{});
  for(const c of['garmin','plans']){let first=true;onSnapshot(collection(db,'inbox',on,c),s=>{const o={};s.forEach(d=>{try{o[d.id]=JSON.parse(d.data().v)}catch(_){}});got[c]=o;if(own[c])cb(c,mix(c),false);if(first&&h&&c==='garmin')window.toast?.('Propojeno. Garmin teď chodí sem.');first=false},()=>{on='';if(c==='garmin')window.toast?.('Garmin zatím není propojený. Ve Firebase chybí nová pravidla.')})}};
 /* what the Sunday evaluation needs, and no more: ticks, goals and travel dates, never notes or titles */
 const tell=()=>{if(!on||!own.days||!own.months||!own.events)return;clearTimeout(tm);tm=setTimeout(()=>{if(!on)return;const from=new Date(Date.now()-16*864e5).toISOString().slice(0,10),days={},goals={};
  for(const d in own.days)if(d>=from){const x={};for(const k of['work','lunch','home','french','nik','squats','sweetOk','stepsOk'])if(own.days[d][k]!==undefined)x[k]=own.days[d][k];days[d]=x}
  for(const m in own.months)goals[m]=(own.months[m].goals||[]).filter(g=>g.k!=='once').map(g=>({k:g.k,t:g.t,from:g.from}));
  const v=JSON.stringify({days,goals,travel:Object.values(own.events).filter(e=>e.type==='travel').map(e=>({from:e.date,to:e.end||e.date}))});
  if(v!==told)setDoc(doc(db,'inbox',on,'ticks','now'),{v}).then(()=>told=v,()=>{})},1500)};
 /* each record is kept as one JSON text, because Firestore has no lists inside lists */
 res({name:'fire',start(cb,bad){for(const c of COLS)onSnapshot(collection(db,...root,c),{includeMetadataChanges:true},s=>{if(s.metadata.hasPendingWrites)return;const o={};s.forEach(d=>{try{o[d.id]=JSON.parse(d.data().v)}catch(_){}});const go=()=>{own[c]=o;cb(c,mix(c),s.metadata.fromCache);link(cb);if(!s.metadata.fromCache)tell()};if(c!=='media')return go();const js=o.glow?.js;delete o.glow;line=line.then(()=>routine(js)).then(go,go)},bad)},
  set(c,k,v){const id=c+'/'+k,r=doc(db,...root,c,k),p=(q[id]||Promise.resolve()).catch(()=>{}).then(()=>v===null?deleteDoc(r):setDoc(r,{v:JSON.stringify(v)}));q[id]=p;return p}})})});
let line=Promise.resolve(),had='';
/* the private care routine is a script kept in the owner's own data */
const routine=js=>js&&js!==had?new Promise((ok,no)=>{const e=document.createElement('script'),u=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));e.onload=()=>{had=js;URL.revokeObjectURL(u);ok()};e.onerror=no;e.src=u;document.head.append(e)}):Promise.resolve();
const COLS=['days','events','months','weeks','settings','garmin','items','plans','media'];
