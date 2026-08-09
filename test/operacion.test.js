/* ============================================================
   OPERACIÓNS DE CAMPAÑA

   A campaña non é unha escaramuza. Estas probas esixen exactamente iso:
   que unha operación non teña base inimiga, non produza unidades, non
   teña radar nin sectores, e que gañe polo que pide a misión e non por
   derrubarlle nada a ninguén.

   Escríbense porque cada unha destas cousas estaba antes cableada nun
   sitio distinto do motor: a vitoria en `tickEnd`, a produción no
   temporizador da IA, o radar na definición do mapa. Se algunha volve
   filtrarse, iso ponse vermello.
   ============================================================ */
const { proba, afirmar } = require('./probar.js');
const { cargarXogo, novaBatalla, avanzar, asentar } = require('./arnes.js');

/* Unha operación de rescate na NAVE: tres inertes nas dependencias e
   unha garnición pequena. */
function opRescate(n = 2) {
  return {
    id: 'proba-rescate', planta: 'NAVE',
    obxectivo: { tipo: 'RESCATE', n },
    garnicion: [{ cls: 'GRUNT', n: 2, onde: 'DEPENDENCIAS' }],
    inertes: [{ cls: 'GRUNT', n: 3, onde: 'DEPENDENCIAS' }],
    gatillos: [],
  };
}

async function arrancar(S, operacion, roster) {
  S.window._biomaPedido = 'INTERIOR';
  S.window._plantaPedida = operacion.planta;
  S.window._operacion = operacion;
  return novaBatalla(S, { op: 3, semente: 99, roster });
}

proba('unha operación non ten base inimiga, nin produción, nin radar', async () => {
  const S = cargarXogo();
  await asentar();
  const g = await arrancar(S, opRescate());

  afirmar(g.senBases, 'unha operación ten que marcarse como sen bases');
  afirmar(g.hq.every(h => h.oculto), 'as bases teñen que quedar ocultas');
  afirmar(g.prod[0] === null && g.prod[1] === null, 'non pode haber cola de produción');
  afirmar(g.aiTimer > 1e8, 'o temporizador de oleadas da IA ten que estar apagado');
  afirmar(g.radar && g.radar.oculto, 'nunha nave non hai unha cúpula de radar no medio');
  afirmar(g.sectors.length === 0, 'unha operación de rescate non leva sectores');
  afirmar(g.turrets.length === 0 && g.vehicles.length === 0,
    'nin torretas nin vehículos nunha operación de interior');
});

proba('a garnición non se reforza soa', async () => {
  /* Nunha escaramuza o inimigo produce e a presión sobe. Aquí é ao
     revés a propósito: o que hai é o que se escribiu, e cada un que cae
     xa non volve. */
  const S = cargarXogo();
  await asentar();
  const g = await arrancar(S, opRescate());
  const inimigosAoEmpezar = g.units.filter(u => u.team === 1).length;
  afirmar(inimigosAoEmpezar === 2, `esperábanse 2 da garnición, hai ${inimigosAoEmpezar}`);
  avanzar(S, g, 4000);
  const inimigosDespois = g.units.filter(u => u.team === 1).length;
  afirmar(inimigosDespois === inimigosAoEmpezar,
    `apareceron ${inimigosDespois - inimigosAoEmpezar} inimigos que ninguén pediu`);
});

proba('unha unidade inerte non se move nin dispara ata que a ergues', async () => {
  const S = cargarXogo();
  await asentar();
  const g = await arrancar(S, opRescate());
  const inertes = g.units.filter(u => u.inerte);
  afirmar(inertes.length === 3, `esperábanse 3 inertes, hai ${inertes.length}`);
  const pos = inertes.map(u => ({ x: u.x, y: u.y }));
  avanzar(S, g, 600);
  inertes.forEach((u, i) => {
    if (u.dead) return;
    afirmar(Math.hypot(u.x - pos[i].x, u.y - pos[i].y) < 2,
      `${u.id} moveuse estando inerte`);
  });
});

