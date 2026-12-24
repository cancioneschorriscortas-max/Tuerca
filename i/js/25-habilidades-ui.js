/* ============================================================
   HABILIDADES, A CARA. As regras están en 04b-habilidades.js.

     habPantalla()   a árbore de cada robot: catro niveis, unha de dúas
     habBarra        na batalla, un botón por cada habilidade activa (Q)
     habBloque()     no informe: quen gañou que, e quen sobe
   ============================================================ */
/* ---------- iconas ---------- masas, non liñas: teñen que lerse a 20 píxeles. .k é tinta */
const HAB_IC = {
  paso: '<path d="M3 4l8 8-8 8zM12 4l8 8-8 8z"/>', placas: '<path d="M12 2l9 3v7q0 7-9 10-9-3-9-10V5z"/><path class="k" d="M10.4 7h3.2v3.4H17v3.2h-3.4V17h-3.2v-3.4H7v-3.2h3.4z"/>',
  discrecion: '<path d="M2.500 21V9q2.200-6 4.400 0v12zM9.800 21V6q2.200-6 4.400 0v15zM17.100 21V9q2.200-6 4.400 0v12z"/>', conmigo: '<path d="M2 9h5l9-6v18l-9-6H2z"/><path d="M18 7q4 5 0 10l1.800 1.400q5.600-6.400 0-12.800z"/>',
  ombro: '<circle cx="7.500" cy="7" r="4"/><circle cx="16.500" cy="7" r="4"/><path d="M1 21q0-9 6.500-9 3 0 4.500 2 1.500-2 4.500-2 6.500 0 6.500 9z"/>', lobo: '<path d="M3 2l6 5h6l6-5-1 11-8 9-8-9z"/><path class="k" d="M6.500 11l4 2-3 1.500zM17.500 11l-4 2 3 1.500zM10.500 18h3L12 20z"/>',
  terco: '<path d="M12 2l8 9h-5v6H9v-6H4zM3 19h18v3H3z"/>', cuarto: '<path d="M1.500 21v-6q1.500-4 3 0v6zM6 21v-6q1.500-4 3 0v6zM10.500 21v-6q1.500-4 3 0v6zM15 21V8q3.700-9 7.400 0v13z"/>',
  groso: '<path d="M12 1.500l10 3.300V12q0 7.500-10 10.500Q2 19.500 2 12V4.800z"/><path class="k" d="M12 5l6.500 2.200V12q0 4.800-6.500 7-6.500-2.200-6.500-7V7.200z"/><path d="M12 8l3.600 1.200V12q0 2.600-3.600 4-3.600-1.400-3.600-4V9.200z"/>', motor: '<path d="M5 2h14v8H5zM10 10h4v4h-4z"/><circle cx="12" cy="18" r="5"/><circle class="k" cx="12" cy="18" r="1.800"/><path class="k" d="M7 4.500h10V6H7zM7 7.200h10v1.300H7z"/>',
  muro: '<path d="M2 4h9v4.600H2zM13 4h9v4.600h-9zM2 10h4v4.600H2zM8 10h8v4.600H8zM18 10h4v4.600h-4zM2 16h9v4.600H2zM13 16h9v4.600h-9z"/>', pisada: '<path d="M7 1h8v9l6 3.500V17H7z"/><path d="M1 19h22v3.500H1zM1.500 11l3.500 2v3.500zM22 8l-3 1.200L21 11z"/>',
  ancora: '<circle cx="12" cy="4.500" r="3.500"/><circle class="k" cx="12" cy="4.500" r="1.300"/><path d="M10.300 7.500h3.400V9H18v3h-4.300v6.500q4-.5 5-4L16.500 15 20 10.500l3 5-2-.300Q19.500 22 12 22.500 4.500 22 3 15.200l-2 .300 3-5L7.500 15l-2.200-.500q1 3.500 5 4V12H6V9h4.300z"/>', rolo: '<circle cx="12" cy="12" r="10.500"/><circle class="k" cx="12" cy="12" r="6.500"/><circle cx="12" cy="12" r="3.300"/><path class="k" d="M11 1h2v3h-2zM11 20h2v3h-2zM1 11h3v2H1zM20 11h3v2h-3z"/>',
  fortaleza: '<path d="M2 22V6h2V2h4v4h2V2h4v4h2V2h4v4h2v16h-7v-6q-3-3.500-6 0v6z"/>', reactor: '<path d="M13 1q1 5 5 8.500 3 3 3 6.500 0 6.500-9 7-9-.500-9-7 0-3.500 3-6 .500 2.500 2 3Q8 6 13 1z"/><path class="k" d="M12 11.500q3.500 3 3.500 5.500 0 3-3.500 3.300Q8.500 20 8.500 17q0-2.500 3.500-5.500z"/>',
  pulso: '<path d="M12 1a11 11 0 100 22 11 11 0 000-22zm0 4a7 7 0 110 14 7 7 0 010-14z" fill-rule="evenodd"/><circle cx="12" cy="12" r="3.200"/>', capa: '<path d="M12 1q8 2 8 11l3 10H1l3-10q0-9 8-11z"/><path class="k" d="M12 5.500q4.500 1.500 4.500 7 0 3-4.500 5-4.500-2-4.500-5 0-5.500 4.500-7z"/><circle cx="12" cy="12" r="1.800"/>',
  perfecto: '<path d="M10.300 0h3.400v3.200a9 9 0 017.100 7.100H24v3.400h-3.200a9 9 0 01-7.100 7.100V24h-3.400v-3.200a9 9 0 01-7.100-7.100H0v-3.400h3.200a9 9 0 017.100-7.100zM12 6.500a5.500 5.500 0 100 11 5.500 5.500 0 000-11z" fill-rule="evenodd"/><circle cx="12" cy="12" r="2.600"/>', sumir: '<path d="M12 5q7 0 11 7-4 7-11 7T1 12q4-7 11-7z"/><circle class="k" cx="12" cy="12" r="4.200"/><path class="k" d="M2.500 19L19 2.500 22 5.500 5.500 22z"/><path d="M4.500 19.500l15-15 1.500 1.500-15 15z"/>',
  lente: '<path d="M9.500 1a8.500 8.500 0 106.300 14.200L21 21l2-2-5.500-5.500A8.500 8.500 0 009.500 1zm0 3.500a5 5 0 110 10 5 5 0 010-10z" fill-rule="evenodd"/><circle cx="9.500" cy="9.500" r="1.800"/>', remate: '<path d="M10 1h4v11h5l-7 11-7-11h5z"/>',
  alento: '<path d="M12 2a10 10 0 109.800 12h-4A6.200 6.200 0 1112 5.800V10l8-6-8-5z" transform="translate(0 1)"/>', sinalar: '<path d="M12 1a8.500 8.500 0 018.500 8.500Q20.500 15 12 23.500 3.500 15 3.500 9.500A8.500 8.500 0 0112 1z"/><circle class="k" cx="12" cy="9.500" r="4"/><circle cx="12" cy="9.500" r="1.600"/>',
  andante: '<path d="M21.500 5.500l-4 4-3-3 4-4Q12 0 9.500 5q-1 2 0 4.500L1.500 17.500q-1 3 2 5 3 1 5-1l8-8q2.500 1 4.500 0 3.500-2.500.500-8z"/>', remendo: '<path d="M8.500 2h7v6.500H22v7h-6.500V22h-7v-6.500H2v-7h6.500z"/>',
  urxencia: '<path d="M12 0l2.800 4.600L20 3l-.800 5.300L24 11l-4.200 3.400L21.500 20l-5.500-.600L12 24l-4-4.600L2.500 20l1.700-5.600L0 11l4.800-2.700L4 3l5.200 1.600z"/><path class="k" d="M10.200 6.500h3.600v3.700h3.700v3.600h-3.700v3.700h-3.600v-3.700H6.500v-3.600h3.700z"/>', curto: '<path d="M14.500 0L3 14h7l-3 10L21 9h-7.500z"/>',
  compartido: '<path d="M8.500 2l7 2.300v5q0 5.500-7 8-7-2.500-7-8v-5z"/><path class="k" d="M15.500 7l8 2.600v5.600q0 5.800-8 8.800-6.500-2.500-7.600-7z"/><path d="M15.700 8.800l6.300 2v4.600q0 4.600-6.300 6.900-4.700-1.800-5.900-5 6.400-2.500 5.900-8.500z"/>', chatarreiro: '<path d="M6.500 2h11L23 12l-5.500 10h-11L1 12z"/><circle class="k" cx="12" cy="12" r="5"/>',
  segunda: '<path d="M12 22Q1 14 1 8q0-6 5.500-6Q10 2 12 5.500 14 2 17.500 2 23 2 23 8q0 6-11 14z"/><path class="k" d="M13.500 5.500L7.500 13H11l-1 5.500L16.500 11H13z"/>', valado: '<path d="M1.500 3h4v19h-4zM18.500 3h4v19h-4z"/><path d="M5.500 7l4 3 2-4 3 5 4-3v3.500l-4.500 3-2.500-4-2 3-4-3zM5.500 15l4 3 2-4 3 5 4-3v3.500l-4.500 3-2.500-4-2 3-4-3z"/>',
  carga: '<circle cx="10.500" cy="14" r="9"/><path d="M14 3.500l3.500-2 3 4-4 3z"/><path class="k" d="M5 13q.5-4 4-5l.8 1.700Q7 10.700 6.800 13z"/><path d="M20 0l1 2.200L23.500 2 22 4l1 2-2.300-.700L19 7l.3-2.400L17 3.500l2.300-.700z"/>', longo: '<path d="M1 22Q3 3 14 6.500l1-4L23 9l-8 5.500-.500-4Q6 8 5 22z"/>',
  chuvia: '<path d="M7 1h2v3H7zM15 1h2v3h-2zM11 8h2v3h-2z"/><circle cx="6" cy="9.500" r="4"/><circle cx="18" cy="9.500" r="4"/><circle cx="12" cy="18" r="5"/>', fume: '<path d="M6 20a5 5 0 01-1-9.900A6.500 6.500 0 0117 7a6.500 6.500 0 013 12.600L19 20z"/>',
  metralla: '<path d="M12 7l1.500-6 1.500 7 6-4-4 6 7 1.500-6 1.500 4 7-7-4-1.500 7L12 17l-5 5 2-7-8-1 7-3-5-7 7 4z"/>', demoledor: '<path d="M4 2h13l4 4v5h-7v12h-5V11H4z"/>',
  dobre: '<circle cx="7.500" cy="8.500" r="6.500"/><circle class="k" cx="15.500" cy="16" r="8"/><circle cx="15.500" cy="16" r="6.500"/>', queima: '<path d="M12 0q1 4 4 7t3 6.500q0 5-7 5.500-7-.500-7-5.500 0-3 2.500-5 .500 2 1.500 2.300Q8.500 5 12 0z"/><path d="M1 20h22v3.500H1z"/>',
};
const habSvg = k => `<svg viewBox="0 0 24 24">${HAB_IC[k] || ''}</svg>`;
const habHex = (k, ch, cl) => `<span class="hx ${cl || ''}" style="--hc:${HAB_COR[ch] || '#9b8f78'}"><i>${k ? habSvg(k) : ''}</i></span>`;
function _habNomeCls(c){ return typeof clsLabel === 'function' ? clsLabel(c) : c; }

