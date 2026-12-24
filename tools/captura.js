#!/usr/bin/env node
/* ============================================================
   CAPTURA — renderiza o xogo de verdade e garda un PNG.

   Usa Edge (ou Chrome) en modo sen cabeceira: mesmo motor que o
   navegador do xogador, JS executado, CSS aplicado. Serve para ver
   o que se está a facer sen ter que abrir nada a man, e para
   comparar antes/despois dun cambio visual.

   Uso:
     node tools/captura.js hangar
     node tools/captura.js batalla
     node tools/captura.js batalla --hora 18 --pasos 3000
     node tools/captura.js batalla --sen-luz --saida antes.png

   Opcións:
     --hora N      forza a hora do día (9..19) na capa de luz
     --pasos N     pasos de simulación antes de debuxar (defecto 1800)
     --sen-luz     apaga a capa de luz e as sombras (para o A/B)
     --lingua X    gl | es | en, para revisar as traducións
     --efectos     dispara os efectos de lectura para poder velos
     --saida RUTA  onde gardar (defecto: capturas/<modo>.png)
     --ancho N --alto N   tamaño da ventá

   Cero dependencias: só o navegador que xa está instalado.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const I = path.join(RAIZ, 'i');

/* ---------- Argumentos ---------- */
const argv = process.argv.slice(2);
const modo = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'hangar';
const op = (nome, defecto) => {
  const i = argv.indexOf('--' + nome);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : defecto;
};
const ten = (nome) => argv.includes('--' + nome);

const hora = op('hora', null);
const pasos = parseInt(op('pasos', '1800'), 10);
const ancho = parseInt(op('ancho', '1280'), 10);
const alto = parseInt(op('alto', modo === 'batalla' ? '900' : '760'), 10);
const senLuz = ten('sen-luz');
const lingua = op('lingua', null);   /* gl | es | en — para revisar traducións */
const saida = path.resolve(op('saida', path.join(RAIZ, 'capturas', modo + '.png')));

