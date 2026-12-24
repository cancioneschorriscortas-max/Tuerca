/* ============================================================
   HABILIDADES (js/04b-habilidades.js). As regras, non o debuxo.
   ============================================================ */
const { proba, afirmar, igual } = require('./probar.js');
const { cargarXogo, novaBatalla, avanzar, crearRoster, asentar } = require('./arnes.js');
const fs = require('fs'), path = require('path');

const conNivel = (S, cls, n, eleccions) => { const r = crearRoster(S, 1, [cls])[0]; r.xpMais = S.aval('HAB_NIVEIS')[n - 1]; r.arbore = {[cls]: eleccions || [null, null, null, null]}; return r; };
const fn = (S, nome) => S.aval(nome);

proba('cada clase ten catro niveis de dúas, con texto nos tres idiomas e icona', () => {
  const S = cargarXogo(), A = fn(S, 'HAB_ARBORES'), L = fn(S, 'LANGS'), ui = fs.readFileSync(path.join(__dirname, '..', 'i', 'js', '25-habilidades-ui.js'), 'utf8'), vistas = new Set();
  for(const c in A){
    igual(A[c].length, 4, c);
    A[c].forEach((t, i) => { igual(t.length, 2, c + i); for(const [k, e] of t){
      afirmar(!vistas.has(k), 'repetida: ' + k); vistas.add(k); igual(!!e.activa, i === 1, `${k}: a activa vai no segundo chanzo`);
      for(const l of ['gl', 'es', 'en']) afirmar(L[l]['hb.' + k] && L[l]['hb.' + k + '.d'], `${k} sen texto en ${l}`);
      afirmar(new RegExp(`\\b${k}: '<`).test(ui), `${k} sen icona`); } });
  }
  igual(vistas.size, 40);
});
proba('a experiencia sae do que fixo, e o nivel dela', () => {
  const S = cargarXogo(), r = crearRoster(S, 1, ['GRUNT'])[0], N = fn(S, 'habNivel');
  igual(N(r), 1, 'recruta'); r.ops = 3; igual(N(r), 2, 'tres operacións'); r.kills = 12; igual(N(r), 3, 'e doce abates'); r.xpMais = 9999; igual(N(r), 5, 'teito');
});
proba('elixir é de balde; cambiar custa, e sen chatarra non se cambia', () => {
  const S = cargarXogo(), e = fn(S, 'habElixir'), D = {chatarra: 25}, r = conNivel(S, 'GRUNT', 2);
  afirmar(!e(r, 1, 0, D), 'elixiu nun nivel que non ten'); afirmar(e(r, 0, 0, D), 'non puido elixir'); igual(D.chatarra, 25);
  afirmar(!e(r, 0, 0, D), 'elixiu dúas veces a mesma'); afirmar(e(r, 0, 1, D), 'non puido cambiar'); igual(D.chatarra, 5); afirmar(!e(r, 0, 0, D), 'cambiou sen chatarra'); igual(D.chatarra, 5);
});
proba('o chasis manda na árbore, e cada chasis garda a súa', () => {
  const S = cargarXogo(), r = conNivel(S, 'SNIPER', 3, [0, 0, null, null]), L = () => fn(S, 'habLista')(r).map(x => x[0]).join();
  igual(L(), 'pulso,perfecto'); r.montaxe = {CHASIS: 'HEAVY'}; igual(L(), ''); fn(S, 'habElixir')(r, 0, 0, {chatarra: 0}); igual(L(), 'groso'); r.montaxe = {CHASIS: 'SNIPER'}; igual(L(), 'pulso,perfecto');
});
proba('as pezas dun veterano traen experiencia, e nunca máis ca a que tiña', () => {
  const S = cargarXogo(), P = fn(S, 'HAB_PARTE'), f = fn(S, 'habXPPeza'); let s = 0; for(const t in P) s += f({tipo: t, xp: 400});
  igual(Object.keys(P).length, 7); afirmar(s <= 402 && s > 380, 'suma ' + s); igual(f({tipo: 'NUCLEO'}), 0, 'peza vella sen xp');
});
proba('reconstruír con pezas alleas suma experiencia; coas súas propias, non', async () => {
  const S = cargarXogo(); await asentar(); const D = fn(S, 'DATA'), f = fn(S, 'habXP');
  for(const [de, suma] of [['OUTRO', 128], ['T-01', 0]]){ const r = conNivel(S, 'GRUNT', 1), antes = f(r); D.units = []; D.reconstruccion = {rec: r, pezas: {NUCLEO: {id: 'p', tipo: 'NUCLEO', deId: de, deNome: 'VELLO', deCls: 'GRUNT', act: 0, xp: 400}}, encargadaOp: -1}; fn(S, 'entregarReconstruccion')([]); igual(D.units.length, 1, 'non se entregou'); igual(f(D.units[0]) - antes, suma, 'pezas de ' + de); }
});
proba('as pasivas cambian os números da unidade', () => {
  const S = cargarXogo(), g = novaBatalla(S, {roster: [conNivel(S, 'GRUNT', 1), {...conNivel(S, 'GRUNT', 2, [1, null, null, null]), id: 'B'}], op: 2, semente: 5}), [a, b] = g.units.filter(u => u.team === 0);
  igual(a.nivel, 1); igual(b.nivel, 2); igual(b.max, Math.round(a.max * 1.15));
});
proba('a activa gástase, recarga e volve', () => {
  const S = cargarXogo(), g = novaBatalla(S, {roster: [conNivel(S, 'HEAVY', 3, [0, 0, null, null])], op: 2, semente: 5}), u = g.units.find(x => x.team === 0), usar = fn(S, 'habUsar');
  igual(u.activa.k, 'muro'); afirmar(usar(u, g), 'non a usou'); afirmar(!usar(u, g), 'usouna dúas veces seguidas');
  afirmar(Math.abs(fn(S, 'habRecibe')(u, 100, g) - 85 * .3) < .01, 'muro non protexe'); u.recarga = 2; fn(S, 'habTick')(g); fn(S, 'habTick')(g); afirmar(fn(S, 'habLista_')(u), 'non recargou');
});
proba('unha habilidade que mata mata de verdade: conta, e deixa chatarra', () => {
  const S = cargarXogo(), g = novaBatalla(S, {roster: [conNivel(S, 'HEAVY', 3, [0, 1, null, null])], op: 2, semente: 5}), u = g.units.find(x => x.team === 0), v = g.units.find(x => x.team === 1);
  v.x = u.x + 30; v.y = u.y; v.hp = 3; v.h = null; const k = u.kills, r = g.scrap.length; fn(S, 'habUsar')(u, g);
  afirmar(v.dead, 'segue vivo con ' + v.hp); igual(u.kills, k + 1); afirmar(g.scrap.length > r, 'non deixou chatarra');
});
proba('Teimudo só salva unha vez', () => {
  const S = cargarXogo(), g = novaBatalla(S, {roster: [conNivel(S, 'GRUNT', 5, [0, 0, 0, 0])], op: 2, semente: 5}), u = g.units.find(x => x.team === 0), s = fn(S, 'habSalva');
  u.hp = -4; afirmar(s(u, g), 'non o salvou'); afirmar(u.hp > 0); u.hp = -4; afirmar(!s(u, g), 'salvouno outra vez');
});
proba('os efectos viaxan no duelo e volven iguais', () => {
  const S = cargarXogo(), g = novaBatalla(S, {roster: [conNivel(S, 'HEAVY', 3, [0, 0, null, null])], op: 2, semente: 5}), u = g.units.find(x => x.team === 0);
  fn(S, 'habUsar')(u, g); u._atord = 60; const o = fn(S, 'habDoSnap')({fx: fn(S, 'habBits')(u), nv: 3, hb: ['muro', 300]}, g.t);
  afirmar(o._muro > g.t && o._atord > 0 && !(o._fume > g.t), 'efectos'); igual(o.activa.k, 'muro'); igual(o.recarga, 1800); igual(o.nivel, 3);
});
proba('batallas enteiras con todas as habilidades postas, sen números rotos', () => {
  const S = cargarXogo(), C = ['GRUNT', 'HEAVY', 'SNIPER', 'ENGINEER', 'BOMBARDERO'], usar = fn(S, 'habUsar');
  for(const op of [0, 1]){
    const g = novaBatalla(S, {roster: C.map((c, i) => ({...conNivel(S, c, 5, [op, op, op, op]), id: 'V' + i})), op: 2, semente: 77 + op}); let usos = 0; const F = g.units.filter(u => u.team === 1); F.forEach((f, i) => { f.ops = 20; });
    for(let i = 0; i < 40 && !g.over; i++){ avanzar(S, g, 60); for(const u of g.units) if(u.team === 0 && usar(u, g)) usos++;
      if(i === 5){ const m = g.units.find(u => u.team === 0 && !u.dead); F.forEach((f, j) => { if(!f.dead){ f.x = m.x + 60 + j * 8; f.y = m.y + 10; } }); }
      for(const u of g.units) afirmar([u.hp, u.max, u.x, u.y, u.spd, u.rng, u.dmg].every(Number.isFinite) && u.hp <= u.max + .01 && u.spd < 9, `${u.cls} roto no segundo ${i}: hp ${u.hp}/${u.max} spd ${u.spd}`); }
    afirmar(usos > 4, 'case non as usou: ' + usos);
  }
});