proba('un ENGINEER ergue un inerte e pasa a ser teu', async () => {
  /* É a mecánica enteira de RESCATE: sen isto non hai operación de
     rescate, hai unha visita a unha sala. */
  const S = cargarXogo();
  await asentar();
  const roster = require('./arnes.js').crearRoster(S, 2, ['ENGINEER', 'ENGINEER']);
  const g = await arrancar(S, opRescate(1), roster);

  const eng = g.units.find(u => u.team === 0 && u.cls === 'ENGINEER');
  const inerte = g.units.find(u => u.inerte);
  afirmar(eng && inerte, 'fai falla un ENGINEER e un inerte');

  /* Pégase o enxeñeiro ao inerte e mantense aí. */
  const simStep = S.aval('simStep');
  for (let i = 0; i < 260 && !g.over; i++) {
    eng.x = inerte.x + 10; eng.y = inerte.y;
    eng.tx = eng.x; eng.ty = eng.y; eng.waypoints = [];
    eng.hp = eng.max;
    simStep(g);
  }
  afirmar(!inerte.inerte, 'o inerte tiña que quedar erguido');
  afirmar(inerte.team === 0, 'ao erguelo pasa a ser do xogador');
  afirmar(g.rescatados >= 1, `o contador de rescatados quedou en ${g.rescatados}`);
});

proba('a operación gáñase polo obxectivo, non por tirar nada', async () => {
  const S = cargarXogo();
  await asentar();
  const roster = require('./arnes.js').crearRoster(S, 2, ['ENGINEER', 'ENGINEER']);
  const g = await arrancar(S, opRescate(1), roster);
  const eng = g.units.find(u => u.team === 0 && u.cls === 'ENGINEER');
  const inerte = g.units.find(u => u.inerte);
  const simStep = S.aval('simStep');
  for (let i = 0; i < 400 && !g.over; i++) {
    if (inerte.inerte) { eng.x = inerte.x + 10; eng.y = inerte.y; eng.tx = eng.x; eng.ty = eng.y; }
    eng.hp = eng.max;
    simStep(g);
  }
  afirmar(g.over, 'a operación tiña que rematar ao cumprir o obxectivo');
  afirmar(g.result === 'victory', `resultado ${g.result}, esperábase victory`);
  afirmar(g.hq[1].hp > 0, 'e sen tocarlle unha base a ninguén');
});

proba('quedar sen ninguén é a derrota, e o único que a é', async () => {
  const S = cargarXogo();
  await asentar();
  const g = await arrancar(S, opRescate(3));
  for (const u of g.units) if (u.team === 0) u.dead = true;
  avanzar(S, g, 4);
  afirmar(g.over && g.result === 'defeat',
    `sen ninguén vivo tiña que ser derrota; foi over=${g.over} result=${g.result}`);
});

proba('unha operación de extracción cóntaas ao saír, e o que sae non morre', async () => {
  const S = cargarXogo();
  await asentar();
  const g = await arrancar(S, {
    id: 'proba-extraccion', planta: 'NAVE',
    obxectivo: { tipo: 'EXTRACCION', n: 2 },
    saida: 'ESPINA', garnicion: [], inertes: [], gatillos: [],
  });
  const meus = g.units.filter(u => u.team === 0 && !u.dead);
  afirmar(meus.length >= 2, 'fai falla escuadrón para extraer');
  const saida = S.aval('PLACES').find(p => p.id === 'ESPINA');
  afirmar(saida, 'a planta ten que declarar o lugar de saída');

  const simStep = S.aval('simStep');
  for (let i = 0; i < 300 && !g.over; i++) {
    meus[0].x = saida.x; meus[0].y = saida.y;
    if (g.extraidos >= 1) { meus[1].x = saida.x; meus[1].y = saida.y; }
    simStep(g);
  }
  afirmar(g.extraidos >= 2, `extraídos ${g.extraidos}, esperábanse 2`);
  afirmar(meus[0].extraido && !meus[0].dead,
    'quen sae do edificio non morre: sae, que é o contrario');
  afirmar(g.result === 'victory', `resultado ${g.result}`);
});