/* ---------- Navegador ---------- */
function atoparNavegador() {
  const candidatos = [
    process.env.PROGRAMFILES + '\\Google\\Chrome\\Application\\chrome.exe',
    process.env['PROGRAMFILES(X86)'] + '\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe',
    process.env.PROGRAMFILES + '\\Microsoft\\Edge\\Application\\msedge.exe',
    process.env['PROGRAMFILES(X86)'] + '\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const c of candidatos) { if (c && fs.existsSync(c)) return c; }
  throw new Error('non atopei Chrome nin Edge; pasa a ruta en CAPTURA_NAVEGADOR');
}
const navegador = process.env.CAPTURA_NAVEGADOR || atoparNavegador();

/* ---------- Sonda ----------
   Unha copia de index.html cun script engadido ao final. Vai DENTRO de
   i/ para que as rutas relativas a js/ e css/ sigan valendo, e bórrase
   ao rematar. Está en .gitignore por se algunha vez queda orfa. */
const arranque = modo === 'batalla' ? `
<script>
/* sonda de captura — non forma parte do xogo */
window.addEventListener('load', function(){
  setTimeout(function(){
    try{
      var roster = [];
      var clases = ['GRUNT','HEAVY','ENGINEER'];
      for(var i = 0; i < 3; i++){
        roster.push({
          id: 'C-0' + (i+1), name: pickName(DATA, roster), cls: clases[i],
          ops: 3, kills: 2, traits: [], events: [], medals: [],
          crossings: 0, recoveries: 0, criticalSurvivals: 0, captures: 0,
          personalidad: pickPersonalidad(clases[i]), confianza: 55,
          activity: {dist:0, shots:0, kills:0, dmgTaken:0, caps:0, veh:0}
        });
      }
      DATA.opCount = 2;   /* mapa procedural, o máis representativo */
      /* O guión do primeiro día tapaba a captura enteira: sen partida
         gardada, o arranque cría que era unha instalación nova e sacaba
         o laboratorio de ÓPTIMA por riba de todo. */
      DATA.marcas = DATA.marcas || {}; DATA.marcas.primeiroNome = 0;
      var _int = document.getElementById('interludio');
      if(_int) _int.style.display = 'none';
      var _bio = document.getElementById('bioModal');
      if(_bio) _bio.style.display = 'none';
      /* --bioma / --planta: para revisar interiores. Ponse ANTES de
         newBattle porque o terreo xérase alí e a petición consómese. */
      ${op('bioma', null) ? `window._biomaPedido = '${op('bioma','')}';` : ''}
      ${op('planta', null) ? `window._plantaPedida = '${op('planta','')}';` : ''}
      /* --operacion: unha operación de campaña de proba, para poder
         revisar unha misión sen base inimiga sen ter que xogala. */
      ${op('operacion', null) === 'OP1' ? `window._operacion = campanaOperacion(1);`
        : op('operacion', null) ? `window._operacion = ${JSON.stringify({
        id: 'captura', planta: op('planta', 'NAVE'),
        obxectivo: op('operacion') === 'RESCATE' ? {tipo:'RESCATE', n:3}
                 : op('operacion') === 'SABOTAXE' ? {tipo:'SABOTAXE', n:3, onde:'NAVE'}
                 : {tipo:'EXTRACCION', n:2},
        saida: 'ESPINA',
        garnicion: [{cls:'GRUNT', n:3, onde:'DEPENDENCIAS'}, {cls:'HEAVY', n:1, onde:'NAVE'}],
        inertes: op('operacion') === 'RESCATE' ? [{cls:'GRUNT', n:3, onde:'DEPENDENCIAS'}] : [],
        gatillos: [],
      })};` : ''}
      ${op('semente', null) != null ? `window._semente = ${Number(op('semente', 0)) >>> 0};` : ''}
      document.getElementById('hangar').style.display = 'none';
      document.getElementById('battle').style.display = 'block';
      game = newBattle(roster);
      ${senLuz ? 'LUZ.activa = false; SOMBRA.activa = false;' : 'LUZ.activa = true; SOMBRA.activa = true;'}
      ${hora != null ? 'LUZ.horaForzada = ' + Number(hora) + ';' : ''}
      for(var s = 0; s < ${pasos}; s++) simStep(game);
      ${ten('todas-as-clases') ? `
      /* Unha de cada clase, en fila. Para revisar arte non serve agardar
         a que a partida fabrique un sniper: pode tardar media hora ou non
         chegar nunca. Póñense DESPOIS de simular para que non se movan
         nin morran antes da captura. */
      (function(){
        var base = game.units.filter(function(u){ return !u.dead && u.team === 0; })[0];
        if(!base) return;
        var clases = ['GRUNT','HEAVY','ENGINEER','SNIPER','BOMBARDERO'];
        game.units = game.units.filter(function(u){ return u.team !== 0; });
        clases.forEach(function(c, i){
          var u = mkUnit(0, c, base.x + i*46, base.y, null);
          u.tx = u.x; u.ty = u.y;      /* quietos: pose de garda */
          game.units.push(u);
        });
      })();` : ''}
      ${ten('danados') ? `
      /* --danados: unha fila coas tres franxas de dano á vista. Sen
         isto habería que agardar a que unha refrega deixase unidades
         xusto nas vidas que se queren mirar, e iso non se pode pedir. */
      (function(){
        var base = game.units.filter(function(u){ return !u.dead && u.team === 0; })[0];
        if(!base) return;
        game.units = game.units.filter(function(u){ return u.team !== 0; });
        var pcts = [1.0, 0.50, 0.40, 0.25, 0.10];
        pcts.forEach(function(p, i){
          var u = mkUnit(0, 'GRUNT', base.x + i*44, base.y, null);
          u.tx = u.x; u.ty = u.y;
          u.hp = Math.max(1, Math.round(u.max * p));
          game.units.push(u);
        });
      })();` : ''}
      ${ten('sprites-vellos') ? 'SPR3D_ACTIVO = false;' : ''}
      ${ten('pezas') ? 'MON3D_ACTIVO = true;' : ''}
      ${ten('reensamblado') ? `
      /* Dálle a cada unidade unha montaxe con pezas doutras clases, como
         se saíse do reconstructor. É o único xeito de ver no xogo o que
         só se podía ver no banco de probas: un robot que se PARECE ao
         que está feito, en vez de saír coa aparencia uniforme da clase. */
      (function reensamblar(){
        var mesturas = [
          { BRAZO_DER: 'HEAVY' },
          { CABEZA: 'BOMBARDERO', BRAZO_ESQ: 'SNIPER' },
          { PERNA_DER: 'HEAVY', PERNA_ESQ: 'HEAVY' },
          { CABEZA: 'SNIPER', BRAZO_DER: 'ENGINEER' },
        ];
        game.units.filter(function(u){ return u.team === 0; }).forEach(function(u, i){
          u.montaxe = mesturas[i % mesturas.length];
          u._mont3d = null;
        });
      })();` : ''}
      ${ten('enfocar') ? `
      /* Centra a cámara nas propias tropas e achégaa. Sen isto cada
         captura encadra un anaco distinto do mapa segundo onde acabase
         a cámara, e un A/B de dúas imaxes con distinto encadre non
         demostra nada. */
      (function fixar(){
        var vivos = game.units.filter(function(u){ return !u.dead && u.team === 0; });
        if(vivos.length){
          var mx = 0, my = 0;
          vivos.forEach(function(u){ mx += u.x; my += u.y; });
          mx /= vivos.length; my /= vivos.length;
          /* Cada fotograma: o xogo recalcula o zoom pola súa conta e
             pisa calquera valor posto unha soa vez. */
          camZoom = ${Number(op('zoom', '1.8'))};
          if(window._CX){ mx=_CX; my=_CY; } cam.x = mx - cv.width/(2*camZoom);
          cam.y = my - cv.height/(2*camZoom);
        }
        requestAnimationFrame(fixar);
      })();` : ''}
      ${ten('cena') ? `
      (function(){ window._hdSincrono=true; for(const w of HD.fios||[]) w.terminate(); HD.fios=null; /* no tempo virtual os fíos non rematan */
        var b = game.units.filter(function(u){ return !u.dead && u.team === 0; })[0];
        var cx = b ? b.x : W/2, cy = b ? b.y : H/2; 
        ${op('cx',null)?`cx=${op('cx')};cy=${op('cy')};`:''} cx = Math.max(200, Math.min(W-200, cx)); cy = Math.max(130, Math.min(H-130, cy));
        setInterval(function(){ var e=document.getElementById('_ms')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'_ms'})); e.style.cssText='position:fixed;left:8px;top:8px;color:#888;font:13px monospace;z-index:99'; e.textContent='anaco '+Math.round(HD.ms||0)+' ms · '+Object.keys(HD.anacos||{}).length+' anacos · mundo '+W+'x'+H; },300); window._CX = cx; window._CY = cy; game.units = []; game.clima = CLIMAS[0];
        [[0,-95,-20,0],[0,-40,20,1],[0,20,-30,2],[0,-70,50,7],[1,85,-45,6],[1,110,25,7],[0,45,45,3]].forEach(function(c){
          var q = (typeof saírDoMacizo==='function') ? saírDoMacizo(cx+c[1], cy+c[2]) : {x:cx+c[1],y:cy+c[2]}; var u = mkUnit(c[0], (window._ci=(window._ci||0)+1, ['GRUNT','HEAVY','ENGINEER','SNIPER','GRUNT','HEAVY','BOMBARDERO'][(window._ci-1)%7]), q.x, q.y, null); u.tx=u.x; u.ty=u.y; u.name=u.name||''; game.units.push(u);
          u._dir3d=c[3];
        });
        ${ten('denso') ? "cv.width=1920; cv.height=1080;" : ''}
      })();` : ''}
      requestAnimationFrame(loop);
      ${op('js','')}
      ${ten('efectos') ? `
      /* Dispara os efectos de lectura preto da cámara para poder velos:
         caducan en menos dun segundo, así que hai que ir renovándoos. */
      var _bt = 0;
      (function bombardeo(){
        /* Cada 26 frames, non cada un: disparando en continuo superpóñense
           unha ducia de fogonazos e a captura mente sobre a intensidade
           real, que é UN por explosión e apágase en cuartos de segundo. */
        if((_bt++ % 26) === 0){
          var cx = cam.x + cv.width/(2*camZoom), cy = cam.y + cv.height/(2*camZoom);
          efxOnda(cx - 150, cy - 60, true);
          efxOnda(cx + 90, cy + 40, false);
          efxSniper(cx + 200, cy - 90);
          efxSniper(cx + 1400, cy);            /* fóra de cámara: frecha no bordo */
        }
        for(var i = 0; i < 3 && i < game.units.length; i++){
          game.units[i]._curandoT = game.t;    /* cruz de reparación, continua */
        }
        requestAnimationFrame(bombardeo);
      })();` : ''}
    }catch(e){
      document.body.innerHTML = '<pre style="color:#ff6a5a;font:14px monospace;padding:20px">'
        + 'ERRO NA SONDA\\n' + (e && e.stack || e) + '</pre>';
    }
  }, 60);
});
</script>
` : '';

