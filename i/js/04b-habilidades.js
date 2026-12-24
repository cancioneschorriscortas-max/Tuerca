/* ============================================================
   HABILIDADES — o núcleo de TUERCA fóra da batalla.

     EXPERIENCIA  o que un robot fixo en combate. Non se garda: SAE do que
                  xa se garda (operacións, baixas, golpes, reparacións), así
                  que os robots de antes xa veñen co seu nivel posto.
     CHASIS       decide a árbore. Un SNIPER con chasis de HEAVY aprende
                  as cousas dun HEAVY: por iso importa o que montas.
     NIVEL        cada nivel, UNHA elección entre dúas. A do nivel 3 é
                  sempre unha ACTIVA: un botón na batalla.

   As pezas dun veterano traen parte do que el viviu (ver
   entregarReconstruccion): un robot montado con boas pezas sae do taller
   cun nivel por diante. Despezar, montar e aprender son o mesmo círculo.

   Aquí están as regras e os números. As pantallas, en 25-habilidades-ui.js.
   O azar do combate sae sempre de rnd(): isto corre dentro da simulación.
   ============================================================ */
const HAB_NIVEIS = [0, 40, 140, 320, 580];      /* experiencia que pide cada nivel, do 1 ao 5 */
const HAB_TROCO = 20;                           /* chatarra por cambiar de idea */

/* [clave, efectos]. Dúas por nivel; a clave leva detrás os textos hb.X e hb.X.d */
const HAB_ARBORES = {
  GRUNT: [
    [['paso', {spd: .12}],                        ['placas', {hp: .15}]],
    [['discrecion', {activa: 'cadencia', seg: 5, rec: 25}], ['conmigo', {activa: 'berro', seg: 6, rec: 30, r: 130}]],
    [['ombro', {banda: .15}],                     ['lobo', {so: .30}]],
    [['terco', {vida2: .30}],                     ['cuarto', {cuarto: 3}]],
  ],
  HEAVY: [
    [['groso', {res: .15}],                       ['motor', {spd: .20}]],
    [['muro', {activa: 'muro', seg: 6, rec: 30, r: 150}],   ['pisada', {activa: 'pisada', seg: 2, rec: 25, r: 90, dano: 18}]],
    [['ancora', {quieto: .15, resQuieto: .20}],   ['rolo', {estr: .60}]],
    [['fortaleza', {auraRes: .20, r: 95}],        ['reactor', {furia: .60}]],
  ],
  SNIPER: [
    [['pulso', {quieto: .20}],                    ['capa', {spd: .15}]],
    [['perfecto', {activa: 'perfecto', seg: 8, rec: 25}],   ['sumir', {activa: 'sumir', seg: 6, rec: 30}]],
    [['lente', {rng: .15}],                       ['remate', {ferido: .40}]],
    [['alento', {alento: 1}],                     ['sinalar', {marca: 5}]],
  ],
  ENGINEER: [
    [['andante', {auraCura: 1.2, r: 100}],        ['remendo', {propia: 1.5}]],
    [['urxencia', {activa: 'urxencia', seg: 1, rec: 30, r: 125, cura: .40}], ['curto', {activa: 'curto', seg: 3, rec: 30, r: 130}]],
    [['compartido', {auraRes: .12, r: 100}],      ['chatarreiro', {chatarra: 6, r: 170}]],
    [['segunda', {segunda: .30, r: 170}],         ['valado', {auraDano: 3, r: 75}]],
  ],
  BOMBARDERO: [
    [['carga', {dmg: .15}],                       ['longo', {rng: .12}]],
    [['chuvia', {activa: 'chuvia', seg: 2, rec: 30, r: 230}], ['fume', {activa: 'fume', seg: 6, rec: 30, r: 110}]],
    [['metralla', {metralla: .35}],               ['demoledor', {estr: .60}]],
    [['dobre', {dobre: .25}],                     ['queima', {queima: 4}]],
  ],
};
const HAB_COR = {GRUNT: '#5b93d6', HEAVY: '#d2493a', SNIPER: '#4fb6c2', ENGINEER: '#e0a92c', BOMBARDERO: '#e07a2a'};

