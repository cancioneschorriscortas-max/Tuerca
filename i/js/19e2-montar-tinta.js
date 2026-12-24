/* ============================================================
   ROBOTS FEITOS DE ANACOS, EN TINTA.

   Un robot reconstruído leva pezas doutros. Aquí móntase UNHA VEZ, cos
   104 cadros nun lenzo propio, e a partir de aí debúxase polo mesmo
   camiño ca os de fábrica: a mesma sombra, o mesmo tapado, o mesmo custo.

     19d2-pezas-tinta.js   os datos: onde vai cada peza e como se move
     ui/hd/z_CLASE_n.webp  as pezas; só se baixan as que fan falla

   O chasis manda onde van o pescozo, os ombreiros e a cadeira. A arma vai
   co brazo dereito. Se as dúas pernas non miden igual, o corpo queda á
   altura da longa e a curta leva un pistón.
   Mentres as imaxes non chegan, píntase o robot da súa clase.
   ============================================================ */
const MT = { im: {}, feitos: new Map(), max: 16, agarda: null };
const MT_SLOTS = ['CHASIS', 'CABEZA', 'BRAZO_DER', 'BRAZO_ESQ', 'PERNA_DER', 'PERNA_ESQ'];

const mtClave = (m, eq) => 'M:' + MT_SLOTS.map(s => m[s]).join('/') + '|' + eq;
const mtPuro = m => MT_SLOTS.every(s => m[s] === m.CHASIS);

function mtImaxe(cls, eq){
  const n = cls + '_' + eq; let i = MT.im[n];
  if(!i){
    i = MT.im[n] = { im: new Image(), ok: false };
    /* decodificar antes de dalas por boas: se non, págao o primeiro fotograma que as usa */
    const xa = () => { i.ok = true; if(MT.agarda) MT.agarda(); };
    i.im.onload = () => (i.im.decode ? i.im.decode().then(xa, xa) : xa());
    i.im.onerror = () => { console.warn('[pezas] falta', n); };
    i.im.src = `ui/hd/z_${n}.webp`;
  }
  return i;
}

/* un punto do marco (orixe + tres eixos) visto pola cámara: [x, y, preto], en unidades */
function mtVe(M, v, alto){
  const r = [0, 0, 0], h = [0, PEZAS_TINTA.cos, PEZAS_TINTA.sen];
  for(let i = 0; i < 3; i++) r[i] = M[0][i] + M[1][i]*v[0] + M[2][i]*v[1] + M[3][i]*v[2] + alto*h[i];
  return r;
}

/* Que vai onde nun cadro, de atrás para diante. En píxeles do atlas, coa orixe no chan. */
function mtCapas(m, n){
  const P = PEZAS_TINTA, U = P.u, ch = P.cls[m.CHASIS], F = P.corpo[n], R = P.raiz[+P.cad[n][0]], out = [];
  const alto = Math.max(P.cls[m.PERNA_DER].hz, P.cls[m.PERNA_ESQ].hz);
  const pon = (capa, cls, anc, z, p) => { const q = P.cls[cls], f = q.fr[capa][n], a = q.an[f[0]]; out.push({ capa, cls, a, x: p[0]*U + f[1], y: -p[1]*U + f[2], z }); };
  const doCorpo = (capa, cls, anc) => { const c = P.cls[cls].cen[capa]; pon(capa, cls, anc, mtVe(F, [anc[0]+c[0], anc[1]+c[1], anc[2]+c[2]], alto)[2], mtVe(F, anc, alto)); };
  doCorpo('TORSO', m.CHASIS, [0, 0, 0]); doCorpo('MOCHILA', m.CHASIS, [0, 0, 0]); doCorpo('CABEZA', m.CABEZA, ch.colo);
  for(const [s, l, b, k] of [[1, 'D', m.BRAZO_DER, m.PERNA_DER], [-1, 'E', m.BRAZO_ESQ, m.PERNA_ESQ]]){
    const om = [s*(ch.tx + P.cls[b].ax), .02, ch.oz]; doCorpo('BRAZO_' + l, b, om); if(s > 0) doCorpo('ARMA', b, om);
    const q = P.cls[k], cad = [s*Math.max(ch.hx, q.pe + .03), 0, 0], p = mtVe(R, cad, q.hz); pon('PERNA_' + l, k, cad, p[2] - 99, p);
    if(alto - q.hz > .05){ const c = mtVe(R, cad, alto); out[out.length-1].piston = [p[0]*U, -p[1]*U, c[0]*U, -c[1]*U]; }
  }
  return out.sort((a, b) => a.z - b.z);
}

