/* ============================================================
   O PRIMEIRO ACTO — a cara do xogo.

   Todo o que un xogador novo ve, de principio a fin: portada, intro,
   orde de traballo, batalla a pantalla completa, peche, caderno e a
   seguinte operación. A maquinaria das operacións segue en 22; aquí só
   se ENVOLVE, non se reescribe: quitando este ficheiro do index.html o
   xogo volve ser exactamente o de antes.

   TRES REGRAS:
   1. Láminas fixas con ambiente. Nada de monicreques.
   2. Cada cousa que o xogador ten que saber fáiselle FACER, non ler.
   3. Todo se pode saltar, agás poñer o nome.
   ============================================================ */
const AAA = {en:false, cap:0, vistos:0, marcas:[], cine:null, pausa:false, paso:0, pasoT:0, lista:null, hudT:0, dom:null, musica:null, amb:null};
const aaaDOM = () => typeof document !== 'undefined' && typeof HTMLElement !== 'undefined' && typeof ResizeObserver !== 'undefined' && !!document.body;
const aaaE = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; };
const aaaDorme = (ms) => new Promise(r => setTimeout(r, ms));
const aaaImx = (n) => `ui/aaa/${n}.webp`;
const AAA_PORCA = '<svg viewBox="0 0 40 40" class="porca"><path d="M10 3h20l9 17-9 17H10L1 20z" fill="#e08a24" stroke="#14110f" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="20" r="7.5" fill="#241a18" stroke="#14110f" stroke-width="3"/></svg>';
const aaaPref = (k, v) => { try{ if(v === undefined) return localStorage.getItem('tuerca-aaa-'+k); localStorage.setItem('tuerca-aaa-'+k, v); }catch(e){} return v; };

/* ============================================================
   SON — música por escena, con fundido. Os ficheiros son opcionais:
   se un non está, soa a música de sempre.
   ============================================================ */
const aaaSon = {
  a:null, nome:null, vol:.42,
  pon(nome, vol){
    if(!aaaDOM() || this.nome === nome) return; this.nome = nome; const vella = this.a; this.a = null;
    if(vella) this.fundir(vella, 0, 900, () => vella.pause());
    if(!nome || aaaPref('musica') === '0') return;
    const a = new Audio('ui/aaa/son/'+nome+'.mp3'); a.loop = true; a.volume = 0; this.a = a; this.vol = vol || .42;
    const p = a.play(); if(p && p.catch) p.catch(() => { if(this.a === a){ this.a = null; this.nome = null; } }); this.fundir(a, this.vol, 1400);
  },
  fundir(a, ata, ms, fin){ const de = a.volume, t0 = performance.now(); clearInterval(a._f); a._f = setInterval(() => { const k = Math.min(1, (performance.now()-t0)/ms); try{ a.volume = Math.max(0, Math.min(1, de+(ata-de)*k)); }catch(e){} if(k >= 1){ clearInterval(a._f); if(fin) fin(); } }, 40); },
  baixar(on){ if(this.a) this.fundir(this.a, on ? this.vol*.35 : this.vol, 350); },
  golpe(nome, vol){ if(aaaPref('son') === '0') return; try{ const a = new Audio('ui/aaa/son/'+nome+'.mp3'); a.volume = vol || .7; const p = a.play(); if(p && p.catch) p.catch(() => {}); }catch(e){} },
};
/* a música vella cala mentres se está no primeiro acto */
const _aaaMusica = startMusic; startMusic = function(){ if(AAA.en || AAA.portada) return; return _aaaMusica(); };
/* unha liña de ÓPTIMA: a gravación se a hai; se non, só o texto (nunca un chío: ela non é un robot do campo) */
function aaaVoz(clave){
  aaaCalar(); if(!aaaDOM() || vozModo() !== 'full') return null; vozCargarManifest();
  const m = window._VOCES_MANIFEST, r = m && m[clave] && m[clave][I18N.lang]; if(!r) return null;
  const a = new Audio(r); a.volume = .95; aaaSon.baixar(true); a.onended = () => { if(AAA.voz === a) aaaSon.baixar(false); }; const p = a.play(); if(p && p.catch) p.catch(() => {}); AAA.voz = a; return a;
}
function aaaCalar(){ if(AAA.voz){ try{ AAA.voz.onended = null; AAA.voz.pause(); }catch(e){} AAA.voz = null; aaaSon.baixar(false); } }

/* ============================================================
   PORTADA
   ============================================================ */
function aaaCapa(id, html){ let c = document.getElementById(id); if(c) c.remove(); c = aaaE(`<div id="${id}" class="aaa-capa">${html}</div>`); document.body.appendChild(c); return c; }
function aaaPechar(id){ const c = document.getElementById(id); if(!c) return; c.classList.add('vaise'); setTimeout(() => c.remove(), 520); }
const aaaTelon = async (f) => { let t = document.getElementById('aaaTelon'); if(!t){ t = aaaE('<div id="aaaTelon"></div>'); document.body.appendChild(t); } t.classList.add('pecha'); await aaaDorme(420); await f(); await aaaDorme(90); t.classList.remove('pecha'); };

/* DÚAS PARTIDAS, DÚAS CAIXAS. A escaramuza e a campaña gardaban no mesmo sitio: perder alí
   a quen lle puxeches nome aquí sería a peor maneira de descubrilo. DATA cambia en síncrono. */
function aaaCambiar(a){
  if((DATA.campana ? 'gc' : 'esc') === a) return; aaaPref(a === 'gc' ? 'esc' : 'gc', JSON.stringify(DATA)); let n = null; try{ n = JSON.parse(aaaPref(a)); }catch(e){} DATA = n || freshData(); wipeData().then(() => saveData(DATA));
}
function aaaPortada(aoHangar){
  if(!aaaDOM()) return false;
  if(/[?&]hangar=1/.test(location.search)) return false;
  if(aoHangar) AAA.aoHangar = aoHangar; if(!DATA.campana && aaaPref('gc')) aaaCambiar('gc');
  AAA.portada = true; AAA.en = false; document.body.classList.add('aaa'); document.body.classList.remove('aaa-batalla');
  for(const i of ['hangar', 'battle', 'debrief', 'briefing', 'interludio', 'bioModal']){ const e = document.getElementById(i); if(e) e.style.display = 'none'; }
  const c = aaaCapa('aaaPortada', `
    <div class="cap f0" style="background-image:url(${aaaImx('portada_0')})"></div><div class="cap f1" style="background-image:url(${aaaImx('portada_1')})"></div>
    <div class="cap f2" style="background-image:url(${aaaImx('portada_2')})"></div><canvas class="faiscas"></canvas><div class="sombra"></div>
    <div class="esq"><img class="logo" src="${aaaImx('logo')}" alt="TUERCA"><div class="lema"></div><div class="preme"></div><nav></nav></div><div class="ver">v1.10 · AGARFAL</div>`);
  aaaPortadaMenu(c, !AAA.entrou); aaaFaiscas(c.querySelector('.faiscas'));
  const mv = (e) => { const x = e.clientX/innerWidth-.5, y = e.clientY/innerHeight-.5; c.style.setProperty('--mx', x.toFixed(3)); c.style.setProperty('--my', y.toFixed(3)); };
  c.addEventListener('mousemove', mv); if(AAA.entrou) aaaSon.pon('tema');
  return true;
}
function aaaPortadaMenu(c, agarda){
  const nav = c.querySelector('nav'), pr = c.querySelector('.preme'); c.querySelector('.lema').textContent = TXT('a.lema'); nav.innerHTML = ''; pr.textContent = '';
  if(agarda){
    pr.textContent = TXT('a.preme');
    const xa = (e) => { if(e && e.type === 'keydown' && /^(F\d+|Control|Alt|Shift|Meta)$/.test(e.key)) return; document.removeEventListener('keydown', xa); c.removeEventListener('pointerdown', xa); AAA.entrou = true; initAudio(); if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {}); aaaSon.golpe('porca', .6); aaaSon.pon('tema'); aaaPortadaMenu(c, false); };
    document.addEventListener('keydown', xa); c.addEventListener('pointerdown', xa); return;
  }
  const cap = (DATA.campana && DATA.campana.cap) || 0, it = [];
  if(cap > 0 && cap < 4) it.push(['a.continuar', () => aaaTelon(() => { AAA.portada = false; aaaPechar('aaaPortada'); aaaCapitulo(cap); }), `c.t${cap}`]);
  it.push([cap ? 'a.nova' : 'a.campana', () => cap ? aaaConfirma(c) : aaaNova(), cap ? null : 'a.sub']);
  it.push(['a.escaramuza', () => aaaTelon(async () => { if(DATA.campana){ aaaCambiar('esc'); await aaaDorme(30); } AAA.portada = false; aaaSon.pon(null); aaaPechar('aaaPortada'); document.body.classList.remove('aaa'); aaaVolta(); AAA.aoHangar ? AAA.aoHangar() : showHangar(); })]);
  it.push(['a.opcions', () => aaaOpcions(c)]);
  aaaMenu(nav, it);
}
function aaaMenu(nav, it){
  nav.innerHTML = ''; it.forEach(([k, f, sub], i) => { const b = aaaE(`<button style="animation-delay:${i*70}ms">${AAA_PORCA}<span>${TXT(k)}${sub ? `<i>${TXT(sub)}</i>` : ''}</span></button>`); b.onclick = () => { aaaSon.golpe('porca', .55); f(); }; b.onmouseenter = () => sfxT('voice_blip', 60, 'HQ'); nav.appendChild(b); });
}
/* desde o hangar da escaramuza tamén se volve á portada */
function aaaVolta(){ const h = document.getElementById('hangar'); if(!h || document.getElementById('aaaVolta')) return; const b = aaaE(`<button id="aaaVolta">◂ ${TXT('a.menu')}</button>`); b.onclick = () => aaaTelon(() => { stopMusic(); aaaPortada(); }); h.prepend(b); }
function aaaConfirma(c){ const nav = c.querySelector('nav'); aaaMenu(nav, [['a.borrarSi', aaaNova], ['a.volver', () => aaaPortadaMenu(c, false)]]); nav.prepend(aaaE(`<p>${TXT('a.borrar')}</p>`)); }
function aaaOpcions(c, volver){
  const nav = c.querySelector('nav'), re = () => aaaOpcions(c, volver), on = (k) => aaaPref(k) !== '0';
  const L = {gl:'Galego', es:'Castellano', en:'English'}, fila = (k, v, f) => { const b = aaaE(`<button class="op"><span>${TXT(k)}</span><b>${v}</b></button>`); b.onclick = () => { f(); aaaSon.golpe('porca', .5); re(); }; nav.appendChild(b); };
  nav.innerHTML = '';
  fila('a.lingua', L[I18N.lang], () => { setLang(I18N.ordem[(I18N.ordem.indexOf(I18N.lang)+1)%3]); const l = c.querySelector('.lema'); if(l) l.textContent = TXT('a.lema'); });
  fila('a.musica', TXT(on('musica') ? 'a.si' : 'a.non'), () => { aaaPref('musica', on('musica') ? '0' : '1'); const n = aaaSon.nome || (AAA.en ? 'fundicion' : 'tema'); aaaSon.pon(null); if(on('musica')) aaaSon.pon(n); });
  fila('a.efectos', TXT(on('son') ? 'a.si' : 'a.non'), () => { aaaPref('son', on('son') ? '0' : '1'); aaaVolume(); });
  fila('a.voces', TXT(vozModo() === 'full' ? 'a.si' : 'a.non'), () => { try{ localStorage.setItem('tuerca-voz', vozModo() === 'full' ? 'off' : 'full'); }catch(e){} aaaCalar(); vozActualizarBoton(); });
  if(document.documentElement.requestFullscreen) fila('a.pantalla', TXT(document.fullscreenElement ? 'a.si' : 'a.non'), () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(() => setTimeout(re, 60)).catch(() => {}); });
  const v = aaaE(`<button>${AAA_PORCA}<span>${TXT('a.volver')}</span></button>`); v.onclick = () => volver ? volver() : aaaPortadaMenu(c, false); nav.appendChild(v);
}
function aaaVolume(){ if(typeof masterGain !== 'undefined' && masterGain) masterGain.gain.value = aaaPref('son') === '0' ? 0 : .35; }
/* faíscas da fundición: poucas, lentas, só mentres se ve a portada */
function aaaFaiscas(l){
  const c = l.getContext('2d'), P = [], R = Math.random; for(let i = 0; i < 46; i++) P.push({x:R(), y:R(), v:.02+R()*.05, s:1+R()*2.6, f:R()*6});
  let t0 = performance.now(); (function paso(t){ if(!l.isConnected) return; const w = l.width = l.clientWidth, h = l.height = l.clientHeight, dt = Math.min(.05, (t-t0)/1000||0); t0 = t;
    for(const p of P){ p.y -= p.v*dt*2; p.x += Math.sin(t/900+p.f)*.0004; if(p.y < -.02){ p.y = 1.02; p.x = R(); } const a = Math.min(1, (1-p.y)*3)*Math.min(1, p.y*2.2)*(.6+.4*Math.sin(t/180+p.f*9)); c.fillStyle = `rgba(255,${170+p.s*20|0},90,${a})`; c.beginPath(); c.arc(p.x*w, p.y*h, p.s, 0, 7); c.fill(); }
    requestAnimationFrame(paso); })(t0);
}

