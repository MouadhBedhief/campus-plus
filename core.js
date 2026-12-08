/* ======================= Utilitaires ======================= */
const $=s=>document.querySelector(s);
const toMin=s=>{const [h,m]=s.split(':').map(Number);return h*60+m};
const pad=n=>String(n).padStart(2,'0');
const fmt=m=>{m=((Math.round(m)%1440)+1440)%1440;return pad(Math.floor(m/60))+':'+pad(m%60)};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dur=(n,L)=>{n=Math.max(0,Math.round(n));if(n<60)return L==='ar'?`${n} دقيقة`:`${n} min`;const h=Math.floor(n/60),m=n%60;return L==='ar'?`${h} س ${pad(m)} د`:`${h} h ${pad(m)}`};
const interp=(pts,t)=>{if(t<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++){if(t<=pts[i][0]){const[a,va]=pts[i-1],[b,vb]=pts[i];return va+(vb-va)*(t-a)/(b-a)}}return pts[pts.length-1][1]};

/* ======================= Données du campus El Manar (simulées) ======================= */
const ETAB={
  FST:{fr:'FST',long:'Faculté des Sciences de Tunis',ar:'كلية العلوم بتونس'},
  ENIT:{fr:'ENIT',long:"École Nationale d'Ingénieurs de Tunis",ar:'المدرسة الوطنية للمهندسين بتونس'},
  FSEGT:{fr:'FSEGT',long:'Faculté des Sciences Économiques et de Gestion de Tunis',ar:'كلية العلوم الاقتصادية والتصرف بتونس'},
  FDSPT:{fr:'FDSPT',long:'Faculté de Droit et des Sciences Politiques de Tunis',ar:'كلية الحقوق والعلوم السياسية بتونس'},
  IPEIEM:{fr:'IPEIEM',long:"Institut Préparatoire aux Études d'Ingénieurs d'El Manar",ar:'المعهد التحضيري للدراسات الهندسية بالمنار'}
};
/* ======================= Plan du campus (calqué sur la capture Google Maps, ~1,9 m par unité) ======================= */
const BUILDINGS={
  fst_math:{x:80,y:105,w:78,h:26,fr:'FST · Dépt Mathématiques',ar:'كلية العلوم · قسم الرياضيات',short:{fr:'Maths',ar:'الرياضيات'}},
  fst_phys:{x:175,y:105,w:78,h:26,fr:'FST · Dépt Physique',ar:'كلية العلوم · قسم الفيزياء',short:{fr:'Physique',ar:'الفيزياء'}},
  fst_chim:{x:270,y:105,w:78,h:26,fr:'FST · Dépt Chimie',ar:'كلية العلوم · قسم الكيمياء',short:{fr:'Chimie',ar:'الكيمياء'}},
  fst_info:{x:80,y:180,w:78,h:26,fr:'FST · Dépt Informatique',ar:'كلية العلوم · قسم الإعلامية',short:{fr:'Info',ar:'الإعلامية'}},
  fst_bio:{x:175,y:180,w:78,h:26,fr:'FST · Dépt Biologie',ar:'كلية العلوم · قسم البيولوجيا',short:{fr:'Biologie',ar:'البيولوجيا'}},
  fst_central:{x:272,y:185,w:84,h:30,fr:'FST · Bâtiment central',ar:'كلية العلوم · المبنى المركزي',short:{fr:'Central',ar:'المركزي'}},
  fst_geo:{x:80,y:255,w:78,h:26,fr:'FST · Dépt Géologie',ar:'كلية العلوم · قسم الجيولوجيا',short:{fr:'Géologie',ar:'الجيولوجيا'}},
  enit:{x:300,y:385,w:84,h:30,fr:'ENIT',ar:'المدرسة الوطنية للمهندسين',short:{fr:'ENIT',ar:'ENIT'}},
  resto:{x:250,y:455,w:92,h:26,fr:'Restaurant universitaire',ar:'المطعم الجامعي',short:{fr:'Resto U',ar:'المطعم'}},
  clubs:{x:232,y:500,w:92,h:24,fr:'Espace des clubs',ar:'فضاء النوادي',short:{fr:'Clubs',ar:'النوادي'}},
  sport:{x:414,y:312,w:80,h:28,fr:'Terrains de sport',ar:'الملاعب الرياضية',short:{fr:'Stade',ar:'الملعب'}},
  ipeiem:{x:75,y:548,w:84,h:28,fr:'IPEIEM',ar:'المعهد التحضيري بالمنار',short:{fr:'IPEIEM',ar:'IPEIEM'}},
  presidence:{x:265,y:592,w:124,h:28,fr:'Présidence UTM',ar:'رئاسة جامعة تونس المنار',short:{fr:'Présidence UTM',ar:'رئاسة الجامعة'}},
  fsegt:{x:590,y:250,w:84,h:28,approx:true,fr:'FSEGT',ar:'كلية العلوم الاقتصادية والتصرف',short:{fr:'FSEGT ?',ar:'FSEGT ?'}},
  fdspt:{x:684,y:250,w:84,h:28,approx:true,fr:'FDSPT',ar:'كلية الحقوق والعلوم السياسية',short:{fr:'FDSPT ?',ar:'FDSPT ?'}},
  s_fst:{x:338,y:277,stop:true,fr:'Arrêt FST (route centrale)',ar:'محطة كلية العلوم'},
  s_stade:{x:500,y:453,stop:true,fr:'Arrêt Stade',ar:'محطة الملعب'},
  s_r21s:{x:553,y:488,stop:true,fr:'Arrêt R21 (sud)',ar:'محطة الطريق 21 (جنوب)'},
  s_r21n:{x:655,y:407,stop:true,fr:'Arrêt R21 (nord-est)',ar:'محطة الطريق 21 (شمال شرق)'},
  hors:{x:null,y:null,fr:'Hors campus',ar:'خارج الحرم الجامعي',short:{fr:'',ar:''}}
};
const PX_M=1.91, WALK_M_MIN=75;
function walkMin(a,b){if(a===b)return 0;if(a==='hors'||b==='hors')return 25;const A=BUILDINGS[a],B=BUILDINGS[b];return Math.max(1,Math.round(Math.hypot(A.x-B.x,A.y-B.y)*PX_M*1.1/WALK_M_MIN))}

const ROADS=[
  {d:'M195 0 C212 45 232 85 262 118 H470 L600 108 L655 62 L690 0',w:10},
  {d:'M460 0 V118',w:7},{d:'M470 57 H640',w:7},
  {d:'M690 0 C735 60 785 130 800 200 L815 260',w:13},
  {d:'M352 118 V520',w:10},
  {d:'M352 215 H452 Q474 215 476 245 L488 413 L498 520',w:9},
  {d:'M352 413 H488',w:8},
  {d:'M100 520 H498',w:8},
  {d:'M30 135 H345 M30 215 H345 M30 292 H345 M128 70 V330 M222 70 V330',w:4},
  {d:'M160 345 H345 M230 345 V515',w:4},
  {d:'M28 330 V640',w:7},
  {d:'M0 590 C60 620 110 648 150 660',w:9}
];
const GREENS=['M358 222 H452 Q468 222 470 245 L480 404 H358 Z','M358 420 H484 L492 505 L455 518 H358 Z',
  'M0 330 L55 340 L62 470 L0 482 Z','M0 140 L24 150 L27 300 L0 300 Z','M785 25 L820 12 V95 Z','M140 532 H186 V560 H140 Z'];

