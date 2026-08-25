#!/usr/bin/env node
/* ============================================================
   PROBAR A DOUTRINA — xogar a árbore de habilidades sen editor.

   Por que existe:

   `ygg validate` di «documento válido (24 nodos, 35 arestas)» e sae con
   0. Iso NON quere dicir que a árbore se poida xogar. Comproba a FORMA
   do documento, non a economía nin a progresión: un nodo que custa máis
   chatarra da que existe no mundo valida igual de ben, e unha exclusión
   mal posta que deixa media árbore inalcanzable, tamén.

   O que si o comproba é o motor, e o motor está a un `require` de
   distancia. Isto carga @yggdrasil-forge/core, xoga a árbore ata que
   non se poida desbloquear nada máis, e informa:

     · o ditame de validatePedagogically(), que NON está detrás do
       `ygg validate` da liña de comandos;
     · se o orzamento inicial chega para unha construción real;
     · as dúas sendas exclusivas —alias e serie— por separado;
     · e que nodo queda sen alcanzar, con explainUnlock() dicindo por que.

   AS FORMAS REAIS DA API, que non se adiviñan e non están no schema:

     canUnlock(id)  ->  {ok:true, value:{allowed:bool, reason?}}   SÍNCRONO
     unlock(id)     ->  Promise                                    ASÍNCRONO
     grantResource  ->  Promise                                    ASÍNCRONO
     getBudget()    ->  {resources:{id:cantidade}}
     new TreeEngine(treeDef, {locale})   posicional, non {treeDef}

   O de `unlock` é a trampa seria: devolve unha promesa e, se non a
   agardas, non desbloquea nada E NON LANZA. A primeira versión disto
   informaba de que os 24 nodos eran inalcanzables, incluída a raíz, que
   non ten prerrequisitos ningúns. Ese absurdo foi a pista. Se unha
   árbore sae 100% inalcanzable, sospeita da túa chamada antes que dos
   teus datos.

   TUERCA é un proxecto de CERO DEPENDENCIAS e vai seguir séndoo: isto
   non entra en test/run.js e non instala nada. Precisa unha copia de
   yggdrasil-forge xa construída, e dise por variable de entorno:

     YGG_FORGE=/ruta/a/yggdrasil-forge node tools/doutrina.js

   Saída: 0 se a árbore é xogable, 1 se non.
   ============================================================ */
const fs = require('fs');
const path = require('path');

const forge = process.env.YGG_FORGE;
if (!forge || !fs.existsSync(path.join(forge, 'packages/core/dist/index.cjs'))) {
  console.error('Fai falla YGG_FORGE apuntando a un yggdrasil-forge construído.');
  console.error('  git clone https://github.com/cancioneschorriscortas-max/yggdrasil-forge');
  console.error('  cd yggdrasil-forge && HUSKY=0 corepack pnpm install --frozen-lockfile');
  console.error('  HUSKY=0 corepack pnpm turbo run build --filter @yggdrasil-forge/core');
  process.exit(2);
}
const { TreeEngine } = require(path.join(forge, 'packages/core/dist/index.cjs'));

const ruta = path.resolve(process.argv[2] || 'docs/skills/doutrina-tuerca.json');
const def = JSON.parse(fs.readFileSync(ruta, 'utf8')).tree;

let fallos = 0;
const mal = (m) => { console.log('  \x1b[31m✗\x1b[0m ' + m); fallos++; };
const ben = (m) => { console.log('  \x1b[32m✓\x1b[0m ' + m); };
const aviso = (m) => { console.log('  \x1b[33m!\x1b[0m ' + m); };

const motor = () => new TreeEngine(def, { locale: 'gl' });
const permitido = (m, id) => { const r = m.canUnlock(id); return !!(r && r.ok && r.value && r.value.allowed); };
const cartos = (m) => (m.getBudget() || {}).resources || {};
const tope = (r) => (r.max != null ? r.max : (r.initial || 0));

async function encher(m) {
  const b = cartos(m);
  for (const r of def.resources || []) {
    const falta = tope(r) - (b[r.id] || 0);
    if (falta > 0) await m.grantResource(r.id, falta);
  }
}

