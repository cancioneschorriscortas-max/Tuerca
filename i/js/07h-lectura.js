/* ============================================================
   LECTURA — saber de golpe quen é quen, a velocidade de partida.
   · Todo VIVO leva aro do seu bando nos pés e, enriba, unha placa co
     distintivo da clase e a vida.
   · Un CAÍDO non leva nada diso: é chatarra tisnada no chan. Só os teus
     teñen un reloxo pequeno, porque eses pódense recuperar.
   Os teus distintivos son redondos e os inimigos cadrados: distínguense
   aínda que non se diferenzen ben o azul e o vermello.
   ============================================================ */
/* `baixa`: aire que deixa cada clase por riba da cabeza no seu cadro */
const LECT = {baixa:{GRUNT:9, ENGINEER:9, SNIPER:7, BOMBARDERO:7, HEAVY:4}, cor:['#3f7fd6', '#d8432f', '#7d7a72'], ic:new Map()};
/* debuxos en branco, en coordenadas de -1 a 1 */
const LECT_DEBUXO = {
  /* dous galóns: a tropa */
  GRUNT(c){ c.lineWidth = .30; c.lineJoin = 'miter'; for(const y of [-.12, .42]){ c.beginPath(); c.moveTo(-.55, y+.14); c.lineTo(0, y-.36); c.lineTo(.55, y+.14); c.stroke(); } },
  /* escudo: o que aguanta */
  HEAVY(c){ c.beginPath(); c.moveTo(-.55, -.52); c.lineTo(.55, -.52); c.lineTo(.55, .06); c.quadraticCurveTo(.5, .46, 0, .72); c.quadraticCurveTo(-.5, .46, -.55, .06); c.closePath(); c.fill(); },
  /* chave inglesa */
  ENGINEER(c){ c.save(); c.rotate(.72); c.fillRect(-.15, -.28, .30, .95); c.beginPath(); c.arc(0, -.36, .42, -1.05, Math.PI+1.05); c.lineTo(-.14, -.40); c.lineTo(.14, -.40); c.closePath(); c.fill(); c.restore(); },
  /* mira */
  SNIPER(c){ c.lineWidth = .17; c.beginPath(); c.arc(0, 0, .42, 0, 7); c.stroke(); for(const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ c.beginPath(); c.moveTo(x*.26, y*.26); c.lineTo(x*.74, y*.74); c.stroke(); } },
  /* o que non é robot: tanque, torreta e muro */
  TANQUE(c){ c.fillRect(-.66, .02, 1.32, .30); c.beginPath(); c.arc(-.46, .36, .20, 0, 7); c.arc(0, .36, .20, 0, 7); c.arc(.46, .36, .20, 0, 7); c.fill(); c.fillRect(-.36, -.34, .56, .40); c.fillRect(.10, -.24, .62, .15); },
  TORRETA(c){ c.beginPath(); c.moveTo(-.50, .62); c.lineTo(-.22, .06); c.lineTo(.22, .06); c.lineTo(.50, .62); c.closePath(); c.fill(); c.fillRect(-.42, -.44, .56, .44); c.fillRect(.08, -.40, .62, .13); c.fillRect(.08, -.18, .62, .13); },
  MURO(c){ for(const [x, y, w] of [[-.62, -.46, .58], [.04, -.46, .58], [-.62, -.12, .26], [-.28, -.12, .56], [.36, -.12, .26], [-.62, .22, .58], [.04, .22, .58]]) c.fillRect(x, y, w, .26); },
  /* bomba coa mecha acesa */
  BOMBARDERO(c){ c.beginPath(); c.arc(-.10, .16, .47, 0, 7); c.fill(); c.lineWidth = .17; c.beginPath(); c.moveTo(.18, -.20); c.quadraticCurveTo(.32, -.58, .58, -.46); c.stroke(); c.fillStyle = '#ffc23d'; c.beginPath(); c.arc(.62, -.46, .17, 0, 7); c.fill(); },
};
function lectDistintivo(cls, eq){
  const k = cls+eq; let l = LECT.ic.get(k); if(l) return l;
  const f = LECT_DEBUXO[cls]; if(!f || typeof document === 'undefined') return null;
  l = document.createElement('canvas'); l.width = l.height = 72; const c = l.getContext('2d'); if(!c) return null;
  c.translate(36, 36); c.scale(36, 36);
  const forma = r => { c.beginPath(); if(eq === 1){ c.rect(-r*.90, -r*.90, r*1.8, r*1.8); } else c.arc(0, 0, r, 0, 7); c.fill(); };
  c.fillStyle = TINTA; forma(.98); c.fillStyle = LECT.cor[eq] || LECT.cor[2]; forma(.80);
  c.scale(.86, .86); c.fillStyle = c.strokeStyle = '#fff8e6'; f(c);
  LECT.ic.set(k, l); return l;
}
/* tamaño case constante na pantalla: ao achegar a cámara medra menos ca o mundo */
const lectK = () => 1/Math.pow(camZoom || 1, .6);
/* aro de bando: vai no chan, antes ca o robot */
function lectAro(ctx, u){
  if(!hdT()) return false; const cor = LECT.cor[u.team] || LECT.cor[2], r = (u.cls === 'HEAVY' ? 14 : 11.5)*PROBA.robot, y = u.y+7;
  ctx.save(); ctx.globalAlpha = .34; ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(u.x, y, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  for(const [g, c] of u.sel ? [[4.6, TINTA], [2.6, '#fff0c0']] : [[3, TINTA], [1.5, cor]]){ ctx.lineWidth = g; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(u.x, y, r, 0, 7); ctx.stroke(); }
  ctx.restore(); return true;
}
/* placa: distintivo e vida xuntos, por riba da cabeza. Devolve canto ocupa, para que o nome suba */
function lectPlaca(ctx, u, cima){
  const im = hdT() && lectDistintivo(u.cls, u.team); if(!im) return 0;
  const k = lectK(), d = 17*k, w = 17*k, h = 3.2*k, bx0 = (LECT.baixa[u.cls] || 0)*PROBA.robot, x = u.x-(d+w)/2, y = cima-d*.5+bx0, f = Math.max(0, u.hp/u.max);
  hdTarde(() => { const bx = x+d-1.5*k, by = y-h/2; ctx.fillStyle = TINTA; ctx.fillRect(bx-1, by-1.3*k, w+2.3*k, h+2.6*k); ctx.fillStyle = '#3b352d'; ctx.fillRect(bx, by, w+1.2*k, h); ctx.fillStyle = hdVida(f); ctx.fillRect(bx, by, (w+1.2*k)*f, h);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(im, x, y-d/2, d, d); });
  if(typeof habInsignia === 'function') habInsignia(ctx, u, x+d+w+4.5*k, y, k);
  return d+1-bx0;
}
/* CAÍDO: marca de recuperación. Só dos teus, pequena e apagada: é un aviso, non unha unidade */
function lectCaido(ctx, r){
  if(!hdT()) return false; if(r.escenario || !r.unit || r.unit.team !== PT) return true;
  const k = lectK(), x = r.x, y = r.y-19, R = 4.6*k, p = Math.max(0, Math.min(1, r.timer/(90*60))), cor = r.secured ? '#ffd24a' : p > .35 ? '#b9a582' : p > .15 ? '#e08040' : '#ff5340';
  hdTarde(() => { ctx.save(); ctx.fillStyle = TINTA; ctx.beginPath(); ctx.arc(x, y, R+1.2*k, 0, 7); ctx.fill(); ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R, -Math.PI/2, -Math.PI/2+Math.PI*2*(r.secured ? 1 : p)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = TINTA; ctx.lineWidth = 1.5*k; ctx.beginPath(); const q = R*.45; if(r.secured){ ctx.moveTo(x-q, y); ctx.lineTo(x-q*.2, y+q*.8); ctx.lineTo(x+q*1.1, y-q*.8); } else { ctx.moveTo(x-q, y-q); ctx.lineTo(x+q, y+q); ctx.moveTo(x+q, y-q); ctx.lineTo(x-q, y+q); } ctx.stroke(); ctx.restore();
    hdRotulo(ctx, r.unit.name, x, y-R-3*k, 6*k, r.secured ? '#ffd24a' : '#b3a48e'); });
  return true;
}

/* ---------- MINIMAPA ---------- un plano, non unha foto: a foto do terreo a ese
   tamaño era ruído e, ao empezar, aínda estaba a medio encher. Sae enteiro dende
   o primeiro fotograma porque se debuxa coas teselas. */
function lectPlano(){
  const gr = typeof TERRAIN_GRID !== 'undefined' && TERRAIN_GRID; if(!gr || !hdT() || typeof document === 'undefined') return null;
  if(LECT.gr === gr && LECT.np === HD.props.length) return LECT.plano;
  LECT.gr = gr; LECT.np = HD.props.length; const l = LECT.plano = document.createElement('canvas'), S = 6; l.width = COLS*S; l.height = ROWS*S; const c = l.getContext('2d');
  const den = (window._bioma || 'VERDE') === 'INTERIOR', cor = den ? {[T.GRASS]:'#26231f', [T.DIRT]:'#7a7264', [T.WATER]:'#101013', [T.ROAD]:'#8b8374', [T.BRIDGE]:'#6d6a62', [T.RUBBLE]:'#7a7264'} : {[T.GRASS]:'#7b783f', [T.DIRT]:'#86664a', [T.WATER]:'#2c7189', [T.ROAD]:'#696560', [T.BRIDGE]:'#b07c42', [T.RUBBLE]:'#77706a'};
  for(let y = 0; y < ROWS; y++) for(let x = 0; x < COLS; x++){ c.fillStyle = cor[gr[y][x]] || cor[T.GRASS]; c.fillRect(x*S, y*S, S, S); }
  /* só o que estorba o paso: árbores grandes e construcións */
  if(!den) for(const p of HD.props){ const k = typeof OB_RAIO !== 'undefined' && OB_RAIO[p.n]; if(!k) continue; const q = S/TILE_SIZE; c.fillStyle = k.length ? '#4a453a' : p.n.startsWith('arbore') ? '#56602f' : '#625c46'; c.beginPath(); c.ellipse(p.x*q, p.y*q, (k.length ? k[0] : 8)*q, (k.length ? k[1] : 6)*q, 0, 0, 7); c.fill(); }
  return l;
}
/* se o mapa enteiro xa está na pantalla, o minimapa só tapa unha esquina */
const lectSobra = () => hdT() && cv.width/camZoom >= W-1 && cv.height/camZoom >= H-1;

/* os mesmos distintivos nos botóns de fabricar: é onde se aprenden */
if(typeof addEventListener === 'function') addEventListener('load', () => { try{ [['p0', 'GRUNT'], ['p1', 'HEAVY'], ['p2', 'ENGINEER'], ['p3', 'SNIPER'], ['p4', 'TANQUE'], ['p5', 'BOMBARDERO'], ['p6', 'TORRETA'], ['pMuro', 'MURO']].forEach(([id, c]) => { const b = document.getElementById(id), l = b && lectDistintivo(c, 0); if(!l || !l.toDataURL) return; b.style.backgroundImage = `url(${new URL(l.toDataURL(), document.baseURI).href})`; b.style.backgroundRepeat = 'no-repeat'; b.style.backgroundPosition = '7px center'; b.style.backgroundSize = '20px 20px'; b.style.paddingLeft = '33px'; }); }catch(e){ console.warn('[lectura]', e.message); } });
