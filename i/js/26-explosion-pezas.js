/* ============================================================
   CAER EN ANACOS. Un robot que morre salta nas SÚAS pezas: as mesmas coas
   que está montado, no sitio onde as levaba. Un feito no taller solta o
   brazo do HEAVY e a cabeza do SNIPER que lle puxeches.

   Os teus quedan no chan: o que hai que ir recoller son eses anacos, non
   outro debuxo. Os do inimigo esvaecen, que non hai nada que facer con eles.

   A física (canto salta cada peza, como desfai cada arma, as que veñen á
   cámara) é a de 18-efectos.js. Aquí só cambian as pezas.
   ============================================================ */
const ANACO_SLOT = {TORSO: 'CHASIS', MOCHILA: 'CHASIS', CABEZA: 'CABEZA', BRAZO_D: 'BRAZO_DER', ARMA: 'BRAZO_DER', BRAZO_E: 'BRAZO_ESQ', PERNA_D: 'PERNA_DER', PERNA_E: 'PERNA_ESQ'};
const ANACO = {im: null, ok: false};
function anacoCarga(){
  if(ANACO.im || typeof Image === 'undefined') return; const i = ANACO.im = new Image();
  i.onload = () => { const xa = () => { ANACO.ok = true; }; i.decode ? i.decode().then(xa, xa) : xa(); }; i.onerror = () => console.warn('[anacos] falta ui/hd/anacos.webp'); i.src = 'ui/hd/anacos.webp';
}
/* sen pantalla (probas) o motor vello non fai nada, e este tampouco */
const _desmontarVello = efxDesmontar;
efxDesmontar = function(u, causa){
  if(!EFX.desmontaxe || !u || u._estoupou) return;
  if(!ANACO.ok || typeof PEZAS_TINTA === 'undefined' || !hdT() || u.team > 1) return _desmontarVello(u, causa);
  u._estoupou = true;
  const m = u.montaxe ? mon3dDeMontaxe(u.montaxe, u.cls) : Object.fromEntries(MT_SLOTS.map(s => [s, u.cls])), est = _pezaEstilo(causa || u.deathCause), meu = u.team === PT;
  const dir = ((u._dir3d | 0) % 8 + 8) % 8, n = Math.max(0, PEZAS_TINTA.cad.indexOf(dir + '/REPOUSO/0')), q = 1 / PEZAS_TINTA.k * (typeof PROBA !== 'undefined' && PROBA.robot || 1), y0 = u.y + 8, novas = [];
  let capas; try{ capas = mtCapas(m, n); }catch(e){ return _desmontarVello(u, causa); }
  const oco = PEZAS_TOPE - _efxPezas.length; if(!meu && oco < 8) capas = capas.filter(c => c.capa === 'CABEZA' || c.capa === 'TORSO' || c.capa === 'ARMA');
  for(const c of capas){
    const r = ((ANACOS.cls[c.cls] || {})[c.capa] || [])[dir]; if(!r) continue;
    const slot = ANACO_SLOT[c.capa], f = _PEZA_FORZA[slot] || _PEZA_FORZA.CHASIS, mult = _pezaFactor(est, slot), cx = (c.x + r[2]/2) * q, cy = (c.y + r[3]/2) * q, peso = c.capa === 'MOCHILA' ? 1.6 : 1;
    let rx = cx, ry = cy + 13; const d = Math.hypot(rx, ry); if(d < 1){ const t = Math.random() * 6.283; rx = Math.cos(t); ry = Math.sin(t); } const k = Math.max(1, d), teito = meu ? 34 : 90, vel = Math.min(teito, 40 * f.imp * mult * peso * (.7 + Math.random() * .7)), az = Math.random() * 6.283;
    novas.push({an: true, im: ANACO.im, r: [r[0], r[1] + u.team * ANACOS.h, r[2], r[3]], q, capa: c.capa, x: u.x + cx, y: y0 + (c.capa.startsWith('PERNA') ? 0 : ry * .25), z: Math.max(1, -cy - 2),
      vx: rx / k * vel + Math.cos(az) * 12, vy: ry / k * vel * .5 + Math.sin(az) * 9, vz: Math.min(PEZA_VZ_TOPE, 74 * f.alto * (est.alto || 1) * Math.min(2, mult) * (.8 + Math.random() * .6)),
      ang: 0, vang: (Math.random() - .5) * f.xiro * (slot === 'CABEZA' && est.xiroCabeza ? est.xiroCabeza : 1), quieta: 0, parada: meu ? 1e9 : 2.4 + Math.random() * 1.6});
  }
  if(est.cara && !meu) for(let k = 0; k < est.cara && novas.length; k++){ const p = novas[Math.random() * novas.length | 0]; if(p.cara !== undefined) continue; p.cara = 0; p.esc = 1; p.y -= p.z; p.dx = (Math.random() - .5) * 90; p.dy = 30 + Math.random() * 70; p.vang = (Math.random() - .5) * 7; }
  if(meu) u._anacos = novas;
  _efxPezas.push(...novas);
};
/* debuxar unha: xirada sobre o seu centro, coa súa sombra no chan */
function anacoDebuxa(p, esc){
  const [sx, sy, w, h] = p.r, a = w * p.q * (esc || 1), b = h * p.q * (esc || 1);
  ctx.save(); ctx.translate(p.x, p.y - (esc ? 0 : p.z)); if(p.ang) ctx.rotate(p.ang); ctx.drawImage(p.im, sx, sy, w, h, -a/2, -b/2, a, b); ctx.restore();
}
function anacoSombra(p){ const a = ctx.globalAlpha, w = Math.min(p.r[2], p.r[3]) * p.q; ctx.globalAlpha = a * .3 / (1 + p.z / 40); ctx.fillStyle = '#14101a'; ctx.beginPath(); ctx.ellipse(p.x, p.y + w * .28, w * .62, w * .3, 0, 0, 7); ctx.fill(); ctx.globalAlpha = a; }
/* un paso: arco, rebote curto e quieta. As que veñen á cámara só medran. */
function anacoMove(p, dt){
  if(p.cara !== undefined){ p.cara += dt / PEZA_CARA_DUR; p.esc = 1 + (PEZA_CARA_ESC - 1) * p.cara * p.cara; p.x += p.dx * dt; p.y += p.dy * dt; p.ang += p.vang * dt; return; }
  if(p.z <= 0 && p.vz === 0){ p.quieta += dt; return; }
  p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= PEZA_GRAV * dt; p.z += p.vz * dt; p.ang += p.vang * dt; if(p.z > 0) return;
  p.z = 0; if(Math.abs(p.vz) > 40){ p.vz *= -PEZA_REBOTE; p.vx *= .5; p.vy *= .5; p.vang *= .4; } else { p.vz = p.vx = p.vy = p.vang = 0; p.quieta = .001; }
}
const _pezasDebuxarVello = efxPezasDebuxar;
efxPezasDebuxar = function(g, dt){
  const an = _efxPezas.filter(p => p.an); if(!an.length) return _pezasDebuxarVello(g, dt);
  _efxPezas = _efxPezas.filter(p => !p.an); _pezasDebuxarVello(g, dt); dt = Math.min(.05, dt || .016);
  for(const p of an) anacoMove(p, dt);
  const meus = p => p.parada > 1e8, vivas = an.filter(p => p.cara !== undefined ? p.cara < 1 : p.quieta < p.parada && !(meus(p) && p.quieta > 0));   /* as dos teus, xa pousadas, pasan a ser os restos */
  const suav = ctx.imageSmoothingEnabled, chan = vivas.filter(p => p.cara === undefined).sort((a, b) => a.y - b.y), alfa = p => Math.max(0, Math.min(1, (p.parada - p.quieta) / .6)); ctx.imageSmoothingEnabled = true;
  for(const p of chan){ ctx.globalAlpha = alfa(p); anacoSombra(p); } for(const p of chan){ ctx.globalAlpha = alfa(p); anacoDebuxa(p); }
  ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = suav; _efxPezas = _efxPezas.concat(vivas);
};
const _pezasCaraVello = efxPezasCara;
efxPezasCara = function(){
  const an = _efxPezas.filter(p => p.an && p.cara !== undefined); if(_efxPezas.some(p => !p.an)){ const t = _efxPezas; _efxPezas = t.filter(p => !p.an); _pezasCaraVello(); _efxPezas = t; }
  if(!an.length) return; const suav = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
  for(const p of an){ ctx.globalAlpha = p.cara > .66 ? Math.max(0, (1 - p.cara) / .34) : 1; anacoDebuxa(p, p.esc); } ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = suav;
};
/* os restos dos teus: os seus propios anacos, tal como caeron, sobre a mancha de aceite */
if(typeof hdCaido === 'function'){
  const _caidoVello = hdCaido;
  hdCaido = function(ctx, r, h){
    const L = r.unit && r.unit._anacos; if(!L || !L.length || !ANACO.ok) return _caidoVello(ctx, r, h);
    ctx.save(); const t = hdTisne(); if(t){ ctx.globalAlpha = .55; ctx.drawImage(t, r.x - 34, r.y - 22, 68, 56); } ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const q = L.filter(p => p.quieta > 0).sort((a, b) => a.y - b.y); for(const p of q) anacoSombra(p); for(const p of q) anacoDebuxa(p); ctx.restore(); return true;
  };
}
if(typeof newBattle === 'function'){ const _nbAnacos = newBattle; newBattle = function(){ anacoCarga(); return _nbAnacos.apply(this, arguments); }; }