/* Voraz ata que non se poida máis. Devolve os ids acadados. */
async function xogar(m, evitar = new Set()) {
  const acadados = new Set();
  let cambiou = true;
  while (cambiou) {
    cambiou = false;
    for (const n of def.nodes) {
      if (evitar.has(n.id)) continue;
      const max = n.maxTier || 1;
      let rangos = 0;
      while (rangos < max && permitido(m, n.id)) {
        try { await m.unlock(n.id); } catch (_) { break; }
        rangos++; cambiou = true;
      }
      if (rangos) acadados.add(n.id);
    }
  }
  return acadados;
}

function restante(m) {
  const b = cartos(m);
  return (def.resources || []).map((r) => (b[r.id] || 0) + ' ' + r.id).join(' · ');
}

/* Custo dun nodo: tier 1, ou os `ata` tiers se o piden ao máximo. */
function custoDe(n, ata) {
  const c = {};
  const filas = (n.costPerTier || []).slice(0, ata);
  for (const fila of filas) for (const x of fila) c[x.resourceId] = (c[x.resourceId] || 0) + x.amount;
  return c;
}
const sumar = (a, b) => { for (const k in b) a[k] = (a[k] || 0) + b[k]; return a; };
const totalDe = (c) => Object.values(c).reduce((x, y) => x + y, 0);

/* A CONSTRUCIÓN MÍNIMA para chegar a un nodo.

   O simulador voraz de arriba responde «pode un xogador ESPAREXIDO
   chegar ao final?», que non é a pregunta. Un xogador planifica. Isto
   responde a que importa: existe algunha construción, dentro do
   orzamento, que chegue? Camiña os prerrequisitos cara atrás, colle a
   condición máis barata en cada grupo `any`, e suma.

   `node_maxed` non custa o mesmo ca `node_unlocked`: esixe todos os
   rangos, e esquecelo é como se pasa por bo un keystone que na práctica
   custa o triplo. */
function pechadura(id, vistos = new Set(), aoMaximo = false) {
  const clave = id + (aoMaximo ? '#max' : '');
  if (vistos.has(clave)) return {};
  vistos.add(clave);
  const n = def.nodes.find((x) => x.id === id);
  if (!n) return {};
  const ata = aoMaximo ? (n.maxTier || 1) : 1;
  const c = custoDe(n, ata);
  const pre = n.prerequisites;
  if (!pre || !pre.conditions || !pre.conditions.length) return c;
  const doCond = (cond) => pechadura(cond.nodeId, new Set(vistos), cond.type === 'node_maxed');
  if (pre.type === 'any') {
    const opcions = pre.conditions.filter((x) => x.nodeId).map(doCond);
    if (opcions.length) sumar(c, opcions.sort((a, b) => totalDe(a) - totalDe(b))[0]);
  } else if (pre.type === 'all') {
    for (const cond of pre.conditions) if (cond.nodeId) sumar(c, doCond(cond));
  }
  return c;
}

/* Distinguir «fáltalle un prerrequisito» de «non lle chegan os cartos»
   é a metade do valor disto: o primeiro é un erro de estrutura e o
   segundo é unha decisión de deseño. Mesturados, non se arranxa ningún. */
function porque(m, id) {
  try {
    const r = m.explainUnlock(id);
    const v = (r && r.value) || r || {};
    const falla = (v.conditions || []).filter((c) => !c.satisfied)
      .map((c) => (c.condition && (c.condition.nodeId || c.condition.type)) || '?');
    if (falla.length) return 'falta ' + falla.join(', ');
    const c = pechadura(id);
    return 'prerrequisitos OK, non chegan os cartos (construción mínima: '
      + Object.entries(c).map(([k, v2]) => v2 + ' ' + k).join(' · ') + ')';
  } catch (_) { return '(sen explicación)'; }
}