/* ============================================================
   NOVA CAMPAÑA + INTRO
   ============================================================ */
function aaaUnidade(cls, id){ return {id, name:id, cls, ops:0, kills:0, traits:[], events:[], medals:[], crossings:0, recoveries:0, criticalSurvivals:0, captures:0, personalidad:pickPersonalidad(cls), confianza:55, activity:{}}; }
async function aaaNova(){
  if(!DATA.campana && (DATA.units||[]).length) aaaPref('esc', JSON.stringify(DATA)); await wipeData(); DATA = freshData(); DATA.campana = {cap:1}; DATA.nextId = 21; DATA.marcas = {}; DATA.units = [aaaUnidade('GRUNT', 'R-07')]; DATA.units[0].personalidad = 'LEAL';
  DATA.interludios = {vistos:['firmware', 'optima', 'primernombre'], ultimaVoz:'OPTIMA'}; await saveData(DATA);
  aaaSon.pon(null); await aaaTelon(() => { AAA.portada = false; aaaPechar('aaaPortada'); aaaIntro(() => aaaTelon(() => { aaaPechar('aaaIntro'); aaaCapitulo(1); })); });
}
/* cada lámina: imaxe, clave, segundos se non hai voz, movemento, e se leva golpe */
const AAA_INTRO = [['i1', 'c.i1', 4.2, 'a'], ['i2', 'c.i2', 4.0, 'b'], ['i3', 'c.i3', 4.4, 'c'], ['i4', 'c.i4', 4.4, 'd', 'explosion'], ['i5', 'c.i5', 4.6, 'e'], ['i6', 'c.i6', 4.2, 'f']];
async function aaaIntro(fin){
  const c = aaaCapa('aaaIntro', `<div class="cadros"></div><div class="barra s"></div><div class="barra i"></div><div class="lenda"></div><div class="marca">ÓPTIMA<small>INDUSTRIES</small></div><button class="saltar">${TXT('a.saltar')} ▸</button>`);
  for(const l of AAA_INTRO){ const i = new Image(); i.src = aaaImx(l[0]); }
  let fora = false, pasa = null; const sair = () => { if(fora) return; fora = true; document.removeEventListener('keydown', tecla); aaaCalar(); if(pasa) pasa(); fin(); };
  const tecla = (e) => { if(e.key === 'Escape') sair(); else if(e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); if(pasa) pasa(); } };
  document.addEventListener('keydown', tecla); c.querySelector('.saltar').onclick = (e) => { e.stopPropagation(); sair(); }; c.onclick = () => pasa && pasa();
  aaaSon.pon('anuncio', .30); const cad = c.querySelector('.cadros'), len = c.querySelector('.lenda');
  await aaaDorme(500);
  for(const [im, k, s, mov, golpe] of AAA_INTRO){
    if(fora) return; const d = aaaE(`<div class="cadro m-${mov}"><img src="${aaaImx(im)}"></div>`); cad.appendChild(d); while(cad.children.length > 2) cad.firstChild.remove();
    c.dataset.im = im; if(im === 'i2') d.appendChild(aaaE(`<div class="cartel">${TXT('c.i2r')}</div>`));
    if(im === 'i4'){ aaaSon.pon(null); len.textContent = ''; aaaSon.golpe('explosion', .9); c.classList.add('treme'); setTimeout(() => c.classList.remove('treme'), 700); await aaaDorme(1500); if(fora) return; aaaSon.pon('fundicion', .22); }
    len.textContent = TXT(k); len.classList.remove('entra'); void len.offsetWidth; len.classList.add('entra');
    const v = aaaVoz(k); await new Promise(r => { let t = 0; const xa = () => { clearTimeout(t); pasa = null; r(); }; pasa = xa; const min = Date.now()+s*1000*.8; if(v){ v.onended = () => { aaaSon.baixar(false); clearTimeout(t); t = setTimeout(xa, Math.max(700, min-Date.now())); }; t = setTimeout(xa, 11000); } else t = setTimeout(xa, s*1000); });
  }
  sair();
}

/* ============================================================
   CAPÍTULO: a orde de traballo enriba da lámina, e quen vai contigo.
   Premer nun retrato abre o caderno: poñer nomes é gratis e é o xogo.
   ============================================================ */
