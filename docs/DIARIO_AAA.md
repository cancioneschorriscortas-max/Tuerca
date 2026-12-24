# Diario da noite — 24-12-2026

Copia nova: `probas/arte/xogoAAA`. Nin `C:\tuerca` nin `xogoT` se tocaron. Sen git.

## O que hai
- **Portada** con logo, tres planos que se moven co rato, menú, opcións (lingua, música, son, voces, pantalla completa).
- **Intro** de seis láminas con voz de ÓPTIMA. Sáltase con Esc.
- **Tres misións encadeadas**: Primeiro día · Reciclaxe rutineira · Aprender a volver. Orde de traballo antes, comunicado despois, taller e caderno, e peche do primeiro acto.
- **Batalla a pantalla completa**: obxectivo, fichas da escuadra, axudas que se fan en vez de ler, tarxeta por cada recuperado, pausa.
- **Xogo**: botón dereito manda; a cámara acompaña; bidóns que explotan; quen leva 5 s sen recibir recupera ata 2/3; rómpense cascallos e prensas só con estar diante.
- **Hangar da escaramuza** coa mesma chapa, e partida separada da campaña.

## Acertos
- Láminas feitas cos propios modelos do xogo: o que se ve na portada é o que se xoga.
- Que o informe de ÓPTIMA non conte que volveron todos, e que o diga a man o arquiveiro.
- Un bot torpe que xoga as tres misións: atopou un erro que mirando non se vía (ver abaixo).

## Fallos, e que se fixo
- **Misión 3 sen saída**: se morría o ENGINEER non se podía nin gañar nin perder. Agora os demais érguenos, á metade de velocidade.
- R-07 nacía detrás dun crisol. Agora cada misión di onde se nace.
- A cámara quedaba quieta e a batalla pasaba fóra. Agora segue a escuadra.
- As fichas dos recuperados saían co número cambiado.
- As «prensas» eran xeradores. Agora son prensas, e paradas seguen quentes.
- O obxectivo da campaña pintaba un marcador morado no medio do mapa que non levaba a ningures. **Isto pasa tamén no xogo de verdade.**
- A escaramuza e a campaña gardaban no mesmo sitio: podías perder alí a un robot con nome. Separadas.
- O empaquetador (`build.py`) deixaba fóra a folla nova, as láminas, as letras e a arte `ui/hd`. Arranxado na copia.
- Logo: primeira versión parecía pedra. Refeito.
- Lámina da chatarra: unha papa ilexible. Refeita con menos pezas e máis grandes.
- Lámina das prensas: o HEAVY disparáballe polas costas a un dos seus. Recolocado.
- Informe: a nota e o selo pisaban texto. Corrixido.

## Comprobado
- 187/187 probas. 14/14 de uso con rato e teclado, e a cadea misión 1 → taller → misión 2 → derrota → repetir, aberta desde o disco.
- 59-60 fps a 1920×1080 nas tres (mediana 16,7 ms; peor fotograma 51 ms).
- O bot gaña as tres. Perde 0, 1 e 1 robots.
- 57 locucións transcritas: enténdense todas.

## O que non me convence
- **Non podo escoitar.** Voces, música e golpes están medidos e transcritos, non oídos. A voz galega é dunha locutora castelá: o acento hai que xulgalo.
- A música é o tema de sempre tratado (radio vella, grave, rápida). Un tema propio subiría moito.
- Os golpes (selo, porca, prensa) son sintetizados. Os peores, probablemente.
- As misións son curtas: o bot, sen parar a ler, acaba en medio minuto. Unha persoa tardará máis, pero non está medido con ninguén.
- As fotos escuras dos interludios vellos seguen na escaramuza.
- Non se fixo: a fábrica e os muros do exterior máis industriais.

## Créditos de ElevenLabs
31.234 → 32.942 na última lectura (1.708) dun máximo de 5.000. O contador tarda en poñerse ao día.
Antes de empezar xa subira de 26.819 a 31.234 por 99 locucións do día 23 que non son deste traballo.

## Antes de publicar na web
- **Fallo meu**: a copia gardaba con outro nome, e quen xa xogara na web non vería os seus robots. Agora, na web, usa a chave de sempre; no PC segue á parte. Probado cunha partida vella: aparece na escaramuza e sobrevive a empezar a campaña (`w1.js`).
- A proba «hangar» caeu ao separar as partidas: contaba con que a escaramuza herdase os robots da campaña. Actualizada, e o camiño enteiro probado con clics (`w2.js`).