proba('a orde de traballo di a mecánica sen dicir a mecánica', async () => {
  /* A pantalla de antes de entrar non pode ser un panel que poña
     "OBXECTIVO: RESCATE — erguer 3": iso é a mecánica espida e ademais
     non a di ninguén, porque ninguén fala así dentro do mundo. Ten que
     ser unha orde de traballo de ÓPTIMA.

     O que se esixe aquí é que, dita como a diría a empresa, siga
     levando TODO o que fai falla para xogar: que hai que facer, cantos,
     e que clase se precisa. */
  const S = cargarXogo();
  await asentar();
  S.aval('opOrdeDeTraballo')({
    id: 'proba', planta: 'NAVE',
    obxectivo: { tipo: 'RESCATE', n: 3 },
  }, () => {});

  /* A caixa créase con createElement e péndurase do body, e no arnés o
     body non garda fillos: pídese á propia función, que a cachea. */
  const html = String(S.aval('opCaixaOrde')().innerHTML || '');
  afirmar(html.length > 100, 'a orde de traballo non se debuxou');

  /* Leva o que fai falla para xogar… */
  afirmar(/\b3\b/.test(html), 'a orde ten que dicir cantos son');
  afirmar(html.includes('ENGINEER'), 'a orde ten que dicir que clase fai falla');
  /* …e non leva a mecánica espida. */
  afirmar(!/OBXECTIVO\s*:/i.test(html), 'iso é un panel de misión, non unha orde');
  afirmar(!html.includes('RESCATE'), 'o nome interno do obxectivo non pode saír na pantalla');
  /* E ten as dúas voces: a da empresa e a da marxe. */
  afirmar(/ORDE DE TRABALLO|ORDEN DE TRABAJO|WORK ORDER/.test(html),
    'ten que lerse como un formulario de ÓPTIMA');
  afirmar(html.includes('Non son tres chasis') || html.includes('No son tres chasis')
       || html.includes('not three chassis'),
    'falta a nota da marxe: sen a segunda voz é un parte de traballo, non unha escena');
});

proba('un diálogo de operación para a simulación', async () => {
  /* Se unha liña importa non pode pasar por riba dun tiroteo. O bucle
     de xogo consulta esta bandeira; aquí compróbase que se pon e que se
     quita, que é o que evita deixar o xogo conxelado no hangar. */
  const S = cargarXogo();
  await asentar();
  await arrancar(S, {
    id: 'proba-dialogo', planta: 'NAVE',
    obxectivo: { tipo: 'DEFENSA', ata: 600 },
    garnicion: [], inertes: [], gatillos: [],
    entrada: [{ voz: 'HQ', txt: 'Operación de rutina.' }],
  });
  afirmar(S.window._opPausa === true, 'un diálogo de entrada ten que parar a imaxe');
  S.aval('opLimpar')();
  afirmar(!S.window._opPausa, 'e ao limpar a operación ten que soltala');
});

proba('dentro dunha planta non chove', async () => {
  /* O tempo é un sistema do modo libre, que se xoga ao aire libre.
     Nunha planta pechada o mando anunciaba «Meteoroloxía: Chuvia,
     visibilidade ao 80%» mentres o xogador miraba un chan de baldosas
     baixo teito. Compróbanse varias sementes: cunha soa non se ve. */
  const S = cargarXogo();
  await asentar();
  for (let s = 1; s <= 8; s++) {
    S.window._biomaPedido = 'INTERIOR';
    S.window._plantaPedida = 'NAVE';
    S.window._operacion = opRescate();
    const g = novaBatalla(S, { op: 2, semente: s });
    afirmar(g.clima && g.clima.id === 'CLARO',
      `semente ${s}: dentro dun edificio non pode haber ${g.clima && g.clima.id}`);
  }
});

