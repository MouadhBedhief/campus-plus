"use strict";
/* =====================================================================
   Campus+ · application web installable (PWA)
   - core.js : données du campus + moteur de contexte (inférence, score, règles)
   - app.js  : capteurs réels, mode démo, écrans de l'application
   ===================================================================== */
const VERSION='1.0.0';
DAYS[6]={fr:'Samedi',ar:'السبت'};DAYS[0]={fr:'Dimanche',ar:'الأحد'};

/* ---------------- Préférences (stockées sur l'appareil) ---------------- */
const STORE='campusplus.v1';
const P=Object.assign({profile:'yasmine',lang:null,age:null,visual:null,theme:'auto',notif:false,explain:true,demo:true,onboarded:false},loadPrefs());
function loadPrefs(){try{return JSON.parse(localStorage.getItem(STORE)||'{}')}catch(e){return{}}}
function savePrefs(){try{localStorage.setItem(STORE,JSON.stringify(P))}catch(e){}}

/* ---------------- Textes de l'interface ---------------- */
const UI={
  fr:{tabs:['Accueil','Agenda','Plan','Alertes','Profil'],demo:'Démo',real:'Réel',why:'Pourquoi ?',agenda:'Mon emploi du temps',noClass:"Pas de séance ce jour-là.",
      done:'terminé',now:'en cours',next:'à venir',cancelled:'annulé',moved:'salle modifiée',showMap:'Voir sur le plan',walk:w=>`${w} min à pied`,
      plan:'Plan du campus',route:'Itinéraire',here:'Je suis ici',stops:'Prochains passages',lines:'Lignes de bus',live:'bus sur le plan',
      alerts:'Alertes',noAlert:"Aucune alerte pour l'instant. L'application te préviendra ici (changement de salle, retard, bus…).",annonces:'Annonces pour toi',
      profile:'Profil',change:'Changer de profil',lang:'Langue',big:'Grands caractères',bigS:'Police agrandie et interface simplifiée',theme:'Thème',auto:'Automatique',light:'Clair',dark:'Sombre',
      notif:'Notifications',notifS:'Alertes proactives même en arrière-plan',explain:'Mode explication',explainS:'Montrer pourquoi chaque information est affichée',
      demoT:'Mode démo',demoS:'Simuler le contexte (heure, lieu, capteurs)',sensors:'Capteurs',enable:'Activer les capteurs',reset:'Réinitialiser l’application',
      locHint:'Localisation non disponible : choisis ton bâtiment dans l’onglet Plan, ou active les capteurs dans Profil.',offline:'Hors ligne : données enregistrées sur l’appareil.',
      installed:'Astuce : installe Campus+ depuis le menu du navigateur (« Installer l’application »).'},
  ar:{tabs:['الرئيسية','الجدول','الخريطة','التنبيهات','الملف'],demo:'تجريبي',real:'حقيقي',why:'لماذا؟',agenda:'جدول أوقاتي',noClass:'لا توجد حصص في هذا اليوم.',
      done:'انتهت',now:'جارية',next:'قادمة',cancelled:'ملغاة',moved:'تغيّرت القاعة',showMap:'عرض على الخريطة',walk:w=>`${w} دقيقة مشياً`,
      plan:'خريطة الحرم الجامعي',route:'المسار',here:'أنا هنا',stops:'المرور القادم',lines:'خطوط الحافلات',live:'حافلات على الخريطة',
      alerts:'التنبيهات',noAlert:'لا توجد تنبيهات حالياً. سيعلمك التطبيق هنا (تغيير قاعة، تأخر، حافلة…).',annonces:'إعلانات تخصك',
      profile:'الملف الشخصي',change:'تغيير الملف',lang:'اللغة',big:'خط كبير',bigS:'تكبير الخط وتبسيط الواجهة',theme:'المظهر',auto:'تلقائي',light:'فاتح',dark:'داكن',
      notif:'الإشعارات',notifS:'تنبيهات استباقية حتى في الخلفية',explain:'وضع التفسير',explainS:'إظهار سبب عرض كل معلومة',
      demoT:'الوضع التجريبي',demoS:'محاكاة السياق (الوقت، المكان، المستشعرات)',sensors:'المستشعرات',enable:'تفعيل المستشعرات',reset:'إعادة تعيين التطبيق',
      locHint:'الموقع غير متوفر: اختر مبناك من الخريطة أو فعّل المستشعرات من الملف.',offline:'غير متصل: البيانات محفوظة على الجهاز.',
      installed:'نصيحة: ثبّت Campus+ من قائمة المتصفح.'}
};
const t=k=>UI[S.lang][k];

