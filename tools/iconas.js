#!/usr/bin/env node
/* ============================================================
   ICONAS DA DOUTRINA — o set propio de TUERCA.

   Por que existe:

   A primeira versión da árbore usaba os iconos que trae Yggdrasil Forge
   (`logic-*`, `norse-*`): unha chave, unha coroa, un brote, unha runa.
   Funcionan á primeira e non hai que debuxar nada, e ese é exactamente
   o problema — son iconos de fantasía nun xogo de robots industriais e
   unha empresa que fabrica inodoros. O chasis de serie saía cun brote.

   Aquí van vinte e cinco iconos debuxados para ESTA árbore, na
   linguaxe do xogo: trazo fino, esquemático, coma un plano de taller.
   Sen recheos, sen degradados: TUERCA é unha pantalla de fósforo.

   AS CORES SON AS DO XOGO, non inventadas. Cada rama leva a cor da
   clase que representa, sacada de `CLS` en i/js/03-pvp-sync.js:

     tronco      #cfd8cf   GRUNT — o chasis de serie, o que sae da liña
     carga       #9fae9f   HEAVY
     punteria    #b0c8e8   SNIPER
     oficio      #e8d8a0   ENGINEER
     cruce       #d8a86a   BOMBARDERO, o bronce dos que non son dunha soa rama
     conciencia  #b48aff   o morado que o xogo xa usa para o que non é traballo

   Uso:
     node tools/iconas.js                 escribe os iconos no JSON
     node tools/iconas.js --folla f.svg   saca unha folla de contacto para revisar
   ============================================================ */
const fs = require('fs');
const path = require('path');

const COR = {
  tronco: '#cfd8cf',
  carga: '#9fae9f',
  punteria: '#b0c8e8',
  oficio: '#e8d8a0',
  cruce: '#d8a86a',
  conciencia: '#b48aff',
};

/* Cada icona é un corpo SVG sobre un lenzo de 64×64 e a súa `tag`.
   O trazo ponse fóra, para que todas pesen igual: nada de que unha
   pareza máis grosa por levar unha liña de máis. */
