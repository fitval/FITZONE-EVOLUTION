/* ===== COMMERCIAL (CRM, appels, agenda, tunnels) =====
   Écrans affichés dans dashboard.html. Les données viennent du moteur commercial (projet privé fitzone-tunnels),
   appelé avec la session du coach ; rien n'est gardé dans le navigateur. Réservé au super admin.
   CO_API_PROD vide = menu masqué en ligne. */
const CO_API_PROD='https://fitzone-evolution.cloud';
const CO_API=['localhost','127.0.0.1'].includes(location.hostname)?'http://localhost:3100':CO_API_PROD;
const CO_PAGES={'co-appels':'Appels','co-pipeline':'Pipeline','co-agenda':'Agenda','co-chiffres':'Chiffres','co-tunnels':'Tunnels','co-reglages':'Réglages commerciaux','co-lead':'Fiche lead'};
const CO_ETAPES=[['nouveau','Nouveau'],['a_rappeler','À rappeler'],['joint','Joint'],['booke','Booké'],['show','Show'],['no_show','No-show'],['close','Closé'],['perdu','Perdu']];
const CO_RES=[['joint','Joint'],['pas_de_reponse','Pas de réponse'],['messagerie','Messagerie'],['rappel','Rappel demandé'],['mauvais_numero','Mauvais numéro']];
const coS={page:'',vueAg:'cal',ag:null,lead:null,pour:null,semaine:'',jours:30,tunnel:'',q:'',d:null,seq:0,convertir:null};

// esc() du dashboard n'échappe pas les guillemets : ici tout passe par coE, utilisable aussi dans un attribut.
const coE=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const coLib=(l,k)=>(l.find(x=>x[0]===k)||[k,k])[1];
const coNom=l=>((l.first_name||'')+' '+(l.last_name||'')).trim()||l.email||'Sans nom';
const coF=(d,o)=>new Date(d).toLocaleString('fr-FR',{timeZone:'Europe/Paris',...o});
const coDate=d=>coF(d,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const coEuros=c=>(c/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:c%100?2:0});
const coIlya=d=>{const m=Math.max(0,Math.floor((Date.now()-new Date(d))/6e4));return m<1?"à l'instant":m<60?`il y a ${m} min`:m<1440?`il y a ${Math.floor(m/60)} h`:`il y a ${Math.floor(m/1440)} j`;};
const coEl=()=>document.getElementById('page-'+coS.page);

async function coApi(action,p){
  const{data:{session}}=await db.auth.getSession();
  let r;
  try{r=await fetch(CO_API+'/api/coach',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(session?.access_token||'')},body:JSON.stringify({...p,action})});}
  catch(e){throw new Error('Le moteur commercial ne répond pas. Vérifie qu’il est démarré.');}
  const d=await r.json().catch(()=>({erreur:'Réponse illisible du moteur commercial.'}));
  if(d&&d.erreur)throw new Error(d.erreur);
  return d&&'data' in d?d.data:d;
}
/** Envoie un formulaire ou une action, affiche le résultat, puis recharge l'écran. */
async function coFaire(action,p,btn){
  if(btn)btn.disabled=true;
  try{const r=await coApi(action,p);toast(r?.ok||'Enregistré','ok');closeModal();await coRecharger();coBadge();return true;}
  catch(e){toast(e.message,'err');return false;}
  finally{if(btn)btn.disabled=false;}
}
function coEnvoi(ev,action,vider){
  ev.preventDefault();const f=ev.target,p={};
  new FormData(f,ev.submitter).forEach((v,k)=>{p[k]=v;});
  coFaire(action,p,ev.submitter).then(ok=>{if(ok&&vider)f.reset();});
}

/* ---------- Installation dans le dashboard ---------- */
function coInstaller(){
  if(!CO_API||!window._perms?.isSuperAdmin)return;
  document.getElementById('nav-co-sec').style.display='';
  document.getElementById('nav-co-p').style.display='';
  coBadge();setInterval(()=>{if(!document.hidden)coBadge();},60000);
  setInterval(()=>{   // rafraîchit les appels sans déranger une saisie
    if(document.hidden||coS.page!=='co-appels'||document.querySelector('.overlay.show,#page-co-appels details[open]'))return;
    if(document.getElementById('page-co-appels').classList.contains('active'))coRecharger(true);
  },30000);
}
async function coBadge(){
  try{const{n}=await coApi('badge');const b=document.getElementById('coBadge');b.textContent=n;b.style.display=n?'':'none';}catch(e){/* le détail s'affiche à l'ouverture d'une page */}
}
function coRender(name){
  coS.page=name;
  if(name==='co-lead'&&!coS.lead){const id=sessionStorage.getItem('co_lead');if(id)coS.lead=id;else return coAller('co-pipeline');}
  if(name!=='co-agenda')coS.pour=null;
  coEl().innerHTML='<div class="co-vide">Chargement…</div>';coRecharger();
}
function coAller(p){showPage(p,document.getElementById('nav-'+p)||document.getElementById('nav-co-pipeline'));openSub('sub-co','arr-co');}
function coOuvrirLead(id){coS.lead=id;sessionStorage.setItem('co_lead',id);coAller('co-lead');}
function coPlanifier(id){const d=coS.d,l=Array.isArray(d)?d.find(x=>x.id===id):d;coS.vueAg='cal';coAller('co-agenda');coS.pour=l?{id:l.id,nom:coNom(l),phone:l.phone,email:l.email}:null;}
async function coRecharger(discret){
  const page=coS.page,n=++coS.seq,el=coEl();if(!el)return;
  const q={'co-appels':['appels'],'co-pipeline':['pipeline'],'co-agenda':coS.vueAg==='types'?['agendas']:['agenda',{semaine:coS.semaine}],'co-chiffres':['chiffres',{jours:coS.jours,tunnel:coS.tunnel}],'co-tunnels':['tunnels'],'co-reglages':['reglages'],'co-lead':['lead',{id:coS.lead}]}[page];
  try{const d=await coApi(...q);if(n!==coS.seq||page!==coS.page)return;coS.d=d;el.innerHTML=CO_VUES[page](d);}
  catch(e){if(!discret&&n===coS.seq)el.innerHTML=`<div class="co-vide"><p>${coE(e.message)}</p><button class="btn btn-ghost" onclick="coRecharger()">Réessayer</button></div>`;}
}
const coModal=(titre,corps)=>openModal(`<div class="modal" style="max-width:520px"><div class="mh"><div class="mt">${coE(titre)}</div><button class="mc" aria-label="Fermer" onclick="closeModal()">${ico('x')}</button></div><div class="mb">${corps}</div></div>`);
const coChamp=(l,a,v)=>`<label class="fg"><span class="fl">${l}</span><input class="fi" ${a} value="${coE(v)}"></label>`;
const coOk=t=>`<button class="btn btn-primary">${t}</button>`;