/* Hangar con datos: cun roster baleiro o panel de estado sae todo a cero
   e non se ve nada do que se está a facer. --sementar enche DATA cun
   escuadrón, unha baixa e unha reensamblaxe en curso. */
const FICHA = op('ficha', null);
const MONTAXE = ten('montaxe');
const CONSELLO = ten('consello');
const PANTALLA = op('pantalla', null);
const DATOS = op('datos', null);
const INTERLUDIO = op('interludio', null);
const ORDE = op('orde', null);
const CADERNO = ten('caderno');
const semente = (modo === 'hangar' && (ten('sementar') || FICHA || MONTAXE || CONSELLO || PANTALLA || INTERLUDIO || ORDE || CADERNO)) ? `
<script>
var MONTAXE = ${MONTAXE};
var CONSELLO = ${CONSELLO};
var PANTALLA = ${PANTALLA ? JSON.stringify(PANTALLA) : 'null'};
var DATOS = ${DATOS ? JSON.stringify(DATOS) : 'null'};
var INTERLUDIO = ${INTERLUDIO ? JSON.stringify(INTERLUDIO) : 'null'};
var ORDE = ${ORDE ? JSON.stringify(ORDE) : 'null'};
var CADERNO = ${ten('caderno') ? 'true' : 'false'};
var FICHA = ${FICHA ? JSON.stringify(FICHA) : 'null'};
window.addEventListener('load', function(){
  setTimeout(function(){
    try{
      var clases = ['GRUNT','HEAVY','ENGINEER','SNIPER','GRUNT','HEAVY','ENGINEER'];
      DATA.units = clases.map(function(cls, i){
        return {
          id: 'R-0' + (i+1), name: pickName(DATA, []), cls: cls,
          ops: i < 5 ? 2 + i : 0, kills: i, traits: [], events: [], medals: [],
          crossings: 0, recoveries: 0, criticalSurvivals: 0, captures: 0,
          personalidad: pickPersonalidad(cls), confianza: 50,
          renacido: i < 2 ? {opsLeft: 3} : null,
          folga: i === 6 ? {ops: 2, por: 'MARTELO'} : null,
          activity: {dist:0, shots:0, kills:0, dmgTaken:0, caps:0, veh:0}
        };
      });
      DATA.chatarra = 124;
      DATA.opCount = 13;
      /* (v1.02) A APERTURA, MARCADA COMO VISTA — coma na sonda de
         batalla, que xa o facía. Sen isto, capturar o hangar devolvía o
         laboratorio de ÓPTIMA a pantalla completa por riba de todo: o
         arranque cría que era unha instalación nova. Non había maneira
         de mirar o menú, que é onde están os botóns. */
      DATA.marcas = DATA.marcas || {}; DATA.marcas.primeiroNome = 0;
      /* --orde TIPO: a orde de traballo de antes de entrar. É unha
         pantalla á que non se chega sen xogar, así que sen isto non hai
         maneira de revisar como quedou o ton. */
      /* --caderno: a páxina do bautizo. É a pantalla máis importante
         da primeira misión e non se chega a ela sen xogala enteira. */
      if(typeof CADERNO !== 'undefined' && CADERNO){
        setTimeout(function(){
          pedirNomeCaderno({id:'R-09'}, {data: dataDoXogo(),
            texto: TXT('op1.eng')});
        }, 260);
      }
      if(typeof ORDE !== 'undefined' && ORDE){
        setTimeout(function(){
          opOrdeDeTraballo({id: 'captura-' + ORDE, planta: 'NAVE',
            obxectivo: ORDE === 'RESCATE'    ? {tipo:'RESCATE', n:3}
                     : ORDE === 'EXTRACCION' ? {tipo:'EXTRACCION', n:2}
                     : ORDE === 'DEFENSA'    ? {tipo:'DEFENSA', ata:240*60}
                     : {tipo:'SABOTAXE', n:3, onde:'NAVE'}}, function(){});
        }, 250);
      }
      /* Dúas unidades comparables para ver as marcas: unha normal e unha
         reensamblada con pezas alleas, coas súas habilidades cruzadas. */
      DATA.units[1].habilidades = {antimuro:true, cazapilotos:true};
      DATA.units[1].piezasDe = ['MARTELO','BIELA'];
      DATA.units[1].reconstruidoOp = 11;
      DATA.units[1].renacido = {opsLeft:3};
      DATA.units[2].desdeCero = true;
      /* --ficha abre a biografía dunha unidade, que é onde vai a lámina
         técnica da clase. Sen isto non hai xeito de capturala: a ficha
         só se abre premendo, e a captura non preme. */
      if(MONTAXE){
        /* Pezas no inventario e o diálogo de montaxe aberto, con algunhas
           escollidas: é a única maneira de capturar a vista previa, que
           só aparece cando hai algo escollido. */
        var _n = 0;
        DATA.piezas = [];
        [['CABEZA','SNIPER','CROMO'], ['CHASIS','GRUNT','FORXA'],
         ['BRAZO_DER','HEAVY','REMACHE'], ['BRAZO_ESQ','ENGINEER','LIMA'],
         ['PERNA_DER','HEAVY','EIXE'], ['PERNA_ESQ','GRUNT','BRIDA'],
         ['NUCLEO','BOMBARDERO','CHISPA']].forEach(function(t){
          DATA.piezas.push({ id:'p'+(_n++), tipo:t[0], deCls:t[1], deNome:t[2], act:120 });
        });
        setTimeout(function(){
          /* dentro do temporizador: a semente pon unha reensamblaxe en
             curso DESPOIS deste bloque, e con ela o diálogo non abre */
          DATA.reconstruccion = null;
          showMontaxe();
          setTimeout(function(){
            var sels = document.querySelectorAll('#bioBody select[data-slot]');
            sels.forEach(function(sel){ if(sel.options.length > 1) sel.selectedIndex = 1; });
            sels[0] && sels[0].dispatchEvent(new Event('change'));
          }, 120);
        }, 400);
      }
      /* RETOQUE LIBRE DO ESTADO, e vai antes de todas as bandeiras a
         mantenta: a semente deixa sempre a partida "chea" e a metade dos
         fallos só se ven no caso raro —un memorial sen mortos, un roster
         dunha unidade, un veterano de doce operacións—.

         Estivo un tempo DENTRO do bloque de --pantalla, e o resultado foi
         que --ficha --datos non facía nada: pedía a ficha dun veterano e
         saía a dun novato, sen aviso. Cada bandeira ten que poder
         combinarse coas outras ou non serve de nada. */
      if(DATOS){ try{ (new Function('DATA', DATOS))(DATA); }catch(e){ console.error('[--datos]', e); } }
      if(PANTALLA){
        /* Abre unha pantalla calquera polo seu nome, para comprobar que
           o seu fondo chega. Sen isto hai que inventar unha bandeira por
           pantalla e non se comproban nunca todas. */
        setTimeout(function(){
          /* DESPOIS de que a semente remate, non antes: se se limpa aquí
             arriba, o propio sementado volve a poñer o taller ocupado e
             pantallas como showMontaxe saen en silencio sen abrir nada. */
          DATA.reconstruccion = null;
          DATA.chatarra = Math.max(DATA.chatarra || 0, 400);
          DATA.piezas = [{id:'p1', tipo:'CABEZA', deCls:'HEAVY', deNome:'MARTELO', act:100},
                         {id:'p2', tipo:'BRAZO_DER', deCls:'SNIPER', deNome:'AGULLA', act:100}];
          DATA.iaArquivo = [{id:'R-09', name:'MARTELO', cls:'GRUNT', ops:9, activity:{}}];
          if(INTERLUDIO && typeof INTERLUDIOS !== 'undefined'){
            var _it = INTERLUDIOS.filter(function(x){ return x.id === INTERLUDIO; })[0];
            if(_it) interludioAmosar(_it, function(){});
            else document.title = 'SEN INTERLUDIO ' + INTERLUDIO;
            return;
          }
          var f = window[PANTALLA];
          if(typeof f === 'function'){ try{ f(0); }catch(e){ try{ f(); }catch(e2){} } }
          else {
            /* Se non hai función con ese nome, próbase como ID de botón:
               non todo o que abre algo é unha función chamable —o memorial
               é un div que preme un botón— e sen isto non se pode capturar
               precisamente o que o xogador ve ao premer. */
            var b = document.getElementById(PANTALLA);
            if(b) b.click(); else document.title = 'SEN ' + PANTALLA;
          }
        }, 500);
      }
      if(FICHA){
        var _u = DATA.units.find(function(x){ return x.cls === FICHA; }) || DATA.units[0];
        setTimeout(function(){ showBiography(_u); }, 400);
      }
      DATA.fallen = [TXT('deb.fallenLine', {id:'R-08', n:'MARTELO', ops:9, k:14,
        l:'a Ponte', op:13, reason: TXT('deb.restosPerdidos')})];
      DATA.reconstruccion = {rec: DATA.units[0], pezas: [], encargadaOp: 13, sinergia: null};
      ${lingua ? "setLang('" + lingua + "', {persist:false});" : ""}
      estadoRender();
      /* E o ROSTER, que non se repintaba: a semente enche DATA despois
         de que showHangar() xa pintase a lista, así que quedaba dicindo
         "roster baleiro" con sete unidades dentro. Hai que gardar antes
         de repintar porque showHangar empeza cun loadData(). */
      /* --consello deixa o estado no que ÓPTIMA explica as pezas: hai
         pezas no inventario, unha IA no arquivo e o taller libre. */
      if(CONSELLO){
        DATA.piezas = [{id:'p1', tipo:'CABEZA', deCls:'HEAVY', deNome:'MARTELO', act:100},
                       {id:'p2', tipo:'BRAZO_DER', deCls:'SNIPER', deNome:'CROMO', act:80}];
        DATA.iaArquivo = [{id:'R-09', name:'MARTELO', cls:'GRUNT', ops:9, activity:{}}];
        DATA.reconstruccion = null;
        DATA.units.forEach(function(u){ delete u.reconstruidoOp; });
      }
      saveData(DATA).then(function(){ showHangar(); });
    }catch(e){
      document.body.innerHTML = '<pre style="color:#ff6a5a;font:14px monospace;padding:20px">'
        + 'ERRO NA SEMENTE\\n' + (e && e.stack || e) + '</pre>';
    }
  }, 700);   /* despois de que showHangar() resolva o seu loadData */
});
</script>
` : '';