/* ---------------- Contexte réel (capteurs) ---------------- */
const SENS={geo:'non activé',bat:'non activé',motion:'non activé',light:'non activé'};
const REAL={loc:null,gps:'ok',battery:null,moving:false,light:null,manual:null};
let lastFix=null,jumpCount=0,sensorsOn=false;
const LAT0=36.833410,LNG0=10.148476,M_LAT=111320,M_LNG=111320*Math.cos(LAT0*Math.PI/180);
function geoToMap(la,lo){return{x:411+(lo-LNG0)*M_LNG/PX_M,y:335-(la-LAT0)*M_LAT/PX_M}}
function nearestPlace(pt){
  if(pt.x<-60||pt.x>880||pt.y<-60||pt.y>710)return'hors';
  let best='hors',bd=1e9;for(const[k,b]of Object.entries(BUILDINGS)){if(k==='hors')continue;const d=Math.hypot(b.x-pt.x,b.y-pt.y);if(d<bd){bd=d;best=k}}return best;
}
function initSensors(){
  if(sensorsOn)return;sensorsOn=true;
  if('geolocation' in navigator){SENS.geo='en attente…';
    navigator.geolocation.watchPosition(onPos,err=>{SENS.geo=err.code===1?'refusée':'indisponible';REAL.gps=REAL.loc?'lost':'ok';tick()},{enableHighAccuracy:true,maximumAge:15000,timeout:25000});
  }else SENS.geo='non disponible';
  if(navigator.getBattery){navigator.getBattery().then(b=>{const up=()=>{REAL.battery=Math.round(b.level*100);SENS.bat=REAL.battery+' %'+(b.charging?' (en charge)':'');tick()};up();b.addEventListener('levelchange',up);b.addEventListener('chargingchange',up)}).catch(()=>{SENS.bat='non disponible'})}
  else SENS.bat='non disponible';
  if(typeof DeviceMotionEvent!=='undefined'){
    if(typeof DeviceMotionEvent.requestPermission==='function'){DeviceMotionEvent.requestPermission().then(r=>{r==='granted'?listenMotion():SENS.motion='refusé'}).catch(()=>{SENS.motion='refusé'})}
    else listenMotion();
  }else SENS.motion='non disponible';
  if('AmbientLightSensor' in window){try{const ls=new AmbientLightSensor();ls.addEventListener('reading',()=>{REAL.light=Math.min(100,Math.round(Math.log10(1+ls.illuminance)*25));SENS.light=Math.round(ls.illuminance)+' lux'});ls.addEventListener('error',()=>{SENS.light='non disponible (on utilise l’heure)'});ls.start()}catch(e){SENS.light='non disponible (on utilise l’heure)'}}
  else SENS.light='non disponible (on utilise l’heure)';
}
function onPos(p){
  const{latitude:la,longitude:lo,accuracy:acc}=p.coords,pt=geoToMap(la,lo),now=Date.now();
  if(acc>250){REAL.gps=REAL.loc?'lost':'ok';SENS.geo=`précision trop faible (±${Math.round(acc)} m)`;tick();return}
  if(lastFix){const dm=Math.hypot(pt.x-lastFix.x,pt.y-lastFix.y)*PX_M,ds=Math.max(1,(now-lastFix.ts)/1000);
    if(ds<120&&dm>300&&dm/ds>8.3&&jumpCount<2){jumpCount++;REAL.gps='jump';SENS.geo='saut de position rejeté (incohérent)';tick();return}}
  jumpCount=0;lastFix={...pt,ts:now};REAL.gps='ok';REAL.loc=nearestPlace(pt);
  SENS.geo=`OK (±${Math.round(acc)} m) · ${BUILDINGS[REAL.loc].fr}`;tick();
}
let motionBuf=[];
function listenMotion(){SENS.motion='en attente (pas de capteur sur PC)';
  window.addEventListener('devicemotion',e=>{const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;
    motionBuf.push(Math.hypot(a.x,a.y,a.z));if(motionBuf.length>60)motionBuf.shift();if(motionBuf.length<20)return;
    const m=motionBuf.reduce((s,v)=>s+v,0)/motionBuf.length,sd=Math.sqrt(motionBuf.reduce((s,v)=>s+(v-m)*(v-m),0)/motionBuf.length),mv=sd>1.1;
    SENS.motion=mv?'en mouvement':'immobile';if(mv!==REAL.moving){REAL.moving=mv;tick()}});
}
function syncReal(){
  const d=new Date();S.t=d.getHours()*60+d.getMinutes()+d.getSeconds()/60;S.day=d.getDay();
  const man=REAL.manual&&REAL.manual.until>Date.now()?REAL.manual.loc:null;
  S.loc=man||REAL.loc||'hors';S.gps=man?'ok':REAL.gps;S.moving=REAL.moving;
  S.batteryMissing=REAL.battery==null;S.battery=REAL.battery==null?70:REAL.battery;
  const dark=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches;
  S.light=REAL.light!=null?REAL.light:(S.t>=1140||S.t<390||dark?20:70);
}
function applyProfilePrefs(){if(P.lang!=='fr'&&P.lang!=='ar')P.lang=null;const p=PROFILES[P.profile]||PROFILES.yasmine;S.profile=P.profile in PROFILES?P.profile:'yasmine';
  S.age=P.age!=null?P.age:p.age;S.lang=P.lang||p.lang;S.visual=P.visual!=null?P.visual:p.visual}

/* En mode réel, le message de qualité ne parle pas du Wi-Fi simulé */
const coreQuality=quality;
quality=function(){const q=coreQuality();if(!P.demo&&S.gps==='jump')q.msg='Position GPS rejetée : déplacement impossible à pied (saut de plus de 300 m)';if(!P.demo&&S.gps==='lost')q.msg='Signal GPS perdu : dernière position fiable conservée';return q};

/* ---------------- Règles ECA : événement, condition, action ---------------- */
const ECA={
  R1:{e:'Profil chargé ou préférence modifiée',a:'Police ×1,3, contraste renforcé, 4 infos max, détails masqués',type:'Présentation',init:'Système (annulable)'},
  R2:{e:'Début de mouvement détecté (accéléromètre)',a:'Mode coup d’œil : une seule carte, en grand',type:'Présentation + contenu',init:'Système (annulable)'},
  R3:{e:'Changement d’heure ou de luminosité',a:'Thème sombre',type:'Présentation',init:'Système (annulable)'},
  R4:{e:'Changement de luminosité',a:'Contraste maximal',type:'Présentation',init:'Système (annulable)'},
  R5:{e:'Variation du niveau de batterie',a:'Thème sombre, sans animation ni plan, 3 infos max',type:'Présentation + contenu',init:'Système (annulable)'},
  R6:{e:'Début d’une séance détecté (heure + lieu)',a:'Mode silencieux : cours actuel et urgences seulement',type:'Contenu + notifications',init:'Système (annulable)'},
  R7:{e:'Langue du profil modifiée',a:'Interface en arabe, de droite à gauche',type:'Présentation',init:'Utilisateur (préférence)'},
  R8:{e:'Annonce reçue (annulation, changement de salle)',a:'Carte rouge en tête + notification',type:'Contenu (proactif)',init:'Système'},
  R9:{e:'Nouvelle valeur GPS ou batterie reçue',a:'Valeur rejetée, dernière valeur fiable gardée, distance neutre, confirmation demandée',type:'Robustesse',init:'Mixte (système détecte, utilisateur confirme)'}
};
const ADCHIP={R1:{fr:'🔠 Grands caractères',ar:'🔠 خط كبير'},R2:{fr:'🚶 Coup d’œil',ar:'🚶 لمحة سريعة'},R3:{fr:'🌙 Thème sombre',ar:'🌙 مظهر داكن'},R4:{fr:'☀️ Contraste fort',ar:'☀️ تباين قوي'},R5:{fr:'🍃 Économie d’énergie',ar:'🍃 توفير الطاقة'},R6:{fr:'🔕 Silencieux',ar:'🔕 صامت'}};
const OVR={};const HYST={eco:false,dark:false};let openAd=null;
/* Stabilité (hystérésis) + contrôle utilisateur (annuler / rétablir une adaptation) */
function refineUI(ui){
  const R=id=>ui.rules.find(r=>r.id===id),bv=batt();
  if(!R('R5').on&&HYST.eco&&bv!=null&&bv<25){R('R5').on=true;R('R5').cond+=' · hystérésis : reste actif jusqu’à 25 %'}
  HYST.eco=R('R5').on;
  const byTime=S.t>=1140||S.t<390;
  if(!R('R3').on&&HYST.dark&&!byTime&&S.light<40){R('R3').on=true;R('R3').cond+=' · hystérésis : reste actif jusqu’à 40 %'}
  HYST.dark=R('R3').on;
  for(const id in OVR)if(!R(id)||!R(id).on)delete OVR[id];
  ui.rules.forEach(r=>{r.ovr=!!OVR[r.id];Object.assign(r,ECA[r.id]||{})});
  const on=id=>R(id).on&&!OVR[id];
  const senior=on('R1'),glance=on('R2'),night=on('R3'),sun=on('R4'),eco=on('R5'),silent=on('R6');
  let maxItems=6;if(senior)maxItems=4;if(eco)maxItems=Math.min(maxItems,3);if(silent)maxItems=Math.min(maxItems,2);if(glance)maxItems=1;
  return Object.assign(ui,{senior,glance,night,sun,eco,silent,maxItems,minimal:senior||eco,dark:night||eco,hc:senior||sun,fs:(senior?1.3:1)*(glance?1.08:1),showMap:!(senior||eco||glance||silent),rtl:S.lang==='ar'});
}
/* Journal des adaptations : contexte → interprétation → décision → effet */
const LOG=[];let prevSit=null,prevOn=null;
function logAdapt(c){
  const on=c.ui.rules.filter(r=>r.on&&!r.ovr).map(r=>r.id),when=`${DAYS[S.day]?DAYS[S.day].fr.slice(0,3):''} ${fmt(S.t)}`;
  if(prevSit!==null){
    if(prevSit!==c.sit.code)LOG.unshift(`${when} · situation ${prevSit} → ${c.sit.code}`);
    on.filter(r=>!prevOn.includes(r)).forEach(r=>LOG.unshift(`${when} · ${r} déclenchée : ${ECA[r].a}`));
    prevOn.filter(r=>!on.includes(r)).forEach(r=>LOG.unshift(`${when} · ${r} levée${OVR[r]?' (annulée par l’utilisateur)':''}`));
  }
  prevSit=c.sit.code;prevOn=on;if(LOG.length>30)LOG.length=30;
}