const AAA_LAM = {1:'i5', 2:'op2', 3:'op3'}, AAA_NOVA = {2:'HEAVY', 3:'ENGINEER'};
function aaaReforzo(n){ const cls = AAA_NOVA[n]; if(!cls || (DATA.campana.dados||[]).includes(n)) return null; const u = aaaUnidade(cls, 'R-'+(DATA.nextId++)); u.personalidad = cls === 'HEAVY' ? 'ESTOICO' : 'LEAL'; DATA.units.push(u); DATA.campana.dados = [...(DATA.campana.dados||[]), n]; return u; }
function aaaEscuadra(n){ const v = (DATA.units||[]).filter(u => !(u.folga && u.folga.ops > 0)); if(n === 1) return v.slice(0, 1); const novo = AAA_NOVA[n], a = v.filter(u => u.cls === novo), b = v.filter(u => u.cls !== novo); return [...a, ...b].slice(0, 8); }
const aaaCara = (u, e) => { const l = document.createElement('canvas'); l.width = l.height = 132; drawPortrait(l, {...u, team:0, hp:1, max:1, t:0}, {expression:e || 'normal'}); if(hdTira(u.cls, 0).lista === false) hdTira(u.cls, 0, () => drawPortrait(l, {...u, team:0, hp:1, max:1}, {expression:e || 'normal'})); return l; };
async function aaaCapitulo(n){
  AAA.en = true; AAA.cap = n; AAA.portada = false; document.body.classList.add('aaa'); aaaSon.pon('tema', .30); DATA.campana = DATA.campana || {cap:n}; DATA.campana.cap = n;
  const novo = aaaReforzo(n); await saveData(DATA);
  const c = aaaCapa('aaaCap', `<img class="fondo" src="${aaaImx(AAA_LAM[n])}"><div class="veo"></div>
    <div class="folla"><header><b>ÓPTIMA INDUSTRIES</b><span>T-${3203+n}/A</span></header><h3>${TXT('op.or.titulo')}</h3>
      <dl><dt>${TXT('op.or.instalacion')}</dt><dd>${TXT(`c.w${n}.lugar`)}</dd><dt>${TXT('op.or.dotacion')}</dt><dd>${TXT(`c.w${n}.dot`)}</dd><dt>${TXT(`c.w${n}.kcusto`)}</dt><dd>${TXT(`c.w${n}.custo`)}</dd></dl>
      ${TXT(`c.w${n}.txt`).split('\n').map(p => `<p>${p}</p>`).join('')}<div class="nota">${TXT(`c.w${n}.nota`)}</div></div>
    <div class="dereita"><div class="num">${TXT('a.operacion')} ${n}</div><h1>${TXT(`c.t${n}`)}</h1><div class="gente"><small>${TXT('a.dotacion')}</small><div class="caras"></div>${n > 1 ? `<em class="dica">${TXT('a.nomear')}</em>` : ''}</div><button class="placa">${TXT('op.or.aceptar')}</button></div>`);
  const caras = c.querySelector('.caras');
  const pinta = () => { caras.innerHTML = ''; for(const u of aaaEscuadra(n)){ const d = aaaE(`<figure${u === novo ? ' class="novo"' : ''}><figcaption>${u.name}<em>${u.cls}</em></figcaption></figure>`); d.prepend(aaaCara(u)); if(n > 1) d.onclick = async () => { const v = await pedirNomeCaderno(u, {data:dataDoXogo(), texto:TXT('op1.eng')}); if(v){ u.name = String(v).trim().toUpperCase().slice(0, 14) || u.name; await saveData(DATA); pinta(); } }; caras.appendChild(d); } };
  pinta(); aaaSon.golpe('papel', .6);
  if(novo){ await aaaDorme(900); await aaaNovaClase(novo); }
  c.querySelector('.placa').onclick = () => { aaaSon.golpe('selo', .8); aaaTelon(() => { aaaPechar('aaaCap'); aaaLanzar(n); }); };
}
function aaaNovaClase(u){
  return new Promise(r => { const c = aaaCapa('aaaClase', `<div class="tarxeta"><div class="ret"></div><div><small>${TXT('c.nova')}</small><h2>${u.cls}</h2><b>${u.name}</b><p>${TXT(`c.n.${u.cls}`)}</p><p class="uso">${TXT(`c.n.${u.cls}u`)}</p><button class="placa">${TXT('c.inf.seguir')}</button></div></div>`); c.querySelector('.ret').appendChild(aaaCara(u, 'determinado')); aaaSon.golpe('novo', .6); c.querySelector('button').onclick = () => { aaaPechar('aaaClase'); r(); }; });
}

/* ============================================================
   OPERACIÓNS 1, 2 e 3 — os datos.
   Os textos van por CLAVE: así cambian de lingua.
   ============================================================ */
const AAA_OPS = {
  1: {planta:'NAVE', sae:[7,10], escuadron:{cls:'GRUNT', n:1}, erguen:'calquera', garnicion:[], hora:21,
    obxectivo:{tipo:'RESCATE', n:5, tk:'c.o1.ob', dk:'c.o1.obd'},
    inertes:[{cls:'GRUNT', n:5, postos:[[17,9],[35,3],[24,13],[40,12]], onde:'NAVE', estados:['PERDIDA', 'ASUSTADA', 'ATRAPADA', 'ATRAPADA', 'AXUDANDO']}],
    escenario:{restos:3, crateres:6, onde:'NAVE'}, inicio:{x:30, y:9},
    entrada:[{voz:'OPTIMA', clave:'c.o1.a'}],
    gatillos:[
      {cando:'rescatados:1', facer:[{dicir:'OPTIMA', clave:'c.o1.b'}]},
      {cando:'rescatados:2', facer:[{dicir:'TUERCA', clave:'c.o1.d'}]},
      {cando:'rescatados:3', facer:[{evento:'segunda'}, {dicir:'OPTIMA', clave:'c.o1.c'}]},
      {cando:'rescatados:5', facer:[{evento:'reunir'}, {dicir:'TUERCA', clave:'c.o1.e'}]}],
    pasos:[
      {k:'c.p1', ok:(g) => g.units.some(u => u.sel && u.team === PT), a:(g) => aaaHeroe(g)},
      {k:'c.p2', ok:(g) => { const h = aaaHeroe(g); return h && h._x0 !== undefined && Math.hypot(h.x-h._x0, h.y-h._y0) > 40; }},
      {k:'c.p3', ok:(g) => g.rescatados >= 1, a:(g) => aaaPerto(g, u => u.estadoInerte === 'PERDIDA')},
      {k:'c.p5', ata:7},
      {k:'c.p4', ok:(g) => g.walls.some(w => w.cascallo && w.destroyed), a:(g) => aaaPerto(g, u => u.estadoInerte === 'ATRAPADA')},
      {k:'c.p6', ok:(g) => !g.units.some(u => u.inerte && u.estadoInerte === 'ASUSTADA'), a:(g) => aaaPerto(g, u => u.estadoInerte === 'ASUSTADA')}]},
  2: {planta:'XERADORES', sae:[8,11], escuadron:{n:8}, erguen:'calquera', inertes:[], hora:22, inicio:{x:32, y:24},
    obxectivo:{tipo:'SABOTAXE', n:3, tk:'c.o2.ob', dk:'c.o2.obd', postos:[[19,24],[33,23],[53,25]], hp:560}, bidons:[[19,28],[52,28],[41,18]],
    garnicion:[{cls:'GRUNT', n:2, onde:{x:18, y:28, r:2}}, {cls:'GRUNT', n:2, onde:{x:33, y:27, r:3}}, {cls:'GRUNT', n:1, onde:{x:51, y:30, r:2}}, {cls:'HEAVY', n:1, onde:{x:54, y:28, r:2}}],
    escenario:{restos:2, crateres:0, onde:'NAVE'},
    entrada:[{voz:'OPTIMA', clave:'c.o2.a', cam:{x:20, y:24, z:1.9}}, {voz:'TUERCA', clave:'c.o2.b'}],
    gatillos:[
      {cando:'sabotado:1', facer:[{dicir:'OPTIMA', clave:'c.o2.c'}]},
      {cando:'sabotado:2', facer:[{dicir:'OPTIMA', clave:'c.o2.d'}, {dicir:'OPTIMA', clave:'c.o2.g'}, {aparecer:{cls:'GRUNT', n:2, onde:{x:54, y:15, r:3}}}, {evento:'cazan'}]},
      {cando:'sabotado:3', facer:[{dicir:'OPTIMA', clave:'c.o2.e'}]}],
    pasos:[{k:'c.o2.p1', n:'HEAVY', ok:(g) => g.units.filter(u => u.sel).length > 1, a:(g) => g.units.find(u => u.team === PT && u.cls === 'HEAVY' && !u.dead)}, {k:'c.o2.p3', ok:(g) => g.walls.some(w => w.bidon && w.destroyed) || g.sabotados > 0, a:(g) => g.walls.find(w => w.bidon && !w.destroyed)}, {k:'c.o2.p2', ata:8}]},
  3: {planta:'DOCA', sae:[7,12], escuadron:{n:8}, erguen:'ENGINEER', hora:15, inicio:{x:30, y:24},
    obxectivo:{tipo:'REPARACION', n:3, tk:'c.o3.ob', dk:'c.o3.obd'},
    inertes:[{cls:'HEAVY', n:1, postos:[[22,27]], onde:'NAVE'}, {cls:'SNIPER', n:1, postos:[[46,28]], onde:'NAVE'}, {cls:'BOMBARDERO', n:1, postos:[[38,6]], onde:'NAVE'}],
    bidons:[[45,16],[37,24]],
    garnicion:[{cls:'GRUNT', n:2, onde:{x:30, y:16, r:4}}, {cls:'GRUNT', n:2, onde:{x:28, y:23, r:4}}, {cls:'HEAVY', n:1, onde:{x:42, y:25, r:3}}],
    escenario:{restos:3, crateres:4, onde:'NAVE'},
    entrada:[{voz:'OPTIMA', clave:'c.o3.a', cam:{x:22, y:27, z:1.9}}, {voz:'TUERCA', clave:'c.o3.b'}],
    gatillos:[
      {cando:'reparados:1', facer:[{dicir:'TUERCA', clave:'c.o3.c'}, {dicir:'OPTIMA', clave:'c.o3.d'}, {aparecer:{cls:'GRUNT', n:3, onde:{x:55, y:16, r:3}}}, {evento:'cazan'}]},
      {cando:'reparados:2', facer:[{aparecer:{cls:'HEAVY', n:1, onde:{x:55, y:16, r:2}}}, {aparecer:{cls:'GRUNT', n:2, onde:{x:54, y:16, r:2}}}, {evento:'cazan'}]}],
    pasos:[{k:'c.o3.p1', ata:10, a:(g) => g.units.find(u => u.team === PT && u.cls === 'ENGINEER' && !u.dead)}, {k:'c.p3', ok:(g) => g.reparados >= 1, a:(g) => aaaPerto(g, () => true)}, {k:'c.o3.p2', n:'HEAVY', ata:9}]},
};
const aaaHeroe = (g) => g.units.find(u => u.team === PT && !u.dead && !u.recuperado);
const aaaPerto = (g, f) => { const h = aaaHeroe(g) || {x:0, y:0}; let m = null, d = 1e9; for(const u of g.units) if(u.inerte && !u.dead && f(u)){ const q = Math.hypot(u.x-h.x, u.y-h.y); if(q < d){ d = q; m = u; } } return m; };
function aaaOperacion(n){ const o = AAA_OPS[n], op = {...o, id:'op'+n, aaa:true, obxectivo:{...o.obxectivo, titulo:TXT(o.obxectivo.tk), desc:TXT(o.obxectivo.dk)}}; return op; }

