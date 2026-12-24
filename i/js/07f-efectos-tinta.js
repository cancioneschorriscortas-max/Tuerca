/* ============================================================
   EFECTOS EN TINTA — barras, trazos, explosións e marcas.
   Só debuxo: nin danos, nin tempos, nin alcances. Cada función devolve
   false se a arte nova non está lista, e entón píntase o de sempre.
   ============================================================ */
const TINTA = '#14110f';
const hdT = () => typeof hdSi === 'function' && (hdSi() || (typeof hdDentro === 'function' && hdDentro()));
/* O PASE TARDÍO. Cando algo queda detrás dun edificio, o edificio vólvese
   pintar por riba (hdTapar) e levaba por diante os rótulos e as barras, que
   son lectura e non mundo. Gárdanse aquí e sóltanse ao final. */
let _hdTarde = [];
function hdTarde(f){ if(hdT()) _hdTarde.push(f); else f(); }
function hdSoltar(){ const l = _hdTarde; _hdTarde = []; for(const f of l) f(); }

/* ---------- BARRAS ---------- */
function hdBarra(ctx, x, y, w, h, frac, cor){
  if(!hdT()) return false; frac = Math.max(0, Math.min(1, frac));
  hdTarde(() => { ctx.fillStyle = TINTA; ctx.fillRect(x-1.2, y-1.2, w+2.4, h+2.4);
    ctx.fillStyle = '#3b352d'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = cor; ctx.fillRect(x, y, w*frac, h);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, y, w*frac, h*.36); });
  return true;
}
const hdVida = f => f > .5 ? '#8fc25a' : f > .25 ? '#f0b13a' : '#e0503a';
const hdBando = t => t === 0 ? '#5b9bea' : t === 1 ? '#e8604a' : '#c9c2b2';

/* ---------- TRAZOS ---------- unha bala de tinta que percorre o camiño, e a estrela na boca do canón */
function hdEstrela(ctx, x, y, r, n, xiro, dentro){ ctx.beginPath(); for(let i = 0; i < n*2; i++){ const a = xiro + i*Math.PI/n, q = i%2 ? r*dentro : r; ctx.lineTo(x+Math.cos(a)*q, y+Math.sin(a)*q); } ctx.closePath(); }
function hdTrazo(ctx, t){
  if(!hdT()) return false;
  const dx = t.x2-t.x1, dy = t.y2-t.y1, L = Math.hypot(dx, dy) || 1, ux = dx/L, uy = dy/L;
  if(t._t0 === undefined) t._t0 = Math.max(t.t, 6);
  const p = 1 - Math.max(0, t.t)/t._t0, boca = Math.min(15, L*.3);
  const bx = t.x1+ux*boca, by = t.y1+uy*boca-3, ex = t.x2-bx, ey = t.y2-by;
  const c = Math.min(1, .25+p*1.1), k = Math.max(0, c-Math.min(.55, 60/L));        /* cabeza e cola */
  const hx = bx+ex*c, hy = by+ey*c, kx = bx+ex*k, ky = by+ey*k, nx = -uy, ny = ux;
  ctx.save();
  for(const [g, cor] of [[2.5, TINTA], [1.35, t.team === 0 ? '#a9d4ff' : t.team === 1 ? '#ffb48a' : '#efe6d0']]){
    ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(hx+nx*g, hy+ny*g); ctx.lineTo(hx+ux*g*1.8, hy+uy*g*1.8); ctx.lineTo(hx-nx*g, hy-ny*g); ctx.closePath(); ctx.fill(); }
  if(p < .5){ const x = (t.x1*7+t.y2*3)%3, r = 8*(1-p*.8);
    hdTarde(() => { hdEstrela(ctx, bx, by, r+1.6, 6, x, .5); ctx.fillStyle = TINTA; ctx.fill(); hdEstrela(ctx, bx, by, r, 6, x, .5); ctx.fillStyle = '#ffb02e'; ctx.fill(); hdEstrela(ctx, bx, by, r*.55, 6, x, .6); ctx.fillStyle = '#fff3c4'; ctx.fill(); }); }
  ctx.restore(); return true;
}

/* ---------- PARTÍCULAS ---------- faíscas, fume e o estoupido */
function hdParticula(ctx, p, a){
  if(!hdT()) return false;
  if(p.t === 'spark'){ const v = Math.hypot(p.vx, p.vy) || 1, l = Math.min(7, 2+v*.035), x2 = p.x-p.vx/v*l, y2 = p.y-p.vy/v*l;
    ctx.lineCap = 'round'; for(const [g, c] of [[2.8, TINTA], [1.4, p.col]]){ ctx.strokeStyle = c; ctx.lineWidth = g*(.4+.6*a); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x2, y2); ctx.stroke(); } ctx.lineCap = 'butt'; ctx.lineWidth = 1; return true; }
  if(p.t === 'bum'){ const t = 1-a, R = p.R*(1-Math.pow(1-Math.min(1, t*1.8), 3)), f = Math.max(0, t-.45)/.55, n = p.R > 24 ? 11 : 8;
    ctx.save(); ctx.globalAlpha = Math.min(1, (1-f)*1.6);
    for(const [q, c, d] of [[1, TINTA, .66], [.92, '#d8481f', .64], [.74, '#ff9a24', .66], [.5, '#ffe07a', .7], [.26, '#fffbe6', .8]]){ const r = R*q*(c === TINTA ? 1 : 1-f*.7); if(r < .5) continue; hdEstrela(ctx, p.x, p.y, r, n, p.g+q, d); ctx.fillStyle = c; ctx.fill(); }
    ctx.restore(); return true; }
  /* fume: tres bólas con contorno, que encollen no canto de esvaecerse */
  const r = p.r*Math.min(1, .35+a*1.1); ctx.save(); ctx.globalAlpha = Math.min(.9, a*1.8);
  for(const [m, c] of [[1.1, '#26221f'], [0, '#8b857a']]){ ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p.x, p.y, r+m, 0, 7); ctx.moveTo(p.x+r*1.5, p.y+r*.35); ctx.arc(p.x+r*.8, p.y+r*.35, r*.7+m, 0, 7); ctx.moveTo(p.x-r*.1, p.y+r*.4); ctx.arc(p.x-r*.75, p.y+r*.4, r*.65+m, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#b5ae9f'; ctx.beginPath(); ctx.arc(p.x-r*.22, p.y-r*.28, r*.52, 0, 7); ctx.fill(); ctx.restore(); return true;
}
function hdBum(x, y, big){ if(!hdT()) return false; _fx.push({t:'bum', x, y, vx:0, vy:0, r:0, R:big ? 40 : 19, g:(x*3+y)%6, life:big ? .5 : .36, max:big ? .5 : .36}); return true; }
function hdOnda(ctx, x, y, r, a, g){ if(!hdT()) return false; ctx.save(); ctx.globalAlpha = a; for(const [m, c] of [[2, TINTA], [0, '#f6e3b4']]){ ctx.strokeStyle = c; ctx.lineWidth = g+m; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); } ctx.restore(); return true; }