proba('non se dispara a unha base que non se ve', async () => {
  /* Os dous HQ seguen existindo por dentro nunha operación, só que
     ocultos. E o motor daballes automaticamente: a unidade do xogador
     chegaba á esquina, empezaba a soar o disparo e a facer fogonazos
     contra un edificio que non estaba debuxado. Desde fóra iso non é
     un bug de renderizado, é un xogo que fai cousas soas. */
  const S = cargarXogo();
  await asentar();
  const g = await arrancar(S, opRescate());
  const hq = g.hq[1];
  afirmar(hq.oculto, 'nunha operación o HQ inimigo ten que estar oculto');
  const vidaAntes = hq.hp;

  const meu = g.units.find((u) => u.team === 0 && !u.dead);
  const simStep = S.aval('simStep');
  for (let i = 0; i < 300 && !g.over; i++) {
    /* Pegado á base, que é o peor caso: dentro de calquera alcance. */
    meu.x = hq.x + hq.w / 2 + 12; meu.y = hq.y + hq.h / 2;
    meu.tx = meu.x; meu.ty = meu.y; meu.waypoints = [];
    meu.hp = meu.max;
    simStep(g);
  }
  afirmar(hq.hp === vidaAntes,
    `a base oculta perdeu ${vidaAntes - hq.hp} de vida a mans do xogador`);
});

proba('a operación 1 non ten un só hostil', async () => {
  /* Non é un descoido, é a regra: as unidades de TUERCA disparan soas a
     calquera hostil en rango, así que "o xogador aínda non matou a
     ninguén" só é certo con CERO inimigos. Poucos non abonda. */
  const S = cargarXogo();
  await asentar();
  const op = S.aval('campanaOperacion')(1);
  S.window._biomaPedido = 'INTERIOR';
  S.window._plantaPedida = op.planta;
  S.window._operacion = op;
  /* O PEOR CASO A PROPÓSITO: a brigada gris esixe `opCount >= 3` para
     entrar, así que unha proba que empeza en 0 nunca a vería. Aquí
     ábreselle a porta de par en par e aínda así non pode aparecer. */
  const g = novaBatalla(S, { op: 6, semente: 11 });

  /* TODOS os bandos que non son o teu, non só o 1. Os Grises son o
     equipo 2 e entraban por un temporizador propio: a proba dicía que
     non había inimigos mentres seis unidades brancas masacraban a todo
     o mundo aos corenta e cinco segundos.

     E compróbase DESPOIS de avanzar: o temporizador dos Grises dispara
     no paso 2700, e mirar só o comezo é o motivo exacto de que isto
     chegase ao xogador. */
  const mirarHostis = (cando) => {
    const h = g.units.filter((u) => u.team !== 0 && !u.inerte && !u.dead);
    afirmar(h.length === 0,
      `a primeira misión non pode ter ningún hostil (${cando}); hai ${h.length}` +
      ` do equipo ${[...new Set(h.map((u) => u.team))].join(',')}`);
  };
  mirarHostis('ao empezar');
  afirmar(g.sectors.length === 0, 'nin sectores');
  afirmar(g.radar.oculto, 'nin radar');
  afirmar(g.hq.every((h) => h.oculto), 'nin bases');

  const inertes = g.units.filter((u) => u.inerte);
  afirmar(inertes.length === 5, `esperábanse 5 desconectados, hai ${inertes.length}`);
  const estados = new Set(inertes.map((u) => u.estadoInerte));
  afirmar(estados.has('PERDIDA') && estados.has('ASUSTADA') && estados.has('ATRAPADA'),
    `faltan estados: ${[...estados].join(',')}`);
  afirmar(inertes.filter((u) => u.senArma).length === 1,
    'o que estaba intentando liberar a outro non pode ter arma: por iso non podía');
  afirmar(g.remains.filter((r) => r.escenario).length > 0,
    'faltan os restos vellos do camiño de volta');

  /* E CHÁMASE Á REQUISA Á MAN. Non abonda con avanzar o reloxo: a
     brigada entra cun dado do 30%, así que unha proba que só simula
     un minuto pasa en verde a maioría das veces aínda co fallo posto
     —comprobeino, e pasaba—. O que se esixe aquí é que nin sequera
     chamándoa directamente poida meter a alguén. */
  afirmar(S.aval('spawnGreys')(g) === false,
    'a brigada de requisa non pode entrar nunha operación de campaña');
  avanzar(S, g, 3400);
  mirarHostis('pasado o minuto e coa requisa chamada á man');
});