/* ---------------- Calcul complet du contexte ---------------- */
function compute(){
  const prof=PROFILES[S.profile],sessions=todaySessions(),sit=inferSituation(sessions);
  const cands=candidates(sit,sessions).map(it=>scoreItem(it,sit,{...prof})).sort((a,b)=>b.score-a.score);
  const ui=refineUI(adapt(sit,cands));
  if(P.theme==='dark')ui.dark=true;else if(P.theme==='light'&&!ui.eco)ui.dark=false;
  cands.forEach(c=>{c.status=c.excluded?`Exclu : ${c.excluded}`:c.score<THRESH?'Sous le seuil':''});
  let eligible=cands.filter(c=>!c.excluded&&c.score>=THRESH);
  if(ui.silent){eligible.forEach(c=>{if(!(c.cat==='cur'||c.cat==='alert'))c.status='Filtré (silencieux)'});eligible=eligible.filter(c=>c.cat==='cur'||c.cat==='alert')}
  const shown=eligible.slice(0,ui.maxItems);
  eligible.slice(ui.maxItems).forEach(c=>c.status='Masqué (limite du mode)');
  shown.forEach((c,i)=>c.status=i===0?'Focus':'Affiché');
  return{prof,sessions,sit,cands,ui,shown,hiddenN:cands.filter(c=>!c.excluded&&!shown.includes(c)).length};
}

/* ---------------- Alertes proactives et notifications ---------------- */
const ALERTS=[];const seen=new Set();let unread=0;
function pushAlert(key,icon,title,body){
  if(seen.has(key))return;seen.add(key);
  ALERTS.unshift({icon,title,body,time:`${DAYS[S.day]?DAYS[S.day].fr.slice(0,3):''} ${fmt(S.t)}`,unread:true});if(ALERTS.length>40)ALERTS.pop();
  unread++;toast(`${icon} ${title}`);
  if(P.notif&&'Notification' in window&&Notification.permission==='granted'){
    try{if(navigator.serviceWorker&&navigator.serviceWorker.controller){navigator.serviceWorker.ready.then(r=>r.showNotification('Campus+ · '+title,{body,icon:'icons/icon-192.png',tag:key}))}
      else new Notification('Campus+ · '+title,{body,icon:'icons/icon-192.png',tag:key})}catch(e){}
  }
}
function detectAlerts(c){
  const L=S.lang,base=`${S.profile}|${S.day}|`;
  c.cands.forEach(x=>{if(!x.excluded&&(x.cat==='alert'||x.cat==='meteo'))pushAlert(base+x.id+x.tx.fr.t,x.icon,x.tx[L].t,x.tx[L].d)});
  const bus=c.cands.find(x=>x.id==='bus');
  if(bus&&bus.hurry)pushAlert(base+'bus'+bus.busInfo.next,'🚌',L==='ar'?`انطلق الآن: ${bus.tx.ar.t}`:`Pars maintenant : ${bus.tx.fr.t}`,bus.tx[L].d);
  const n=c.sit.next;
  if(n&&S.gps==='ok'&&S.loc!==n.b&&n.sm>S.t&&walkMin(S.loc,n.b)>=n.sm-S.t-2&&n.sm-S.t<30)
    pushAlert(base+'late'+n.key,'⏰',L==='ar'?`خطر التأخر: ${COURSES[n.c].ar} على الساعة ${fmt(n.sm)}`:`Risque de retard : ${COURSES[n.c].fr} à ${fmt(n.sm)}`,UI[L].walk(walkMin(S.loc,n.b)));
  if(c.sit.code==='EN_RETARD')pushAlert(base+'retard'+c.sit.cur.key,'⚠️',L==='ar'?`بدأت الحصة: ${COURSES[c.sit.cur.c].ar}`:`Cours commencé : ${COURSES[c.sit.cur.c].fr}`,roomLabel(c.sit.cur,L));
}
let toastTimer=null;
function toast(msg){let el=document.querySelector('.toast');if(!el){el=document.createElement('div');el.className='toast';document.body.appendChild(el)}
  el.textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.remove(),3500)}