/* --dist captura o HTML ENSAMBLADO en vez do index de desenvolvemento.
   Existe porque xa fallou: engadíronse dous scripts ao index e non á
   lista do build, así que servido funcionaba e o ficheiro que se
   distribúe non. Comprobar só o index non demostra que o xogo funcione.
   A sonda vai ao lado do orixinal para que as rutas relativas (ui/,
   voces/) sigan resolvendo igual. */
const usarDist = ten('dist');
const orixe = usarDist ? path.join(I, 'dist', 'tuerca.html') : path.join(I, op('paxina','index.html'));
if(!fs.existsSync(orixe)) throw new Error('non existe ' + orixe + (usarDist ? ' — corre antes build.py' : ''));
const sonda = path.join(path.dirname(orixe), '_captura_tmp_'+process.pid+'.html');
let html = fs.readFileSync(orixe, 'utf8');

/* (v1.02) A PARTIDA HAI QUE PLANTALA ANTES DOS SCRIPTS DO XOGO.

   O resto da sonda inxéctase antes de </body>, que é despois deles, e
   para o hangar iso chega tarde: showHangar() chama a loadData(), e
   loadData le localStorage NO ACTO —non hai ningún await antes—, así
   que cando a sonda escribía a partida o xogo xa decidira que era unha
   instalación nova e xa sacara o laboratorio de ÓPTIMA a pantalla
   completa. Non había maneira de capturar o menú.

   Abonda cunha partida mínima: _lerRanura só esixe `units` e `opCount`,
   e migrate() enche o demais. A marca `primeiroNome` é a que lle di ao
   arranque que a apertura xa se viu. */