function aaaLanzar(n){
  AAA.en = true; AAA.cap = n; AAA.copia = JSON.stringify(DATA); AAA.vistos = 0; AAA.marcas = []; AAA.paso = 0; AAA.pasoT = 0; AAA.pausa = false; AAA.rem = false; AAA.expedientes = []; AAA.orde = []; AAA.manTen = 0; AAA.f = {};
  document.body.classList.add('aaa', 'aaa-batalla'); for(const i of ['hangar', 'debrief', 'briefing', 'interludio']) document.getElementById(i).style.display = 'none'; document.getElementById('battle').style.display = 'block';
  setPlayerTeam(0); initAudio(); aaaVolume(); if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  const op = aaaOperacion(n); window._biomaPedido = 'INTERIOR'; window._plantaPedida = op.planta; window._senSectores = false; window._operacion = op;
  aaaHUD(); game = newBattle(aaaEscuadra(n)); aaaLenzo(); if(op.hora !== undefined) game.horaInicio = op.hora;
  /* a escuadra entra xunta e a carón da súa porta, non en fila de a corenta píxeles */
  const meus = game.units.filter(u => u.team === PT); meus.forEach((u, i) => { const e = op.sae, x = e[0]*16+8+((i%3)-1)*26, y = e[1]*16+8+(Math.floor(i/3)-1)*26, s = saírDoMacizo(x, y); u.x = u.tx = s.x; u.y = u.ty = s.y; u._x0 = u.x; u._y0 = u.y; });
  if(n > 1) meus.forEach(u => { u.sel = true; });
  const h = meus[0], a = op.inicio; aaaCam(a.x*16+8, a.y*16+8, aaaZmin()*1.12, 0); aaaCam(h.x, h.y, n === 1 ? 1.75 : 1.5, 3000);
  aaaSon.pon(n === 1 ? 'fundicion' : 'tension', .34); requestAnimationFrame(loop);
}

/* ============================================================
   LENZO E CÁMARA: pantalla completa, e movementos de cine.
   ============================================================ */
const aaaZmin = () => Math.max(1, cv.width/W, cv.height/H), AAA_ZMAX = 2.6;
function aaaLenzo(){ if(!AAA.en || !game) return; const w = 960, h = Math.round(960*innerHeight/Math.max(1, innerWidth)); if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; } camZoom = Math.max(aaaZmin(), camZoom); camClamp(); }
function aaaCam(x, y, z, ms){ z = Math.max(aaaZmin(), z || camZoom); if(!ms){ camZoom = z; camJumpTo(x, y); AAA.cine = null; return; } AAA.cine = {x0:cam.x+cv.width/camZoom/2, y0:cam.y+cv.height/camZoom/2, z0:camZoom, x, y, z, t0:performance.now(), ms}; }
/* a cámara acompaña á escuadra cando se sae do centro. Se a moves ti, cala catro segundos e medio. */
function aaaSeguir(){
  const g = game; if(!g || g.over || performance.now() < (AAA.manTen || 0)) return; let l = g.units.filter(u => u.team === PT && !u.dead && !u.inerte && u.sel); if(!l.length) l = g.units.filter(u => u.team === PT && !u.dead && !u.inerte); if(!l.length) return;
  const x = l.reduce((a, u) => a+u.x, 0)/l.length, y = l.reduce((a, u) => a+u.y, 0)/l.length, w = cv.width/camZoom, h = cv.height/camZoom, dx = x-(cam.x+w/2), dy = y-(cam.y+h/2), mx = w*.13, my = h*.12;
  const ex = Math.abs(dx) > mx ? dx-Math.sign(dx)*mx : 0, ey = Math.abs(dy) > my ? dy-Math.sign(dy)*my : 0; if(!ex && !ey) return; cam.x += ex*.055; cam.y += ey*.055; camClamp();
}
const _aaaUpd = updateCamera; updateCamera = function(){
  const c = AAA.cine; if(!AAA.en || !c) { if(!AAA.en) return _aaaUpd(); if(window._opPausa || AAA.pausa) return; const x = cam.x, y = cam.y; _aaaUpd(); if(cam.x !== x || cam.y !== y) AAA.manTen = performance.now()+4500; else aaaSeguir(); return; }
  let k = Math.min(1, (performance.now()-c.t0)/c.ms); k = k < .5 ? 4*k*k*k : 1-Math.pow(-2*k+2, 3)/2; camZoom = c.z0+(c.z-c.z0)*k; camJumpTo(c.x0+(c.x-c.x0)*k, c.y0+(c.y-c.y0)*k); if(k >= 1) AAA.cine = null; };

/* ============================================================
   O QUE PASA EN CADA PASO DA SIMULACIÓN
   ============================================================ */
const _aaaOpTick = opTick; opTick = function(g){ _aaaOpTick(g); if(AAA.en && g.operacion && g.operacion.aaa) aaaPaso(g); };
/* ============================================================
   BIDÓNS: o que ÓPTIMA deixou mal gardado. Botón dereito enriba e voa.
   Aos teus fanlles dano pero non os matan: a broma non pode custar un nome.
   ============================================================ */