/* ---------- a pantalla ---------- */
const HABUI = {sel: null, seguir: null, antes: null};
function _habSon(n){ try{ if(typeof sfx === 'function') sfx(n); }catch(e){} }
function habPantalla(op){
  op = op || {}; if(typeof document === 'undefined' || !document.body) return;
  const U = [...(DATA.units || [])].sort((a, b) => habPendentes(b) - habPendentes(a) || habXP(b) - habXP(a)); HABUI.seguir = op.seguir || null; HABUI.orde = U.map(u => u.id);
  HABUI.sel = op.id || (U[0] && U[0].id); let c = document.getElementById('habCapa'); if(!c){ c = document.createElement('div'); c.id = 'habCapa'; document.body.appendChild(c); c.addEventListener('click', _habClic); }
  _habPinta();
}
function habPechar(){ const c = document.getElementById('habCapa'), s = HABUI.seguir; if(c) c.remove(); if(typeof MT !== 'undefined') clearInterval(MT.xira); HABUI.seguir = null; if(s) return s(); const hg = document.getElementById('hangar'); if(hg && hg.style.display !== 'none' && typeof showHangar === 'function') showHangar(); else { habBloque(); } }
function _habPinta(){
  const c = document.getElementById('habCapa'); if(!c) return; const U = HABUI.orde.map(i => DATA.units.find(u => u.id === i)).filter(Boolean), u = U.find(x => x.id === HABUI.sel) || U[0], pend = habPendentesDe(U), al = c.querySelector('.lista') ? c.querySelector('.lista').scrollTop : 0;
  const fila = x => { const p = habPendentes(x), xp = habXP(x); return `<button class="fila${x === u ? ' si' : ''}" data-u="${x.id}"><canvas width="96" height="96"></canvas><span><b>${x.name}</b><em>${_habNomeCls(x.cls)}</em><s><i style="width:${(habAvance(xp)*100).toFixed(0)}%"></i></s></span><strong>${habNivelDe(xp)}</strong>${p ? `<u>${p}</u>` : ''}</button>`; };
  c.innerHTML = `<header><h1>${TXT('hb.tit')}</h1><p>${TXT('hb.regra')} ${TXT('hb.como')}</p><b class="ch">⚙ ${DATA.chatarra || 0}</b><button class="ok" data-pechar>${TXT(HABUI.seguir ? 'hb.seguir' : 'hb.pechar')}</button></header><div class="lista">${U.length ? U.map(fila).join('') : `<p>${TXT('hb.sen')}</p>`}</div><div class="arb">${u ? _habArbore(u) : ''}</div>`;
  c.querySelector('.lista').scrollTop = al; c.classList.toggle('pend', pend > 0);
  c.querySelectorAll('.fila canvas').forEach((l, i) => { try{ const x = U[i], pinta = () => drawPortrait(l, {...x, team: 0, hp: 1, max: 1, t: 0}, {expression: 'normal'}); if(typeof hdTira !== 'function' || hdTira(x.cls, 0).lista) pinta(); else hdTira(x.cls, 0, pinta); }catch(e){} });
  const v = c.querySelector('.corpo'); if(v && u && typeof mon3dVista === 'function') try{ mon3dVista(v, mon3dDeMontaxe(u.montaxe || {}, u.cls), 0); }catch(e){}
}
function _habArbore(u){
  const ch = habChasis(u), A = HAB_ARBORES[ch], E = habElixidas(u), xp = habXP(u), n = habNivelDe(xp), mx = n >= HAB_NIVEIS.length;
  const carta = (i, o) => {
    const [k, e] = A[i][o], aberto = i < n - 1, posta = E[i] === o, libre = aberto && E[i] === null, p = habPrezo(u, i, o), pode = libre || (p > 0 && (DATA.chatarra || 0) >= p);
    return `<button class="carta${posta && aberto ? ' posta' : ''}${libre ? ' libre' : ''}${!aberto ? ' pecha' : ''}" data-i="${i}" data-o="${o}" ${posta || !aberto || !pode ? 'disabled' : ''}>${habHex(k, ch, posta && aberto || libre ? '' : 'gris')}<span><b>${TXT('hb.' + k)}</b><p>${TXT('hb.' + k + '.d')}</p>${e.activa ? `<em>${TXT('hb.activa')} · ${TXT('hb.rec', {s: e.rec})}</em>` : ''}</span><small>${posta && aberto ? TXT('hb.postaAqui') : libre ? TXT('hb.elixir') : aberto ? TXT('hb.trocar', {c: HAB_TROCO}) : ''}</small></button>`; };
  return `<div class="cab"><canvas class="corpo"></canvas><div><h2>${u.name}</h2><p>${TXT('hb.chasis', {c: _habNomeCls(ch)})}</p><div class="niv"><strong>${TXT('hb.nivel', {n})}</strong><s><i style="width:${(habAvance(xp)*100).toFixed(0)}%"></i></s><em>${mx ? TXT('hb.max') : TXT('hb.xp', {a: xp, b: HAB_NIVEIS[n]})}</em></div></div></div>`
    + A.map((_, i) => `<div class="nv${i < n - 1 ? '' : ' pecha'}"><strong>${i + 2}</strong>${carta(i, 0)}${carta(i, 1)}</div>`).join('');
}
async function _habClic(e){
  const t = e.target.closest ? e.target.closest('button') : null; if(!t) return;
  if(t.dataset.pechar !== undefined) return habPechar();
  if(t.dataset.u){ HABUI.sel = t.dataset.u; return _habPinta(); }
  if(t.dataset.i !== undefined){ const u = DATA.units.find(x => x.id === HABUI.sel); if(u && habElixir(u, +t.dataset.i, +t.dataset.o, DATA)){ _habSon('levelup'); await saveData(DATA); _habPinta(); const q = document.querySelector(`#habCapa .carta[data-i="${t.dataset.i}"][data-o="${t.dataset.o}"]`); if(q) q.classList.add('acaba'); } }
}
/* chapa de nivel e o aprendido, para o roster e a ficha lateral */
function habTagHTML(rec){ const ch = habChasis(rec), p = habPendentes(rec); return `<span class="habtag" data-hab="${rec.id}"><strong>${TXT('hb.nivel', {n: habNivel(rec)})}</strong>${habLista(rec).map(([k]) => `<span title="${TXT('hb.' + k)}">${habHex(k, ch)}</span>`).join('')}${p ? `<u>${TXT(p === 1 ? 'hb.pend1' : 'hb.pend', {n: p})}</u>` : ''}</span>`; }
function habPanelHTML(u, rec){ const xp = habXP(rec || {}) + (u.act ? Math.round(u.kills * 10 + u.act.shots * .12 + u.act.dmgTaken * .06 + u.act.caps * 8 + u.act.dist * .002) : 0), n = habNivelDe(xp), ch = habChasis(rec || u); return `<div class="ph-section"><b>${TXT('hb.nivel', {n: u.nivel || 1})}</b><div class="ph-bar" style="height:5px;"><div style="width:${(habAvance(xp)*100).toFixed(0)}%; background:#ffc23d;"></div></div>${(u.habs || []).map(k => `<div class="habfila">${habHex(k, ch)}<span>${TXT('hb.' + k)}</span></div>`).join('')}</div>`; }
if(typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('[data-hab]'); if(!t || document.getElementById('habCapa')) return; e.preventDefault(); e.stopPropagation(); habPantalla({id: t.dataset.hab}); }, true);

