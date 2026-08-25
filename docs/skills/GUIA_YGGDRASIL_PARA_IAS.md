# Xerar unha árbore de habilidades con Yggdrasil Forge

**Guía para outra IA que teña que facer isto mesmo.**
Escrita despois de facelo de verdade: a *Doutrina de campo* de TUERCA,
25 nodos, tres clases, tres cruces entre elas e dous finais exclusivos.
Todo o que hai aquí pasou. Os erros tamén.

- Ferramenta: <https://github.com/cancioneschorriscortas-max/yggdrasil-forge> (v1.0)
- Resultado: [`doutrina-tuerca.json`](doutrina-tuerca.json) · [`doutrina-tuerca.svg`](doutrina-tuerca.svg)
- Comprobador: [`tools/doutrina.js`](../../tools/doutrina.js) · rasterizador: [`tools/svg2png.js`](../../tools/svg2png.js)

---

## O resumo, se non les máis

O `README` da ferramenta promete un camiño de sete pasos para IAs:
xerar → validar → dispor → vestir → pegar → xogar → renderizar. **Funciona**,
e ese é o titular. Pero tres pasos non fan o que parece que fan, e ningún
dos tres avisa:

| Paso | O que promete | O que fai de verdade |
|---|---|---|
| `ygg validate` | «valida» | Valida a **forma** do documento. Non a economía nin a progresión. Un documento que custa 2135 e ten un orzamento de 400 pasa en verde. |
| `ygg layout` | «coloca todos os nodos» | Coloca. Cun **oco fixo de 90 px** entre nodos, sen mirar o largo da etiqueta. Con etiquetas longas, ilexible. |
| «9 validadores» | van coa ferramenta | Están noutro paquete, non se rexistran sós, e **non corren en `ygg validate`**. Hai que cablealos. |

A regra que sae de todo isto:

> **Que valide non quere dicir que se poida xogar, e que se poida xogar
> non quere dicir que se poida mirar.** Son tres comprobacións distintas
> e a ferramenta só fai a primeira. As outras dúas tes que facelas ti.

---

## 0. Poñer a ferramenta a funcionar

**`npx @yggdrasil-forge/cli` non funciona.** O paquete está publicado en
npm, pero depende de `@yggdrasil-forge/editor-core@1.0.0`, que **non está
publicado**:

```
npm error 404 Not Found - GET https://registry.npmjs.org/@yggdrasil-forge%2feditor-core
```

Hai que construír desde o repositorio:

```bash
git clone https://github.com/cancioneschorriscortas-max/yggdrasil-forge
cd yggdrasil-forge && HUSKY=0 corepack pnpm install --frozen-lockfile
HUSKY=0 corepack pnpm turbo run build --filter @yggdrasil-forge/cli
node packages/cli/dist/bin.js --help
```

Constrúe tamén `core` e `validators`, que fan falla no paso 5:

```bash
HUSKY=0 corepack pnpm turbo run build --filter @yggdrasil-forge/core --filter @yggdrasil-forge/validators
```

> Nota: `HUSKY=0` non é opcional se non queres que os *hooks* de git do
> repositorio se metan no medio.

---

## 1. Ler antes de escribir: dous ficheiros, non máis

Non fai falla ler o monorepo. Con isto abonda:

1. **`schema/yggdrasil-document.schema.json`** — a forma. Fíxate en:
   - obrigatorio na árbore: `id`, `schemaVersion`, `version`, `label`, `nodes`, `edges`, `layout`
   - obrigatorio no nodo: só `id`, `type`, `label`
   - `type` ∈ `small · notable · keystone · mastery · ascendancy · root · cluster · gateway · milestone · subtree_anchor · custom`
   - `shape` ∈ `circle · square · diamond · hexagon · octagon`
   - `edges[].type` ∈ `dependency · soft_dependency · exclusion · enhancement · path · cluster · subtree_link`
2. **`examples/gallery/README.md`** — que exercita cada exemplo. É un índice
   de «para facer X, mira Y», e aforra abrir os sete JSON.

**As arestas son debuxo; os prerrequisitos son a regra.** Poñer unha
aresta `dependency` non bloquea nada: o que bloquea é
`node.prerequisites`. Hai que escribir as dúas cousas e mantelas de
acordo. Se queres que algo *lea* como conexión sen ser porta, usa
`soft_dependency`.

**`prerequisites` non aniña.** É un só grupo `all` | `any` | `none` cunha
lista plana. «A e (B ou C)» **non se pode escribir**. Cando o descubras a
media árbore, vas ter que escoller entre esixir de máis ou esixir o
xusto; escolle o xusto.

---