/* ======================= Bus spéciaux (simulation) ======================= */
// Le sens « in » suit le tracé du début vers la fin, le sens « out » le parcourt à l'envers.
const BUS_V=150; // unités de plan par minute (~17 km/h)
const every=(a,b,step)=>{const o=[];for(let m=toMin(a);m<=toMin(b);m+=step)o.push(fmt(m));return o};
const LINES={
  U1:{kind:'navette',short:'U1',color:'#e11d48',name:{fr:'Navette U1',ar:'الحافلة الجامعية U1'},
    route:[[690,0],[655,62],[600,108],[470,118],[352,118],[352,277],[352,413],[488,413],[492,453]],stops:['s_fst','s_stade'],
    dirs:{in:{fr:'→ Campus (terminus Stade)',ar:'← الحرم الجامعي'},out:{fr:'→ Foyer El Omrane',ar:'← مبيت العمران'}},
    trips:{in:['07:05','07:35','08:05','08:35','09:05','12:05','13:05'],out:['12:15','13:15','15:45','16:15','16:45','17:15','17:45','18:30']}},
  U2:{kind:'navette',short:'U2',color:'#7c3aed',name:{fr:'Navette U2',ar:'الحافلة الجامعية U2'},
    route:[[330,673],[498,528],[492,453],[488,413],[352,413],[352,277]],stops:['s_stade','s_fst'],
    dirs:{in:{fr:'→ Campus (terminus FST)',ar:'← الحرم الجامعي'},out:{fr:'→ Cités Bardo',ar:'← مبيتات باردو'}},
    trips:{in:['07:15','07:45','08:15','13:35'],out:['12:30','15:40','16:30','17:20','18:10']}},
  L511:{kind:'ligne',short:'511',color:'#0369a1',name:{fr:'Bus 511',ar:'الحافلة 511'},
    route:[[330,673],[560,474],[668,381],[823,247]],stops:['s_r21s','s_r21n'],
    dirs:{in:{fr:'→ Charguia',ar:'← الشرقية'},out:{fr:'→ Cité Zayatine',ar:'← حي الزياتين'}},
    trips:{in:every('06:10','21:00',25),out:every('06:22','21:00',25)}}
};
for(const ln of Object.values(LINES)){
  ln.cum=[0];for(let i=1;i<ln.route.length;i++)ln.cum.push(ln.cum[i-1]+Math.hypot(ln.route[i][0]-ln.route[i-1][0],ln.route[i][1]-ln.route[i-1][1]));
  ln.len=ln.cum[ln.cum.length-1];ln.stopAt={};
  ln.stops.forEach(sid=>{const st=BUILDINGS[sid];let bi=0,bd=1e9;ln.route.forEach((p,i)=>{const d=Math.hypot(p[0]-st.x,p[1]-st.y);if(d<bd){bd=d;bi=i}});ln.stopAt[sid]=ln.cum[bi]});
  ln.tm={in:ln.trips.in.map(toMin),out:ln.trips.out.map(toMin)};
}
function pointAt(ln,d){d=Math.max(0,Math.min(ln.len,d));let i=1;while(i<ln.cum.length-1&&ln.cum[i]<d)i++;
  const a=ln.route[i-1],b=ln.route[i],seg=(ln.cum[i]-ln.cum[i-1])||1,f=(d-ln.cum[i-1])/seg;
  return{x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,ang:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI}}
const isInTerminus=(ln,sid)=>ln.kind==='navette'&&Math.abs(ln.stopAt[sid]-ln.len)<1;
function busesNow(t){const out=[];
  for(const[id,ln]of Object.entries(LINES))for(const dir of['in','out'])for(const st of ln.tm[dir]){
    const el=(t-st)*BUS_V;if(el<0||el>ln.len)continue;
    const d=dir==='in'?el:ln.len-el,p=pointAt(ln,d);if(dir==='out')p.ang+=180;
    let ns=null,eta=1e9;for(const sid of ln.stops){const rem=dir==='in'?ln.stopAt[sid]-d:d-ln.stopAt[sid];if(rem>=-0.5&&rem/BUS_V<eta){eta=Math.max(0,rem/BUS_V);ns=sid}}
    out.push({id,dir,ln,...p,next:ns,eta})}
  return out}
const arrival=(ln,dir,st,sid)=>st+(dir==='in'?ln.stopAt[sid]:ln.len-ln.stopAt[sid])/BUS_V;
function passages(sid,t,n=4,filter,keepTerminus=false){const out=[];
  for(const[id,ln]of Object.entries(LINES)){if(!ln.stops.includes(sid))continue;
    for(const dir of['in','out']){if(filter&&!filter(id,dir))continue;if(dir==='in'&&isInTerminus(ln,sid)&&!keepTerminus)continue;
      for(const st of ln.tm[dir]){const a=arrival(ln,dir,st,sid);if(a>=t-0.2)out.push({id,dir,ln,at:a})}}}
  return out.sort((a,b)=>a.at-b.at).slice(0,n)}
function busInfo(){
  const p=PROFILES[S.profile],ln=LINES[p.bus.line],hors=S.loc==='hors';
  const dir=hors?(p.bus.home==='in'?'out':'in'):p.bus.home;
  let sid;
  if(hors){const ses=todaySessions().filter(x=>!x.cancelled&&x.em>S.t)[0];const target=ses?ses.b:ETAB_HOME[p.etab];
    sid=ln.stops.reduce((a,b)=>walkMin(b,target)<walkMin(a,target)?b:a)}
  else sid=ln.stops.reduce((a,b)=>walkMin(S.loc,b)<walkMin(S.loc,a)?b:a);
  const list=passages(sid,S.t,3,(id,d)=>id===p.bus.line&&d===dir,hors);
  return{ln,lineId:p.bus.line,dir,sid,next:list.length?list[0].at:null,walk:hors?null:walkMin(S.loc,sid),list};
}
const metroNext=t=>{const first=330,step=15,last=1410;if(t>last)return null;return first+Math.max(0,Math.ceil((t-first)/step))*step};

/* ======================= Rendu SVG du plan ======================= */
function viewFor(o){
  if(o.view==='full')return[0,0,820,650];
  if(o.view==='core')return[0,40,660,610];
  const pts=[];const add=k=>{if(k&&k!=='hors'&&BUILDINGS[k])pts.push(BUILDINGS[k])};
  add(o.loc);add(o.dest);(o.extra||[]).forEach(add);
  if(!pts.length)return[0,40,660,610];
  let x0=Math.min(...pts.map(p=>p.x))-95,x1=Math.max(...pts.map(p=>p.x))+95,y0=Math.min(...pts.map(p=>p.y))-70,y1=Math.max(...pts.map(p=>p.y))+70;
  let w=Math.max(330,x1-x0),h=Math.max(260,y1-y0);if(w<h*1.2)w=h*1.2;if(h<w*.72)h=w*.72;w=Math.min(w,820);h=Math.min(h,650);
  const cx=(x0+x1)/2,cy=(y0+y1)/2;return[Math.max(0,Math.min(820-w,cx-w/2)),Math.max(0,Math.min(650-h,cy-h/2)),w,h];
}
function mapSVG(o){
  const L=o.L||'fr',[vx,vy,vw,vh]=viewFor(o);
  let s=`<svg viewBox="${vx} ${vy} ${vw} ${vh}" class="map${o.interactive?' interactive':''}${o.big?' big':''}" role="img" aria-label="Plan du campus El Manar">`;
  s+=`<rect class="m-bg" x="0" y="0" width="820" height="650"/>`;
  s+=`<path class="green2" d="M330 690 L840 250 V700 H300 Z"/>`;
  GREENS.forEach(d=>s+=`<path class="green" d="${d}"/>`);
  s+=`<rect class="zone z-fst" x="18" y="62" width="328" height="268" rx="12"/><rect class="zone z-enit" x="150" y="335" width="196" height="182" rx="10"/><rect class="zone z-utm" x="100" y="525" width="246" height="118" rx="10"/><rect class="zone z-eco" x="536" y="224" width="200" height="54" rx="10"/>`;
  s+=`<text class="zone-t" x="300" y="318">${L==='ar'?'كلية العلوم':'FST'}</text><text class="zone-t" x="190" y="362">ENIT</text><text class="zone-t sm" x="222" y="636">${L==='ar'?'جامعة تونس المنار':'Université de Tunis El Manar'}</text>`;
  ROADS.forEach(r=>s+=`<path class="road-c" d="${r.d}" stroke-width="${r.w+3}"/>`);
  ROADS.forEach(r=>s+=`<path class="road" d="${r.d}" stroke-width="${r.w}"/>`);
  s+=`<path class="r21" d="M300 700 L840 232"/><path class="r21-l" d="M300 700 L840 232"/>`;
  s+=`<text class="rd-t" x="545" y="104" transform="rotate(-5 545 104)">Rue Habib Chatti</text><text class="rd-t" x="560" y="50">Rue 7160</text><text class="r21-t" x="640" y="432" transform="rotate(-41 640 432)">R21</text>`;
  if(o.lines)for(const ln of Object.values(LINES))s+=`<polyline class="bus-line" points="${ln.route.map(p=>p.join(',')).join(' ')}" stroke="${ln.color}"/>`;
  if(o.dest&&o.loc!=='hors'&&o.dest!==o.loc&&BUILDINGS[o.dest]){const A=BUILDINGS[o.loc],B=BUILDINGS[o.dest];s+=`<line class="route" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`}
  for(const[k,b]of Object.entries(BUILDINGS)){if(k==='hors'||b.stop)continue;
    s+=`<g class="bld${b.approx?' approx':''}${k===o.loc?' here':''}${k===o.dest?' dest':''}" data-b="${k}"><title>${b.fr}${b.approx?' (position à confirmer)':''}</title><rect x="${b.x-b.w/2}" y="${b.y-b.h/2}" width="${b.w}" height="${b.h}" rx="7"/><text x="${b.x}" y="${b.y+1}">${b.short[L]}</text></g>`}
  for(const[k,b]of Object.entries(BUILDINGS)){if(!b.stop)continue;
    s+=`<g class="stop${k===o.loc?' here':''}${k===o.dest?' dest':''}" data-b="${k}"><title>${b.fr}</title><rect x="${b.x-9}" y="${b.y-9}" width="18" height="18" rx="5"/><text x="${b.x}" y="${b.y+1}">B</text>${o.labels?`<text class="stop-t" x="${b.x+13}" y="${b.y+4}">${b[L]}</text>`:''}</g>`}
  if(o.buses)busesNow(S.t).forEach(bu=>{
    s+=`<g class="bus" transform="translate(${bu.x.toFixed(1)} ${bu.y.toFixed(1)})"><title>${bu.ln.name.fr} ${bu.ln.dirs[bu.dir].fr}</title><g transform="rotate(${bu.ang.toFixed(0)})"><path d="M14 0 L5 -6 L5 6 Z" fill="${bu.ln.color}"/></g><circle r="11" fill="${bu.ln.color}"/><text y="1">${bu.ln.short}</text>${o.labels?`<text class="bus-t" x="15" y="-10">${bu.ln.dirs[bu.dir][L]}</text>`:''}</g>`});
  if(o.loc!=='hors'){const b=BUILDINGS[o.loc],mx=b.stop?b.x+10:b.x+b.w/2-3,my=b.stop?b.y-10:b.y-b.h/2+2;s+=`<circle class="halo" cx="${mx}" cy="${my}" r="7"/><circle class="me" cx="${mx}" cy="${my}" r="6"/>`}
  return s+'</svg>';
}


