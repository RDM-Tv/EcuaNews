/* ═════════ ¿EL EQUIPO DIBUJA EMOJIS? (Windows 7 y similares no) ═════════ */
const EMOJI_OK=(()=>{try{
  const c=document.createElement('canvas');c.width=c.height=28;
  const x=c.getContext('2d');x.textBaseline='top';x.font='22px sans-serif';x.fillText('\u{1F600}',0,0);
  const d=x.getImageData(0,0,28,28).data;let col=0;
  for(let i=0;i<d.length;i+=4){if(d[i+3]>0&&(Math.abs(d[i]-d[i+1])>25||Math.abs(d[i+1]-d[i+2])>25))col++;}
  return col>6;
}catch(e){return true;}})();
const E=t=>EMOJI_OK?t:'';
const API='https://ecual-backend.onrender.com/api';
const PAGE_SIZE=30;
const CAT_ICO={seguridad:'shield',politica:'landmark',economia:'dollar',transito:'car',salud:'health',deportes:'ball',tecnologia:'laptop',farandula:'star',internacional:'globe',educacion:'book',general:'news'};
const EMO={user:'👤',sun:'☀️',moon:'🌙',bell:'🔔',download:'⬇',share:'↗',refresh:'⟳',search:'🔍',find:'🔎',pin:'📍',tack:'📌',news:'📰',bookmark:'🔖',headphones:'🎧',stop:'⏹',shield:'🚔',landmark:'🏛️',dollar:'💰',car:'🚗',health:'🏥',ball:'⚽',laptop:'💻',star:'🌟',play:'▶',alert:'⚠️',mega:'📢',globe:'🌍',book:'🎓',logo:'🦅',compare:'⚖️',tags:'🏷️',chart:'📊'};
const SVGALIAS={logo:'news',tack:'pin',find:'search'};
function I(n,fill,cls){
  if(EMOJI_OK&&EMO[n])return `<span class="emo${cls==='big'?' big':''}">${EMO[n]}</span>`;
  const sv=SVGALIAS[n]||n;
  return `<svg class="i${fill?' f':''}${cls?' '+cls:''}" aria-hidden="true"><use href="#i-${sv}"/></svg>`;
}
function fillIcons(){document.querySelectorAll('.ic').forEach(el=>{
  if(el.dataset.i)el.innerHTML=I(el.dataset.i);
  else if(el.dataset.e)el.textContent=EMOJI_OK?el.dataset.e:'';
});}
function catIco(c){return I(CAT_ICO[c]||'news');}
function imgFail(img,c){
  // 1.er fallo: se reintenta a través de un proxy de imágenes gratuito (sirve cuando el medio bloquea el enlace directo); 2.º fallo: ícono
  if(!img.dataset.px){img.dataset.px='1';const o=img.getAttribute('src')||'';
    if(/^https?:\/\//i.test(o)&&!/wsrv\.nl/i.test(o)){img.src='https://wsrv.nl/?url='+encodeURIComponent(o.replace(/^https?:\/\//i,''))+'&w=720&output=jpg';return;}}
  const p=img.parentElement;if(p)p.innerHTML=catIco(c);
}
function cl(t){t=String(t||'');return EMOJI_OK?t:t.replace(/^\u{1F4FA}\s*/u,'');}
let ciudad='todas',cat='todas',pagina=0,totalNews=0,searchTimer=null,CUR=[];

function timeAgo(iso){
  const m=Math.floor((Date.now()-new Date(iso).getTime())/60000);
  if(m<1)return'ahora mismo';if(m<60)return`hace ${m} min`;
  const h=Math.floor(m/60);if(h<24)return`hace ${h} h`;
  return`hace ${Math.floor(h/24)} d`;
}

function getBadge(n){
  if(n.categoria==='farandula')return'bdg fan';
  if(n.tipo==='youtube')return'bdg yt';
  return'bdg';
}
function getFanClass(n){return n.categoria==='farandula'?' fan-card':'';}
function getPrefix(n){return n.tipo==='youtube'?I('play',true)+' ':'';}

async function fetchNews(loader=true){
  if(VIEW==='saved'){renderSaved();return;}
  // Cada consulta invalida las anteriores: evita que una respuesta lenta de un filtro previo
  // sobrescriba las noticias de la ciudad/categoría elegida más recientemente.
  const requestId = (window.__ecuaNewsRequestId = (window.__ecuaNewsRequestId || 0) + 1);
  const q=document.getElementById('q').value.trim();
  if(loader)setContainer(`<div class="loadwrap"><div class="spinner"></div><div class="loadtxt">Cargando noticias…</div></div>`);
  try{
    const forYou=cat==='parati';
    const params=new URLSearchParams({limit:forYou?80:PAGE_SIZE,offset:forYou?0:pagina*PAGE_SIZE});
    if(ciudad!=='todas'&&cat!=='internacional')params.set('ciudad',ciudad);   // lo internacional no pertenece a ninguna ciudad
    if(cat!=='todas'&&!forYou)params.set('categoria',cat);
    if(q)params.set('q',q);
    const fd=document.getElementById('qDesde'),ff=document.getElementById('qFuente');
    if(fd&&fd.value)params.set('desde',fd.value);if(ff&&ff.value)params.set('fuente',ff.value);
    const res=await fetch(`${API}/noticias?${params}`);
    if(!res.ok)throw new Error(`Error ${res.status}`);
    const data=await res.json();
    if(requestId!==window.__ecuaNewsRequestId)return;
    let lista=ocultarSilenciadas(data.noticias||[]);
    indexNews(lista);
    notificarSeguimientos(lista);
    if(forYou){
      const it=getInterests();
      lista=lista.filter(n=>it.includes(n.categoria));
      totalNews=lista.length;
      renderNews(lista);
      document.getElementById('pag').innerHTML='';
      updateStatus(true,lista.length);
      return;
    }
    totalNews=data.total||lista.length||0;
    renderNews(lista);
    renderPag();
    updateStatus(true,lista.length);
  }catch(e){
    if(requestId!==window.__ecuaNewsRequestId)return;
    updateStatus(false);
    setContainer(`<div class="empty"><div style="margin-bottom:12px">${I('alert',false,'big')}</div><p style="color:var(--mute)">${e.message}</p></div>`);
  }
}

function renderNews(noticias){
  if(!noticias.length){
    setContainer(`<div class="empty"><div style="margin-bottom:12px">${I('find',false,'big')}</div><p style="color:var(--mute)">No hay noticias para este filtro.</p></div>`);
    return;
  }
  if(VIEW==='feed'&&cat==='todas'&&pagina===0&&!document.getElementById('q').value.trim()&&noticias.length>=5){renderPortada(noticias);return;}
  const[top,...rest]=noticias;CUR=noticias;
  const th=top.img_url?`<img referrerpolicy="no-referrer" src="${safeImg(top.img_url)}" alt="" loading="lazy" onerror="imgFail(this,'${top.categoria}')">`:catIco(top.categoria);

  let html=`
    <div class="statrow">
      <span class="stattxt">${VIEW==='saved'?`<strong>${noticias.length}</strong> noticias guardadas`:`Mostrando <strong>${noticias.length}</strong> de ${totalNews} noticias`}</span>${canTTS?`<button class="shbtn" id="btnHeads" onclick="speakHeadlines()">${I('headphones')} Escuchar titulares</button>`:''}
      <span class="stattxt">${new Date().toLocaleTimeString('es-EC',{hour:'2-digit',minute:'2-digit'})}</span>
    </div>
    <div class="seclbl">${I(cat==='farandula'?'star':'tack')} Más reciente</div>
    <a class="fcard${getFanClass(top)}" href="${safeUrl(top.url)}" target="_blank" rel="noopener" data-src="${esc(top.fuente_nombre||'')}" data-cat="${top.categoria||'general'}">
      <div class="fthumb">${th}</div>
      <div class="fbody">
        <div class="fmeta">
          <span class="${getBadge(top)}">${getPrefix(top)}${top.fuente_nombre||''}</span>
          <span class="clbl">${I('pin')} ${top.ciudad_label||'Nacional'}</span>
          <span class="tago">${timeAgo(top.publicado_en)}</span>
        </div>
        <div class="ftitle">${ct(top.titulo)}</div>
        ${top.resumen?`<div class="fsum">${esc(top.resumen.slice(0,220))}…</div>`:''}
        ${acts(0,top)}
      </div>
    </a>`;

  if(rest.length){
    html+=`<div class="seclbl" style="margin-top:18px">${I('news')} Noticias</div><div class="ngrid">`;
    rest.forEach((n,i)=>{
      const t2=n.img_url?`<img referrerpolicy="no-referrer" src="${safeImg(n.img_url)}" alt="" loading="lazy" onerror="imgFail(this,'${n.categoria}')">`:catIco(n.categoria);
      html+=`<a class="ncard${getFanClass(n)}" href="${safeUrl(n.url)}" target="_blank" rel="noopener" data-src="${esc(n.fuente_nombre||'')}" data-cat="${n.categoria||'general'}">
        <div class="nthumb">${t2}</div>
        <div class="nbody">
          <div class="nmeta"><span class="${getBadge(n)}">${getPrefix(n)}${esc(n.fuente_nombre||'')}</span><span class="clbl">${I('pin')} ${esc(n.ciudad_label||'Nacional')}</span></div>
          <div class="ntitle">${ct(n.titulo)}</div>
          <div class="nsrc">${timeAgo(n.publicado_en)}${acts(i+1,n)}</div>
        </div>
      </a>`;
      if((i+1)%8===0)html+=adInline();
    });
    html+=`</div>`;
  }
  setContainer(html);
}

function renderPag(){
  const pag=document.getElementById('pag');
  const total=Math.ceil(totalNews/PAGE_SIZE);
  if(total<=1){pag.innerHTML='';return;}
  pag.innerHTML=`<button class="pagbtn" onclick="goPage(${pagina-1})" ${pagina===0?'disabled':''}>← Anterior</button>
    <span style="color:var(--mute);font-size:13px;padding:0 8px;align-self:center">${pagina+1} / ${total}</span>
    <button class="pagbtn" onclick="goPage(${pagina+1})" ${pagina>=total-1?'disabled':''}>Siguiente →</button>`;
}

function updateStatus(ok,count){
  const bar=document.getElementById('statusbar');
  if(!ok){bar.innerHTML=`<span class="stchip err"><span class="sdot"></span>Error de conexión</span>`;return;}
  if(!count){bar.innerHTML=`<span class="stchip load"><span class="sdot"></span>Cargando desde los medios…</span>`;return;}
  bar.innerHTML=`<span class="stchip ok"><span class="sdot"></span>${E('✅ ')}${totalNews} noticias · Actualiza cada 15 min</span>`;
}

function goPage(p){pagina=p;window.scrollTo({top:0,behavior:'smooth'});fetchNews();}
function syncNavUI(){
  const sel=document.getElementById('citySel');if(sel)sel.value=ciudad;
  document.querySelectorAll('.catb').forEach(b=>b.classList.toggle('on',b.dataset.cat===cat));
}
function setCity(c){leaveSaved();ciudad=c;setTimeout(()=>{if(typeof stripLoad==='function')stripLoad();},300);syncProfileSoon();pagina=0;renderSponsor();syncNavUI();closeDrawer();fetchNews();loadWeather();}
function setCat(c){leaveSaved();cat=c;pagina=0;syncNavUI();closeDrawer();fetchNews();}
function pickCat(id){if(id==='parati')setForYou();else setCat(id);}
function debounceSearch(){leaveSaved();markSearch();clearTimeout(searchTimer);searchTimer=setTimeout(()=>{pagina=0;fetchNews(false);},400);}
function reload(){const b=document.getElementById('btnRef');b.disabled=true;b.classList.add('spin');fetchNews().then(()=>{b.disabled=false;b.classList.remove('spin');showToast(E('✅ ')+'Actualizado');});}
function setContainer(h){document.getElementById('container').innerHTML=h;}
function showToast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3000);}

/* ═════════ PATROCINADORES POR CIUDAD ═════════
   Para vender un espacio: descomenta/edita la ciudad correspondiente.
   - nombre, texto, url (a donde lleva el clic), img (logo opcional, URL https)
   Ciudad sin patrocinador muestra "Anuncia aquí" (invitación a anunciar). */
const CONTACT_WA='593000000000'; // ← CAMBIAR por tu WhatsApp (593 + número sin 0)
const APP_URL='https://rdm-tv.github.io/EcuaNews/';
/* Respaldo: si promos.js no carga (bloqueado por un bloqueador de anuncios, o no está subido), se usan estos. */
const DEFAULT_CASA=[{nombre:'MedicOs',peso:3,url:'https://medicos-rdm.github.io/MedicOs-Corporate-Web-Site/inicio.html',imagen:'promos/medicos-doctor.png',color:'#0056b3',
  rail:{titulo:'Tu salud\nen orden',subtitulo:'Gestiona tu consulta médica digital',boton:'Agendar Cita'},
  inline:{titulo:'Gestiona tus citas médicas fácilmente',boton:'Empieza Ahora'},
  box:{titulo:'Atención médica\nsin esperas',subtitulo:'Tu plataforma médica digital integral',boton:'Accede Aquí'}}];
const DEFAULT_SPONSORS={todas:{nombre:'MedicOs — Tu salud en orden',texto:'Gestiona tu consulta médica digital',url:'https://medicos-rdm.github.io/MedicOs-Corporate-Web-Site/inicio.html',img:'promos/medicos-doctor.png'}};
if(window.ADS_CASA===undefined)console.warn('promos.js no cargó (¿bloqueador de anuncios o archivo sin subir?). Usando promociones de respaldo.');
const SPONSORS=Object.assign({},window.ADS_SPONSORS!==undefined?window.ADS_SPONSORS:DEFAULT_SPONSORS,{
  // manta:{nombre:'Nombre del negocio',texto:'Promoción o eslogan corto',url:'https://wa.me/593999999999',img:''},
  // guayaquil:{nombre:'',texto:'',url:'',img:''},
});
const CITY_NAMES={todas:'todo Ecuador',quito:'Quito',guayaquil:'Guayaquil',manta:'Manta',portoviejo:'Portoviejo','santo domingo':'Santo Domingo',cuenca:'Cuenca',ambato:'Ambato',loja:'Loja',esmeraldas:'Esmeraldas',machala:'Machala',ibarra:'Ibarra'};
function safeImg(u){return safeUrl(String(u||'').replace(/^http:\/\//i,'https://'));}
function safeUrl(u){try{const p=new URL(String(u||''),location.href);return (p.protocol==='http:'||p.protocol==='https:')?esc(p.href):'';}catch(e){return '';}}
function ct(t){return esc(cl(t));}   // título limpio Y escapado, para usar dentro de HTML
function esc(t){return String(t||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderSponsor(){
  const el=document.getElementById('sponsorSlot');if(!el)return;
  const sp=SPONSORS[ciudad]||SPONSORS.todas;
  if(sp&&sp.nombre){
    const ico=sp.img?`<img src="${esc(sp.img)}" alt="" onerror="this.style.display='none'">`:`<div class="sp-ico">${I('mega')}</div>`;
    el.innerHTML=`<a class="sponsor" href="${esc(sp.url)}" target="_blank" rel="sponsored noopener" data-ad="${esc(sp.nombre||'')}" data-fmt="banner">${ico}<div class="sp-body"><div class="sp-tag">Patrocinado</div><div class="sp-name">${esc(sp.nombre)}</div><div class="sp-txt">${esc(sp.texto)}</div></div><span class="sp-cta">Ver</span></a>`;
  }else{
    const nombre=CITY_NAMES[ciudad]||'tu ciudad';
    const msg=encodeURIComponent(`Hola, quiero anunciar mi negocio en EcuaNews (${nombre}). ¿Qué precio tiene?`);
    el.innerHTML=`<a class="sponsor empty-slot" href="https://wa.me/${CONTACT_WA}?text=${msg}" target="_blank" rel="noopener" data-ad="(espacio libre)" data-fmt="banner"><div class="sp-ico">${I('mega')}</div><div class="sp-body"><div class="sp-tag">Espacio publicitario</div><div class="sp-name">Anuncia tu negocio en ${esc(nombre)}</div><div class="sp-txt">Llega a lectores de tu ciudad todos los días.</div></div><span class="sp-cta">Anunciar</span></a>`;
  }
}

/* ═════════ COMPARTIR ═════════ */
function shareApp(){openShare(null);}
function shareNews(ev,i){ev.preventDefault();ev.stopPropagation();const n=CUR[i];if(n)openShare(n);}
/* ═════════ COMPARTIR (WhatsApp · Facebook · X · Telegram · copiar) ═════════
   Las noticias se comparten con un enlace de EcuaNews (/n/…) que las redes muestran con la IMAGEN
   y el TITULAR de la noticia; al abrirlo, la persona ve la nota, publicidad y un botón para entrar a EcuaNews. */
const API_ORIGIN=API.replace(/\/api$/,'');
let SHARE_CUR=null;
function openShare(n){
  const url=n?`${API_ORIGIN}/n/${encodeURIComponent(n.id)}`:APP_URL;
  const titulo=n?cl(n.titulo):'EcuaNews: las noticias de todo Ecuador en un solo lugar';
  SHARE_CUR={n,url,titulo};
  const enc=encodeURIComponent;
  const redes=[
    ['whatsapp','WhatsApp','#25D366',`https://wa.me/?text=${enc(titulo+'\n'+url)}`],
    ['facebook','Facebook','#1877F2',`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
    ['x','X (Twitter)','#111111',`https://twitter.com/intent/tweet?text=${enc(titulo)}&url=${enc(url)}`],
    ['telegram','Telegram','#229ED9',`https://t.me/share/url?url=${enc(url)}&text=${enc(titulo)}`],
  ];
  document.getElementById('shareBox').innerHTML=`<div class="sh-t">Compartir</div><div class="sh-n">${esc(titulo)}</div>
    <div class="sh-grid">${redes.map(r=>`<a class="sh-b" style="background:${r[2]}" href="${r[3]}" target="_blank" rel="noopener" onclick="shareDone('${r[0]}')">${r[1]}</a>`).join('')}</div>
    <div class="sh-row"><button onclick="copyShare()">Copiar enlace</button>${navigator.share?'<button onclick="nativeShare()">Más opciones…</button>':''}<button onclick="closeShare()">Cerrar</button></div>
    <div class="sh-hint">${n?'Al compartir se muestran la imagen y el titular de la noticia, con el enlace a EcuaNews.':'Comparte EcuaNews con tus contactos.'}</div>`;
  document.getElementById('shareOv').classList.add('show');
}
function closeShare(){document.getElementById('shareOv').classList.remove('show');}
function shareDone(red){const c=SHARE_CUR||{};track('compartir',{red,fuente:c.n?c.n.fuente_nombre:'app',cat:c.n?c.n.categoria:''});flushTrack();setTimeout(closeShare,300);}
async function copyShare(){
  const c=SHARE_CUR;if(!c)return;
  try{await navigator.clipboard.writeText(c.url);}
  catch(e){const t=document.createElement('textarea');t.value=c.url;document.body.appendChild(t);t.select();try{document.execCommand('copy');}catch(_){}t.remove();}
  shareDone('copiar');showToast(E('✅ ')+'Enlace copiado');
}
function nativeShare(){const c=SHARE_CUR;if(!c||!navigator.share)return;navigator.share({title:c.titulo,text:c.titulo,url:c.url}).then(()=>shareDone('nativo')).catch(()=>{});}

/* ═════════ INSTALAR (PWA) ═════════ */
let deferredPrompt=null;
const isStandalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();deferredPrompt=e;
  if(!isStandalone)document.getElementById('btnInstall').style.display='inline-flex';
});
window.addEventListener('appinstalled',()=>{document.getElementById('btnInstall').style.display='none';showToast(E('✅ ')+'EcuaNews instalada');});
if(isIOS&&!isStandalone)document.getElementById('btnInstall').style.display='inline-flex';
function installApp(){
  if(deferredPrompt){
    deferredPrompt.prompt();
    deferredPrompt.userChoice.finally(()=>{deferredPrompt=null;document.getElementById('btnInstall').style.display='none';});
  }else if(isIOS){
    alert('Para instalar en iPhone: toca el botón Compartir de Safari y elige "Añadir a pantalla de inicio".');
  }else{
    openInstallGuide();   // sin instalación nativa (Via, Pluma, etc.): guía clara en vez de un aviso suelto
  }
}
/* ── Guía de instalación para navegadores sin instalación nativa ── */
function browserInfo(){
  const ua=navigator.userAgent||'';
  const hit=[[/\bVia\/|\bVia Browser/i,'Via'],[/Pluma/i,'Pluma'],[/SamsungBrowser/i,'Samsung Internet'],[/Firefox|FxiOS/i,'Firefox'],[/OPR\/|Opera|OPT\//i,'Opera'],[/EdgA|EdgiOS|Edg\//i,'Edge'],[/UCBrowser/i,'UC Browser'],[/MiuiBrowser/i,'Navegador Xiaomi'],[/DuckDuckGo/i,'DuckDuckGo'],[/Brave/i,'Brave'],[/Vivaldi/i,'Vivaldi'],[/Kiwi/i,'Kiwi']];
  let name='';for(const [re,n] of hit)if(re.test(ua)){name=n;break;}
  const webview=/; wv\)|Version\/[\d.]+ Chrome/i.test(ua);
  const chrome=!name&&/Chrome\//i.test(ua)&&!webview;
  return {name:name||(chrome?'Chrome':''),chrome,android:/android/i.test(ua)};
}
function chromeIntentUrl(){
  const u=location.href.split('#')[0],m=u.match(/^(https?):\/\/(.*)$/);if(!m)return u;
  return 'intent://'+m[2]+'#Intent;scheme='+m[1]+';package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent('https://play.google.com/store/apps/details?id=com.android.chrome')+';end';
}
function openInChrome(){
  showToast('Abriendo Chrome… Si no pasa nada, copia el enlace y pégalo en Chrome');
  location.href=chromeIntentUrl();
}
async function copyAppLink(){
  const u=location.href.split('#')[0];
  try{await navigator.clipboard.writeText(u);}
  catch(e){const t=document.createElement('textarea');t.value=u;document.body.appendChild(t);t.select();try{document.execCommand('copy');}catch(_){}t.remove();}
  showToast(E('✅ ')+'Enlace copiado. Pégalo en Chrome');
}
function openInstallGuide(){
  const b=browserInfo(),box=document.getElementById('instBox');if(!box)return;
  let steps,intro;
  if(b.chrome){
    intro='Chrome no ofreció la instalación automática en este momento. Puedes hacerlo desde su menú:';
    steps=['Toca el menú <b>⋮</b> de Chrome (arriba a la derecha).','Elige <b>Instalar app</b> o <b>Añadir a pantalla de inicio</b>.','Si no aparece ninguna de las dos, es probable que EcuaNews ya esté instalada: búscala en tu pantalla de inicio.'];
  }else{
    intro=`${b.name?'<b>'+b.name+'</b> no':'Este navegador no'} permite instalar con un solo toque. Tienes dos opciones:`;
    steps=['<b>Lo mejor (app completa, con alertas): abrir en Chrome.</b> Toca el botón de abajo, o copia el enlace y pégalo en Chrome. Ahí toca <b>Instalar</b> de nuevo.',`<b>Rápido, desde ${b.name||'este navegador'}:</b> abre su menú (<b>⋮</b> o <b>≡</b>) y busca <b>Añadir a pantalla de inicio</b> (a veces aparece como <i>Agregar a</i> → <i>Pantalla de inicio</i> o <i>Acceso directo</i>).`];
  }
  box.innerHTML=`<h3>${I('download')} Instalar EcuaNews</h3><p>${intro}</p><ol class="inststeps">${steps.map(x=>`<li>${x}</li>`).join('')}</ol>`
    +(b.chrome?'':`<div class="instnote">Con el acceso directo del navegador la app se abre rápido, pero las alertas de última hora y el modo sin conexión funcionan mejor instalada desde Chrome.</div>`)
    +`<div class="introw">${(!b.chrome&&b.android)?`<button onclick="copyAppLink()">Copiar enlace</button><button class="pri" onclick="openInChrome()">Abrir en Chrome</button>`:(!b.chrome?`<button onclick="copyAppLink()">Copiar enlace</button>`:'')}<button ${b.chrome?'class="pri"':''} onclick="closeInstall()">Entendido</button></div>`;
  closeDrawer();
  document.getElementById('instModal').classList.add('show');
}
function closeInstall(){document.getElementById('instModal').classList.remove('show');}
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));}

window.addEventListener('offline',()=>showToast(E('📴 ')+'Sin conexión: verás las últimas noticias guardadas'));
window.addEventListener('online',()=>{showToast(E('✅ ')+'Conexión recuperada');fetchNews(false);});

/* ═════════ ALERTAS DE ÚLTIMA HORA (push) ═════════ */
function b64ToU8(b){const p='='.repeat((4-b.length%4)%4),r=(b+p).replace(/-/g,'+').replace(/_/g,'/'),raw=atob(r);return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)));}
async function pushSub(){const reg=await navigator.serviceWorker.ready;return reg.pushManager.getSubscription();}
async function refreshBell(){
  const b=document.getElementById('btnBell');if(!b)return;
  if(!('serviceWorker' in navigator)||!('PushManager' in window)){if(!isIOS)b.style.display='none';return;}
  try{const s=await pushSub();b.classList.toggle('on',!!s);b.title=s?'Alertas activadas (toca para desactivar)':'Activar alertas de última hora';}catch(e){}
}
async function toggleAlertas(){
  if(isIOS&&!isStandalone){alert('En iPhone las alertas solo funcionan con la app instalada: toca Compartir en Safari → "Añadir a pantalla de inicio", ábrela y activa la campana (Alertas) desde ahí.');return;}
  if(!('PushManager' in window)){alert('Tu navegador no admite notificaciones.');return;}
  try{
    const reg=await navigator.serviceWorker.ready,cur=await reg.pushManager.getSubscription();
    if(cur){
      if(!confirm('¿Desactivar las alertas de última hora?'))return;
      await fetch(`${API}/push/unsubscribe`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:cur.endpoint})}).catch(()=>{});
      await cur.unsubscribe();showToast(E('🔕 ')+'Alertas desactivadas');refreshBell();return;
    }
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){showToast('Permiso de notificaciones denegado');return;}
    const k=await (await fetch(`${API}/push/key`)).json();
    if(!k.activo){showToast('Las alertas aún no están habilitadas en el servidor');return;}
    let ciudades=[];
    if(ciudad!=='todas'&&confirm('¿Recibir solo alertas de esta ciudad?\n\nAceptar = solo esta ciudad (y las nacionales)\nCancelar = todo Ecuador'))ciudades=[ciudad];
    let categorias=[];const misTemas=getInterests();
    if(misTemas.length&&confirm('¿Recibir solo alertas de tus temas de interés?\n\nAceptar = solo mis temas (Para ti)\nCancelar = todos los temas'))categorias=misTemas;
    const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToU8(k.publicKey)});
    const r=await fetch(`${API}/push/subscribe`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subscription:sub.toJSON(),ciudades,categorias})});
    if(!(await r.json()).ok)throw new Error('No se pudo guardar');
    fetch(`${API}/push/test`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})}).catch(()=>{});
    showToast(E('🔔 ')+'Alertas activadas');refreshBell();
  }catch(e){showToast('No se pudo activar: '+e.message);}
}
window.addEventListener('load',()=>setTimeout(refreshBell,800));

/* ═════════ GUARDADAS · AUDIO ═════════ */
let VIEW='feed';
const FAV_KEY='ecua_fav_v1';
const canTTS='speechSynthesis' in window&&'SpeechSynthesisUtterance' in window;
function getFavs(){try{return JSON.parse(localStorage.getItem(FAV_KEY)||'[]');}catch(e){return [];}}
function setFavs(a){try{localStorage.setItem(FAV_KEY,JSON.stringify(a.slice(0,100)));}catch(e){showToast('No se pudo guardar');}}
function isFav(id){return getFavs().some(f=>f.id===id);}
function acts(i,n){
  const f=isFav(n.id);
  return `<button class="shbtn${f?' on':''}" onclick="toggleFav(event,${i})" aria-label="${f?'Quitar de guardadas':'Guardar noticia'}">${I('bookmark',f)}<span class="lb"> ${f?'Guardada':'Guardar'}</span></button>`
   +(canTTS?`<button class="shbtn" onclick="speakNews(event,${i})" aria-label="Escuchar noticia">${I('headphones')}<span class="lb"> Escuchar</span></button>`:'')
   +`<button class="shbtn" onclick="shareNews(event,${i})" aria-label="Compartir noticia">${I('share')}<span class="lb"> Compartir</span></button>`;
}
function toggleFav(ev,i){
  ev.preventDefault();ev.stopPropagation();
  const n=CUR[i];if(!n)return;
  let favs=getFavs();
  if(favs.some(f=>f.id===n.id)){favs=favs.filter(f=>f.id!==n.id);setFavs(favs);showToast('Quitada de guardadas');syncFav(n,false);}
  else{favs.unshift({id:n.id,titulo:n.titulo,resumen:n.resumen,url:n.url,fuente_nombre:n.fuente_nombre,tipo:n.tipo,ciudad_label:n.ciudad_label,categoria:n.categoria,img_url:n.img_url,publicado_en:n.publicado_en});setFavs(favs);showToast('Guardada para leer después');syncFav(n,true);}
  if(VIEW==='saved')renderSaved();else{const b=ev.currentTarget,f=isFav(n.id);b.classList.toggle('on',f);b.innerHTML=I('bookmark',f)+'<span class="lb"> '+(f?'Guardada':'Guardar')+'</span>';}
}
function renderSaved(){
  const favs=getFavs();indexNews(favs);stopSpeak();
  document.getElementById('pag').innerHTML='';
  if(!favs.length){CUR=[];setContainer(`<div class="empty"><div style="margin-bottom:12px">${I('bookmark',false,'big')}</div><p style="color:var(--mute)">Aún no guardaste noticias.<br>Toca "Guardar" en cualquier noticia y la verás aquí, incluso sin internet.</p></div>`);return;}
  renderNews(favs);
}
function toggleSaved(){
  closeDrawer();window.scrollTo({top:0,behavior:'auto'});
  VIEW=VIEW==='saved'?'feed':'saved';
  document.getElementById('btnFav').classList.toggle('on',VIEW==='saved');
  if(VIEW==='saved')renderSaved();else fetchNews();
}
function leaveSaved(){if(VIEW==='saved'){VIEW='feed';document.getElementById('btnFav').classList.remove('on');}}
/* audio (voz del navegador, gratis) */
let speaking=false;
function vozES(){const v=speechSynthesis.getVoices();return v.find(x=>/^es[-_](EC|MX|US|419)/i.test(x.lang))||v.find(x=>/^es/i.test(x.lang))||null;}
const SPK_IDLE={rdAudio:()=>I('headphones')+' Escuchar',btnHeads:()=>I('headphones')+' Escuchar titulares',btnBriefAudio:()=>I('headphones')+' Escuchar resumen'};
function stopSpeak(){if(!canTTS)return;speaking=false;try{speechSynthesis.cancel();}catch(e){}
  Object.keys(SPK_IDLE).forEach(id=>{const b=document.getElementById(id);if(b)b.innerHTML=SPK_IDLE[id]();});}