/* ---------------- Rendu : cartes ---------------- */
let openWhy=null;
function whyLine(c){return `U ${c.U.toFixed(2)} · T ${c.T.toFixed(2)} · S ${c.S.toFixed(2)} · R ${c.R.toFixed(2)}${c.B?` · B +${c.B.toFixed(2)}`:''} → score ${c.score.toFixed(2)}`}
function whyBtn(c){return P.explain?`<button class="why" data-act="why" data-id="${c.id}">${t('why')}</button>${openWhy===c.id?`<div class="whybox">${whyLine(c)}</div>`:''}`:''}
function focusCard(c,L,T){
  const tx=c.tx[L],lv=`<span class="lvtxt">${T.lv[c.level]||''}</span>`;
  let kick=`${c.icon} ${CATLBL[c.cat][L]}`,body='',cls='card focus';
  if(c.cat==='alert'||c.cat==='meteo'){cls+=' lvl-alert';kick=`<span style="color:var(--danger)">${c.icon} ${c.cat==='alert'?T.urgent:CATLBL.meteo[L]}</span>`;
    body=`<div class="ttl">${esc(tx.t)}</div><div class="meta">${esc(tx.d)}</div>`}
  else if(c.sess){const x=c.sess,now=S.t,w=walkMin(S.loc,x.b);
    body=`<div class="ttl">${esc(COURSES[x.c][L])}</div><div class="meta">${KINDS[x.k][L]} · ${esc(roomLabel(x,L))}</div>`;
    if(now>=x.sm){const el=now-x.sm,pct=Math.min(100,el/(x.em-x.sm)*100);
      body+=S.loc===x.b?`<div class="big">${fmt(x.sm)}–${fmt(x.em)}</div><div class="bar"><b style="width:${pct}%"></b></div><span class="pill">${T.endsAt(fmt(x.em))}</span>`
        :`<div class="big">${fmt(x.sm)}</div><span class="pill danger">⚠ ${T.started(Math.round(el))}</span><span class="pill">🚶 ${T.walk(w)}</span>`}
    else{const dt=x.sm-now;body+=`<div class="big">${fmt(x.sm)}</div><span class="pill">⏱ ${T.in(dur(dt,L))}</span>`;
      body+=S.loc===x.b?`<span class="pill">📍 ${T.here}</span>`:`<span class="pill">🚶 ${T.walk(w)}</span>`;
      if(S.gps==='ok'&&S.loc!==x.b&&w>=dt-2)body+=`<span class="pill danger">⚠ ${T.late}</span>`}
    body+=`<div class="qb"><button class="btn" data-act="goplan" data-b="${x.b}">🗺 ${t('showMap')}</button></div>`}
  else if(c.id==='resto'){const a=affluence(S.t),col=a.level>.66?'var(--danger)':a.level>.33?'var(--warn)':'var(--accent)';
    body=`<div class="ttl">${esc(tx.t)}</div><div class="meta">${esc(tx.d)}</div><div class="meta" style="margin-top:8px">${T.affl}</div><div class="bar"><b style="width:${Math.max(6,a.level*100)}%;background:${col}"></b></div>`}
  else if(c.id==='biblio'||c.id==='biblio_etab'){const cap=c.id==='biblio'?120:80,p=biblioPlaces(S.t,cap);
    body=`<div class="ttl" style="font-size:1em">${esc(tx.t.split(':')[0])}</div><div class="big">${p} <span style="font-size:.45em;font-weight:650">${T.places}</span></div><div class="meta">${esc(tx.d)}</div><div class="bar"><b style="width:${p/cap*100}%"></b></div>`}
  else if(c.id==='bus'){const bi=c.busInfo,ln=bi.ln;
    body=`<div class="ttl"><span class="lbadge" style="background:${ln.color}">${ln.short}</span> ${esc(ln.dirs[bi.dir][L])}</div><div class="meta">🚏 ${esc(BUILDINGS[bi.sid][L])}</div>`;
    if(bi.next!=null){const m=bi.next-S.t;body+=`<div class="big">${fmt(bi.next)}</div><span class="pill">⏱ ${T.in(dur(m,L))}</span>${bi.walk!=null?`<span class="pill">🚶 ${T.walk(bi.walk)}</span>`:''}${c.hurry?`<span class="pill danger">⚠ ${T.busHurry}</span>`:''}`}
    else body+=`<div class="meta" style="margin-top:6px">${esc(tx.t)}</div>`;
    const pl=passages(bi.sid,S.t,3);if(pl.length)body+=`<div class="plist">${pl.map(x=>`<div><span class="lbadge" style="background:${x.ln.color}">${x.ln.short}</span><span>${esc(x.ln.dirs[x.dir][L])}</span><b>${fmt(x.at)}</b></div>`).join('')}</div>`}
  else if(c.id==='metro'){const b=metroNext(S.t);
    body=`<div class="ttl">${esc(tx.t)}</div>${b?`<div class="big">${fmt(b)}</div><span class="pill">⏱ ${T.in(dur(b-S.t,L))}</span>`:''}<div class="meta" style="margin-top:6px">${esc(tx.d)}</div>`}
  else body=`<div class="ttl">${esc(tx.t)}</div><div class="meta">${esc(tx.d)}</div>`;
  return`<div class="${cls}"><div class="kicker"><span>${kick}</span>${lv}</div>${body}${whyBtn(c)}</div>`;
}
function itemRow(c,L,T){const tx=c.tx[L];
  return`<div class="item"><span class="ic">${c.icon}</span><div class="tx"><div class="t">${esc(tx.t)}</div><div class="d">${esc(tx.d)}</div>${whyBtn(c)}</div><span class="lv ${c.level}">${T.lv[c.level]||''}</span></div>`}