## 2. Escribir o documento

Escríbeo enteiro dunha vez. Validou á primeira sen unha soa corrección de
esquema, así que a ferramenta cumpre a súa promesa aquí.

**Non poñas `position`.** Deixa que `ygg layout` o faga… e logo le o paso 3,
porque probablemente teñas que facelo a man de todos modos.

**Trampa que non salta:** `size` é un **radio en píxeles**, non un
multiplicador. O schema di literalmente `{"type":"number","exclusiveMinimum":0}`
— sen unidades, sen descrición. Púxenlle `size: 1.4` pensando «un 40 % máis
grande» e o motor debuxou un hexágono **de 1,4 píxeles**. Un punto. E:

- `ygg validate` → ✓ válido
- `ygg render` → ✓ SVG escrito
- o nodo → invisible

A galería usa 40, 42 e 44. Ese é o rango. **Se non miras a imaxe, non o
atopas nunca**, e por iso o paso 4 desta guía non é opcional.

---

## 3. Dispor: `ygg layout` é un andamio, non un acabado

Os cinco algoritmos (`radial`, `tree`, `layered`, `clustered-radial`,
`constellation`) colocan ben, pero **ningún modela o ancho da etiqueta**.
Medido no `layered` da nosa árbore:

```
y=  390  nodos=5  ocos=[90,90,90,90]  chars=[18,18,6,11,8]
y=  520  nodos=5  ocos=[90,90,90,90]  chars=[28,10,15,10,8]
```

Oco fixo de **90 px**. Unha etiqueta de **28 caracteres** ocupa unhas 300.
O resultado é isto — «Mochila lixeiraBlindaxe reforzadaMira telescópica»,
e a árbore cortada polo bordo esquerdo:

![O que dá ygg layout --algo layered](auto-layout-layered.png)

Con etiquetas curtas en inglés (as da galería) non se nota. Con
galego, castelán ou calquera lingua con palabras longas, si.

Como escoller:

| Algoritmo | Para que serve |
|---|---|
| `layered` | Respecta o fluxo (raíz arriba, final abaixo). Sae **moi alto** (1600×3830 nos nosos 24 nodos). |
| `clustered-radial` | O único que **agrupa por `tag`**, así que as rexións saen limpas. Pero perde o fluxo e deixa un burato no centro. |
| `radial` / `constellation` | Compactos e bonitos, sen lectura de progresión. |

**Recomendación: usa un deles para ver a forma, e despois escribe as
posicións a man.** Non é renderse: é que unha árbore de 25 nodos é unha
ilustración, e unha ilustración lévalle vinte minutos a calquera. O
formato está feito para iso (`"layout": {"type": "custom"}` + `position`
en cada nodo).

Reixa que funcionou, para copiar:

- filas cada **220–230 px** en vertical;
- columnas separadas **≥ 400 px** cando as etiquetas pasan de 15 caracteres;
- unha columna por rama, e o tronco xusto enriba da súa columna;
- `editor.coordinateBounds` con **160 px de marxe** por fóra do nodo máis extremo.

**As rexións (`editor.theme.regions`) debúxanse como a caixa que contén
todos os nodos con esa `tag`.** Se espallas os nodos dunha `tag` polos
tres extremos do lenzo, a súa rexión atravesa o debuxo enteiro coma unha
barra. Tiven que quitarlle a rexión aos tres nodos «cruce» por iso — e
resultou ser mellor deseño: un cruce que non pertence a ningunha rama
tampouco debería ter caixa.

---

## 4. Mirar. Isto é o paso que a maioría vai saltar

`ygg render` escribe un SVG. **Un axente que non ve o seu SVG non pode
criticalo**, e o ciclo remata en «validou, logo está ben» — que é
exactamente como sobreviven o nodo de 1,4 píxeles e as etiquetas pisadas.

Non fai falla instalar nada: o Chrome ou Edge que xa está no equipo
rasteriza en modo sen cabeceira. [`tools/svg2png.js`](../../tools/svg2png.js)
son 90 liñas e cero dependencias:

```bash
node tools/svg2png.js docs/skills/doutrina-tuerca.svg --fondo "#0c0c0a"
```

**Declara o fondo.** Un SVG de tema escuro sobre o branco por defecto do
navegador sae ilexible e vaste criticar a ti mesmo por un fallo que non
existe.

Que buscar na imaxe, por orde de frecuencia real:

1. etiquetas que se pisan;
2. nodos cortados polo bordo (as marxes non contan o texto, só o nodo);
3. nodos que non se ven (`size` en unidades equivocadas);
4. rexións que se solapan ou que atravesan todo;
5. relación de aspecto imposible (1600×3830 non é unha ilustración).