function speakList(texts,btnId='btnHeads'){
  stopSpeak();if(!texts.length)return;speaking=true;
  const b=document.getElementById(btnId);if(b)b.innerHTML=I('stop',true)+' Detener';
  const v=vozES();
  texts.forEach((t,k)=>{
    const u=new SpeechSynthesisUtterance(t);u.lang=v?v.lang:'es-ES';if(v)u.voice=v;u.rate=1;
    if(k===texts.length-1)u.onend=()=>stopSpeak();
    u.onerror=()=>{if(speaking)stopSpeak();};
    speechSynthesis.speak(u);
  });
}
function speakNews(ev,i){
  ev.preventDefault();ev.stopPropagation();
  const n=CUR[i];if(!n)return;
  if(speaking){stopSpeak();return;}
  const sum=String(n.resumen||'').replace(/\s+/g,' ').slice(0,260);
  speakList([cl(n.titulo)+'. '+(n.fuente_nombre?'Fuente: '+n.fuente_nombre+'.':''),sum].filter(Boolean));
}
function speakHeadlines(){
  if(speaking){stopSpeak();return;}
  speakList(CUR.slice(0,5).map((n,k)=>'Noticia '+(k+1)+'. '+cl(n.titulo)));
}
if(canTTS)speechSynthesis.onvoiceschanged=()=>{};

/* ═════════ NOTICIAS PERSONALIZADAS ("Para ti") ═════════ */
const INT_KEY='ecua_interes_v1';
const INT_CATS=[['seguridad','Seguridad'],['politica','Política'],['economia','Economía'],['transito','Tránsito'],['internacional','Internacional'],['salud','Salud'],['educacion','Educación'],['deportes','Deportes'],['tecnologia','Tecnología'],['farandula','Farándula']];
function getInterests(){try{return JSON.parse(localStorage.getItem(INT_KEY)||'[]');}catch(e){return [];}}
function setForYou(btn){
  if(!getInterests().length){openInterests(btn);return;}
  leaveSaved();cat='parati';pagina=0;
  syncNavUI();closeDrawer();
  fetchNews();
}
function openInterests(){
  const cur=getInterests();
  document.getElementById('intGrid').innerHTML=INT_CATS.map(([id,l])=>`<button class="intopt${cur.includes(id)?' on':''}" data-id="${id}" onclick="this.classList.toggle('on')">${catIco(id)} ${l}</button>`).join('');
  document.getElementById('intModal').classList.add('show');
}
function closeInterests(){document.getElementById('intModal').classList.remove('show');}
function saveInterests(){
  const sel=[...document.querySelectorAll('#intGrid .intopt.on')].map(b=>b.dataset.id);
  if(!sel.length){showToast('Elige al menos un tema');return;}
  try{localStorage.setItem(INT_KEY,JSON.stringify(sel));}catch(e){}
  syncProfileSoon();closeInterests();showToast(E('✅ ')+'Intereses guardados');
  setForYou(document.getElementById('btnForYou'));
}
function clearInterests(){
  try{localStorage.removeItem(INT_KEY);}catch(e){}
  syncProfileSoon();closeInterests();showToast('Intereses borrados');
  if(cat==='parati'){cat='todas';pagina=0;syncNavUI();fetchNews();}
}