const DAYS={1:{fr:'Lundi',ar:'الإثنين'},2:{fr:'Mardi',ar:'الثلاثاء'},3:{fr:'Mercredi',ar:'الأربعاء'},4:{fr:'Jeudi',ar:'الخميس'},5:{fr:'Vendredi',ar:'الجمعة'}};
const KINDS={Cours:{fr:'Cours',ar:'درس'},TD:{fr:'TD',ar:'أعمال موجهة'},TP:{fr:'TP',ar:'أعمال تطبيقية'},Examen:{fr:'Examen',ar:'امتحان'}};
const COURSES={
  analyse:{fr:'Analyse 1',ar:'التحليل 1'},algo:{fr:'Algorithmique',ar:'الخوارزميات'},physique:{fr:'Physique',ar:'الفيزياء'},
  algebre:{fr:'Algèbre',ar:'الجبر'},progC:{fr:'Programmation C',ar:'البرمجة بلغة C'},anglais:{fr:'Anglais',ar:'الإنجليزية'},
  sysdist:{fr:'Systèmes distribués',ar:'الأنظمة الموزعة'},iot:{fr:'IoT et edge computing',ar:'إنترنت الأشياء والحوسبة الطرفية'},
  ml:{fr:'Apprentissage automatique',ar:'تعلم الآلة'},secu:{fr:'Sécurité des réseaux',ar:'أمن الشبكات'},projet:{fr:'Projet tutoré',ar:'مشروع مؤطر'},
  iapervasive:{fr:'Informatique pervasive',ar:'الحوسبة المنتشرة'},seminaire:{fr:'Séminaire de recherche',ar:'ندوة بحثية'},
  reseaux:{fr:'Réseaux informatiques',ar:'الشبكات المعلوماتية'},signal:{fr:'Traitement du signal',ar:'معالجة الإشارة'},
  telecom:{fr:'Télécommunications',ar:'الاتصالات'},proba:{fr:'Probabilités',ar:'الاحتمالات'},antennes:{fr:'Antennes et propagation',ar:'الهوائيات والانتشار'},
  anglaisTech:{fr:'Anglais technique',ar:'الإنجليزية التقنية'},
  compta:{fr:'Comptabilité financière',ar:'المحاسبة المالية'},micro:{fr:'Microéconomie',ar:'الاقتصاد الجزئي'},stats:{fr:'Statistiques',ar:'الإحصاء'},
  marketing:{fr:'Marketing',ar:'التسويق'},droitCom:{fr:'Droit commercial',ar:'القانون التجاري'},
  societes:{fr:'Droit des sociétés',ar:'قانون الشركات'},fiscal:{fr:'Droit fiscal',ar:'القانون الجبائي'},bancaire:{fr:'Droit bancaire',ar:'القانون البنكي'},
  methodo:{fr:'Méthodologie du mémoire',ar:'منهجية إعداد المذكرة'},soutenance:{fr:'Soutenance blanche',ar:'مناقشة تجريبية'},
  mathsMP:{fr:'Mathématiques',ar:'الرياضيات'},infoMP:{fr:'Informatique',ar:'الإعلامية'},chimieMP:{fr:'Chimie',ar:'الكيمياء'},
  dsMaths:{fr:'Devoir surveillé de maths',ar:'فرض محروس في الرياضيات'}
};
const PROFILES={
  yasmine:{name:'Yasmine',age:19,etab:'FST',level:'L1',filiere:"Licence en sciences de l'informatique",lang:'fr',visual:false,bus:{line:'U1',home:'out'}},
  karim:{name:'Karim',age:24,etab:'FST',level:'M1',filiere:'Mastère de recherche en informatique',lang:'fr',visual:false,bus:{line:'U2',home:'out'}},
  sarra:{name:'Sarra',age:21,etab:'ENIT',level:'ING2',filiere:'Ingénieur 2e année, génie des télécommunications',lang:'fr',visual:false,bus:{line:'U1',home:'out'}},
  amine:{name:'Amine',age:20,etab:'FSEGT',level:'L2',filiere:'Licence en gestion',lang:'fr',visual:false,bus:{line:'L511',home:'out'}},
  hedi:{name:'Hédi',age:52,etab:'FDSPT',level:'M2',filiere:"Mastère pro droit des affaires (cours du soir)",lang:'ar',visual:true,bus:{line:'L511',home:'in'}},
  nour:{name:'Nour',age:18,etab:'IPEIEM',level:'MP1',filiere:'Cycle préparatoire MP, 1re année',lang:'fr',visual:false,bus:{line:'U2',home:'out'}}
};
const CONF={fr:'Salle de conférences',ar:'قاعة المحاضرات'};
const SCHEDULES={
  yasmine:[
    {d:1,s:'08:30',e:'10:00',c:'analyse',k:'Cours',b:'fst_central',room:'Amphi 1'},{d:1,s:'10:15',e:'11:45',c:'algo',k:'TD',b:'fst_info',room:'I-12'},{d:1,s:'14:00',e:'15:30',c:'physique',k:'Cours',b:'fst_phys',room:'Amphi P'},
    {d:2,s:'08:30',e:'10:00',c:'algebre',k:'Cours',b:'fst_math',room:'Amphi M'},{d:2,s:'10:15',e:'11:45',c:'progC',k:'TP',b:'fst_info',room:'Labo I-3'},{d:2,s:'14:00',e:'15:30',c:'anglais',k:'TD',b:'fst_central',room:'C-14'},
    {d:3,s:'10:15',e:'11:45',c:'algo',k:'Cours',b:'fst_central',room:'Amphi 2'},
    {d:4,s:'09:00',e:'11:00',c:'analyse',k:'Examen',b:'fst_central',room:'Amphi 1'},{d:4,s:'14:00',e:'15:30',c:'physique',k:'TD',b:'fst_phys',room:'P-10'},
    {d:5,s:'08:30',e:'10:00',c:'progC',k:'Cours',b:'fst_info',room:'I-01'}],
  karim:[
    {d:1,s:'08:30',e:'10:00',c:'sysdist',k:'Cours',b:'fst_info',room:'I-21'},{d:1,s:'10:15',e:'11:45',c:'iot',k:'TP',b:'fst_info',room:'Labo IoT'},{d:1,s:'15:45',e:'17:15',c:'ml',k:'Cours',b:'fst_central',room:'Amphi 3'},
    {d:2,s:'10:15',e:'11:45',c:'secu',k:'Cours',b:'fst_info',room:'I-21'},{d:2,s:'14:00',e:'17:00',c:'projet',k:'TP',b:'fst_info',room:'Labo IoT'},
    {d:3,s:'08:30',e:'10:00',c:'iapervasive',k:'Cours',b:'fst_info',room:'I-21'},
    {d:4,s:'08:30',e:'10:00',c:'sysdist',k:'TD',b:'fst_info',room:'I-21'},{d:4,s:'14:00',e:'16:00',c:'secu',k:'Examen',b:'fst_central',room:'Amphi 1'},
    {d:5,s:'10:15',e:'11:45',c:'seminaire',k:'Cours',b:'fst_central',room:CONF}],
  sarra:[
    {d:1,s:'08:30',e:'10:00',c:'reseaux',k:'Cours',b:'enit',room:'Bloc F1'},{d:1,s:'10:15',e:'11:45',c:'signal',k:'TD',b:'enit',room:'Bloc F2'},{d:1,s:'14:00',e:'17:00',c:'telecom',k:'TP',b:'enit',room:'Dépt TIC'},
    {d:2,s:'08:30',e:'10:00',c:'proba',k:'Cours',b:'enit',room:'Bloc F1'},{d:2,s:'14:00',e:'15:30',c:'antennes',k:'Cours',b:'enit',room:'Bloc F2'},
    {d:3,s:'10:15',e:'11:45',c:'anglaisTech',k:'TD',b:'enit',room:'Bloc F1'},
    {d:4,s:'09:00',e:'11:00',c:'reseaux',k:'Examen',b:'enit',room:'Bloc F2'},{d:4,s:'14:00',e:'15:30',c:'signal',k:'Cours',b:'enit',room:'Bloc F1'},
    {d:5,s:'08:30',e:'11:30',c:'telecom',k:'TP',b:'enit',room:'Dépt TIC'}],
  amine:[
    {d:1,s:'08:30',e:'10:00',c:'compta',k:'Cours',b:'fsegt',room:'Amphi B'},{d:1,s:'10:15',e:'11:45',c:'micro',k:'TD',b:'fsegt',room:'Salle 12'},{d:1,s:'14:00',e:'15:30',c:'stats',k:'Cours',b:'fsegt',room:'Amphi A'},
    {d:2,s:'14:00',e:'15:30',c:'stats',k:'TD',b:'fsegt',room:'Salle 7'},
    {d:3,s:'08:30',e:'10:00',c:'marketing',k:'Cours',b:'fsegt',room:'Amphi A'},
    {d:4,s:'10:15',e:'12:15',c:'compta',k:'Examen',b:'fsegt',room:'Amphi B'},
    {d:5,s:'08:30',e:'10:00',c:'droitCom',k:'Cours',b:'fsegt',room:'Amphi B'}],
  hedi:[
    {d:1,s:'17:30',e:'20:30',c:'societes',k:'Cours',b:'fdspt',room:'Amphi 3'},{d:2,s:'17:30',e:'20:30',c:'fiscal',k:'Cours',b:'fdspt',room:'Amphi 3'},
    {d:3,s:'17:30',e:'19:00',c:'methodo',k:'TD',b:'fdspt',room:'Salle 21'},{d:4,s:'17:30',e:'20:30',c:'bancaire',k:'Cours',b:'fdspt',room:'Amphi 3'},
    {d:5,s:'15:00',e:'16:30',c:'soutenance',k:'Examen',b:'fdspt',room:CONF}],
  nour:[
    {d:1,s:'08:00',e:'10:00',c:'mathsMP',k:'Cours',b:'ipeiem',room:'Amphi 1'},{d:1,s:'10:00',e:'12:00',c:'physique',k:'Cours',b:'ipeiem',room:'Amphi 1'},{d:1,s:'14:00',e:'16:00',c:'infoMP',k:'TP',b:'ipeiem',room:'Salle info 2'},
    {d:2,s:'08:00',e:'10:00',c:'chimieMP',k:'Cours',b:'ipeiem',room:'Amphi 2'},{d:2,s:'10:00',e:'12:00',c:'mathsMP',k:'TD',b:'ipeiem',room:'Salle 5'},
    {d:3,s:'08:00',e:'12:00',c:'dsMaths',k:'Examen',b:'ipeiem',room:'Amphi 1'},
    {d:4,s:'08:00',e:'10:00',c:'physique',k:'TD',b:'ipeiem',room:'Salle 5'},{d:4,s:'14:00',e:'16:00',c:'mathsMP',k:'Cours',b:'ipeiem',room:'Amphi 1'},
    {d:5,s:'08:00',e:'10:00',c:'infoMP',k:'Cours',b:'ipeiem',room:'Amphi 2'}]
};
const ETAB_HOME={FST:'fst_central',ENIT:'enit',FSEGT:'fsegt',FDSPT:'fdspt',IPEIEM:'ipeiem'};
const LIBRARY={FST:'fst_central'}; // lieu « bibliothèque » connu pour l'inférence REVISION
const prof=()=>PROFILES[S.profile];
const roomLabel=(x,L)=>BUILDINGS[x.b][L]+(x.room?` · ${typeof x.room==='string'?x.room:x.room[L]}`:'');