/* ---------- experiencia e nivel ---------- */
function habChasis(rec){ const c = rec && (rec.chasis || (rec.montaxe && rec.montaxe.CHASIS) || rec.cls); return HAB_ARBORES[c] ? c : 'GRUNT'; }
function habXP(rec){
  if(!rec) return 0;
  const a = rec.activity || {};
  return Math.round((rec.ops || 0) * 20 + Math.max(rec.kills || 0, a.kills || 0) * 10 + (a.shots || 0) * .12 + (a.dmgTaken || 0) * .06
    + (a.caps || 0) * 8 + (a.dist || 0) * .002 + (a.veh || 0) * .002 + (rec.totalRepairs || 0) * .05 + (rec.xpMais || 0));
}
function habNivelDe(xp){ let n = 1; for(let i = 1; i < HAB_NIVEIS.length; i++) if(xp >= HAB_NIVEIS[i]) n = i + 1; return n; }
function habNivel(rec){ return habNivelDe(habXP(rec)); }
/* [0..1] do que leva feito cara ao seguinte; 1 se xa está arriba de todo */
function habAvance(xp){ const n = habNivelDe(xp); return n >= HAB_NIVEIS.length ? 1 : (xp - HAB_NIVEIS[n-1]) / (HAB_NIVEIS[n] - HAB_NIVEIS[n-1]); }

/* O que trae unha peza do que viviu o seu dono. O núcleo é onde se lembra; as pernas, pouco. */
const HAB_PARTE = {NUCLEO: .32, CHASIS: .22, CABEZA: .16, BRAZO_DER: .1, BRAZO_ESQ: .08, PERNA_DER: .06, PERNA_ESQ: .06};
function habXPPeza(p){ return p && p.xp ? Math.round(p.xp * (HAB_PARTE[p.tipo] || 0)) : 0; }

/* ---------- o elixido ----------
   rec.arbore = {CHASIS: [0|1|null ×4]}. Vai por chasis: se un robot volve do
   taller noutro corpo, empeza a árbore nova, e se volve ao seu, lémbraa. */
function habElixidas(rec){ const l = rec && rec.arbore && rec.arbore[habChasis(rec)]; return [0, 1, 2, 3].map(i => l && (l[i] === 0 || l[i] === 1) ? l[i] : null); }
function habPendentes(rec){ const n = habNivel(rec) - 1; return habElixidas(rec).slice(0, n).filter(x => x === null).length; }
function habPendentesDe(units){ return (units || []).reduce((s, r) => s + habPendentes(r), 0); }
/* Devolve 0 se é a primeira vez, o prezo se é un cambio, ou -1 se non se pode */
function habPrezo(rec, i, op){ if(i >= habNivel(rec) - 1) return -1; const e = habElixidas(rec)[i]; return e === op ? -1 : e === null ? 0 : HAB_TROCO; }
function habElixir(rec, i, op, D){
  const p = habPrezo(rec, i, op); if(p < 0 || (p && (D.chatarra || 0) < p)) return false;
  if(p) D.chatarra -= p;
  const l = habElixidas(rec); l[i] = op; rec.arbore = rec.arbore || {}; rec.arbore[habChasis(rec)] = l; return true;
}
/* As que lle valen hoxe: se perdeu nivel ao morrer, as de arriba quedan durmidas, non borradas */
function habLista(rec){ const A = HAB_ARBORES[habChasis(rec)], n = habNivel(rec) - 1; return habElixidas(rec).slice(0, n).map((o, i) => o === null ? null : A[i][o]).filter(Boolean); }

/* ---------- no campo ---------- */
/* Un inimigo veterano tamén aprendeu. Non elixe: sáelle do seu nome, sempre igual. */
function habDoInimigo(rec){
  let s = 0; for(const c of String(rec.id || rec.name || '')) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const ch = habChasis(rec); return {id: rec.id, cls: rec.cls, montaxe: rec.montaxe, xpMais: (rec.ops || 0) * 30, ops: rec.ops, arbore: {[ch]: [s & 1, s >> 1 & 1, s >> 2 & 1, s >> 3 & 1]}};
}
function habAplicar(u, rec){
  u.nivel = 1; if(!rec) return u;
  const r = u.team === PT || rec.arbore ? rec : habDoInimigo(rec), L = habLista(r); u.nivel = habNivel(r); if(!L.length) return u;
  const h = {}; u.habs = L.map(x => x[0]);
  h.R = {};   /* cada efecto co seu radio */
  for(const [k, e] of L){ if(e.activa){ u.activa = {k, ...e}; u.recarga = 0; continue; } for(const c in e) if(c !== 'r'){ h[c] = (h[c] || 0) + e[c]; h.R[c] = e.r || 0; } }
  if(h.hp){ u.max = Math.round(u.max * (1 + h.hp)); u.hp = u.max; }
  if(h.dmg) u.dmg *= 1 + h.dmg;
  if(h.rng) u.rng = Math.round(u.rng * (1 + h.rng));
  if(h.spd) u.spd *= 1 + h.spd;
  u.h = h; return u;
}
const _habVivo = v => !v.dead && !v.inerte && !v.extraido && !v.inside;
function _habCerca(g, u, r, amigos){ return g.units.filter(v => v !== u && _habVivo(v) && (v.team === u.team) === amigos && Math.hypot(v.x - u.x, v.y - u.y) <= r); }
function _habQuieto(u, g){ return g.t - (u._movedT === undefined ? -999 : u._movedT) > 40; }