proba('un desconectado asustado afástase, e deixa de facelo cos xa recuperados', async () => {
  /* É o único comportamento novo da misión, e o que fai que atopar non
     abonde: hai que interceptar. E a regra que o pecha —dos recuperados
     non foxen— é o tema do xogo dito só con movemento. */
  const S = cargarXogo();
  await asentar();
  const op = S.aval('campanaOperacion')(1);
  S.window._biomaPedido = 'INTERIOR';
  S.window._plantaPedida = op.planta;
  S.window._operacion = op;
  const g = novaBatalla(S, { op: 0, semente: 11 });

  const asu = g.units.find((u) => u.inerte && u.estadoInerte === 'ASUSTADA');
  const meu = g.units.find((u) => u.team === 0 && !u.dead);
  afirmar(asu && meu, 'fai falla un asustado e unha unidade propia');

  const simStep = S.aval('simStep');
  /* Achégase un descoñecido: ten que afastarse. */
  const antes = { x: asu.x, y: asu.y };
  for (let i = 0; i < 90; i++) {
    meu.x = asu.x - 30; meu.y = asu.y;
    meu.tx = meu.x; meu.ty = meu.y; meu.waypoints = [];
    simStep(g);
  }
  const fuxiu = Math.hypot(asu.x - antes.x, asu.y - antes.y);
  afirmar(fuxiu > 4, `non fuxiu: moveuse ${fuxiu.toFixed(1)} px`);

  /* Agora o mesmo, pero quen se achega xa é un recuperado. */
  meu.recuperado = true;
  const antes2 = { x: asu.x, y: asu.y };
  for (let i = 0; i < 90; i++) {
    meu.x = asu.x - 30; meu.y = asu.y;
    meu.tx = meu.x; meu.ty = meu.y; meu.waypoints = [];
    simStep(g);
  }
  const quieto = Math.hypot(asu.x - antes2.x, asu.y - antes2.y);
  afirmar(quieto < 2, `dun dos seus non pode fuxir; moveuse ${quieto.toFixed(1)} px`);
});

proba('un atrapado non se ergue mentres teña os cascallos enriba', async () => {
  const S = cargarXogo();
  await asentar();
  const op = S.aval('campanaOperacion')(1);
  S.window._biomaPedido = 'INTERIOR';
  S.window._plantaPedida = op.planta;
  S.window._operacion = op;
  const g = novaBatalla(S, { op: 0, semente: 11 });

  const atr = g.units.find((u) => u.inerte && u.estadoInerte === 'ATRAPADA');
  const meu = g.units.find((u) => u.team === 0 && !u.dead);
  afirmar(atr && meu, 'fai falla un atrapado');
  /* Ponse un cascallo xusto enriba del e mantense o rescatador ao lado
     todo o tempo que faría falla para erguelo. */
  const cascallo = { x: atr.x, y: atr.y, hp: 150, max: 150, destroyed: false, tabique: true };
  g.walls.push(cascallo);
  const simStep = S.aval('simStep');
  for (let i = 0; i < 260; i++) {
    meu.x = atr.x + 10; meu.y = atr.y; meu.tx = meu.x; meu.ty = meu.y;
    meu.hp = meu.max;
    /* O CASCALLO MANTENSE EN PÉ A PROPÓSITO. A primeira versión desta
       proba deixábao caer: como o rescatador tamén lle dispara, ao cabo
       de douscentos fotogramas rompíao e erguía ao sepultado — que é o
       comportamento correcto, pero non é o que se quere medir aquí. O
       que se mide é que MENTRES haxa cascallos non se poida erguer. */
    cascallo.hp = cascallo.max; cascallo.destroyed = false;
    simStep(g);
  }
  /* A aserción vai sobre ESE, non sobre o contador. Ao poñer o
     rescatador ao lado do sepultado tamén se alcanza ao que estaba
     intentando liberalo —está a 22 px del a propósito—, así que o
     contador global si sobe. Iso é a escena funcionando, non un fallo. */
  afirmar(atr.inerte === true,
    'cos cascallos enriba non se pode erguer: primeiro hai que quitalos');
  afirmar(!atr.recuperado, 'e non pode pasar ao teu bando aínda');
});