/* ---------------- Écrans ---------------- */
let TAB='home',agendaDay=null,mapSel=null,mapDest=null,lastHomeKey='';
function viewHome(c){
  const{prof,sit,shown,ui,hiddenN}=c,L=S.lang,T=TXT[L];
  let h=`<div class="hello">${S.t<(L==='ar'?720:1080)?T.morning:T.evening} ${esc(prof.name)}</div><div class="sub">${ETAB[prof.etab][L]} · ${DAYS[S.day][L]} ${fmt(S.t)}<br>📍 ${BUILDINGS[S.loc][L]}</div>`;
  h+=`<span class="sit">${SIT[sit.code].icon} ${SIT[sit.code][L]}</span>`;
  const ads=ui.rules.filter(r=>ADCHIP[r.id]&&r.on);
  if(ads.length)h+=`<div class="adrow">${ads.map(r=>r.ovr?`<button class="adchip off" data-act="restore" data-r="${r.id}">↺ ${ADCHIP[r.id][L]}</button>`
    :`<span class="adchip"><button class="adl" data-act="adwhy" data-r="${r.id}">${ADCHIP[r.id][L]}</button><button class="adx" data-act="undo" data-r="${r.id}" aria-label="Annuler">✕</button></span>`).join('')}</div>`;
  if(openAd){const r=ui.rules.find(x=>x.id===openAd);if(r&&r.on)h+=`<div class="adwhy"><b>${r.id} · ${esc(r.name)}</b><br>Événement : ${esc(r.e)}<br>Condition : ${esc(r.cond)}<br>Action : ${esc(r.a)}<br><small>${esc(r.type)} · initiative : ${esc(r.init)}</small></div>`}
  if(!navigator.onLine)h+=`<div class="hint-card">📴 ${t('offline')}</div>`;
  if(!P.demo&&S.loc==='hors'&&!REAL.loc)h+=`<div class="hint-card">📍 ${t('locHint')}</div>`;
  if(S.gps!=='ok')h+=`<div class="qbanner">📍 ${L==='ar'?`الموقع غير مؤكد: نحتفظ بآخر موقع موثوق (${BUILDINGS[S.loc].ar}).`:`Position incertaine : on garde la dernière position fiable (${BUILDINGS[S.loc].fr}).`}<div class="qb"><button class="btn warn" data-act="qok">${L==='ar'?'نعم، أنا هنا':'Oui, je suis ici'}</button><button class="btn warn" data-act="qfix">${L==='ar'?'تصحيح':'Corriger'}</button></div></div>`;
  if(ui.silent)h+=`<div class="silent">🔕 ${T.silent}${sit.cur?` — ${T.until} ${fmt(sit.cur.em)}`:''}</div>`;
  const focus=shown[0],alertOther=shown.find(x=>x.cat==='alert'&&x!==focus);
  if(alertOther)h+=`<div class="banner"><span>${alertOther.icon}</span><span>${esc(alertOther.tx[L].t)}</span></div>`;
  h+=focus?focusCard(focus,L,T):`<div class="card"><div class="meta">${T.nothing}</div></div>`;
  if(!ui.glance)h+=`<div class="assist"><div class="lbl"><span>✨ ${T.assistant}</span><i>${T.gen}</i></div>${esc(assistantText(sit,shown,L))}</div>`;
  const rest=shown.slice(1);
  if(rest.length){h+=`<div class="sect">${T.others}</div>`;rest.forEach(x=>h+=itemRow(x,L,T))}
  if(ui.showMap){const dest=sit.cur&&S.loc!==sit.cur.b?sit.cur.b:(sit.next?sit.next.b:(focus&&focus.b)||null);const bs=shown.find(x=>x.id==='bus');
    h+=`<div class="sect">${T.map}</div><div class="card mapcard" data-act="tab" data-tab="plan">${mapSVG({loc:S.loc,dest,L,buses:true,extra:bs?[bs.b]:[]})}</div>`}
  if(hiddenN>0)h+=`<div class="hidden-note">${T.hidden(hiddenN)}</div>`;
  return h;
}
function sessionsFor(d){const sv=S.day;S.day=d;const r=todaySessions();S.day=sv;return r}
function viewAgenda(){
  const L=S.lang,today=S.day;let d=agendaDay||(today>=1&&today<=5?today:1);
  let h=`<div class="hello">${t('agenda')}</div><div class="sub">${esc(PROFILES[S.profile].filiere)}</div><div class="days">`;
  for(let i=1;i<=5;i++)h+=`<button class="${i===d?'on':''} ${i===today?'today':''}" data-act="day" data-d="${i}">${DAYS[i][L]}</button>`;
  h+='</div>';const list=sessionsFor(d);
  if(!list.length)return h+`<div class="empty">${t('noClass')}</div>`;
  list.forEach(x=>{const isToday=d===today,past=isToday&&S.t>=x.em,now=isToday&&S.t>=x.sm&&S.t<x.em;
    let chip=x.cancelled?`<span class="chip danger">${t('cancelled')}</span>`:x.moved?`<span class="chip warn">${t('moved')}</span>`:'';
    if(isToday&&!x.cancelled)chip+=past?`<span class="chip mute">${t('done')}</span>`:now?`<span class="chip">${t('now')}</span>`:`<span class="chip mute">${t('next')}</span>`;
    if(x.k==='Examen')chip+=`<span class="chip danger">${KINDS.Examen[L]}</span>`;
    h+=`<div class="ses ${past?'past':''} ${now?'now':''} ${x.cancelled?'cancel':''}"><div class="tm">${x.s}<small>${x.e}</small></div><div><div class="c">${esc(COURSES[x.c][L])}${chip}</div><div class="meta">${KINDS[x.k][L]} · ${esc(roomLabel(x,L))}${S.loc!=='hors'?` · ${t('walk')(walkMin(S.loc,x.b))}`:''}</div><div class="acts"><button class="btn" data-act="goplan" data-b="${x.b}">🗺 ${t('showMap')}</button></div></div></div>`});
  return h;
}
function viewPlan(c){
  const L=S.lang,dest=mapDest||(c.sit.cur&&S.loc!==c.sit.cur.b?c.sit.cur.b:c.sit.next&&c.sit.next.b)||null;
  let h=`<div class="hello">${t('plan')}</div><div class="sub">📍 ${BUILDINGS[S.loc][L]}${dest?` → ${BUILDINGS[dest][L]} (${t('walk')(walkMin(S.loc,dest))})`:''}</div>`;
  h+=`<div class="mapwrap" id="planMap">${mapSVG({loc:S.loc,dest,L,view:'full',buses:true,labels:true,lines:true,interactive:true,big:true})}</div>`;
  if(mapSel&&BUILDINGS[mapSel]){const b=BUILDINGS[mapSel];
    h+=`<div class="place"><b>${b.stop?'🚏':'🏛'} ${esc(b[L])}</b>${b.approx?' <span class="chip warn">position à confirmer</span>':''}<div class="meta">${S.loc!=='hors'?t('walk')(walkMin(S.loc,mapSel)):''}</div>
      <div class="acts"><button class="btn solid" data-act="route" data-b="${mapSel}">🧭 ${t('route')}</button><button class="btn" data-act="here" data-b="${mapSel}">📍 ${t('here')}</button></div>
      ${b.stop?passages(mapSel,S.t,4).map(x=>`<div class="prow"><span class="lbadge" style="background:${x.ln.color}">${x.ln.short}</span><span>${esc(x.ln.dirs[x.dir][L])}</span><b>${fmt(x.at)}</b><i>${dur(x.at-S.t,L)}</i></div>`).join(''):''}</div>`}
  const bs=busesNow(S.t);
  h+=`<div class="sect">${t('stops')} · ${bs.length} ${t('live')}</div>`;
  for(const[k,b]of Object.entries(BUILDINGS)){if(!b.stop)continue;const pl=passages(k,S.t,3);
    h+=`<div class="stop"><h4>🚏 ${esc(b[L])}</h4>${pl.map(x=>`<div class="prow"><span class="lbadge" style="background:${x.ln.color}">${x.ln.short}</span><span>${esc(x.ln.dirs[x.dir][L])}</span><b>${fmt(x.at)}</b><i>${dur(x.at-S.t,L)}</i></div>`).join('')||`<div class="meta">—</div>`}</div>`}
  h+=`<div class="sect">${t('lines')}</div>`+Object.values(LINES).map(ln=>`<div class="prow"><span class="lbadge" style="background:${ln.color}">${ln.short}</span><span>${esc(ln.name[L])} · ${esc(ln.dirs.in[L])} / ${esc(ln.dirs.out[L])}</span><b></b><i></i></div>`).join('');
  h+=`<p class="meta" style="font-size:.78em;margin-top:10px">Plan redessiné à partir de Google Maps · horaires des navettes simulés.</p>`;
  return h;
}
function viewAlerts(c){
  const L=S.lang;let h=`<div class="hello">${t('alerts')}</div>`;
  h+=ALERTS.length?ALERTS.map(a=>`<div class="al ${a.unread?'unread':''}"><span style="font-size:1.3em">${a.icon}</span><div><div class="t">${esc(a.title)}</div><div class="d">${esc(a.body||'')} · ${a.time}</div></div></div>`).join(''):`<div class="empty">${t('noAlert')}</div>`;
  const ann=c.cands.filter(x=>!x.excluded&&['admin','info','event','club'].includes(x.cat));
  if(ann.length){h+=`<div class="sect">${t('annonces')}</div>`;ann.forEach(x=>h+=itemRow(x,L,TXT[L]))}
  ALERTS.forEach(a=>a.unread=false);unread=0;
  return h;
}
const sw=(id,on)=>`<label class="sw"><input type="checkbox" data-pref="${id}" ${on?'checked':''}><span></span></label>`;
function viewProfile(){
  const L=S.lang,p=PROFILES[S.profile];
  let h=`<div class="hello">${t('profile')}</div><div class="pcard"><div class="avatar">${p.name[0]}</div><div><b>${esc(p.name)} · ${S.age} ${L==='ar'?'سنة':'ans'}</b><div class="meta">${esc(ETAB[p.etab].long)}<br>${esc(p.filiere)}</div></div></div>`;
  h+=`<div class="set"><div class="r"><span>${t('change')}</span><select data-pref="profile">${Object.entries(PROFILES).map(([k,v])=>`<option value="${k}" ${k===S.profile?'selected':''}>${v.name} · ${v.etab} · ${v.level}</option>`).join('')}</select></div>
    <div class="r"><span>${t('lang')}</span><select data-pref="lang"><option value="fr" ${S.lang==='fr'?'selected':''}>Français</option><option value="ar" ${S.lang==='ar'?'selected':''}>العربية</option></select></div>
    <div class="r"><span>${t('big')}<small>${t('bigS')}</small></span>${sw('visual',S.visual)}</div>
    <div class="r"><span>${t('theme')}</span><select data-pref="theme">${['auto','light','dark'].map(v=>`<option value="${v}" ${P.theme===v?'selected':''}>${t(v)}</option>`).join('')}</select></div>
    <div class="r"><span>${t('notif')}<small>${t('notifS')}</small></span>${sw('notif',P.notif)}</div>
    <div class="r"><span>${t('explain')}<small>${t('explainS')}</small></span>${sw('explain',P.explain)}</div>
    <div class="r"><span>${t('demoT')}<small>${t('demoS')}</small></span>${sw('demo',P.demo)}</div></div>`;
  h+=`<div class="sect">${t('sensors')}</div><div class="set">
    <div class="r"><span>📍 GPS</span><span class="sens">${esc(SENS.geo)}</span></div>
    <div class="r"><span>🔋 Batterie</span><span class="sens">${esc(SENS.bat)}</span></div>
    <div class="r"><span>🚶 Mouvement</span><span class="sens">${esc(SENS.motion)}</span></div>
    <div class="r"><span>💡 Luminosité</span><span class="sens">${esc(SENS.light)}</span></div>
    <div class="r"><span>🌐 Réseau</span><span class="sens">${navigator.onLine?'en ligne':'hors ligne'}</span></div>
    <div class="r"><button class="btn solid" data-act="sensors">📡 ${t('enable')}</button></div></div>`;
  h+=`<div class="hint-card">💡 ${t('installed')}</div><div class="qb"><button class="btn warn" data-act="reset">${t('reset')}</button></div><p class="meta" style="font-size:.75em;text-align:center">Campus+ v${VERSION} · Mouadh Bedhief · Abdelhalim Mars · données du campus simulées</p>`;
  return h;
}