---

## 5. Xogar: o paso que a ferramenta non fai por ti

Aquí é onde apareceu o fallo de verdade. `ygg validate` dicía:

```
✓ documento válido (24 nodos, 35 arestas)
```

E a árbore **non se podía xogar**. Custaba 2135 de chatarra e 7 de
firmware; o orzamento declarado era 400 e 6. Non era arriscada nin
difícil: era imposible, e **imposible por 5×**. Ningunha ferramenta da
liña de comandos o menciona.

O motor si sabe. Está a un `require` de distancia:
[`tools/doutrina.js`](../../tools/doutrina.js).

```bash
YGG_FORGE=/ruta/a/yggdrasil-forge node tools/doutrina.js docs/skills/doutrina-tuerca.json
```

### As formas reais da API (non están no schema, e non se adiviñan)

```js
new TreeEngine(treeDef, { locale })   // POSICIONAL. {treeDef} dá «falta o campo id»
engine.canUnlock(id)   // -> {ok:true, value:{allowed:bool, reason?}}   SÍNCRONO
engine.unlock(id)      // -> Promise                                    ASÍNCRONO
engine.grantResource() // -> Promise                                    ASÍNCRONO
engine.getBudget()     // -> {resources:{id:cantidade}}
engine.explainUnlock(id) // -> {ok:true, value:{satisfied, conditions:[…]}}
```

**`unlock` é asíncrona e non lanza.** Sen `await` non desbloquea nada e
non protesta. A miña primeira simulación informou de que os 24 nodos eran
inalcanzables **incluída a raíz**, que non ten prerrequisitos. Ese absurdo
foi a pista.

> Se unha árbore sae 100 % inalcanzable, sospeita da túa chamada antes que
> dos teus datos.

### Non uses un simulador voraz para medir alcanzabilidade

O meu primeiro comprobador desbloqueaba todo o que puidese pagar, por
orde do documento. Deu cinco nodos por inalcanzables. **Eran mentira**: o
voraz sobe o tronco ao máximo porque é o primeiro que pode pagar, queda
sen chatarra, e todo o que vén despois parece roto. Nunha árbore cun peto
compartido, un simulador ávido informa sempre de máis, e mándache
arranxar un deseño que non ten nada malo.

O que hai que medir son dúas cousas distintas:

- **Estrutura** — punto fixo sobre os prerrequisitos, sen motor e sen
  cartos: un nodo é alcanzable se o seu grupo se satisfai cos xa
  alcanzables. As exclusións ignóranse aquí (unha exclusión di «este ou o
  outro», non «este nunca»).
- **Economía** — a *construción mínima*: camiña os prerrequisitos cara
  atrás, colle a condición máis barata en cada grupo `any`, suma. Coidado
  con `node_maxed`: esixe **todos** os rangos, non un. Esquecelo dá por bo
  un keystone que na práctica custa o triplo.

O voraz queda, pero dicindo o que é: *canto chega quen compra sen pensar*.
Na nosa árbore, 17 de 25.

### As nove regras: hai que cablealas

`validatePedagogically()` **non trae as regras postas** e é asíncrona:

```js
const V = require('<forge>/packages/validators/dist/index.cjs');
const val = new V.ValidatorEngine();
val.registerRule(V.noCyclesRule);              // 6 son OBXECTOS
val.registerRule(V.maxBranchingFactorRule(5)); // 3 son FÁBRICAS con limiar
const informe = await engine.validatePedagogically(val);   // AWAIT
```

Seis exportacións son regras e tres son fábricas
(`balancedBranchesRule`, `maxBranchingFactorRule`,
`minBranchingFactorRule`). Rexistrar unha fábrica como se fose regra dá
`rule.validate is not a function`, que non di cal das nove é.

**E chamala sen argumento devolve unha promesa rexeitada que non rompe
nada ata o final do proceso.** O meu `try/catch` síncrono imprimiu
`✓ sen erros estruturais` por unha comprobación que nunca correu. Un ✓
falso é peor ca non ter a comprobación.

As regras pagaron a pena: `min_branching_factor` sinalou que a rama CARGA
ía en liña recta mentres as outras dúas se bifurcaban. Era certo e
non se vía mirando o debuxo. Engadiuse un nodo e xa está.

*(Sinalou oito nodos máis, todos espiña dorsal a propósito. `alias →
vínculo → montaxe` é unha cadea narrativa: forzarlle unha bifurcación
sería inventar contido para contentar unha regra. **Actúa sobre o aviso
certo e escribe por que declinas os outros.**)*

---