## Robots por pezas (24-12, mañá)
- **Antes**: ao levar unha peza allea, o robot saía coa arte vella de píxeles.
- **Agora**: 8 capas por clase renderizadas soltas (`C:\Tuerca_Arte\blender\pezas_tinta.py`, `pezas_atlas.py`), montadas no xogo por `js/19e2-montar-tinta.js`. A arma vai co brazo dereito, as bombas co esquerdo do BOMBARDERO. Pernas de distinto longo: pistón na curta.
- **Acerto**: que o corpo das cinco clases se mova igual. Por iso as pezas non se descolocan ao andar.
- **Acerto**: montar cada robot unha vez nun lenzo e debuxalo coma os de fábrica. Sen custo por fotograma.
- **Fallo**: montalos a primeira vez custaba ata 175 ms en plena batalla. Agora faise no hangar: 60 fps, peor fotograma 26-38 ms.
- **Fallo**: ENGINEER e HEAVY saían cortados por abaixo en 24 e 25 posturas. A cámara do render era estreita. Refeitos.
- **Textos rotos** no taller: «validaón», «señinte», «có chasis». Arranxados na copia; seguen no xogo de verdade.
- **Queda**: un mesturado que cae deixa os restos da súa clase, non os das súas pezas. O retrato tamén é o da clase.
- O efecto de saltar en anacos ao morrer (`efxDesmontar`) non fai nada: `18-efectos.js` cárgase antes ca `19e-montar.js` e a súa táboa queda baleira. Pasa tamén no xogo de verdade. Sen tocar.

## Tanque en tinta e taller á vista (24-12)
- **Tanque**: modelo novo `C:\Tuerca_Arte\blender\tanque_tinta.py` (+ `tanque_atlas.py`), 16 xiros, azul/vermello con GRUNT asomado, baleiro coa escotilla aberta e neutral (serve de balón do Mundial). `ui/hd/tank*.webp`, debúxao `10-estructuras.js` con `hdXira`; se falta a imaxe, sae o sprite vello. O disparo sae agora da boca do canón (38 px, 16 arriba); alcance e dano non cambian.
- **Taller**: montar robots seguía no xogo, pero no fondo de DESPECE. Agora hai CREAR ROBOT no hangar e «Ir ao taller» no informe. DESPECE segue igual.
- **Fallo de proba**: o interludio sae entre o informe e o hangar; o acceso ao taller espera a que remate.
- **Pendente**: a pantalla de montaxe ten textos fixos en galego (es/en non os traducen); e a mensaxe ao estoupar un tanque di «jeep». Os dous veñen do xogo orixinal.
- Probas: 191/191, `e1.js` 15/15, `tq.js`–`tq5.js`, 60 fps nas tres misións.

## Habilidades, escenas e explosións (24-12, tarde)
- **Habilidades**: 5 clases × 4 niveis × 2 a elixir (40, con icona propia). O CHASIS decide a árbore; a experiencia sae do que o robot xa fixo (operacións, baixas, golpes, reparacións), así que os robots de antes xa teñen nivel. A do nivel 3 é sempre un botón na batalla (tecla Q). Cambiar de idea: 20⚙. Regras en `js/04b-habilidades.js`, pantallas en `js/25-habilidades-ui.js`.
- **O círculo co taller**: as pezas dun veterano levan parte da súa experiencia. Un robot montado con boas pezas sae cun nivel por diante. As pezas propias non contan ao reconstruír: senón caer sería un negocio.
- **Onde se ve**: hangar, informe, entre misións da campaña, taller, ficha lateral, e o nivel ao lado da vida na batalla. Os inimigos veteranos tamén levan habilidades.
- **As de antes** (Puntaría, Veterano…, por uso) seguen sumando por dentro, pero xa non se amosan: dúas listas de melloras na mesma pantalla eran un lío.
- **Explosión**: cada robot salta nas súas propias pezas, tamén os mesturados, e son esas as que quedan no chan. `js/26-explosion-pezas.js` + `ui/hd/anacos.webp`.
- **Escenas**: 24 fondos, 5 láminas e 5 retratos novos en tinta (`C:\Tuerca_Arte\escenas`).
- **Tamén**: iconas de TANQUE, TORRETA e MURO; taller e entrega nos tres idiomas; o tanque xa non di «jeep».
- **Fallo**: as primeiras capturas eran da intro do primeiro día, non do que dicían. Hai que gardar a partida e recargar.
- **Fallo**: dúas compilacións á vez sobre `dist/` rompen unha á outra (saíu nunha proba). De unha en unha.
- **Visto e corrixido**: o «Q» do botón parecía un 0; o fume tapaba o robot; a recarga quedaba negra.
- **Sen saber**: o equilibrio. Os bots gañan as tres misións, pero non elixen habilidades: hai que xogalo.
- Probas: 203/203, `e1.js` 15/15, misión 3 a 60 fps (peor fotograma 83 ms). Capturas: `hb1.js`–`hb4.js`.