/* Canto dano fai este tiro. foe = null cando lle dá a unha estrutura ou vehículo. */
function habDano(u, foe, d, g){
  const h = u.h; let k = 1;
  if(h){
    if(h.quieto && _habQuieto(u, g)) k += h.quieto;
    if(h.furia && u.hp < u.max * .35) k += h.furia;
    if(!foe && h.estr) k += h.estr;
    if(foe && h.ferido && foe.hp < foe.max * .4) k += h.ferido;
    if(h.banda || h.so){ const ha = _habCerca(g, u, 95, true).length > 0; if(ha && h.banda) k += h.banda; if(!ha && h.so) k += h.so; }
    if(h.cuarto){ u._tiros = (u._tiros || 0) + 1; if(u._tiros % 4 === 0){ k *= h.cuarto; u._forte = g.t; } }
  }
  if(u._berro > g.t) k += .25;
  if(u._perfecto > g.t){ k *= 3; u._perfecto = 0; u.rng = u._rng0 || u.rng; u._forte = g.t; }
  if(foe && foe._marca > g.t) k *= 1.2;
  return d * k;
}
/* Canto lle chega de verdade a quen o recibe, veña de onde veña. */
function habRecibe(u, d, g){
  let k = 1; const h = u.h;
  if(h){ if(h.res) k *= 1 - h.res; if(h.resQuieto && _habQuieto(u, g)) k *= 1 - h.resQuieto; }
  if(u._aura > g.t) k *= 1 - (u._auraF || 0);
  if(u._muro > g.t) k *= .3;
  if(u._fume > g.t) k *= .5;
  return d * k;
}
/* Dano que non vén dun disparo: tamén tomba, e conta como abate de quen o fixo */
function habFere(u, v, d, g){
  v.hp -= habRecibe(v, d, g); if(v.act) v.act.dmgTaken += d;
  if(v.hp <= 0 && !v.dead && !(typeof cheatDeath === 'function' && cheatDeath(v, g)) && !habSalva(v, g)) abater(u, v, g);
}
/* O que pasa despois de acertar */
function habTrasTiro(u, foe, d, g){
  const h = u.h; if(!h) return;
  if(h.marca) foe._marca = g.t + h.marca * 60;
  if(h.queima){ foe._lume = g.t + h.queima * 60; foe._lumeD = Math.max(1.5, u.dmg * .08); foe._lumeDe = u; }
  if(h.metralla) for(const v of _habCerca(g, foe, 42, true)) habFere(u, v, d * h.metralla, g);
  if(h.dobre && rnd() < h.dobre) u.cool = 8;
}
function habAbate(u, foe, g){
  if(u.h && u.h.alento) u.cool = 0;
  if(foe.team === PT) return;
  for(const v of g.units) if(v.team === PT && v.h && v.h.chatarra && _habVivo(v) && Math.hypot(v.x - foe.x, v.y - foe.y) < v.h.R.chatarra){ dropScrap(g, foe.x - 9, foe.y + 5, v.h.chatarra); break; }
}
/* Ía caer. ¿Hai quen o impida? */
function habSalva(u, g){
  if(u.dead || u.hp > 0) return false;
  if(u.h && u.h.vida2 && !u._vida2){ u._vida2 = true; u.hp = u.max * u.h.vida2; _habAviso(u, g, 'terco'); return true; }
  const m = g.units.find(v => v !== u && v.team === u.team && v.h && v.h.segunda && !v._segunda && _habVivo(v) && Math.hypot(v.x - u.x, v.y - u.y) < v.h.R.segunda);
  if(!m) return false;
  m._segunda = true; u.hp = u.max * m.h.segunda; _habAviso(u, g, 'segunda'); return true;
}
function _habAviso(u, g, k){
  if(typeof habFx === 'function') habFx(u, g, k);
  if(u.team === PT && typeof radio === 'function') radio(TXT('hb.r.' + k, {n: u.name}), '#ffcf5a', {x: u.x, y: u.y});
}