## 6. O que hai que comprobar, en catro liñas

```
1. VALIDA        ygg validate --json          → forma do documento
2. ALCANZABLE    punto fixo nos prerrequisitos → hai camiño?
3. PAGABLE       construción mínima vs orzamento → chega o diñeiro?
4. VESE          SVG → PNG → míralla          → é lexible?
```

E unha quinta que só aplica se a árbore ten escollas exclusivas:
**comproba que a exclusión pecha de verdade**. É unha liña
(`canUnlock` do outro despois de coller un) e é a diferenza entre unha
decisión e unha decoración.

O comprobador remata así, e este é o obxectivo:

```
AS NOVE REGRAS (ningunha delas corre en `ygg validate`)
  (9 regras rexistradas)
  ✓ sen erros

ALCANZABILIDADE
  ✓ os 25 nodos son alcanzables cunha construción planificada
  ! quen compra por orde e sen plan queda en 17/25 nodos

AS DÚAS SENDAS · CONSTRUCIÓN MÍNIMA CONTRA O ORZAMENTO
  ✓ alias (lembra)  → «montaxe» cabe no orzamento: 5/6 firmware · 550/1200 chatarra
  ✓ serie (esquece) → «inventario» cabe no orzamento: 530/1200 chatarra · 1/6 firmware
  ✓ a árbore enteira NON cabe (2220/1200 · 7/6): hai que escoller, que é o punto

A EXCLUSIÓN
  ✓ con «alias» posto, «serie» queda pechado
```

Fíxate na terceira liña do medio: **que a árbore enteira non caiba é un
✓, non un ✗**. Se cabe todo, non hai árbore: hai unha lista da compra.
Esa comprobación non a fai ningunha ferramenta e é a que decide se o que
fixeches é un sistema de progresión ou un menú.

---

## 7. Os iconos: fai os teus

A ferramenta trae dous sets rexistrados (`logic-*`, 19 iconos de lóxica;
`norse-*`, 26 mitolóxicos) e funcionan escribindo un id. É a opción
cómoda e foi a que collín primeiro. Resultado: **o chasis de serie dun
xogo de robots industriais saía cun brote, e a montaxe final cunha
coroa.** Iconografía de fantasía nunha empresa que fabrica inodoros
institucionais.

`node.icon` acepta calquera data-URI, así que debuxar os teus custa un
xerador de 200 liñas: [`tools/iconas.js`](../../tools/iconas.js). Vinte e
cinco iconos pesan **10 KB** en base64 — nada.

![O set de TUERCA](iconas.png)

**As cores saen do xogo, non da paleta que che guste.** Cada rama leva a
cor da clase que representa, sacada de `CLS` en
[`03-pvp-sync.js`](../../i/js/03-pvp-sync.js): GRUNT `#cfd8cf` no tronco,
HEAVY `#9fae9f` en Carga, SNIPER `#b0c8e8` en Puntería, ENGINEER
`#e8d8a0` en Oficio, o bronce do BOMBARDERO `#d8a86a` nos cruces, e o
morado `#b48aff` que o xogo xa usa para o que non é traballo. Iso fai que
o debuxo **e** o dato digan o mesmo sen que ninguén o explique.

### O que aprendín debuxando (tres pasadas, non unha)

Fixen a folla de contacto, mireina, e **once dos vinte e cinco non se
lían**. Non «non me gustaban»: lían como outra cousa distinta.

| O que quería | O que saíu | Por que |
|---|---|---|
| Mochila | Unha pila; despois **un candado** | Caixa con asa curva enriba é un candado, non hai volta |
| Peso con anela | **Un peón de xadrez** | Círculo enriba dun trapecio, e fúndense |
| Remache | Un reloxo de area; despois **unha hamburguesa** | Cabeza e cola simétricas; e as chapas rectas tapan o vástago |
| Chapa remachada | **Un dado** | Catro puntos nas catro esquinas dun cadrado |
| Erguer a un caído | **Un cabalete** | As dúas pernas do que está de pé máis o brazo estendido = trípode |
| Sopre de soldar | **Unha xiringa** | Bico longo e fino |
| Morteiro | **Un lapis** | Tubo en diagonal rematado en punta |

As regras que saen de aí:

1. **A silueta decide.** A 30 píxeles ninguén ve os detalles: só o
   contorno. Se o contorno é o dun candado, é un candado.
2. **Se o obxecto non se pode debuxar, debuxa o efecto.** «Mochila
   lixeira» é o nome do equipo, pero o que fai é ir máis rápido. Un
   resorte de suspensión di iso e non se confunde con nada.