/* Sources « temps réel » simulées */
const biblioPlaces=(t,cap=120)=>Math.round(cap*(1-interp([[480,.15],[660,.7],[780,.5],[900,.85],[1080,.4],[1140,.2]],t)));
function affluence(t){const lv=Math.exp(-Math.pow((t-765)/40,2));return{level:lv,wait:Math.round(lv*20),lbl:lv>.66?{fr:'forte',ar:'مرتفع'}:lv>.33?{fr:'moyenne',ar:'متوسط'}:{fr:'faible',ar:'ضعيف'}}}

/* Flux d'informations du campus : target = 'all' (tout le campus) ou {etab:[...], level:[...]} */
const FEED=[
  {id:'resto',cat:'resto',icon:'🍽️',target:'all',b:'resto',win:[705,840],U:.2,text:L=>{const a=affluence(S.t);return L==='ar'
    ?{t:'قائمة اليوم · المطعم الجامعي',d:`كسكسي بالدجاج · سلطة مشوية · برتقال — الاكتظاظ ${a.lbl.ar}، انتظار حوالي ${a.wait} دقيقة`}
    :{t:'Menu du jour · Restaurant universitaire',d:`Couscous au poulet · salade méchouia · orange — affluence ${a.lbl.fr}, ~${a.wait} min d'attente`}}},
  {id:'biblio',cat:'biblio',icon:'📚',target:{etab:['FST']},b:'fst_central',win:[480,1140],U:.15,text:L=>{const p=biblioPlaces(S.t);return L==='ar'
    ?{t:`المكتبة المركزية لكلية العلوم: ${p} مكاناً شاغراً`,d:'المبنى المركزي، الطابق الثالث · مفتوحة حتى الساعة 19:00'}
    :{t:`Bibliothèque centrale FST : ${p} places libres`,d:"Bâtiment central, 3e étage · ouverte jusqu'à 19:00"}}},
  {id:'biblio_etab',cat:'biblio',icon:'📚',target:{etab:['ENIT','FSEGT','FDSPT','IPEIEM']},b:()=>ETAB_HOME[prof().etab],win:[480,1140],U:.15,text:L=>{const p=biblioPlaces(S.t,80),e=prof().etab==='FST'?{fr:'(autres établissements)',ar:'(مؤسسات أخرى)'}:ETAB[prof().etab];return L==='ar'
    ?{t:`مكتبة ${e.ar}: ${p} مكاناً شاغراً`,d:'قاعة المطالعة مفتوحة حتى الساعة 19:00'}
    :{t:`Bibliothèque ${e.fr} : ${p} places libres`,d:"Salle de lecture ouverte jusqu'à 19:00"}}},
  {id:'biblio_close',cat:'biblio',icon:'⏳',target:{etab:['FST']},b:'fst_central',win:[1095,1140],U:.45,text:L=>L==='ar'
    ?{t:'المكتبة المركزية تغلق على الساعة 19:00',d:'لا تنس إرجاع الكتب إلى شباك الإعارة'}
    :{t:'La bibliothèque centrale ferme à 19:00',d:'Pensez à rendre vos ouvrages au guichet de prêt'}},
  {id:'metro',cat:'bus',icon:'🚇',target:'all',win:[330,1410],tfn:t=>t>=1020?.6:.2,U:.1,text:L=>{const b=metroNext(S.t);return L==='ar'
    ?{t:b?`المترو الخط 5: ${fmt(b)}`:'لا يوجد مترو هذه الليلة',d:'محطة «المركب الجامعي» ← باب العسل · كل 15 دقيقة'}
    :{t:b?`Métro ligne 5 : ${fmt(b)}`:'Plus de métro ce soir',d:'Station Campus Universitaire → Bab Laassal · toutes les 15 min'}}},
  {id:'stage',cat:'admin',icon:'🗂️',target:{etab:['FST'],level:['M1','M2']},b:'fst_central',deadline:()=>5-S.day,U:.5,text:L=>L==='ar'
    ?{t:'اتفاقيات التربص: الإيداع قبل يوم الجمعة',d:'مصلحة شؤون الطلبة، المبنى المركزي · 8:30–15:00'}
    :{t:'Conventions de stage : dépôt avant vendredi',d:'Scolarité FST, bâtiment central · 8:30–15:00'}},
  {id:'rattrapage',cat:'admin',icon:'🗓️',target:{etab:['FST'],level:['L1','L2','L3']},b:'fst_central',deadline:()=>8-S.day,U:.35,text:L=>L==='ar'
    ?{t:`التسجيل في دورة التدارك: بقي ${8-S.day} أيام`,d:'عبر الإنترنت أو في شباك مصلحة شؤون الطلبة'}
    :{t:`Inscription à la session de rattrapage : J-${8-S.day}`,d:'En ligne ou au guichet de la scolarité FST'}},
  {id:'salle',cat:'salle',icon:'🚪',target:{etab:['FST']},b:'fst_info',win:[600,840],U:.1,text:L=>L==='ar'
    ?{t:'القاعة I-14 شاغرة حتى الساعة 14:00',d:'قسم الإعلامية · مناسبة للعمل الجماعي'}
    :{t:"Salle I-14 libre jusqu'à 14:00",d:'Dépt Informatique · idéale pour travailler en groupe'}},
  {id:'wifi',cat:'info',icon:'📶',target:{etab:['FST']},b:'fst_info',days:[1,3],at:780,end:840,U:.35,text:L=>L==='ar'
    ?{t:'صيانة شبكة الواي فاي في قسم الإعلامية 13:00–14:00',d:'استعمل شبكة المكتبة المركزية أثناء التدخل'}
    :{t:'Maintenance Wi-Fi au Dépt Informatique 13:00–14:00',d:"Utilisez le réseau de la bibliothèque centrale pendant l'intervention"}},
  {id:'forum',cat:'event',icon:'🏢',target:{etab:['ENIT']},b:'enit',days:[2],at:600,end:960,U:.35,text:L=>L==='ar'
    ?{t:'منتدى المؤسسات بالمدرسة الوطنية للمهندسين',d:'الثلاثاء 10:00–16:00 · البهو الرئيسي · أحضر سيرتك الذاتية'}
    :{t:'Forum entreprises ENIT',d:'Mardi 10:00–16:00 · hall principal · pensez à votre CV'}},
  {id:'parcours',cat:'admin',icon:'🧭',target:{etab:['FSEGT'],level:['L2']},b:'fsegt',deadline:()=>9-S.day,U:.4,text:L=>L==='ar'
    ?{t:`اختيار مسالك السنة الثالثة: بقي ${9-S.day} أيام`,d:'استمارة عبر الإنترنت · مصلحة الدراسات FSEGT'}
    :{t:`Choix des parcours de L3 : J-${9-S.day}`,d:'Formulaire en ligne · service des études FSEGT'}},
  {id:'ds_res',cat:'info',icon:'📊',target:{etab:['IPEIEM']},b:'ipeiem',days:[2,4],win:[480,1080],U:.4,text:L=>L==='ar'
    ?{t:'نتائج الفرض المحروس في الفيزياء معلقة',d:'السبورة الرئيسية بالمعهد التحضيري وعلى الموقع'}
    :{t:'Résultats du DS de physique affichés',d:"Tableau d'affichage de l'IPEIEM et en ligne"}},
  {id:'parking',cat:'info',icon:'🅿️',target:{etab:['FDSPT'],level:['M2']},b:'fdspt',win:[1020,1260],U:.3,text:L=>L==='ar'
    ?{t:'دروس مسائية: موقف سيارات مضاء أمام كلية الحقوق',d:'مفتوح حتى 21:30 · عون أمن في المكان'}
    :{t:'Cours du soir : parking éclairé devant la FDSPT',d:"Ouvert jusqu'à 21:30 · agent de sécurité sur place"}},
  {id:'club',cat:'club',icon:'🤝',target:'all',b:'clubs',days:[3],at:960,end:1050,U:.25,text:L=>L==='ar'
    ?{t:'ورشة نادي IEEE: مدخل إلى إنترنت الأشياء',d:'الأربعاء 16:00–17:30 · فضاء النوادي · مفتوحة لكل مؤسسات الحرم'}
    :{t:"Atelier Club IEEE : initiation à l'IoT",d:'Mercredi 16:00–17:30 · espace des clubs · ouvert à tout le campus'}},
  {id:'tournoi',cat:'event',icon:'⚽',target:'all',b:'sport',days:[4],at:960,end:1080,U:.2,text:L=>L==='ar'
    ?{t:'دورة كرة القدم بين المؤسسات',d:'الخميس 16:00–18:00 · الملاعب الرياضية'}
    :{t:'Tournoi de foot inter-établissements',d:'Jeudi 16:00–18:00 · terrains de sport'}},
  {id:'insertion',cat:'admin',icon:'💼',target:'all',b:'presidence',win:[540,720],U:.1,text:L=>L==='ar'
    ?{t:'مكتب التشغيلية: حصة استقبال 9:00–12:00',d:'رئاسة جامعة تونس المنار · مساعدة على التربصات والسيرة الذاتية'}
    :{t:"Bureau d'insertion : permanence 9:00–12:00",d:'Présidence UTM · aide stages et CV'}},
  {id:'bourse',cat:'admin',icon:'✈️',target:{level:['M1','M2','ING2']},deadline:()=>10,U:.3,text:L=>L==='ar'
    ?{t:'منح التنقل الدولي: الترشحات مفتوحة',d:'آخر أجل بعد 10 أيام · ملف عبر الإنترنت'}
    :{t:'Bourses de mobilité internationale : candidatures ouvertes',d:'Date limite dans 10 jours · dossier en ligne'}}
];