/* ---------- a activa ---------- */
function habLista_(u){ return !!u.activa && _habVivo(u) && !(u.recarga > 0) && !(u._atord > 0); }
function habUsar(u, g){
  if(!habLista_(u)) return false;
  const a = u.activa, fin = g.t + a.seg * 60, amigos = () => [u, ..._habCerca(g, u, a.r, true)], malos = () => _habCerca(g, u, a.r, false);
  switch(a.activa){
    case 'cadencia': u._cad = fin; break;
    case 'berro':    for(const v of amigos()) v._berro = fin; break;
    case 'muro':     u._muro = fin; break;
    case 'perfecto': if(!(u._perfecto > g.t)){ u._rng0 = u.rng; u.rng = Math.round(u.rng * 1.5); } u._perfecto = fin; u.cool = 0; break;
    case 'sumir':    u._sumido = fin; break;
    case 'fume':     for(const v of amigos()) v._fume = fin; break;
    case 'urxencia': { let cura = 0; for(const v of amigos()){ const q = Math.min(v.max - v.hp, v.max * a.cura); v.hp += q; cura += q; v._curandoT = g.t; } if(u.repairs !== undefined) u.repairs += cura; break; }
    case 'pisada': case 'curto': {
      const M = malos(); for(const v of M){ v._atord = a.seg * 60; if(a.dano) habFere(u, v, a.dano, g); }
      if(a.activa === 'curto') for(const t of [...(g.turrets || []), ...(g.vehicles || [])]) if(t.team !== u.team && t.team !== -1 && !t.destroyed && Math.hypot(t.x - u.x, t.y - u.y) < a.r) t.cool = Math.max(t.cool || 0, a.seg * 60);
      if(typeof addShake === 'function' && a.dano) addShake(g, 3); break; }
    case 'chuvia': {
      const M = malos().sort((p, q) => Math.hypot(p.x-u.x, p.y-u.y) - Math.hypot(q.x-u.x, q.y-u.y)); if(!M.length) return false;   /* sen branco non se gasta */
      g._chuvia = g._chuvia || []; for(let i = 0; i < 6; i++) g._chuvia.push({t: g.t + 12 + i * 14, x: M[0].x + (rnd() - .5) * 80, y: M[0].y + (rnd() - .5) * 60, d: Math.max(14, u.dmg * .7), de: u}); break; }
  }
  u.recarga = a.rec * 60; u._habT = g.t; if(u.act) u.act.habs = (u.act.habs || 0) + 1;
  if(typeof habFx === 'function') habFx(u, g, a.k, a.r);
  return true;
}
/* A IA úsaas cando lle serven, e dá un segundo de marxe para que se vexa vir */
function _habIA(u, g){
  if(!habLista_(u)) return;
  const a = u.activa, n = r => _habCerca(g, u, r, false).length;
  const vai = a.activa === 'urxencia' ? [u, ..._habCerca(g, u, a.r, true)].some(v => v.hp < v.max * .5) : a.activa === 'sumir' ? u.hp < u.max * .5 && n(u.rng) > 0 : a.activa === 'pisada' || a.activa === 'curto' ? n(a.r * .8) > 0 : n(u.rng) > 0;
  if(vai && rnd() < .35) habUsar(u, g);
}
function habTick(g){
  const lento = g.t % 15 === 0;
  for(const u of g.units){
    if(u.dead) continue;
    if(u.recarga > 0) u.recarga--;
    if(u._atord > 0) u._atord--;
    if(u._cad > g.t && u.cool > 0) u.cool--;
    if(u._rng0 && u._perfecto !== 0 && u._perfecto <= g.t){ u.rng = u._rng0; u._rng0 = 0; u._perfecto = 0; }
    if((u._berro > g.t) !== !!u._apura){ u._apura = !u._apura; u.spd *= u._apura ? 1.25 : .8; }
    if(!lento) continue;
    if(u._lume > g.t) habFere(u._lumeDe, u, (u._lumeD || 2) / 4, g);
    if(u.dead) continue;
    const h = u.h;
    if(h && _habVivo(u)){
      if(h.propia && u.hp < u.max) u.hp = Math.min(u.max, u.hp + h.propia / 4);
      if(h.auraCura) for(const v of _habCerca(g, u, h.R.auraCura, true)) if(v.hp < v.max){ v.hp = Math.min(v.max, v.hp + h.auraCura / 4); u.repairs = (u.repairs || 0) + h.auraCura / 4; }
      if(h.auraRes) for(const v of _habCerca(g, u, h.R.auraRes, true)){ v._auraF = v._aura > g.t ? Math.max(v._auraF || 0, h.auraRes) : h.auraRes; v._aura = g.t + 20; }
      if(h.auraDano) for(const v of _habCerca(g, u, h.R.auraDano, false)) habFere(u, v, h.auraDano / 4, g);
    }
    if(u.activa && g.t % 30 === 0 && g.modo !== 'pvp' && u.team !== PT) _habIA(u, g);
  }
  if(g._chuvia && g._chuvia.length){
    for(const b of g._chuvia) if(b.t <= g.t && !b.feita){
      b.feita = true; g.booms = g.booms || []; g.booms.push({x: b.x, y: b.y, t: 22, big: false}); if(typeof sfxT === 'function') sfxT('expl_struct', 90);
      for(const v of g.units) if(_habVivo(v) && v.team !== b.de.team && Math.hypot(v.x - b.x, v.y - b.y) < 38) habFere(b.de, v, b.d, g);
    }
    g._chuvia = g._chuvia.filter(b => !b.feita);
  }
}