const previa = (modo === 'hangar') ? `<script>
try{ localStorage.setItem('tuerca-roster', JSON.stringify(
  {units: [], opCount: ${op('op', '13')}, marcas: {primeiroNome: 0},
   interludios: {vistos: ['firmware'], ultimaVoz: 'OPTIMA'}})); }catch(e){}
</script>
` : '';
if(previa){
  const primeiro = html.search(/<script\s+src="(?:js\/|voces\/)/);
  html = primeiro >= 0 ? html.slice(0, primeiro) + previa + html.slice(primeiro)
                       : previa + html;
}
html = html.replace('</body>', arranque + semente + '</body>');
fs.writeFileSync(sonda, html, 'utf8');

/* ---------- Disparo ----------
   --user-data-dir é OBRIGATORIO: sen el, se o navegador xa está aberto,
   o executable limítase a pasarlle o encargo á instancia existente e
   devolve o control ao instante. O proceso "remata" antes de cargar
   nada, e a sonda bórrase debaixo dos pés (ERR_FILE_NOT_FOUND). Cun
   perfil propio arranca unha instancia illada que si agarda. */
fs.mkdirSync(path.dirname(saida), { recursive: true });
const perfil = path.join(require('os').tmpdir(), 'tuerca-captura-' + process.pid);
try { fs.unlinkSync(saida); } catch (_) {}

try {
  execFileSync(navegador, [
    '--headless=new', '--mute-audio', '--no-sandbox',
    '--hide-scrollbars', '--user-data-dir=' + perfil,
    '--screenshot=' + saida,
    '--window-size=' + ancho + ',' + alto,
    '--virtual-time-budget=8000',
    'file:///' + sonda.replace(/\\/g, '/'),
  ], { stdio: 'ignore', timeout: 60000 });
} catch (e) {
  /* Chromium devolve códigos raros aínda cando a captura sae ben. */
}

/* O executable devolve o control ANTES de escribir o PNG, así que non
   vale con mirar se existe nada máis rematar: hai que agardar a que
   apareza e a que deixe de medrar. E a sonda non se pode borrar antes,
   ou o navegador atópaa xa borrada (ERR_FILE_NOT_FOUND). */
function agardarPolaSaida(ruta, msMax) {
  const dorme = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  const t0 = Date.now();
  let anterior = -1;
  while (Date.now() - t0 < msMax) {
    dorme(300);
    if (fs.existsSync(ruta)) {
      const tam = fs.statSync(ruta).size;
      if (tam > 0 && tam === anterior) return true;   /* tamaño estable */
      anterior = tam;
    }
  }
  return fs.existsSync(ruta);
}
const saiu = agardarPolaSaida(saida, 45000);

try { fs.unlinkSync(sonda); } catch (_) {}
try { fs.rmSync(perfil, { recursive: true, force: true }); } catch (_) {}

if (!saiu) { console.error('non se xerou a captura'); process.exit(1); }
console.log(`${saida}  (${Math.round(fs.statSync(saida).size / 1024)} KB)`);