proba('o que axudaba está AO LADO do que intentaba liberar', async () => {
  /* A escena enteira depende disto. Se cae nun oco calquera é un
     desconectado máis; a dous pasos dun sepultado, véselle desde lonxe
     o que levaba facendo desde a explosión. */
  const S = cargarXogo();
  await asentar();
  const op = S.aval('campanaOperacion')(1);
  S.window._biomaPedido = 'INTERIOR';
  S.window._plantaPedida = op.planta;
  S.window._operacion = op;
  const g = novaBatalla(S, { op: 0, semente: 11 });

  const axuda = g.units.find((u) => u.inerte && u.senArma);
  const atrapados = g.units.filter((u) => u.inerte && u.estadoInerte === 'ATRAPADA');
  afirmar(axuda && atrapados.length, 'faltan as pezas da escena');
  const d = Math.min(...atrapados.map((a) => Math.hypot(a.x - axuda.x, a.y - axuda.y)));
  afirmar(d < 48, `queda a ${Math.round(d)} px do máis próximo: desde lonxe non se le como que o estaba axudando`);
});

proba('RECICLABLES conta os que non alcanzaches', async () => {
  /* É o campo que máis traballa do informe. ÓPTIMA dá as dúas cifras na
     mesma voz neutra e non distingue: para ela son inventario. O
     xogador é o único que ve a diferenza. */
  const S = cargarXogo();
  await asentar();
  const op = S.aval('campanaOperacion')(1);
  S.window._biomaPedido = 'INTERIOR';
  S.window._plantaPedida = op.planta;
  S.window._operacion = op;
  const g = novaBatalla(S, { op: 0, semente: 11 });

  const inertes = g.units.filter((u) => u.inerte);
  afirmar(inertes.length === 5, 'esperábanse cinco');
  /* Érguense dous a man e mátase o rescatador: quedan tres sen alcanzar. */
  inertes[0].inerte = false; inertes[0].team = 0; g.rescatados = 1;
  inertes[1].inerte = false; inertes[1].team = 0; g.rescatados = 2;
  for (const u of g.units) if (u.team === 0 && !u.recuperado && !u.inerte) u.dead = true;
  inertes[0].dead = true; inertes[1].dead = true;
  avanzar(S, g, 4);
  afirmar(g.over && g.result === 'defeat', `esperábase derrota, foi ${g.result}`);
  afirmar(g.reciclables === 3, `RECICLABLES quedou en ${g.reciclables}, esperábanse 3`);
});

proba('rescatando os cinco gáñase e non queda ningún reciclable', async () => {
  const S = cargarXogo();
  await asentar();
  const op = S.aval('campanaOperacion')(1);
  S.window._biomaPedido = 'INTERIOR';
  S.window._plantaPedida = op.planta;
  S.window._operacion = op;
  const g = novaBatalla(S, { op: 0, semente: 11 });

  const inertes = g.units.filter((u) => u.inerte);
  for (const u of inertes) { u.inerte = false; u.team = 0; u.recuperado = true; }
  g.rescatados = 5;
  avanzar(S, g, 4);
  afirmar(g.over && g.result === 'victory', `esperábase vitoria, foi ${g.result}`);
  afirmar(g.reciclables === 0, `RECICLABLES quedou en ${g.reciclables}`);
});

proba('na operación 1 non fala ninguén que non deba', async () => {
  /* Colléronse os dous nunha captura: VOLT burlándose do expediente
     —un personaxe do acto II, dezasete operacións antes de tempo, e
     nunha misión sen un só inimigo— e o HQ avisando de que sen radar
     non se detectan misións secundarias, nun mapa que non ten radar.
     As dúas rompen a primeira escena do xogo. */
  const S = cargarXogo();
  await asentar();
  const op = S.aval('campanaOperacion')(1);
  S.window._biomaPedido = 'INTERIOR';
  S.window._plantaPedida = op.planta;
  S.window._operacion = op;
  const g = novaBatalla(S, { op: 3, semente: 7 });

  const ditas = [];
  S.aval('(function(f){ radio = f; })')((t) => ditas.push(String(t || '')));
  S.aval('(function(f){ hqSay = f; })')((t) => ditas.push(String(t || '')));
  avanzar(S, g, 3000);

  const volt = ditas.filter((t) => /VOLT/i.test(t));
  afirmar(!volt.length, `VOLT non pode falar aquí: ${volt[0]}`);
  const radar = ditas.filter((t) => /RADAR|radar/.test(t));
  afirmar(!radar.length, `nin avisos de radar nun mapa sen radar: ${radar[0]}`);
});

