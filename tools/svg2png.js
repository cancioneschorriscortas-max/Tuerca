#!/usr/bin/env node
/* ============================================================
   SVG → PNG — para poder MIRAR o que xerou a ferramenta.

   Existe por unha razón concreta: `ygg render` de Yggdrasil Forge
   escribe un SVG, e un axente que non pode ver o seu propio SVG non
   pode criticalo. Sen isto o ciclo remata en "validou, logo está ben",
   que é xusto o erro que este proxecto leva evitando desde o principio.

   Mesmo motor que tools/captura.js: o Chrome/Edge que xa está
   instalado, en modo sen cabeceira. Cero dependencias.

   Uso:
     node tools/svg2png.js entrada.svg [saida.png] [--ancho N] [--alto N]
     node tools/svg2png.js entrada.svg --fondo "#0c0c0a"

   O SVG méteselle nunha páxina cun fondo declarado, porque un SVG
   transparente sobre o branco por defecto do navegador fai ilexible
   calquera árbore de tema escuro — e daría unha crítica falsa.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const argv = process.argv.slice(2);
const op = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const libres = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));

const entrada = path.resolve(libres[0] || '');
if (!entrada || !fs.existsSync(entrada)) {
  console.error('uso: node tools/svg2png.js entrada.svg [saida.png] [--ancho N] [--alto N] [--fondo cor]');
  process.exit(2);
}
const saida = path.resolve(libres[1] || entrada.replace(/\.svg$/i, '.png'));
const fondo = op('fondo', '#0c0c0a');

/* O tamaño sae do propio SVG se non se pide outro: así non se recorta
   nin se deixa medio lenzo baleiro. */
const svg = fs.readFileSync(entrada, 'utf8');
const mw = svg.match(/\bwidth="(\d+(?:\.\d+)?)"/);
const mh = svg.match(/\bheight="(\d+(?:\.\d+)?)"/);
const mvb = svg.match(/viewBox="([-\d.]+)\s+([-\d.]+)\s+([\d.]+)\s+([\d.]+)"/);
const ancho = parseInt(op('ancho', Math.ceil(mw ? +mw[1] : (mvb ? +mvb[3] : 1600))), 10);
const alto = parseInt(op('alto', Math.ceil(mh ? +mh[1] : (mvb ? +mvb[4] : 1000))), 10);

function atoparNavegador() {
  const c = [
    process.env.PROGRAMFILES + '\\Google\\Chrome\\Application\\chrome.exe',
    process.env['PROGRAMFILES(X86)'] + '\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe',
    process.env.PROGRAMFILES + '\\Microsoft\\Edge\\Application\\msedge.exe',
    process.env['PROGRAMFILES(X86)'] + '\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const x of c) if (x && fs.existsSync(x)) return x;
  throw new Error('non atopei Chrome nin Edge; pasa a ruta en CAPTURA_NAVEGADOR');
}
const navegador = process.env.CAPTURA_NAVEGADOR || atoparNavegador();

const sonda = path.join(os.tmpdir(), 'svg2png-' + process.pid + '.html');
fs.writeFileSync(sonda,
  `<!doctype html><meta charset="utf-8">
   <style>html,body{margin:0;padding:0;background:${fondo};}
          svg{display:block;width:${ancho}px;height:${alto}px;}</style>
   ${svg}`, 'utf8');

const perfil = path.join(os.tmpdir(), 'svg2png-perfil-' + process.pid);
try { fs.unlinkSync(saida); } catch (_) {}
try {
  execFileSync(navegador, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--user-data-dir=' + perfil,
    '--screenshot=' + saida,
    '--window-size=' + ancho + ',' + alto,
    '--virtual-time-budget=4000',
    'file:///' + sonda.replace(/\\/g, '/'),
  ], { stdio: 'ignore', timeout: 60000 });
} catch (_) { /* Chromium devolve códigos raros aínda saíndo ben */ }

/* Devolve o control antes de escribir o ficheiro: hai que agardar a que
   apareza E a que deixe de medrar. */
const ata = Date.now() + 20000;
let tam = -1;
while (Date.now() < ata) {
  try {
    const s = fs.statSync(saida);
    if (s.size > 0 && s.size === tam) break;
    tam = s.size;
  } catch (_) { /* aínda non existe */ }
  execFileSync(process.execPath, ['-e', 'setTimeout(()=>{},250)']);
}
try { fs.unlinkSync(sonda); } catch (_) {}
try { fs.rmSync(perfil, { recursive: true, force: true }); } catch (_) {}

if (!fs.existsSync(saida)) { console.error('non se escribiu ' + saida); process.exit(1); }
console.log(saida + '  (' + Math.round(fs.statSync(saida).size / 1024) + ' KB, ' + ancho + 'x' + alto + ')');