/* ---------- Fenêtres ---------- */
function coNouveauLead(){coModal('Ajouter un lead',`<form onsubmit="coEnvoi(event,'creerLead')"><div class="fr2">${coChamp('Prénom','name="first_name" required')}${coChamp('Nom','name="last_name"')}</div>${coChamp('Téléphone','name="phone" type="tel"')}${coChamp('Email','name="email" type="email"')}${coChamp('Origine','name="source" placeholder="Instagram, recommandation…"')}${coOk('Ajouter')}</form>`);}
function coNoter(id){coModal('Noter l’appel',`<form onsubmit="coEnvoi(event,'noterAppel')"><input type="hidden" name="id" value="${coE(id)}"><div class="co-radios" role="radiogroup" aria-label="Résultat">${CO_RES.map(([k,t])=>`<label><input type="radio" name="resultat" value="${k}" required onchange="coRappelRequis(this)">${t}</label>`).join('')}</div><label class="fg"><span class="fl">Rappeler le <span class="fl-o" id="coRapO">facultatif</span></span><input class="fi" type="datetime-local" name="rappel" id="coRap"></label><label class="fg"><span class="fl">Note</span><textarea class="fta" name="note" rows="2"></textarea></label>${coOk('Enregistrer l’appel')}</form>`);}
function coRappelRequis(r){const o=r.value==='rappel';document.getElementById('coRap').required=o;document.getElementById('coRapO').textContent=o?'obligatoire':'facultatif';}
function coRappel(id){coModal('Programmer un rappel',`<form onsubmit="coEnvoi(event,'programmerRappel')"><input type="hidden" name="id" value="${coE(id)}">${coChamp('Date et heure','name="rappel" type="datetime-local" required')}${coOk('Programmer')}</form>`);}
async function coConvertir(){
  const l=coS.d;if(!l.first_name||!l.last_name||!l.email){toast('Complète d’abord le prénom, le nom et l’email','info');return;}
  await openNewClientModal();   // fenêtre habituelle : contrat, paiement et invitation restent les mêmes
  coS.convertir={id:l.id,email:l.email.toLowerCase()};
  for(const[k,v]of Object.entries({nfFirst:l.first_name,nfLast:l.last_name,nfEmail:l.email,nfPhone:l.phone||''}))document.getElementById(k).value=v;
}
/** Appelé par doCreateClient une fois la fiche créée. */
async function coClientCree(c){
  const k=coS.convertir;if(!k||!c||String(c.email||'').toLowerCase()!==k.email)return;
  coS.convertir=null;
  try{await coApi('lierClient',{id:k.id,client:c.id});}catch(e){toast('Client créé, mais lead non relié : '+e.message,'err');}
}