/* Efectos que se ven, nun número: é o que viaxa no duelo en liña */
const HAB_FX = ['_cad', '_berro', '_muro', '_perfecto', '_sumido', '_fume', '_lume', '_marca'];
function habBits(u){ const t = typeof game !== 'undefined' && game ? game.t : 0; let b = u._atord > 0 ? 256 : 0; HAB_FX.forEach((k, i) => { if(u[k] > t) b |= 1 << i; }); return b; }
/* O convidado non simula: do que lle chega reconstrúe o que precisa para debuxar e premer */
function habDoSnap(u, t){
  u.nivel = u.nv || 1; if(u.hb){ for(const c in HAB_ARBORES) for(const x of HAB_ARBORES[c][1]) if(x[0] === u.hb[0]) u.activa = {k: x[0], ...x[1]}; u.recarga = u.hb[1] * 6; }
  HAB_FX.forEach((k, i) => { u[k] = u.fx & (1 << i) ? t + 20 : 0; }); u._atord = u.fx & 256 ? 20 : 0; return u;
}

/* ---------- textos ---------- */
(function(){
  /* clave: [gl nome, gl que fai, es nome, es, en nome, en] */
  const X = {
    paso: ['Paso lixeiro', '+12% de velocidade.', 'Paso ligero', '+12% de velocidad.', 'Light step', '+12% speed.'],
    placas: ['Placas de máis', '+15% de vida.', 'Placas de más', '+15% de vida.', 'Extra plates', '+15% health.'],
    discrecion: ['Fogo a discreción', 'Durante 5 segundos dispara o dobre de rápido.', 'Fuego a discreción', 'Durante 5 segundos dispara el doble de rápido.', 'Fire at will', 'Fires twice as fast for 5 seconds.'],
    conmigo: ['Comigo!', 'Durante 6 segundos, el e os de preto pegan e corren un 25% máis.', '¡Conmigo!', 'Durante 6 segundos, él y los de cerca pegan y corren un 25% más.', 'With me!', 'For 6 seconds it and nearby allies hit and run 25% better.'],
    ombro: ['Ombro con ombro', '+15% de dano cun compañeiro ao lado.', 'Hombro con hombro', '+15% de daño con un compañero al lado.', 'Shoulder to shoulder', '+15% damage with an ally beside it.'],
    lobo: ['Lobo só', '+30% de dano se non ten ninguén preto.', 'Lobo solitario', '+30% de daño si no tiene a nadie cerca.', 'Lone wolf', '+30% damage with no ally nearby.'],
    terco: ['Teimudo', 'Unha vez por batalla négase a caer: érguese co 30% da vida.', 'Terco', 'Una vez por batalla se niega a caer: se levanta con el 30% de la vida.', 'Stubborn', 'Once per battle it refuses to fall and gets back up at 30% health.'],
    cuarto: ['O cuarto tiro', 'Un de cada catro disparos fai o triple de dano.', 'El cuarto tiro', 'Uno de cada cuatro disparos hace el triple de daño.', 'The fourth shot', 'Every fourth shot deals triple damage.'],
    groso: ['Blindaxe grosa', 'Recibe un 15% menos de dano.', 'Blindaje grueso', 'Recibe un 15% menos de daño.', 'Thick armour', 'Takes 15% less damage.'],
    motor: ['Motor gordo', '+20% de velocidade.', 'Motor gordo', '+20% de velocidad.', 'Big engine', '+20% speed.'],
    muro: ['Muro', 'Durante 6 segundos os inimigos dispáranlle a el, e case non o notan as placas: 70% menos de dano.', 'Muro', 'Durante 6 segundos los enemigos le disparan a él, y recibe un 70% menos de daño.', 'Wall', 'For 6 seconds enemies shoot at it, and it takes 70% less damage.'],
    pisada: ['Pisada', 'Golpea o chan: dana e deixa parados 2 segundos aos inimigos de preto.', 'Pisotón', 'Golpea el suelo: daña y deja parados 2 segundos a los enemigos de cerca.', 'Stomp', 'Hits the ground: damages nearby enemies and stops them for 2 seconds.'],
    ancora: ['Áncora', 'Parado, fai un 15% máis de dano e recibe un 20% menos.', 'Ancla', 'Quieto, hace un 15% más de daño y recibe un 20% menos.', 'Anchor', 'Standing still it deals 15% more damage and takes 20% less.'],
    rolo: ['Rolo', '+60% de dano contra muros, torretas, vehículos e bases.', 'Rodillo', '+60% de daño contra muros, torretas, vehículos y bases.', 'Steamroller', '+60% damage to walls, turrets, vehicles and bases.'],
    fortaleza: ['Fortaleza', 'Os compañeiros que ten preto reciben un 20% menos de dano.', 'Fortaleza', 'Los compañeros que tiene cerca reciben un 20% menos de daño.', 'Fortress', 'Allies near it take 20% less damage.'],
    reactor: ['Reactor ao vermello', 'Con menos dun terzo da vida, +60% de dano.', 'Reactor al rojo', 'Con menos de un tercio de la vida, +60% de daño.', 'Red-hot reactor', 'Below a third of its health, +60% damage.'],
    pulso: ['Pulso firme', 'Parado, +20% de dano.', 'Pulso firme', 'Quieto, +20% de daño.', 'Steady hand', 'Standing still, +20% damage.'],
    capa: ['Capa lixeira', '+15% de velocidade.', 'Capa ligera', '+15% de velocidad.', 'Light cloak', '+15% speed.'],
    perfecto: ['Tiro perfecto', 'O seguinte disparo fai o triple de dano e chega un 50% máis lonxe.', 'Tiro perfecto', 'El siguiente disparo hace el triple de daño y llega un 50% más lejos.', 'Perfect shot', 'The next shot deals triple damage and reaches 50% farther.'],
    sumir: ['Desaparecer', 'Durante 6 segundos ninguén lle dispara.', 'Desaparecer', 'Durante 6 segundos nadie le dispara.', 'Vanish', 'Nobody targets it for 6 seconds.'],
    lente: ['Lente longa', '+15% de alcance.', 'Lente larga', '+15% de alcance.', 'Long lens', '+15% range.'],
    remate: ['Remate', '+40% de dano contra quen estea por debaixo do 40% da vida.', 'Remate', '+40% de daño contra quien esté por debajo del 40% de la vida.', 'Finisher', '+40% damage to targets below 40% health.'],
    alento: ['Alento', 'Se o disparo tomba a alguén, recarga no acto.', 'Respiración', 'Si el disparo tumba a alguien, recarga al instante.', 'Breath', 'If the shot takes someone down, it reloads at once.'],
    sinalar: ['Sinalar', 'A quen lle dá, todos lle fan un 20% máis de dano durante 5 segundos.', 'Señalar', 'A quien le da, todos le hacen un 20% más de daño durante 5 segundos.', 'Mark', 'Whoever it hits takes 20% more damage from everyone for 5 seconds.'],
    andante: ['Taller andante', 'Repara a modo aos compañeiros que ten preto, tamén mentres anda.', 'Taller andante', 'Repara poco a poco a los compañeros que tiene cerca, también mientras anda.', 'Walking workshop', 'Slowly repairs nearby allies, even on the move.'],
    remendo: ['Remendos', 'Repárase só, a modo.', 'Remiendos', 'Se repara solo, poco a poco.', 'Patchwork', 'Slowly repairs itself.'],
    urxencia: ['Soldadura de urxencia', 'Repara de golpe un 40% da vida, a el e aos de preto.', 'Soldadura de urgencia', 'Repara de golpe un 40% de la vida, a él y a los de cerca.', 'Emergency weld', 'Instantly repairs 40% health for itself and nearby allies.'],
    curto: ['Curtocircuíto', 'Deixa parados 3 segundos aos inimigos de preto. Tamén ás torretas e aos vehículos.', 'Cortocircuito', 'Deja parados 3 segundos a los enemigos de cerca. También a las torretas y a los vehículos.', 'Short circuit', 'Shuts down nearby enemies for 3 seconds, turrets and vehicles too.'],
    compartido: ['Escudo compartido', 'Os compañeiros que ten preto reciben un 12% menos de dano.', 'Escudo compartido', 'Los compañeros que tiene cerca reciben un 12% menos de daño.', 'Shared shield', 'Allies near it take 12% less damage.'],
    chatarreiro: ['Chatarreiro', 'Os inimigos que caen preto del soltan 6⚙ máis.', 'Chatarrero', 'Los enemigos que caen cerca de él sueltan 6⚙ más.', 'Scrapper', 'Enemies that fall near it drop 6⚙ more.'],
    segunda: ['Segunda vida', 'Unha vez por batalla, salva a un compañeiro que ía caer preto del.', 'Segunda vida', 'Una vez por batalla, salva a un compañero que iba a caer cerca de él.', 'Second life', 'Once per battle it saves an ally about to fall nearby.'],
    valado: ['Valado eléctrico', 'Os inimigos que se lle achegan van perdendo vida.', 'Valla eléctrica', 'Los enemigos que se le acercan van perdiendo vida.', 'Electric fence', 'Enemies that get close keep losing health.'],
    carga: ['Carga extra', '+15% de dano.', 'Carga extra', '+15% de daño.', 'Extra charge', '+15% damage.'],
    longo: ['Brazo longo', '+12% de alcance.', 'Brazo largo', '+12% de alcance.', 'Long arm', '+12% range.'],
    chuvia: ['Chuvia de bombas', 'Seis bombas seguidas sobre o inimigo máis próximo.', 'Lluvia de bombas', 'Seis bombas seguidas sobre el enemigo más cercano.', 'Bomb rain', 'Six bombs in a row on the nearest enemy.'],
    fume: ['Fume', 'Durante 6 segundos, el e os de preto reciben a metade de dano.', 'Humo', 'Durante 6 segundos, él y los de cerca reciben la mitad de daño.', 'Smoke', 'For 6 seconds it and nearby allies take half damage.'],
    metralla: ['Metralla', 'Cada impacto dana tamén a quen estea ao lado do branco.', 'Metralla', 'Cada impacto daña también a quien esté al lado del objetivo.', 'Shrapnel', 'Every hit also hurts whoever stands beside the target.'],
    demoledor: ['Demoledor', '+60% de dano contra muros, torretas, vehículos e bases.', 'Demoledor', '+60% de daño contra muros, torretas, vehículos y bases.', 'Wrecker', '+60% damage to walls, turrets, vehicles and bases.'],
    dobre: ['Dobre carga', 'Un de cada catro disparos vén con outro detrás.', 'Doble carga', 'Uno de cada cuatro disparos viene con otro detrás.', 'Double charge', 'One shot in four is followed by another.'],
    queima: ['Terra queimada', 'O que golpea segue ardendo 4 segundos.', 'Tierra quemada', 'Lo que golpea sigue ardiendo 4 segundos.', 'Scorched earth', 'Whatever it hits keeps burning for 4 seconds.'],
  };
  const L = {gl: 0, es: 2, en: 4};
  for(const l in L) for(const k in X){ LANGS[l]['hb.' + k] = X[k][L[l]]; LANGS[l]['hb.' + k + '.d'] = X[k][L[l] + 1]; }
  /* O tanque dicía «jeep» en todas partes */
  const V = {gl: ['jeep', 'tanque'], es: ['jeep', 'tanque'], en: ['jeep', 'tank']};
  for(const l in V) for(const k of ['r.ocupouJeep', 'r.saiuJeep', 'r.caeuJeep', 'r.reparandoJeep', 'r.irJeep', 'r.jeepSel', 'ui.noJeep', 'ui.baixarJeep', 'r.saiuJeepExpl', 'r.nonSaiuJeepExpl'])
    LANGS[l][k.replace(/[jJ]eep/, m => m === 'jeep' ? 'tanque' : 'Tanque')] = LANGS[l][k].replace(/JEEP/g, V[l][1].toUpperCase()).replace(/Jeep/g, V[l][1][0].toUpperCase() + V[l][1].slice(1)).replace(/jeep/g, V[l][1]);
  Object.assign(LANGS.gl, {'hb.tit': 'Habilidades', 'hb.nivel': 'Nivel {n}', 'hb.regra': 'O chasis decide a árbore. Cada nivel, unha elección.', 'hb.chasis': 'Chasis {c}', 'hb.xp': '{a} / {b} de experiencia', 'hb.max': 'Nivel máximo', 'hb.activa': 'Botón en batalla', 'hb.rec': 'recarga {s} s',
    'hb.elixir': 'Elixir', 'hb.trocar': 'Cambiar por {c}⚙', 'hb.postaAqui': 'Aprendida', 'hb.pecha': 'No nivel {n}', 'hb.pend': '{n} por elixir', 'hb.pend1': '1 por elixir', 'hb.nada': 'Todo elixido', 'hb.seguir': 'Seguir', 'hb.pechar': 'Volver', 'hb.sobe': '{n} sobe ao nivel {v}', 'hb.gana': '+{x} de experiencia', 'hb.ir': 'Elixir habilidades ({n})', 'hb.sen': 'Aínda non tes robots.',
    'hb.taller': 'Aprenderá coma un {c}', 'hb.tallerN': 'As pezas lembran: sae no nivel {n}', 'hb.r.terco': '{n} négase a caer!', 'hb.r.segunda': '{n} ía caer. Alguén chegou a tempo.', 'hb.tecla': 'Q ou clic: {h}', 'hb.como': 'A experiencia gáñase loitando, reparando e volvendo da batalla.'});
  Object.assign(LANGS.es, {'hb.tit': 'Habilidades', 'hb.nivel': 'Nivel {n}', 'hb.regra': 'El chasis decide el árbol. Cada nivel, una elección.', 'hb.chasis': 'Chasis {c}', 'hb.xp': '{a} / {b} de experiencia', 'hb.max': 'Nivel máximo', 'hb.activa': 'Botón en batalla', 'hb.rec': 'recarga {s} s',
    'hb.elixir': 'Elegir', 'hb.trocar': 'Cambiar por {c}⚙', 'hb.postaAqui': 'Aprendida', 'hb.pecha': 'En el nivel {n}', 'hb.pend': '{n} por elegir', 'hb.pend1': '1 por elegir', 'hb.nada': 'Todo elegido', 'hb.seguir': 'Seguir', 'hb.pechar': 'Volver', 'hb.sobe': '{n} sube al nivel {v}', 'hb.gana': '+{x} de experiencia', 'hb.ir': 'Elegir habilidades ({n})', 'hb.sen': 'Aún no tienes robots.',
    'hb.taller': 'Aprenderá como un {c}', 'hb.tallerN': 'Las piezas recuerdan: sale en el nivel {n}', 'hb.r.terco': '¡{n} se niega a caer!', 'hb.r.segunda': '{n} iba a caer. Alguien llegó a tiempo.', 'hb.tecla': 'Q o clic: {h}', 'hb.como': 'La experiencia se gana luchando, reparando y volviendo de la batalla.'});
  Object.assign(LANGS.en, {'hb.tit': 'Skills', 'hb.nivel': 'Level {n}', 'hb.regra': 'The chassis sets the tree. Every level, one choice.', 'hb.chasis': '{c} chassis', 'hb.xp': '{a} / {b} experience', 'hb.max': 'Top level', 'hb.activa': 'Battle button', 'hb.rec': '{s} s cooldown',
    'hb.elixir': 'Choose', 'hb.trocar': 'Swap for {c}⚙', 'hb.postaAqui': 'Learned', 'hb.pecha': 'At level {n}', 'hb.pend': '{n} to choose', 'hb.pend1': '1 to choose', 'hb.nada': 'All chosen', 'hb.seguir': 'Continue', 'hb.pechar': 'Back', 'hb.sobe': '{n} reaches level {v}', 'hb.gana': '+{x} experience', 'hb.ir': 'Choose skills ({n})', 'hb.sen': 'You have no robots yet.',
    'hb.taller': 'It will learn like a {c}', 'hb.tallerN': 'Parts remember: starts at level {n}', 'hb.r.terco': '{n} refuses to fall!', 'hb.r.segunda': '{n} was going down. Someone got there in time.', 'hb.tecla': 'Q or click: {h}', 'hb.como': 'Experience comes from fighting, repairing and making it back.'});
})();
/* 'r.ocupouJeep' ou 'r.ocupouTanque', segundo o que sexa */
function VEHTXT(v, k){ return v && v.tipo === 'TANQUE' ? k.replace(/[jJ]eep/, m => m === 'jeep' ? 'tanque' : 'Tanque') : k; }