async function principal() {
  console.log('\nDOUTRINA — ' + path.basename(ruta));
  console.log('  ' + def.nodes.length + ' nodos · ' + def.edges.length + ' arestas · '
    + (def.resources || []).length + ' recursos\n');

  /* ---------- 1. As nove regras ----------

     `validatePedagogically()` NON trae as regras postas: hai que
     construírlle un ValidatorEngine e rexistrarlle unha por unha as
     que interesen. E é ASÍNCRONA. Chamala sen argumento e sen await
     devolve unha promesa rexeitada que non rompe nada ata o final do
     proceso; a primeira versión disto imprimía «✓ sen erros
     estruturais» por unha comprobación que nunca correu. Un ✓ falso é
     peor ca non ter a comprobación. */
  console.log('AS NOVE REGRAS (ningunha delas corre en `ygg validate`)');
  try {
    const V = require(path.join(forge, 'packages/validators/dist/index.cjs'));
    const val = new V.ValidatorEngine();
    /* SEIS SON OBXECTOS E TRES SON FÁBRICAS. Rexistrar unha fábrica
       como se fose regra dá «rule.validate is not a function», que non
       di nada de cal das nove é. As tres que levan parámetro son as que
       precisan un limiar: cantas ramas de máis, cantas de menos, canto
       desequilibrio se tolera. */
    const regras = [
      V.noCyclesRule, V.allReachableFromRootRule, V.noOrphanNodesRule,
      V.noDeadEndsRule, V.noRedundantPrerequisitesRule, V.progressiveDifficultyRule,
      V.maxBranchingFactorRule(5),    /* o chasis abre tres; cinco é o teito razoable */
      V.minBranchingFactorRule(2),    /* unha rama dunha soa saída non é unha rama */
      V.balancedBranchesRule(0.5),    /* as tres doutrinas teñen que pesar parecido */
    ].filter(Boolean);
    for (const r of regras) val.registerRule(r);
    const informe = await motor().validatePedagogically(val);
    const lista = (informe && (informe.issues || informe.problems || informe.results)) || [];
    const graves = lista.filter((i) => (i.severity || i.level) === 'error');
    console.log('  (' + regras.length + ' regras rexistradas)');
    if (!graves.length) ben('sen erros');
    for (const i of graves) mal((i.ruleId || i.rule || i.id || '?') + ': ' + (i.message || JSON.stringify(i)).slice(0, 200));
    for (const i of lista.filter((i) => !graves.includes(i))) {
      aviso((i.ruleId || i.rule || i.id || '?') + ': ' + (i.message || JSON.stringify(i)).slice(0, 200));
    }
  } catch (e) { mal('non se puideron correr as regras: ' + e.message); }

  /* ---------- 2. Alcanzabilidade ----------

     UN NODO É INALCANZABLE SE A SÚA CONSTRUCIÓN MÍNIMA NON CABE NO
     ORZAMENTO, non se un simulador voraz non chegou a el.

     A primeira versión disto usaba o voraz e daba cinco nodos por
     inalcanzables. Eran mentira: o voraz sobe o tronco ao máximo porque
     é o primeiro que pode pagar, queda sen chatarra, e a partir de aí
     todo o que lle falta parece roto. Nunha árbore cun peto compartido
     un simulador ávido sempre informa de máis, e o que fai é mandarte
     arranxar un deseño que non ten nada malo.

     O voraz queda, pero como o que é: unha medida de canto lonxe chega
     quen compra sen pensar. */
  console.log('\nALCANZABILIDADE');
  {
    const m = motor();
    await encher(m);
    const inicial = Object.fromEntries((def.resources || []).map((r) => [r.id, r.initial || 0]));
    /* Os dous membros dun par exclusivo non poden estar á vez: iso é o
       deseño, non un fallo. */
    const exclusivos = new Set();
    for (const n of def.nodes) for (const x of (n.exclusions || [])) { exclusivos.add(n.id); exclusivos.add(x); }

    /* A parte estrutural faise SEN motor, por punto fixo: un nodo é
       alcanzable se o seu grupo de prerrequisitos se satisfai cos xa
       alcanzables. Facelo co motor esixiría desbloquealo todo primeiro,
       e desbloquealo todo é xusto o que o orzamento impide: quedaba
       preguntándolle a un motor baleiro e respondía que non se cumpría
       nada, incluída a raíz. As exclusións ignóranse aquí, porque a
       exclusión di «este ou o outro», non «este nunca». */
    const alcanzable = new Set();
    for (let volta = 0, mudou = true; mudou && volta < def.nodes.length + 2; volta++) {
      mudou = false;
      for (const n of def.nodes) {
        if (alcanzable.has(n.id)) continue;
        const pre = n.prerequisites;
        const conds = (pre && pre.conditions) || [];
        const ok = !conds.length
          || (pre.type === 'any' ? conds.some((c) => !c.nodeId || alcanzable.has(c.nodeId))
            : pre.type === 'none' ? true
              : conds.every((c) => !c.nodeId || alcanzable.has(c.nodeId)));
        if (ok) { alcanzable.add(n.id); mudou = true; }
      }
    }

    const orfos = [];
    for (const n of def.nodes) {
      if (!alcanzable.has(n.id)) {
        const conds = ((n.prerequisites || {}).conditions) || [];
        orfos.push([n.id, 'prerrequisito que non se pode cumprir nunca: '
          + conds.filter((c) => c.nodeId && !alcanzable.has(c.nodeId)).map((c) => c.nodeId).join(', ')]);
        continue;
      }
      const c = pechadura(n.id);
      const caro = Object.entries(c).filter(([k, q]) => q > (inicial[k] || 0));
      if (caro.length) {
        orfos.push([n.id, 'a construción mínima non cabe no orzamento: '
          + caro.map(([k, q]) => q + '/' + (inicial[k] || 0) + ' ' + k).join(' · ')]);
      }
    }
    if (!orfos.length) ben('os ' + def.nodes.length + ' nodos son alcanzables cunha construción planificada');
    for (const [id, motivo] of orfos) mal(id + ' — ' + motivo);

    const g = motor();
    await encher(g);
    const voraz = await xogar(g);
    aviso('quen compra por orde e sen plan queda en ' + voraz.size + '/' + def.nodes.length
      + ' nodos e sóbranlle ' + restante(g));
  }

  /* ---------- 3. As dúas sendas, planificadas ---------- */
  console.log('\nAS DÚAS SENDAS · CONSTRUCIÓN MÍNIMA CONTRA O ORZAMENTO');
  {
    const inicial = Object.fromEntries((def.resources || []).map((r) => [r.id, r.initial || 0]));
    for (const [nome, meta] of [['alias (lembra) ', 'montaxe'], ['serie (esquece)', 'inventario']]) {
      const c = pechadura(meta);
      const conta = Object.entries(c).map(([k, v]) => v + '/' + (inicial[k] || 0) + ' ' + k).join(' · ');
      const pasa = Object.entries(c).every(([k, v]) => v <= (inicial[k] || 0));
      if (pasa) ben(nome + ' → «' + meta + '» cabe no orzamento: ' + conta);
      else mal(nome + ' → «' + meta + '» NON cabe no orzamento: ' + conta);
    }
    const todo = {};
    for (const n of def.nodes) sumar(todo, custoDe(n, n.maxTier || 1));
    const conta = Object.entries(todo).map(([k, v]) => v + '/' + (inicial[k] || 0) + ' ' + k).join(' · ');
    const cabeTodo = Object.entries(todo).every(([k, v]) => v <= (inicial[k] || 0));
    if (cabeTodo) mal('a árbore enteira cabe no orzamento (' + conta + '): non hai escolla que facer');
    else ben('a árbore enteira NON cabe (' + conta + '): hai que escoller, que é o punto');
  }

  /* ---------- 4. A exclusión pecha de verdade ---------- */
  console.log('\nA EXCLUSIÓN');
  {
    const m = motor();
    await encher(m);
    await xogar(m, new Set(['serie']));
    if (permitido(m, 'serie')) mal('con «alias» posto aínda se colle «serie»: a escolla non escolle nada');
    else ben('con «alias» posto, «serie» queda pechado');
  }

  console.log();
  if (fallos) { console.log('\x1b[31m' + fallos + ' problema(s)\x1b[0m\n'); process.exit(1); }
  console.log('\x1b[32ma árbore é xogable\x1b[0m\n');
}

principal().catch((e) => { console.error(e); process.exit(1); });