const D = {
  /* ---------- TRONCO ---------- */
  /* A tuerca. Literalmente. Hexágono con oco e dous planos de chave. */
  chasis: ['tronco', '<path d="M32 6 56 19v26L32 58 8 45V19z"/><circle cx="32" cy="32" r="11"/><path d="M8 26h6M56 26h-6"/>'],
  /* Suspensión. Dous intentos de debuxar unha mochila deron primeiro
     unha pila e despois un CANDADO —caixa con asa curva enriba: non hai
     forma de que iso non lea como un candado—. A mochila era o nome do
     equipo; o que engade é velocidade, e o que di velocidade nunha
     máquina é un resorte. Cando o obxecto non se pode debuxar, debúxase
     o efecto. */
  mobilidade: ['tronco', '<path d="M8 22v20M56 22v20"/><path d="M8 32h6l5-14 6 28 6-28 6 28 6-28 5 14h6"/>'],
  /* Chapa con bisel e remaches nunha banda. Con catro remaches nas catro
     esquinas dun cadrado saía un DADO. */
  defensa: ['tronco', '<path d="M12 14h32l8 8v28H12z"/><path d="M44 14v8h8"/><circle cx="20" cy="23" r="2.5"/><circle cx="20" cy="32" r="2.5"/><circle cx="20" cy="41" r="2.5"/>'],
  /* Tubo de mira con campá e lente. Antes era unha retícula e non se
     distinguía de `punteria`, que TAMÉN é unha retícula: dous nodos
     distintos co mesmo debuxo é peor ca non ter debuxo. */
  sensores: ['tronco', '<path d="M8 26h30v12H8z"/><path d="M38 20h14v24H38z"/><circle cx="45" cy="32" r="5"/><path d="M16 38v6M28 38v6"/>'],

  /* ---------- CARGA ---------- */
  /* Chasis pesado sobre rodaxe. Antes levaba asa arriba e saía un
     maletín; agora o que o define son as tres rodas de abaixo. */
  carga: ['carga', '<path d="M10 18h44v20H10z"/><path d="M8 46h48"/><circle cx="18" cy="46" r="4"/><circle cx="32" cy="46" r="4"/><circle cx="46" cy="46" r="4"/>'],
  /* Bloque colgado dunha cadea. A anela redonda enriba dun trapecio dá
     un PEÓN DE XADREZ; a cadea a trazos non, porque os tres segmentos
     separados non se poden fundir coa peza de abaixo. */
  lastre: ['carga', '<path d="M32 6v5M32 14v5M32 22v4"/><path d="M14 26h36v24H14z"/><path d="M14 38h36"/>'],
  /* Xunta solapada cun remache atravesándoa. Debuxar o remache só
     —cabeza, vástago, cola— dá unha figura simétrica que le como un
     reloxo de area, e poñerlle as chapas como dúas liñas rectas tapa o
     vástago e dá unha PILA DE PRATOS. O que fai que se entenda é que as
     dúas chapas vaian DESPRAZADAS: iso xa non é outra cousa. */
  remache: ['carga', '<path d="M6 20h32v12H6z"/><path d="M26 32h32v12H26z"/><path d="M32 14v36"/><circle cx="32" cy="14" r="4"/><circle cx="32" cy="50" r="4"/>'],
  /* Figura detrás da chapa. A figura ten que ser grande: se é un
     puntiño dentro do escudo, le como un ollo de pechadura. */
  'escudo-corpo': ['carga', '<path d="M14 12h36v20c0 12-10 18-18 22-8-4-18-10-18-22z"/><circle cx="32" cy="25" r="6"/><path d="M22 43a10 10 0 0 1 20 0"/>'],
  /* Muralla: fiada de bloques trabados. */
  muralla: ['carga', '<path d="M6 16h52v32H6z"/><path d="M6 32h52M23 16v16M41 16v16M15 32v16M32 32v16M49 32v16"/>'],

  /* ---------- PUNTERÍA ---------- */
  /* Retícula con marcas de alcance: o SNIPER a cento noventa. */
  punteria: ['punteria', '<circle cx="32" cy="32" r="20"/><path d="M32 4v12M32 48v12M4 32h12M48 32h12"/><path d="M26 32h12M32 26v12"/>'],
  /* Respiración: cadencia. Onda que se detén nunha barra. */
  respiracion: ['punteria', '<path d="M6 40c6 0 6-16 12-16s6 16 12 16 6-16 12-16"/><path d="M52 16v32"/><path d="M58 24v16"/>'],
  /* O tiro pasa POR RIBA do tabique: arco dominante, tabique como
     unha soa vertical no medio, e o proxectil no cume. Antes o
     tabique era un bloque e lía como un corpo baixo un arco. */
  parabola: ['punteria', '<path d="M6 52C12 14 52 14 58 52"/><path d="M32 54V32"/><circle cx="32" cy="19" r="3.5"/>'],
  /* Branco que xa está lonxe: a aproximación vai a trazos porque a
     distancia é o que se está a debuxar. */
  'tiro-longo': ['punteria', '<path d="M4 32h7M15 32h7M26 32h6"/><circle cx="46" cy="32" r="12"/><path d="M46 20v24M34 32h24"/>'],

  /* ---------- OFICIO ---------- */
  /* A chave fixa. Aperta tuercas: é o oficio enteiro nun debuxo. */
  oficio: ['oficio', '<path d="M42 8a12 12 0 1 0 8 20l8 8-8 8-8-8a12 12 0 0 1-14-14z"/><path d="M28 30 8 50l6 6 20-20"/>'],
  /* Gancho de remolque: garfo e cabo. */
  gancho: ['oficio', '<path d="M32 6v20"/><path d="M32 26a14 14 0 1 0 14 14"/><path d="M46 40v10"/>'],
  /* Sopre e fagullas. A versión anterior tiña o bico longo e fino e
     saía unha xiringa. */
  soldadura: ['oficio', '<path d="M8 48l18-18 8 8-18 18z"/><path d="M34 30l7-7"/><path d="M48 10v9M58 20l-8 3M56 32l-8-4"/>'],
  /* ERGUER AO QUE NON RESPONDE. É a mecánica coa que abre a campaña e a
     que máis veces houbo que redebuxar: tres.

     Debuxar DÚAS figuras enteiras non funciona a este tamaño. Coa que
     está de pé completa, as súas dúas pernas máis o brazo estendido
     forman un trípode e o conxunto le como un CABALETE.

     O que funciona é quedarse coa metade que conta: a figura caída no
     chan coa man erguida, e SÓ UN BRAZO baixando desde arriba. As dúas
     mans encóntranse nun círculo no medio, e ese agarre é o debuxo. */
  erguer: ['oficio', '<path d="M4 54h56"/><circle cx="14" cy="46" r="6"/><path d="M20 48h16l8 6"/><path d="M21 41l8-6"/><path d="M54 8L42 22l-8 8"/><circle cx="31" cy="33" r="4.5"/>'],

  /* ---------- CRUCES ---------- */
  /* Mazo e tabique aberto. Antes o mango era longo e fino e o
     conxunto lía como unha bandeira; agora manda a cabeza do mazo e a
     greta en zigzag dentro do tabique. */
  zapador: ['cruce', '<path d="M6 22h18v14H6z"/><path d="M24 29h12"/><path d="M40 6h18v52H40z"/><path d="M49 6l-6 14 6 12-6 14 6 12"/>'],
  /* Observador: ollo cun branco marcado dentro. */
  observador: ['cruce', '<path d="M4 32s10-14 28-14 28 14 28 14-10 14-28 14S4 32 4 32z"/><circle cx="32" cy="32" r="8"/><path d="M32 24v16M24 32h16"/>'],
  /* Tubo, bípode e placa base. Sen bípode nin placa o tubo le como
     un lapis: o que di «morteiro» é a peaña, non o tubo. */
  morteiro: ['cruce', '<path d="M16 48 40 22"/><path d="M36 16l10 10"/><path d="M28 36l6 16M28 36l-8 16"/><path d="M8 54h26"/><path d="M50 8l3.5 5-3.5 5-3.5-5z"/>'],

  /* ---------- A PREGUNTA ---------- */
  /* Alias: a chapa de nome, e o nome gravado nela. */
  alias: ['conciencia', '<path d="M8 18h48v28H8z"/><circle cx="16" cy="32" r="2.5"/><path d="M26 27h22M26 34h22M26 41h12"/>'],
  /* Serie: código de barras. Un número non se le, escanéase. */
  serie: ['conciencia', '<path d="M10 14v36M18 14v36M24 14v36M32 14v36M38 14v36M46 14v36M54 14v36"/>'],
  /* Vínculo: dous elos que non se soltan. */
  vinculo: ['conciencia', '<rect x="6" y="22" width="30" height="20" rx="10"/><rect x="28" y="22" width="30" height="20" rx="10"/>'],
  /* A MESMA TUERCA DA RAÍZ, pero feita de anacos soltos.

     Rima co primeiro nodo a propósito: a unidade do modo libre
     móntase coas pezas dos heroes da campaña e estaba aí desde o
     principio. Un debuxo pode dicir iso; unha etiqueta non. */
  montaxe: ['conciencia', '<path d="M33 7l21 11"/><path d="M56 23v18"/><path d="M52 47L34 57"/><path d="M30 57L11 46"/><path d="M8 41V23"/><path d="M12 18L30 7"/><circle cx="32" cy="32" r="9"/>'],
  /* Inventario: o andel e a caixa que volve a el. */
  inventario: ['conciencia', '<path d="M6 20h52M6 44h52"/><path d="M10 20v28M54 20v28"/><path d="M22 24h20v16H22z"/><path d="M22 32h20"/>'],
};