/* ═════════ PORTADA EDITORIAL · TENDENCIAS · ENTÉRATE EN 60 SEGUNDOS ═════════ */
const STOPW=new Set('para como esta este esto estos estas desde hasta entre sobre tras segun luego aunque porque cuando donde tambien tiene tienen sera seran fue fueron han hay ante bajo cada otro otra otros otras mas menos muy ecuador ecuatoriano ecuatoriana ecuatorianos ecuatorianas dijo anos ayer hoy manana personas persona dias semana nuevo nueva podria pueden puede ser son tras via durante mediante hacia contra antes despues desde luego mientras sigue siguen lunes martes miercoles jueves viernes sabado domingo enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre anoche quito guayaquil cuenca manta portoviejo ambato loja esmeraldas machala ibarra ciudad pais'.split(' '));
const JUNK_RE=/^(portada|portadas|primera plana|resumen del dia|boletin)\b|portada del|portadas de/;
const URG_RE=/\b(sismo|sismos|temblor|terremoto|tsunami|erupcion|emergencia|apagon|incendio|deslave|inundacion|evacuacion|explosion|atentado|balacera|estado de excepcion|toque de queda|paro nacional)\b/;
const nrm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9ñ ]/g,' ').replace(/\s+/g,' ').trim();
const tks=t=>new Set(nrm(t).split(' ').filter(w=>w.length>=4&&!STOPW.has(w)));
function sim(a,b){let c=0;for(const w of a)if(b.has(w))c++;return c>=3&&c/Math.min(a.size,b.size)>=0.5;}
function groupNews(list){
  const gs=[];
  for(const n of list){const t=tks(n.titulo);const g=gs.find(g=>g.m.some(x=>sim(t,x.t)));if(g)g.m.push({n,t});else gs.push({m:[{n,t}]});}
  return gs.map(g=>g.m.map(x=>x.n));
}
const RC={};
async function getRecent(city){
  city=city||'todas';
  const c=RC[city];if(c&&Date.now()-c.t<300000)return c.d;
  const p=new URLSearchParams({limit:250});
  if(city!=='todas'){p.set('ciudad',city);p.set('solo','1');}          // solo noticias de esa ciudad
  const r=await fetch(`${API}/noticias?${p}`);if(!r.ok)throw new Error('sin datos');
  const j=await r.json();
  const ventana=city==='todas'?86400000:172800000;                     // país: 24 h · ciudad: 48 h (hay menos notas)
  const d=(j.noticias||[]).filter(n=>n.tipo!=='youtube'&&!/news\.google\.com/i.test(n.url||'')&&Date.now()-new Date(n.publicado_en)<ventana&&n.categoria!=='internacional'&&!JUNK_RE.test(nrm(n.titulo)));   // lo del exterior no cuenta como tendencia de Ecuador ni de una ciudad
  indexNews(d);RC[city]={t:Date.now(),d};return d;
}
function renderPortada(noticias){
  const hero=noticias.slice(0,14).find(n=>n.img_url)||noticias[0];
  const pool=noticias.filter(n=>n!==hero);
  const secs=[];
  for(const n of pool)if(n.img_url&&secs.length<3)secs.push(n);
  for(const n of pool)if(secs.length<3&&!secs.includes(n))secs.push(n);
  const rest=pool.filter(n=>!secs.includes(n));
  const ord=[hero,...secs,...rest];CUR=ord;
  const boxH=adBox();   // el mismo anuncio cuadrado para escritorio (panel) y móvil (lista)
  const img=n=>n.img_url?`<img referrerpolicy="no-referrer" src="${safeImg(n.img_url)}" alt="" loading="lazy" onerror="imgFail(this,'${n.categoria}')">`:catIco(n.categoria);
  const heroImg=hero.img_url?`<img referrerpolicy="no-referrer" src="${safeImg(hero.img_url)}" alt="" onerror="imgFail(this,'${hero.categoria}')">`:catIco(hero.categoria);
  let html=`<section class="top">
    <a class="hero${getFanClass(hero)}" href="${safeUrl(hero.url)}" target="_blank" rel="noopener" data-src="${esc(hero.fuente_nombre||'')}" data-cat="${hero.categoria||'general'}">
      <div class="hmedia">${heroImg}</div><div class="hshade"></div>
      <div class="hbody">
        <div class="hmeta"><span class="${getBadge(hero)}">${getPrefix(hero)}${esc(hero.fuente_nombre||'')}</span><span>${I('pin')} ${esc(hero.ciudad_label||'Nacional')}</span><span>${timeAgo(hero.publicado_en)}</span></div>
        <h1 class="htitle">${ct(hero.titulo)}</h1>
        ${hero.resumen?`<p class="hsum">${esc(hero.resumen.slice(0,200))}…</p>`:''}
        <div class="hacts">${acts(0,hero)}</div>
      </div>
    </a>
    <div class="side3">${secs.map((n,k)=>`<a class="sc${getFanClass(n)}" href="${safeUrl(n.url)}" target="_blank" rel="noopener" data-src="${esc(n.fuente_nombre||'')}" data-cat="${n.categoria||'general'}"><div class="scimg">${img(n)}</div><div class="scb"><div class="scm"><span class="${getBadge(n)}">${getPrefix(n)}${esc(n.fuente_nombre||'')}</span><span class="tago">${timeAgo(n.publicado_en)}</span></div><div class="sct">${ct(n.titulo)}</div><div class="sact">${acts(k+1,n)}</div></div></a>`).join('')}</div>
  </section>
  <div class="brief" role="button" tabindex="0" onclick="openBrief()" onkeydown="if(event.key==='Enter')openBrief()">
    <span class="bico">${I('mega')}</span>
    <div><div class="bt">Entérate en 60 segundos</div><div class="bs">Las 5 noticias clave de hoy${ciudad==='todas'?'':' en '+esc(cityName(ciudad))}, con fuentes y audio</div></div>
    <span class="bgo">Ver resumen →</span>
  </div>
  <div id="sponsorSlot"></div>
  <div class="portada"><div class="pmain">
    <div class="sh"><h2>Últimas noticias</h2>${canTTS?`<button class="shbtn" id="btnHeads" onclick="speakHeadlines()">${I('headphones')} Escuchar titulares</button>`:''}</div>`;
  if(rest.length){
    html+=`<div class="ngrid">`;
    rest.forEach((n,i)=>{
      html+=`<a class="ncard${getFanClass(n)}" href="${safeUrl(n.url)}" target="_blank" rel="noopener" data-src="${esc(n.fuente_nombre||'')}" data-cat="${n.categoria||'general'}">
        <div class="nthumb">${img(n)}</div>
        <div class="nbody">
          <div class="nmeta"><span class="${getBadge(n)}">${getPrefix(n)}${esc(n.fuente_nombre||'')}</span><span class="clbl">${I('pin')} ${esc(n.ciudad_label||'Nacional')}</span></div>
          <div class="ntitle">${ct(n.titulo)}</div>
          <div class="nsrc">${timeAgo(n.publicado_en)}${acts(i+4,n)}</div>
        </div></a>`;
      if(i===5)html+=adBoxMobile(boxH);                  // cuadro grande: en móvil va dentro de la lista
      if((i+1)%8===0)html+=adInline();
    });
    html+=`</div>`;
  }
  html+=`</div><aside class="trend" id="trendBox"><div data-wxbox></div><div data-trbody><h4>${I('star')} Tendencias en Ecuador</h4><div class="sub">Cargando…</div></div>${boxH}</aside></div>`;
  setContainer(html);
  loadTrends();loadWeather();
}
async function loadTrends(){
  const _t=[...document.querySelectorAll('[data-trbody]')];if(!_t.length)return;const box={set innerHTML(v){_t.forEach(x=>x.innerHTML=v);}};
  const city=ciudad,esPais=city==='todas',nom=esPais?'Ecuador':((CITIES.find(c=>c[0]===city)||[])[2]||city);
  const H=`<h4>${I('star')} Tendencias en ${esc(nom)}</h4>`;
  try{
    const list=await getRecent(city);
    const groups=groupNews(list).map(g=>({g,src:new Set(g.map(n=>n.fuente_id||n.fuente_nombre)).size,t:+new Date(g[0].publicado_en)}));
    const top=groups.filter(x=>x.src>=2).sort((a,b)=>b.src-a.src||b.t-a.t).slice(0,5);
    const df={},disp={};
    groups.forEach(x=>{const seen=new Set();
      String(x.g[0].titulo).toLowerCase().split(/[^\p{L}\p{N}]+/u).forEach(w=>{const k=nrm(w);if(k.length<5||STOPW.has(k)||seen.has(k))return;seen.add(k);df[k]=(df[k]||0)+1;disp[k]=w;});});
    const topics=Object.keys(df).filter(k=>df[k]>=2).sort((a,b)=>df[b]-df[a]||a.localeCompare(b)).slice(0,8);
    let h=H;
    if(top.length){
      h+=`<div class="sub">Hechos que más medios cubren, de mayor a menor</div>`+top.map((x,i)=>`<a class="tr" href="${safeUrl(x.g[0].url)}" target="_blank" rel="noopener" data-src="${esc(x.g[0].fuente_nombre||'')}" data-cat="${x.g[0].categoria||'general'}"><span class="trn">${i+1}</span><span class="trt">${ct(x.g[0].titulo)}<span class="trm">${x.src} medios</span></span></a>`).join('');
    }
    if(topics.length){
      h+=`<h4 style="margin-top:14px">Temas del momento</h4><div class="sub">Ordenados por número de noticias</div><div class="chips">${topics.map(k=>`<button class="chip" onclick="searchTopic('${disp[k].replace(/'/g,'')}')">${disp[k].charAt(0).toUpperCase()+disp[k].slice(1)}<span class="tcount">${df[k]}</span></button>`).join('')}</div>`;
    }
    if(!esPais&&top.length<3){            // pocas notas repetidas en la ciudad: se completa con lo más reciente de ahí
      const rec=groups.filter(x=>!top.includes(x)).sort((a,b)=>b.t-a.t).slice(0,5);
      if(rec.length)h+=`<h4 style="margin-top:${top.length?14:0}px">Lo más reciente en ${esc(nom)}</h4>`+rec.map(x=>`<a class="tr" href="${safeUrl(x.g[0].url)}" target="_blank" rel="noopener" data-src="${esc(x.g[0].fuente_nombre||'')}" data-cat="${x.g[0].categoria||'general'}"><span class="trt">${ct(x.g[0].titulo)}<span class="trm">${esc(x.g[0].fuente_nombre||'')} · ${timeAgo(x.g[0].publicado_en)}</span></span></a>`).join('');
    }
    if(!top.length&&!topics.length&&(esPais||!groups.length))h+=`<div class="sub">Aún no hay suficientes noticias${esPais?'':' de '+esc(nom)} para detectar tendencias.</div>`;
    else h+=`<div class="sub" style="margin:12px 0 0">${esPais?'Últimas 24 horas en todo el país.':'Últimas 48 horas en '+esc(nom)+'.'} Se calcula según cuántos medios publican sobre cada tema. No mide lecturas.</div>`;
    box.innerHTML=h;
  }catch(e){box.innerHTML=H+`<div class="sub">No se pudieron cargar las tendencias.</div>`;}
}
/* ── Clima (Open-Meteo, gratis, sin clave) ── */
const WX_CITIES={quito:[-0.1807,-78.4678,'Quito'],guayaquil:[-2.1894,-79.8891,'Guayaquil'],cuenca:[-2.9001,-79.0059,'Cuenca'],manta:[-0.9677,-80.7089,'Manta'],portoviejo:[-1.0546,-80.4545,'Portoviejo'],'santo domingo':[-0.2530,-79.1754,'Sto. Domingo'],ambato:[-1.2417,-78.6197,'Ambato'],loja:[-3.9931,-79.2042,'Loja'],esmeraldas:[0.9682,-79.6517,'Esmeraldas'],machala:[-3.2581,-79.9554,'Machala'],ibarra:[0.3517,-78.1223,'Ibarra']};
function wxInfo(c){
  if(c===0)return['☀️','Despejado'];if(c<=2)return['⛅','Parcialmente nublado'];if(c===3)return['☁️','Nublado'];
  if(c===45||c===48)return['🌫️','Niebla'];if(c>=51&&c<=57)return['🌦️','Llovizna'];if(c>=61&&c<=67)return['🌧️','Lluvia'];
  if(c>=71&&c<=77)return['❄️','Nieve'];if(c>=80&&c<=82)return['🌧️','Chubascos'];if(c>=95)return['⛈️','Tormenta'];return['🌡️',''];
}
const WXC={};
async function loadWeather(){
  const _b=[...document.querySelectorAll('[data-wxbox]')];if(!_b.length)return;const box={set innerHTML(v){_b.forEach(x=>x.innerHTML=v);}};
  const keys=ciudad==='todas'?['quito','guayaquil','cuenca','manta']:[ciudad].filter(k=>WX_CITIES[k]);
  if(!keys.length){box.innerHTML='';return;}
  const ck=keys.join('|');
  try{
    let d=WXC[ck];
    if(!d||Date.now()-d.t>1800000){
      const p=new URLSearchParams({latitude:keys.map(k=>WX_CITIES[k][0]).join(','),longitude:keys.map(k=>WX_CITIES[k][1]).join(','),current:'temperature_2m,weather_code',daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max',timezone:'America/Guayaquil',forecast_days:1});
      const r=await fetch('https://api.open-meteo.com/v1/forecast?'+p);if(!r.ok)throw new Error('clima');
      let j=await r.json();if(!Array.isArray(j))j=[j];
      d=WXC[ck]={t:Date.now(),j};
    }
    box.innerHTML=`<div class="wx"><h4>${E('🌤️ ')}Clima hoy</h4>`+keys.map((k,i)=>{
      const w=d.j[i];if(!w||!w.current)return '';
      const [ic,tx]=wxInfo(w.current.weather_code);
      const mx=Math.round(w.daily.temperature_2m_max[0]),mn=Math.round(w.daily.temperature_2m_min[0]),pr=w.daily.precipitation_probability_max[0];
      return `<div class="wxr" title="${tx}"><span class="wxi">${EMOJI_OK?ic:''}</span><span class="wxc">${WX_CITIES[k][2]}${EMOJI_OK?'':'<br><small style="color:var(--mute);font-weight:500">'+tx+'</small>'}</span><span class="wxt">${Math.round(w.current.temperature_2m)}°</span><span class="wxm">${mn}°/${mx}° · ${pr==null?'–':pr+'%'}</span></div>`;}).join('')
      +`<div class="sub" style="margin:6px 0 0">Mín/máx y probabilidad de lluvia. Datos: Open-Meteo.</div></div>`;
  }catch(e){box.innerHTML='';}
}
function searchTopic(w){
  leaveSaved();document.getElementById('q').value=w;pagina=0;fetchNews();
  window.scrollTo({top:0,behavior:'smooth'});
}
/* ── Entérate en 60 segundos ── */
function pickBrief(list){
  const now=Date.now();
  const gs=groupNews(list).map(g=>{
    const src=new Set(g.map(n=>n.fuente_id||n.fuente_nombre)).size;
    const urg=g.some(n=>URG_RE.test(nrm(n.titulo)));
    const age=(now-Math.max(...g.map(n=>+new Date(n.publicado_en))))/3600000;
    const cat=g[0].categoria||'general';
    const sc=src*3+(urg?4:0)+Math.max(0,3-age/8)+(['seguridad','politica','economia','salud'].includes(cat)?1:0)-(cat==='farandula'?3:0)-(cat==='deportes'?1:0);
    return {g,src,sc,cat};
  }).sort((a,b)=>b.sc-a.sc);
  const out=[],cnt={};
  for(const x of gs){if((cnt[x.cat]||0)>=2)continue;out.push(x);cnt[x.cat]=(cnt[x.cat]||0)+1;if(out.length===5)break;}
  return out;
}
function briefSummary(g){
  const cands=g.slice().sort((a,b)=>String(b.resumen||'').length-String(a.resumen||'').length);
  for(const n of cands){
    const r=String(n.resumen||'').replace(/\s+/g,' ').trim();
    if(r.length<50||nrm(r).startsWith(nrm(n.titulo).slice(0,30)))continue;
    if(r.length<=130)return r;
    const cut=r.slice(0,130),sp=cut.lastIndexOf(' ');return cut.slice(0,sp>60?sp:130)+'…';
  }
  return '';
}
let BRIEF=[],BRIEF_NOM='';
function cityName(c){return c==='todas'?'Ecuador':((CITIES.find(x=>x[0]===c)||[])[2]||c);}
async function openBrief(){
  const box=document.getElementById('briefBox');
  const city=ciudad,esPais=city==='todas',nom=cityName(city),TT=`Entérate en 60 segundos${esPais?'':' · '+esc(nom)}`;
  BRIEF_NOM=esPais?'':nom;
  box.innerHTML=`<h3>${TT}</h3><div class="bdate">Cargando…</div>`;
  document.getElementById('briefModal').classList.add('show');
  try{
    let items=pickBrief(await getRecent(city)),completado=false;
    if(!esPais&&items.length<5){               // pocas notas locales: se completa con lo más importante del país (marcado como Nacional)
      const yaT=items.map(x=>tks(x.g[0].titulo));
      const nac=pickBrief(await getRecent('todas')).filter(x=>!yaT.some(t=>sim(t,tks(x.g[0].titulo))));
      for(const x of nac){if(items.length>=5)break;x.nac=true;items.push(x);completado=true;}
    }
    BRIEF=items.map(x=>({title:cl(x.g[0].titulo),sum:briefSummary(x.g)}));
    const fecha=new Date().toLocaleDateString('es-EC',{weekday:'long',day:'numeric',month:'long'});
    const lab=Object.fromEntries(INT_CATS);lab.general='General';
    if(!items.length){box.innerHTML=`<h3>${TT}</h3><div class="bdate">${fecha}</div><p style="color:var(--mute)">Aún no hay suficientes noticias de hoy${esPais?'':' en '+esc(nom)}.</p><div class="brow"><button onclick="closeBrief()">Cerrar</button></div>`;return;}
    box.innerHTML=`<h3>${TT}</h3><div class="bdate">${fecha}${esPais?'':' · noticias de '+esc(nom)}</div>`
    +items.map((x,k)=>{
      const g=x.g,seen=new Set(),srcs=g.filter(n=>{const f=n.fuente_nombre;if(seen.has(f))return false;seen.add(f);return true;}).slice(0,5);
      return `<div class="bitem"><div class="bnum">${k+1}</div><div>
        <div class="bmeta">${catIco(x.cat)} ${lab[x.cat]||'General'}${x.nac?' · Nacional':''} · ${timeAgo(g[0].publicado_en)}</div>
        <div class="btit">${ct(g[0].titulo)}</div>
        ${BRIEF[k].sum?`<div class="bsum">${BRIEF[k].sum}</div>`:''}
        <div class="bsrc">Fuentes: ${srcs.map(n=>`<a href="${safeUrl(n.url)}" target="_blank" rel="noopener" data-src="${esc(n.fuente_nombre||'')}" data-cat="${x.cat}">${esc(n.fuente_nombre)}</a>`).join('')}</div>
        <a class="bread" href="${safeUrl(g[0].url)}" target="_blank" rel="noopener" data-src="${esc(g[0].fuente_nombre||'')}" data-cat="${x.cat}">Leer noticia completa →</a>
      </div></div>`;}).join('')
    +`<div class="brow">${canTTS?`<button class="pri" id="btnBriefAudio" onclick="speakBrief()">${I('headphones')} Escuchar resumen</button>`:''}<button onclick="closeBrief()">Cerrar</button></div>
      <div class="bfoot">${completado?'Hay pocas notas nuevas de '+esc(nom)+', así que se completó con lo más importante del país (marcado como Nacional). ':''}Selección automática: prioriza los hechos que más medios cubren, las emergencias y la variedad de temas (no los clics). Los textos son extractos de cada medio; toca "Leer noticia completa" para ver la nota original.</div>`;
  }catch(e){box.innerHTML=`<h3>${TT}</h3><p style="color:var(--mute)">No se pudo cargar el resumen. Intenta de nuevo.</p><div class="brow"><button onclick="closeBrief()">Cerrar</button></div>`;}
}
function closeBrief(){stopSpeak();document.getElementById('briefModal').classList.remove('show');}
function speakBrief(){
  if(speaking){stopSpeak();return;}
  speakList([`Entérate en 60 segundos${BRIEF_NOM?' en '+BRIEF_NOM:''}.`,...BRIEF.map((b,k)=>`Noticia ${k+1}. ${b.title}. ${b.sum}`)],'btnBriefAudio');
}

/* ═════════ TEMA CLARO / OSCURO ═════════ */
function currentTheme(){return document.documentElement.getAttribute('data-theme')==='light'?'light':'dark';}
function applyThemeUI(){
  const light=currentTheme()==='light';
  const b=document.getElementById('btnTheme');if(b)b.querySelector('.ic').innerHTML=I(light?'moon':'sun');
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',light?'#0B1120':'#0B1120');
}
function toggleTheme(){
  const t=currentTheme()==='light'?'dark':'light';
  document.documentElement.setAttribute('data-theme',t);
  try{localStorage.setItem('ecua_theme',t);}catch(e){}
  applyThemeUI();
}

/* ═════════ FECHA Y HORA (Ecuador) ═════════ */
function tickClock(){
  const d=new Date(),tz='America/Guayaquil';
  const wd=new Intl.DateTimeFormat('es-EC',{weekday:'long',timeZone:tz}).format(d);
  const day=new Intl.DateTimeFormat('es-EC',{day:'numeric',timeZone:tz}).format(d);
  const ml=new Intl.DateTimeFormat('es-EC',{month:'long',timeZone:tz}).format(d);
  const ms=ml.slice(0,3);
  const W=wd.charAt(0).toUpperCase()+wd.slice(1);
  const el=document.getElementById('dbDate');
  if(el)el.innerHTML=`${W} ${day} de <span class="dbm-l">${ml}</span><span class="dbm-s">${ms}.</span>`;
  const t=document.getElementById('dbTime');
  if(t)t.textContent=new Intl.DateTimeFormat('es-EC',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZone:tz}).format(d);
}
tickClock();setInterval(tickClock,1000);

/* ═════════ PUBLICIDAD (todo listo para activarse) ═════════
   Hay 3 formas de ganar dinero; configura lo que uses:
   1) Anuncios directos de negocios:   agrega objetos a ADS.casa  → se rotan en barras laterales y entre noticias.
   2) Google AdSense (cuando lo aprueben): enabled:true + tu client + los slots de cada formato.
   3) Mientras tanto se muestra "Tu marca aquí" con botón a tu WhatsApp (CONTACT_WA, arriba). */
const ADS={
  adsense:{enabled:false,client:'ca-pub-XXXXXXXXXXXXXXXX',slots:{rail:'XXXXXXXXXX',inline:'XXXXXXXXXX'}},
  casa:(window.ADS_CASA!==undefined?window.ADS_CASA:DEFAULT_CASA),   // ← se edita en el archivo promos.js (si no carga, se usan los de respaldo)
};
const ADS_ROTAR=((window.ADS_ROTAR_SEG)||30)*1000;     // cada cuántos segundos cambian los anuncios
const adPos={rail:0,inline:0,box:0},adLast={};
function adSupports(a,kind){return !!(a[kind+'Img']||a[kind]);}
function adPool(kind){
  // anuncios que pueden salir en este formato (con plantilla, imagen lista o, en rail/inline, solo texto)
  return (ADS.casa||[]).filter(a=>adSupports(a,kind)||(kind!=='box'&&a.texto&&!a.rail&&!a.inline&&!a.box&&!a.railImg&&!a.inlineImg&&!a.boxImg));
}
// Orden de rotación: cada anuncio aparece tantas veces como su "peso" (MedicOs = 3 → prioridad)
function adOrder(pool){
  const maxW=Math.max(...pool.map(a=>Math.max(1,a.peso||1)));
  const out=[];
  for(let p=1;p<=maxW;p++)pool.forEach(a=>{if(Math.max(1,a.peso||1)>=p)out.push(a);});
  return out;
}
function pickAd(kind,avoid){
  const pool=adPool(kind);if(!pool.length)return null;
  const seq=adOrder(pool);let a=null;
  for(let t=0;t<seq.length;t++){
    a=seq[adPos[kind]++%seq.length];
    if(!avoid||a!==avoid||pool.length===1)break;
  }
  return a;
}
function adFree(kind){
  return `<a class="adcard free ${kind}" href="${adWaUrl()}" target="_blank" rel="noopener" data-ad="(espacio libre)" data-fmt="${kind}"><div class="adtag">Espacio publicitario</div><div class="adico">${I('mega')}</div><div><div class="adn">Tu marca aquí</div><div class="adt">Llega a miles de lectores en Ecuador cada día.</div></div><span class="adcta">Anunciar</span></a>`;
}
function adCard(kind,avoid){
  const a=pickAd(kind,avoid);
  if(!a)return kind==='box'?'':adFree(kind);
  adLast[kind]=a;
  const full=a[kind+'Img'];                                   // creatividad completa (imagen que ya trae todo el diseño)
  if(full)return `<a class="adcard adimg ${kind}" href="${esc(a.url)}" target="_blank" rel="sponsored noopener" title="${esc(a.nombre||'Publicidad')}" data-ad="${esc(a.nombre||'')}" data-fmt="${kind}"><img src="${esc(full)}" alt="${esc(a.nombre||'Publicidad')}"></a>`;
  if(a[kind])return bnHtml(a,kind,a[kind]);                    // banner con plantilla (imagen/logo + título + botón)
  const media=a.img?`<img src="${esc(a.img)}" alt="">`:`<div class="adico">${I('mega')}</div>`;
  return `<a class="adcard ${kind}" href="${esc(a.url)}" target="_blank" rel="sponsored noopener" data-ad="${esc(a.nombre||'')}" data-fmt="${kind}"><div class="adtag">Publicidad</div>${media}<div><div class="adn">${esc(a.nombre)}</div><div class="adt">${esc(a.texto)}</div></div><span class="adcta">${esc(a.cta||'Ver más')}</span></a>`;
}
/* Banner con plantilla: logo + título + botón, en 3 formatos (rail = 160×600, inline = franja 728×90, box = cuadrado) */
function bnHtml(a,kind,sp){
  const c=/^#[0-9a-fA-F]{3,8}$/.test(a.color||'')?a.color:'#0056b3';
  const ini=esc((a.nombre||'?').trim().charAt(0).toUpperCase());
  const logo=a.imagen?`<img src="${esc(a.imagen)}" alt="${esc(a.nombre||'')}" onerror="this.parentNode.innerHTML='<span class=\\'bn-ini\\'>${ini}</span>'">`:a.logo?`<img src="${esc(a.logo)}" alt="${esc(a.nombre||'')}" onerror="this.parentNode.innerHTML='<span class=\\'bn-ini\\'>${ini}</span>'">`:`<span class="bn-ini">${ini}</span>`;
  const pic=a.imagen?' pic':(a.logoGrande?' lg':'');
  const t=esc(sp.titulo||a.nombre||'').replace(/\n/g,'<br>');
  const sub=sp.subtitulo?`<div class="bn-s">${esc(sp.subtitulo)}</div>`:'';
  const btn=`<span class="bn-cta">${esc(sp.boton||'Ver más')}</span>`;
  const pts=(sp.puntos&&sp.puntos.length)?`<ul class="bn-ul">${sp.puntos.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';
  const pie=sp.pie?`<div class="bn-f">${esc(sp.pie)}</div>`:'';
  const c2=/^#[0-9a-fA-F]{3,8}$/.test(a.color2||'')?a.color2:'';
  const bar=c2?`<span class="bn-bar" style="--bn2:${c2}"></span>`:'';
  const open=`<a class="bn ${kind}" style="--bn:${c}" href="${esc(a.url)}" target="_blank" rel="sponsored noopener" title="${esc(a.nombre||'Publicidad')}" data-ad="${esc(a.nombre||'')}" data-fmt="${kind}"><span class="bn-ad">Publicidad</span>${bar}`;
  if(kind==='inline')return `${open}<div class="bn-l"><div class="bn-logo${pic}">${logo}</div><div><div class="bn-t">${t}</div>${sub}</div></div>${btn}</a>`;
  if(kind==='box')return `${open}<div class="bn-logo${pic}">${logo}</div><div><div class="bn-t">${t}</div>${sub}${pts}</div>${btn}${pie}</a>`;
  return `${open}<div class="bn-logo${pic}">${logo}</div><div class="bn-c"><div class="bn-t">${t}</div>${sub}${pts}</div>${btn}${pie}</a>`;
}
function adBox(){
  const A=ADS.adsense;
  const inner=(A.enabled&&A.slots.box)?adSlot('box'):adCard('box');
  if(!inner)return '';
  return `<div class="adbx" data-ad="box"><div class="adlbl">Publicidad</div><div class="adslot">${inner}</div></div>`;
}
function adBoxMobile(b){return b?`<div class="adwrap adbox-m">${b}</div>`:'';}
function adWaUrl(){return `https://wa.me/${CONTACT_WA}?text=`+encodeURIComponent('Hola, quiero anunciar mi negocio en EcuaNews. ¿Qué espacios y precios tienen?');}
function adContact(){window.open(adWaUrl(),'_blank','noopener');}
function adSlot(kind,avoid){
  const A=ADS.adsense;
  if(A.enabled&&A.slots[kind]){
    if(kind==='rail'){const w=innerWidth>=1900?300:160;return `<ins class="adsbygoogle" style="display:inline-block;width:${w}px;height:600px" data-ad-client="${A.client}" data-ad-slot="${A.slots.rail}"></ins>`;}
    return `<ins class="adsbygoogle" style="display:block" data-ad-client="${A.client}" data-ad-slot="${A.slots[kind]}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
  }
  return adCard(kind,avoid);
}
function adInline(){return `<div class="adwrap" data-ad="inline"><div class="adlbl">Publicidad</div><div class="adslot">${adSlot('inline')}</div></div>`;}
function pushAds(){
  if(!ADS.adsense.enabled)return;
  document.querySelectorAll('ins.adsbygoogle:not([data-done])').forEach(el=>{el.setAttribute('data-done','1');try{(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch(e){}});
}
let railOn=false;
function fillRails(){
  const l=document.getElementById('railL'),r=document.getElementById('railR');
  if(l)l.innerHTML=adSlot('rail');
  if(r)r.innerHTML=adSlot('rail',adLast.rail);      // la barra derecha evita repetir el anuncio de la izquierda
  pushAds();observeAds();
}
function renderRails(){
  // Reservar espacio real a ambos lados; evita que el zoom del navegador active rails
  // cuando no existe margen físico suficiente y terminen estrechando/solapando el contenido.
  const contentWidth=Math.min(1200, innerWidth-40);
  const gutter=(innerWidth-contentWidth)/2;
  const want=innerWidth>=1850&&innerHeight>=850&&gutter>=190;
  if(want===railOn)return;
  railOn=want;
  if(want)fillRails();else ['railL','railR'].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML='';});
}
function hov(el){try{return el.matches(':hover');}catch(e){return false;}}
function rotateAds(){
  if(ADS.adsense.enabled||document.hidden)return;
  const vis=el=>el.getClientRects().length>0;
  let boxHtml=null;
  document.querySelectorAll('[data-ad]').forEach(el=>{
    const k=el.dataset.ad,slot=el.querySelector('.adslot');
    if(!slot||adPool(k).length<2)return;
    if(k==='box'){                                   // escritorio y móvil muestran el mismo cuadro
      if(boxHtml===null)boxHtml=adCard('box');
      if(boxHtml&&!hov(el))slot.innerHTML=boxHtml;
      return;
    }
    if(!vis(el)||hov(el))return;
    slot.innerHTML=adCard(k);
  });
  if(railOn&&adPool('rail').length>=2&&!hov(document.getElementById('railL'))&&!hov(document.getElementById('railR')))fillRails();
  observeAds();
}
function startAds(){
  if(ADS.adsense.enabled){const sc=document.createElement('script');sc.async=true;sc.crossOrigin='anonymous';sc.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+ADS.adsense.client;document.head.appendChild(sc);}
  renderRails();
  window.addEventListener('load',()=>{railOn=false;renderRails();});
  let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(renderRails,250);});
  setInterval(rotateAds,ADS_ROTAR);
}

/* ═════════ ESTADÍSTICAS ANÓNIMAS (visitas, clics, anuncios, compartidos) ═════════
   Sin cookies ni datos personales: solo un identificador aleatorio guardado en tu navegador.
   Se respeta la opción "No rastrear" del navegador. */
const TRK={q:[],nuevo:false,on:!(navigator.doNotTrack==='1'||window.doNotTrack==='1'||navigator.msDoNotTrack==='1')};
TRK.sid=(function(){try{let v=localStorage.getItem('ecua_sid');if(!v){v='v'+Math.random().toString(36).slice(2,12)+Date.now().toString(36);localStorage.setItem('ecua_sid',v);TRK.nuevo=true;}return v;}catch(e){return 'v'+Math.random().toString(36).slice(2,12);}})();
function track(t,d){if(!TRK.on)return;TRK.q.push({t,d:d||{}});if(TRK.q.length>=15)flushTrack();}
function flushTrack(){
  if(!TRK.q.length)return;
  const body=JSON.stringify({sid:TRK.sid,eventos:TRK.q.splice(0,40)});
  try{fetch(`${API}/track`,{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});}catch(e){}
}
setInterval(flushTrack,8000);
window.addEventListener('pagehide',flushTrack);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushTrack();});
(function(){
  let ref='';try{if(document.referrer){const h=new URL(document.referrer).hostname.replace(/^www\./,'');if(h&&h!==location.hostname)ref=h;}}catch(e){}
  const pwa=(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone?'1':'0';
  track('visita',{ref,nuevo:TRK.nuevo?'true':'false',pwa,ciudad:'todas'});
})();
document.addEventListener('click',e=>{
  const a=e.target.closest&&e.target.closest('a');if(!a||e.target.closest('button'))return;
  if(a.dataset.ad){track('clic_anuncio',{anuncio:a.dataset.ad,formato:a.dataset.fmt});flushTrack();}
  else if(a.dataset.src!==undefined){
    track('clic_noticia',{fuente:a.dataset.src,cat:a.dataset.cat,ciudad});
    if(!(e.ctrlKey||e.metaKey||e.shiftKey||e.button)&&!a.closest('#readModal,#briefModal,#histModal')){
      const n=NEWSIDX.get(normUrl(a.href));
      if(n&&n.tipo!=='youtube'){e.preventDefault();e.stopPropagation();openReader(n);}    // lector interno (la nota completa sigue en el medio)
    }
  }
},true);
const adSeen=new Map();let adIO=null;
function observeAds(){
  if(!('IntersectionObserver' in window))return;
  if(!adIO)adIO=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting)return;
    const a=e.target;adIO.unobserve(a);
    const k=(a.dataset.ad||'')+'|'+(a.dataset.fmt||'');const t=Date.now();
    if(adSeen.get(k)&&t-adSeen.get(k)<300000)return;adSeen.set(k,t);
    track('vista_anuncio',{anuncio:a.dataset.ad,formato:a.dataset.fmt});
  }),{threshold:.5});
  document.querySelectorAll('a[data-ad]:not([data-obs])').forEach(a=>{a.setAttribute('data-obs','1');adIO.observe(a);});
}

const _setContainer=setContainer;
setContainer=function(h){_setContainer(h);renderSponsor();pushAds();observeAds();};

/* ═════════ CUENTAS DE USUARIO (Supabase Auth) ═════════ */
let sb=null,USER=null,acctMode='in',syncT=null,ACCT_STATE='iniciando';
async function initAuth(){
  try{
    if(!window.supabase){ACCT_STATE='sin-libreria (no cargó supabase-js desde jsdelivr)';console.warn('Cuentas: '+ACCT_STATE);return;}
    const r=await fetch(`${API}/config`);if(!r.ok){ACCT_STATE='servidor-sin-config (HTTP '+r.status+': falta subir src/index.js al backend)';console.warn('Cuentas: '+ACCT_STATE);return;}
    const c=await r.json();if(!c.supabaseUrl||!c.supabaseAnonKey){ACCT_STATE='servidor-sin-claves (faltan SUPABASE_URL o SUPABASE_ANON_KEY en Render)';console.warn('Cuentas: '+ACCT_STATE);return;}
    sb=window.supabase.createClient(c.supabaseUrl,c.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true}});
    ACCT_STATE='ok';
    const {data}=await sb.auth.getSession();
    setUser(data.session?data.session.user:null);
    sb.auth.onAuthStateChange((ev,sess)=>{setTimeout(()=>{setUser(sess?sess.user:null);if(ev==='PASSWORD_RECOVERY'){acctMode='rec';openAcct();}},0);});
  }catch(e){ACCT_STATE='error: '+(e&&e.message);console.warn('Cuentas no disponibles:',e&&e.message);}
}
function setUser(u){
  const prev=USER?USER.id:null;USER=u;
  const l=document.getElementById('acctLbl');if(l)l.textContent=u?' Mi cuenta':' Ingresar';
  const b=document.getElementById('btnAcct');if(b)b.classList.toggle('on',!!u);
  if(u&&u.id!==prev)syncDown();
}
function openAcct(){renderAcct('');document.getElementById('acctModal').classList.add('show');}
function closeAcct(){document.getElementById('acctModal').classList.remove('show');}
function renderAcct(msg,cls){
  const box=document.getElementById('acctBox');
  if(!sb){box.innerHTML=`<h3>Cuentas de usuario</h3><p>El servicio de cuentas no está disponible por ahora. Puedes seguir usando EcuaNews con normalidad: tus noticias guardadas e intereses se conservan en este dispositivo.</p><div class="acct-state">Estado técnico: ${esc(ACCT_STATE)}</div><div class="introw"><button class="pri" onclick="closeAcct()">Entendido</button></div>`;return;}
  if(USER){
    box.innerHTML=`<h3>Mi cuenta</h3><p>Tus noticias guardadas, intereses y ciudad se sincronizan en todos tus dispositivos.</p><div class="acct-mail">${esc(USER.email)}</div><div class="amsg ${cls||''}">${esc(msg||'')}</div><div class="introw"><button onclick="closeAcct()">Cerrar</button><button class="pri" onclick="acctSignOut()">Cerrar sesión</button></div>`;
    return;
  }
  if(acctMode==='rec'){
    box.innerHTML=`<h3>Nueva contraseña</h3><p>Escribe la nueva contraseña para tu cuenta.</p>
    <input class="fld" id="acNew" type="password" placeholder="Nueva contraseña (mínimo 6 caracteres)" autocomplete="new-password" onkeydown="if(event.key==='Enter')acctNewPass()">
    <div class="amsg ${cls||''}" id="acMsg">${esc(msg||'')}</div>
    <div class="introw"><button onclick="acctMode='in';closeAcct()">Cancelar</button><button class="pri" onclick="acctNewPass()">Guardar</button></div>`;
    return;
  }
  box.innerHTML=`<h3>${acctMode==='up'?'Crear cuenta':'Ingresar'}</h3><p>Con una cuenta guardas tus favoritos, intereses y ciudad, y los ves en cualquier dispositivo. Es gratis.</p>
    <div class="tabs"><button class="${acctMode==='in'?'on':''}" onclick="acctMode='in';renderAcct('')">Ingresar</button><button class="${acctMode==='up'?'on':''}" onclick="acctMode='up';renderAcct('')">Crear cuenta</button></div>
    <input class="fld" id="acEmail" type="email" placeholder="Correo electrónico" autocomplete="email">
    <input class="fld" id="acPass" type="password" placeholder="Contraseña (mínimo 6 caracteres)" autocomplete="${acctMode==='up'?'new-password':'current-password'}" onkeydown="if(event.key==='Enter')acctSubmit()">
    ${acctMode==='in'?`<button class="lnk" onclick="acctReset()" style="background:none;border:none;color:var(--amt);font-size:12px;cursor:pointer;padding:0 0 8px">¿Olvidaste tu contraseña?</button>`:''}
    <div class="amsg ${cls||''}" id="acMsg">${esc(msg||'')}</div>
    <div class="introw"><button onclick="closeAcct()">Cancelar</button><button class="pri" id="acGo" onclick="acctSubmit()">${acctMode==='up'?'Crear cuenta':'Ingresar'}</button></div>`;
}
function acctErr(m){
  m=String(m||'');
  if(/invalid login/i.test(m))return 'Correo o contraseña incorrectos.';
  if(/already registered|already been registered/i.test(m))return 'Ese correo ya tiene una cuenta. Usa "Ingresar".';
  if(/at least 6/i.test(m))return 'La contraseña debe tener al menos 6 caracteres.';
  if(/valid email|invalid.*email/i.test(m))return 'Escribe un correo válido.';
  if(/rate limit|too many/i.test(m))return 'Demasiados intentos. Espera unos minutos.';
  if(/not confirmed/i.test(m))return 'Debes confirmar tu correo antes de ingresar.';
  return 'No se pudo completar: '+m;
}
async function acctSubmit(){
  if(!sb)return;
  const email=document.getElementById('acEmail').value.trim(),password=document.getElementById('acPass').value;
  if(!email||!password){renderAcct('Escribe tu correo y contraseña.','err');document.getElementById('acEmail').value=email;return;}
  const go=document.getElementById('acGo');if(go){go.disabled=true;go.textContent='Un momento…';}
  try{
    if(acctMode==='up'){
      const {data,error}=await sb.auth.signUp({email,password});
      if(error)throw error;
      if(!data.session){renderAcct('Cuenta creada. Revisa tu correo para confirmarla y luego ingresa.','ok');acctMode='in';return;}
    }else{
      const {error}=await sb.auth.signInWithPassword({email,password});
      if(error)throw error;
    }
    closeAcct();showToast(E('✅ ')+'Sesión iniciada');
  }catch(e){renderAcct(acctErr(e.message),'err');const em=document.getElementById('acEmail');if(em)em.value=email;}
}
async function acctReset(){
  const em=document.getElementById('acEmail'),email=em?em.value.trim():'';
  if(!email){renderAcct('Escribe tu correo arriba y vuelve a tocar "¿Olvidaste tu contraseña?".','err');return;}
  try{
    const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.href.split('#')[0]});
    if(error)throw error;
    renderAcct('Si ese correo tiene cuenta, te enviamos un enlace para crear una nueva contraseña.','ok');
    const e2=document.getElementById('acEmail');if(e2)e2.value=email;
  }catch(e){renderAcct(acctErr(e.message),'err');const e2=document.getElementById('acEmail');if(e2)e2.value=email;}
}
async function acctNewPass(){
  const p=document.getElementById('acNew').value;
  if(p.length<6){renderAcct('La contraseña debe tener al menos 6 caracteres.','err');return;}
  try{const {error}=await sb.auth.updateUser({password:p});if(error)throw error;acctMode='in';closeAcct();showToast(E('✅ ')+'Contraseña actualizada');}
  catch(e){renderAcct(acctErr(e.message),'err');}
}
async function acctSignOut(){
  try{await sb.auth.signOut();}catch(e){}
  setUser(null);closeAcct();showToast('Sesión cerrada');
}
async function syncDown(){
  if(!sb||!USER)return;
  try{
    // perfil
    const {data:p}=await sb.from('perfiles').select('ciudad,intereses').eq('user_id',USER.id).maybeSingle();
    const localInt=getInterests();
    if(p&&p.intereses&&p.intereses.length){try{localStorage.setItem(INT_KEY,JSON.stringify(p.intereses));}catch(e){}}
    else if(localInt.length)await syncProfile();
    if(p&&p.ciudad&&p.ciudad!==ciudad&&ciudad==='todas'){
      if(CITIES.some(c=>c[0]===p.ciudad))setCity(p.ciudad);
    }
    // favoritos
    const {data:rows}=await sb.from('favoritos').select('news_id,data,creado_en').eq('user_id',USER.id).order('creado_en',{ascending:false}).limit(100);
    const remote=(rows||[]).map(r=>r.data).filter(Boolean);
    const local=getFavs(),ids=new Set(remote.map(f=>f.id));
    const onlyLocal=local.filter(f=>!ids.has(f.id));
    if(onlyLocal.length)await sb.from('favoritos').upsert(onlyLocal.map(f=>({user_id:USER.id,news_id:f.id,data:f})));
    setFavs([...onlyLocal,...remote].slice(0,100));
    if(VIEW==='saved')renderSaved();
    showToast(E('🔄 ')+'Cuenta sincronizada');
  }catch(e){syncFail();}
}
let syncWarn=0;
function syncFail(){if(Date.now()-syncWarn>60000){syncWarn=Date.now();showToast('No se pudo sincronizar con tu cuenta. Se guardó en este dispositivo.');}}
async function syncProfile(){
  if(!sb||!USER)return;
  try{await sb.from('perfiles').upsert({user_id:USER.id,ciudad,intereses:getInterests(),actualizado_en:new Date().toISOString()});}catch(e){syncFail();}
}
function syncProfileSoon(){if(!USER)return;clearTimeout(syncT);syncT=setTimeout(syncProfile,900);}
async function syncFav(n,add){
  if(!sb||!USER)return;
  try{
    if(add)await sb.from('favoritos').upsert({user_id:USER.id,news_id:n.id,data:{id:n.id,titulo:n.titulo,resumen:n.resumen,url:n.url,fuente_nombre:n.fuente_nombre,tipo:n.tipo,ciudad_label:n.ciudad_label,categoria:n.categoria,img_url:n.img_url,publicado_en:n.publicado_en}});
    else await sb.from('favoritos').delete().eq('user_id',USER.id).eq('news_id',n.id);
  }catch(e){syncFail();}
}
window.addEventListener('load',initAuth);


/* ═════════ LECTOR INTERNO · MODO LECTURA · HISTORIAL · REPORTES ═════════ */
const NEWSIDX=new Map();
function normUrl(u){try{return new URL(u).href;}catch(e){return '';}}
function indexNews(list){(list||[]).forEach(n=>{if(n&&n.url){const k=normUrl(n.url);if(k)NEWSIDX.set(k,n);}});}
const RD_KEY='ecua_read_v1',HIST_KEY='ecua_hist_v1',RD_FS=[15,17,19,22],RD_LH=[1.4,1.6,1.85];
function rdPrefs(){try{return Object.assign({s:1,l:1,w:0,c:0},JSON.parse(localStorage.getItem(RD_KEY)||'{}'));}catch(e){return {s:1,l:1,w:0,c:0};}}
function rdApply(){
  const p=rdPrefs(),b=document.getElementById('rdBody'),box=document.getElementById('readBox');if(!b||!box)return;
  b.style.setProperty('--rfs',RD_FS[p.s]+'px');b.style.setProperty('--rlh',RD_LH[p.l]);
  box.classList.toggle('rd-contrast',!!p.c);box.classList.toggle('rd-wide',!!p.w);
}
function rdSet(k,d){
  const p=rdPrefs();
  if(k==='s')p.s=Math.max(0,Math.min(RD_FS.length-1,p.s+d));
  else if(k==='l')p.l=(p.l+1)%RD_LH.length;
  else p[k]=p[k]?0:1;
  try{localStorage.setItem(RD_KEY,JSON.stringify(p));}catch(e){}
  rdApply();
}
function getHist(){try{return JSON.parse(localStorage.getItem(HIST_KEY)||'[]');}catch(e){return [];}}
function addHist(n){
  const h=getHist().filter(x=>x.id!==n.id);
  h.unshift({id:n.id,titulo:n.titulo,url:n.url,fuente_nombre:n.fuente_nombre,ciudad_label:n.ciudad_label,categoria:n.categoria,img_url:n.img_url,resumen:String(n.resumen||'').slice(0,400),tipo:n.tipo,publicado_en:n.publicado_en,ts:Date.now()});
  try{localStorage.setItem(HIST_KEY,JSON.stringify(h.slice(0,60)));}catch(e){}
}
// Otras publicaciones sobre el mismo hecho (de cualquier medio), de la más antigua a la más reciente
function relatedTo(n){
  const t=tks(n.titulo),pool=new Map();
  const add=l=>(l||[]).forEach(m=>{if(m&&m.url&&m.url!==n.url&&m.tipo!=='youtube')pool.set(m.url,m);});
  add(CUR);Object.values(RC).forEach(c=>add(c.d));
  return [...pool.values()].filter(m=>sim(t,tks(m.titulo))).sort((a,b)=>new Date(a.publicado_en)-new Date(b.publicado_en)).slice(0,8);
}
let RD_CUR=null;
function openReader(n){
  RD_CUR=n;addHist(n);
  const rel=relatedTo(n),img=safeUrl(n.img_url),sum=String(n.resumen||'').replace(/\s+/g,' ').trim(),fav=isFav(n.id);
  const fecha=n.publicado_en?new Date(n.publicado_en).toLocaleString('es-EC',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'';
  const medio=esc(n.fuente_nombre||'el medio');
  const lineas=[n,...rel].sort((a,b)=>new Date(a.publicado_en)-new Date(b.publicado_en));
  const hora=x=>x.publicado_en?new Date(x.publicado_en).toLocaleString('es-EC',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
  const crono=rel.length?`<div class="rd-sec"><h4>Cobertura del hecho · ${rel.length+1} publicaciones</h4><ol class="rd-tl">${lineas.map(x=>`<li class="${x.url===n.url?'cur':''}"><span class="rd-th">${esc(hora(x))}</span> <a href="${safeUrl(x.url)}" target="_blank" rel="noopener" data-src="${esc(x.fuente_nombre||'')}" data-cat="${esc(x.categoria||'general')}"><b>${esc(x.fuente_nombre||'')}</b> — ${ct(x.titulo)}</a></li>`).join('')}</ol><div class="rd-note">Varias publicaciones sobre el mismo tema no confirman por sí solas que algo sea cierto: compara las fuentes.</div></div>`:'';
  const box=document.getElementById('readBox');
  box.innerHTML=`<div class="rd-top"><button class="rd-x" onclick="closeReader()" aria-label="Cerrar"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="rd-tools" role="group" aria-label="Modo lectura"><button onclick="rdSet('s',-1)" aria-label="Letra más pequeña">A−</button><button onclick="rdSet('s',1)" aria-label="Letra más grande">A+</button><button onclick="rdSet('l')" aria-label="Interlineado">↕</button><button onclick="rdSet('w')" aria-label="Ancho del texto">↔</button><button onclick="rdSet('c')" aria-label="Alto contraste">◐</button></div></div>
    ${img?`<img class="rd-img" src="${img}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none'">`:''}
    <div class="rd-body" id="rdBody">
      <div class="rd-meta"><span class="${getBadge(n)}">${getPrefix(n)}${medio}</span><span>${I('pin')} ${esc(n.ciudad_label||'Nacional')}</span></div>
      <h2 class="rd-h">${ct(n.titulo)}</h2>
      <div class="rd-date">${esc(fecha)}</div>
      ${sum?`<p class="rd-p">${esc(sum)}${sum.length>=395?'…':''}</p>`:''}
      <div class="rd-note">EcuaNews muestra un resumen. La nota completa es de ${medio} y se abre en su sitio.</div>
      <a class="rd-go" href="${safeUrl(n.url)}" target="_blank" rel="noopener" data-src="${esc(n.fuente_nombre||'')}" data-cat="${esc(n.categoria||'general')}">Leer la nota completa en ${medio} →</a>
      <div class="rd-acts"><button id="rdFav" onclick="readerFav()">${I('bookmark',fav)} ${fav?'Guardada':'Guardar'}</button>${canTTS?`<button id="rdAudio" onclick="rdSpeak()">${I('headphones')} Escuchar</button>`:''}<button onclick="openShare(RD_CUR)">${I('share')} Compartir</button><button onclick="rdReport()">${I('alert')} Reportar</button></div>
      <div class="rd-rep" id="rdRep" style="display:none"><select id="rdMot"><option value="duplicada">Noticia duplicada</option><option value="enlace_roto">El enlace no funciona</option><option value="categoria_incorrecta">Categoría incorrecta</option><option value="ciudad_incorrecta">Ciudad incorrecta</option><option value="otro">Otro problema</option></select><button class="pri" onclick="rdSendReport()">Enviar reporte</button></div>
      ${crono}
    </div>`;
  rdApply();
  document.getElementById('readModal').classList.add('show');box.scrollTop=0;document.body.style.overflow='hidden';
  track('lector',{fuente:n.fuente_nombre||'',cat:n.categoria||'general'});
}
function closeReader(){stopSpeak();document.getElementById('readModal').classList.remove('show');document.body.style.overflow='';}
function rdSpeak(){const n=RD_CUR;if(!n)return;speakList([cl(n.titulo)+'. '+(n.fuente_nombre?'Fuente: '+n.fuente_nombre+'.':''),String(n.resumen||'').replace(/\s+/g,' ').slice(0,300)].filter(Boolean),'rdAudio');}
function readerFav(){
  const n=RD_CUR;if(!n)return;let f=getFavs();
  if(f.some(x=>x.id===n.id)){f=f.filter(x=>x.id!==n.id);setFavs(f);syncFav(n,false);showToast('Quitada de guardadas');}
  else{f.unshift({id:n.id,titulo:n.titulo,resumen:n.resumen,url:n.url,fuente_nombre:n.fuente_nombre,tipo:n.tipo,ciudad_label:n.ciudad_label,categoria:n.categoria,img_url:n.img_url,publicado_en:n.publicado_en});setFavs(f);syncFav(n,true);showToast('Guardada para leer después');}
  const b=document.getElementById('rdFav'),on=isFav(n.id);if(b)b.innerHTML=I('bookmark',on)+' '+(on?'Guardada':'Guardar');
  if(VIEW==='saved')renderSaved();
}
function rdReport(){const r=document.getElementById('rdRep');if(r)r.style.display=r.style.display==='none'?'flex':'none';}
async function rdSendReport(){
  const n=RD_CUR,m=document.getElementById('rdMot');if(!n||!m)return;
  try{
    const r=await fetch(`${API}/reportar`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:n.id,motivo:m.value})});
    const j=await r.json();
    if(!j.ok)throw new Error(j.error||'');
    document.getElementById('rdRep').style.display='none';showToast(E('✅ ')+'Gracias, revisaremos tu reporte');
  }catch(e){showToast('No se pudo enviar el reporte');}
}
// Archivo histórico de noticias: consulta independiente del feed de actualidad.
let ARCHIVE_NEWS=[], ARCHIVE_OFFSET=0, ARCHIVE_TOTAL=0;
function archiveDate(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function openArchive(){
  closeDrawer();
  const hoy=new Date(),inicio=new Date(Date.now()-30*86400000),box=document.getElementById('archiveBox');
  box.innerHTML=`<h3>${I('book')} Archivo histórico de noticias</h3><p>Busca publicaciones anteriores por fecha, ciudad, categoría, medio o palabras clave. El archivo conserva las noticias originales.</p>
  <form id="archiveForm" onsubmit="event.preventDefault();searchArchive(0)">
    <div class="archive-filters">
      <label>Desde<input type="date" id="arDesde" value="${archiveDate(inicio)}" required></label>
      <label>Hasta<input type="date" id="arHasta" value="${archiveDate(hoy)}" required></label>
      <label>Ciudad<select id="arCiudad"><option value="todas">Todas las ciudades</option>${['nacional','quito','guayaquil','manta','portoviejo','cuenca','ambato','loja','esmeraldas','santo domingo','machala','ibarra','riobamba','internacional'].map(x=>`<option value="${x}">${x[0].toUpperCase()+x.slice(1)}</option>`).join('')}</select></label>
      <label>Categoría<select id="arCategoria"><option value="todas">Todas las categorías</option>${['seguridad','politica','economia','transito','salud','deportes','tecnologia','farandula','educacion','internacional','general'].map(x=>`<option value="${x}">${x[0].toUpperCase()+x.slice(1)}</option>`).join('')}</select></label>
      <label>Medio<select id="arFuente"><option value="">Todos los medios</option></select></label>
      <label>Palabras clave<input id="arQ" maxlength="80" placeholder="Buscar en titulares y resúmenes"></label>
    </div>
    <div class="introw"><button type="button" onclick="closeArchive()">Cerrar</button><button class="pri" type="submit">Buscar en el archivo</button></div>
  </form><div id="archiveResults" aria-live="polite"><p>Selecciona un rango de fechas y pulsa Buscar.</p></div>`;
  document.getElementById('archiveModal').classList.add('show');
  loadArchiveSources();
}
function closeArchive(){document.getElementById('archiveModal').classList.remove('show');}
async function loadArchiveSources(){
  const sel=document.getElementById('arFuente');if(!sel||sel.dataset.loaded)return;
  try{const r=await fetch(`${API}/fuentes`),j=await r.json();if(!r.ok||!j.ok)throw new Error('fuentes');
    (j.fuentes||[]).filter(f=>f.id&&f.nombre).sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre),'es')).forEach(f=>{const o=document.createElement('option');o.value=f.id;o.textContent=f.nombre;sel.appendChild(o);});sel.dataset.loaded='1';
  }catch(e){sel.title='No se pudo cargar la lista de medios; prueba de nuevo más tarde.';}
}
async function searchArchive(offset=0){
  const box=document.getElementById('archiveResults');if(!box)return;
  const desde=document.getElementById('arDesde').value,hasta=document.getElementById('arHasta').value;
  if(!desde||!hasta||desde>hasta){box.innerHTML='<p>Revisa las fechas: el inicio no puede ser posterior al final.</p>';return;}
  const p=new URLSearchParams({desde,hasta,limit:30,offset});
  for(const [k,id] of [['ciudad','arCiudad'],['categoria','arCategoria'],['fuente','arFuente'],['q','arQ']]){const el=document.getElementById(id),v=el?.value?.trim();if(v&&v!=='todas')p.set(k,v);}
  box.innerHTML='<div class="loadwrap"><div class="spinner"></div><div class="loadtxt">Buscando en el archivo…</div></div>';
  try{
    const r=await fetch(`${API}/archivo?${p}`,{cache:'no-store'});const j=await r.json();
    if(!r.ok||!j.ok)throw new Error(j.error||`Error ${r.status}`);
    ARCHIVE_NEWS=j.noticias||[];ARCHIVE_OFFSET=j.offset||0;ARCHIVE_TOTAL=j.total||0;
    box.innerHTML=`<p><b>${ARCHIVE_TOTAL.toLocaleString('es-EC')}</b> noticias encontradas · ${esc(desde)} a ${esc(hasta)}</p>`+
      (ARCHIVE_NEWS.length?ARCHIVE_NEWS.map((n,i)=>`<button class="archive-result" onclick="archiveOpen(${i})"><b>${ct(n.titulo)}</b><small>${esc(n.fuente_nombre||'Medio')} · ${esc(n.ciudad_label||n.ciudad||'Ecuador')} · ${esc(timeAgo(n.publicado_en))}</small></button>`).join(''):'<p>No hay noticias con esos filtros. Prueba con otras fechas o elimina algún filtro.</p>')+
      `<div class="introw" style="margin-top:12px">${ARCHIVE_OFFSET>0?'<button onclick="searchArchive('+Math.max(0,ARCHIVE_OFFSET-30)+')">Anterior</button>':''}${ARCHIVE_OFFSET+ARCHIVE_NEWS.length<ARCHIVE_TOTAL?'<button class="pri" onclick="searchArchive('+(ARCHIVE_OFFSET+30)+')">Siguiente</button>':''}</div>`;
  }catch(e){box.innerHTML=`<p role="alert">No se pudo consultar el archivo: ${esc(e.message)}.</p><div class="introw"><button onclick="searchArchive(${offset})">Reintentar</button></div>`;}
}
function archiveOpen(i){const n=ARCHIVE_NEWS[i];if(!n)return;indexNews([n]);closeArchive();openReader(n);}

// Historial de lectura (solo en este dispositivo)
function openHistory(){
  closeDrawer();
  const h=getHist(),box=document.getElementById('histBox');
  box.innerHTML=`<h3>${I('news')} Historial de lectura</h3><p>Las últimas noticias que abriste en este dispositivo.</p>`
    +(h.length?`<div class="hlist">${h.map((x,i)=>`<button class="hrow" onclick="histOpen(${i})"><span class="hsrc">${esc(x.fuente_nombre||'')} · ${esc(timeAgo(x.publicado_en))}</span><span class="htit">${ct(x.titulo)}</span></button>`).join('')}</div>`:`<p style="margin-top:8px">Aún no has abierto noticias.</p>`)
    +`<div class="introw">${h.length?`<button onclick="histClear()">Borrar historial</button>`:''}<button class="pri" onclick="closeHistory()">Cerrar</button></div>`;
  document.getElementById('histModal').classList.add('show');
}
function closeHistory(){document.getElementById('histModal').classList.remove('show');}
function histOpen(i){const n=getHist()[i];if(!n)return;closeHistory();openReader(n);}
function histClear(){try{localStorage.removeItem(HIST_KEY);}catch(e){}openHistory();showToast('Historial borrado');}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeSrvDrawer();closeReader();closeHistory();closeArchive();closeSrv();closeCoverage();closeFollowSettings();}});

/* ═════════ SERVICIOS · PANTALLA COMPLETA: MAPA · DEPORTES · EMERGENCIAS · ECONOMÍA · CLIMA ═════════ */
// ── Coberturas comparadas y seguimiento local, sin servicios de IA ni costes por tokens ──
const FOLLOW_KEY='ecua_follow_topics_v1', ALERT_SEEN='ecua_follow_seen_v1';
function getSeguimientos(){try{return JSON.parse(localStorage.getItem(FOLLOW_KEY)||'[]').filter(x=>typeof x==='string').slice(0,30);}catch(e){return [];}}
function saveSeguimientos(a){try{localStorage.setItem(FOLLOW_KEY,JSON.stringify([...new Set(a.map(x=>x.trim()).filter(Boolean))].slice(0,30)));}catch(e){showToast('No se pudo guardar en este dispositivo');}}
function openFollowSettings(){
 const box=document.getElementById('followBox'),items=getSeguimientos();
 box.innerHTML=`<h3>Seguir temas, instituciones o personas</h3><p>EcuaNews buscará estas palabras en los titulares y resúmenes de las noticias que ya consulta. Los seguimientos se guardan en este dispositivo, no se envían a un servicio externo.</p><div style="display:flex;gap:8px;margin:12px 0"><input id="followInput" maxlength="60" placeholder="Ej. Asamblea, Quito, nombre de institución" style="flex:1;min-width:0;padding:11px;border-radius:8px;border:1px solid var(--bd2);background:var(--bg);color:var(--fg)"><button class="pri" onclick="addSeguimiento()">Añadir</button></div><div id="followItems">${renderSeguimientos(items)}</div><div class="introw"><button onclick="clearSeguimientos()">Borrar todos</button><button onclick="activarNotificaciones()">Activar notificaciones</button><button class="pri" onclick="closeFollowSettings()">Listo</button></div><p class="rd-note">Las notificaciones del navegador requieren permiso explícito. Si no las activas, los seguimientos solo se consultan al navegar por las noticias.</p>`;
 document.getElementById('followModal').classList.add('show');
}

const MUTE_KEY='ecua_mute_topics_v1';
function getMutes(){try{return JSON.parse(localStorage.getItem(MUTE_KEY)||'[]').filter(x=>typeof x==='string').slice(0,30);}catch(e){return [];}}
function saveMutes(a){try{localStorage.setItem(MUTE_KEY,JSON.stringify([...new Set(a.map(x=>x.trim()).filter(Boolean))].slice(0,30)));}catch(e){showToast('No se pudo guardar en este dispositivo');}}
const _normT=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function ocultarSilenciadas(lista){const m=getMutes().map(_normT);if(!m.length)return lista;return lista.filter(n=>{const t=_normT(`${n.titulo} ${n.resumen||''}`);return !m.some(w=>t.includes(w));});}
function addMute(){const i=document.getElementById('muteInput'),v=(i?.value||'').trim();if(!v)return;saveMutes([...getMutes(),v]);openFollowSettings();fetchNews(false);}
function removeMute(k){const a=getMutes();a.splice(k,1);saveMutes(a);openFollowSettings();fetchNews(false);}
const _openFollowBase=openFollowSettings;
openFollowSettings=function(){closeDrawer();document.body.style.overflow='hidden';_openFollowBase();const box=document.getElementById('followBox');if(!box)return;const mm=getMutes();
 const bloque=document.createElement('div');bloque.style.cssText='margin-top:18px;border-top:1px solid var(--bd2);padding-top:14px';
 bloque.innerHTML=`<h3 style="font-size:16px">Ocultar temas que no te interesan</h3><p class="rd-note">Las noticias cuyo titular o resumen contenga estas palabras no se mostrarán en este dispositivo. Siguen existiendo en EcuaNews.</p><div style="display:flex;gap:8px;margin:10px 0"><input id="muteInput" maxlength="40" placeholder="Ej. farándula, reality" style="flex:1;min-width:0;padding:11px;border-radius:8px;border:1px solid var(--bd2);background:var(--bg);color:var(--fg)"><button class="pri" onclick="addMute()">Ocultar</button></div>${mm.length?mm.map((x,k)=>`<span style="display:inline-flex;gap:6px;align-items:center;background:var(--soft);padding:7px 9px;border-radius:18px;margin:3px">${esc(x)} <button aria-label="Quitar ${esc(x)}" onclick="removeMute(${k})">×</button></span>`).join(''):'<p class="srvmsg">No ocultas ningún tema.</p>'}`;
 box.appendChild(bloque);};
function renderSeguimientos(a){return a.length?a.map((x,i)=>`<span style="display:inline-flex;gap:6px;align-items:center;background:var(--soft);padding:7px 9px;border-radius:18px;margin:3px">${esc(x)} <button aria-label="Eliminar ${esc(x)}" onclick="removeSeguimiento(${i})">×</button></span>`).join(''):'<p class="srvmsg">Todavía no sigues ningún tema.</p>';}
function addSeguimiento(){const i=document.getElementById('followInput'),v=(i?.value||'').trim();if(!v)return;const a=getSeguimientos();if(!a.some(x=>x.toLowerCase()===v.toLowerCase()))a.push(v);saveSeguimientos(a);openFollowSettings();}
function removeSeguimiento(i){const a=getSeguimientos();a.splice(i,1);saveSeguimientos(a);openFollowSettings();}
function clearSeguimientos(){saveSeguimientos([]);try{localStorage.removeItem(ALERT_SEEN);}catch(e){}openFollowSettings();}
async function activarNotificaciones(){if(!('Notification'in window)){showToast('Este navegador no admite notificaciones');return;}try{const p=await Notification.requestPermission();showToast(p==='granted'?'Notificaciones activadas':'No se concedió permiso');}catch(e){showToast('No se pudo solicitar permiso');}}
function notificarSeguimientos(lista){
 const terms=getSeguimientos();if(!terms.length||!('Notification'in window)||Notification.permission!=='granted')return;
 let vistos=[];try{vistos=JSON.parse(localStorage.getItem(ALERT_SEEN)||'[]');}catch(e){}const set=new Set(vistos);
 const matches=(lista||[]).filter(n=>{const id=String(n.id||'');if(!id||set.has(id))return false;const t=(n.titulo+' '+(n.resumen||'')).toLocaleLowerCase('es');return terms.some(k=>t.includes(k.toLocaleLowerCase('es')));}).slice(0,3);
 for(const n of matches){try{const no=new Notification('EcuaNews · '+(n.fuente_nombre||'Nueva noticia'),{body:String(n.titulo||'').slice(0,130),tag:'ecua-'+n.id});no.onclick=()=>{window.focus();openReader(n);no.close();};}catch(e){}}
 (lista||[]).slice(0,80).forEach(n=>{if(n?.id)set.add(String(n.id));});try{localStorage.setItem(ALERT_SEEN,JSON.stringify([...set].slice(-500)));}catch(e){}
}
function closeFollowSettings(){document.getElementById('followModal').classList.remove('show');document.body.style.overflow='';}

function verifHtml(v){
 if(!v)return '';
 const E={un_solo_medio:['#64748b','Un solo medio'],dos_medios:['#b45309','Dos medios: contrastar'],varios_medios:['#16865b','Varios medios coinciden en el tema'],en_desarrollo:['#2563eb','En desarrollo']}[v.estado]||['#64748b','Sin clasificar'];
 const hora=t=>new Date(t).toLocaleTimeString('es-EC',{hour:'2-digit',minute:'2-digit',timeZone:'America/Guayaquil'});
 const disc=(v.discrepancias||[]).map(d=>`<div style="margin:6px 0;padding:8px 10px;border-left:3px solid #b45309;background:var(--soft);border-radius:6px"><b>Cifras distintas · ${esc(d.unidad)}</b><br>${d.cifras.map(c=>`${esc(String(c.valor))} <small style="color:var(--mute)">(${esc(c.medios.join(', '))})</small>`).join(' · ')}<br><small style="color:var(--mute)">Puede ser un error de un medio o la evolución del hecho: confirma en fuentes oficiales.</small></div>`).join('');
 return `<div style="margin:8px 0;display:flex;gap:6px;flex-wrap:wrap"><span style="font-size:11px;font-weight:700;color:${E[0]};border:1px solid ${E[0]};border-radius:12px;padding:2px 9px">● ${E[1]}</span>${(v.fuentes_oficiales||[]).length?`<span style="font-size:11px;font-weight:700;color:#16865b;border:1px solid #16865b;border-radius:12px;padding:2px 9px">Fuente institucional: ${esc(v.fuentes_oficiales.join(', '))}</span>`:''}${v.titulares_distintos>1?`<span style="font-size:11px;color:var(--mute);border:1px solid var(--bd2);border-radius:12px;padding:2px 9px">${v.titulares_distintos} titulares distintos</span>`:''}</div>`
 +(v.primera_publicacion?`<p class="rd-note">Primera publicación detectada: <b>${esc(v.primera_publicacion.medio||'Medio')}</b> a las ${hora(v.primera_publicacion.en)}.</p>`:'')
 +((v.coincidencias||[]).length?`<p class="rd-note">Coinciden en: ${v.coincidencias.map(w=>`<span style="background:var(--soft);padding:2px 7px;border-radius:10px;margin:2px;display:inline-block">${esc(w)}</span>`).join('')}</p>`:'')
 +disc
 +((v.linea_tiempo||[]).length>1?`<details style="margin:6px 0"><summary style="cursor:pointer;font-weight:600">Línea de tiempo (${v.linea_tiempo.length})</summary>${v.linea_tiempo.map(x=>`<div style="padding:5px 0 5px 10px;border-left:2px solid var(--bd2);margin-left:4px"><small style="color:var(--mute)">${hora(x.en)} · ${esc(x.medio||'Medio')}</small><br>${esc(x.titulo)}</div>`).join('')}</details>`:'')
 +`<p class="rd-note" style="font-size:11px">${esc(v.aviso||'')}</p>`;
}
async function openCoverage(){
 closeDrawer();document.body.style.overflow='hidden';
 const box=document.getElementById('coverageBox');box.innerHTML='<h3>Comparador de coberturas</h3><p>Buscando publicaciones relacionadas de los últimos tres días…</p>';
 document.getElementById('coverageModal').classList.add('show');
 try{const r=await fetch(`${API}/coberturas?limit=500`,{cache:'no-store'});if(!r.ok)throw new Error('No se pudo consultar el comparador');const j=await r.json();const groups=j.coberturas||[];
 box.innerHTML=`<h3>Comparador de coberturas</h3><p>${j.noticias_analizadas||0} noticias analizadas. Las agrupaciones son automáticas por similitud de texto y tiempo; no significan que varias notas confirmen un hecho.</p>${groups.length?groups.map((g,i)=>`<article style="border:1px solid var(--bd2);border-radius:10px;padding:12px;margin:12px 0"><b>${esc(g.titular)}</b><small style="display:block;color:var(--mute);margin:5px 0">${g.cantidad_publicaciones} publicaciones · ${g.cantidad_medios} medios · ${esc(g.categoria)}</small>${verifHtml(g.verificacion)}${g.comparacion.map(n=>`<div style="padding:9px 0;border-top:1px solid var(--bd)"><small>${esc(n.fuente_nombre||'Medio')} · ${esc(timeAgo(n.publicado_en))}</small><p>${esc(n.titulo)}</p>${n.resumen?`<p class="rd-note">${esc(String(n.resumen).slice(0,220))}</p>`:''}<a href="${safeUrl(n.url)}" target="_blank" rel="noopener">Leer en el medio ↗</a></div>`).join('')}<p class="rd-note">${esc(g.nota)}</p></article>`).join(''):'<div class="srvmsg">Todavía no hay suficientes publicaciones similares para formar coberturas.</div>'}<div class="introw"><button class="pri" onclick="closeCoverage()">Cerrar</button></div>`;
 }catch(e){box.innerHTML=`<h3>Comparador de coberturas</h3><p>${esc(e.message)}</p><div class="introw"><button class="pri" onclick="closeCoverage()">Cerrar</button></div>`;}
}
function closeCoverage(){document.getElementById('coverageModal').classList.remove('show');document.body.style.overflow='';}
/* ── Histórico de indicadores: pantalla completa con gráfico ── */
const HIST_RANGOS=[['1M','1 mes',30],['3M','3 meses',90],['6M','6 meses',180],['1A','1 año',365],['MAX','Todo',99999]];
let IH={clave:'',etq:'',unidad:'',pts:[],rango:'1A',nota:'',aviso:''};
function ihFmt(v,u){const n=Number(v);if(!Number.isFinite(n))return '—';const d=Math.abs(n)>=1000?0:(u==='USD/galón'?3:2);return n.toLocaleString('es-EC',{minimumFractionDigits:d,maximumFractionDigits:d});}
function ihFecha(t,corta){return new Date(t).toLocaleDateString('es-EC',corta?{day:'numeric',month:'short'}:{day:'numeric',month:'short',year:'numeric',timeZone:'America/Guayaquil'});}
function ihCurva(p){ /* spline monótona: curvas suaves sin "rebotes" falsos entre datos */
  if(p.length<2)return '';if(p.length===2)return `M${p[0][0]},${p[0][1]}L${p[1][0]},${p[1][1]}`;
  const n=p.length,dx=[],m=[],t=[];for(let i=0;i<n-1;i++){dx.push(p[i+1][0]-p[i][0]);m.push((p[i+1][1]-p[i][1])/(dx[i]||1));}
  t.push(m[0]);for(let i=1;i<n-1;i++)t.push(m[i-1]*m[i]<=0?0:(m[i-1]+m[i])/2);t.push(m[n-2]);
  for(let i=0;i<n-1;i++){if(m[i]===0){t[i]=0;t[i+1]=0;continue;}const a=t[i]/m[i],b=t[i+1]/m[i],s=a*a+b*b;if(s>9){const k=3/Math.sqrt(s);t[i]=k*a*m[i];t[i+1]=k*b*m[i];}}
  let d=`M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for(let i=0;i<n-1;i++){const h=dx[i]/3;d+=`C${(p[i][0]+h).toFixed(1)},${(p[i][1]+t[i]*h).toFixed(1)} ${(p[i+1][0]-h).toFixed(1)},${(p[i+1][1]-t[i+1]*h).toFixed(1)} ${p[i+1][0].toFixed(1)},${p[i+1][1].toFixed(1)}`;}
  return d;
}
function ihEje(t,largo){return new Date(t).toLocaleDateString('es-EC',largo?{month:'short',year:'numeric',timeZone:'America/Guayaquil'}:{day:'numeric',month:'short',timeZone:'America/Guayaquil'});}
function ihTicks(min,max,n){const span=max-min||1,raw=span/n,mag=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/mag,paso=(f<1.5?1:f<3?2:f<7?5:10)*mag;const a=Math.floor(min/paso)*paso,out=[];for(let v=a;v<=max+paso*.5;v+=paso)out.push(+v.toFixed(6));return out;}
function ihSerie(){const r=HIST_RANGOS.find(x=>x[0]===IH.rango)||HIST_RANGOS[3],desde=Date.now()-r[2]*864e5;let s=IH.pts.filter(x=>Date.parse(x.registrado_en)>=desde);if(s.length<2&&IH.pts.length>=2)s=IH.pts.slice(-Math.min(IH.pts.length,30));return s;}
function ihDibujar(){
  const box=document.getElementById('ihChart'),stats=document.getElementById('ihStats'),tab=document.getElementById('ihTabla');if(!box)return;
  const s=ihSerie().map(x=>({t:Date.parse(x.registrado_en),v:Number(x.valor),f:x.fuente})).filter(x=>Number.isFinite(x.t)&&Number.isFinite(x.v));
  document.querySelectorAll('#ihRangos button').forEach(b=>b.classList.toggle('on',b.dataset.r===IH.rango));
  if(!s.length){box.innerHTML='<div class="ih-empty"><b>Aún no hay registros de este indicador.</b><br>EcuaNews guarda un punto en cada verificación automática (diaria), así que la curva aparecerá en cuanto se acumulen datos reales. No se inventan valores.</div>';stats.innerHTML='';tab.innerHTML='';return;}
  const vals=s.map(x=>x.v),min=Math.min(...vals),max=Math.max(...vals),prom=vals.reduce((a,b)=>a+b,0)/vals.length,ini=s[0].v,fin=s.at(-1).v,dv=fin-ini,dp=ini?dv/ini*100:0;
  const cls=dv>0?'up':dv<0?'down':'flat',flecha=dv>0?'▲':dv<0?'▼':'■';
  stats.innerHTML=[['Último valor',ihFmt(fin,IH.unidad)+' <small>'+esc(IH.unidad)+'</small>',''],['Variación',`${flecha} ${ihFmt(Math.abs(dv),IH.unidad)} (${dp>=0?'+':'−'}${Math.abs(dp).toFixed(2)} %)`,cls],['Máximo',ihFmt(max,IH.unidad),''],['Mínimo',ihFmt(min,IH.unidad),''],['Promedio',ihFmt(prom,IH.unidad),'']].map(x=>`<div class="ih-st ${x[2]}"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('');
  const W=Math.max(320,Math.min(1100,box.clientWidth||800)),H=Math.max(240,Math.min(420,Math.round(W*.42))),M={l:58,r:18,t:16,b:34};
  const pad=(max-min)*.12||Math.abs(max)*.05||1,y0=min-pad,y1=max+pad,t0=s[0].t,t1=s.at(-1).t||t0+1;
  const X=t=>M.l+(s.length===1?(W-M.l-M.r)/2:(t-t0)/((t1-t0)||1)*(W-M.l-M.r)),Y=v=>H-M.b-(v-y0)/(y1-y0)*(H-M.t-M.b);
  const P=s.map(x=>[X(x.t),Y(x.v)]),ticks=ihTicks(y0,y1,5).filter(v=>v>=y0&&v<=y1),nx=Math.min(6,Math.max(2,Math.floor(W/130)));
  const color=dv<0?'var(--red)':'var(--grn)';
  let g='';ticks.forEach(v=>{g+=`<line x1="${M.l}" x2="${W-M.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="ih-grid"/><text x="${M.l-8}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end" class="ih-ax">${esc(ihFmt(v,IH.unidad))}</text>`;});
  if(s.length>1)for(let i=0;i<nx;i++){const t=t0+(t1-t0)*i/(nx-1);g+=`<text x="${X(t).toFixed(1)}" y="${H-10}" text-anchor="${i===0?'start':i===nx-1?'end':'middle'}" class="ih-ax">${esc(ihEje(t,(t1-t0)>400*864e5))}</text>`;}
  const linea=ihCurva(P),area=P.length>1?`${linea}L${P.at(-1)[0].toFixed(1)},${H-M.b}L${P[0][0].toFixed(1)},${H-M.b}Z`:'';
  const puntos=s.length<=60?P.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="${color}" class="ih-dot"/>`).join(''):'';
  box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" id="ihSvg" role="img" aria-label="Evolución de ${esc(IH.etq)}" style="width:100%;height:${H}px;display:block;touch-action:pan-y">
   <defs><linearGradient id="ihGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".38"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>${g}
   ${area?`<path d="${area}" fill="url(#ihGrad)"/>`:''}${linea?`<path d="${linea}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" class="ih-line"/>`:''}${puntos}
   <line id="ihCur" y1="${M.t}" y2="${H-M.b}" class="ih-cur" style="display:none"/><circle id="ihCurDot" r="6" fill="${color}" stroke="var(--mid)" stroke-width="2.5" style="display:none"/></svg><div id="ihTip" class="ih-tip" style="display:none"></div>`;
  const svg=document.getElementById('ihSvg'),tip=document.getElementById('ihTip'),cur=document.getElementById('ihCur'),dot=document.getElementById('ihCurDot');
  const mover=ev=>{const r=svg.getBoundingClientRect(),cx=((ev.touches?ev.touches[0].clientX:ev.clientX)-r.left)*(W/r.width);let k=0,dm=1e9;P.forEach((p,i)=>{const d=Math.abs(p[0]-cx);if(d<dm){dm=d;k=i;}});const p=P[k],x=s[k];
    cur.setAttribute('x1',p[0]);cur.setAttribute('x2',p[0]);cur.style.display='';dot.setAttribute('cx',p[0]);dot.setAttribute('cy',p[1]);dot.style.display='';
    tip.innerHTML=`<b>${esc(ihFmt(x.v,IH.unidad))} ${esc(IH.unidad)}</b><span>${esc(ihFecha(x.t))}</span>${x.f?`<small>${esc(x.f)}</small>`:''}`;tip.style.display='block';
    const px=p[0]/W*r.width,tw=tip.offsetWidth;tip.style.left=Math.max(4,Math.min(r.width-tw-4,px-tw/2))+'px';tip.style.top=Math.max(0,p[1]/H*r.height-tip.offsetHeight-14)+'px';};
  const salir=()=>{tip.style.display='none';cur.style.display='none';dot.style.display='none';};
  svg.addEventListener('mousemove',mover);svg.addEventListener('mouseleave',salir);svg.addEventListener('touchstart',mover,{passive:true});svg.addEventListener('touchmove',mover,{passive:true});svg.addEventListener('touchend',salir);
  tab.innerHTML=`<h4>Últimos registros</h4><div class="ih-rows">${s.slice(-10).reverse().map(x=>`<div><span>${esc(ihFecha(x.t))}</span><b>${esc(ihFmt(x.v,IH.unidad))} ${esc(IH.unidad)}</b><small>${esc(x.f||'')}</small></div>`).join('')}</div>${ihMensual()}`;
}

function ihMensual(){
  const por=new Map();for(const x of IH.pts){const v=Number(x.valor),t=Date.parse(x.registrado_en);if(!Number.isFinite(v)||!Number.isFinite(t))continue;const k=new Date(t).toISOString().slice(0,7);if(!por.has(k))por.set(k,[]);por.get(k).push(v);}
  const filas=[...por].sort((a,b)=>a[0]<b[0]?-1:1).map(([k,a])=>({k,prom:a.reduce((p,c)=>p+c,0)/a.length,n:a.length}));
  if(filas.length<2)return '';
  const nom=k=>{const[y,m]=k.split('-');return new Date(Date.UTC(+y,+m-1,15)).toLocaleDateString('es-EC',{month:'long',year:'numeric',timeZone:'UTC'});};
  return `<h4>Comparación mensual (promedio)</h4><div class="ih-rows">${filas.slice(-12).reverse().map((f,i,arr)=>{const prev=arr[i+1];const d=prev?(f.prom-prev.prom):null,p=prev&&prev.prom?d/prev.prom*100:null;return `<div><span style="text-transform:capitalize">${esc(nom(f.k))}</span><b>${esc(ihFmt(f.prom,IH.unidad))} ${esc(IH.unidad)}</b><small style="color:${d>0?'var(--red)':d<0?'var(--grn)':'var(--mute)'}">${d===null?'':(d>0?'▲ +':d<0?'▼ −':'■ ')+Math.abs(p).toFixed(2)+' %'}</small></div>`;}).join('')}</div>`;
}
function cerrarHistorialIndicador(){const m=document.getElementById('ihModal');if(m)m.classList.remove('show');}
window.addEventListener('resize',()=>{if(document.getElementById('ihModal')?.classList.contains('show'))ihDibujar();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')cerrarHistorialIndicador();});
async function verHistorialIndicador(clave){
  const m=document.getElementById('ihModal'),cab=document.getElementById('ihTitulo'),cuerpo=document.getElementById('ihCuerpo');if(!m)return;
  const etq=({riesgo_pais:'Riesgo país',gasolina_extra:'Gasolina Extra',gasolina_ecopais:'Gasolina Ecopaís',gasolina_super:'Gasolina Súper (referencial)',diesel:'Diésel Premium',sbu:'Salario básico unificado',canasta_basica:'Canasta familiar básica',petroleo_wti:'Petróleo WTI',inflacion:'Inflación anual'})[clave]||clave;
  IH={clave,etq,unidad:'',pts:[],rango:'1A',nota:'',aviso:''};cab.textContent='Evolución · '+etq;m.classList.add('show');
  cuerpo.innerHTML='<div class="ih-empty">Consultando registros históricos…</div>';
  try{
    const r=await fetch(`${API}/indicadores/historial?clave=${encodeURIComponent(clave)}&dias=1825`,{cache:'no-store'});
    const txt=await r.text();let j=null;try{j=JSON.parse(txt);}catch(_){}
    if(!j)throw new Error('El servidor respondió algo que no es JSON (probablemente el backend publicado aún no incluye el histórico). Despliega la versión 3.3.1 del backend en Render y vuelve a intentarlo.');
    if(!r.ok||!j.ok)throw new Error(j.error||'Histórico no disponible');
    IH.pts=j.puntos||[];IH.unidad=j.unidad||'';IH.etq=j.etiqueta||etq;IH.nota=j.nota||'';IH.aviso=j.aviso||'';cab.textContent='Evolución · '+IH.etq;
    cuerpo.innerHTML=`<div class="ih-rangos" id="ihRangos">${HIST_RANGOS.map(x=>`<button data-r="${x[0]}" onclick="IH.rango='${x[0]}';ihDibujar()">${x[1]}</button>`).join('')}</div><div class="ih-stats" id="ihStats"></div><div class="ih-chart" id="ihChart"></div><p class="ih-nota">${esc(IH.nota)}${IH.aviso?' · '+esc(IH.aviso):''}${IH.pts.length===1?' · Solo hay 1 registro: la curva se irá formando con cada verificación.':''}</p><div id="ihTabla" class="ih-tabla"></div>`;
    ihDibujar();
  }catch(e){cuerpo.innerHTML=`<div class="ih-empty"><b>No se pudo cargar el histórico</b><br>${esc(e.message)}<div style="margin-top:12px"><button class="srvbtn" onclick="verHistorialIndicador('${esc(clave)}')">Reintentar</button></div></div>`;}
}

const SRV_TABS=[['mapa','Mapa'],['deportes','Deportes en vivo'],['emerg','Emergencias'],['indicadores','Indicadores'],['mercados','Mercados'],['tasas','Tasas de interés'],['econ','Monedas'],['clima','Clima']];
let SRV_TAB='mapa',SRV_TIMER=null,SRV_ALL=true;
function openSrv(t){closeDrawer();SRV_TAB=t||SRV_TAB;document.getElementById('srvModal').classList.add('show');document.body.style.overflow='hidden';renderSrv();}
function closeSrv(){clearInterval(SRV_TIMER);const m=document.getElementById('srvModal');if(m)m.classList.remove('show');document.body.style.overflow='';}
function srvTab(t){SRV_TAB=t;renderSrv();}
/* Cada sección recibe un contenedor nuevo: si una anterior termina de cargar tarde, escribe en el viejo (ya retirado) y no pisa la actual */
function srvCuerpoNuevo(){const v=document.getElementById('srvBody'),n=v.cloneNode(false);v.replaceWith(n);return n;}
/* Menú izquierdo (celular): mapa · deportes · emergencias · indicadores · monedas · clima */
const esMovil=()=>window.matchMedia('(max-width:760px)').matches;
function srvEntrada(){if(esMovil())openSrvDrawer();else openSrv();}
function openSrvDrawer(){
  const modalAbierto=document.getElementById('srvModal').classList.contains('show');
  document.getElementById('srvDrawerList').innerHTML=SRV_TABS.map(t=>{const i=SRV_INFO[t[0]],on=modalAbierto&&t[0]===SRV_TAB;return `<button class="srvmi ${on?'on':''}" onclick="srvDrawerGo('${t[0]}')"><span class="mi-i" aria-hidden="true">${i[0]}</span><span><b>${i[1]}</b><small>${i[2]}</small></span></button>`;}).join('');
  closeDrawer();
  document.getElementById('srvDrawer').classList.add('open');document.getElementById('srvDrawer').setAttribute('aria-hidden','false');
  document.getElementById('srvDrawerOv').classList.add('show');
}
function closeSrvDrawer(){
  const d=document.getElementById('srvDrawer');if(!d)return;
  d.classList.remove('open');d.setAttribute('aria-hidden','true');document.getElementById('srvDrawerOv').classList.remove('show');
}
function srvDrawerGo(t){
  closeSrvDrawer();
  if(document.getElementById('srvModal').classList.contains('show'))srvTab(t);else openSrv(t);
}
const SRV_INFO={mapa:['🗺️','Mapa','Noticias por provincia'],deportes:['⚽','Deportes en vivo','Marcadores y resultados'],emerg:['🚨','Emergencias','Sismos y avisos por nivel'],indicadores:['📊','Indicadores','Economía de Ecuador'],mercados:['💹','Mercados','Cripto, metales y bolsa'],tasas:['🏦','Tasas de interés','Hipoteca, ahorro y plazo fijo'],econ:['💱','Monedas','Dólar y tipos de cambio'],clima:['⛅','Clima','Pronóstico de 7 días']};
function srvMenu(force){
  const m=document.getElementById('srvMenu'),h=document.getElementById('srvHam');if(!m)return;
  const abrir=typeof force==='boolean'?force:!m.classList.contains('open');
  m.classList.toggle('open',abrir);if(h)h.setAttribute('aria-expanded',String(abrir));
}
async function renderSrv(){
  clearInterval(SRV_TIMER);
  document.getElementById('srvHead').innerHTML=`<button class="srvham" id="srvHam" onclick="openSrvDrawer()" aria-label="Menú de servicios" aria-controls="srvDrawer"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button><h2>Servicios<span class="srvcur"> · ${SRV_INFO[SRV_TAB][1]}</span></h2><div class="srvtabs" role="tablist">${SRV_TABS.map(t=>`<button role="tab" aria-selected="${t[0]===SRV_TAB}" class="${t[0]===SRV_TAB?'on':''}" onclick="srvTab('${t[0]}')">${t[1]}</button>`).join('')}</div><button class="rd-x" onclick="closeSrv()" aria-label="Cerrar"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  document.getElementById('srvMenu').innerHTML=SRV_TABS.map(t=>{const i=SRV_INFO[t[0]];return `<button class="srvmi ${t[0]===SRV_TAB?'on':''}" onclick="srvTab('${t[0]}')"><span class="mi-i" aria-hidden="true">${i[0]}</span><span><b>${i[1]}</b><small>${i[2]}</small></span></button>`;}).join('');
  srvMenu(false);
  const b=srvCuerpoNuevo();b.innerHTML='<div class="srvmsg">Cargando…</div>';
  const fn={mapa:srvMapa,deportes:srvDeportes,emerg:srvEmerg,indicadores:srvIndicadores,mercados:srvMercados,tasas:srvTasas,econ:srvEcon,clima:srvClima}[SRV_TAB],tab=SRV_TAB;
  try{await fn(b);}catch(e){if(SRV_TAB===tab)b.innerHTML='<div class="srvmsg">No se pudo cargar esta sección. Intenta de nuevo en un momento.</div>';}
}
const fhora=iso=>{try{return new Date(iso).toLocaleString('es-EC',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});}catch(e){return '';}};
const fnum=(v,d)=>(+v).toLocaleString('es-EC',{minimumFractionDigits:d,maximumFractionDigits:d});

/* ── Mapa: límites provinciales reales (Natural Earth, dominio público) ── */
const MAPA_EC={"vb":[860,720],"gal":{"x":4.7,"y":19.3,"w":194.5,"h":229.8},"p":[{"n":"Esmeraldas","d":"M458.7,30.1L464.9,34.4L476.0,47.8L478.4,48.5L482.5,48.1L483.1,51.2L485.9,55.2L489.0,54.2L495.5,56.1L493.7,57.8L493.9,65.2L490.0,73.5L489.6,79.5L490.8,83.3L499.3,89.2L499.4,95.1L498.4,97.9L491.8,101.0L496.9,113.0L501.2,119.2L501.0,122.1L498.6,123.8L493.5,123.8L489.1,126.7L479.9,138.1L475.7,141.6L470.2,138.5L458.0,135.9L455.5,136.4L451.0,140.1L449.9,143.1L446.6,146.1L442.1,152.7L439.6,152.7L436.5,149.8L425.5,147.4L417.5,147.6L403.8,156.4L408.9,162.6L401.9,177.0L400.5,178.4L393.5,180.8L394.6,183.5L396.6,184.3L395.3,186.0L389.0,183.4L378.2,182.2L376.2,178.9L375.8,176.0L381.1,168.5L378.4,167.7L375.2,164.6L372.5,165.5L371.5,162.3L369.1,162.9L367.0,161.1L372.3,153.5L366.0,148.9L365.9,147.0L367.7,144.3L365.4,141.8L361.7,142.0L355.2,146.9L347.3,147.3L345.7,151.2L343.2,153.4L339.8,152.8L338.5,150.9L335.8,144.5L336.5,141.0L331.2,132.6L331.2,128.1L333.8,124.3L334.0,122.1L331.9,115.1L329.5,113.1L326.3,112.3L324.7,109.4L324.3,103.2L325.5,98.8L327.8,95.1L330.9,92.6L334.2,93.7L337.7,93.4L341.3,91.0L350.2,88.7L357.5,84.0L360.4,80.5L369.1,77.3L371.9,75.4L372.5,77.4L370.4,84.0L376.2,92.0L374.5,87.3L372.7,85.5L374.3,77.2L376.2,76.2L380.7,77.5L385.7,74.7L392.8,68.1L395.1,67.6L402.5,68.1L412.2,66.0L414.7,67.3L423.3,65.3L425.3,64.2L433.2,53.7L434.7,52.9L439.4,55.5L440.7,57.7L441.6,63.2L444.7,60.6L445.5,54.0L448.2,50.2L449.2,51.5L451.1,50.9L454.2,45.4L460.4,46.6L459.6,45.1L453.9,43.7L453.1,42.2L458.4,35.7L458.7,30.1ZM451.1,36.5L451.3,47.2L449.9,50.0L447.4,48.8L445.3,50.9L441.6,47.6L441.2,45.6L451.1,36.5Z","x":417.0,"y":108.2},{"n":"Carchi","d":"M495.5,56.1L509.1,69.9L519.5,73.7L533.1,84.0L537.6,86.2L545.0,86.4L552.2,89.1L554.3,88.9L555.9,93.4L561.7,95.8L576.9,92.2L580.1,94.7L580.7,102.2L583.0,105.5L589.9,110.3L593.7,111.8L596.8,111.4L590.9,115.2L580.4,113.7L580.1,116.0L582.5,119.3L576.6,124.4L569.4,133.7L567.9,136.4L567.6,141.8L565.3,144.5L559.7,139.9L545.7,131.5L532.0,127.7L530.3,124.3L530.2,118.4L528.0,112.4L518.6,99.3L507.9,91.2L500.7,89.9L490.8,83.3L489.6,79.5L490.0,73.5L493.9,65.2L493.7,57.8L495.5,56.1Z","x":541.4,"y":102.6},{"n":"Sucumbíos","d":"M597.3,111.3L601.6,112.4L605.1,135.2L606.2,137.9L609.0,140.0L629.0,145.7L638.4,143.2L642.0,144.1L646.1,148.7L656.4,150.6L663.1,155.5L672.0,154.5L678.6,156.3L678.4,152.1L679.7,151.6L689.9,153.6L696.4,158.1L700.6,156.5L711.1,155.3L712.9,154.0L711.8,147.1L712.0,138.6L717.4,138.0L720.6,134.4L724.2,132.3L732.3,138.0L741.4,139.1L743.2,143.8L750.1,142.6L758.6,154.3L760.8,159.3L774.9,170.2L781.6,173.1L792.8,171.8L794.9,172.5L797.9,175.5L811.9,184.9L831.0,192.0L826.0,195.9L818.5,196.1L815.7,197.9L812.9,197.7L804.1,193.4L800.8,193.5L795.3,191.9L793.8,192.5L793.2,194.3L795.7,199.7L800.0,199.9L809.8,206.8L813.2,218.6L818.2,227.2L821.3,229.8L824.3,230.2L830.2,236.2L832.2,235.9L833.8,239.8L833.7,247.2L831.1,248.3L830.3,245.7L827.6,246.1L820.6,243.9L818.4,240.1L803.8,237.7L801.9,236.0L800.4,232.7L799.0,233.2L797.8,231.4L792.0,228.5L787.3,229.5L782.2,225.1L773.4,226.6L767.6,224.2L761.2,225.2L761.9,236.5L763.1,239.0L762.3,239.7L756.3,238.8L747.6,233.4L745.0,227.2L735.1,226.5L726.9,227.3L719.4,230.1L712.7,234.3L710.9,231.7L705.0,231.5L703.0,230.5L697.5,226.3L695.3,223.3L690.5,225.4L687.9,221.9L680.8,216.7L675.2,207.3L659.4,189.0L656.5,187.6L652.1,188.7L647.9,191.2L643.0,191.5L635.3,189.5L630.0,190.3L620.9,185.7L616.6,190.1L614.0,194.6L611.5,195.6L603.9,193.9L604.1,187.1L601.9,183.2L596.9,186.7L594.1,187.2L588.9,191.3L583.5,189.3L571.1,188.6L569.0,185.7L568.3,181.1L569.0,179.1L562.0,177.0L560.0,173.0L548.9,168.2L551.5,163.8L555.1,159.9L558.5,158.0L563.0,152.5L561.2,150.0L567.6,141.8L568.5,135.1L576.6,124.4L582.5,119.3L580.1,116.0L580.4,113.7L590.9,115.2L597.3,111.3Z","x":694.3,"y":181.3},{"n":"Orellana","d":"M832.8,248.2L829.9,250.9L830.5,254.9L829.6,259.2L834.2,275.0L834.3,278.8L836.9,282.6L824.1,283.1L818.1,276.8L817.4,277.8L801.9,338.5L799.8,343.1L797.5,337.8L788.2,334.0L786.9,332.5L785.4,333.6L782.3,328.3L773.3,326.1L772.1,323.3L768.3,321.8L768.5,320.2L766.9,320.3L766.3,322.2L761.0,321.9L757.0,320.2L755.2,318.3L751.0,316.9L749.8,317.4L749.1,314.7L747.6,315.4L744.6,314.4L741.9,314.5L739.4,316.5L733.0,315.6L731.3,316.4L730.0,315.4L725.9,318.4L725.3,317.3L718.1,315.5L717.7,313.3L713.8,312.3L709.1,313.0L708.6,311.6L707.1,312.1L702.1,305.5L701.2,301.7L701.7,294.6L698.5,291.2L693.3,290.6L688.7,291.8L685.9,293.9L675.9,296.0L670.6,295.2L668.0,297.9L666.5,302.2L644.8,295.6L642.9,289.9L646.3,284.5L644.3,281.9L647.0,277.9L638.8,275.7L631.1,271.1L630.1,268.5L632.2,263.4L638.3,257.4L638.7,256.2L637.7,255.1L633.4,256.6L628.7,261.0L624.0,268.3L598.3,280.0L591.3,280.2L590.0,278.5L592.8,275.0L595.3,269.1L594.8,262.7L598.4,255.7L598.6,253.3L597.2,249.6L595.0,248.0L590.3,241.3L585.5,238.0L586.2,236.3L591.3,232.8L591.6,229.8L592.8,228.8L603.7,234.1L608.3,233.7L613.3,225.4L616.2,225.3L616.8,221.4L622.1,218.6L624.0,211.7L623.1,209.8L623.5,206.6L619.5,200.7L620.4,194.3L619.3,186.9L620.9,185.7L630.0,190.3L635.3,189.5L643.0,191.5L647.9,191.2L653.7,188.1L657.9,188.1L675.2,207.3L680.8,216.7L687.9,221.9L690.5,225.4L695.3,223.3L697.5,226.3L703.0,230.5L705.0,231.5L710.9,231.7L712.7,234.3L719.4,230.1L726.9,227.3L735.1,226.5L745.0,227.2L747.6,233.4L756.3,238.8L762.3,239.7L763.1,239.0L761.9,236.5L761.2,225.2L767.6,224.2L773.4,226.6L782.2,225.1L787.3,229.5L792.0,228.5L797.8,231.4L799.0,233.2L800.4,232.7L801.9,236.0L803.8,237.7L818.4,240.1L820.6,243.9L827.6,246.1L830.3,245.7L830.8,248.1L832.8,248.2Z","x":715.1,"y":262.4},{"n":"Pastaza","d":"M799.8,343.1L792.3,350.5L746.2,404.3L690.1,447.2L685.4,450.0L683.9,449.7L679.5,451.3L668.5,446.4L659.3,447.5L655.1,446.2L649.0,440.9L647.1,435.9L637.8,423.7L634.5,422.6L610.4,407.0L576.1,393.1L571.7,385.6L565.5,383.8L562.7,381.6L562.1,376.9L560.0,372.9L559.6,369.1L557.4,365.1L554.8,355.9L551.2,354.6L544.8,355.9L542.5,352.2L537.5,338.9L532.2,333.7L527.6,332.7L530.2,330.3L533.5,323.3L533.5,310.2L538.9,310.6L551.8,309.3L556.5,310.6L558.1,308.2L563.5,309.0L577.7,301.7L593.3,300.0L604.0,294.9L611.6,294.1L621.5,291.0L626.2,288.3L645.3,286.8L642.9,289.9L644.8,295.6L654.5,298.1L664.6,302.3L666.5,302.2L668.0,297.9L670.6,295.2L675.9,296.0L685.9,293.9L688.7,291.8L693.3,290.6L698.5,291.2L701.7,294.6L701.2,301.7L702.1,305.5L707.1,312.1L708.6,311.6L709.1,313.0L713.8,312.3L717.7,313.3L718.1,315.5L725.3,317.3L725.9,318.4L730.0,315.4L731.3,316.4L733.0,315.6L739.4,316.5L741.9,314.5L744.6,314.4L747.6,315.4L749.1,314.7L749.8,317.4L751.0,316.9L755.2,318.3L757.0,320.2L761.0,321.9L766.3,322.2L766.9,320.3L768.5,320.2L768.3,321.8L772.1,323.3L773.3,326.1L782.3,328.3L785.4,333.6L786.9,332.5L788.2,334.0L797.5,337.8L799.8,343.1Z","x":662.5,"y":360.0},{"n":"Morona Santiago","d":"M685.4,450.0L559.6,494.7L551.9,501.5L541.3,515.7L534.7,521.5L530.2,529.6L525.1,533.9L525.1,536.2L529.3,540.8L529.5,543.7L528.6,545.9L522.0,549.0L518.7,538.8L510.7,536.1L508.9,536.7L507.8,538.6L508.4,542.5L506.3,551.3L478.0,552.4L473.9,556.6L459.4,553.2L455.0,548.0L454.0,543.0L454.5,540.9L456.9,538.0L456.6,536.6L447.2,529.6L447.3,526.0L462.4,513.6L469.9,510.3L475.2,505.3L476.6,501.5L476.9,496.6L485.9,478.9L482.9,473.3L486.3,466.4L488.2,464.4L499.9,458.5L501.5,456.6L500.8,453.9L496.2,450.4L492.2,452.2L490.5,456.1L488.0,455.1L488.1,449.9L490.3,449.8L494.3,443.9L495.2,430.7L493.0,428.4L485.0,424.6L484.9,423.5L488.6,420.9L490.1,416.0L493.5,412.9L492.5,407.0L493.2,404.1L498.9,398.6L497.1,391.5L494.8,389.2L494.3,387.1L502.1,375.5L501.1,369.8L498.7,365.1L498.8,359.9L502.8,354.9L508.0,351.0L508.6,348.9L507.6,342.6L510.4,338.7L513.6,336.6L522.8,336.4L527.6,332.7L532.2,333.7L538.4,340.4L542.5,352.2L544.8,355.9L551.2,354.6L554.8,355.9L563.7,382.9L571.7,385.6L576.1,393.1L610.4,407.0L634.5,422.6L637.8,423.7L647.1,435.9L649.0,440.9L651.5,443.9L655.1,446.2L659.3,447.5L668.5,446.4L679.5,451.3L683.9,449.7L685.4,450.0Z","x":543.9,"y":449.2},{"n":"Zamora Chinchipe","d":"M506.3,551.3L503.5,558.2L503.7,567.1L501.0,568.1L502.3,576.8L501.7,578.8L496.4,582.9L495.3,585.0L493.5,595.5L486.7,598.6L485.2,611.3L478.8,624.6L476.9,631.3L474.1,635.1L475.1,642.9L478.8,646.4L475.4,652.6L475.1,658.6L474.2,660.3L456.2,669.2L451.4,673.6L448.2,679.2L448.3,682.1L451.2,689.3L450.1,691.4L442.8,692.5L439.8,701.6L434.0,706.9L429.8,703.7L426.0,704.0L418.8,702.0L408.9,701.7L404.9,695.7L401.1,693.7L399.2,689.7L393.4,685.8L392.4,681.6L397.8,676.3L405.9,664.6L407.1,661.9L407.3,654.7L410.1,651.4L412.8,650.9L419.2,653.6L421.0,651.5L424.4,650.1L428.8,643.6L430.0,622.4L428.1,618.8L424.5,615.3L426.5,604.1L426.1,595.2L428.2,588.5L427.7,585.7L423.4,579.6L420.4,572.5L421.4,571.0L424.7,570.3L425.6,566.8L430.0,562.5L433.9,560.8L435.5,553.7L434.9,548.7L435.9,545.6L434.3,541.0L435.0,539.0L437.3,536.3L447.2,529.6L456.6,536.6L456.9,538.0L454.5,540.9L454.0,543.0L455.0,548.0L459.4,553.2L473.9,556.6L478.0,552.4L506.3,551.3Z","x":449.9,"y":618.1},{"n":"Loja","d":"M301.6,602.4L303.8,601.3L308.5,594.8L316.7,591.1L318.4,588.2L334.3,586.3L342.6,582.9L350.6,582.3L356.1,583.6L362.9,583.2L366.7,581.9L370.5,577.8L377.1,574.7L382.0,579.2L387.3,578.8L393.9,580.3L397.1,579.1L399.1,576.1L398.5,571.5L401.1,568.6L402.3,564.3L400.9,560.9L395.8,557.6L390.9,562.1L389.7,561.7L391.6,549.5L396.4,542.9L392.8,539.4L392.1,535.8L392.7,530.2L398.2,531.7L407.4,532.2L409.2,534.8L409.3,540.3L411.2,543.0L415.9,544.1L421.3,542.2L427.0,552.2L428.1,559.9L430.0,562.5L425.6,566.8L424.7,570.3L421.4,571.0L420.4,572.5L423.4,579.6L427.7,585.7L428.2,588.5L426.1,595.2L426.5,604.1L424.5,615.3L428.1,618.8L430.0,622.4L428.8,643.6L424.4,650.1L421.0,651.5L419.2,653.6L412.8,650.9L410.1,651.4L407.3,654.7L407.1,661.9L405.9,664.6L397.8,676.3L392.4,681.6L389.6,676.3L388.4,670.1L385.3,665.6L385.4,663.4L387.8,659.1L387.5,656.6L382.2,655.0L374.6,648.3L371.7,646.8L367.9,647.3L364.2,649.5L357.2,651.6L353.3,651.0L345.8,642.6L337.6,641.6L332.7,638.5L327.4,633.2L321.7,631.6L321.0,630.5L314.2,632.1L308.9,641.4L295.5,650.8L292.9,650.9L286.4,647.6L284.1,644.1L284.5,642.3L299.5,621.6L290.1,623.5L286.4,623.1L284.2,618.5L284.6,614.5L281.8,609.5L282.0,607.5L285.2,600.6L288.7,598.9L293.0,598.9L301.6,602.4Z","x":370.9,"y":610.7},{"n":"El Oro","d":"M318.4,588.2L315.9,585.8L315.5,582.0L312.0,574.4L313.0,572.1L312.1,567.2L313.0,562.1L312.1,557.9L309.5,556.4L310.5,549.7L309.6,548.0L307.2,546.7L307.9,540.5L300.0,537.1L299.9,534.5L301.3,533.6L303.5,529.4L302.1,533.1L302.7,535.2L304.0,534.3L305.7,529.4L308.5,532.3L317.6,530.1L321.5,530.1L324.4,526.9L329.5,517.2L331.8,517.6L331.6,525.1L332.7,524.5L334.8,521.1L340.7,516.5L342.7,507.9L346.7,500.5L355.6,501.0L360.9,502.5L373.7,509.3L377.7,512.7L378.3,517.2L374.4,526.3L371.2,528.0L370.6,529.3L376.2,530.4L387.4,528.6L392.7,530.2L392.1,535.8L392.8,539.4L396.4,542.9L391.6,549.5L389.5,560.7L390.2,562.5L395.8,557.6L401.6,561.7L402.1,566.0L398.5,571.5L399.1,576.1L398.0,578.2L393.9,580.3L387.3,578.8L382.0,579.2L377.1,574.7L370.5,577.8L366.7,581.9L362.9,583.2L356.1,583.6L350.6,582.3L342.6,582.9L334.3,586.3L318.4,588.2Z","x":351.9,"y":548.8},{"n":"Guayas","d":"M329.5,460.3L334.2,460.5L341.4,464.9L346.0,466.1L345.5,467.6L343.3,469.9L338.1,472.2L336.3,474.5L328.9,487.8L325.8,490.1L325.9,492.5L322.0,497.9L318.2,497.6L314.4,499.3L307.8,497.7L307.2,495.4L308.2,479.0L313.6,466.9L329.5,460.3ZM346.7,500.5L348.9,496.3L347.8,494.5L348.2,492.1L353.1,475.5L356.6,468.6L359.2,460.0L364.5,453.1L363.9,445.9L362.5,442.2L357.8,441.3L352.6,430.3L351.8,416.5L352.6,412.8L349.5,407.6L351.1,403.4L350.3,402.1L354.8,399.1L356.1,395.5L359.6,393.5L360.4,391.3L353.5,395.3L353.1,398.1L348.9,398.7L347.1,402.9L346.1,410.2L346.7,413.2L349.9,418.8L350.1,421.9L348.5,442.4L346.7,447.8L342.8,451.7L335.9,454.6L334.2,452.7L331.2,452.6L329.1,451.4L328.5,449.6L333.1,445.9L335.6,441.2L338.4,440.9L341.7,443.1L343.1,441.6L342.4,439.4L342.0,441.6L338.1,438.7L332.1,440.5L332.0,436.7L334.8,428.4L338.1,427.2L341.0,423.0L337.5,425.1L334.4,425.0L332.3,427.1L327.8,438.8L317.4,452.4L314.0,453.8L311.4,456.8L307.4,454.3L306.4,455.1L306.4,458.9L309.7,462.1L310.1,464.2L310.0,466.5L308.9,467.4L306.5,467.1L302.1,465.4L294.1,458.9L290.6,458.2L286.6,455.6L278.8,446.4L292.6,434.5L301.6,432.3L306.7,429.4L311.4,422.2L313.1,411.6L313.3,402.3L309.2,396.1L305.5,392.6L299.3,388.8L291.0,386.8L285.5,383.5L282.5,378.6L281.6,374.0L289.8,373.5L291.1,368.7L294.2,364.1L298.7,361.1L301.2,357.9L302.1,357.5L304.3,359.0L306.9,357.4L312.5,357.2L312.0,350.7L307.6,348.2L306.0,345.4L312.4,344.5L316.0,342.1L316.5,340.4L314.6,336.2L315.6,331.0L322.0,327.5L322.7,320.8L331.2,314.3L337.5,298.2L338.5,298.0L338.4,300.3L342.3,300.8L345.8,299.4L351.2,295.0L356.3,288.2L357.3,284.0L359.4,282.4L360.9,278.9L366.0,272.3L384.5,268.7L386.5,271.1L384.3,279.1L384.8,281.5L381.8,284.4L379.8,291.1L376.2,292.6L372.3,297.3L370.0,297.8L368.7,301.1L366.5,302.0L365.8,304.2L363.2,305.2L362.2,310.4L356.3,321.5L351.8,327.7L350.1,332.4L349.3,340.2L350.9,346.0L350.0,349.8L350.5,352.3L361.1,358.9L372.5,380.9L378.5,380.9L385.8,378.7L390.1,380.0L401.6,387.6L410.7,402.1L416.0,407.0L422.7,407.8L426.1,406.1L427.4,407.8L427.1,412.1L424.5,416.3L420.6,418.8L403.7,422.6L397.0,427.3L395.5,432.9L396.1,435.0L386.7,442.7L386.9,444.2L389.3,445.1L394.8,442.9L396.7,448.0L368.2,477.5L366.9,482.6L367.8,491.2L362.1,498.2L360.9,502.5L355.6,501.0L346.7,500.5ZM354.7,441.8L355.8,444.5L358.4,445.4L359.6,447.7L357.4,451.0L353.7,452.9L353.3,457.5L350.7,459.1L348.6,459.0L348.2,456.6L354.7,441.8Z","x":348.1,"y":393.5},{"n":"Galápagos","d":"M162.1,231.6L165.0,233.4L165.1,234.8L161.2,235.1L156.2,232.9L157.4,231.6L162.1,231.6ZM117.5,226.3L118.3,227.8L114.3,231.9L111.6,231.7L108.6,229.5L111.8,223.9L117.5,226.3ZM177.5,192.7L187.2,190.8L186.2,195.6L182.5,199.3L180.3,199.9L177.1,205.5L169.3,207.8L164.0,205.9L165.6,203.3L168.9,201.4L169.6,199.3L173.5,197.9L177.5,192.7ZM129.2,181.9L128.8,190.8L125.0,194.6L121.7,194.6L120.2,196.7L114.5,195.8L111.2,192.1L107.3,190.8L108.4,183.8L112.5,180.4L115.8,180.6L124.7,178.4L126.0,179.3L126.2,181.2L129.2,181.9ZM54.2,176.6L47.6,178.9L41.5,176.8L38.7,172.1L37.6,166.2L43.1,166.3L49.7,164.0L50.8,164.5L54.3,167.6L54.2,176.6ZM106.9,165.7L106.5,167.8L103.6,171.4L90.4,169.6L88.5,165.6L86.9,165.3L89.5,161.7L89.8,158.7L92.9,157.7L101.9,161.0L106.9,165.7ZM87.8,191.3L92.0,195.2L89.7,196.5L87.9,205.3L86.5,204.8L83.5,208.7L79.5,208.2L69.2,212.4L54.3,211.6L52.1,210.3L51.5,206.9L49.5,206.5L48.0,204.1L50.2,198.6L59.9,190.9L64.5,189.5L69.3,190.6L73.7,184.6L69.1,181.9L66.1,178.5L64.3,171.8L55.9,166.0L55.9,164.0L53.9,161.9L54.0,160.6L55.5,160.2L53.9,157.7L52.9,150.3L49.6,149.2L44.2,151.7L41.7,149.4L41.6,148.4L47.8,144.4L48.3,141.9L51.0,142.1L56.2,139.2L59.0,139.9L61.5,146.4L63.8,148.7L66.1,149.2L68.3,162.7L71.2,165.3L71.4,167.1L81.8,174.7L82.2,180.8L79.7,184.4L81.1,183.5L81.8,186.1L85.7,187.3L85.6,188.7L87.8,189.7L87.8,191.3ZM112.9,131.9L107.3,129.2L107.5,127.8L109.8,126.1L114.0,127.0L115.8,129.2L112.9,131.9ZM91.6,108.0L94.2,109.4L94.9,112.2L93.9,114.2L91.2,113.1L91.6,108.0ZM27.9,63.1L28.8,63.1L28.4,63.7L27.9,63.1ZM28.1,62.0L28.4,62.0L28.2,62.2L28.1,62.0ZM16.7,46.2L16.7,45.3L17.1,46.1L16.7,46.2ZM143.8,127.3L145.0,128.2L144.5,129.7L142.9,129.3L143.8,127.3Z","x":73.8,"y":176.6},{"n":"Santa Elena","d":"M278.8,446.4L266.8,434.4L260.4,431.8L256.9,431.9L251.4,430.1L245.0,425.3L239.8,424.2L237.6,418.1L229.6,409.3L229.4,408.3L230.6,408.0L231.6,409.3L236.1,410.3L238.0,413.6L240.6,413.5L244.3,412.1L253.8,405.7L257.5,401.6L258.3,395.3L255.7,388.0L256.2,386.9L258.8,385.9L258.8,380.7L253.6,363.1L249.8,356.8L256.9,355.9L264.4,356.3L270.1,354.6L276.5,355.8L277.1,359.0L279.1,362.1L276.8,371.5L281.6,374.0L282.5,378.6L285.5,383.5L291.0,386.8L299.3,388.8L305.5,392.6L309.2,396.1L313.3,402.3L313.1,411.6L311.4,422.2L306.7,429.4L301.6,432.3L292.6,434.5L278.8,446.4Z","x":276.6,"y":404.4},{"n":"Manabí","d":"M249.8,356.8L245.9,347.5L250.0,343.7L249.6,338.2L251.8,336.2L254.8,335.9L256.0,329.2L255.5,326.8L255.9,325.3L257.8,324.4L257.6,321.8L248.2,310.0L243.1,301.1L239.6,292.6L240.2,290.5L250.0,280.1L253.0,280.6L259.9,278.5L259.7,279.4L263.2,280.5L267.2,277.7L268.2,279.1L271.0,279.6L275.9,276.5L278.3,274.0L283.5,253.5L288.6,244.4L291.4,243.7L291.7,246.4L293.1,248.6L296.0,249.8L304.4,250.3L304.4,249.0L296.1,247.6L294.6,246.4L292.1,241.0L289.9,239.3L288.3,230.8L284.9,225.2L283.6,220.8L290.3,216.4L294.7,209.6L296.8,204.1L299.0,203.4L301.8,198.9L303.7,200.6L311.4,195.4L324.4,180.0L325.4,176.6L328.8,175.3L331.3,167.8L331.9,162.3L330.7,147.3L331.9,143.3L333.5,144.3L334.4,146.7L335.2,146.7L335.8,144.5L339.8,152.8L342.7,153.5L345.4,151.6L347.3,147.3L355.2,146.9L361.7,142.0L365.4,141.8L367.7,144.3L365.9,147.0L366.0,148.9L372.3,153.5L367.0,161.1L369.1,162.9L371.5,162.3L372.5,165.5L375.2,164.6L378.4,167.7L381.1,168.5L375.8,176.3L378.2,182.2L377.0,185.0L377.9,188.3L382.4,191.2L388.6,197.7L396.1,199.2L397.6,200.5L397.7,222.6L393.6,229.3L393.3,232.5L384.5,253.3L380.0,256.7L375.7,270.0L368.9,271.1L364.9,273.3L359.4,282.4L357.3,284.0L356.9,287.2L352.4,293.6L345.8,299.4L342.3,300.8L338.9,300.4L338.1,297.8L336.5,299.3L331.2,314.3L322.7,320.8L322.0,327.5L315.6,331.0L314.6,336.2L316.5,340.4L316.0,342.1L312.4,344.5L306.0,345.4L307.6,348.2L312.0,350.7L312.5,357.2L306.9,357.4L304.3,359.0L302.1,357.5L301.2,357.9L298.7,361.1L294.2,364.1L291.1,368.7L289.8,373.5L281.6,374.0L277.7,372.7L276.6,369.5L279.1,362.1L277.1,359.0L277.2,356.7L275.1,355.0L270.1,354.6L264.4,356.3L256.9,355.9L249.8,356.8Z","x":321.9,"y":257.8},{"n":"Azuay","d":"M394.8,442.9L400.0,444.1L404.1,450.6L409.9,452.5L412.7,457.0L423.6,467.6L425.8,467.2L426.3,464.6L430.8,461.8L432.5,459.1L434.4,459.4L445.9,470.8L448.1,476.5L449.7,477.1L460.0,477.1L460.1,473.9L463.1,469.2L462.4,466.2L463.4,464.2L465.3,462.9L469.6,463.3L475.1,459.3L478.8,458.4L480.3,457.2L481.6,453.5L486.5,449.7L488.1,449.9L487.6,454.0L489.8,456.3L490.9,455.6L492.2,452.2L495.3,450.4L500.1,453.2L501.5,455.7L499.9,458.5L487.2,465.3L483.0,472.6L485.9,478.9L476.9,496.6L476.6,501.5L475.2,505.3L469.9,510.3L462.4,513.6L447.3,526.0L447.2,529.6L437.3,536.3L435.0,539.0L434.3,541.0L435.8,544.7L434.9,550.0L435.5,553.7L433.9,560.8L431.9,562.2L430.0,562.5L428.1,559.9L427.8,554.2L422.0,542.8L420.4,542.3L415.9,544.1L411.2,543.0L409.3,540.3L409.2,534.8L407.4,532.2L395.3,531.2L387.4,528.6L376.2,530.4L370.6,529.3L374.9,525.3L378.3,517.2L378.3,514.1L373.7,509.3L360.9,502.5L362.1,498.2L367.8,491.2L366.9,482.6L368.2,477.5L396.1,449.1L396.9,446.8L394.8,442.9Z","x":423.0,"y":495.6},{"n":"Cañar","d":"M424.7,467.9L422.1,466.6L412.7,457.0L409.9,452.5L404.1,450.6L400.0,444.1L394.8,442.9L389.3,445.1L386.9,444.2L386.7,442.7L396.1,435.0L396.1,428.6L402.4,423.1L420.6,418.8L424.5,416.3L427.1,412.1L428.5,416.5L430.7,418.0L437.8,427.0L446.5,432.5L455.2,431.7L458.9,429.8L463.0,425.9L465.7,425.0L482.9,422.5L486.4,425.5L493.0,428.4L495.2,430.7L494.3,443.9L491.4,448.5L489.5,450.3L486.5,449.7L482.7,452.3L478.8,458.4L475.1,459.3L469.6,463.3L464.3,463.4L462.7,465.3L463.1,469.2L460.1,473.9L460.0,477.1L453.5,477.5L448.1,476.5L445.9,470.8L437.3,461.7L433.2,459.0L430.8,461.8L426.9,463.9L424.7,467.9Z","x":444.1,"y":443.6},{"n":"Tungurahua","d":"M504.6,281.9L510.9,292.0L509.5,303.0L515.1,300.5L522.5,300.4L523.6,302.4L525.8,302.5L527.3,305.1L533.2,306.8L533.8,321.7L530.2,330.3L524.6,335.6L521.3,336.8L513.6,336.6L508.6,341.0L507.0,337.5L495.3,332.0L494.2,332.2L491.6,336.2L487.0,335.9L480.7,337.2L472.4,336.0L461.8,330.3L453.3,334.0L448.4,326.0L452.1,314.0L452.5,308.6L454.8,304.5L460.6,300.8L465.2,299.6L476.3,300.3L480.6,297.5L485.4,296.5L487.7,292.1L489.8,292.0L494.0,294.4L496.6,294.2L500.1,290.4L500.2,287.5L501.7,284.5L504.6,281.9Z","x":492.8,"y":316.0},{"n":"Napo","d":"M510.2,303.0L509.2,302.5L510.7,298.5L510.5,290.5L504.6,281.9L499.4,279.3L501.4,276.9L501.9,273.5L505.0,266.2L503.2,255.3L504.1,252.6L511.1,250.1L513.1,243.6L518.2,236.6L518.5,233.0L520.8,228.3L519.5,224.3L520.0,222.7L524.0,216.8L526.1,211.9L526.2,201.3L527.1,199.7L532.4,198.5L535.8,200.1L538.0,198.6L539.8,194.7L544.4,195.0L547.8,191.3L549.5,185.8L560.8,180.6L563.3,177.4L569.0,179.1L568.4,182.2L569.7,187.7L573.0,189.0L583.5,189.3L588.9,191.3L594.1,187.2L596.9,186.7L601.9,183.2L604.1,187.1L603.9,193.9L609.7,195.4L612.7,195.5L614.0,194.6L619.3,186.9L620.4,194.3L619.5,200.7L623.7,207.3L623.1,209.8L624.0,213.2L622.6,215.3L622.1,218.6L616.8,221.4L616.2,225.3L613.3,225.4L608.3,233.7L603.7,234.1L592.8,228.8L591.6,229.8L591.3,232.8L585.6,237.1L585.8,238.8L590.3,241.3L595.0,248.0L597.2,249.6L598.6,253.3L598.4,255.7L594.8,262.7L595.3,269.1L589.9,279.5L593.7,280.6L598.3,280.0L624.0,268.3L628.7,261.0L633.4,256.6L637.7,255.1L638.7,256.2L638.3,257.4L631.0,265.1L630.5,270.2L638.8,275.7L647.0,277.9L644.3,281.9L646.3,284.5L645.3,286.8L626.2,288.3L621.5,291.0L611.6,294.1L604.0,294.9L593.3,300.0L577.7,301.7L563.5,309.0L558.1,308.2L556.5,310.6L551.8,309.3L538.9,310.6L533.5,310.2L533.5,307.7L532.4,306.1L527.3,305.1L525.8,302.5L523.6,302.4L522.5,300.4L515.1,300.5L510.2,303.0Z","x":564.4,"y":249.3},{"n":"Chimborazo","d":"M448.9,432.8L445.2,431.9L437.8,427.0L430.7,418.0L428.5,416.5L427.1,412.1L432.7,409.1L439.0,401.1L438.1,395.7L440.8,382.2L439.8,375.4L440.6,367.8L443.4,365.6L448.6,364.7L452.2,361.4L455.5,355.5L456.2,342.5L453.4,337.1L453.3,334.0L461.8,330.3L472.4,336.0L480.7,337.2L487.0,335.9L491.6,336.2L494.2,332.2L495.3,332.0L507.0,337.5L508.6,341.0L507.4,343.5L508.4,350.1L502.8,354.9L498.5,361.1L499.0,366.8L501.1,369.8L502.1,375.5L494.3,387.1L494.8,389.2L497.1,391.5L498.9,398.6L493.2,404.1L492.5,407.0L493.5,412.9L490.1,416.0L488.6,420.9L484.9,423.5L482.9,422.5L465.7,425.0L463.0,425.9L458.9,429.8L455.2,431.7L448.9,432.8Z","x":469.6,"y":382.1},{"n":"Bolívar","d":"M454.8,304.5L452.5,308.6L452.1,314.0L448.4,326.0L453.3,334.0L453.4,337.1L456.2,342.5L455.5,355.5L452.2,361.4L448.6,364.7L443.4,365.6L440.6,367.8L439.8,375.4L440.8,382.2L438.1,395.7L439.0,401.1L432.7,409.1L427.1,412.1L427.4,407.8L426.1,406.1L422.7,407.8L416.0,407.0L419.2,397.6L411.4,385.0L413.6,382.7L416.7,372.2L414.3,367.1L414.5,363.0L409.3,355.0L404.6,352.8L410.0,347.2L412.8,347.3L414.5,342.5L407.3,334.9L407.3,323.5L409.9,322.0L410.1,320.9L405.3,316.3L401.1,320.0L400.0,319.1L400.2,317.8L406.3,309.4L411.3,307.0L416.1,306.7L426.3,302.2L432.1,302.0L437.2,306.1L441.7,307.7L445.9,307.1L450.5,303.8L454.8,304.5Z","x":429.8,"y":348.8},{"n":"Imbabura","d":"M565.3,144.5L561.2,150.0L563.0,152.5L558.5,158.0L555.1,159.9L551.5,163.8L537.6,160.0L532.0,163.8L524.5,166.6L519.0,165.8L512.1,161.0L509.9,161.3L507.4,163.3L507.9,157.9L506.9,156.0L505.1,155.3L496.7,155.3L479.5,158.2L464.0,155.6L445.8,158.6L441.4,156.7L439.6,152.7L442.6,152.3L446.6,146.1L449.9,143.1L451.0,140.1L455.5,136.4L458.0,135.9L470.2,138.5L475.7,141.6L479.9,138.1L489.1,126.7L493.5,123.8L497.2,124.1L500.5,122.9L501.2,119.2L496.9,113.0L491.8,101.0L498.4,97.9L499.4,95.1L499.3,89.2L507.9,91.2L518.6,99.3L528.0,112.4L530.2,118.4L530.3,124.3L532.0,127.7L545.7,131.5L559.7,139.9L565.3,144.5Z","x":509.2,"y":137.6},{"n":"Cotopaxi","d":"M504.1,252.6L503.3,256.4L504.9,263.8L504.7,268.2L502.4,272.0L501.4,276.9L499.4,279.3L504.6,281.9L501.7,284.5L500.2,287.5L500.1,290.4L497.9,293.6L494.0,294.4L489.8,292.0L487.7,292.1L485.4,296.5L480.6,297.5L476.3,300.3L463.2,300.0L454.8,304.5L450.5,303.8L444.1,307.7L439.2,307.0L432.1,302.0L429.3,301.7L423.8,302.9L416.1,306.7L411.3,307.0L410.6,303.6L406.8,298.5L408.6,282.3L410.2,276.7L414.7,272.1L417.5,266.9L421.8,263.2L430.5,243.4L431.6,238.7L433.6,241.5L435.8,242.2L437.4,241.0L438.6,238.1L441.7,236.6L440.6,233.5L437.4,230.7L440.5,224.7L443.6,222.8L445.2,219.2L448.4,217.2L449.9,217.8L450.5,220.3L454.4,225.4L458.7,234.9L466.8,240.8L470.8,249.3L472.5,249.3L480.9,244.5L483.8,246.0L487.7,244.1L494.3,244.2L497.2,245.4L504.1,252.6Z","x":455.8,"y":270.9},{"n":"Los Ríos","d":"M411.3,307.0L406.3,309.4L400.0,319.1L401.9,319.6L405.3,316.3L410.1,320.9L409.9,322.0L407.3,323.5L407.3,334.9L414.5,342.5L412.8,347.3L410.0,347.2L404.6,352.8L409.3,355.0L414.5,363.0L414.3,367.1L416.7,372.2L413.6,382.7L411.4,385.0L419.2,397.6L416.0,407.0L410.7,402.1L401.6,387.6L390.1,380.0L385.8,378.7L378.5,380.9L372.5,380.9L361.1,358.9L350.9,353.0L350.2,351.3L350.9,346.0L349.3,340.2L350.1,332.4L351.8,327.7L356.3,321.5L362.2,310.4L362.9,305.6L365.8,304.2L366.5,302.0L368.7,301.1L370.0,297.8L372.3,297.3L376.2,292.6L379.8,291.1L381.8,284.4L384.8,281.5L384.3,279.1L386.5,271.1L385.8,269.5L382.8,268.7L375.7,270.0L377.7,265.7L379.2,258.5L381.0,255.5L384.1,253.9L390.4,237.8L401.5,238.1L404.8,238.9L403.2,241.4L404.3,246.1L402.9,249.6L403.9,252.4L407.6,253.8L410.3,253.4L419.2,246.8L426.9,239.1L429.7,238.0L431.6,238.7L423.3,260.4L421.1,264.1L417.5,266.9L414.7,272.1L411.2,275.2L408.9,280.4L406.8,298.5L410.6,303.6L411.3,307.0Z","x":389.6,"y":321.0},{"n":"Pichincha","d":"M563.3,177.4L560.8,180.6L549.5,185.8L547.8,191.3L544.4,195.0L539.8,194.7L538.0,198.6L535.8,200.1L531.6,198.5L526.5,200.5L525.4,214.3L520.0,222.7L519.5,224.3L520.8,228.3L518.5,233.0L518.2,236.6L513.1,243.6L511.1,250.1L504.1,252.6L497.2,245.4L490.4,244.0L487.7,244.1L483.8,246.0L480.9,244.5L471.5,249.6L466.8,240.8L458.7,234.9L457.2,230.3L449.0,217.0L452.2,212.0L465.5,210.7L467.5,203.3L462.2,197.4L452.2,192.0L448.9,188.7L430.2,189.4L429.5,180.7L408.3,180.1L402.5,175.8L408.9,162.6L403.8,156.4L417.5,147.6L420.3,147.3L425.5,147.4L436.5,149.8L439.6,152.7L441.4,156.7L445.8,158.6L464.0,155.6L479.5,158.2L496.7,155.3L505.1,155.3L506.9,156.0L507.9,157.9L507.4,163.3L509.9,161.3L512.1,161.0L517.1,164.9L521.9,166.8L527.4,166.0L537.6,160.0L551.5,163.8L548.9,168.6L560.0,173.0L561.5,176.6L563.3,177.4Z","x":484.2,"y":192.0},{"n":"Santo Domingo","d":"M449.0,217.0L445.2,219.2L443.6,222.8L440.5,224.7L437.4,230.7L440.6,233.5L441.7,236.6L438.6,238.1L436.9,241.7L434.2,241.9L431.6,238.7L428.6,238.2L410.3,253.4L405.0,253.1L402.9,249.6L404.3,246.1L403.2,241.4L404.8,238.9L401.5,238.1L390.4,237.8L398.0,221.0L397.6,200.5L396.1,199.2L388.6,197.7L382.4,191.2L377.9,188.3L377.4,183.1L380.4,182.0L389.0,183.4L395.3,186.0L396.6,184.3L394.6,183.5L393.5,180.8L400.5,178.4L402.5,175.8L408.3,180.1L429.5,180.7L430.2,189.4L448.9,188.7L452.2,192.0L462.2,197.4L467.5,203.3L465.5,210.7L452.2,212.0L449.0,217.0Z","x":420.7,"y":210.3}]};
const PROV_KW={'Esmeraldas':['esmeraldas','atacames','quininde','muisne'],'Carchi':['carchi','tulcan'],'Sucumbíos':['sucumbios','nueva loja','lago agrio'],'Imbabura':['imbabura','ibarra','otavalo','cotacachi'],'Pichincha':['pichincha','quito','cayambe'],'Napo':['napo'],'Orellana':['orellana'],'Manabí':['manabi','manta','portoviejo','montecristi','chone','jipijapa','jaramijo'],'Santo Domingo':['santo domingo','tsachilas'],'Cotopaxi':['cotopaxi','latacunga'],'Tungurahua':['tungurahua','ambato'],'Pastaza':['pastaza','puyo'],'Los Ríos':['los rios','babahoyo','quevedo','vinces'],'Bolívar':['guaranda'],'Chimborazo':['chimborazo','riobamba'],'Morona Santiago':['morona santiago','macas'],'Santa Elena':['santa elena','salinas'],'Guayas':['guayas','guayaquil','samborondon','daule'],'Cañar':['cañar','azogues'],'Azuay':['azuay','cuenca'],'El Oro':['el oro','machala','huaquillas'],'Loja':['loja','catamayo'],'Zamora Chinchipe':['zamora chinchipe','zamora'],'Galápagos':['galapagos']};
async function srvMapa(b){
  const P=MAPA_EC.p;let cuentas=null,info='';
  try{const j=await (await fetch(`${API}/provincias`)).json();if(j.ok){cuentas={};j.provincias.forEach(p=>{cuentas[p.nombre]=p.total;});info=`${j.analizadas} noticias de las últimas 48 horas`;}}catch(e){}
  if(!cuentas){   // respaldo: se cuenta con las noticias ya cargadas en pantalla
    const lista=[...(await getRecent('todas')),...CUR];const tx=lista.map(n=>' '+nrm((n.titulo||'')+' '+(n.resumen||''))+' ');cuentas={};
    Object.entries(PROV_KW).forEach(([n,ks])=>{const kk=ks.map(k=>' '+nrm(k)+' ');cuentas[n]=tx.filter(t=>kk.some(k=>t.includes(k))).length;});
    info=`${lista.length} noticias recientes`;
  }
  const max=Math.max(1,...P.map(p=>cuentas[p.n]||0)),g=MAPA_EC.gal;
  const col=n=>`color-mix(in srgb,var(--am) ${Math.round(10+((cuentas[n]||0)/max)*80)}%,var(--soft))`;
  const lab=p=>{const ls=p.n.length>10&&p.n.includes(' ')?p.n.split(' '):[p.n];const y=p.y-4-(ls.length-1)*5;
    return `<g class="pl" pointer-events="none"><text class="pvn" x="${p.x}" y="${y}">${ls.map((l,i)=>`<tspan x="${p.x}" dy="${i?10:0}">${esc(l)}</tspan>`).join('')}</text><text class="pvc" x="${p.x}" y="${p.y+10+(ls.length-1)*5}">${cuentas[p.n]||0}</text></g>`;};
  const orden=P.map((p,i)=>({i,n:p.n,c:cuentas[p.n]||0})).sort((a,b2)=>b2.c-a.c||a.n.localeCompare(b2.n,'es'));
  b.innerHTML=`<div class="mapgrid">
    <div class="mapcard"><svg class="emap" viewBox="0 0 ${MAPA_EC.vb[0]} ${MAPA_EC.vb[1]}" role="img" aria-label="Mapa de Ecuador con el número de noticias por provincia">
      <rect class="gfr" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="8"/><text class="gtl" x="${g.x+10}" y="${g.y+16}">Islas Galápagos</text>
      ${P.map((p,i)=>`<path class="pv" tabindex="0" role="button" aria-label="${esc(p.n)}: ${cuentas[p.n]||0} noticias" style="fill:${col(p.n)}" d="${p.d}" onclick="srvProv(${i})" onkeydown="if(event.key==='Enter')srvProv(${i})"/>`).join('')}
      ${P.map(lab).join('')}</svg></div>
    <div class="maprank"><h4>Provincias con más noticias</h4>
      <div class="mapleg"><span>menos</span><i></i><span>más</span></div>
      ${orden.map(o=>`<button class="rk" onclick="srvProv(${o.i})"><span class="rkn">${esc(o.n)}</span><span class="rkb"><i style="width:${Math.max(2,Math.round(o.c/max*100))}%"></i></span><b>${o.c}</b></button>`).join('')}
      <div class="rd-note">${esc(info)}. Una noticia que menciona dos provincias cuenta en ambas. Toca una provincia para ver sus noticias.<br>Límites: Natural Earth (dominio público).</div></div></div>`;
}
function srvProv(i){
  const n=MAPA_EC.p[i].n,q=document.getElementById('q');q.value=n;closeSrv();
  document.getElementById('searchPop').classList.add('show');markSearch();pagina=0;fetchNews();showToast('Noticias de '+n);
}

/* ── Deportes en vivo (ESPN a través de tu backend) ── */
async function srvDeportes(b){
  const pintar=async()=>{
    const r=await fetch(`${API}/deportes`);
    const falla=m=>{b.innerHTML=`<div class="srvmsg">${m}</div><div class="srvact"><button class="srvbtn" onclick="closeSrv();setCat('deportes')">Ver noticias de Deportes</button></div>`;};
    if(r.status===404){falla('El servidor aún no tiene el servicio de marcadores. Falta subir <b>servicios.js</b> e <b>index.js</b> al backend.');return;}
    const j=await r.json().catch(()=>({ok:false}));
    if(!j.ok){falla('El marcador no está disponible ahora mismo (ESPN no respondió).'+(j.detalle?'<br><small>'+esc(j.detalle.join(' · '))+'</small>':''));return;}
    const TODOS=j.partidos||[],PRIN=TODOS.filter(p=>p.principal),P=(SRV_ALL||!PRIN.length)?TODOS:PRIN,hoy=new Date().toDateString(),hace24=Date.now()-24*3600000;
    const tm=(t,m)=>`<div class="tm">${t.escudo?`<img src="${safeUrl(t.escudo)}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none'">`:'<i class="tmx"></i>'}<span>${esc(t.nombre)}</span>${m?`<b>${esc(t.goles||'0')}</b>`:''}</div>`;
    const card=p=>{const m=p.estado!=='pre';const href=safeUrl(p.url)||`https://www.espn.com/soccer/match/_/gameId/${encodeURIComponent(p.id)}`;return `<a class="pt ${p.estado==='in'?'live':''}" href="${href}" target="_blank" rel="noopener noreferrer" title="${p.estado==='in'?'Seguir el partido en vivo':p.estado==='post'?'Ver resumen y estadísticas del partido':'Ver detalles del partido'}"><div class="pl2"><span>${esc(p.liga)}</span><span>${p.estado==='in'?'<i class="lv">● EN VIVO</i> '+esc(p.detalle):p.estado==='post'?esc((p.detalle||'Final')+' · '+fhora(p.fecha)):esc(fhora(p.fecha))}</span></div>${tm(p.local,m)}${tm(p.visita,m)}<div class="pgo">${p.estado==='in'?'Seguir en vivo':p.estado==='post'?'Ver resumen':'Ver partido'} ↗</div></a>`;};
    const vivo=P.filter(p=>p.estado==='in'),hy=P.filter(p=>p.estado==='pre'&&new Date(p.fecha).toDateString()===hoy),prox=P.filter(p=>p.estado==='pre'&&new Date(p.fecha).toDateString()!==hoy),fin=P.filter(p=>p.estado==='post'&&new Date(p.fecha).getTime()>=hace24&&new Date(p.fecha).getTime()<=Date.now());
    const sec=(t,l,c,id)=>l.length?`<section class="psec" id="${id}"><h4><span class="dot ${c}"></span>${t} <em>${l.length}</em></h4><div class="pgrid">${l.map(card).join('')}</div></section>`:'';
    b.innerHTML=`<div class="pchips"><button class="${SRV_ALL?'on':''}" onclick="SRV_LIGA='';SRV_ALL=true;srvTab('deportes')">Todo el mundo (${TODOS.length})</button><button class="${!SRV_ALL?'on':''}" onclick="SRV_LIGA='';SRV_ALL=false;srvTab('deportes')">Ligas principales (${PRIN.length})</button><button onclick="SRV_LIGA='ligapro';srvTab('deportes')">LigaPro Ecuador</button><button onclick="SRV_LIGA='libertadores';srvTab('deportes')">Copa Libertadores</button></div><div class="psum"><button type="button" onclick="document.getElementById('sp-live')?.scrollIntoView({behavior:'smooth',block:'start'})" class="${vivo.length?'on':''}"><b>${vivo.length}</b><span>En vivo</span></button><button type="button" onclick="document.getElementById('sp-today')?.scrollIntoView({behavior:'smooth',block:'start'})"><b>${hy.length}</b><span>Hoy</span></button><button type="button" onclick="document.getElementById('sp-next')?.scrollIntoView({behavior:'smooth',block:'start'})"><b>${prox.length}</b><span>Próximos</span></button><button type="button" onclick="document.getElementById('sp-results')?.scrollIntoView({behavior:'smooth',block:'start'})"><b>${fin.length}</b><span>Resultados · 24 h</span></button></div>`
      +(P.length?sec('En vivo ahora',vivo,'r','sp-live')+sec('Hoy',hy,'a','sp-today')+sec('Próximos partidos',prox,'a','sp-next')+sec('Resultados recientes · últimas 24 horas',fin,'g','sp-results'):`<div class="srvmsg">No hay partidos entre ayer y pasado mañana.${j.diag?'<br><small>ESPN respondió '+j.diag.respondieron+' de '+j.diag.consultas+' consultas.</small>':''}</div>`)
      +(j.sin_partidos&&j.sin_partidos.length?`<div class="rd-note">Ligas principales sin partidos entre ayer y pasado mañana: ${esc(j.sin_partidos.join(', '))}.</div>`:'')
      +`<div class="rd-note">Toca un partido para abrirlo en ESPN (en vivo, resumen o detalles). Datos: ESPN. Se actualiza cada minuto y puede tener unos minutos de retraso. Los marcadores se muestran solo cuando el partido ya empezó.</div><div class="srvact"><button class="srvbtn" onclick="closeSrv();setCat('deportes')">Ver noticias de Deportes</button></div>`;
  };
  await pintar();
  if(!b.isConnected)return;
  SRV_TIMER=setInterval(()=>{if(SRV_TAB==='deportes')pintar().catch(()=>{});},60000);
}

/* ── Emergencias: rojo = más grave · naranja · amarillo ── */
const EMERG_RE=/\b(sismo|sismos|temblor|terremoto|tsunami|erupcion|incendio|deslave|derrumbe|inundacion|desbordamiento|cierre vial|via cerrada|vias cerradas|apagon|evacuacion|alerta|emergencia)\b/;
const SEV_ROJO=/\b(terremoto|tsunami|erupcion|colapso|fallecid\w*|muert\w*|explosion|evacuacion masiva)\b/,SEV_NAR=/\b(incendio|deslave|derrumbe|inundacion|desbordamiento|evacuacion|apagon|alerta naranja|alerta roja|temporal)\b/;
const NEG_RE=/\b(proyecto|proyectos|estudio|estudios|cartas? de inundacion|capacitacion|taller|talleres|convenio|simulacro|simulacros|curso|charla|seminario|webinar|licitacion|rendicion de cuentas|aniversario|inauguracion|concurso|manual|guia)\b/;   // proyectos, talleres y simulacros no son emergencias
const sevSismo=m=>m>=5?3:m>=4.5?2:1,sevNota=t=>SEV_ROJO.test(t)?3:SEV_NAR.test(t)?2:1;
const SEV_TX={3:'Rojo · grave',2:'Naranja · alto',1:'Amarillo · moderado'};
async function getSismos(dias){
  const desde=Date.now()-dias*864e5;
  try{const r=await fetch(`${API}/sismos`);if(r.ok){const j=await r.json();if(j.ok&&Array.isArray(j.sismos))return j.sismos.filter(x=>x.t>=desde);}}catch(e){}
  const ini=new Date(desde).toISOString().slice(0,10);    // respaldo: si el servidor no responde, se consulta USGS directamente
  const r=await fetch(`https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&minlatitude=-5.2&maxlatitude=1.7&minlongitude=-92&maxlongitude=-75&minmagnitude=3.5&orderby=time&limit=30&starttime=${ini}`);
  if(!r.ok)throw new Error('sin sismos');
  return ((await r.json()).features||[]).map(f=>{const p=f.properties||{},c=f.geometry?.coordinates||[];return {mag:+p.mag,lugar:p.place||'',t:p.time,lat:+c[1],lon:+c[0],prof:+c[2]||0,url:p.url,fuentes:['USGS']};})
    .filter(x=>{const m=x.lon>=-81.3&&x.lon<=-75&&x.lat>=-5.2&&x.lat<=1.8,g=x.lon>=-92.2&&x.lon<=-89&&x.lat>=-2.2&&x.lat<=1.8;return m||g;});
}
async function srvEmerg(b){
  let sis=[],errS=false;try{sis=await getSismos(7);}catch(e){errS=true;}   // USGS + EMSC + GEOFON
  let OF=[],okOF=false;try{const rj=await fetch(`${API}/emergencias`);if(rj.ok){OF=(await rj.json()).items||[];okOF=true;}}catch(e){}   // avisos de IG-EPN, INAMHI, SGR e INOCAR
  const ECUADOR_RE=/\b(ecuador|ecuatorian\w*|quito|guayaquil|cuenca|manta|portoviejo|esmeraldas|machala|ambato|riobamba|ibarra|loja|santo domingo|babahoyo|quevedo|tulcan|latacunga|puyo|macas|zamora|galapagos|cotopaxi|sangay|reventador|tungurahua|chone|jipijapa|manabi|guayas|pichincha|azuay|carchi|imbabura|sucumbios|orellana|napo|pastaza|los rios|santa elena|el oro)\b/;
  const FUENTES_EC=['igepn','igepn_sismos','igepn_ultimos','gestion_riesgos','alertas_ecuador','alertas_sgr','inamhi','inamhi_alertas','inocar','inocar_tsunamis','inocar_eventos','tsunami_ptwc','ecu911','defensa','salud_msp'];
  const rec=(await getRecent('todas')).filter(n=>{
    const txt=nrm((n.titulo||'')+' '+(n.resumen||''));
    if(!EMERG_RE.test(txt)||NEG_RE.test(nrm(n.titulo||'')))return false;
    if(okOF&&FUENTES_EC.includes(n.fuente_id))return false;   // las fuentes oficiales ya vienen evaluadas por el servidor
    if(n.categoria==='internacional'||n.ciudad==='internacional')return false;
    return ECUADOR_RE.test(txt)||FUENTES_EC.includes(n.fuente_id);
  });
  const S=sis.map(x=>{const sv=sevSismo(x.mag);return {sev:sv,t:x.t,html:`<a class="em sev${sv}" href="${safeUrl(x.url)}" target="_blank" rel="noopener"><span class="mg">${(+x.mag).toFixed(1)}</span><span><b>${esc(x.lugar||'')}</b><small>${esc(fhora(x.t))} · profundidad ${Math.round(x.prof||0)} km · ${SEV_TX[sv]} · ${esc((x.fuentes||[]).join(' + '))}</small></span></a>`};}).sort((a,c)=>c.sev-a.sev||c.t-a.t);
  const N=rec.map(n=>{const s=sevNota(nrm((n.titulo||'')+' '+(n.resumen||'')));return {sev:s,t:new Date(n.publicado_en).getTime(),html:`<a class="em sev${s}" href="${safeUrl(n.url)}" target="_blank" rel="noopener" data-src="${esc(n.fuente_nombre||'')}" data-cat="${esc(n.categoria||'general')}"><span class="mg">!</span><span><b>${ct(n.titulo)}</b><small>${esc(n.fuente_nombre||'')} · ${esc(n.ciudad_label||'Nacional')} · ${esc(timeAgo(n.publicado_en))} · ${SEV_TX[s]}</small></span></a>`};}).sort((a,c)=>c.sev-a.sev||c.t-a.t);
  const O=OF.map(o=>({sev:o.nivel,t:new Date(o.publicado_en).getTime(),url:o.url,html:`<a class="em sev${o.nivel}" href="${safeUrl(o.url)}" target="_blank" rel="noopener" data-src="${esc(o.fuente_nombre||'')}"><span class="mg">!</span><span><b>${ct(o.titulo)}</b><small>${o.oficial===false?'📣 Cuenta no oficial':'🏛️ Fuente oficial'} · ${esc(o.fuente_nombre||'')} · ${esc(timeAgo(o.publicado_en))} · ${SEV_TX[o.nivel]}</small></span></a>`}));
  N.unshift(...O);N.sort((a,c)=>c.sev-a.sev||c.t-a.t);
  const cnt=s=>S.filter(x=>x.sev===s).length+N.filter(x=>x.sev===s).length;
  b.innerHTML=`<div class="sevsum"><div class="sev3"><b>${cnt(3)}</b><span>Rojo · grave</span></div><div class="sev2"><b>${cnt(2)}</b><span>Naranja · alto</span></div><div class="sev1"><b>${cnt(1)}</b><span>Amarillo · moderado</span></div></div>
   <div class="emcols"><section><h4>Sismos (últimos 7 días, magnitud 3,5 o más)</h4>${errS?'<div class="srvmsg">No se pudo consultar el servicio de sismos.</div>':S.length?S.map(x=>x.html).join(''):'<div class="srvmsg">No hubo sismos de magnitud 3,5 o más en la región esta semana.</div>'}</section>
   <section><h4>Avisos y noticias de emergencia</h4>${N.length?N.slice(0,20).map(x=>x.html).join(''):'<div class="srvmsg">Sin avisos de emergencia de los organismos oficiales ni de los medios en este momento.</div>'}</section></div>
   <div class="rd-note">Los avisos con 📣 vienen de cuentas de alertas que no son un organismo oficial; confírmalos en fuentes oficiales. Los avisos con 🏛️ provienen de IG-EPN, INAMHI, la Secretaría de Gestión de Riesgos, INOCAR, ECU 911, el Ministerio de Defensa, el de Salud y el Centro de Alerta de Tsunamis del Pacífico (últimas 72 horas); el resto, de noticias de medios (últimas 24 horas). Niveles asignados por EcuaNews: sismos por magnitud (rojo desde 5,0 · naranja 4,5–4,9 · amarillo menos de 4,5) y noticias por palabras clave. <b>No son alertas oficiales.</b> Sismos: USGS, EMSC y GEOFON (datos preliminares, incluye zonas cercanas). Confirma siempre las alertas y evaluaciones en los organismos oficiales.</div>
   <section class="official-emergency"><h4>Fuentes oficiales de Ecuador</h4><p>Consulta los reportes, mapas y alertas directamente en las instituciones responsables.</p><div class="official-grid">${[
    ['IG-EPN · Instituto Geofísico','https://www.igepn.edu.ec/'],['IG-EPN · Noticias de sismos','https://www.igepn.edu.ec/servicios/noticias/content/40-sismos'],['IG-EPN · Mapa de últimos sismos','https://www.igepn.edu.ec/mapa-ultimos-sismos'],['Secretaría de Gestión de Riesgos','https://www.gestionderiesgos.gob.ec/'],['Alertas Ecuador','https://alertasecuador.gob.ec/'],['SGR · Niveles de alertas vigentes','https://www.gestionderiesgos.gob.ec/niveles-de-alertas-y-declaratorias-vigentes-establecidas-por-la-sgr/'],['INAMHI · Servicios','https://servicios.inamhi.gob.ec/'],['INAMHI · Alertas','https://servicios.inamhi.gob.ec/alertas/'],['INOCAR · Instituto Oceanográfico','https://www.inocar.mil.ec/'],['INOCAR · Tsunamis','https://www.inocar.mil.ec/web/index.php/tsunamis'],['INOCAR · Eventos de tsunami','https://www.inocar.mil.ec/tsunamis/eventos.php'],['IG-EPN · Últimos sismos','https://www.igepn.edu.ec/ultimos-sismos'],['ECU 911','https://www.ecu911.gob.ec/category/noticias/'],['Ministerio de Defensa · Noticias','https://www.defensa.gob.ec/noticias/'],['Ministerio de Salud · Noticias','https://www.salud.gob.ec/noticias/'],['Centro de Alerta de Tsunamis (PTWC)','https://www.tsunami.gov/'],['USGS · Mapa de sismos','https://earthquake.usgs.gov/earthquakes/map/'],['EMSC · Sismos','https://www.emsc-csem.org/'],['GEOFON · GFZ','https://geofon.gfz.de/']
   ].map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${esc(n)} <span>↗</span></a>`).join('')}</div></section>`;
}

/* ── Indicadores económicos: sección pública independiente ── */
async function srvIndicadores(b){
  b.innerHTML='<div class="srvmsg">Consultando indicadores económicos…</div>';
  const r=await fetch(`${API}/indicadores`,{cache:'no-store'});
  if(!r.ok)throw new Error('indicadores');
  const j=await r.json(),lista=j.indicadores||[];
  const frecuencia={
    riesgo_pais:'Diaria · Banco Central del Ecuador',
    gasolina_extra:'Mensual · cambia el día 12 (ARCH)',
    gasolina_ecopais:'Mensual · cambia el día 12 (ARCH)',
    gasolina_super:'Referencial · precio sugerido, cambia el día 12',
    diesel:'Mensual · cambia el día 12 (ARCH)',
    sbu:'Anual · Ministerio del Trabajo',
    canasta_basica:'Mensual · INEC',
    petroleo_wti:'Diaria · FRED',
    inflacion:'Mensual · INEC'
  };
  // Imagen de cada indicador (img/indicadores/). Canasta y petróleo no tienen imagen propia: llevan un ícono.
  const IMG={riesgo_pais:'riesgo_pais',gasolina_extra:'gasolina_extra',gasolina_ecopais:'gasolina_ecopais',gasolina_super:'gasolina_super',diesel:'diesel',sbu:'salario_basico',inflacion:'inflacion_anual'};
  const EMO={canasta_basica:'<svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10h8l6 32h28l6-24H16"/><circle cx="24" cy="52" r="4"/><circle cx="44" cy="52" r="4"/></svg>',petroleo_wti:'<svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M32 6C32 6 14 28 14 40a18 18 0 0 0 36 0C50 28 32 6 32 6Z"/><path d="M24 42a8 8 0 0 0 8 8"/></svg>'};
  const banner=x=>IMG[x.clave]?`<div class="indimg"><img src="img/indicadores/${IMG[x.clave]}.webp" alt="${esc(x.etiqueta)}" loading="lazy" decoding="async" onerror="this.parentElement.style.display='none'"></div>`
    :EMO[x.clave]?`<div class="indimg" aria-hidden="true"><span class="emo" style="color:var(--amt)">${EMO[x.clave]}</span></div>`:'';
  const formato=x=>x.valor==null||x.valor===''?'En actualización':`${esc(x.valor)} ${esc(x.unidad||'')}`;
  const frescura=x=>{
    const LIM={riesgo_pais:72,petroleo_wti:168,sbu:9600};
    let edad=x.edad_horas!==null&&x.edad_horas!==undefined&&Number.isFinite(Number(x.edad_horas))?Number(x.edad_horas):null;
    if(edad===null&&x.actualizado_en){const ts=Date.parse(x.actualizado_en);if(Number.isFinite(ts))edad=Math.max(0,Math.round((Date.now()-ts)/36e5));}
    const estado=x.estado_frescura||(x.valor==null||x.valor===''||edad===null?'sin_dato':edad>(LIM[x.clave]||1440)?'desactualizado':'vigente');
    const hace=edad===null?'Sin verificación':edad<1?'Verificado hace menos de 1 h':edad<48?`Verificado hace ${edad} h`:`Verificado hace ${Math.floor(edad/24)} días`;
    const color=estado==='vigente'?'#16865b':estado==='desactualizado'?'#b45309':'#64748b';
    const texto=estado==='vigente'?'Dato vigente':estado==='desactualizado'?(x.periodo_actual_desde?'Precio del periodo anterior':'Revisar antigüedad'):'Sin dato verificado';
    const vig=x.vigencia_desde?`Vigente desde el ${x.vigencia_desde.split('-').reverse().join('/')}`:null;
    return `<span style="display:inline-flex;align-items:center;gap:5px;color:${color};font-weight:700;font-size:11px" title="${esc(hace)}">● ${texto}</span><small>${esc(vig||hace)}${vig?'':' · '}${vig?'':x.actualizado_en?esc(new Date(x.actualizado_en).toLocaleString('es-EC',{timeZone:'America/Guayaquil'})):'sin fecha'}</small>`;
  };
  b.innerHTML=`<div class="econtop"><div><h4>Indicadores económicos del Ecuador</h4><p class="srvhelp">Datos económicos con fuente, periodo y estado de frescura. “Verificado” indica cuándo EcuaNews consultó la fuente; no sustituye la fecha de publicación del dato.</p></div><button class="srvbtn" onclick="srvIndicadores(document.getElementById('srvBody'))">Actualizar</button></div>`
    +(lista.length?`<div class="ig">${lista.map(x=>`<article class="ic2">${banner(x)}<small>${esc(x.etiqueta)}</small><b>${formato(x)}</b><small>${esc(frecuencia[x.clave]||'Según publicación de la fuente')}</small>${frescura(x)}<small>${esc(x.nota||'Fuente pendiente de verificación')}</small><button class="srvbtn" style="margin-top:8px" onclick="verHistorialIndicador('${esc(x.clave)}')">Ver evolución histórica</button></article>`).join('')}</div>`:`<div class="srvmsg">${esc(j.aviso||'No hay indicadores cargados todavía. Ejecuta la migración supabase_indicadores.sql en Supabase y configura SUPABASE_SERVICE_KEY en el backend para habilitar la actualización automática.')}</div>`)
    +`<div class="srvact" style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0"><button class="srvbtn" onclick="srvTab('mercados')">Ver criptomonedas, metales y bolsa →</button><button class="srvbtn" onclick="srvTab('tasas')">Ver tasas de interés por banco →</button></div>`
    +`<div class="rd-note">Los valores de gasolina Extra, Ecopaís y diésel corresponden al precio nacional de venta al público cuando la fuente de referencia lo confirma. La gasolina Súper no tiene un precio único oficial porque es liberalizada. La antigüedad se calcula desde la última verificación realizada por EcuaNews; no significa que el organismo haya publicado un dato nuevo ese día.</div>`;
}



/* ── Logos: imagen del archivo si existe; si no, círculo con iniciales (nunca se ve una imagen rota) ── */
function logoErr(img){const l=(img.dataset.x||'').split(',').filter(Boolean),i=Number(img.dataset.i||0)+1;
  if(i<l.length){img.dataset.i=i;img.src=img.dataset.base+'.'+l[i];return;}
  const m=document.createElement('div');m.className='mono';m.style.background=img.dataset.col;m.textContent=img.dataset.ini;m.setAttribute('role','img');m.setAttribute('aria-label',img.alt||'');img.replaceWith(m);}
function logoIni(n){const a=String(n).match(/\(([A-Za-z]{2,5})\)/);if(a)return a[1].slice(0,3).toUpperCase();const p=String(n).replace(/\(.*?\)/g,' ').replace(/\b(banco|del|de|la|los|el|y|s\.a\.|financiero|sistema|gobierno|ecuador)\b/gi,' ').trim().split(/\s+/).filter(Boolean);return (p.length>1?p[0][0]+p[1][0]:(p[0]||'?').slice(0,2)).toUpperCase();}
function logoCol(n){let h=0;for(const c of String(n))h=(h*31+c.charCodeAt(0))>>>0;return `hsl(${h%360} 45% 38%)`;}
function logoImg(base,exts,nombre){return `<img src="${base}.${exts.split(',')[0]}" data-base="${base}" data-x="${exts}" data-i="0" data-ini="${esc(logoIni(nombre))}" data-col="${logoCol(nombre)}" alt="${esc(nombre)}" loading="lazy" decoding="async" onerror="logoErr(this)">`;}
function slugEnt(n){const t=String(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const k=[[/bce|banco central|sistema financiero/,'bce'],[/miti|gobierno/,'miti-miti'],[/biess|iess/,'biess'],[/bolivariano/,'bolivariano'],[/pichincha/,'pichincha'],[/guayaquil/,'guayaquil'],[/pacifico/,'pacifico'],[/produbanco/,'produbanco'],[/internacional/,'internacional'],[/ruminahui|bgr/,'bgr'],[/procredit/,'procredit'],[/austro/,'austro'],[/machala/,'machala'],[/solidario/,'solidario'],[/loja/,'loja'],[/amazonas/,'amazonas'],[/delbank/,'delbank'],[/citibank/,'citibank']].find(x=>x[0].test(t));
  return k?k[1]:t.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function slugMercado(x){if(x.clave.startsWith('accion_'))return x.clave.slice(7);if(x.clave.startsWith('metal_'))return x.clave.slice(6);const m=String(x.etiqueta).match(/\(([A-Za-z0-9]{2,6})\)\s*$/);return m?m[1].toLowerCase():x.clave;}

/* ── Mercados: criptomonedas · metales · acciones (se actualizan solos) ── */
let MERC_SUB='cripto',MERC_DATA=null;
const MERC_SUBS=[['cripto','Criptomonedas'],['metales','Metales'],['acciones','Acciones']];
const fprecio=(v,u)=>{const n=Number(v);if(!Number.isFinite(n))return '—';const d=n>=1000?2:n>=1?2:4;return n.toLocaleString('es-EC',{minimumFractionDigits:d,maximumFractionDigits:d});};
function hace(iso){const t=Date.parse(iso);if(!Number.isFinite(t))return 'sin fecha';const m=Math.max(0,Math.round((Date.now()-t)/60000));return m<1?'hace menos de 1 min':m<60?`hace ${m} min`:m<48*60?`hace ${Math.round(m/60)} h`:`hace ${Math.floor(m/1440)} días`;}
function bolsaAbiertaWeb(){try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date()).map(x=>[x.type,x.value]));if(p.weekday==='Sat'||p.weekday==='Sun')return false;const m=(Number(p.hour)%24)*60+Number(p.minute);return m>=570&&m<960;}catch(e){return false;}}
function chgHtml(v){if(v===null||v===undefined||!Number.isFinite(Number(v)))return '';const n=Number(v),c=n>0?'up':n<0?'dn':'';return `<span class="chg ${c}" title="Variación respecto al cierre o a las últimas 24 h">${n>0?'▲':n<0?'▼':'■'} ${fnum(Math.abs(n),2)} %</span>`;}
function mercCard(x,sufijo){
  const viejo=x.estado_frescura==='desactualizado';
  const sym=x.clave.startsWith('accion_')?`<span class="tk-tag">${esc(x.clave.slice(7).toUpperCase())}</span>`:'';
  return `<article class="mk"><div class="mkimg">${logoImg('img/mercados/'+slugMercado(x),'svg',x.etiqueta)}</div><div class="mk-h"><b>${esc(x.etiqueta)}</b>${sym||chgHtml(x.variacion)}</div>
  <div class="mk-p">US$ ${fprecio(x.valor)}<small>${esc(sufijo||'')}</small></div>
  ${sym?`<div>${chgHtml(x.variacion)}</div>`:''}
  <small><span class="dotv${viejo?' off':''}"></span>${viejo?'Revisar antigüedad · ':''}Actualizado ${esc(hace(x.actualizado_en))}</small>
  <small>${esc(x.nota||'')}</small>
  <button class="srvbtn" style="margin-top:6px" onclick="verHistorialIndicador('${esc(x.clave)}')">Ver evolución</button></article>`;
}
function mercPintar(b){
  if(!b||!MERC_DATA)return;
  const top=b.scrollTop,j=MERC_DATA,lista=j[MERC_SUB]||[];
  const pills=`<div class="subpills" role="tablist">${MERC_SUBS.map(t=>`<button role="tab" aria-selected="${t[0]===MERC_SUB}" class="${t[0]===MERC_SUB?'on':''}" onclick="mercSub('${t[0]}')">${t[1]}</button>`).join('')}</div>`;
  const abierta=bolsaAbiertaWeb();
  const estado={cripto:'Mercado 24 horas · se actualiza cada pocos minutos · fuente CoinGecko',metales:'Precio spot por onza troy en dólares · se actualiza cada pocos minutos',acciones:`<span class="dotv${abierta?'':' off'}"></span>Bolsa de EE. UU. ${abierta?'abierta':'cerrada'} (lun–vie, 9:30–16:00 hora de Nueva York). ${abierta?'Cotizaciones con hasta 15 min de retraso.':'Se muestra la última cotización.'}`}[MERC_SUB];
  const suf={cripto:'',metales:'/ onza',acciones:''}[MERC_SUB];
  const ayuda={cripto:'Las 3 criptomonedas de mayor capitalización de mercado (sin stablecoins). Pueden cambiar de puesto.',metales:'Oro, plata y platino.',acciones:'Las 8 empresas más valiosas de la bolsa de EE. UU. por capitalización de mercado.'}[MERC_SUB];
  b.innerHTML=`<div class="econtop"><div><h4>Mercados</h4><p class="srvhelp">${ayuda} Datos informativos: no constituyen asesoría de inversión.</p></div><button class="srvbtn" onclick="srvMercados(document.getElementById('srvBody'))">Actualizar</button></div>${pills}<div class="mkst">${estado}</div>`
   +(j.aviso?`<div class="srvmsg">${esc(j.aviso)}</div>`:lista.length?`<div class="mkgrid">${lista.map(x=>mercCard(x,suf)).join('')}</div>`:`<div class="srvmsg">${(j.fallos||[]).length?'Las fuentes de este grupo no respondieron por ahora y se reintentará automáticamente. Puedes pulsar “Actualizar” en unos minutos.':'Cargando los primeros datos de este grupo… vuelve a intentarlo en unos segundos.'}</div>`)
   +`<div class="srvact" style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0"><button class="srvbtn" onclick="srvTab('indicadores')">← Indicadores de Ecuador</button><button class="srvbtn" onclick="srvTab('tasas')">Tasas de interés por banco →</button></div>`
   +(lista.length&&MERC_SUB==='acciones'&&lista.length<8?`<div class="rd-note">Se muestran ${lista.length} de 8 empresas: las demás se completarán en la siguiente actualización.</div>`:'')
   +`<div class="rd-note">Fuentes públicas gratuitas (CoinGecko, Gold-API, Yahoo Finance y Stooq). Si una fuente no responde, se conserva el último valor y se indica su antigüedad. Los precios pueden diferir de los de tu casa de valores o plataforma.</div>`;
  b.scrollTop=top;
}
function mercSub(k){MERC_SUB=k;mercPintar(document.getElementById('srvBody'));}
async function mercCargar(){const r=await fetch(`${API}/mercados`,{cache:'no-store'});if(!r.ok)throw new Error('mercados');MERC_DATA=await r.json();}
async function srvMercados(b){
  if(!MERC_DATA)b.innerHTML='<div class="srvmsg">Consultando mercados…</div>';
  await mercCargar();mercPintar(b);
  if(!b.isConnected)return;
  clearInterval(SRV_TIMER);
  SRV_TIMER=setInterval(async()=>{if(SRV_TAB!=='mercados'||document.hidden)return;try{await mercCargar();mercPintar(b);}catch(e){}},60000);
}

/* ── Tasas de interés: hipotecario · ahorros · plazo fijo (por entidad) ── */
let TASA_SUB='hipotecario',TASA_DATA=null;
const TASA_SUBS=[['hipotecario','Préstamo hipotecario'],['ahorro','Cuentas de ahorro'],['plazo_fijo','Plazo fijo']];
const TASA_ENT={sistema:'Promedio oficial',banco:'Banco',cooperativa:'Cooperativa',publico:'Banca pública'};
const fpct=v=>`${fnum(v,2)} %`;
const ffecha=f=>{try{return new Date(f+'T12:00:00').toLocaleDateString('es-EC',{day:'numeric',month:'short',year:'numeric'});}catch(e){return f;}};
function fTasa(x){
  if(x.tipo==='hipotecario'&&x.categoria_entidad==='sistema'&&x.tasa_max!==null&&x.tasa_max!==x.tasa)return `${fpct(x.tasa)}<small>referencial · máx. ${fpct(x.tasa_max)}</small>`;
  if(x.tasa_max!==null&&x.tasa_max!==undefined&&x.tasa_max!==x.tasa)return `${fpct(x.tasa)} – ${fpct(x.tasa_max)}<small>según monto</small>`;
  return `${fpct(x.tasa)}<small>${x.tipo_tasa==='nominal'?'nominal':'efectiva'} anual</small>`;
}
function tasaPintar(b){
  if(!b||!TASA_DATA)return;
  const top=b.scrollTop,todas=TASA_DATA.tasas||[],rows=todas.filter(x=>x.tipo===TASA_SUB);
  const pills=`<div class="subpills" role="tablist">${TASA_SUBS.map(t=>`<button role="tab" aria-selected="${t[0]===TASA_SUB}" class="${t[0]===TASA_SUB?'on':''}" onclick="tasaSub('${t[0]}')">${E({hipotecario:'🏠 ',ahorro:'🐷 ',plazo_fijo:'📅 '}[t[0]])}${t[1]}</button>`).join('')}</div>`;
  const ents=[];const mapa=new Map();
  rows.forEach(x=>{if(!mapa.has(x.entidad)){const o={nombre:x.entidad,cat:x.categoria_entidad,filas:[]};mapa.set(x.entidad,o);ents.push(o);}mapa.get(x.entidad).filas.push(x);});
  const bancos=rows.filter(x=>x.categoria_entidad!=='sistema'&&x.estado_frescura!=='desactualizado');
  let mejor='',tasaSugerida=null,entidadSugerida='';
  if(bancos.length){
    const h=TASA_SUB==='hipotecario',val=x=>h?x.tasa:(x.tasa_max??x.tasa);
    const m=bancos.slice().sort((a,c)=>h?val(a)-val(c):val(c)-val(a))[0];
    tasaSugerida=Number(val(m));entidadSugerida=m.entidad;
    const nEnt=new Set(bancos.map(x=>x.entidad)).size;
    mejor=`<div class="best">${E('🏆 ')}<b>${h?'Menor tasa':'Mayor tasa'} publicada entre las ${nEnt} entidad${nEnt===1?'':'es'} cargada${nEnt===1?'':'s'}:</b> ${esc(m.entidad)} · ${esc(m.producto)}${m.plazo?' · '+esc(m.plazo):''} → <b>${fpct(val(m))}</b></div>`;
  }
  const card=e=>{
    const viejo=e.filas.some(x=>x.estado_frescura==='desactualizado');
    const f0=e.filas.slice().sort((a,c)=>String(c.fecha_dato).localeCompare(String(a.fecha_dato)))[0];
    const src=f0.fuente_url?`<a href="${safeUrl(f0.fuente_url)}" target="_blank" rel="noopener">${esc(f0.fuente||'Fuente')} ↗</a>`:esc(f0.fuente||'Fuente no indicada');
    return `<article class="tk"><div class="tkimg">${logoImg('img/bancos/'+slugEnt(e.nombre),'png,webp,svg,jpg',e.nombre)}</div><div class="tk-h"><b>${esc(e.nombre)}</b><span class="tk-tag">${esc(TASA_ENT[e.cat]||'Entidad')}</span></div>
    ${e.filas.map(x=>`<div class="tk-r"><span>${esc(x.producto)}${x.plazo?`<small>${esc(x.plazo)}</small>`:''}${x.condicion?`<small>${esc(x.condicion)}</small>`:''}</span><strong>${fTasa(x)}</strong></div>`).join('')}
    <div class="tk-f"><span class="dotv${viejo?' off':''}"></span>${viejo?'<b>Revisar antigüedad</b> · ':''}Dato vigente desde ${esc(ffecha(f0.fecha_dato))}<br>${src}</div></article>`;
  };
  const ayuda={hipotecario:'Tasas anuales de créditos para comprar o construir vivienda. Incluye los promedios oficiales del Banco Central y los créditos hipotecarios de cada banco.',ahorro:'Interés anual que paga cada banco por el dinero en cuentas de ahorro.',plazo_fijo:'Interés anual de las pólizas o depósitos a plazo fijo. Mientras más largo el plazo y mayor el monto, normalmente mayor la tasa.'}[TASA_SUB];
  b.innerHTML=`<div class="econtop"><div><h4>Tasas de interés en Ecuador</h4><p class="srvhelp">${ayuda}</p></div></div>${pills}${TASA_DATA.aviso?`<div class="srvmsg">${esc(TASA_DATA.aviso)}</div>`:''}${mejor}`
   +(ents.length?`<div class="tkgrid">${ents.map(card).join('')}</div>`:(TASA_DATA.aviso?'':'<div class="srvmsg">Todavía no hay tasas cargadas para esta categoría.</div>'))
   +(TASA_SUB==='hipotecario'?`<section class="simbox"><h4>Simulador de crédito hipotecario</h4><p class="srvhelp">Calcula una cuota mensual estimada con sistema de amortización francés. ${Number.isFinite(tasaSugerida)&&tasaSugerida>0?`Como referencia se precargó ${esc(entidadSugerida)} (${fpct(tasaSugerida)}); puedes cambiar la tasa.`:'Ingresa la tasa anual que te ofrece la entidad.'}</p>
   <div class="simgrid"><label class="simfield">Monto del préstamo (USD)<input id="simMonto" type="number" min="1000" max="5000000" step="1000" value="100000" inputmode="decimal"></label>
   <label class="simfield">Tasa anual (%)<input id="simTasa" type="number" min="0" max="100" step="0.01" value="${Number.isFinite(tasaSugerida)&&tasaSugerida>0?tasaSugerida:''}" placeholder="Ej. 8.5" inputmode="decimal"></label>
   <label class="simfield">Plazo (años)<input id="simAnios" type="number" min="1" max="40" step="1" value="20" inputmode="numeric"></label></div>
   <button class="srvbtn" onclick="calcularHipoteca()">Calcular cuota estimada</button><div id="simResultado" aria-live="polite"></div>
   <p class="rd-note" style="margin-top:12px">Estimación informativa: no incluye seguros, gastos legales, avalúo, impuestos, comisiones ni condiciones especiales del crédito. La cuota real debe confirmarse con la entidad financiera.</p></section>`:'')
   +`<div class="srvact" style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0"><button class="srvbtn" onclick="srvTab('indicadores')">← Indicadores de Ecuador</button><button class="srvbtn" onclick="srvTab('mercados')">Mercados →</button></div>`
   +`<div class="rd-note">Los promedios y topes del Banco Central se actualizan solos cada mes. Las tasas de cada banco las publica la propia entidad en su tarifario mensual y no existe una fuente pública única que las unifique, por eso cada dato muestra su fuente y fecha. Son referenciales: pueden variar según monto, plazo, canal y perfil del cliente. Confirma siempre en la entidad antes de decidir. Solo aparecen las entidades ya verificadas.</div>`;
  b.scrollTop=top;
}
function calcularHipoteca(){
  const leer=id=>{const el=document.getElementById(id);if(!el)return NaN;const raw=String(el.value??'').trim().replace(/\s/g,'').replace(',','.');return raw===''?NaN:Number(raw);};
  const monto=leer('simMonto'),tasa=leer('simTasa'),anios=leer('simAnios'),out=document.getElementById('simResultado');
  if(!out)return;
  if(!Number.isFinite(monto)||monto<1000||monto>5000000||!Number.isFinite(tasa)||tasa<0||tasa>100||!Number.isInteger(anios)||anios<1||anios>40){out.innerHTML='<p class="srvmsg" role="alert">Revisa los datos: monto entre USD 1.000 y 5.000.000, tasa entre 0 y 100 %, y plazo entre 1 y 40 años.</p>';return;}
  const meses=anios*12,i=tasa/1200;
  const cuota=i===0?monto/meses:monto*i/(1-Math.pow(1+i,-meses));
  const total=cuota*meses,interes=Math.max(0,total-monto);
  const usd=n=>new Intl.NumberFormat('es-EC',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
  const nMeses=new Intl.NumberFormat('es-EC',{maximumFractionDigits:0}).format(meses);
  out.innerHTML=`<div class="simresults"><div class="simresult"><small>Cuota mensual estimada</small><b>${usd(cuota)}</b></div><div class="simresult"><small>Total pagado al final</small><b>${usd(total)}</b></div><div class="simresult"><small>Intereses estimados</small><b>${usd(interes)}</b></div></div><p class="srvhelp" style="margin-top:9px">Cálculo para ${nMeses} cuotas mensuales a ${fpct(tasa)} anual. No constituye una oferta ni aprobación de crédito.</p>`;
}
function tasaSub(k){TASA_SUB=k;tasaPintar(document.getElementById('srvBody'));}
async function srvTasas(b){
  b.innerHTML='<div class="srvmsg">Consultando tasas de interés…</div>';
  const r=await fetch(`${API}/tasas`,{cache:'no-store'});if(!r.ok)throw new Error('tasas');
  TASA_DATA=await r.json();tasaPintar(b);
}

/* ── Economía: modelo cambiario con fecha, hora y fuente · billetes ── */
const MON=[['USD','Dólar estadounidense','','usd','Moneda de Ecuador','Billete de 100 dólares'],['EUR','Euro (España y Europa)','','eur','En España se usa el euro; la peseta ya no circula','Billete de 100 euros'],['JPY','Yen japonés','','jpy','','Billete de 100 yenes (serie histórica)'],['ARS','Peso argentino','','ars','Tipo de cambio oficial referencial','Billete de 2.000 pesos'],['COP','Peso colombiano','','cop','','Billete de 1.000 pesos'],['PEN','Sol peruano','','pen','','Billete de 100 soles'],['BRL','Real brasileño','','brl','','Billete de 100 reales'],['MXN','Peso mexicano','','mxn','','Billete de 200 pesos']];
const dec=c=>(c==='JPY'||c==='COP')?0:2;
let FX=null,FXSEL='EUR',FXLADO='usd';
/* Acepta 1000 · 1.000 · 1.000,50 · 1,000.50 · 12,5 · 12.5 */
function fxNum(t){t=String(t).replace(/[^0-9.,]/g,'');const p=t.lastIndexOf('.'),c=t.lastIndexOf(',');
  if(p>=0&&c>=0){const d=p>c?'.':',';t=t.split(d==='.'?',':'.').join('').replace(d,'.');}
  else if(p>=0||c>=0){const sep=p>=0?'.':',',x=t.split(sep);const miles=x.length>2||(sep==='.'&&x[1].length===3&&x[0]!=='0'&&x[0]!=='');t=x.join(miles?'':'.');}
  return parseFloat(t);}
/* lado: 'usd' = de dólares a la moneda · 'otra' = de la moneda a dólares */
function srvConv(){if(!FX)return;
  const r=FX[FXSEL],c=FXSEL,aUsd=FXLADO==='otra',v=fxNum(document.getElementById('fxIn').value);
  document.getElementById('fxLbl').textContent='Escribe la cantidad en '+(aUsd?c:'dólares (USD)');
  const d1=document.getElementById('fxDe'),d2=document.getElementById('fxA');
  d1.textContent='Dólares → '+c;d2.textContent=c+' → Dólares';
  d1.setAttribute('aria-pressed',String(!aUsd));d2.setAttribute('aria-pressed',String(aUsd));
  const out=document.getElementById('fxRes');
  if(!isFinite(v)){out.textContent='—';return;}
  const usd=aUsd?v/r:v,otra=aUsd?v:v*r,tu=fnum(usd,2)+' USD',to=fnum(otra,dec(c))+' '+c;
  out.textContent=aUsd?to+' = '+tu:tu+' = '+to;}
function srvDir(l){FXLADO=l;srvConv();}
const fxImg=m=>`<figure class="bnote"><div class="bnimg"><img src="img/billetes/${m[3]}.webp" alt="${esc(m[5])}" width="360" height="200" decoding="async"></div><figcaption>${esc(m[5])}</figcaption></figure>`;
/* Descarga los billetes en segundo plano para que ya estén listos al abrir Monedas */
addEventListener('load',()=>setTimeout(()=>{if(!navigator.connection?.saveData)MON.forEach(m=>{new Image().src=`img/billetes/${m[3]}.webp`;});},2500));
function srvMoneda(c){FXSEL=c;const s=document.getElementById('fxSel');s.value=c;
  document.querySelectorAll('#srvBody .ccard').forEach(e=>e.classList.toggle('sel',e.dataset.c===c));srvConv();}
async function srvEcon(b){
  let ra=null,tl=0,tn=0;
  try{const j=await (await fetch('https://open.er-api.com/v6/latest/USD')).json();if(j&&j.rates){ra=j.rates;tl=j.time_last_update_unix||0;tn=j.time_next_update_unix||0;}}catch(e){}
  const fe=u=>new Date(u*1000).toLocaleString('es-EC',{timeZone:'America/Guayaquil',weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
  const ahora=new Date().toLocaleTimeString('es-EC',{timeZone:'America/Guayaquil',hour:'2-digit',minute:'2-digit'});
  FX=ra;FXLADO='usd';
  const lista=MON.filter(m=>m[0]!=='USD'&&ra&&ra[m[0]]);
  const card=m=>{const r=ra[m[0]];
    return `<button type="button" class="ccard${m[0]===FXSEL?' sel':''}" data-c="${m[0]}" onclick="srvMoneda('${m[0]}');document.getElementById('fxBox').scrollIntoView({behavior:'smooth',block:'center'})">
      ${fxImg(m)}
      <div class="cin"><h5>${esc(m[1])} <em>${m[0]}</em></h5>${m[4]?`<small class="cnote">${esc(m[4])}</small>`:''}
      <div class="crt">1 USD = <b>${fnum(r,r<10?3:r<1000?2:0)} ${m[0]}</b></div>
      <div class="cinv">1 ${m[0]} = ${fnum(1/r,r>100?5:4)} USD</div></div></button>`;};
  const conv=ra?`<div class="fxbox" id="fxBox">
    <select id="fxSel" aria-label="Moneda" onchange="srvMoneda(this.value)">${lista.map(m=>`<option value="${m[0]}" ${m[0]===FXSEL?'selected':''}>${esc(m[1])} · ${m[0]}</option>`).join('')}</select>
    <div class="fxdir"><button type="button" id="fxDe" onclick="srvDir('usd')"></button><button type="button" id="fxA" onclick="srvDir('otra')"></button></div>
    <label><span id="fxLbl"></span><input id="fxIn" type="text" inputmode="decimal" autocomplete="off" value="100" oninput="srvConv()"></label>
    <p id="fxRes" aria-live="polite"></p></div>`:'';
  const base=`<div class="ccard">${fxImg(MON[0])}<div class="cin"><h5>${esc(MON[0][1])} <em>USD</em></h5><small class="cnote">${esc(MON[0][4])}</small><div class="crt">Base de comparación</div></div></div>`;
  b.innerHTML=`<div class="econtop"><div><h4>Conversor de monedas</h4><p class="srvhelp">Convierte en los dos sentidos: escribe en dólares o en la otra moneda.</p></div></div>`
   +(ra?`<div class="srcbar"><div><small>Última actualización del modelo</small><b class="fd">${tl?esc(fe(tl)):'—'} <em>(hora de Ecuador)</em></b></div><div><small>Próxima actualización</small><b class="fd">${tn?esc(fe(tn)):'—'}</b></div><div><small>Fuente</small><b>ExchangeRate-API · open.er-api.com</b></div><div><small>Consultado en EcuaNews</small><b>hoy a las ${esc(ahora)}</b></div></div>
   ${conv}<h4 class="fxh">Tipos de cambio · toca una moneda para convertir</h4><div class="cgrid">${base}${lista.map(card).join('')}</div>
   <div class="rd-note">Tipo de cambio referencial de mercado, calculado una vez al día: no es una cotización para operar ni la tasa de ningún banco; las casas de cambio suelen dar menos por tu dinero. <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Rates By Exchange Rate API</a>. Imágenes de billetes en miniatura, solo ilustrativas.</div>`:'<div class="srvmsg">No se pudo cargar el modelo cambiario. Intenta de nuevo en un momento.</div>')
   +`<div class="srvact"><button class="srvbtn" onclick="srvTab('indicadores')">Ver indicadores económicos de Ecuador →</button></div>`;
  srvConv();
}

/* ── Clima ampliado: 7 días, cualquier ciudad ── */
function srvClimaSel(v){srvClima(document.getElementById('srvBody'),v).catch(()=>{});}
async function srvClima(b,key){
  key=key||(ciudad!=='todas'&&WX_CITIES[ciudad]?ciudad:'quito');
  const [la,lo,nom]=WX_CITIES[key];
  const p=new URLSearchParams({latitude:la,longitude:lo,current:'temperature_2m,weathercode',daily:'weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,uv_index_max,windspeed_10m_max',timezone:'America/Guayaquil',forecast_days:7});
  const r=await fetch('https://api.open-meteo.com/v1/forecast?'+p);if(!r.ok)throw new Error('clima');
  const j=await r.json(),d=j.daily,c=j.current||{},av=[];
  d.time.forEach((t,i)=>{const dia=new Date(t+'T12:00:00').toLocaleDateString('es-EC',{weekday:'long'});
    if((d.precipitation_probability_max[i]||0)>=80||(d.precipitation_sum[i]||0)>=20)av.push(`Lluvias fuertes probables el ${dia}`);
    if((d.uv_index_max[i]||0)>=11)av.push(`Radiación UV extrema el ${dia}`);
    if((d.windspeed_10m_max[i]||0)>=45)av.push(`Vientos fuertes el ${dia}`);});
  const ci=wxInfo(c.weathercode);
  b.innerHTML=`<div class="clitop"><select class="srvsel" onchange="srvClimaSel(this.value)" aria-label="Ciudad">${Object.keys(WX_CITIES).map(k=>`<option value="${esc(k)}" ${k===key?'selected':''}>${esc(WX_CITIES[k][2])}</option>`).join('')}</select>
   <div class="wnow"><span class="wi">${ci[0]}</span><b>${Math.round(c.temperature_2m)}°</b><span>${esc(ci[1])} ahora en ${esc(nom)}</span></div></div>`
   +(av.length?`<div class="wav">${[...new Set(av)].slice(0,4).map(x=>'⚠️ '+esc(x)).join('<br>')}</div>`:'')
   +`<div class="wgrid">${d.time.map((t,i)=>{const w=wxInfo(d.weathercode[i]);const dia=i===0?'Hoy':new Date(t+'T12:00:00').toLocaleDateString('es-EC',{weekday:'short',day:'numeric'});return `<div class="wc"><span class="wd">${esc(dia)}</span><span class="wi">${w[0]}</span><span class="wtx">${esc(w[1])}</span><span class="wt"><b>${Math.round(d.temperature_2m_max[i])}°</b> / ${Math.round(d.temperature_2m_min[i])}°</span><span class="wp">💧 ${d.precipitation_probability_max[i]??0}%${d.precipitation_sum[i]?'<br>'+(+d.precipitation_sum[i]).toFixed(1)+' mm':''}</span><span class="wu">UV ${Math.round(d.uv_index_max[i]||0)} · 💨 ${Math.round(d.windspeed_10m_max[i]||0)} km/h</span></div>`;}).join('')}</div>
   <div class="rd-note">Pronóstico de modelo (Open-Meteo). Los avisos son automáticos y no reemplazan las alertas oficiales del INAMHI.</div>`;
}

/* ═════════ FRANJA DE SERVICIOS: visible en la portada, con datos en vivo ═════════ */
const SC={};
async function scGet(k,fn,ttl=300000){const c=SC[k];if(c&&Date.now()-c.t<ttl)return c.v;const v=await fn();SC[k]={t:Date.now(),v};return v;}
const STRIP=[['emerg','🚨','Emergencias'],['clima','⛅','Clima'],['indicadores','📊','Indicadores'],['mercados','💹','Mercados'],['tasas','🏦','Tasas de interés'],['deportes','⚽','Deportes en vivo'],['mapa','🗺️','Mapa de noticias']];
function stripBase(){
  const el=document.getElementById('srvStrip');if(!el)return;
  el.innerHTML=`<div class="strip-h"><h3>Servicios de EcuaNews</h3><button class="strip-all" onclick="openSrv()">Ver todo →</button></div><div class="strip-g">${STRIP.map(s=>`<button class="sc" id="sc-${s[0]}" onclick="openSrv('${s[0]}')"><span class="sc-i" aria-hidden="true">${s[1]}</span><span class="sc-t">${s[2]}</span><span class="sc-v">Cargando…</span><span class="sc-s"></span></button>`).join('')}</div>`;
}
function scSet(k,v,s,cls){const e=document.getElementById('sc-'+k);if(!e)return;e.querySelector('.sc-v').innerHTML=v;e.querySelector('.sc-s').innerHTML=s||'';e.className='sc'+(cls?' '+cls:'');}
async function stripLoad(){
  if(!document.getElementById('sc-emerg'))stripBase();
  const wk=(ciudad!=='todas'&&WX_CITIES[ciudad])?ciudad:'quito';
  const J=async u=>{const r=await fetch(u);if(!r.ok)throw new Error('http');return r.json();};
  await Promise.allSettled([
    (async()=>{
      const ini=new Date(Date.now()-3*864e5).toISOString().slice(0,10);
      const f=(await scGet('sismos',()=>getSismos(3),600000)).slice().sort((a,b)=>b.mag-a.mag),top=f[0];
      let OFi=[];try{OFi=(await scGet('emof',()=>J(`${API}/emergencias`),120000)).items||[];}catch(e){}
      const rec=CUR.filter(n=>EMERG_RE.test(nrm(n.titulo))&&!NEG_RE.test(nrm(n.titulo))),sev=Math.max(top?sevSismo(top.mag):0,...rec.map(n=>sevNota(nrm((n.titulo||'')+' '+(n.resumen||'')))),...OFi.map(o=>o.nivel),0);
      const nav=rec.length+OFi.length;scSet('emerg',top?`Sismo M${(+top.mag).toFixed(1)}`:OFi.length?'Aviso oficial':'Sin sismos relevantes',`${top?timeAgo(new Date(top.t).toISOString())+' · ':''}${nav} aviso${nav===1?'':'s'} hoy`,sev?'sev'+sev:'');
    })(),
    (async()=>{
      const [la,lo,nom]=WX_CITIES[wk];
      const j=await scGet('wx-'+wk,()=>J('https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({latitude:la,longitude:lo,current:'temperature_2m,weathercode',daily:'precipitation_probability_max',timezone:'America/Guayaquil',forecast_days:1})),600000);
      const w=wxInfo(j.current.weathercode);
      scSet('clima',`${w[0]} ${Math.round(j.current.temperature_2m)}°`,`${esc(nom)} · lluvia ${j.daily.precipitation_probability_max[0]??0}%`);
    })(),
    (async()=>{
      const j=await scGet('fx',()=>J('https://open.er-api.com/v6/latest/USD'),1800000);
      scSet('econ',`1 USD = ${fnum(j.rates.EUR,3)} EUR`,`COP ${fnum(j.rates.COP,0)} · JPY ${fnum(j.rates.JPY,1)}`);
    })(),
    (async()=>{
      const j=await scGet('merc',()=>J(`${API}/mercados`),120000),c=(j.cripto||[])[0],o=(j.metales||[]).find(x=>x.clave==='metal_oro');
      if(!c&&!o){scSet('mercados','Ver detalle','Cripto, metales y bolsa');return;}
      const sy=c?(c.etiqueta.match(/\(([^)]+)\)/)||[])[1]||'':'';
      scSet('mercados',c?`${esc(sy)} US$ ${fprecio(c.valor)}`:`Oro US$ ${fprecio(o.valor)}`,`${c&&c.variacion!=null?(c.variacion>=0?'▲ ':'▼ ')+fnum(Math.abs(c.variacion),2)+' % · ':''}${o&&c?'oro US$ '+fprecio(o.valor):'Cripto, metales y bolsa'}`);
    })(),
    (async()=>{scSet('tasas','Compara bancos','Hipoteca · ahorro · plazo fijo');})(),
    (async()=>{
      const j=await scGet('dep',()=>J(`${API}/deportes`),90000);const P=(j.partidos||[]),pr=P.filter(p=>p.principal);
      const vivo=P.filter(p=>p.estado==='in'),hoy=P.filter(p=>p.estado==='pre'&&new Date(p.fecha).toDateString()===new Date().toDateString());
      scSet('deportes',vivo.length?`${vivo.length} en vivo`:hoy.length?`${hoy.length} hoy`:'Sin partidos ahora',`${pr.length} en ligas principales`,vivo.length?'live':'');
    })(),
    (async()=>{
      const j=await scGet('prov',()=>J(`${API}/provincias`),600000);const t=(j.provincias||[]).slice().sort((a,b)=>b.total-a.total)[0];
      scSet('mapa',t?esc(t.nombre):'—',t?`${t.total} noticias · 48 h`:'');
    })(),
  ]);
  STRIP.forEach(s=>{const e=document.getElementById('sc-'+s[0]);if(e&&e.querySelector('.sc-v').textContent==='Cargando…')e.querySelector('.sc-v').textContent='Ver detalle';});
}

/* ═════════ BÚSQUEDA AVANZADA (medio y fecha) ═════════ */
let FUENTES_OK=false;
async function loadFuentes(){
  if(FUENTES_OK)return;FUENTES_OK=true;
  try{
    const j=await (await fetch(`${API}/fuentes`)).json(),s=document.getElementById('qFuente');if(!s)return;
    (j.fuentes||[]).filter(f=>f.id&&f.nombre).sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre),'es')).forEach(f=>{const o=document.createElement('option');o.value=f.id;o.textContent=f.nombre;s.appendChild(o);});
  }catch(e){FUENTES_OK=false;}
}
function applyFilters(){pagina=0;fetchNews();markSearch();}

/* ═════════ NAVEGACIÓN COMPACTA · MENÚ MÓVIL · BÚSQUEDA ═════════ */
const CITIES=[['todas','🇪🇨','Todo el país'],['quito','🏔️','Quito'],['guayaquil','🌊','Guayaquil'],['manta','⚓','Manta'],['portoviejo','🏙️','Portoviejo'],['cuenca','🏛️','Cuenca'],['santo domingo','🌿','Sto. Domingo'],['ambato','🌄','Ambato'],['loja','🎵','Loja'],['esmeraldas','🌴','Esmeraldas'],['machala','🍌','Machala'],['ibarra','🏘️','Ibarra']];
const CATS=[['todas',null,'Todas'],['parati','star','Para ti'],['seguridad','shield','Seguridad'],['politica','landmark','Política'],['economia','dollar','Economía'],['internacional','globe','Internacional'],['transito','car','Tránsito'],['salud','health','Salud'],['educacion','book','Educación'],['deportes','ball','Deportes'],['tecnologia','laptop','Tecnología'],['farandula','star','Farándula']];
function buildNav(){
  const sn=document.getElementById('snav');
  sn.innerHTML=`<label class="cityw" id="cityWrap">${I('pin')}<select class="citysel" id="citySel" aria-label="Ciudad" onchange="setCity(this.value)">${CITIES.map(c=>`<option value="${c[0]}">${E(c[1]+' ')}${c[2]}</option>`).join('')}</select></label>
  <div class="catrow" id="catRow"><button class="catb srvpill" onclick="srvEntrada()">${I('globe')} Servicios</button>${CATS.map(c=>`<button class="catb${c[0]==='farandula'?' fan':''}" data-cat="${c[0]}" onclick="pickCat('${c[0]}')">${c[1]?I(c[1])+' ':''}${c[2]}</button>`).join('')}</div>`;
  syncNavUI();
}
const MQ=window.matchMedia('(max-width:760px)');
const ACT_IDS=['btnSrv','btnHist','btnArchive','btnFav','btnCob','btnSeg','btnBell','btnInstall','btnShare','btnAcct','btnTheme','btnRef'];
function placeNav(){
  const mob=MQ.matches;
  const cityW=document.getElementById('cityWrap'),catRow=document.getElementById('catRow'),st=document.getElementById('statusbar');
  if(!cityW||!catRow)return;
  if(mob){
    document.getElementById('drCity').appendChild(cityW);
    document.getElementById('drCats').appendChild(catRow);
    const dr=document.getElementById('drActions');ACT_IDS.forEach(id=>{const b=document.getElementById(id);if(b)dr.appendChild(b);});
    document.getElementById('drStatus').appendChild(st);
  }else{
    document.getElementById('snav').appendChild(cityW);document.getElementById('sbCatsIn').appendChild(catRow);
    const h=document.getElementById('hActs'),menu=document.getElementById('btnMenu');
    ACT_IDS.forEach(id=>{const b=document.getElementById(id);if(b)h.insertBefore(b,menu);});
    document.getElementById('sbStatus').appendChild(st);
    closeDrawer();
  }
  setHH();
}
function setHH(){
  const h=document.querySelector('header'),b=document.getElementById('subbar'),r=document.documentElement.style;
  if(h)r.setProperty('--hh',h.offsetHeight+'px');
  if(b)r.setProperty('--sbh',b.offsetHeight+'px');
}
(function(){ // las categorías se ocultan al bajar y reaparecen al subir
  let last=window.scrollY||0;
  window.addEventListener('scroll',()=>{
    const y=window.scrollY||0,b=document.getElementById('subbar');if(!b)return;
    if(y>last+6&&y>180)b.classList.add('cat-hide');
    else if(y<last-6||y<120)b.classList.remove('cat-hide');
    last=y;
  },{passive:true});
})();
function openDrawer(){
  document.getElementById('drawer').classList.add('open');document.getElementById('drawerOv').classList.add('show');
  document.body.style.overflow='hidden';loadTrends();loadWeather();
}
function closeDrawer(){
  const d=document.getElementById('drawer'),o=document.getElementById('drawerOv');if(!d)return;
  d.classList.remove('open');o.classList.remove('show');document.body.style.overflow='';
}
function markSearch(){
  const q=document.getElementById('q'),p=document.getElementById('searchPop');
  const fd=document.getElementById('qDesde'),ff=document.getElementById('qFuente');
  document.getElementById('btnSearch').classList.toggle('on',!!q.value.trim()||(fd&&fd.value)||(ff&&ff.value)||p.classList.contains('show'));
}
function toggleSearch(force){
  const p=document.getElementById('searchPop');
  const open=force===undefined?!p.classList.contains('show'):force;
  p.classList.toggle('show',open);markSearch();
  if(open){loadFuentes();setTimeout(()=>document.getElementById('q').focus(),30);}
}
function clearSearch(){const q=document.getElementById('q');q.value='';debounceSearch();q.focus();}
document.addEventListener('click',e=>{
  const p=document.getElementById('searchPop');
  if(p&&p.classList.contains('show')&&!e.target.closest('#searchPop,#btnSearch'))toggleSearch(false);
});
buildNav();placeNav();
if(MQ.addEventListener)MQ.addEventListener('change',placeNav);
if(window.ResizeObserver){const ro=new ResizeObserver(setHH);ro.observe(document.querySelector('header'));ro.observe(document.getElementById('subbar'));}
window.addEventListener('resize',setHH);window.addEventListener('load',setHH);

fillIcons();
applyThemeUI();
startAds();
renderSponsor();
setInterval(()=>fetchNews(false),10*60*1000);
fetchNews();
const vistaInicial=new URLSearchParams(location.search).get('vista');if(vistaInicial==='resumen')setTimeout(openBrief,900);else if(vistaInicial==='coberturas')setTimeout(openCoverage,900);
stripBase();setTimeout(stripLoad,700);setInterval(stripLoad,5*60*1000);

/* Aviso cuando el service worker muestra datos guardados porque el servidor tarda */
let avisoGuardado=0;
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.tipo==='datos-guardados'&&Date.now()-avisoGuardado>60000){avisoGuardado=Date.now();showToast('El servidor está tardando: ves los últimos datos guardados');}});
navigator.serviceWorker?.startMessages?.();