const AAA_BUM = {r:62, dano:85};
function aaaBidons(g){ for(const [x, y] of g.operacion.bidons || []){ const px = x*16+8, py = y*16+8; g.walls.push({x:px, y:py, hp:26, max:26, destroyed:false, bidon:true}); } }
function aaaMuroEn(g, p){ let m = null, d = 17; for(const w of g.walls){ if(w.destroyed || !(w.bidon || w.sabotaxe || w.cascallo)) continue; const q = Math.hypot(w.x-p.x, w.y-6-p.y); if(q < d){ d = q; m = w; } } return m; }
const _aaaMuro = hdMuro; hdMuro = function(c, w){
  if(AAA.en && w.sabotaxe){ const im = HD.im.p_f_prensa, z = HD.im.p_f_prensa_z; if(!im || !im.width) return _aaaMuro(c, w); const q = TILE_SIZE/96*1.35, dw = im.width*q, dh = im.height*q, t = game ? game.t : 0, px = w.x-dw/2+(w.destroyed || w.hp === w.max ? 0 : Math.sin(t*1.7)*.8), py = w.y+13-dh;
    if(z && z.width) c.drawImage(z, px, py, dw, dh); if(!w.destroyed){ c.drawImage(im, px, py, dw, dh); return true; }
    if(!AAA.queimada){ const l = AAA.queimada = document.createElement('canvas'); l.width = im.width; l.height = im.height; const k = l.getContext('2d'); k.drawImage(im, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(16,12,12,.72)'; k.fillRect(0, 0, l.width, l.height); } c.drawImage(AAA.queimada, px, py, dw, dh);
    /* parada, e segue quente */ const a = .20+.12*Math.sin(t*.06), d = c.createRadialGradient(w.x, w.y-10, 2, w.x, w.y-10, 34); d.addColorStop(0, `rgba(255,110,30,${a*2})`); d.addColorStop(1, 'rgba(255,90,20,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = d; c.fillRect(w.x-36, w.y-46, 72, 72); c.restore(); return true; }
  if(!w.bidon) return _aaaMuro(c, w); if(w.destroyed) return true; const im = HD.im.p_i_bidons; if(!im || !im.width) return false; const q = TILE_SIZE/96*1.2, dw = im.width*q, dh = im.height*q, z = HD.im.p_i_bidons_z;
  if(z && z.width) c.drawImage(z, w.x-dw/2, w.y+10-dh, dw, dh); c.drawImage(im, w.x-dw/2, w.y+10-dh, dw, dh); return true; };
const _aaaDano = damageWall; damageWall = function(g, w, d){ const viva = !w.destroyed; if(!w.bidon) return _aaaDano(g, w, d); w.hp -= d; if(viva && w.hp <= 0){ w.destroyed = true; if(OB.g) OB.g[(w.y/16|0)*COLS+(w.x/16|0)] = 0; aaaVoar(g, w); } };
function aaaVoar(g, w){
  hdBum(w.x, w.y-8, true); addShake(g, 9); sfx('expl_struct'); aaaSon.golpe('explosion', .55); g.craters.push({x:w.x, y:w.y, r:19}); AAA.marcas.push({x:w.x, y:w.y, t:0, cor:'#ffb04f', big:true}); let mortos = 0;
  for(const [i, a] of [[5, .4], [10, 2.6], [15, 4.6]]) aaaLogo(g, i, () => hdBum(w.x+Math.cos(a)*26, w.y+Math.sin(a)*20, i === 10));
  for(const u of g.units){ if(u.dead || u.inerte || u.inside) continue; const d = Math.hypot(u.x-w.x, u.y-w.y); if(d > AAA_BUM.r) continue; const k = AAA_BUM.dano*(1-.45*d/AAA_BUM.r); u._golpeT = g.t; if(u.team === PT){ u.hp = Math.max(1, u.hp-k*.6); continue; }
    u.hp -= k; const n = Math.max(1, d), nx = u.x+(u.x-w.x)/n*12, ny = u.y+(u.y-w.y)/n*12; if(!macizoEn(nx, ny)){ u.x = nx; u.y = ny; } if(u.hp <= 0){ u.dead = true; g.kills[PT]++; mortos++; efxDesmontar(u, 'BOMBARDERO'); dropScrap(g, u.x, u.y, 5); } }
  for(const v of g.walls) if(v !== w && !v.destroyed && (v.bidon || v.sabotaxe || v.cascallo)){ if(Math.hypot(v.x-w.x, v.y-w.y) < AAA_BUM.r) aaaLogo(g, v.bidon ? 14 : 1, () => damageWall(g, v, v.bidon ? 99 : 160)); }
}
/* con quen vas marca o que se ve: tres ou máis escollidos, sen nomes enriba (están abaixo, nas fichas) */
const _aaaNome = hdNome; hdNome = function(c, t, x, y, tam, cor){ if(AAA.en && cor === '#ffd24a' && game && game.units.filter(u => u.sel).length > 2) return true; return _aaaNome(c, t, x, y, tam, cor); };

function aaaPaso(g){
  if(!g._bid){ g._bid = true; for(const w of g.walls) if(w.bidon && OB.g) OB.g[(w.y/16|0)*COLS+(w.x/16|0)] = 1; }
  /* quen leva cinco segundos sen recibir vaise apañando só, ata dous terzos. Volver enteiro segue sendo cousa do ENGINEER. */
  if(g.t%10 === 0) for(const u of g.units) if(u.team === PT && !u.dead && !u.inerte && u.hp < u.max*.66 && g.t-(u._golpeT || -999) > 300) u.hp = Math.min(u.max*.66, u.hp+u.max*.012);
  /* branco escollido a man: achéganse ata telo a tiro e disparan ata que caia */
  if(g.t%8 === 0) for(const u of g.units){ const w = u._alvoMuro; if(!w || u.dead) continue; if(w.destroyed){ u._alvoMuro = null; continue; } const d = Math.hypot(w.x-u.x, w.y-u.y), a = w.bidon ? Math.max(u.rng-4, 30) : u.rng; if(d > a){ if(g.t%24 === 0 || Math.hypot(u.tx-u.x, u.ty-u.y) < 6) orderMove(u, w.x+(u.x-w.x)/d*20, w.y+(u.y-w.y)/d*20); } else { u.tx = u.x; u.ty = u.y; u.waypoints = []; u._destino = null; u._blockingWall = w; u.angle = Math.atan2(w.y-u.y, w.x-u.x); } }
  /* sen ENGINEER a misión non pode quedar sen saída: os demais víronlle facer. Van á metade. */
  if(g.operacion.erguen === 'ENGINEER' && !g.units.some(u => u.team === PT && !u.dead && !u.inerte && u.cls === 'ENGINEER')){ g.operacion.erguen = 'calquera'; g._amodo = true; g.obxectivo.desc = TXT('c.o3.obd2'); opDialogo([{voz:'TUERCA', clave:'c.o3.g', txt:''}]); }
  if(g._amodo && g.t%2) for(const u of g.units) if(u.inerte && u._act > 0) u._act--;
  /* cascallos e prensas: quen está parado preto e non ten inimigo diante, dispáralles só. Antes había que
     mandalo CONTRA eles e ninguén o adiviñaba. */
  if(g.t%10 === 0) for(const u of g.units){
    if(u.team !== PT || u.dead || u.inerte || u.inside || u.eng || u.cls === 'ENGINEER') continue; if(u._blockingWall && !u._blockingWall.destroyed) continue;
    if(Math.hypot(u.tx-u.x, u.ty-u.y) > 6) continue; let m = null, d = 1e9; for(const w of g.walls){ if(w.destroyed || !(w.cascallo || w.sabotaxe)) continue; const q = Math.hypot(w.x-u.x, w.y-u.y); if(q < d && q < (w.sabotaxe ? u.rng+6 : Math.min(76, u.rng+8))){ d = q; m = w; } }
    if(m){ u._blockingWall = m; if(!u.eng) u.angle = Math.atan2(m.y-u.y, m.x-u.x); } }
  if(AAA.seguinte) { const l = AAA.seguinte.filter(e => g.t >= e.t); if(l.length){ AAA.seguinte = AAA.seguinte.filter(e => g.t < e.t); for(const e of l) e.f(g); } }
  /* a garda que che busca de verdade */
  if(g._cazan && g.t%90 === 0) for(const u of g.units) if(u.team === ET && !u.dead && u._cazador){ const p = aaaProximo(g, u); if(p && Math.hypot(p.x-u.x, p.y-u.y) > 80) orderMove(u, p.x, p.y); }
}
const aaaProximo = (g, u) => { let m = null, d = 1e9; for(const v of g.units) if(v.team === PT && !v.dead){ const q = Math.hypot(v.x-u.x, v.y-u.y); if(q < d){ d = q; m = v; } } return m; };
const aaaLogo = (g, t, f) => { (AAA.seguinte = AAA.seguinte || []).push({t:g.t+t, f}); };
const AAA_EV = {
  segunda(g){ const p = PLACES.find(q => q.id === 'NAVE'), l = [[p.x+96, p.y-60], [p.x-70, p.y+34], [p.x+30, p.y+4]]; aaaSon.golpe('explosion', .8); l.forEach(([x, y], i) => aaaLogo(g, 4+i*16, () => { hdBum(x, y, true); addShake(g, 7); sfx('expl_struct'); g.craters.push({x, y, r:20}); })); },
  reunir(g){ const h = aaaHeroe(g); if(!h) return; aaaCam(h.x, h.y, 2.2, 1500); },
  cazan(g){ g._cazan = true; for(const u of g.units) if(u.team === ET && !u.dead && u.aparecido) u._cazador = true; const u = g.units.find(v => v._cazador); if(u){ aaaCam(u.x, u.y, 1.7, 900); const h = aaaHeroe(g); setTimeout(() => { if(AAA.en && game === g && h) aaaCam(h.x, h.y, 1.7, 1100); }, 2600); } },
};
const aaaEvento = (g, n) => { if(AAA_EV[n]) AAA_EV[n](g); };

/* ============================================================
   A PLANTA AO SERVIZO DO GUIÓN — a maquinaria de 22 coloca por dispersión;
   nunha misión escrita hai que poder dicir ONDE. `onde` admite agora
   {postos:[[x,y]…]} e {x,y,r} en teselas, ademais do nome do lugar.
   ============================================================ */
const _aaaOcos = opOcosDe; opOcosDe = function(g, onde, n){
  if(!onde || typeof onde !== 'object') return _aaaOcos(g, onde, n);
  const S = TILE_SIZE, sae = (x, y) => (typeof saírDoMacizo === 'function' ? saírDoMacizo(x, y) : {x, y});
  if(onde.postos) return onde.postos.slice(0, n).map(([x, y]) => sae(x*S+8, y*S+8));
  const cx = onde.x*S+8, cy = onde.y*S+8, l = [], grid = window._terrainGrid; if(!grid) return l;
  for(let y = 1; y < ROWS-1; y++) for(let x = 1; x < COLS-1; x++){ const t = grid[y][x], px = x*S+8, py = y*S+8; if((t === T.ROAD || t === T.RUBBLE) && Math.hypot(px-cx, py-cy) <= onde.r*S && !(typeof hiOcupado === 'function' && hiOcupado(px, py))) l.push({x:px, y:py}); }
  if(!l.length) return [sae(cx, cy)]; const o = [l.reduce((a, b) => Math.hypot(b.x-cx, b.y-cy) < Math.hypot(a.x-cx, a.y-cy) ? b : a)];
  while(o.length < n && o.length < l.length) o.push(l.reduce((a, b) => { const d = q => Math.min(...o.map(e => Math.hypot(e.x-q.x, e.y-q.y))); return d(b) > d(a) ? b : a; })); return o;
};
const _aaaInertes = opColocarInertes; opColocarInertes = function(g){
  const op = g.operacion; if(!op || !op.aaa) return _aaaInertes(g);
  for(const d of op.inertes || []) if(d.postos) d.onde = {postos:d.postos}; if(op.id !== 'op1') g._recN = DATA.nextId-1;
  _aaaInertes(g); if(op.id !== 'op1') DATA.nextId = Math.max(DATA.nextId, (g._recN || 0)+1);
};
const _aaaSabs = opColocarSabotaxes; opColocarSabotaxes = function(g){ const o = g.obxectivo; if(o && o.postos) o.onde = {postos:o.postos}; _aaaSabs(g); if(g.operacion && g.operacion.aaa){ if(o && o.hp) for(const w of g.walls) if(w.sabotaxe) w.hp = w.max = o.hp; aaaBidons(g); } };
const _aaaFacer = opFacer; opFacer = function(g, accions){
  if(!g.operacion || !g.operacion.aaa) return _aaaFacer(g, accions);
  for(const a of accions || []){ if(a.dicir && a.clave){ opDialogo([{voz:a.dicir, clave:a.clave, txt:TXT(a.clave)}]); continue; } if(a.evento){ aaaEvento(g, a.evento); continue; }
    const n = g.units.length; _aaaFacer(g, [a]); if(a.aparecer) for(let i = n; i < g.units.length; i++) g.units[i].aparecido = true; }
};

/* prensa detida: que se note */
const _aaaSab = opSabotado; opSabotado = function(g, w){ _aaaSab(g, w); if(!AAA.en || !w.sabotaxe) return; hdBum(w.x, w.y-10, true); addShake(g, 8); sfx('expl_struct'); aaaSon.golpe('prensa', .8); for(const [i, dx, dy] of [[14, -14, -20], [26, 12, -34]]) aaaLogo(g, i, () => { hdBum(w.x+dx, w.y+dy, false); addShake(g, 4); }); };

/* ============================================================
   ORDES: o botón dereito manda. O esquerdo segue valendo.
   ============================================================ */
function aaaEnBatalla(){ return AAA.en && typeof game !== 'undefined' && game && !game.over && document.body.classList.contains('aaa-batalla'); }
function aaaMandar(p){
  const g = game, sel = g.units.filter(u => u.sel && !u.dead && !u.inside); if(!sel.length) return false;
  sel.forEach(u => { u.intentEnterTurret = null; u.intentEnterVehicle = null; u._blockingWall = null; u._alvoMuro = null; }); const muro = aaaMuroEn(g, p); if(muro){ sel.forEach(u => { if(u.cls !== 'ENGINEER') u._alvoMuro = muro; }); sfx('order_confirm'); AAA.marcas.push({x:muro.x, y:muro.y-6, t:0, cor:'#ff6a4a'}); return true; }
  const inim = g.units.find(u => u.team === ET && !u.dead && Math.hypot(u.x-p.x, u.y-p.y) < 14);
  if(sel.length === 1) orderMove(sel[0], p.x, p.y); else sel.forEach((u, i) => { const f = Math.ceil(Math.sqrt(sel.length)); orderMove(u, p.x+(i%f-(f-1)/2)*27, p.y+(Math.floor(i/f)-(Math.ceil(sel.length/f)-1)/2)*27); });
  sfx('order_confirm'); AAA.marcas.push({x:p.x, y:p.y, t:0, cor:inim ? '#ff6a4a' : '#8fe07a'}); return true;
}
if(aaaDOM()){
  document.addEventListener('mousedown', (e) => { if(e.target !== cv || !aaaEnBatalla() || e.button !== 2) return; e.preventDefault(); e.stopPropagation(); if(window._opPausa) return; aaaMandar(canvasPos(e)); }, true);
  document.addEventListener('mouseup', (e) => { if(e.target === cv && aaaEnBatalla() && e.button === 2) e.stopPropagation(); }, true);
  document.addEventListener('wheel', (e) => { if(!aaaEnBatalla() || e.target !== cv) return; e.preventDefault(); e.stopPropagation(); AAA.cine = null; const r = cv.getBoundingClientRect(), sx = (e.clientX-r.left)*cv.width/r.width, sy = (e.clientY-r.top)*cv.height/r.height, wx = cam.x+sx/camZoom, wy = cam.y+sy/camZoom; AAA.manTen = performance.now()+1500; camZoom = Math.max(aaaZmin(), Math.min(AAA_ZMAX, camZoom*(e.deltaY < 0 ? 1.12 : 1/1.12))); cam.x = wx-sx/camZoom; cam.y = wy-sy/camZoom; camClamp(); }, {capture:true, passive:false});
  document.addEventListener('keydown', (e) => {
    if(!aaaEnBatalla() || _opAberto || document.getElementById('aaaClase')) return;
    if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); aaaPausar(!AAA.pausa); return; }
    if(AAA.pausa){ e.stopPropagation(); return; }
    if(/^[1-9]$/.test(e.key)){ e.stopPropagation(); aaaEscoller((AAA.lista||[])[+e.key-1]); }
    else if(e.key === '0' || e.key === 'Tab'){ e.preventDefault(); e.stopPropagation(); game.units.forEach(u => { u.sel = u.team === PT && !u.dead && !u.inerte; }); }
    else if(/^(e|E)$/.test(e.key)) e.stopPropagation();
  }, true);
  addEventListener('resize', () => aaaLenzo());
  document.addEventListener('mousemove', (e) => { AAA.rato = e.target === cv && AAA.en ? [e.clientX*cv.width/innerWidth, e.clientY*cv.height/innerHeight] : null; });
}
function aaaEscoller(u, soa){ if(!u || u.dead) return; const xa = u.sel && game.units.filter(v => v.sel).length === 1; game.units.forEach(v => { v.sel = v === u; }); if(xa || soa) aaaCam(u.x, u.y, camZoom, 380); emitSelectionFrase(u); }

/* ============================================================
   HUD
   ============================================================ */
function aaaHUD(){
  const v = document.getElementById('aaaHud'); if(v) v.remove();
  const h = aaaE(`<div id="aaaHud"><div class="obx"><div class="ic">${AAA_PORCA}</div><div><b></b><span></span><div class="pips"></div></div></div><button class="engr" title="Esc">☰</button><div class="radio"></div><div class="axuda"><i></i><span></span></div><div class="fichas"></div><div class="cartons"></div></div>`);
  document.body.appendChild(h); h.querySelector('.engr').onclick = () => aaaPausar(true); AAA.dom = {h, t:h.querySelector('.obx b'), d:h.querySelector('.obx span'), p:h.querySelector('.pips'), r:h.querySelector('.radio'), a:h.querySelector('.axuda'), f:h.querySelector('.fichas'), c:h.querySelector('.cartons'), fichas:new Map()};
}
const _aaaPanel = updateSidePanel; updateSidePanel = function(g){ if(!AAA.en || !AAA.dom) return _aaaPanel(g); aaaFotograma(g); };
function aaaFotograma(g){
  const D = AAA.dom, agora = performance.now(); if(agora-AAA.hudT < 90) return; AAA.hudT = agora; const o = g.obxectivo; if(!o) return;
  document.body.classList.toggle('aaa-cine', !!_opAberto);
  D.t.textContent = o.titulo || ''; D.d.textContent = o.desc || ''; const feito = o.tipo === 'RESCATE' ? g.rescatados : o.tipo === 'REPARACION' ? g.reparados : g.sabotados; const s = feito+'/'+o.n; if(D.p.dataset.s !== s){ D.p.dataset.s = s; D.p.innerHTML = Array.from({length:o.n}, (_, i) => `<i class="${i < feito ? 'si' : ''}"></i>`).join(''); if(feito) D.h.querySelector('.obx').animate([{transform:'scale(1.08)'}, {transform:'none'}], 380); }
  /* fichas da escuadra */
  for(const u of g.units) if(u.team === PT && !u.inerte && !AAA.orde.includes(u)) AAA.orde.push(u); const meus = AAA.orde; AAA.lista = meus.filter(u => !u.dead);
  for(const u of meus){ let f = D.fichas.get(u); if(!f){ f = aaaE(`<div class="ficha"><canvas width="132" height="132"></canvas><div class="vida"><i></i></div><b></b><em></em></div>`); f.onpointerdown = (e) => { e.stopPropagation(); aaaEscoller(u, true); }; D.f.appendChild(f); D.fichas.set(u, f); }
    const k = Math.max(0, u.hp/u.max), cara = u.dead ? 'muerto' : expressionFor(u), ch = cara+(k < .3 ? 'x' : ''); if(f._c !== ch){ f._c = ch; drawPortrait(f.firstChild, u, {expression:cara}); }
    const i = f.querySelector('.vida i'); i.style.width = (k*100)+'%'; i.style.background = k > .55 ? '#8fe07a' : k > .28 ? '#ffc23d' : '#e8432c'; f.querySelector('b').textContent = u.name; const ix = AAA.lista.indexOf(u); f.querySelector('em').textContent = ix >= 0 && ix < 9 ? ix+1 : ''; f.classList.toggle('sel', !!u.sel && !u.dead); f.classList.toggle('caida', !!u.dead); if(f._hp !== undefined && u.hp < f._hp-1) f.animate([{transform:'translateX(-4px)', filter:'brightness(1.9)'}, {transform:'translateX(3px)'}, {transform:'none'}], 220); f._hp = u.hp; }
  /* recuperados: a tarxeta */
  for(const u of g.units) if(u.recuperado && !u._carton){ u._carton = true; aaaCarton(g, u); }
  aaaPasos(g);
}
function aaaCarton(g, u){
  const f = AAA.f, k = g.operacion.id !== 'op1' ? 'c.f.'+u.cls : u.senArma ? 'c.f5' : u.estadoInerte === 'ASUSTADA' ? 'c.f2' : u.estadoInerte === 'ATRAPADA' ? (f.atr ? 'c.f4' : (f.atr = 'c.f3')) : 'c.f1';
  AAA.expedientes.push({id:u.id, k}); hdBum(u.x, u.y-4, false); addShake(g, 2.5); aaaSon.golpe('novo', .5); AAA.marcas.push({x:u.x, y:u.y, t:0, cor:'#ffe08a', big:true});
  const c = aaaE(`<div class="carton"><div class="ret"></div><div><small>${u.cls}</small><b>${u.name}</b>${k ? `<p>${TXT(k)}</p>` : ''}${g.operacion.id === 'op1' ? '' : `<i>${TXT(`c.n.${u.cls}u`)}</i>`}</div></div>`); c.querySelector('.ret').appendChild(aaaCara(u, 'orgulloso')); AAA.dom.c.appendChild(c); vozRobot(u, u.name+' '+u.name, 3, 'erguido'); setTimeout(() => { c.classList.add('vaise'); setTimeout(() => c.remove(), 500); }, 6200);
}
/* a radio: só as tres últimas, e vanse soas */
const _aaaRadio = radio; radio = function(t, cor, pos){ _aaaRadio(t, cor, pos); if(!AAA.en || !AAA.dom || !document.body.classList.contains('aaa-batalla')) return; const s = String(glNorm(t)); if(/tuerca_music|desplegad|deployed|▲ .*(en p|back on)|chatarra|scrap|muro|wall section/i.test(s) || /^[^ ]+ \(jeep\)/.test(s)) return; const l = aaaE('<div></div>'); l.textContent = s; if(cor) l.style.color = cor; if(pos){ l.onclick = () => aaaCam(pos.x, pos.y, camZoom, 380); } AAA.dom.r.appendChild(l); while(AAA.dom.r.children.length > 3) AAA.dom.r.firstChild.remove(); setTimeout(() => { l.classList.add('vaise'); setTimeout(() => l.remove(), 600); }, 6500); };
/* o titorial de sempre é para a escaramuza */
const _aaaTit = titorialActivo; titorialActivo = function(g){ return AAA.en ? false : _aaaTit(g); };

/* axuda guiada: un paso cada vez, e vaise cando o fas */
function aaaPasos(g){
  const P = g.operacion.pasos || [], D = AAA.dom.a; let p = P[AAA.paso]; if(!p || _opAberto || g.over){ D.classList.remove('ve'); AAA.foco = null; return; }
  if(!AAA.pasoT){ AAA.pasoT = g.t; const h = aaaHeroe(g), u = p.n ? g.units.find(v => v.team === PT && v.cls === p.n && !v.dead) : h; D.querySelector('span').textContent = TXT(p.k, {n:(u || h || {name:''}).name}); D.classList.remove('ve'); void D.offsetWidth; D.classList.add('ve'); }
  AAA.foco = p.a ? p.a(g) : null; if(p.ok ? p.ok(g) : g.t-AAA.pasoT > p.ata*60){ AAA.paso++; AAA.pasoT = 0; if(p.ok) aaaSon.golpe('porca', .35); D.classList.remove('ve'); }
}
/* marcas no mundo: orde dada, e onde mirar */
const _aaaEfx = efxDebuxar; efxDebuxar = function(g, dt){ _aaaEfx(g, dt); if(AAA.en) aaaMundo(g, Math.min(.05, dt || .016)); };
function aaaMundo(g, dt){
  if(AAA.rato && !_opAberto){ const p = {x:cam.x+AAA.rato[0]/camZoom, y:cam.y+AAA.rato[1]/camZoom}, w = g.units.some(u => u.sel && !u.dead) && aaaMuroEn(g, p); if(w) hdAro(ctx, w.x, w.y+4, w.bidon ? AAA_BUM.r : 18, '#ff6a4a', [7, 5]); }
  for(const m of AAA.marcas) m.t += dt*(m.big ? 1.3 : 2.1); AAA.marcas = AAA.marcas.filter(m => m.t < 1);
  for(const m of AAA.marcas) hdTarde(() => { const k = 1-Math.pow(1-m.t, 3); ctx.save(); ctx.globalAlpha = 1-m.t*m.t; ctx.translate(m.x, m.y); if(m.big){ ctx.scale(1, .7); for(const [l, c] of [[5, '#14110f'], [2.4, m.cor]]){ ctx.lineWidth = l*(1-m.t*.6); ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(0, 0, 8+k*46, 0, 7); ctx.stroke(); } }
    else for(let i = 0; i < 4; i++){ ctx.rotate(Math.PI/2); const r = 15-k*9; ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(r+7, -4.5); ctx.lineTo(r+7, 4.5); ctx.closePath(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#14110f'; ctx.stroke(); ctx.fillStyle = m.cor; ctx.fill(); } ctx.restore(); });
  const f = AAA.foco; if(f && !_opAberto){ hdAro(ctx, f.x, f.y+6, 16+2*Math.sin(g.t*.12), '#ffc23d', [6, 5]); hdFrecha(ctx, f.x, f.y-30, g.t, '#ffc23d'); }
  for(const w of g.walls) if(w.sabotaxe && !w.destroyed) hdFrecha(ctx, w.x, w.y-54, g.t+w.x, '#ff8a3a');
}
const _aaaEfxHUD = efxHUD; efxHUD = function(g){ _aaaEfxHUD(g); if(!AAA.en || _opAberto) return; const l = AAA.foco ? [AAA.foco] : g.walls.filter(w => w.sabotaxe && !w.destroyed); for(const f of l){ const sx = (f.x-cam.x)*camZoom, sy = (f.y-cam.y)*camZoom, M = 34, w = cv.width, h = cv.height; if(sx > 0 && sx < w && sy > 0 && sy < h) continue; const px = Math.max(M, Math.min(w-M, sx)), py = Math.max(M+20, Math.min(h-M-60, sy)); ctx.save(); ctx.translate(px, py); ctx.rotate(Math.atan2(sy-py, sx-px)); const q = 1+.12*Math.sin(performance.now()/160); ctx.scale(q, q); ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -13); ctx.lineTo(-8, 13); ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#14110f'; ctx.stroke(); ctx.fillStyle = '#ffc23d'; ctx.fill(); ctx.restore(); } };

/* ============================================================
   DIÁLOGOS: retrato, máquina de escribir, e a cámara vai a onde toca.
   ============================================================ */
function aaaRetratoVoz(l, voz, u){
  const c = l.getContext('2d'), S = l.width; if(voz === 'UNIDADE' && u){ drawPortrait(l, u, {expression:'orgulloso'}); return; }
  if(voz === 'TUERCA' || voz === 'ENXENEIRO'){ if(voz === 'ENXENEIRO'){ drawPortrait(l, {id:'T-04', name:'T-04', cls:'ENGINEER', team:0, hp:1, max:1, confianza:80}, {expression:'determinado'}); return; }
    c.fillStyle = '#d8cba8'; c.fillRect(0, 0, S, S); c.strokeStyle = 'rgba(60,70,110,.35)'; c.lineWidth = 1.5; for(let y = 14; y < S; y += 15){ c.beginPath(); c.moveTo(0, y); c.lineTo(S, y); c.stroke(); } c.save(); c.translate(S/2, S/2); c.rotate(.2); c.lineJoin = 'round'; c.beginPath(); for(let i = 0; i < 6; i++) c.lineTo(Math.cos(i*Math.PI/3)*S*.36, Math.sin(i*Math.PI/3)*S*.36); c.closePath(); c.fillStyle = '#e08a24'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#14110f'; c.stroke(); c.beginPath(); c.arc(0, 0, S*.15, 0, 7); c.fillStyle = '#d8cba8'; c.fill(); c.stroke(); c.restore(); return; }
  /* ÓPTIMA: o ollo no triángulo. Abre e pecha ao falar. */
  const t = performance.now(), fala = AAA.fala ? .5+.5*Math.abs(Math.sin(t/95)*Math.sin(t/61)) : .72; c.fillStyle = '#e9e2d0'; c.fillRect(0, 0, S, S); c.fillStyle = '#c23f2d'; c.fillRect(0, S*.86, S, S*.14); c.lineJoin = 'round'; c.beginPath(); c.moveTo(S*.5, S*.10); c.lineTo(S*.92, S*.80); c.lineTo(S*.08, S*.80); c.closePath(); c.fillStyle = '#fffaf0'; c.fill(); c.lineWidth = S*.045; c.strokeStyle = '#1b2738'; c.stroke();
  c.save(); c.translate(S*.5, S*.56); c.beginPath(); c.ellipse(0, 0, S*.21, S*.13*fala, 0, 0, 7); c.fillStyle = '#1b2738'; c.fill(); c.clip(); c.beginPath(); c.arc(Math.sin(t/1300)*S*.05, 0, S*.085, 0, 7); c.fillStyle = '#ff8a2a'; c.fill(); c.beginPath(); c.arc(Math.sin(t/1300)*S*.05-S*.025, -S*.03, S*.026, 0, 7); c.fillStyle = '#fff'; c.fill(); c.restore();
}
if(aaaDOM()){
  OP_VOCES.OPTIMA = OP_VOCES.HQ = {nome:'ÓPTIMA', cor:'#f0a043'}; OP_VOCES.ENXENEIRO = {nome:'T-04', cor:'#f0a043'};
  const _caixa = opCaixaDialogo; opCaixaDialogo = function(){ if(!document.body.classList.contains('aaa')) return _caixa(); if(AAA.caixa) return _opCaixa = AAA.caixa; const c = AAA.caixa = aaaE('<div id="aaaDial" style="display:none"><div class="caixa"><canvas width="168" height="168"></canvas><div class="txt"><b id="opVoz"></b><p id="opTxt"></p><i>▼</i></div></div></div>'); document.body.appendChild(c); return _opCaixa = c; };
  const _seg = opDialogoSeguinte; opDialogoSeguinte = function(){
    if(!AAA.caixa || _opCaixa !== AAA.caixa) return _seg(); if(AAA.escribe){ AAA.escribe(true); return; }
    const l = _opFila[0]; if(!l){ aaaCalar(); clearInterval(AAA.ojo); return _seg(); }
    if(l.clave) l.txt = TXT(l.clave); _seg(); if(l.cam && game) aaaCam(l.cam.x*16+8, l.cam.y*16+8, l.cam.z, 900);
    const c = AAA.caixa, p = c.querySelector('#opTxt'), t = l.txt || '', ret = c.querySelector('canvas'); c.dataset.voz = l.voz; c.classList.remove('entra'); void c.offsetWidth; c.classList.add('entra'); const v = l.clave ? aaaVoz(l.clave) : null; AAA.fala = true;
    clearInterval(AAA.ojo); const u = l.u && game && game.units.find(q => q.id === l.u); aaaRetratoVoz(ret, l.voz, u); if(/OPTIMA|HQ/.test(l.voz)) AAA.ojo = setInterval(() => aaaRetratoVoz(ret, l.voz), 50);
    let n = 0; p.innerHTML = ''; const cheo = document.createElement('span'), oco = document.createElement('span'); oco.style.visibility = 'hidden'; oco.textContent = t; p.append(cheo, oco); c.classList.remove('lista'); const ti = setInterval(() => { n += 1; cheo.textContent = t.slice(0, n); oco.textContent = t.slice(n); if(n%3 === 0 && !v && l.voz !== 'OPTIMA') sfxT('voice_blip', 70, l.voz); if(n >= t.length) AAA.escribe(false); }, v ? 38 : 24);
    AAA.escribe = (xa) => { clearInterval(ti); cheo.textContent = t; oco.textContent = ''; AAA.escribe = null; AAA.fala = false; c.classList.add('lista'); if(v && !xa){ AAA.fala = !v.ended; v.addEventListener('ended', () => { AAA.fala = false; }); } };
  };
  const _tec = _opTecla; _opTecla = function(e){ if(document.getElementById('cadernoNome') && document.getElementById('cadernoNome').style.display === 'flex') return; return _tec(e); };
  /* o caderno, con mellor letra e a lámina do taller detrás */
  const _nome = pedirNomeCaderno; pedirNomeCaderno = function(rec, o){ const p = _nome(rec, o); if(document.body.classList.contains('aaa')){ const c = document.getElementById('cadernoNome'); c.classList.add('aaa-caderno'); const f = c.firstElementChild; if(f){ f.prepend(aaaCara(rec, 'orgulloso')); f.appendChild(aaaE(`<div class="ok"><button class="placa">✓</button></div>`)); f.querySelector('.placa').onclick = () => { const i = c.querySelector('#cadernoInput'); i.focus(); document.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true})); }; } } return p; };
}
/* mentres a pausa é miña, a válvula de seguridade non a quita */
const _aaaVix = opVixiarPausa; opVixiarPausa = function(){ if(AAA.en && AAA.pausa){ window._opPausa = true; return; } return _aaaVix(); };

/* ============================================================
   PAUSA, PECHE E O QUE VEN DESPOIS
   ============================================================ */
function aaaPausar(on){
  AAA.pausa = on; window._opPausa = on; if(!on){ aaaPechar('aaaPausa'); return; }
  const c = aaaCapa('aaaPausa', `<div class="esq"><h1>${TXT('a.pausa')}</h1><div class="sub">${TXT('a.operacion')} ${AAA.cap} · ${TXT(`c.t${AAA.cap}`)}</div><nav></nav></div>`), menu = () => aaaMenu(c.querySelector('nav'), [['a.seguir', () => aaaPausar(false)], ['a.repetir', () => aaaTelon(() => { aaaPechar('aaaPausa'); aaaRepetir(); })], ['a.opcions', () => aaaOpcions(c, menu)], ['a.sair', () => aaaTelon(async () => { aaaPechar('aaaPausa'); await aaaDesmontar(true); aaaPortada(); })]]); menu();
}
async function aaaDesmontar(volver){
  game = null; AAA.pausa = false; AAA.cine = null; AAA.foco = null; AAA.escribe = null; AAA.seguinte = null; _opFila.length = 0; _opRemates.length = 0; aaaCalar(); clearInterval(AAA.ojo); if(_opAberto){ _opAberto = false; document.removeEventListener('keydown', _opTecla, true); } opLimpar(); const h = document.getElementById('aaaHud'); if(h) h.remove(); AAA.dom = null; document.body.classList.remove('aaa-batalla', 'aaa-cine'); document.getElementById('battle').style.display = 'none'; document.getElementById('debrief').style.display = 'none';
  if(volver && AAA.copia){ DATA = JSON.parse(AAA.copia); await saveData(DATA); } await aaaDorme(60);
}
async function aaaRepetir(){ const n = AAA.cap; await aaaDesmontar(true); aaaLanzar(n); }
const _aaaFin = endBattle; endBattle = async function(g){
  if(!AAA.en || !g.operacion || !g.operacion.aaa) return _aaaFin(g); if(AAA.rem) return; AAA.rem = true;
  const t = g.t, vivos = g.units.filter(u => u.team === PT && !u.dead && !u.inerte), caidos = g.units.filter(u => u.team === PT && u.dead); const antes = vozMando; vozMando = () => {}; try{ await _aaaFin(g); }finally{ vozMando = antes; }
  document.getElementById('debrief').style.display = 'none'; aaaSon.pon(null); aaaInforme(g, t, vivos, caidos);
};
function aaaInforme(g, t, vivos, caidos){
  const n = AAA.cap, ok = g.result === 'victory', o = g.obxectivo, feito = o.tipo === 'RESCATE' ? g.rescatados : o.tipo === 'REPARACION' ? g.reparados : g.sabotados, s = Math.floor(t/60);
  const c = aaaCapa('aaaInf', `<img class="fondo" src="${aaaImx(AAA_LAM[n])}"><div class="veo"></div><div class="folla"><header><b>ÓPTIMA INDUSTRIES</b><span>T-${3203+n}/Z</span></header><h3>${TXT('c.inf')}</h3><dl><dt>${TXT(o.tipo === 'SABOTAXE' ? 'c.inf.pren' : 'c.inf.rec')}</dt><dd>${feito} / ${o.n}</dd><dt>${TXT('c.inf.baixas')}</dt><dd>${caidos.length ? caidos.map(u => u.name).join(', ') : '—'}</dd><dt>${TXT('c.inf.tempo')}</dt><dd>${Math.floor(s/60)}:${String(s%60).padStart(2, '0')}</dd></dl><p>${ok ? TXT(`c.o${n}.f`) : TXT('c.inf.derrota')}</p>${ok ? `<div class="nota">${caidos.length ? TXT('c.inf.falta', {n:caidos.map(u => u.name).join(', ')}) : TXT('c.inf.todos')}</div>` : ''}${ok ? `<div class="gente"><small>${TXT('c.inf.volven')}</small><div class="caras"></div></div>` : ''}<div class="selo ${ok ? '' : 'mal'}">${TXT(ok ? 'c.inf.ok' : 'c.inf.no')}</div><div class="pe"><button class="placa">${TXT(ok ? 'c.inf.seguir' : 'c.inf.repetir')}</button></div></div>`);
  const caras = c.querySelector('.caras'); if(caras) for(const u of vivos){ const f = aaaE(`<figure><figcaption>${u.name}</figcaption></figure>`); f.prepend(aaaCara(u, 'orgulloso')); caras.appendChild(f); }
  aaaSon.golpe('papel', .6); setTimeout(() => aaaSon.golpe('selo', .9), 900); if(ok) setTimeout(() => { if(c.isConnected) aaaVoz(`c.o${n}.f`); }, 1300);
  c.querySelector('.placa').onclick = () => aaaTelon(async () => { aaaPechar('aaaInf'); if(!ok) return aaaRepetir(); await aaaDesmontar(false); aaaDespois(n); });
}
async function aaaDespois(n){
  DATA.campana.cap = n+1; await saveData(DATA);
  if(n === 1){ aaaSon.pon('tema', .26); aaaCapa('aaaTaller', `<img class="fondo" src="${aaaImx('taller')}"><div class="barra s"></div><div class="barra i"></div>`); const h = DATA.units.find(u => u.id === 'R-07') || DATA.units[0]; await aaaDorme(700); if(h) await new Promise(r => escenaTaller(h, r)); return aaaTelon(() => { aaaPechar('aaaTaller'); aaaCapitulo(2); }); }
  if(n < 3) return aaaCapitulo(n+1);
  AAA.en = false; aaaSon.pon('tema');
  const c = aaaCapa('aaaFinal', `<img class="fondo" src="${aaaImx('fin')}"><div class="veo"></div><div class="centro"><h1>${TXT('c.tf')}</h1><p>${TXT('c.fin.txt')}</p><small>${TXT('c.fin.lista')}</small><div class="caras"></div><em>${TXT('c.fin.logo')}</em><button class="placa">${TXT('a.menu')}</button></div>`);
  for(const u of DATA.units){ const f = aaaE(`<figure><figcaption>${u.name}</figcaption></figure>`); f.prepend(aaaCara(u, 'orgulloso')); c.querySelector('.caras').appendChild(f); } c.querySelector('.placa').onclick = () => aaaTelon(() => { aaaPechar('aaaFinal'); aaaPortada(); });
}
