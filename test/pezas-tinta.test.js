/* PEZAS EN TINTA (js/19d2-pezas-tinta.js, 19e2-montar-tinta.js): os robots feitos de anacos. */
const fs = require('fs'), path = require('path');
const { proba, afirmar } = require('./probar.js');
const JS = path.join(__dirname, '..', 'i', 'js'), HD_ = path.join(__dirname, '..', 'i', 'ui', 'hd');
const ler = f => fs.readFileSync(path.join(JS, f), 'utf8');
const P = new Function(ler('19d2-pezas-tinta.js') + ';return PEZAS_TINTA;')();
const M = new Function('PEZAS_TINTA', 'performance', 'let mon3dDebuxar, mon3dVista;' + ler('19e2-montar-tinta.js') + ';return { mtCapas, mtPuro, mtClave };')(P, { now: () => 0 });
const CLS = ['GRUNT', 'HEAVY', 'ENGINEER', 'SNIPER', 'BOMBARDERO'], CAPAS = ['TORSO', 'MOCHILA', 'CABEZA', 'BRAZO_D', 'BRAZO_E', 'ARMA', 'PERNA_D', 'PERNA_E'];
const puro = c => ({ CHASIS: c, CABEZA: c, BRAZO_DER: c, BRAZO_ESQ: c, PERNA_DER: c, PERNA_ESQ: c });

proba('pezas en tinta: están todas, en todos os cadros e nas dúas cores', () => {
  afirmar(P.cad.length === 104 && P.corpo.length === 104 && P.raiz.length === 8, 'faltan cadros');
  for(const c of CLS){
    for(const k of CAPAS){ afirmar(P.cls[c].fr[k].length === 104, `${c} ${k}: non ten os 104 cadros`); for(const f of P.cls[c].fr[k]) afirmar(P.cls[c].an[f[0]], `${c} ${k}: cadro sen imaxe`); }
    for(const e of [0, 1]) afirmar(fs.existsSync(path.join(HD_, `z_${c}_${e}.webp`)), `falta ui/hd/z_${c}_${e}.webp`);
  }
});

proba('pezas en tinta: os pés pisan o chan leve as pernas que leve', () => {
  /* o de fábrica é a referencia: ningunha mestura pode flotar nin afundirse máis de dous píxeles do xogo */
  const pe = (m, n) => Math.max(...M.mtCapas(m, n).filter(q => q.capa.startsWith('PERNA')).map(q => q.y + q.a[3])), n = P.cad.indexOf('0/REPOUSO/0');
  for(const a of CLS) for(const d of CLS) for(const e of CLS){
    const v = pe({ ...puro(a), PERNA_DER: d, PERNA_ESQ: e }, n), r = Math.max(pe(puro(d), n), pe(puro(e), n));
    afirmar(Math.abs(v - r) < 2*P.k, `${a} con pernas ${d}/${e}: os pés en ${v} e tocaría ${r}`);
  }
});

proba('pezas en tinta: hai pistón só na perna curta', () => {
  const g = M.mtCapas({ ...puro('GRUNT'), PERNA_DER: 'ENGINEER' }, 0).filter(q => q.piston);
  afirmar(g.length === 1 && g[0].cls === 'ENGINEER', 'o pistón ten que ir na perna curta, e só nesa');
  for(const c of CLS) afirmar(!M.mtCapas(puro(c), 0).some(q => q.piston), `${c} de fábrica non leva pistón`);
});

proba('pezas en tinta: a arma é a do brazo dereito e a orde é de atrás para diante', () => {
  const m = { ...puro('GRUNT'), BRAZO_DER: 'HEAVY' };
  for(let n = 0; n < 104; n++){ const L = M.mtCapas(m, n); afirmar(L.length === 8 && L.find(q => q.capa === 'ARMA').cls === 'HEAVY', 'a arma non veu co brazo'); for(let i = 1; i < 8; i++) afirmar(L[i].z >= L[i-1].z, 'orde rota'); afirmar(L[0].capa.startsWith('PERNA') && L[1].capa.startsWith('PERNA'), 'as pernas van debaixo'); }
  afirmar(M.mtPuro(puro('HEAVY')) && !M.mtPuro(m), 'non distingue un mesturado dun de fábrica');
});