const SIT={
  EN_ROUTE_COURS:{icon:'🚶',fr:'En route vers le cours',ar:'في الطريق إلى الحصة'},
  AVANT_COURS:{icon:'⏱️',fr:'Avant le cours',ar:'قبل الحصة'},
  EN_COURS:{icon:'🎓',fr:'En cours',ar:'أثناء الحصة'},
  EN_RETARD:{icon:'⚠️',fr:'En retard',ar:'متأخر عن الحصة'},
  JOUR_EXAMEN:{icon:'📝',fr:"Jour d'examen",ar:'يوم امتحان'},
  EXAMEN_EN_COURS:{icon:'🤫',fr:'Examen en cours',ar:'امتحان جارٍ'},
  PAUSE_DEJEUNER:{icon:'🍽️',fr:'Pause déjeuner',ar:'استراحة الغداء'},
  REVISION:{icon:'📚',fr:'Révision',ar:'مراجعة'},
  FIN_JOURNEE:{icon:'🌙',fr:'Fin de journée',ar:'نهاية اليوم'},
  HORS_CAMPUS:{icon:'🏠',fr:'Hors campus',ar:'خارج الحرم الجامعي'},
  TEMPS_LIBRE:{icon:'☕',fr:'Temps libre',ar:'وقت فراغ'}
};
const BONUS={
  PAUSE_DEJEUNER:{resto:.3,salle:.1},REVISION:{biblio:.3,salle:.15},FIN_JOURNEE:{bus:.35,club:.15,event:.15},
  HORS_CAMPUS:{bus:.3,next:.2},EN_ROUTE_COURS:{next:.3,exam:.3},AVANT_COURS:{next:.2},
  JOUR_EXAMEN:{exam:.3,next:.2,biblio:.1},EN_RETARD:{cur:.35},EN_COURS:{cur:.2},EXAMEN_EN_COURS:{cur:.3},
  TEMPS_LIBRE:{club:.1,salle:.1,biblio:.05,event:.15}
};
const CATLBL={cur:{fr:'En cours',ar:'جارية الآن'},next:{fr:'Prochain cours',ar:'الحصة القادمة'},exam:{fr:'Examen',ar:'امتحان'},
  resto:{fr:'Restauration',ar:'الإطعام'},biblio:{fr:'Bibliothèque',ar:'المكتبة'},bus:{fr:'Transport',ar:'النقل'},admin:{fr:'Administration',ar:'الإدارة'},
  club:{fr:'Vie étudiante',ar:'الحياة الطلابية'},salle:{fr:'Espaces',ar:'الفضاءات'},info:{fr:'Info campus',ar:'أخبار الحرم'},event:{fr:'Événement',ar:'فعالية'},meteo:{fr:'Météo',ar:'الطقس'},alert:{fr:'Urgent',ar:'عاجل'}};