proba('a operación 1 xógase enteira e remata en vitoria', async () => {
  /* A proba que faltaba, e a que colleu dous fallos que ningunha das
     outras vía: que o GRUNT que mandas a rescatar LLES DISPARABA ao
     achegarse —os inertes van en team 2, que é hostil para todos— e que
     a regra de quen pode erguer se deducía soa e deixaba fóra ao único
     que había no campo.

     Xogar unha misión enteira é a única proba que atopa iso. */
  const S = cargarXogo();
  await asentar();
  const op = S.aval('campanaOperacion')(1);
  S.window._biomaPedido = 'INTERIOR';
  S.window._plantaPedida = op.planta;
  S.window._operacion = op;
  const g = novaBatalla(S, { op: 0, semente: 11 });

  const meu = g.units.find((u) => u.team === 0 && !u.dead);
  const simStep = S.aval('simStep'), inWall = S.aval('inWall'), damageWall = S.aval('damageWall');
  for (let k = 0; k < 6 && !g.over; k++) {
    const obx = g.units.find((u) => u.inerte && !u.dead);
    if (!obx) break;
    const w = inWall(g, obx.x, obx.y);
    if (w) damageWall(g, w, 999);           /* os cascallos rómpense a tiros */
    for (let i = 0; i < 240 && obx.inerte && !g.over; i++) {
      meu.x = obx.x + 10; meu.y = obx.y;
      meu.tx = meu.x; meu.ty = meu.y; meu.waypoints = [];
      meu.hp = meu.max;
      simStep(g);
    }
  }
  afirmar(g.rescatados === 5, `rescatados ${g.rescatados}, esperábanse 5`);
  afirmar(g.reciclables === 0, `RECICLABLES quedou en ${g.reciclables}`);
  afirmar(g.over && g.result === 'victory', `resultado ${g.result}`);
  afirmar(!g.units.some((u) => u.recuperado && u.dead),
    'ningún dos que salvaches pode acabar morto por fogo propio');
  const mal = g.units.filter((u) => u.recuperado && /^K-/.test(u.id));
  afirmar(!mal.length,
    `un recuperado non pode levar designación de inimigo: ${mal.map((u) => u.id).join(' ')}`);
});

proba('dous diálogos solapados non deixan o xogo pausado sen caixa', async () => {
  /* O FALLO MÁIS GRAVE que apareceu xogando: "ao final dos diálogos as
     unidades quedan paradas e non hai forma de movelas".

     Cada chamada a opDialogo creaba a súa propia fila e o seu propio
     escoitador de teclado sobre a MESMA caixa. Con dous solapados —dous
     gatillos no mesmo intre, ou un gatillo mentres fala a entrada— un
     remataba e quitaba a pausa mentres o outro seguía pendente, ou ao
     revés: a caixa agochábase e a pausa quedaba posta. Desde fóra iso é
     o xogo conxelado sen ningunha mensaxe. */
  const S = cargarXogo();
  await asentar();
  await arrancar(S, {
    id: 'proba-dialogos', planta: 'NAVE',
    obxectivo: { tipo: 'DEFENSA', ata: 600 },
    garnicion: [], inertes: [], gatillos: [],
  });

  let remates = 0;
  S.aval('opDialogo')([{ voz: 'HQ', txt: 'un' }, { voz: 'HQ', txt: 'dous' }], () => remates++);
  S.aval('opDialogo')([{ voz: 'TUERCA', txt: 'tres' }], () => remates++);
  afirmar(S.window._opPausa === true, 'con diálogo aberto a imaxe ten que estar detida');

  /* Tres liñas + o peche: catro avances. */
  for (let i = 0; i < 4; i++) S.aval('opDialogoSeguinte')();
  afirmar(!S.window._opPausa,
    'ao rematar as dúas filas ten que soltar a pausa; se non, o xogo queda morto');
  afirmar(remates === 2, `executáronse ${remates} remates dos 2 pendentes`);
});