/* ---------- o informe ---------- */
const _nbHab = newBattle; newBattle = function(){ HABUI.antes = new Map((DATA.units || []).map(r => [r.id, habXP(r)])); return _nbHab.apply(this, arguments); };
function habSubidas(){ if(!HABUI.antes) return []; return (DATA.units || []).map(r => { const a = HABUI.antes.get(r.id) || 0, b = habXP(r); return {rec: r, gana: b - a, de: habNivelDe(a), a: habNivelDe(b), xp: b}; }).filter(s => s.gana > 0).sort((p, q) => (q.a - q.de) - (p.a - p.de) || q.gana - p.gana); }
function habBloque(){
  const db = document.getElementById('dbBody'); if(!db || !HABUI.antes) return; let b = document.getElementById('habInforme'); const S = habSubidas(), p = habPendentesDe(DATA.units); if(!S.length){ if(b) b.remove(); return; }
  if(!b){ b = document.createElement('div'); b.id = 'habInforme'; db.insertBefore(b, db.firstChild); }
  b.innerHTML = S.map(s => `<div class="sb${s.a > s.de ? ' sobe' : ''}"><strong>${s.a}</strong><span><b>${s.a > s.de ? TXT('hb.sobe', {n: s.rec.name, v: s.a}) : s.rec.name}</b><s><i style="width:${(habAvance(s.xp)*100).toFixed(0)}%"></i></s></span><em>${TXT('hb.gana', {x: s.gana})}</em></div>`).join('') + (p ? `<button id="habIr">${TXT('hb.ir', {n: p})}</button>` : '');
  const ir = document.getElementById('habIr'); if(ir) ir.onclick = () => habPantalla();
}
const _fimHab = endBattle; endBattle = async function(g){ const r = await _fimHab.apply(this, arguments); try{ habBloque(); }catch(e){ console.error('[habilidades]', e); } return r; };