const TXT={
  fr:{morning:'Bonjour',evening:'Bonsoir',silent:'Mode silencieux',until:"jusqu'à",urgent:'Urgent',nothing:"Rien d'important pour le moment.",
      others:'À voir aussi',map:'Plan du campus',assistant:'Assistant',gen:'généré selon ton contexte',
      hidden:n=>`${n} information${n>1?'s':''} masquée${n>1?'s':''} pour ce contexte`,in:d=>`dans ${d}`,started:n=>`commencé depuis ${n} min`,
      endsAt:h=>`fin à ${h}`,walk:w=>`${w} min de trajet`,late:'Risque de retard : pars maintenant',busHurry:'Pars maintenant pour ne pas le rater',here:'Tu es sur place',
      places:'places libres',affl:'Affluence',lv:{critique:'Prioritaire',haute:'Important',normale:'Info'}},
  ar:{morning:'صباح الخير',evening:'مساء الخير',silent:'الوضع الصامت',until:'حتى',urgent:'عاجل',nothing:'لا شيء مهم في الوقت الحالي.',
      others:'معلومات أخرى',map:'خريطة الحرم الجامعي',assistant:'المساعد',gen:'مولَّد حسب سياقك',
      hidden:n=>`${n} معلومات مخفية حسب السياق`,in:d=>`بعد ${d}`,started:n=>`بدأت منذ ${n} دقيقة`,
      endsAt:h=>`تنتهي على الساعة ${h}`,walk:w=>`${w} دقيقة للوصول`,late:'خطر التأخر: انطلق الآن',busHurry:'انطلق الآن حتى لا تفوتك',here:'أنت في المكان',
      places:'مكاناً شاغراً',affl:'الاكتظاظ',lv:{critique:'أولوية',haute:'مهم',normale:'معلومة'}}
};
const THRESH=.30;

/* ======================= État du contexte ======================= */
const S={profile:'yasmine',age:19,lang:'fr',visual:false,day:1,t:500,loc:'s_fst',prevLoc:'s_fst',moving:false,battery:70,light:70,
  gps:'ok',batteryMissing:false,inj:{cancel:null,room:null,meteo:false},w:{U:.35,T:.30,S:.15,R:.20}};

/* ======================= ① Acquisition : emploi du temps du jour ======================= */
function todaySessions(){
  const list=(SCHEDULES[S.profile]||[]).filter(x=>x.d===S.day).map(x=>({...x,sm:toMin(x.s),em:toMin(x.e),key:`${S.profile}-${x.d}-${x.s}`}));
  list.sort((a,b)=>a.sm-b.sm);
  for(const x of list){
    if(S.inj.cancel===x.key)x.cancelled=true;
    if(S.inj.room===x.key){x.oldLabel={fr:roomLabel(x,'fr'),ar:roomLabel(x,'ar')};if(x.b.startsWith('fst_')){x.room=x.b==='fst_central'?'I-30':'Amphi 4';x.b=x.b==='fst_central'?'fst_info':'fst_central'}else x.room=(typeof x.room==='string'&&x.room==='Amphi 4')?'Amphi 5':'Amphi 4';x.moved=true}
  }
  return list;
}

/* ======================= ③ Inférence de la situation ======================= */
function inferSituation(sessions){
  const t=S.t,act=sessions.filter(x=>!x.cancelled);
  const cur=act.find(x=>x.sm<=t&&t<x.em)||null, next=act.find(x=>x.sm>t)||null, examLater=act.find(x=>x.k==='Examen'&&x.sm>t)||null;
  const lastEnd=act.length?Math.max(...act.map(x=>x.em)):null;
  const C=x=>`« ${COURSES[x.c].fr} »`, B=k=>BUILDINGS[k].fr;
  let code,why;
  if(cur){
    if(S.loc===cur.b){code=cur.k==='Examen'?'EXAMEN_EN_COURS':'EN_COURS';why=`${cur.k==='Examen'?'Examen':'Séance'} ${C(cur)} en cours (${fmt(cur.sm)}–${fmt(cur.em)}) et l'étudiant est dans le bâtiment (${B(cur.b)}).`}
    else{code='EN_RETARD';why=`${C(cur)} a commencé il y a ${t-cur.sm} min (${B(cur.b)}) mais l'étudiant est localisé ailleurs (${B(S.loc)}).`}
  }else if(S.loc==='hors'){
    if(next&&next.sm-t<=60){code='EN_ROUTE_COURS';why=`Hors campus et prochain cours ${C(next)} à ${fmt(next.sm)} (dans ${next.sm-t} min, ~25 min de trajet).`}
    else{code='HORS_CAMPUS';why=`Localisation hors campus et aucun cours dans l'heure qui vient.`}
  }else if(examLater){code='JOUR_EXAMEN';why=`Un examen (${C(examLater)}) est prévu aujourd'hui à ${fmt(examLater.sm)}, dans ${dur(examLater.sm-t,'fr')}.`}
  else if(next&&next.sm-t<=25){
    if(S.loc===next.b){code='AVANT_COURS';why=`Prochain cours ${C(next)} dans ${next.sm-t} min et l'étudiant est déjà sur place.`}
    else{code='EN_ROUTE_COURS';why=`Prochain cours ${C(next)} dans ${next.sm-t} min, l'étudiant n'est pas dans le bâtiment (${walkMin(S.loc,next.b)} min à pied).`}
  }else if(t>=705&&t<840){code='PAUSE_DEJEUNER';why=`Créneau 11:45–14:00 sans cours en cours ni imminent.`}
  else if(S.loc===LIBRARY[PROFILES[S.profile].etab]&&t<1140){code='REVISION';why=`L'étudiant est au bâtiment de la bibliothèque centrale et aucun cours n'est imminent.`}
  else if(!next&&(t>=960||(lastEnd!==null&&t>=lastEnd))){code='FIN_JOURNEE';why=`Plus aucun cours aujourd'hui${lastEnd!==null?` (dernier terminé à ${fmt(lastEnd)})`:''}.`}
  else{code='TEMPS_LIBRE';why=next?`Aucun cours en cours ; le prochain (${C(next)}) est dans ${dur(next.sm-t,'fr')}.`:`Aucun cours en cours ni prévu dans l'immédiat.`}
  return{code,why,cur,next,examLater};
}

/* ======================= Candidats ======================= */
function sessionItem(x,cat){
  const mk=L=>({t:COURSES[x.c][L],d:`${KINDS[x.k][L]} · ${roomLabel(x,L)} · ${fmt(x.sm)}–${fmt(x.em)}`});
  return{id:`sess-${x.s}-${cat}`,cat,icon:x.k==='Examen'?'📝':'🎓',target:'perso',b:x.b,at:x.sm,end:x.em,U:x.k==='Examen'?.9:cat==='cur'?.6:.5,sess:x,tx:{fr:mk('fr'),ar:mk('ar')}};
}
function candidates(sit,sessions){
  const out=[];
  if(sit.cur)out.push(sessionItem(sit.cur,'cur'));
  if(sit.next)out.push(sessionItem(sit.next,sit.next.k==='Examen'?'exam':'next'));
  if(sit.examLater&&sit.examLater!==sit.next)out.push(sessionItem(sit.examLater,'exam'));
  sessions.forEach(x=>{
    if(x.cancelled&&S.t<x.em)out.push({id:'alert-cancel',cat:'alert',icon:'⛔',target:'perso',U:1,win:[0,x.em],tx:{
      fr:{t:`Cours annulé : ${COURSES[x.c].fr} (${fmt(x.sm)})`,d:"Annoncé par l'enseignant · la séance de rattrapage sera communiquée plus tard"},
      ar:{t:`حصة ملغاة: ${COURSES[x.c].ar} (${fmt(x.sm)})`,d:'أعلن عنها الأستاذ · سيتم الإعلان عن حصة التدارك لاحقاً'}}});
    if(x.moved&&S.t<x.em)out.push({id:'alert-room',cat:'alert',icon:'🔀',target:'perso',U:.95,b:x.b,win:[0,x.em],tx:{
      fr:{t:`Changement de salle : ${COURSES[x.c].fr} → ${roomLabel(x,'fr')}`,d:`${fmt(x.sm)} · ancienne salle : ${x.oldLabel.fr}`},
      ar:{t:`تغيير القاعة: ${COURSES[x.c].ar} ← ${roomLabel(x,'ar')}`,d:`${fmt(x.sm)} · القاعة السابقة: ${x.oldLabel.ar}`}}});
  });
  if(S.inj.meteo)out.push({id:'meteo',cat:'meteo',icon:'🌧️',target:'all',U:.7,tx:{
    fr:{t:'Alerte météo : fortes pluies cet après-midi',d:'Privilégiez les passages couverts entre les blocs'},
    ar:{t:'تنبيه جوي: أمطار غزيرة بعد الظهر',d:'استعمل الممرات المغطاة بين الأقسام'}}});
  out.push(busItem(sit));
  FEED.forEach(f=>{
    if(f.days&&!f.days.includes(S.day))return;
    out.push({id:f.id,cat:f.cat,icon:f.icon,target:f.target,b:typeof f.b==='function'?f.b():f.b,win:f.win,tfn:f.tfn,at:f.at,end:f.end,U:f.U,
      deadline:typeof f.deadline==='function'?f.deadline():f.deadline,tx:{fr:f.text('fr'),ar:f.text('ar')}});
  });
  return out;
}