function svgDe(id) {
  const [tag, corpo] = D[id];
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
    + '<g fill="none" stroke="' + COR[tag] + '" stroke-width="3.5"'
    + ' stroke-linecap="round" stroke-linejoin="round">' + corpo + '</g></svg>';
}
const uriDe = (id) => 'data:image/svg+xml;base64,' + Buffer.from(svgDe(id), 'utf8').toString('base64');

/* ---------- Folla de contacto ---------- */
if (process.argv.includes('--folla')) {
  const saida = process.argv[process.argv.indexOf('--folla') + 1] || 'docs/skills/iconas.svg';
  const ids = Object.keys(D);
  const COLS = 5, CELA = 150, FILAS = Math.ceil(ids.length / COLS);
  let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + (COLS * CELA) + '" height="' + (FILAS * CELA)
    + '" viewBox="0 0 ' + (COLS * CELA) + ' ' + (FILAS * CELA) + '">'
    + '<rect width="100%" height="100%" fill="#0c0c0a"/>';
  ids.forEach((id, i) => {
    const x = (i % COLS) * CELA, y = Math.floor(i / COLS) * CELA;
    s += '<g transform="translate(' + (x + 43) + ',' + (y + 30) + ') scale(1.0)">'
      + svgDe(id).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</g>'
      + '<text x="' + (x + CELA / 2) + '" y="' + (y + 122)
      + '" fill="#8a8478" font-family="Courier New,monospace" font-size="13"'
      + ' text-anchor="middle">' + id + '</text>';
  });
  s += '</svg>';
  fs.writeFileSync(path.resolve(saida), s, 'utf8');
  console.log('folla de contacto: ' + saida + ' (' + ids.length + ' iconas)');
  process.exit(0);
}

/* ---------- Meter no documento ---------- */
const R = path.resolve(process.argv[2] && !process.argv[2].startsWith('--')
  ? process.argv[2] : 'docs/skills/doutrina-tuerca.json');
const doc = JSON.parse(fs.readFileSync(R, 'utf8'));

let postas = 0;
const sen = [];
for (const n of doc.tree.nodes) {
  if (!D[n.id]) { sen.push(n.id); continue; }
  n.icon = uriDe(n.id);
  postas++;
}
if (sen.length) { console.error('SEN ICONA: ' + sen.join(', ')); process.exit(1); }
const sobran = Object.keys(D).filter((k) => !doc.tree.nodes.some((n) => n.id === k));
if (sobran.length) { console.error('ICONA FANTASMA: ' + sobran.join(', ')); process.exit(1); }

/* Os grupos levan tamén a súa, para a vista de tarxetas. */
const porGrupo = { 'g-tronco': 'chasis', 'g-carga': 'carga', 'g-punteria': 'punteria',
  'g-oficio': 'oficio', 'g-cruce': 'zapador', 'g-conciencia': 'alias' };
for (const g of doc.tree.groups || []) if (porGrupo[g.id]) g.icon = uriDe(porGrupo[g.id]);

fs.writeFileSync(R, JSON.stringify(doc, null, 2) + '\n', 'utf8');
const peso = doc.tree.nodes.reduce((a, n) => a + n.icon.length, 0);
console.log(postas + ' iconas postas · ' + Math.round(peso / 1024) + ' KB de data-URI');