/* ---------------- Panneau « Pourquoi ? » (moteur de contexte) ---------------- */
function explainHTML(c){
  const{sit,cands,ui,prof}=c,q=quality();
  let h=`<h2>Moteur de contexte</h2><div><span class="code">${sit.code}</span> · ${SIT[sit.code].icon} ${SIT[sit.code].fr}</div><div class="whyt">${esc(sit.why)}${q.ok?'':`<br><span style="color:#b45309">⚠ ${esc(q.msg)}</span>`}</div>`;
  h+=`<pre>profil     ${prof.etab} · ${prof.level} · ${S.age} ans · ${S.lang.toUpperCase()}${S.visual?' · malvoyance':''}
temps      ${DAYS[S.day].fr} ${fmt(S.t)}
lieu       ${BUILDINGS[S.loc].fr}
mouvement  ${S.moving?'oui':'non'}
batterie   ${S.batteryMissing?'— (manquante)':S.battery+' %'}
lumière    ${Math.round(S.light)} %
source     ${P.demo?'mode démo (simulation)':'capteurs réels'}</pre>`;
  h+=`<h3>Règles ECA (événement → condition → action)</h3>`+ui.rules.map(r=>`<div class="rule ${r.on&&!r.ovr?'on':''} ${r.ovr?'ovr':''}"><b>${r.id}</b>${esc(r.name)} <span class="rs">${r.ovr?'ANNULÉE PAR L’UTILISATEUR':r.on?'ACTIVE':'inactive'}</span>
    <div class="eca"><i>E</i> ${esc(r.e||'')}<br><i>C</i> ${esc(r.cond)}<br><i>A</i> ${esc(r.a||r.eff)}<br><span>${esc(r.type||'')} · ${esc(r.init||'')}</span></div></div>`).join('');
  h+=`<h3>Journal des adaptations</h3><ul class="log">${LOG.slice(0,12).map(l=>`<li>${esc(l)}</li>`).join('')||'<li>—</li>'}</ul>`;
  h+=`<h3>Priorisation (score = 0,35·U + 0,30·T + 0,15·S + 0,20·R + B)</h3><table><tr><th>Information</th><th>Score</th><th>Décision</th></tr>`+
    cands.map(x=>`<tr><td>${x.icon} ${esc(x.tx.fr.t)}</td><td class="n">${x.score.toFixed(2)}</td><td><span class="st ${x.status==='Focus'?'f':x.status==='Affiché'?'a':''}">${esc(x.status)}</span></td></tr>`).join('')+'</table>';
  return h;
}