/* ---------- Écrans ---------- */
const coActions=l=>`<div class="co-act"><button class="btn btn-ghost btn-sm" onclick="coNoter('${l.id}')">Noter l’appel</button><button class="btn btn-ghost btn-sm" onclick="coRappel('${l.id}')">${ico('bell')}Rappel</button><button class="btn btn-primary btn-sm" onclick="coPlanifier('${l.id}')">${ico('calendar')}Planifier</button></div>`;
const CO_VUES={
'co-appels'(ls){
  const g=[['Rappels à faire maintenant',[]],['Nouveaux leads, à appeler tout de suite',[]],['Jamais appelés, plus de 20 min',[]],['À relancer',[]],['No-show à rebooker',[]],['Joints, pas encore bookés',[]],['Rappels programmés',[]]];
  ls.forEach(l=>{const cb=l.callback_at?+new Date(l.callback_at):0;g[cb?(cb<=Date.now()?0:6):l.stage==='no_show'?4:l.stage==='joint'?5:l.nb_appels?3:Date.now()-new Date(l.created_at)<12e5?1:2][1].push(l);});
  if(!ls.length)return '<div class="co-vide">Personne à appeler. Les nouveaux leads arriveront ici automatiquement.</div>';
  return g.filter(x=>x[1].length).map(([t,x])=>`<section class="co-sec"><h2>${t} <span>${x.length}</span></h2><div class="card">${x.map(l=>`<article class="co-appel"><div class="co-quand">${coF(l.created_at,{day:'numeric',month:'short'})}<br><span>${coF(l.created_at,{hour:'2-digit',minute:'2-digit'})}</span></div><div><button class="co-nom" onclick="coOuvrirLead('${l.id}')">${coE(coNom(l))}</button><p class="${l.nb_appels?'':'co-rouge'}">Arrivé ${coIlya(l.created_at)}</p></div>${l.phone?`<a class="co-tel" href="tel:${coE(l.phone)}">${coE(l.phone)}</a>`:'<span>Pas de téléphone</span>'}${coActions(l)}<div class="co-suite">${l.appels.length?`<details><summary>${l.appels.length} appel${l.appels.length>1?'s':''}</summary>${l.appels.map(a=>`<p>${coDate(a.created_at)} : ${coLib(CO_RES,a.result)}${a.note?', '+coE(a.note):''}</p>`).join('')}</details>`:'<span>Aucun appel</span>'}<span>1er appel : ${l.premier_appel?coDate(l.premier_appel):'—'}</span><span>${l.reached?'Joint':'Pas encore joint'}</span>${l.callback_at?`<span>Rappel : ${coDate(l.callback_at)}</span>`:''}<span>${coE(l.funnel_name||l.source)}</span></div></article>`).join('')}</div></section>`).join('');
},
'co-pipeline'(ls){return `<input class="fi co-cherche" type="search" aria-label="Rechercher un lead" placeholder="Nom, email ou téléphone" value="${coE(coS.q)}" oninput="coS.q=this.value;document.getElementById('coKan').innerHTML=coKanban()"><div class="co-kan" id="coKan">${coKanban(ls)}</div>`;},
'co-lead'(l){
  return `<div class="co-haut"><h1>${coE(coNom(l))}</h1>${l.phone?`<a class="btn btn-ghost" href="tel:${coE(l.phone)}">Appeler</a>`:''}<button class="btn btn-ghost btn-sm" onclick="coInviter('${l.id}')">${ico('link')}Lien de réservation</button>${coActions(l)}</div><p class="co-doux">${coE(l.funnel_name||l.source)}, arrivé le ${coDate(l.created_at)}${l.qualified?'':', non qualifié'}${l.prochain_rdv?'. Prochain appel : '+coDate(l.prochain_rdv):''}${l.callback_at?'. Rappel prévu : '+coDate(l.callback_at):''}</p>
  <div class="co-ligne">${CO_ETAPES.map(([k,t])=>`<button class="chip${k===l.stage?' active':''}" aria-pressed="${k===l.stage}" onclick="coFaire('etape',{id:'${l.id}',etape:'${k}'},this)">${t}</button>`).join('')}</div>
  <div class="co-duo"><div><section class="card co-bloc"><h2>Coordonnées</h2><form onsubmit="coEnvoi(event,'majLead')"><input type="hidden" name="id" value="${l.id}"><div class="fr2">${coChamp('Prénom','name="first_name"',l.first_name)}${coChamp('Nom','name="last_name"',l.last_name)}</div><div class="fr2">${coChamp('Téléphone','name="phone" type="tel"',l.phone)}${coChamp('Email','name="email" type="email"',l.email)}</div><label class="fg"><span class="fl">Notes</span><textarea class="fta" name="notes" rows="5">${coE(l.notes)}</textarea></label>${coOk('Enregistrer')}</form></section>
  ${l.answers.length?`<section class="card co-bloc"><h2>Réponses au formulaire</h2>${l.answers.map(a=>`<p><span class="co-doux">${coE(a.question)}</span><br>${coE(a.reponse)}</p>`).join('')}</section>`:''}</div>
  <div><section class="card co-bloc"><h2>Client</h2>${l.client_id?`<p>Ce lead a sa fiche client.</p><button class="btn btn-ghost" onclick="openDet('${coE(l.client_id)}')">Ouvrir la fiche client</button>`:`<p class="co-doux">Ouvre la fenêtre « Nouveau client » avec ses infos déjà remplies.</p><button class="btn btn-primary" onclick="coConvertir()">${ico('plus')}Convertir en client</button>`}</section>
  <section class="card co-bloc"><h2>Paiements</h2>${l.paiements.map(p=>`<p><b>${coEuros(p.amount_cents-p.refunded_cents)}</b> ${coE(p.label)} <span class="co-doux">${coDate(p.created_at)}</span></p>`).join('')}<form class="co-ligne" onsubmit="coEnvoi(event,'paiement')"><input type="hidden" name="id" value="${l.id}">${coChamp('Montant (€)','name="montant" inputmode="decimal" required')}${coChamp('Libellé','name="label" placeholder="Whop, virement…"')}<button class="btn btn-ghost">Ajouter</button></form></section>
  <section class="card co-bloc"><h2>Historique</h2>${l.fil.map(f=>`<div class="co-fil"><span>${coDate(f.created_at)}</span><div class="${f.kind==='incident'?'co-rouge':''}">${f.kind==='appel'?'Appel : '+coLib(CO_RES,f.body):coE(f.body)}${f.note?`<p>${coE(f.note)}</p>`:''}</div></div>`).join('')}</section><button class="btn btn-danger btn-sm" onclick="coSupprimer()">Supprimer ce lead</button></div></div>`;
},
'co-agenda'(a){
  if(coS.vueAg==='types')return coOnglets()+coTypes(a);
  const H=46,DE=7,A=22,y=h=>((+h.slice(0,2)*60+ +h.slice(3))/60-DE)*H,hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  return coOnglets()+`<div class="co-haut"><p>${coS.pour?`<b>${coE(coS.pour.nom)}</b> est sélectionné : clique sur un horaire.`:'Clique sur un horaire pour réserver un appel.'}</p><button class="btn btn-ghost" onclick="coSemaine('${a.avant}')">Semaine précédente</button><button class="btn btn-ghost" onclick="coSemaine('')">Aujourd’hui</button><button class="btn btn-ghost" onclick="coSemaine('${a.apres}')">Semaine suivante</button></div>${a.panne?'<p class="co-rouge">Google Agenda ne répond pas : tes autres rendez-vous ne sont pas affichés.</p>':''}
  <div class="card co-sem"><div class="co-tetes"><span></span>${a.jours.map(j=>`<b class="${j===a.auj?'auj':''}">${new Date(j+'T12:00Z').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'})}</b>`).join('')}</div><div class="co-grille" style="height:${(A-DE)*H}px"><div class="co-h">${Array.from({length:A-DE},(_,i)=>`<span style="top:${i*H}px">${DE+i} h</span>`).join('')}</div>${a.jours.map(j=>`<div class="co-jour${j<a.auj?' passe':''}">${(a.semaine[new Date(j+'T12:00Z').getUTCDay()]||[]).map(([d,f])=>`<i class="co-ouv" style="top:${y(d)}px;height:${y(f)-y(d)}px"></i>`).join('')}${Array.from({length:(A-DE)*2},(_,i)=>hm(DE*60+i*30)).map(h=>`<button class="co-case" style="top:${y(h)}px;height:${H/2}px" ${j<a.auj?'disabled':''} aria-label="Réserver le ${j} à ${h}" onclick="coReserver('${j}T${h}')"><span>${h}</span></button>`).join('')}${a.occupes.filter(o=>o.jour===j).map(o=>`<i class="co-occ" style="top:${y(o.debut)}px;height:${Math.max(14,y(o.fin)-y(o.debut))}px">Occupé</i>`).join('')}${a.rdv.filter(r=>r.jour===j).map(r=>`<button class="co-rdv ${r.status}" style="top:${y(r.debut)}px;height:${Math.max(24,y(r.fin)-y(r.debut)-2)}px" onclick="coVoirRdv('${r.id}')"><b>${coE(r.nom)}</b> ${r.debut}${r.type?'<br>'+coE(r.type):''}</button>`).join('')}</div>`).join('')}</div></div>`;
},
'co-chiffres'(s){
  const e=[['Visiteurs',s.visiteurs],['Leads',s.leads],['Joints',s.joints],['Bookés',s.bookes],['Présents',s.shows],['Closés',s.closes]],m=Math.max(1,...e.map(x=>x[1])),pc=(a,b)=>b?Math.round(a/b*100)+' %':'—';
  const k=(v,t)=>`<div class="card co-bloc"><b class="co-gros">${v}</b><span class="co-doux">${t}</span></div>`;
  return `<div class="co-ligne">${[[7,'7 jours'],[30,'30 jours'],[90,'90 jours'],[0,'Tout']].map(([j,t])=>`<button class="chip${coS.jours===j?' active':''}" onclick="coS.jours=${j};coRecharger()">${t}</button>`).join('')}<select class="fs" style="width:auto" aria-label="Tunnel" onchange="coS.tunnel=this.value;coRecharger()"><option value="">Toutes les sources</option>${s.tunnels.map(t=>`<option value="${t.id}"${t.id===coS.tunnel?' selected':''}>${coE(t.name)}</option>`).join('')}</select></div>
  <div class="co-quatre">${k(coEuros(s.ca),'encaissés sur la période')}${k(pc(s.closes_appel,s.shows),'des présents ont acheté')}${k(pc(s.shows,s.shows+s.noshows),'taux de présence')}${k(s.delai==null?'—':s.delai<90?Math.round(s.delai)+' min':Math.round(s.delai/60)+' h','délai médian du 1er appel')}</div>
  <section class="card co-bloc"><h2>De la visite à la vente</h2>${e.map(([n,v],i)=>`<div class="co-bar"><span>${n}</span><i style="width:${v/m*100}%"></i><span><b>${v}</b>${i===1&&s.visiteurs>=s.formulaires&&s.visiteurs?' · '+pc(s.formulaires,s.visiteurs):i>1?' · '+pc(v,s.leads):''}</span></div>`).join('')}<p class="co-doux">Pour les leads : part des visiteurs qui ont rempli un formulaire. Ensuite : part des leads qui ont atteint l’étape.</p></section>`;
},
'co-tunnels'(d){
  return `<div class="co-tun-haut"><p class="co-doux" id="coTunN" role="status"></p><select class="fs" aria-label="Statut" onchange="coS.tunStatut=this.value;coTunListe()">${[['','Tous les statuts'],['ligne','En ligne'],['brouillon','Brouillons'],['archive','Archivés']].map(([k,t])=>`<option value="${k}"${(coS.tunStatut||'')===k?' selected':''}>${t}</option>`).join('')}</select><select class="fs" aria-label="Tri" onchange="coS.tunTri=this.value;coTunListe()">${[['','Modifiés récemment'],['nom','Par nom'],['leads','Plus de leads']].map(([k,t])=>`<option value="${k}"${(coS.tunTri||'')===k?' selected':''}>${t}</option>`).join('')}</select><input class="fi" type="search" aria-label="Rechercher un tunnel" placeholder="Rechercher" value="${coE(coS.tunQ||'')}" oninput="coS.tunQ=this.value;coTunListe()"></div><div class="card co-tuns" id="coTuns">${coTunLignes(d)}</div>`;
},
'co-reglages'(r){
  const d=r.dispo,et=(n,ok,b)=>`<div class="co-page"><b>${n}</b><span class="co-doux">${ok?'Connecté':'À configurer'}</span><div class="co-act">${b||''}</div></div>`,J=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'],n='type="number" required';
  return `<div class="co-etroit"><section class="card co-bloc"><h2>Connexions</h2>${et('Google Agenda et Meet',r.google,r.googleCles?`<button class="btn btn-ghost btn-sm" onclick="coOuvrir('/api/google/connexion')">${r.google?'Reconnecter':'Connecter'}</button>`:'')}${et('Stripe',r.stripe)}${et('Emails',r.emails)}</section>
  <section class="card co-bloc"><h2>Pixel Meta</h2><p class="co-doux">Mesure tes publicités Facebook et Instagram. Dès qu’un identifiant est enregistré, tes pages publiques affichent un bandeau cookies, et le pixel ne se charge que si la personne accepte.</p><form class="co-ligne" onsubmit="coEnvoi(event,'majPixel')">${coChamp('Identifiant du pixel','name="pixel" placeholder="Vide = désactivé"',r.pixel||'')}<button class="btn btn-ghost">Enregistrer</button></form></section>
  <section class="card co-bloc"><h2>Disponibilités pour les appels</h2><form onsubmit="coEnvoi(event,'majDispo')"><div class="co-champs">${coChamp('Durée (min)',n+' name="duree"',d.duree)}${coChamp('Pause entre deux (min)',n+' name="tampon"',d.tampon)}${coChamp('Un créneau toutes les (min)',n+' name="pas"',d.pas)}${coChamp('Délai minimum (h)',n+' name="preavisH"',d.preavisH)}${coChamp('Réservable jusqu’à (jours)',n+' name="horizonJ"',d.horizonJ)}</div>${[1,2,3,4,5,6,0].map(j=>coChamp(J[j],`name="jour${j}" placeholder="Fermé"`,(d.semaine[j]||[]).map(x=>x.join('-')).join(', '))).join('')}${coChamp('Jours fermés (JJ/MM/AAAA)','name="fermes"',d.fermes.map(x=>x.split('-').reverse().join('/')).join(', '))}${coOk('Enregistrer')}</form></section>
  <section class="card co-bloc"><h2>Offres en vente</h2>${[...r.produits,null].map(p=>`<form class="co-ligne" onsubmit="coEnvoi(event,'majProduit')">${p?`<input type="hidden" name="id" value="${p.id}">`:''}${coChamp('Nom','name="nom" required',p?.name)}${coChamp('Prix TTC (€)','name="prix" inputmode="decimal" required',p?String(p.amount_cents/100).replace('.',','):'')}${coChamp('Description','name="description"',p?.description)}${p?`<label class="co-case-v"><input type="checkbox" name="active"${p.active?' checked':''}> En vente</label>`:''}<button class="btn btn-ghost">${p?'Enregistrer':'Ajouter l’offre'}</button></form>`).join('')}</section>
  <section class="card co-bloc"><h2>Importer des leads</h2><p class="co-doux">Fichier CSV avec en première ligne : prénom, nom, email, téléphone, date, notes. Les leads déjà connus ne sont pas dupliqués.</p><div class="co-ligne"><input type="file" id="coCsv" accept=".csv,text/csv" aria-label="Fichier CSV"><button class="btn btn-ghost" onclick="coImporter(this)">Importer</button></div></section></div>`;
}};
function coKanban(ls){
  ls=ls||coS.d;const q=coS.q.toLowerCase(),v=ls.filter(l=>`${coNom(l)} ${l.email||''} ${l.phone||''}`.toLowerCase().includes(q));
  return CO_ETAPES.map(([k,t])=>{const c=v.filter(l=>l.stage===k);return `<section ondragover="event.preventDefault();this.classList.add('sur')" ondragleave="this.classList.remove('sur')" ondrop="coDeposer(event,'${k}')"><h2>${t} <span>${c.length}</span></h2>${c.slice(0,100).map(l=>`<article draggable="true" ondragstart="event.dataTransfer.setData('text/plain','${l.id}')"><button class="co-nom" onclick="coOuvrirLead('${l.id}')">${coE(coNom(l))}</button><p>${coE(l.funnel_name||l.source)}, ${coIlya(l.created_at)}</p>${l.qualified?'':'<p class="co-rouge">Non qualifié</p>'}<select class="fs" aria-label="Étape" onchange="coBouger('${l.id}',this.value)">${CO_ETAPES.map(([a,b])=>`<option value="${a}"${a===k?' selected':''}>${b}</option>`).join('')}</select></article>`).join('')}${c.length>100?`<p>Affine la recherche pour voir les ${c.length-100} autres.</p>`:''}</section>`;}).join('');
}
function coDeposer(ev,k){ev.preventDefault();coBouger(ev.dataTransfer.getData('text/plain'),k);}
async function coBouger(id,k){
  const l=coS.d.find(x=>x.id===id),o=document.getElementById('coKan');if(!l||!o)return;const avant=l.stage;if(avant===k){o.innerHTML=coKanban();return;}
  l.stage=k;o.innerHTML=coKanban();
  try{await coApi('etape',{id,etape:k});coBadge();}catch(e){l.stage=avant;if(coS.page==='co-pipeline')o.innerHTML=coKanban();toast(e.message,'err');}
}
function coSemaine(j){coS.semaine=j;coRecharger();}
function coReserver(quand){
  coModal('Réserver un appel',`<form onsubmit="coEnvoi(event,'reserver')"><div id="coQui"></div><label class="fg"><span class="fl">Type d’appel</span><select class="fs" name="agenda" onchange="this.form.duree.value=this.selectedOptions[0].dataset.d">${coS.d.types.map(t=>`<option value="${t.id}" data-d="${t.duree}">${coE(t.name)}</option>`).join('')}<option value="" data-d="${coS.d.duree}">Autre</option></select></label><div class="fr2">${coChamp('Date et heure','name="debut" type="datetime-local" required',quand)}${coChamp('Durée (min)','name="duree" type="number" min="10" max="240"',(coS.d.types[0]||coS.d).duree)}</div><label class="fg"><span class="fl">Note</span><textarea class="fta" name="notes" rows="2"></textarea></label>${coOk('Réserver l’appel')}</form>`);
  coQui(coS.pour);
}
let coRes=[],coT;
function coQui(l){document.getElementById('coQui').innerHTML=l?`<input type="hidden" name="lead" value="${coE(l.id)}"><div class="co-choisi"><b>${coE(l.nom)}</b><span>${coE(l.phone)}</span><span>${coE(l.email)}</span><button type="button" class="btn btn-ghost btn-xs" onclick="coQui(null)">Changer</button></div>`:`<label class="fg"><span class="fl">Lead</span><input class="fi" type="search" autocomplete="off" placeholder="Nom, téléphone ou email" oninput="coChercher(this.value)"></label><div class="co-ligne" id="coTrouves"></div>`;}
function coChercher(x){clearTimeout(coT);coT=setTimeout(async()=>{if(x.trim().length<2)return;try{coRes=await coApi('chercher',{x});const o=document.getElementById('coTrouves');if(o)o.innerHTML=coRes.length?coRes.map((l,i)=>`<button type="button" class="btn btn-ghost btn-sm" onclick="coQui({...coRes[${i}],nom:coNom(coRes[${i}])})">${coE(coNom(l))}</button>`).join(''):'Aucun lead trouvé.';}catch(e){toast(e.message,'err');}},250);}
function coVoirRdv(id){
  const r=coS.d.rdv.find(x=>x.id===id);if(!r)return;
  coModal(r.nom,`<p>${r.phone?`<a href="tel:${coE(r.phone)}">${coE(r.phone)}</a> `:''}${/^https:/.test(r.meet||'')?`<a href="${coE(r.meet)}" target="_blank" rel="noopener">Ouvrir le Meet</a>`:''}</p>${r.notes?`<p>${coE(r.notes)}</p>`:''}<div class="co-ligne"><button class="btn btn-primary" onclick="coFaire('majRdv',{id:'${r.id}',statut:'show'},this)">Présent</button><button class="btn btn-ghost" onclick="coFaire('majRdv',{id:'${r.id}',statut:'no_show'},this)">No-show</button>${r.status==='prevu'?`<button class="btn btn-danger" onclick="coAnnuler('${r.id}')">Annuler le RDV</button>`:''}<button class="btn btn-ghost" onclick="closeModal();coOuvrirLead('${r.lead}')">Ouvrir la fiche</button></div>${r.status==='prevu'?`<form onsubmit="coEnvoi(event,'majRdv')" style="margin-top:16px"><input type="hidden" name="id" value="${r.id}">${coChamp('Déplacer au','name="debut" type="datetime-local" required',r.jour+'T'+r.debut)}<button class="btn btn-ghost">Déplacer</button></form>`:''}`);
}
async function coAnnuler(id){if(await fzConfirm('Annuler ce rendez-vous ? Le lead recevra un email.',{ok:'Annuler le RDV',annuler:'Garder',danger:true}))coFaire('majRdv',{id,statut:'annule'});}
async function coSupprimer(){if(!await fzConfirm('Supprimer définitivement ce lead et tout son historique ?',{ok:'Supprimer',danger:true}))return;try{await coApi('supprimerLead',{id:coS.lead});coS.lead=null;sessionStorage.removeItem('co_lead');toast('Lead supprimé');coAller('co-pipeline');}catch(e){toast(e.message,'err');}}
/* ---------- Liste des tunnels ---------- */
const coSvg=d=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const CO_ICO={tunnel:coSvg('M4 5h16l-6 7.500V19l-4-2v-4.500z'),site:coSvg('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18')};
function coTunInfos(t){
  const l=t.pages,ligne=l.some(p=>p.published_at),change=t.kind==='funnel'?ligne&&l.some(p=>p.modif||!p.published_at):l.some(p=>p.modif);
  const maj=Math.max(new Date(t.created_at||0),...l.map(p=>+new Date(p.updated_at||0)));
  return{ligne,change,maj,jours:Math.floor((Date.now()-maj)/864e5)};
}
function coTunLignes(d){
  const q=(coS.tunQ||'').trim().toLowerCase(),st=coS.tunStatut||'',l=d.tunnels.map(t=>({...t,i:coTunInfos(t)})).filter(t=>(st==='archive')===!!t.archived&&(!q||t.name.toLowerCase().includes(q))&&(st!=='ligne'||t.i.ligne)&&(st!=='brouillon'||!t.i.ligne));
  l.sort(coS.tunTri==='nom'?(a,b)=>a.name.localeCompare(b.name,'fr'):coS.tunTri==='leads'?(a,b)=>b.leads-a.leads:(a,b)=>b.i.maj-a.i.maj);
  setTimeout(()=>{const n=document.getElementById('coTunN');if(n)n.textContent=`${l.length} tunnel${l.length>1?'s':''}`;});
  if(!l.length)return'<div class="co-vide">Aucun tunnel ne correspond.</div>';
  return l.map(t=>{
    const p0=t.pages[0],n=t.pages.length,f=t.kind==='funnel',e=t.i;
    const sous=e.change?`<span class="co-rouge">Modifications non publiées${e.jours>0?` depuis ${e.jours} jour${e.jours>1?'s':''}`:''}</span>`:`<span class="co-doux">${t.visites} visiteur${t.visites>1?'s':''}, ${t.leads} lead${t.leads>1?'s':''}${t.ca?', '+coEuros(t.ca):''}</span>`;
    const b=(txt,js,c='')=>`<button type="button" class="${c}" onclick="this.closest('details').open=false;${js}">${txt}</button>`;
    return `<div class="co-tun"><button type="button" class="co-tun-o" ${p0?`onclick="coEditer('${p0.id}')"`:`onclick="coNouvellePage('${t.id}')"`}><span class="co-tun-i">${CO_ICO[f?'tunnel':'site']}</span><span class="co-tun-n"><b>${coE(t.name)}</b>${sous}</span></button><span class="co-doux co-tun-p">${n} page${n>1?'s':''}</span><span class="co-tun-s${e.ligne?' on':''}">${e.ligne?'En ligne':'Brouillon'}</span><div class="co-act">${f&&t.pages.some(p=>p.modif)?`<button class="btn btn-ghost btn-sm" onclick="coTunnel('${t.id}','abandonner')">Abandonner</button>`:''}${f&&!t.archived&&n&&(e.change||!e.ligne)?`<button class="btn btn-primary btn-sm" onclick="coTunnel('${t.id}','publier')">Publier</button>`:''}</div>
    <details class="co-menu"><summary aria-label="Plus d’actions pour ${coE(t.name)}">•••</summary><div>${p0?b('Modifier',`coEditer('${p0.id}')`):''}${b('Ajouter une page',`coNouvellePage('${t.id}')`)}${p0?b('Copier le lien',`coCopier('${coE((t.pages.find(p=>p.published_at)||p0).url)}')`):''}${e.ligne?`<a href="${coE(t.pages.find(p=>p.published_at).url)}" target="_blank" rel="noopener">Voir en ligne</a>`:''}${b('Renommer',`coRenommer('majTunnel','${t.id}')`)}${f&&e.ligne?b('Mettre hors ligne',`coTunnel('${t.id}','retirer')`):''}${f?b(t.archived?'Réactiver':'Archiver',`coFaire('archiverTunnel',{id:'${t.id}'})`):''}</div></details></div>`;
  }).join('');
}
function coTunListe(){const e=document.getElementById('coTuns');if(e&&coS.d?.tunnels)e.innerHTML=coTunLignes(coS.d);}
document.addEventListener('click',e=>document.querySelectorAll('.co-menu[open]').forEach(m=>{if(!m.contains(e.target))m.open=false;}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.co-menu[open]').forEach(m=>{m.open=false;});});
const coTunTextes={publier:['Mettre en ligne toutes les pages de ce tunnel ?','Publier'],retirer:['Mettre ce tunnel hors ligne ? Ses liens ne marcheront plus. Les brouillons sont gardés.','Mettre hors ligne'],abandonner:['Abandonner les modifications et revenir aux pages en ligne ? C’est définitif.','Abandonner']};
async function coTunnel(id,quoi){const[t,ok]=coTunTextes[quoi];if(await fzConfirm(t,{ok,danger:quoi!=='publier'}))coFaire('actionTunnel',{id,quoi});}
/** L'éditeur s'ouvre à la place du dashboard ; « Tunnels » y ramène ici. */
async function coEditer(id){
  try{const{url}=await coApi('ouvrir',{vers:`/admin/editeur/${id}?t=${document.documentElement.dataset.theme==='dark'?'nuit':'clair'}`});location.href=url;}catch(e){toast(e.message,'err');}
}
function coNouveauTunnel(){coModal('Créer un tunnel',`<form onsubmit="coEnvoi(event,'creerTunnel')">${coChamp('Nom','name="nom" required')}<label class="fg"><span class="fl">Type</span><select class="fs" name="type"><option value="vide">Je pars de zéro, avec une page libre</option><option value="rdv">Vidéo puis réservation d’appel</option><option value="vente">Page de vente puis paiement</option></select></label>${coOk('Créer')}</form>`);}
function coNouvellePage(id){coModal('Ajouter une page',`<form onsubmit="coCreerPage(event)"><input type="hidden" name="id" value="${coE(id)}">${coChamp('Titre','name="titre" required')}<label class="fg"><span class="fl">Modèle</span><select class="fs" name="modele">${coS.d.modeles.map(([k,n])=>`<option value="${coE(k)}"${k==='libre'?' selected':''}>${coE(n)}</option>`).join('')}</select></label>${coOk('Créer et modifier')}</form>`);}
/** L'onglet s'ouvre tout de suite (sinon le navigateur le bloque), puis reçoit son lien à usage unique. */
async function coOuvrir(vers){const w=window.open('','_blank');try{const{url}=await coApi('ouvrir',{vers});if(w){w.opener=null;w.location=url;}else location.href=url;}catch(e){w?.close();toast(e.message,'err');}}
async function coImporter(b){const f=document.getElementById('coCsv').files[0];if(!f){toast('Choisis un fichier CSV','info');return;}if(f.size>3e6){toast('Fichier trop lourd (3 Mo maximum)','err');return;}coFaire('importer',{texte:await f.text()},b);}

/** Crée la page puis ouvre l'éditeur. */
async function coCreerPage(ev){
  ev.preventDefault();const b=ev.submitter;if(b)b.disabled=true;
  try{const r=await coApi('creerPage',Object.fromEntries(new FormData(ev.target)));closeModal();await coEditer(r.id);}
  catch(e){if(b)b.disabled=false;toast(e.message,'err');}
}
function coRenommer(action,id){
  const x=coS.d.tunnels.find(t=>t.id===id);if(!x)return;
  coModal('Renommer le tunnel',`<form onsubmit="coEnvoi(event,'${action}')"><input type="hidden" name="id" value="${coE(id)}">${coChamp('Nom','name="nom" required',x.name)}${x.kind==='funnel'?coChamp('Fin de l’adresse web','name="slug" required',x.slug)+'<p class="co-doux" style="margin-bottom:12px">Si tu changes l’adresse, les liens déjà partagés ne marcheront plus.</p>':''}${coOk('Enregistrer')}</form>`);
}

/* ---------- Types d'appel : pages de réservation publiques et privées ---------- */
const coOnglets=()=>`<div class="co-ligne">${[['cal','Calendrier'],['types','Pages de réservation']].map(([k,t])=>`<button class="chip${coS.vueAg===k?' active':''}" aria-pressed="${coS.vueAg===k}" onclick="coS.vueAg='${k}';coRecharger()">${t}</button>`).join('')}</div>`;
async function coCopier(t){try{await navigator.clipboard.writeText(t);toast('Lien copié','ok');}catch(e){coModal('Copie ce lien',`<input class="fi" readonly value="${coE(t)}" onfocus="this.select()">`);}}
function coTypes(d){
  return `<div class="co-haut"><p class="co-doux">Chaque type d’appel a sa page, ses questions et ses horaires.</p><button class="btn btn-ghost" onclick="coCopier('${coE(d.liste)}')">Copier le lien de la liste publique</button><button class="btn btn-primary" onclick="coEditerType()">${ico('plus')}Nouveau type d’appel</button></div><div class="co-types">${d.agendas.map(a=>`<section class="card co-bloc"><h2>${coE(a.name)} <span>${a.active?(a.visibility==='public'?'Publique':'Privée'):'Désactivée'}</span></h2><p class="co-doux">${a.duree} min, ${a.lieu==='meet'?'visio Google Meet':'téléphone'}, ${a.questions.length} question${a.questions.length>1?'s':''}, ${a.dispo?'horaires propres':'horaires généraux'}</p><p class="co-doux">${a.rdv} réservé${a.rdv>1?'s':''}, ${a.shows} présent${a.shows>1?'s':''}</p><p class="co-doux">${a.visibility==='public'?'Visible dans la liste publique.':'Accessible seulement avec son lien secret.'}</p><div class="co-act" style="justify-content:flex-start"><button class="btn btn-primary btn-sm" onclick="coCopier('${coE(a.url)}')">Copier le lien</button><a class="btn btn-ghost btn-sm" href="${coE(a.url)}" target="_blank" rel="noopener">Voir</a><button class="btn btn-ghost btn-sm" onclick="coEditerType('${a.id}')">Modifier</button>${a.visibility==='private'?`<button class="btn btn-ghost btn-sm" onclick="coNouveauLien('${a.id}')">Changer le lien</button>`:''}<button class="btn btn-danger btn-sm" onclick="coSupprimerType('${a.id}')">Supprimer</button></div></section>`).join('')}</div>`;
}
function coEditerType(id){
  const d=coS.d,a=d.agendas.find(x=>x.id===id),s=(a?.dispo||{}).semaine||d.general,J=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
  coS.ag=a?JSON.parse(JSON.stringify(a)):{name:'',slug:'',description:'',visibility:'public',duree:45,lieu:'meet',dispo:null,questions:[],message_ok:'',message_refus:'',active:true};
  const g=coS.ag,o=(v,t,c)=>`<option value="${v}"${v===c?' selected':''}>${t}</option>`;
  coModal(a?'Modifier le type d’appel':'Nouveau type d’appel',`<form id="coType" onsubmit="coSauverType(event)">${coChamp('Nom','name="name" required placeholder="Appel découverte"',g.name)}<label class="fg"><span class="fl">Description</span><textarea class="fta" name="description" rows="2">${coE(g.description)}</textarea></label>
  <div class="fr2"><label class="fg"><span class="fl">Page</span><select class="fs" name="visibility">${o('public','Publique',g.visibility)}${o('private','Privée (lien secret)',g.visibility)}</select></label><label class="fg"><span class="fl">Lieu</span><select class="fs" name="lieu">${o('meet','Visio Google Meet',g.lieu)}${o('telephone','Téléphone',g.lieu)}</select></label></div>
  <div class="fr2">${coChamp('Durée (min)','name="duree" type="number" min="10" max="240" required',g.duree)}${coChamp('Fin de l’adresse web','name="slug" placeholder="Automatique"',g.slug)}</div>
  <h3 class="co-h3">Questions avant la réservation</h3><div id="coQs"></div><button type="button" class="btn btn-ghost btn-sm" onclick="coQ('plus')">${ico('plus')}Ajouter une question</button>
  <h3 class="co-h3">Horaires</h3><label class="co-case-v"><input type="checkbox" name="horaires"${g.dispo?' checked':''} onchange="document.getElementById('coHor').hidden=!this.checked"> Horaires propres à ce type d’appel</label><div id="coHor"${g.dispo?'':' hidden'}>${[1,2,3,4,5,6,0].map(j=>coChamp(J[j],`name="jour${j}" placeholder="Fermé"`,(s[j]||[]).map(x=>x.join('-')).join(', '))).join('')}</div>
  <h3 class="co-h3">Messages</h3><label class="fg"><span class="fl">Après la réservation</span><textarea class="fta" name="message_ok" rows="2">${coE(g.message_ok)}</textarea></label><label class="fg"><span class="fl">Si la personne n’est pas qualifiée</span><textarea class="fta" name="message_refus" rows="2">${coE(g.message_refus)}</textarea></label>
  <label class="co-case-v"><input type="checkbox" name="active"${g.active?' checked':''}> Ouvert à la réservation</label>${coOk('Enregistrer')}</form>`);
  coDessinerQ();
}
function coDessinerQ(){
  document.getElementById('coQs').innerHTML=coS.ag.questions.map((x,i)=>`<fieldset class="co-q"><div class="co-ligne"><label class="fg" style="flex:1 1 100%"><span class="fl">Question ${i+1}</span><input class="fi" value="${coE(x.question)}" oninput="coS.ag.questions[${i}].question=this.value"></label><select class="fs" style="width:auto" aria-label="Type de réponse" onchange="coQ('type',${i},this.value)"><option value="choix"${x.type==='choix'?' selected':''}>Choix</option><option value="texte"${x.type==='texte'?' selected':''}>Texte libre</option></select>${i?`<button type="button" class="btn btn-ghost btn-sm" onclick="coQ('haut',${i})">Monter</button>`:''}<button type="button" class="btn btn-danger btn-sm" onclick="coQ('moins',${i})">Supprimer</button></div>${x.type==='choix'?x.reponses.map((r,k)=>`<div class="co-rep"><input class="fi" aria-label="Réponse ${k+1}" placeholder="Réponse ${k+1}" value="${coE(r.texte)}" oninput="coS.ag.questions[${i}].reponses[${k}].texte=this.value"><label class="co-case-v"><input type="checkbox"${r.disqualifie==='oui'?' checked':''} onchange="coS.ag.questions[${i}].reponses[${k}].disqualifie=this.checked?'oui':'non'"> Disqualifie</label><button type="button" class="btn btn-ghost btn-xs" aria-label="Retirer la réponse" onclick="coQ('rmoins',${i},${k})">${ico('x')}</button></div>`).join('')+`<button type="button" class="btn btn-ghost btn-xs" onclick="coQ('rplus',${i})">Ajouter une réponse</button>`:''}</fieldset>`).join('');
}
function coQ(quoi,i,v){
  const q=coS.ag.questions,rep=()=>({texte:'',disqualifie:'non'});
  if(quoi==='plus')q.push({question:'',type:'choix',reponses:[rep(),rep()]});
  else if(quoi==='moins')q.splice(i,1);
  else if(quoi==='haut')[q[i-1],q[i]]=[q[i],q[i-1]];
  else if(quoi==='type'){q[i].type=v;if(v==='choix'&&!q[i].reponses.length)q[i].reponses=[rep(),rep()];}
  else if(quoi==='rplus')q[i].reponses.push(rep());
  else if(quoi==='rmoins')q[i].reponses.splice(v,1);
  coDessinerQ();
}
function coSauverType(ev){
  ev.preventDefault();const f=Object.fromEntries(new FormData(ev.target)),semaine={};for(let j=0;j<7;j++)semaine[j]=f['jour'+j]||'';
  coFaire('majAgenda',{json:JSON.stringify({id:coS.ag.id,name:f.name,slug:f.slug,description:f.description,visibility:f.visibility,lieu:f.lieu,duree:f.duree,message_ok:f.message_ok,message_refus:f.message_refus,questions:coS.ag.questions,horaires:!!f.horaires,semaine,active:!!f.active})},ev.submitter);
}
async function coNouveauLien(id){if(await fzConfirm('Créer un nouveau lien secret ? L’ancien ne marchera plus.',{ok:'Changer le lien',danger:true}))coFaire('nouveauLienAgenda',{id});}
async function coSupprimerType(id){if(await fzConfirm('Supprimer ce type d’appel ? Sa page ne marchera plus. Les rendez-vous déjà pris restent dans l’agenda.',{ok:'Supprimer',danger:true}))coFaire('supprimerAgenda',{id});}
/** Lien personnel : la personne choisit directement son créneau, sans remplir ses coordonnées. */
async function coInviter(lead){
  try{const{agendas}=await coApi('agendas'),l=agendas.filter(a=>a.active);if(!l.length){toast('Crée d’abord un type d’appel dans Agenda','info');return;}
  coModal('Lien de réservation personnel',`<p class="co-doux" style="margin-bottom:12px">Envoie ce lien à ce lead : il choisit son créneau sans rien remplir. Valable 14 jours. Ne le partage qu’avec cette personne.</p><div class="co-ligne">${l.map(a=>`<button class="btn btn-ghost" onclick="coLienInvite('${a.id}','${coE(lead)}')">${coE(a.name)}</button>`).join('')}</div><input class="fi" id="coLien" readonly hidden aria-label="Lien" onfocus="this.select()">`);}catch(e){toast(e.message,'err');}
}
async function coLienInvite(agenda,lead){try{const{url}=await coApi('invitation',{agenda,lead}),i=document.getElementById('coLien');i.hidden=false;i.value=url;await navigator.clipboard.writeText(url).then(()=>toast('Lien copié','ok'),()=>{});}catch(e){toast(e.message,'err');}}