function mtPiston(c, p){
  for(const [an, cor] of [[13, '#0d0a0c'], [8, '#4b4e58'], [3, '#8b8d95']]){ c.lineWidth = an; c.strokeStyle = cor; c.lineCap = 'butt'; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.stroke(); }
  const n = Math.max(1, Math.round(Math.hypot(p[2]-p[0], p[3]-p[1]) / 7)); c.lineWidth = 2; c.strokeStyle = '#0d0a0c';
  for(let i = 1; i < n; i++){ const t = i/n, x = p[0]+(p[2]-p[0])*t, y = p[1]+(p[3]-p[1])*t; c.beginPath(); c.moveTo(x-6, y+1.5); c.lineTo(x+6, y-1.5); c.stroke(); }
}

/* Devolve o atlas do robot (o mesmo formato ca os de clase) ou null se aínda non hai con que */
function mtAtlas(m, eq){
  const clave = mtClave(m, eq), xa = MT.feitos.get(clave);
  if(xa){ xa.uso = performance.now(); return xa; }
  let ok = true; for(const c of new Set(MT_SLOTS.map(s => m[s]))){ if(!PEZAS_TINTA.cls[c]) return null; if(!mtImaxe(c, eq).ok) ok = false; }
  if(!ok) return null;
  const N = PEZAS_TINTA.cad.length, cad = [], W = 2048; let x = 0, y = 0, h = 0;
  for(let n = 0; n < N; n++){
    const L = mtCapas(m, n); let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for(const q of L){ q.x = Math.round(q.x); q.y = Math.round(q.y); a = Math.min(a, q.x); b = Math.min(b, q.y); c = Math.max(c, q.x+q.a[2]); d = Math.max(d, q.y+q.a[3]); }
    a &= ~1; b &= ~1; cad.push({ L, a, b, w: (c-a+1) & ~1, h: (d-b+1) & ~1 });
  }
  const fr = []; for(const i of cad.map((_, i) => i).sort((i, j) => cad[j].h - cad[i].h)){ const q = cad[i]; if(x + q.w + 2 > W){ x = 0; y += h + 2; h = 0; } fr[i] = [x, y, q.w, q.h, q.a, q.b]; x += q.w + 2; h = Math.max(h, q.h); }
  const im = document.createElement('canvas'); im.width = W; im.height = (y + h + 1) & ~1; const c = im.getContext('2d');
  cad.forEach((q, i) => { c.save(); c.translate(fr[i][0] - q.a, fr[i][1] - q.b); for(const l of q.L){ if(l.piston) mtPiston(c, l.piston); } for(const l of q.L) c.drawImage(mtImaxe(l.cls, eq).im, l.a[0], l.a[1], l.a[2], l.a[3], l.x, l.y, l.a[2], l.a[3]); c.restore(); });
  /* os 136 cadros do banco de clases. Reparar: o soplete segue aceso; calquera outra arma, a golpes */
  const en = {}; PEZAS_TINTA.cad.forEach((s, i) => { en[s] = i; }); const mapa = [], cat = [0, 1, 2, 3];
  for(let d = 0; d < 8; d++) for(const f of cat) mapa.push(en[`${d}/ANDAR/${f}`]);
  for(let d = 0; d < 8; d++) mapa.push(en[`${d}/REPOUSO/0`]);
  for(let d = 0; d < 8; d++) for(const f of cat) mapa.push(en[`${d}/DISPARAR/${f}`]);
  for(let d = 0; d < 8; d++) for(const f of cat) mapa.push(en[m.BRAZO_DER === 'ENGINEER' ? `${d}/DISPARAR/${f}` : f % 2 ? `${d}/DISPARAR/3` : `${d}/REPOUSO/0`]);
  for(let d = 0; d < 8; d++) for(const f of cat) mapa.push(en[`${d}/IMPACTO/${f}`]);
  const q = fr[mapa[32]], k = PEZAS_TINTA.k, r = { im, fr, mapa, k, ch: Math.round(-q[5]/k) + 4, cw: Math.min(40, Math.round(Math.max(-q[4], q[4]+q[2])*2/k)), uso: performance.now() };
  if(MT.feitos.size >= MT.max){ const v = [...MT.feitos].sort((a, b) => a[1].uso - b[1].uso)[0]; MT.feitos.delete(v[0]); delete SPR3D.imx[v[0]]; if(typeof HD !== 'undefined' && HD.sil) HD.sil.delete(v[1].im); v[1].im.width = 0; }
  MT.feitos.set(clave, r); SPR3D.imx[clave] = r; return r;
}