/* ---------------- Panneau « Mode démo » ---------------- */
let tdIdx=-1,scIdx=-1,playTimer=null,playSpeed=.25;
function demoHTML(){
  return `<h2>🧪 Mode démo · simulation du contexte</h2>
  <div class="g" style="border:0;margin:0;padding:0"><h3>TD5 · journée de Yasmine</h3><div class="chips" id="dTd">${TD5.map((s,i)=>`<button data-td="${i}" title="${esc(s.info)}">${s.label}</button>`).join('')}</div></div>
  <div class="g"><h3>Scénarios</h3><div class="chips" id="dSc">${SCENARIOS.map((s,i)=>`<button data-sc="${i}">${s.label}</button>`).join('')}</div></div>
  <div class="g"><h3>Temps</h3><div class="row"><label>Jour</label><select data-d="day">${[1,2,3,4,5].map(i=>`<option value="${i}">${DAYS[i].fr}</option>`).join('')}</select></div>
    <div class="row"><span class="clock" data-out="clock"></span><input type="range" data-d="t" min="420" max="1290" step="1"><button class="play" data-act="play">▶</button></div>
    <div class="row"><label>Vitesse</label><select data-d="speed"><option value=".25">×1</option><option value="1">×4</option><option value="5">×20</option></select></div></div>
  <div class="g"><h3>Lieu</h3><div class="row"><label>Position</label><select data-d="loc">${Object.entries(BUILDINGS).map(([k,b])=>`<option value="${k}">${b.stop?'🚏 ':''}${b.fr}</option>`).join('')}</select></div></div>
  <div class="g"><h3>Capteurs</h3><label class="sw2"><input type="checkbox" data-d="moving"> En mouvement</label>
    <div class="row"><label>Batterie</label><input type="range" data-d="battery" min="5" max="100"><span data-out="bat"></span></div>
    <div class="row"><label>Luminosité</label><input type="range" data-d="light" min="0" max="100"><span data-out="light"></span></div>
    <div class="row"><label>GPS</label><select data-d="gps"><option value="ok">Normal</option><option value="lost">Perdu</option><option value="jump">Incohérent</option></select></div>
    <label class="sw2"><input type="checkbox" data-d="batteryMissing"> Batterie : valeur manquante</label></div>
  <div class="g"><h3>Imprévus</h3><label class="sw2"><input type="checkbox" data-d="cancel"> Annulation du prochain cours</label><label class="sw2"><input type="checkbox" data-d="room"> Changement de salle</label><label class="sw2"><input type="checkbox" data-d="meteo"> Alerte météo</label></div>`;
}
function syncDemo(root){if(!root)return;
  const set=(sel,fn)=>root.querySelectorAll(sel).forEach(fn);
  set('[data-d="day"]',e=>e.value=S.day>=1&&S.day<=5?S.day:1);set('[data-d="t"]',e=>e.value=Math.round(S.t));set('[data-d="loc"]',e=>e.value=S.loc);
  set('[data-d="moving"]',e=>e.checked=S.moving);set('[data-d="battery"]',e=>e.value=S.battery);set('[data-d="light"]',e=>e.value=S.light);
  set('[data-d="gps"]',e=>e.value=S.gps);set('[data-d="batteryMissing"]',e=>e.checked=S.batteryMissing);
  set('[data-d="cancel"]',e=>e.checked=!!S.inj.cancel);set('[data-d="room"]',e=>e.checked=!!S.inj.room);set('[data-d="meteo"]',e=>e.checked=S.inj.meteo);
  set('[data-out="clock"]',e=>e.textContent=fmt(S.t));set('[data-out="bat"]',e=>e.textContent=S.battery+'%');set('[data-out="light"]',e=>e.textContent=Math.round(S.light)+'%');
  set('[data-td]',e=>e.classList.toggle('on',+e.dataset.td===tdIdx));set('[data-sc]',e=>e.classList.toggle('on',+e.dataset.sc===scIdx));
  set('[data-act="play"]',e=>{e.textContent=playTimer?'⏸':'▶';e.classList.toggle('on',!!playTimer)});
}
function applyState(sc){
  P.profile=sc.set.profile;P.age=null;P.lang=null;P.visual=null;savePrefs();
  const p=PROFILES[sc.set.profile];
  Object.assign(S,{age:p.age,lang:p.lang,visual:p.visual,gps:'ok',batteryMissing:false},sc.set,{t:toMin(sc.set.t)});
  S.inj={cancel:null,room:null,meteo:false};if(sc.inj)S.inj[sc.inj]=nextKey();
  mapDest=null;mapSel=null;tick();
}
function onDemoInput(e){
  const el=e.target,k=el.dataset.d;if(!k)return;tdIdx=-1;scIdx=-1;
  if(k==='day'){S.day=+el.value;S.inj.cancel=S.inj.room=null}
  else if(k==='t')S.t=+el.value;else if(k==='speed')playSpeed=+el.value;else if(k==='loc')S.loc=el.value;
  else if(k==='moving'||k==='batteryMissing')S[k]=el.checked;else if(k==='battery'||k==='light')S[k]=+el.value;else if(k==='gps')S.gps=el.value;
  else if(k==='cancel'||k==='room'){if(el.checked){const key=nextKey();if(!key){el.checked=false;toast("Aucun cours à venir aujourd'hui");return}S.inj[k]=key}else S.inj[k]=null}
  else if(k==='meteo')S.inj.meteo=el.checked;
  tick();
}
function onDemoClick(e){
  const td=e.target.closest('[data-td]'),sc=e.target.closest('[data-sc]'),pl=e.target.closest('[data-act="play"]');
  if(td){tdIdx=+td.dataset.td;scIdx=-1;applyState(TD5[tdIdx]);toast(TD5[tdIdx].info)}
  else if(sc){scIdx=+sc.dataset.sc;tdIdx=-1;applyState(SCENARIOS[scIdx])}
  else if(pl){if(playTimer){clearInterval(playTimer);playTimer=null}else playTimer=setInterval(()=>{if(S.t>=1290){clearInterval(playTimer);playTimer=null}S.t=Math.min(1290,S.t+playSpeed);tick()},120);tick()}
}

/* ---------------- Boucle principale ---------------- */
function tick(){
  if(!P.demo)syncReal();
  const c=compute(),L=S.lang,ui=c.ui,app=$('#app');
  if(P.onboarded)detectAlerts(c);
  logAdapt(c);
  const key=[L,ui.dark,ui.hc,ui.minimal,ui.glance,ui.silent,c.shown.map(x=>x.id).join(','),TAB,openWhy].join('|');
  const still=TAB==='home'&&key===lastHomeKey;lastHomeKey=key;
  app.className=(ui.dark?'dark ':'')+(ui.hc?'hc ':'')+(ui.eco?'eco ':'')+(ui.minimal?'minimal ':'')+(ui.glance?'glance ':'')+(still||TAB!=='home'?'still':'');
  app.dir=ui.rtl?'rtl':'ltr';app.lang=L;app.style.setProperty('--fs',ui.fs);document.documentElement.lang=L;
  const meta=document.querySelector('meta[name=theme-color]');if(meta)meta.content=ui.dark?'#0c1016':'#0f766e';
  const bv=batt(),icons=[];if(ui.silent)icons.push('🔕');if(ui.eco)icons.push('🍃');if(S.moving)icons.push('🚶');if(S.gps!=='ok')icons.push('📡?');if(!navigator.onLine)icons.push('📴');
  $('#status').innerHTML=`<span class="mode ${P.demo?'':'real'}">${P.demo?t('demo'):t('real')}</span>${icons.join(' ')}<span>${fmt(S.t)}</span><span class="batt${bv!=null&&bv<20?' low':''}" dir="ltr">${bv==null?'—':bv+'%'}<i><b style="width:${bv==null?0:bv}%"></b></i></span><button class="iconbtn" data-act="explain">${t('why')}</button>`;
  const view=$('#view'),st=view.scrollTop;
  view.innerHTML=TAB==='home'?viewHome(c):TAB==='agenda'?viewAgenda():TAB==='plan'?viewPlan(c):TAB==='alerts'?viewAlerts(c):viewProfile();
  if(still||TAB==='plan')view.scrollTop=st;
  const tabs=['home','agenda','plan','alerts','profile'],ic=['🏠','🗓','🗺','🔔','👤'];
  $('#tabs').innerHTML=tabs.map((k,i)=>`<button class="${TAB===k?'on':''}" data-tab="${k}"><span class="i">${ic[i]}</span>${UI[L].tabs[i]}${k==='alerts'&&unread?`<span class="badge">${unread}</span>`:''}</button>`).join('');
  const shell=$('#shell');shell.classList.toggle('no-demo',!P.demo);shell.classList.toggle('no-explain',!P.explain);
  const ds=$('#demoSide');ds.classList.toggle('on',P.demo);if(P.demo){if(!ds.dataset.built){ds.innerHTML=demoHTML();ds.dataset.built=1}syncDemo(ds)}
  const es=$('#explainSide');es.classList.toggle('on',P.explain);if(P.explain)es.innerHTML=explainHTML(c);
  $('#fab').hidden=!P.demo;
  const sh=$('#sheet');if(!$('#sheetBg').hidden){if(sh.dataset.kind==='explain')sh.innerHTML=`${closeBtn}<div class="ex">${explainHTML(c)}</div>`;else syncDemo(sh)}
}
const closeBtn='<button class="sheet-x" data-act="close" aria-label="Fermer">✕</button>';
function openSheet(kind){const sh=$('#sheet');sh.dataset.kind=kind;
  sh.innerHTML=kind==='demo'?`${closeBtn}<div class="ctl">${demoHTML()}</div>`:'';$('#sheetBg').hidden=false;tick()}