function busItem(sit){
  const bi=busInfo(),ln=bi.ln,m=bi.next!=null?bi.next-S.t:null;
  const hurry=m!=null&&bi.walk!=null&&m<15&&bi.walk>=m-1;
  const mk=L=>{const dl=ln.dirs[bi.dir][L],sn=BUILDINGS[bi.sid][L];
    if(m==null)return L==='ar'?{t:`لا مزيد من ${ln.name.ar} ${dl} اليوم`,d:'استعمل المترو (الخط 5) أو خطاً آخر'}:{t:`Plus de ${ln.name.fr} ${dl} aujourd'hui`,d:'Prends le métro (ligne 5) ou une autre ligne'};
    return L==='ar'?{t:`${ln.name.ar} ${dl}: ${fmt(bi.next)}`,d:`${sn} · بعد ${dur(m,'ar')}${bi.walk!=null?` · ${bi.walk} دقيقة مشياً`:''}`}
      :{t:`${ln.name.fr} ${dl} : ${fmt(bi.next)}`,d:`${sn} · dans ${dur(m,'fr')}${bi.walk!=null?` · ${bi.walk} min à pied`:''}`}};
  return{id:'bus',cat:'bus',icon:'🚌',target:'perso',b:bi.sid,U:hurry?.65:(sit.next&&S.loc!=='hors'?.1:.35),tfix:m==null?.05:Math.exp(-m/25),hurry,busInfo:bi,tx:{fr:mk('fr'),ar:mk('ar')}};
}

/* ======================= ④ Priorisation (score pondéré) ======================= */
const levelOf=s=>s>=.75?'critique':s>=.5?'haute':s>=THRESH?'normale':'basse';
function relevance(target,p){
  if(target==='perso')return 1;if(target==='all')return .6;
  const e=!target.etab||target.etab.includes(p.etab),l=!target.level||target.level.includes(p.level);
  if(!e||!l)return 0;return target.etab&&target.level?1:target.level?.9:.85;
}
function scoreItem(it,sit,prof){
  const t=S.t;let excluded=null,R,T=.5,Sp=.5;
  R=relevance(it.target,prof);if(R===0)excluded=it.target.etab&&!it.target.etab.includes(prof.etab)?'autre établissement':'profil non concerné';
  const H=90; // horizon d'anticipation (min) pour les événements non personnels
  if(it.tfix!=null)T=it.tfix;
  else if(it.at!=null){if(t>=it.at&&t<it.end)T=1;else if(t<it.at){T=Math.exp(-(it.at-t)/45);if(it.target!=='perso'&&it.at-t>H)excluded='trop tôt'}else{T=0;excluded=excluded||'événement terminé'}}
  else if(it.win){if(t>=it.win[0]&&t<it.win[1])T=it.tfn?it.tfn(t):1;else if(t<it.win[0]){T=Math.exp(-(it.win[0]-t)/45);if(it.win[0]-t>H)excluded=excluded||'trop tôt'}else{T=0;excluded=excluded||'hors horaire'}}
  else if(it.deadline!=null){if(it.deadline<0){T=0;excluded=excluded||'échéance dépassée'}else T=Math.exp(-it.deadline/4)}
  if(it.b){Sp=S.gps!=='ok'?.5:S.loc==='hors'?(BUILDINGS[it.b].stop?.6:.3):Math.max(0,1-walkMin(S.loc,it.b)/12)}
  const B=(BONUS[sit.code]||{})[it.cat]||0, w=S.w, sw=(w.U+w.T+w.S+w.R)||1;
  let score=Math.min(1,(w.U*it.U+w.T*T+w.S*Sp+w.R*R)/sw+B);
  if(excluded)score=0;
  return{...it,R,T,S:Sp,B,score,excluded,level:levelOf(score)};
}

/* ======================= ⑤ Règles d'adaptation de l'interface ======================= */
/* Qualité du contexte : valeurs manquantes ou incohérentes */
const batt=()=>S.batteryMissing?null:S.battery;
function quality(){
  const q={ok:true,gps:S.gps,raw:null,msg:null,bat:S.batteryMissing?'missing':'ok'};
  if(S.gps==='lost'){q.ok=false;q.msg="GPS : aucune valeur reçue → dernière position fiable conservée";}
  if(S.gps==='jump'){q.ok=false;q.raw='hors';
    const ses=todaySessions().find(x=>!x.cancelled&&x.sm<=S.t&&S.t<x.em);
    q.msg=`GPS brut « hors campus » rejeté : incohérent avec le Wi-Fi du campus${ses?` et la séance en cours (${COURSES[ses.c].fr})`:''}, et saut de plus d'1 km en moins d'une minute`;}
  if(S.batteryMissing){q.ok=false;q.msg=(q.msg?q.msg+' · ':'')+'Batterie : valeur manquante → règle énergie non évaluée';}
  return q;
}
function adapt(sit,cands){
  const senior=S.age>=45||S.visual, night=S.t>=1140||S.t<390||S.light<30, sun=S.light>=85&&!night, glance=S.moving,
        eco=batt()!=null&&batt()<20, silent=sit.code==='EN_COURS'||sit.code==='EXAMEN_EN_COURS', rtl=S.lang==='ar',
        urgent=cands.some(c=>!c.excluded&&c.cat==='alert');
  const rules=[
    {id:'R1',on:senior,name:'Accessibilité (âge, vision)',cond:`âge ≥ 45 ou malvoyance → âge=${S.age}${S.visual?', malvoyance':''}`,eff:'Police ×1,3, contraste renforcé, interface minimaliste (4 infos max, sans détails ni plan)'},
    {id:'R2',on:glance,name:"Mode « coup d'œil »",cond:`en_mouvement → ${S.moving?'vrai':'faux'}`,eff:"Une seule information, la plus prioritaire, en grand"},
    {id:'R3',on:night,name:'Thème sombre',cond:`heure ≥ 19:00 ou < 06:30, ou luminosité < 30 % → ${fmt(S.t)}, ${S.light} %`,eff:'Couleurs sombres pour le confort visuel'},
    {id:'R4',on:sun,name:'Contraste plein soleil',cond:`luminosité ≥ 85 % → ${S.light} %`,eff:'Contraste maximal pour rester lisible dehors'},
    {id:'R5',on:eco,name:"Économie d'énergie",cond:`batterie < 20 % → ${batt()==null?'valeur manquante (non évaluée)':batt()+' %'}`,eff:'Thème sombre, sans animations ni plan, 3 infos max'},
    {id:'R6',on:silent,name:'Mode silencieux',cond:`situation ∈ {EN_COURS, EXAMEN_EN_COURS} → ${sit.code}`,eff:'Seuls le cours actuel et les urgences restent visibles'},
    {id:'R7',on:rtl,name:'Langue et sens de lecture',cond:`langue → ${S.lang.toUpperCase()}`,eff:'Interface en arabe, mise en page de droite à gauche'},
    {id:'R8',on:urgent,name:"Alerte prioritaire",cond:'imprévu détecté (annulation, changement de salle)',eff:"Bandeau rouge ou carte d'alerte en tête"},
    {id:'R9',on:!quality().ok,name:'Qualité du contexte',cond:`GPS = ${S.gps==='ok'?'normal':S.gps==='lost'?'manquant':'incohérent'} · batterie = ${S.batteryMissing?'manquante':'ok'}`,eff:"Valeur rejetée ou manquante : dernière valeur fiable gardée, distance neutre, pas d'alerte de retard, confirmation demandée"}
  ];
  let maxItems=6;if(senior)maxItems=4;if(eco)maxItems=Math.min(maxItems,3);if(silent)maxItems=Math.min(maxItems,2);if(glance)maxItems=1;
  return{rules,senior,night,sun,glance,eco,silent,rtl,maxItems,minimal:senior||eco,dark:night||eco,hc:senior||sun,
    fs:(senior?1.3:1)*(glance?1.08:1),showMap:!(senior||eco||glance||silent)};
}