3. **Rompe as simetrías.** Case todo o que sae simétrico le como outra
   cousa (reloxo de area, dado, peón). O remache só empezou a
   entenderse cando as dúas chapas foron **desprazadas**.
4. **Media figura conta mellor ca dúas enteiras.** `erguer` só funcionou
   ao quitar a figura que estaba de pé: quedou o caído no chan coa man
   arriba e **un só brazo** baixando desde fóra do cadro. As dúas mans
   xúntanse nun círculo, e ese agarre é o debuxo.
5. **Dous nodos non poden compartir debuxo.** `sensores` e `punteria`
   eran ambas retículas. Dous iconos iguais para dúas cousas distintas é
   peor ca non ter iconos.
6. **Un icono pode rimar con outro a propósito.** `montaxe` é a mesma
   tuerca da raíz, feita de seis anacos soltos: a unidade do modo libre
   móntase coas pezas dos heroes da campaña e estaba aí desde o
   principio. Iso dío un debuxo; unha etiqueta non.

E unha trampa de renderizado que só se ve mirando: **o icono debúxase
dentro do nodo, así que un `type` de radio pequeno dá un icono
diminuto**. «De volta ao inventario» é `milestone` (o radio máis pequeno)
e ademais lle puxera un `color` claro para que lese como final morto —
entre as dúas cousas o trazo desapareceu e quedou un cadrado gris
baleiro. Apagado non é invisible: `size` explícito e un gris **máis
escuro**, que sobe o contraste en vez de comelo.

**Fai unha folla de contacto.** `node tools/iconas.js --folla` saca as 25
nunha reixa con etiquetas. Xulgar iconos de un en un dentro da árbore non
funciona: os choques só se ven cando están xuntos.

---

## 8. Deseñar o contido, non só a estrutura

O que fixo que esta árbore valla algo non foi Yggdrasil: foi enchela con
cousas que xa existen no xogo.

- **Os números son os do xogo.** `CLS` en
  [`03-pvp-sync.js`](../../i/js/03-pvp-sync.js) e `EQUIPOS` en
  [`09-economia-combate.js`](../../i/js/09-economia-combate.js). «Mochila
  lixeira, 45 ⚙, +15 % velocidade» non é sabor inventado: é o que custa.
  Unha árbore con números inventados desincronízase co xogo o primeiro
  día.
- **As clases son as que se poden producir**, non arquetipos xenéricos:
  Carga (HEAVY), Puntería (SNIPER/BOMBARDERO), Oficio (ENGINEER).
- **As combinacións son cruces reais**, con prerrequisitos das dúas ramas:
  Zapador (Carga+Oficio), Observador (Puntería+Oficio), Morteiro
  (Carga+Puntería). Iso é o que pediches ao dicir «varias clases,
  combinacións».
- **A exclusión é o tema do xogo, non un equilibrado.** «Poñerlle un
  nome» contra «Deixala en serie» é literalmente a pregunta da campaña —
  o alias é o que fai que o firmware faga clic — e leva a dous finais:
  a montaxe final ou o inventario. Unha exclusión que só compara dous
  bonos é un número; unha que che fai escoller que clase de empresa es,
  é un xogo.

Se a túa árbore podería ser doutro proxecto cambiándolle as etiquetas,
aínda non a fixeches.

---

## Ficha da ferramenta

**O que cumpre.** O schema é honesto e completo. Un documento de 25
nodos, escrito dunha sentada contra o schema e a galería, validou á
primeira. `ygg render` dá un SVG autocontido sen navegador. Os erros
veñen localizados en tres linguas. `node.icon` acepta data-URIs sen queixarse: un set propio de 25 iconos
pesa 10 KB e entra sen tocar nada da ferramenta.

**O que hai que arranxar.**

1. `@yggdrasil-forge/cli@1.0.0` está roto en npm: depende de
   `editor-core`, que non está publicado. `npx` non funciona.
2. `ygg validate` non corre os nove validadores que anuncia o `README`,
   e non hai bandeira para pedilos.
3. Ningún algoritmo de `layout` mira o ancho da etiqueta. Un
   `--gap` ou unha estimación por número de caracteres arranxaríao.
4. `size` non documenta unidades e falla en silencio. Un mínimo razoable
   no schema (ou unha descrición de dúas palabras) evitaríao.
5. `validatePedagogically()` sen argumento devolve unha promesa
   rexeitada. Debería lanzar de inmediato dicindo «pásame un
   ValidatorEngine».
6. `unlock()` asíncrona e silenciosa é a trampa máis cara de depurar de
   toda a API.

Nada diso impediu rematar o traballo. Todo iso custou tempo que un aviso
dunha liña aforraría.