proba('a válvula solta a pausa se algunha vez queda posta soa', async () => {
  /* Non debería pasar nunca —para iso está a fila única— pero o custo de
     que pase é o xogador co xogo conxelado, sen mensaxe e sen saber que
     fixo mal. Iso non se deixa a que non pase. */
  const S = cargarXogo();
  await asentar();
  S.window._opPausa = true;
  S.aval('opVixiarPausa')();
  afirmar(!S.window._opPausa, 'a válvula ten que soltar unha pausa orfa');
});

proba('os desconectados non se amorean', async () => {
  /* Repartíanse collendo "un de cada N" da lista de celas libres, e esa
     lista vai en orde de filas: espallaba ao longo dunha fila e deixaba
     varios na mesma banda. Xogando víanse todos xuntos nun recuncho. */
  const S = cargarXogo();
  await asentar();
  const op = S.aval('campanaOperacion')(1);
  S.window._biomaPedido = 'INTERIOR';
  S.window._plantaPedida = op.planta;
  S.window._operacion = op;
  const g = novaBatalla(S, { op: 0, semente: 11 });

  const ins = g.units.filter((u) => u.inerte);
  afirmar(ins.length === 5, 'esperábanse cinco');
  /* Todas as distancias menos a do par que se estaba axudando, que vai
     pegado a propósito e é a escena da misión. */
  const ds = [];
  for (let i = 0; i < ins.length; i++)
    for (let j = i + 1; j < ins.length; j++)
      ds.push(Math.hypot(ins[i].x - ins[j].x, ins[i].y - ins[j].y));
  ds.sort((a, b) => a - b);
  afirmar(ds[1] > 80,
    `dous desconectados a ${Math.round(ds[1])} px: iso é un montón, non un mapa`);
});

proba('un ATRAPADO ten cascallos enriba de verdade', async () => {
  /* Isto marcábase e COMPROBÁBASE —`inWall` sobre a súa cela— pero nunca
     se poñía nada. Xogando, os cinco desconectados estaban de pé no
     medio da nave sen nada que quitarlles: existía a comprobación da
     mecánica e non a mecánica. */
  const S = cargarXogo();
  await asentar();
  const op = S.aval('campanaOperacion')(1);
  S.window._biomaPedido = 'INTERIOR';
  S.window._plantaPedida = op.planta;
  S.window._operacion = op;
  const g = novaBatalla(S, { op: 0, semente: 11 });

  const inWall = S.aval('inWall');
  const atr = g.units.filter((u) => u.inerte && u.estadoInerte === 'ATRAPADA');
  afirmar(atr.length >= 1, 'a misión ten que traer atrapados');
  for (const u of atr) {
    afirmar(!!inWall(g, u.x, u.y),
      `${u.id} está marcado como atrapado e non ten nada enriba`);
  }
  afirmar(g.walls.some((w) => w.cascallo), 'faltan os cascallos');
  afirmar((g.craters || []).length > 0,
    'a orde di que houbo unha explosión: ten que verse algún cráter');
});

proba('ao cumprir o obxectivo prográmase o peche', async () => {
  /* O ramo de campaña de tickEnd remataba cun `return` que saltaba a
     liña que chama a endBattle. A operación rematábase por dentro e a
     pantalla quedaba parada para sempre: nin informe, nin mensaxe, nin
     nada que premer. */
  const S = cargarXogo();
  await asentar();
  const g = await arrancar(S, {
    id: 'proba-peche', planta: 'NAVE',
    obxectivo: { tipo: 'RESCATE', n: 1 },
    garnicion: [], inertes: [{ cls: 'GRUNT', n: 1, onde: 'NAVE' }], gatillos: [],
  });
  const inerte = g.units.find((u) => u.inerte);
  inerte.inerte = false; inerte.team = 0; g.rescatados = 1;
  avanzar(S, g, 4);
  afirmar(g.over && g.result === 'victory', `resultado ${g.result}`);
  afirmar(g._pecheProgramado === true,
    'sen programar o peche a pantalla queda colgada ao gañar');
});