/* ======================= Assistant (génération de texte) ======================= */
function assistantText(sit,shown,L){
  const ar=L==='ar',C=x=>COURSES[x.c][L],R=x=>roomLabel(x,L),n=sit.next,cur=sit.cur,t=S.t,out=[];
  const al=shown.find(x=>x.cat==='alert');
  if(al)out.push(ar?`تنبيه: ${al.tx.ar.t}.`:`Attention : ${al.tx.fr.t}.`);
  const nxt=()=>n?(ar?` الحصة القادمة: ${C(n)} على الساعة ${fmt(n.sm)}.`:` Prochain cours : « ${C(n)} » à ${fmt(n.sm)}.`):'';
  switch(sit.code){
    case'EN_ROUTE_COURS':{const w=walkMin(S.loc,n.b),late=w>=n.sm-t-2;
      out.push(ar?`حصة ${C(n)} تبدأ على الساعة ${fmt(n.sm)} (${R(n)}). تحتاج حوالي ${w} دقيقة للوصول${late?'، انطلق الآن حتى لا تتأخر':''}.`
        :`Ton cours « ${C(n)} » commence à ${fmt(n.sm)} (${R(n)}). Compte environ ${w} min de trajet${late?' : pars maintenant pour ne pas être en retard':''}.`);break}
    case'AVANT_COURS':out.push(ar?`أنت في المكان: حصة ${C(n)} تبدأ بعد ${dur(n.sm-t,L)}.`:`Tu es déjà sur place : « ${C(n)} » commence dans ${dur(n.sm-t,L)}.`);break;
    case'EN_COURS':out.push(ar?`الحصة جارية. سأعرض لك الأهم فقط حتى الساعة ${fmt(cur.em)}.`:`Séance en cours : je n'affiche que l'essentiel jusqu'à ${fmt(cur.em)}.`);break;
    case'EN_RETARD':{const w=walkMin(S.loc,cur.b);out.push(ar?`بدأت حصة ${C(cur)} منذ ${t-cur.sm} دقيقة في ${R(cur)}، وتحتاج ${w} دقيقة للوصول.`:`« ${C(cur)} » a commencé il y a ${t-cur.sm} min (${R(cur)}), à ${w} min d'ici.`);break}
    case'EXAMEN_EN_COURS':out.push(ar?'الامتحان جارٍ، تم إيقاف الإشعارات. بالتوفيق!':'Examen en cours : notifications coupées. Bon courage !');break;
    case'JOUR_EXAMEN':{const e=sit.examLater;out.push(ar?`امتحان ${C(e)} على الساعة ${fmt(e.sm)} في ${R(e)} (بعد ${dur(e.sm-t,L)}).`:`Examen « ${C(e)} » à ${fmt(e.sm)}, ${R(e)} (dans ${dur(e.sm-t,L)}).`);
      if(PROFILES[S.profile].etab==='FST'&&S.loc!=='fst_central'&&t>=480&&t<1140)out.push(ar?`يوجد ${biblioPlaces(t)} مكاناً شاغراً في المكتبة المركزية للمراجعة.`:`${biblioPlaces(t)} places libres à la bibliothèque centrale pour réviser.`);else out.push(ar?'بالتوفيق!':'Bon courage !');break}
    case'PAUSE_DEJEUNER':{const a=affluence(t);out.push((ar?`استراحة الغداء. الاكتظاظ ${a.lbl.ar} في المطعم الجامعي (انتظار حوالي ${a.wait} دقيقة).`:`Pause déjeuner : affluence ${a.lbl.fr} au restaurant U (~${a.wait} min d'attente).`)+nxt());break}
    case'REVISION':out.push((ar?`يوجد ${biblioPlaces(t)} مكاناً شاغراً في المكتبة.`:`${biblioPlaces(t)} places libres à la bibliothèque.`)+(n?nxt():(ar?' لا توجد حصص أخرى اليوم.':" Plus de cours aujourd'hui.")));break;
    case'FIN_JOURNEE':{const bi=busInfo(),ln=bi.ln;
      if(bi.next!=null)out.push(ar?`انتهى يومك الدراسي. ${ln.name.ar} ${ln.dirs[bi.dir].ar} يمر من ${BUILDINGS[bi.sid].ar} على الساعة ${fmt(bi.next)} (${bi.walk} دقيقة مشياً).`:`Ta journée est terminée. Ton ${ln.name.fr} ${ln.dirs[bi.dir].fr} passe à l'${BUILDINGS[bi.sid].fr} à ${fmt(bi.next)} (${bi.walk} min à pied).`);
      else{const b=metroNext(t);out.push(ar?`انتهى يومك الدراسي. لا مزيد من ${ln.name.ar} اليوم${b?`، المترو القادم على الساعة ${fmt(b)}`:''}.`:`Ta journée est terminée. Plus de ${ln.name.fr} aujourd'hui${b?` : prochain métro à ${fmt(b)}`:''}.`)}break}
    case'HORS_CAMPUS':out.push(ar?`أنت خارج الحرم الجامعي.${n?` الحصة القادمة: ${C(n)} على الساعة ${fmt(n.sm)}.`:' لا توجد حصص أخرى اليوم.'}`:`Tu n'es pas sur le campus.${n?` Prochain cours : « ${C(n)} » à ${fmt(n.sm)}.`:" Plus de cours aujourd'hui."}`);break;
    default:{out.push(ar?`لديك وقت فراغ${n?` حتى الساعة ${fmt(n.sm)} (${C(n)})`:''}.`:`Tu as du temps libre${n?` jusqu'à ${fmt(n.sm)} (« ${C(n)} »)`:''}.`);
      const o=shown.find(x=>!x.sess&&x.cat!=='alert');if(o)out.push(ar?`لا تفوّت: ${o.tx.ar.t}.`:`À ne pas manquer : ${o.tx.fr.t}.`)}
  }
  return out.join(' ');
}


/* ======================= Scénarios de démonstration ======================= */
const SCENARIOS=[
  {label:'🌅 FST : matin pressé',set:{profile:'yasmine',day:1,t:'08:22',loc:'s_r21s',moving:true,battery:76,light:70}},
  {label:'🍽️ FST : pause déjeuner',set:{profile:'yasmine',day:1,t:'12:40',loc:'fst_info',moving:false,battery:58,light:60}},
  {label:'🎓 FST : en plein cours',set:{profile:'karim',day:1,t:'09:10',loc:'fst_info',moving:false,battery:64,light:55}},
  {label:"📝 FST : jour d'examen",set:{profile:'karim',day:4,t:'13:20',loc:'fst_central',moving:false,battery:81,light:50}},
  {label:'🏢 ENIT : forum entreprises',set:{profile:'sarra',day:2,t:'10:30',loc:'resto',moving:false,battery:70,light:75}},
  {label:'⛔ FSEGT : cours annulé',set:{profile:'amine',day:1,t:'10:02',loc:'fsegt',moving:false,battery:70,light:65},inj:'cancel'},
  {label:'🧓 FDSPT : 52 ans, cours du soir',set:{profile:'hedi',day:1,t:'17:12',loc:'s_r21n',moving:false,battery:66,light:45}},
  {label:'🔋 FDSPT : soir, batterie faible',set:{profile:'hedi',day:1,t:'20:45',loc:'fdspt',moving:false,battery:12,light:20}},
  {label:'🚌 FST : attraper son bus',set:{profile:'yasmine',day:1,t:'15:35',loc:'fst_phys',moving:false,battery:44,light:70}},
  {label:'☀️ IPEIEM : DS, plein soleil',set:{profile:'nour',day:3,t:'07:35',loc:'hors',moving:true,battery:90,light:95}}
];
const TD5=[
  {label:'E1 07:50',info:"E1 · 07:50 · hors campus, à l'arrêt → en route : prochain cours + navette U1 vers le campus",set:{profile:'yasmine',day:1,t:'07:50',loc:'hors',moving:false,battery:82,light:60}},
  {label:'E2 08:22',info:"E2 · 08:22 · descend à l'arrêt R21, marche → mode coup d'œil + alerte proactive « risque de retard »",set:{profile:'yasmine',day:1,t:'08:22',loc:'s_r21s',moving:true,battery:78,light:75}},
  {label:'E3 08:45',info:'E3 · 08:45 · en amphi (bâtiment central) → mode silencieux',set:{profile:'yasmine',day:1,t:'08:45',loc:'fst_central',moving:false,battery:74,light:55}},
  {label:'E4 10:05',info:"E4 · 10:05 · imprévu : le TD d'algorithmique change de salle → alerte rouge en tête",set:{profile:'yasmine',day:1,t:'10:05',loc:'fst_central',moving:false,battery:69,light:55},inj:'room'},
  {label:'E5 12:40',info:'E5 · 12:40 · pause au Dépt Informatique → menu et affluence du restaurant en tête',set:{profile:'yasmine',day:1,t:'12:40',loc:'fst_info',moving:false,battery:52,light:65}},
  {label:'E6 14:20 ⚠',info:"E6 · 14:20 · ERREUR : le GPS saute « hors campus » pendant le cours de physique → valeur rejetée, pas de fausse alerte, confirmation demandée",set:{profile:'yasmine',day:1,t:'14:20',loc:'fst_phys',moving:false,battery:31,light:55,gps:'jump'}},
  {label:'E7 15:35',info:'E7 · 15:35 · fin de journée, batterie 15 % → économie d’énergie + navette U1 à attraper',set:{profile:'yasmine',day:1,t:'15:35',loc:'fst_phys',moving:false,battery:15,light:60}}
];
const nextKey=()=>{const n=todaySessions().find(x=>x.sm>S.t&&!x.cancelled);return n?n.key:null};