/* ---------------- Événements ---------------- */
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;TAB=b.dataset.tab;if(TAB!=='plan')mapSel=null;$('#view').scrollTop=0;lastHomeKey='';tick()});
$('#status').addEventListener('click',e=>{if(e.target.closest('[data-act="explain"]')){if(window.innerWidth>=1100){P.explain=!P.explain;savePrefs();tick()}else openSheet('explain')}});
$('#view').addEventListener('click',e=>{
  const g=e.target.closest('#planMap [data-b]');if(g){mapSel=g.dataset.b;tick();return}
  const a=e.target.closest('[data-act]');if(!a)return;const act=a.dataset.act;
  if(act==='tab'){TAB=a.dataset.tab;tick()}
  else if(act==='goplan'){TAB='plan';mapDest=a.dataset.b;mapSel=a.dataset.b;$('#view').scrollTop=0;tick()}
  else if(act==='route'){mapDest=a.dataset.b;tick()}
  else if(act==='here'){if(P.demo){S.loc=a.dataset.b;S.gps='ok'}else{REAL.manual={loc:a.dataset.b,until:Date.now()+30*60000};REAL.gps='ok'}toast('📍 '+BUILDINGS[a.dataset.b][S.lang]);tick()}
  else if(act==='day'){agendaDay=+a.dataset.d;tick()}
  else if(act==='undo'){OVR[a.dataset.r]=true;openAd=null;toast(`↺ ${ADCHIP[a.dataset.r][S.lang]} : ${S.lang==='ar'?'تم الإلغاء':'adaptation annulée'}`);tick()}
  else if(act==='restore'){delete OVR[a.dataset.r];toast(`✓ ${ADCHIP[a.dataset.r][S.lang]} : ${S.lang==='ar'?'أعيد التفعيل':'adaptation rétablie'}`);tick()}
  else if(act==='adwhy'){openAd=openAd===a.dataset.r?null:a.dataset.r;tick()}
  else if(act==='why'){openWhy=openWhy===a.dataset.id?null:a.dataset.id;tick()}
  else if(act==='qok'){if(P.demo)S.gps='ok';else{REAL.gps='ok';jumpCount=0}toast('📍 Position confirmée');tick()}
  else if(act==='qfix'){TAB='plan';tick()}
  else if(act==='sensors'){initSensors();toast('📡 Capteurs activés (autorise la localisation)');setTimeout(tick,600)}
  else if(act==='reset'){try{localStorage.removeItem(STORE)}catch(err){}location.reload()}
});
$('#view').addEventListener('change',e=>{const el=e.target,k=el.dataset.pref;if(!k)return;
  if(k==='profile'){P.profile=el.value;P.age=null;P.lang=null;P.visual=null;applyProfilePrefs();S.inj={cancel:null,room:null,meteo:false}}
  else if(k==='lang'){P.lang=el.value;S.lang=el.value}
  else if(k==='visual'){P.visual=el.checked;S.visual=el.checked}
  else if(k==='theme')P.theme=el.value;
  else if(k==='explain')P.explain=el.checked;
  else if(k==='notif'){P.notif=el.checked;if(el.checked&&'Notification' in window&&Notification.permission!=='granted')Notification.requestPermission().then(r=>{if(r!=='granted'){P.notif=false;savePrefs();toast('Notifications refusées');tick()}})}
  else if(k==='demo'){P.demo=el.checked;if(!P.demo){if(playTimer){clearInterval(playTimer);playTimer=null}initSensors();applyProfilePrefs()}}
  savePrefs();tick()});
['demoSide','sheet'].forEach(id=>{const r=$('#'+id);r.addEventListener('input',onDemoInput);r.addEventListener('click',onDemoClick)});
$('#sheetBg').addEventListener('click',e=>{if(e.target.id==='sheetBg'||e.target.closest('[data-act="close"]'))$('#sheetBg').hidden=true});
$('#fab').addEventListener('click',()=>openSheet('demo'));
window.addEventListener('online',tick);window.addEventListener('offline',tick);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
setInterval(()=>{if(!P.demo)tick()},20000);

/* ---------------- Premier lancement ---------------- */
function showOnboarding(){
  const box=$('#onbProfiles');let sel=P.profile||'yasmine';
  const draw=()=>box.innerHTML=Object.entries(PROFILES).map(([k,p])=>`<button class="pf ${k===sel?'on':''}" data-p="${k}"><b>${p.name} · ${p.age} ans</b><small>${p.etab} · ${esc(p.filiere)}</small></button>`).join('');
  draw();box.onclick=e=>{const b=e.target.closest('[data-p]');if(b){sel=b.dataset.p;$('#onbLang').value=PROFILES[sel].lang;draw()}};
  $('#onbLang').value=PROFILES[sel].lang;$('#onb').hidden=false;
  $('#onbGo').onclick=()=>{const lang=$('#onbLang').value;P.profile=sel;P.lang=lang;P.demo=$('#onbDemo').checked;P.onboarded=true;savePrefs();$('#onb').hidden=true;
    applyProfilePrefs();
    if(P.demo){const i=SCENARIOS.findIndex(s=>s.set.profile===sel);if(sel==='yasmine'){tdIdx=0;applyState(TD5[0])}else if(i>=0){scIdx=i;applyState(SCENARIOS[i])}P.lang=lang;S.lang=lang;savePrefs()}
    else initSensors();
    tick()};
}
applyProfilePrefs();
if(P.demo){const i=SCENARIOS.findIndex(s=>s.set.profile===S.profile);if(i>=0){const keep={lang:S.lang,age:S.age,visual:S.visual};Object.assign(S,SCENARIOS[i].set,{t:toMin(SCENARIOS[i].set.t)},keep);scIdx=i}}
else initSensors();
if(!P.onboarded)showOnboarding();
tick();

/* ---------------- Installation (service worker) ---------------- */
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