/* ---------- hangar ---------- */
function habBoton(){
  const t = document.getElementById('btnTaller'); if(!t || !DATA || !t.parentNode || !t.parentNode.insertBefore) return; let b = document.getElementById('btnHab');
  if(!b){ b = document.createElement('button'); b.id = 'btnHab'; b.onclick = () => habPantalla(); t.parentNode.insertBefore(b, t); }
  const p = habPendentesDe(DATA.units); b.innerHTML = `${habHex('segunda', 'SNIPER')}${TXT('hb.tit')}<small>${p ? TXT(p === 1 ? 'hb.pend1' : 'hb.pend', {n: p}) : TXT('hb.nada')}</small>`; b.classList.toggle('pend', p > 0); b.style.display = (DATA.units || []).length ? '' : 'none';
}
const _tallerHab = pintarBotonTaller; pintarBotonTaller = function(){ const r = _tallerHab.apply(this, arguments); try{ habBoton(); }catch(e){} return r; };

/* ---------- taller: que vai aprender o que estás montando ---------- */
const _vistaHab = pintarVistaMontaxe; pintarVistaMontaxe = function(clsBase){
  const r = _vistaHab.apply(this, arguments), cv = document.getElementById('montVista'); if(!cv || !cv.parentNode || !cv.parentNode.insertBefore) return r;
  let d = document.getElementById('montHab'); if(!d){ d = document.createElement('div'); d.id = 'montHab'; cv.parentNode.insertBefore(d, cv.nextSibling); }
  const IA = document.getElementById('reconConfirm') ? HABUI.recon : null; let ch = clsBase, xp = IA ? habXP(IA) : 0; document.querySelectorAll('#bioBody select[data-slot]').forEach(s => { const p = s.value && (DATA.piezas || []).find(x => x.id === s.value); if(!p) return; if(!IA || p.deId !== IA.id) xp += habXPPeza(p); if(p.tipo === 'CHASIS' && HAB_ARBORES[p.deCls]) ch = p.deCls; });
  if(!HAB_ARBORES[ch]) ch = 'GRUNT'; d.innerHTML = `<b>${TXT('hb.taller', {c: _habNomeCls(ch)})}</b><div>${HAB_ARBORES[ch].map(t => `<span>${t.map(([k]) => `<a title="${TXT('hb.' + k)}: ${TXT('hb.' + k + '.d')}">${habHex(k, ch)}</a>`).join('')}</span>`).join('')}</div>${habNivelDe(xp) > 1 ? `<p>${TXT('hb.tallerN', {n: habNivelDe(xp)})}</p>` : ''}`;
  return r;
};

