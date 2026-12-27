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
 const root=['users',u.uid],q={};
 /* each record is kept as one JSON text, because Firestore has no lists inside lists */
 res({name:'fire',start(cb,bad){for(const c of COLS)onSnapshot(collection(db,...root,c),{includeMetadataChanges:true},s=>{if(s.metadata.hasPendingWrites)return;const o={};s.forEach(d=>{try{o[d.id]=JSON.parse(d.data().v)}catch(_){}});const go=()=>cb(c,o,s.metadata.fromCache);if(c!=='media')return go();const js=o.glow?.js;delete o.glow;line=line.then(()=>routine(js)).then(go,go)},bad)},
  set(c,k,v){const id=c+'/'+k,r=doc(db,...root,c,k),p=(q[id]||Promise.resolve()).catch(()=>{}).then(()=>v===null?deleteDoc(r):setDoc(r,{v:JSON.stringify(v)}));q[id]=p;return p}})})});
let line=Promise.resolve(),had='';
/* the private care routine is a script kept in the owner's own data */
const routine=js=>js&&js!==had?new Promise((ok,no)=>{const e=document.createElement('script'),u=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));e.onload=()=>{had=js;URL.revokeObjectURL(u);ok()};e.onerror=no;e.src=u;document.head.append(e)}):Promise.resolve();
const COLS=['days','events','months','weeks','settings','garmin','items','plans','media'];
