/* ============================================================
   NITIDEZ — o lenzo mide por dentro os píxeles que ocupa de verdade
   na pantalla, pero todo o xogo segue contando en píxeles LÓXICOS
   (cv.width = 1280 como máximo): vese o mesmo anaco de mapa, o rato e o
   minimapa non cambian, e só hai máis detalle. Tope de 2,1 Mpx: a
   partir de aí custa e xa non se nota.
   ============================================================ */
(function(){
  if(typeof HTMLCanvasElement === 'undefined' || typeof ResizeObserver === 'undefined' || typeof cv === 'undefined' || !cv) return;
  const P = HTMLCanvasElement.prototype, dw = Object.getOwnPropertyDescriptor(P, 'width'), dh = Object.getOwnPropertyDescriptor(P, 'height');
  if(!dw || !dh || !dw.set) return;
  let lw = dw.get.call(cv), lh = dh.get.call(cv), D = 1;
  const mide = () => { const c = cv.clientWidth; if(!c) return D; return Math.max(1, Math.min(2.5, c*(window.devicePixelRatio || 1)/lw, Math.sqrt(2.1e6/(lw*lh)))); };
  const pon = () => { D = mide(); dw.set.call(cv, Math.round(lw*D)); dh.set.call(cv, Math.round(lh*D)); ctx.setTransform(D, 0, 0, D, 0, 0); };
  Object.defineProperty(cv, 'width',  {configurable:true, get:() => lw, set:v => { lw = v; pon(); }});
  Object.defineProperty(cv, 'height', {configurable:true, get:() => lh, set:v => { lh = v; pon(); }});
  /* só cando cambia de verdade: poñer o tamaño borra o lenzo */
  const mira = () => { if(cv.clientWidth && Math.abs(mide()-D) > .04) pon(); };
  new ResizeObserver(mira).observe(cv); addEventListener('resize', mira); mira();
})();

/* ============================================================
   RETRATOS EN TINTA — os mesmos modelos do campo, de preto. Unha tira por
   clase e bando con seis caras. A cara escóllea expressionFor, coma
   sempre; se a tira non chegou aínda, sae o retrato vello e repíntase.
   ============================================================ */
const HR = {im:{}, cara:{normal:0, determinado:1, asustado:2, veterano:3, orgulloso:4, muerto:5}, fondo:['#2c4468', '#6b2e26', '#4c4a45']};
function hdTira(cls, eq, xa){
  const k = cls+'_'+eq; let r = HR.im[k];
  if(!r){ r = HR.im[k] = {im:new Image(), lista:false, espera:[]}; r.im.onload = () => { r.lista = true; const l = r.espera; r.espera = []; for(const f of l) f(); }; r.im.src = 'ui/hd/r_'+k+'.webp'; }
  if(!r.lista && xa) r.espera.push(xa); return r;
}
const _retratoVello = drawPortrait;
drawPortrait = function(canvas, u, opts = {}){
  const eq = u.team === 1 ? 1 : u.team === 2 ? 2 : 0;
  if(typeof BANCO3D === 'undefined' || !/^(GRUNT|HEAVY|ENGINEER|SNIPER|BOMBARDERO)$/.test(u.cls)) return _retratoVello(canvas, u, opts);
  const r = hdTira(u.cls, eq, canvas.isConnected ? () => { if(canvas.isConnected){ drawPortrait(canvas, u, opts); if(canvas.id !== 'estReconRetrato') drawCicatrices(canvas, u); } } : null);
  if(!r.lista) return _retratoVello(canvas, u, opts);
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, i = HR.cara[opts.expression || expressionFor(u, opts)] || 0;
  c.save(); c.fillStyle = HR.fondo[eq]; c.fillRect(0, 0, W, H);
  /* raios de tebeo detrás da cabeza; nun aviso, vermellos */
  c.fillStyle = opts.interrupted ? 'rgba(255,90,60,.30)' : 'rgba(255,240,205,.10)';
  for(let k = 0; k < 12; k++){ const a = k*Math.PI/6+.13; c.beginPath(); c.moveTo(W*.5, H*.52); c.lineTo(W*.5+Math.cos(a)*W*1.4, H*.52+Math.sin(a)*W*1.4); c.lineTo(W*.5+Math.cos(a+.26)*W*1.4, H*.52+Math.sin(a+.26)*W*1.4); c.fill(); }
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  const L = Math.max(W, H)*1.02; c.drawImage(r.im, i*240, 0, 240, 240, (W-L)/2, H-L*.985, L, L);
  c.strokeStyle = TINTA; c.lineWidth = Math.max(3, W*.04); c.strokeRect(0, 0, W, H); c.restore();
};
if(typeof addEventListener === 'function') addEventListener('load', () => setTimeout(() => { if(typeof Image !== 'undefined') for(const c of ['GRUNT', 'HEAVY', 'ENGINEER', 'SNIPER', 'BOMBARDERO']) hdTira(c, 0); }, 1200));