/* ---- as portas que xa usaba o xogo ---- */
const _mon3dVello = mon3dDebuxar;
mon3dDebuxar = function(ctx, m, equipo, x, y, estado, dir, fase){
  if(typeof PEZAS_TINTA === 'undefined') return _mon3dVello(ctx, m, equipo, x, y, estado, dir, fase);
  if(mtPuro(m)) return false;                               /* todo da mesma clase: vale o de fábrica */
  const a = mtAtlas(m, equipo); if(!a) return false;
  m._alto = a.ch; m._ancho = a.cw;
  return spr3dDebuxar(ctx, mtClave(m, equipo).split('|')[0], equipo, x, y, estado, dir, fase);
};

/* A vista previa do taller: o robot escollido, dando voltas e andando. */
mon3dVista = function(cv, m, equipo){
  if(!cv || typeof PEZAS_TINTA === 'undefined') return false;
  cv.width = 340; cv.height = 250; cv.style.imageRendering = 'auto'; clearInterval(MT.xira);
  const c = cv.getContext('2d'), cls = 'V:' ; let t = 0;
  const pinta = () => {
    if(!cv.isConnected || cv._mt !== m){ clearInterval(MT.xira); return; }
    const a = mtPuro(m) ? SPR3D.imx[m.CHASIS + '|' + equipo] : mtAtlas(m, equipo); c.clearRect(0, 0, cv.width, cv.height); if(!a || !a.fr) return;
    const d = (t / 8 | 0) % 8, f = a.fr[a.mapa[d*4 + (t % 4)]], z = 1.25;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(170, 206, 62, 24, 0, 0, 7); c.fill();
    c.drawImage(a.im, f[0], f[1], f[2], f[3], 170 + f[4]*z, 206 + f[5]*z, f[2]*z, f[3]*z);
  };
  cv._mt = m; MT.agarda = pinta; MT.xira = setInterval(() => { t++; pinta(); }, 150); setTimeout(pinta, 0); return true;
};

/* Montar un robot custa uns milisegundos: faise no hangar, un a un e co xogador lendo, non en plena batalla. */
function mtPrepara(units){
  const cola = (units || []).filter(u => u && u.montaxe).map(u => mon3dDeMontaxe(u.montaxe, u.cls)).filter(m => !mtPuro(m)).slice(0, MT.max);
  let voltas = 0;
  const vai = () => { if(!cola.length || ++voltas > 200) return; if(mtAtlas(cola[0], typeof PT === 'undefined' ? 0 : PT)) cola.shift(); setTimeout(vai, 60); };
  vai();
}
if(typeof showHangar === 'function'){ const _hangarMT = showHangar; showHangar = async function(){ const r = await _hangarMT.apply(this, arguments); mtPrepara(DATA.units); return r; }; }