const _reconHab = showReconstruir; showReconstruir = function(i){ HABUI.recon = (DATA.iaArquivo || [])[i]; return _reconHab.apply(this, arguments); };

/* ---------- campaña: entre misión e misión ---------- */
if(typeof aaaDespois === 'function'){
  const _despoisHab = aaaDespois; aaaDespois = async function(n){ if(!habPendentesDe(DATA.units) || typeof document === 'undefined') return _despoisHab(n); DATA.campana.cap = n + 1; await saveData(DATA); habPantalla({seguir: () => aaaTelon(() => _despoisHab(n))}); };
}

/* ---------- a barra na batalla ---------- */
const HABB = {el: null, chips: new Map(), g: null};
function habPremer(u){
  const g = game; if(!g || g.over || !habLista_(u)) return false;
  if(window._pvp && window._pvp.rol === 'guest'){ window._pvp.net.push(`salas/${window._pvp.sala}/orden`, {tipo: 'hab', id: u.id, ts: Date.now()}).catch(() => {}); u.recarga = u.activa.rec * 60; habFx(u, g, u.activa.k, u.activa.r); return true; }
  return habUsar(u, g);
}
function habSeguinte(){ const L = game.units.filter(u => u.team === PT && u.activa && habLista_(u)), s = L.filter(u => u.sel); return (s.length ? s : L)[0]; }
function habBarraPinta(){
  const g = game; if(!g || g.over){ if(HABB.el) HABB.el.remove(); HABB.el = null; HABB.chips.clear(); HABB.g = null; return; }
  if(HABB.g !== g){ HABB.chips.forEach(c => c.remove()); HABB.chips.clear(); HABB.g = g; } const dom = typeof AAA !== 'undefined' && AAA.en && AAA.dom, q = habSeguinte(), vistos = new Set();
  if(!dom && (!HABB.el || !HABB.el.isConnected)){ const w = document.getElementById('wrap'); if(!w) return; HABB.el = document.createElement('div'); HABB.el.id = 'habBarra'; w.appendChild(HABB.el); }
  for(const u of g.units){
    if(u.team !== PT || !u.activa) continue; const pai = dom ? AAA.dom.fichas.get(u) : HABB.el; if(!pai) continue; vistos.add(u.id); let c = HABB.chips.get(u.id);
    if(!c || !c.isConnected){ c = document.createElement('div'); c.className = 'habchip'; const ch = Object.keys(HAB_ARBORES).find(k => HAB_ARBORES[k][1].some(x => x[0] === u.activa.k)); c.innerHTML = `${habHex(u.activa.k, ch)}<b></b><em></em><span>${dom ? '' : u.name}</span><q><strong>${TXT('hb.' + u.activa.k)}</strong>${TXT('hb.' + u.activa.k + '.d')}</q>`; const id = u.id; c.onpointerdown = c.onmousedown = e => { e.stopPropagation(); e.preventDefault(); }; c.onclick = e => { e.stopPropagation(); const v = game && game.units.find(x => x.id === id && x.team === PT); if(v) habPremer(v); }; pai.appendChild(c); HABB.chips.set(u.id, c); }
    const f = u.dead ? 1 : Math.max(0, (u.recarga || 0) / (u.activa.rec * 60)), pronta = habLista_(u); c.style.setProperty('--f', (f * 360).toFixed(0) + 'deg'); c.classList.toggle('lista', pronta); c.classList.toggle('caida', !!u.dead); c.classList.toggle('sel', !!u.sel);
    const s = f > 0 && !u.dead ? String(Math.ceil(u.recarga / 60)) : ''; if(c.children[1].textContent !== s) c.children[1].textContent = s; const t = u === q ? 'Q' : ''; if(c.children[2].textContent !== t) c.children[2].textContent = t;
  }
  HABB.chips.forEach((c, id) => { if(!vistos.has(id)){ c.remove(); HABB.chips.delete(id); } });
}
if(typeof document !== 'undefined' && document.addEventListener){
  document.addEventListener('keydown', e => { if((e.key !== 'q' && e.key !== 'Q') || !game || e.repeat || e.ctrlKey || e.metaKey || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return; if(typeof AAA !== 'undefined' && AAA.pausa) return; const u = habSeguinte(); if(u) habPremer(u); });
}

/* ---------- o que se ve ---------- */
const HABFX = [], _hf = Math.PI * 2;
const HAB_ANEL = {conmigo: '#ffc23d', pisada: '#d9a878', urxencia: '#8fe07a', curto: '#7fd0ff', fume: '#cfcabd', muro: '#7fb0ff', segunda: '#8fe07a', terco: '#ff8a4a'};
function habFx(u, g, k, r){ HABFX.push({u, k, x: u.x, y: u.y, r: r || 46, t: 0, cor: HAB_ANEL[k] || '#ffc23d'}); if(HABFX.length > 24) HABFX.shift(); if(typeof sfxT === 'function') try{ sfxT(u.team === PT ? 'order_confirm' : 'radio_open', 120); }catch(e){} }
const _habPaths = {};
function habIconaCv(ctx, k, x, y, t, cor){   /* a icona, debuxada no lenzo co mesmo path do SVG */
  if(typeof Path2D === 'undefined') return; const L = _habPaths[k] || (_habPaths[k] = [...(HAB_IC[k] || '').matchAll(/<(path|circle)([^>]*)>/g)].map(m => { const p = new Path2D(), a = n => (m[2].match(new RegExp('\\b' + n + '="([^"]*)"')) || [])[1]; if(m[1] === 'path') p.addPath(new Path2D(a('d'))); else p.arc(+a('cx'), +a('cy'), +a('r'), 0, _hf); return {p, k: /class="k"/.test(m[2])}; }));
  ctx.save(); ctx.translate(x, y); ctx.beginPath(); for(let i = 0; i < 6; i++) ctx.lineTo(Math.cos(i * _hf / 6) * t, Math.sin(i * _hf / 6) * t); ctx.closePath(); ctx.fillStyle = cor; ctx.strokeStyle = '#14110f'; ctx.lineWidth = t * .22; ctx.stroke(); ctx.fill(); const s = t * 1.12 / 24; ctx.scale(s, s); ctx.translate(-12, -12); for(const q of L){ ctx.fillStyle = q.k ? '#14110f' : '#fff3d6'; ctx.fill(q.p, 'evenodd'); } ctx.restore();
}
function habAnel(ctx, x, y, r, cor, a, g){ ctx.globalAlpha = a; for(const [w, c] of [[g + 2.4, '#14110f'], [g, cor]]){ ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.ellipse(x, y, r, r * .72, 0, 0, _hf); ctx.stroke(); } }
function habDebuxa(g, dt){
  if(!hdT()) return; ctx.save(); dt = Math.min(.05, dt || .016);
  for(let i = HABFX.length - 1; i >= 0; i--){
    const f = HABFX[i]; f.t += dt; if(f.t > 1.3){ HABFX.splice(i, 1); continue; } if(f.u.team !== PT && typeof foeVisible === 'function' && !foeVisible(f.u, g)) continue;
    const p = Math.min(1, f.t / .45), e = 1 - (1 - p) * (1 - p); if(p < 1) habAnel(ctx, f.x, f.y + 4, 8 + (f.r - 8) * e, f.cor, 1 - p * .75, 4 * (1 - p) + 1);
    const s = f.t < .15 ? f.t / .15 * 1.15 : 1; ctx.globalAlpha = f.t > 1 ? (1.3 - f.t) / .3 : 1; habIconaCv(ctx, f.k, f.u.x, f.u.y - 44 - Math.min(1, f.t * 3) * 8, 11 * s, HAB_COR[f.u.montaxe && f.u.montaxe.CHASIS || f.u.cls] || '#5b93d6');
  }
  for(const u of g.units){
    if(u.dead || u.inside || (u.team !== PT && typeof foeVisible === 'function' && !foeVisible(u, g))) continue; const t = g.t, y = u.y + 6; ctx.globalAlpha = 1;
    if(u._muro > t){ habAnel(ctx, u.x, u.y - 8, 25 + Math.sin(t * .15), '#7fb0ff', .9, 2.4); ctx.globalAlpha = .16; ctx.fillStyle = '#7fb0ff'; ctx.fill(); }
    if(u._fume > t){   /* un anel baixo, detrás e aos lados: o robot ten que seguir véndose */
      for(let i = 0; i < 7; i++){ const a = i * .898 + t * .012, r = 4.6 + (i % 3) * 1.3, x = u.x + Math.cos(a) * 18, z = y + Math.sin(a) * 8 - 1; ctx.globalAlpha = .5; ctx.fillStyle = '#14110f'; ctx.beginPath(); ctx.arc(x, z, r + 1, 0, _hf); ctx.fill(); ctx.globalAlpha = .72; ctx.fillStyle = i % 2 ? '#cfcabd' : '#b3ada0'; ctx.beginPath(); ctx.arc(x, z, r, 0, _hf); ctx.fill(); }
    }
    if(u._lume > t) for(let i = 0; i < 3; i++){ const x = u.x + (i - 1) * 8, h = 9 + 4 * Math.sin(t * .4 + i * 2); ctx.globalAlpha = 1; for(const [k, c] of [[1.35, '#14110f'], [1, '#f07a1e'], [.55, '#ffd76a']]){ ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - 4 * k, y); ctx.quadraticCurveTo(x - 4 * k, y - h * .6 * k, x, y - h * k); ctx.quadraticCurveTo(x + 4 * k, y - h * .6 * k, x + 4 * k, y); ctx.fill(); } }
    if(u._marca > t){ ctx.globalAlpha = 1; for(const [w, c] of [[3.6, '#14110f'], [1.6, '#ff5340']]){ ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); for(let i = 0; i < 4; i++){ const a = i * _hf / 4 + .785; ctx.moveTo(u.x + Math.cos(a) * 23, u.y - 8 + Math.sin(a) * 19); ctx.lineTo(u.x + Math.cos(a) * 15, u.y - 8 + Math.sin(a) * 12); } ctx.stroke(); } }
    if(u._atord > 0) for(let i = 0; i < 3; i++){ const a = t * .12 + i * 2.09, x = u.x + Math.cos(a) * 12, z = u.y - 38 + Math.sin(a) * 4; ctx.globalAlpha = 1; ctx.fillStyle = '#14110f'; ctx.beginPath(); ctx.arc(x, z, 3.6, 0, _hf); ctx.fill(); ctx.fillStyle = '#ffe36a'; ctx.beginPath(); ctx.arc(x, z, 2.2, 0, _hf); ctx.fill(); }
    const lus = u._cad > t ? '#ff8a3a' : u._perfecto > t ? '#7fe0e8' : u._berro > t ? '#ffc23d' : null; if(lus) habAnel(ctx, u.x, y, 15 + Math.sin(t * .2) * 1.2, lus, .95, 2);
  }
  ctx.restore();
}
/* o nivel, ao lado da vida: ves de lonxe quen é veterano, teu ou del */
function habInsignia(ctx, u, x, y, k){
  if(!(u.nivel > 1)) return; const n = u.nivel; hdTarde(() => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.beginPath(); for(let i = 0; i < 6; i++) ctx.lineTo(Math.cos(i * _hf / 6) * 5.2, Math.sin(i * _hf / 6) * 5.2); ctx.closePath(); ctx.fillStyle = u.team === PT ? '#ffc23d' : '#ff7a5a'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.stroke(); ctx.fill(); ctx.fillStyle = '#14110f'; ctx.font = '900 7.5px "Arial Narrow",Arial,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, 0, .5); ctx.restore(); });
}
const _efxHab = efxDebuxar; efxDebuxar = function(g, dt){ _efxHab(g, dt); try{ habDebuxa(g, dt); }catch(e){ if(!HABUI.avisou){ HABUI.avisou = true; console.error('[habilidades]', e); } } const a = performance.now(); if(!(a - (HABB.ult || 0) < 90)){ HABB.ult = a; try{ habBarraPinta(); }catch(e){ console.error('[barra]', e); } } };
const _limparHab = efxLimpar; efxLimpar = function(){ HABFX.length = 0; return _limparHab.apply(this, arguments); };