/* ---------- MARCAS ---------- o aro de selección vai no chan, baixo os pés, e o chan é círculo */
function hdAro(ctx, x, y, r, cor, raia){ if(!hdT()) return false; ctx.save(); if(raia) ctx.setLineDash(raia); for(const [g, c] of [[3.6, TINTA], [1.8, cor]]){ ctx.lineWidth = g; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); } ctx.restore(); return true; }
/* frecha de obxectivo: baixa e sobe por riba do que hai que tocar */
function hdFrecha(ctx, x, y, t, cor){ if(!hdT()) return false; const o = y-3*Math.sin(t*.1); hdTarde(() => { ctx.save(); ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x-7, o-9); ctx.lineTo(x+7, o-9); ctx.lineTo(x, o); ctx.closePath(); ctx.strokeStyle = TINTA; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = cor; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x-4.5, o-8.4, 9, 1.6); ctx.restore(); }); return true; }
function hdNome(ctx, t, x, y, tam, cor){ if(!hdT()) return false; hdTarde(() => hdRotulo(ctx, t, x, y, tam, cor)); return true; }
/* ---------- O SECTOR OCUPADO ---------- sacos, caixas e bidóns de verdade no canto dos de píxeles */
function hdOcupado(ctx, s, age, owner){
  if(!hdT()) return false; if(owner !== 0 && owner !== 1) return true;
  const h = (s.id.charCodeAt ? s.id.charCodeAt(0)*31 : s.id*31)|0, L = [];
  if(age > 1200) L.push(['sacos0', 1, 15], ['sacos1', 2, 15]); if(age > 2700) L.push(['caixas', 3, 17], ['bidons', 4, 16]); if(age > 5400) L.push(['ourizo', 5, 18], ['caixa1', 6, 14]);
  const P = L.map(([n, i, d]) => { const a = h+i*Math.PI/3+.35; return [n, s.x+Math.cos(a)*(s.r+d), s.y+Math.sin(a)*(s.r+d)]; }).sort((a, b) => a[2]-b[2]);
  for(const [n, x, y] of P){ const im = HD.im['p_'+n]; if(!im || !im.width) continue; const k = TILE_SIZE/96*.85, w = im.width*k, b = im.height*k;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = .3; ctx.fillStyle = TINTA; ctx.beginPath(); ctx.ellipse(x+3, y+1, w*.42, w*.2, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.drawImage(im, x-w/2, y-b+PROX.pe*TILE_SIZE*.85*.6, w, b); ctx.restore(); }
  return true;
}
/* reparación: cruz verde con contorno, por riba da cabeza e non na cara */
function hdCruz(ctx, x, y, k){ if(!hdT()) return false; for(const [m, c] of [[1.5, TINTA], [0, '#8fe07a']]){ ctx.fillStyle = c; ctx.fillRect(x-1.7*k-m, y-5*k-m, 3.4*k+2*m, 10*k+2*m); ctx.fillRect(x-5*k-m, y-1.7*k-m, 10*k+2*m, 3.4*k+2*m); } return true; }
/* o aro do dono e a súa bandeira */
function hdDono(ctx, s, t, cor){ if(!hdT()) return false; ctx.save(); ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t*.12; for(const [g, c] of [[5, TINTA], [2.8, cor]]){ ctx.lineWidth = g; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(s.x, s.y, s.r-2, 0, 7); ctx.stroke(); } ctx.restore();
  const x = s.x+s.r*.74, y = s.y-s.r*.74, o = Math.sin(t*.08)*1.3; hdTarde(() => { ctx.save(); ctx.lineJoin = 'round'; ctx.fillStyle = TINTA; ctx.fillRect(x-1.6, y-23, 3.2, 25); ctx.fillStyle = '#b9ae98'; ctx.fillRect(x-.6, y-22, 1.2, 23); ctx.beginPath(); ctx.moveTo(x+1, y-22); ctx.quadraticCurveTo(x+7, y-24+o, x+15, y-21-o); ctx.lineTo(x+12, y-17); ctx.lineTo(x+15, y-12-o); ctx.quadraticCurveTo(x+7, y-14+o, x+1, y-12); ctx.closePath(); ctx.strokeStyle = TINTA; ctx.lineWidth = 2.4; ctx.stroke(); ctx.fillStyle = cor; ctx.fill(); ctx.restore(); }); return true; }
