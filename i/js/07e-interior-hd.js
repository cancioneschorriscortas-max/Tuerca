/* ============================================================
   A FUNDICIÓN EN TINTA — o interior coa mesma man ca o exterior.

   As plantas non cambian: `07b-plantas.js` segue mandando. Isto só decide
   como se VEN —paredes con altura, chan por sala, maquinaria— e que máquinas
   estorban. O que estorba vai a OB.g, que é a mesma grella que xa usan
   macizoEn() e rutaInterior() fóra.
   ============================================================ */
const HI_NOMES=["f_andel", "f_brazo", "f_cadro", "f_caldeira", "f_cinta", "f_crisol", "f_forno", "f_lingotes", "f_mesa", "f_posto", "f_prensa", "f_rodasd", "f_vagoneta", "i_bidons", "i_bobina", "i_caixa1", "i_caixas", "i_cascallo", "i_chatarra", "i_conos", "i_lume", "i_motor", "i_pale", "i_pneus", "i_restos", "i_tubos", "i_xerador", "muroB0", "muroB1", "muroB2", "muroC0", "muroC1", "muroC2", "muroT0", "muroT1", "muroT2"];
const HI_CAIDOS={"GRUNT":{"0":[[0,0,152,147],[154,0,152,145],[308,0,133,139],[443,0,136,175]],"1":[[581,0,152,147],[735,0,152,145],[889,0,133,139],[1024,0,136,175]],"2":[[1162,0,152,147],[1316,0,152,145],[1470,0,133,139],[1605,0,136,175]]},"HEAVY":{"0":[[1743,0,163,153],[0,177,163,164],[165,177,144,165],[311,177,148,184]],"1":[[461,177,163,153],[626,177,163,164],[791,177,144,165],[937,177,148,184]],"2":[[1087,177,163,153],[1252,177,163,164],[1417,177,144,165],[1563,177,148,184]]},"ENGINEER":{"0":[[1713,177,136,142],[1851,177,136,169],[0,363,134,146],[136,363,125,154]],"1":[[263,363,136,142],[401,363,136,169],[539,363,134,146],[675,363,125,154]],"2":[[802,363,136,142],[940,363,136,169],[1078,363,134,146],[1214,363,125,154]]},"SNIPER":{"0":[[1341,363,171,154],[1514,363,171,150],[1687,363,159,154],[1848,363,167,198]],"1":[[0,563,171,154],[173,563,171,150],[346,563,159,154],[507,563,167,198]],"2":[[676,563,171,154],[849,563,171,150],[1022,563,159,154],[1183,563,167,198]]},"BOMBARDERO":{"0":[[1352,563,139,141],[1493,563,139,156],[1634,563,124,145],[1760,563,126,178]],"1":[[1888,563,139,141],[0,763,139,156],[141,763,124,145],[267,763,126,178]],"2":[[395,763,139,141],[536,763,139,156],[677,763,124,145],[803,763,126,178]]}};
const HI = {L:PROX.l, faltan:1, im:{}, casa:null, dist:null, mat:null};
const hdDentro = () => HI.faltan === 0 && (window._bioma || 'VERDE') === 'INTERIOR';
(function(){
  const cola = ['formigon','chapa','lousa','reixa','cume','caidos','par0','par1','par2','par3','par4','par5','par6'];
  for(const n of HI_NOMES){ cola.push('p_'+n); if(!n.startsWith('muro')) cola.push('p_'+n+'_z'); }
  HI.faltan = cola.length;
  for(const n of cola){ const i = new Image(); i.onload = () => { const xa = () => { HI.faltan--; }; if(i.decode && !window._hdSincrono) i.decode().then(xa, xa); else xa(); }; i.src = 'ui/hd/'+n+'.webp'; if(n.startsWith('p_')) HD.im[n] = i; else HI.im[n] = i; }
})();
/* nome: [medio ancho en teselas, fondo en teselas, [raio x, raio y] do que estorba, alto que tapa, escala] */
const HI_PEZAS = {
  f_forno:[2,3,[30,18],78,1.25], f_caldeira:[2,2,[36,12],44,1.2], f_prensa:[1,2,[22,13],58,1.2], f_andel:[2,1,[32,8],46,1.2], f_cadro:[2,1,[30,8],42,1.2],
  f_mesa:[2,2,[28,10],34,1.2], f_posto:[1,2,[17,12],48,1.15], f_crisol:[2,2,[25,10],50,1.2], f_rodasd:[2,2,[26,13],40,1.15], f_lingotes:[1,2,[20,11],20,1.1],
  f_cinta:[3,2,[46,9],24,1.2], f_brazo:[2,2,[28,13],50,1.2], f_vagoneta:[2,2,[24,12],32,1.15],
  i_xerador:[1,2,[19,10],24,1.15], i_caixas:[1,2,[18,10],24,1.15], i_caixa1:[1,1,[10,8],18,1.1], i_bidons:[1,2,[16,9],20,1.1], i_pale:[1,1,[14,10],20,1.1], i_bobina:[1,1,[14,9],22,1.1], i_tubos:[1,2,[25,10],20,1.1], i_motor:[1,1,[12,9],14,1.1], i_lume:[0,1,[6,5],22,1]
};
const _chanDentro = buildTerrainCache;
buildTerrainCache = function(grid){ OB.dentro = false; const c = _chanDentro(grid); if((window._bioma||'VERDE') === 'INTERIOR') hiMontar(grid); return c; };

function hiMontar(grid){
  const S=TILE_SIZE, N=COLS*ROWS, k=(x,y)=>y*COLS+x, at=(x,y)=>x<0||y<0||x>=COLS||y>=ROWS?T.GRASS:grid[y][x];
  const muro=(x,y)=>at(x,y)===T.GRASS, chan=(x,y)=>{ const t=at(x,y); return t===T.ROAD||t===T.RUBBLE; };
  OB.dentro=true; OB.g=new Uint8Array(N); const casa=HI.casa=new Int16Array(N).fill(-1), dist=HI.dist=new Uint8Array(N).fill(99), salas=[];
  for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++) if(muro(x,y)) OB.g[k(x,y)]=1;
  /* salas: o que queda pechado entre paredes, portas e tabiques */
  for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++){ if(!chan(x,y)||casa[k(x,y)]>=0) continue; const s={n:0,x0:x,x1:x,y0:y,y1:y,c:[]}, p=[[x,y]]; casa[k(x,y)]=salas.length;
    while(p.length){ const [a,b]=p.pop(); s.n++; s.c.push(k(a,b)); s.x0=Math.min(s.x0,a); s.x1=Math.max(s.x1,a); s.y0=Math.min(s.y0,b); s.y1=Math.max(s.y1,b); for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]) if(chan(a+i,b+j)&&casa[k(a+i,b+j)]<0){ casa[k(a+i,b+j)]=salas.length; p.push([a+i,b+j]); } }
    salas.push(s); }
  const maior=salas.reduce((a,s)=>s.n>(a?a.n:0)?s:a,null);
  salas.forEach((s,i)=>{ const w=s.x1-s.x0+1, h=s.y1-s.y0+1; s.mat = s===maior ? 'formigon' : Math.min(w,h)<=4&&Math.max(w,h)>12 ? 'chapa' : ['lousa','formigon','lousa','chapa'][i%4]; s.max=0; });
  /* canto dista cada cela da parede (en cadrado): para os carrís e para saber onde hai sitio */
  let fronte=[]; for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++) if(!chan(x,y)){ dist[k(x,y)]=0; fronte.push([x,y]); }
  while(fronte.length){ const nova=[]; for(const [x,y] of fronte) for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++){ const a=x+i,b=y+j; if(a<0||b<0||a>=COLS||b>=ROWS||dist[k(a,b)]!==99) continue; dist[k(a,b)]=dist[k(x,y)]+1; nova.push([a,b]); } fronte=nova; }
  for(const s of salas) for(const c of s.c) s.max=Math.max(s.max,dist[c]);
  HI.salas=salas;
  /* ---- maquinaria ---- */
  const usado=new Uint8Array(N), lista=[], sen=(COLS*31+ROWS*7+salas.length)%97;
  const baralla=(l,q)=>{ const o=[...l]; for(let i=o.length-1;i>0;i--){ const j=(hdHash(i,sen,q)*(i+1))|0; [o[i],o[j]]=[o[j],o[i]]; } let n=0; return ()=>o[n++%o.length]; };
  const porta=(x,y,r)=>{ for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++){ const t=at(x+i,y+j); if(t===T.BRIDGE||t===T.DIRT) return true; } return false; };
  const senBase=!!(window._operacion||window._senSectores), reserva=(px,py,d)=>((typeof SECTORS!=='undefined'&&SECTORS)||[]).some(s=>Math.hypot(s.x-px,s.y-py)<62+d)||(!senBase&&((typeof HQ!=='undefined'&&HQ)||[]).some(h=>px>h.x-50-d&&px<h.x+h.w+50+d&&py>h.y-40&&py<h.y+h.h+70));
  const segue=(s)=>{ const c0=s.c.find(c=>!OB.g[c]); if(c0===undefined) return false; const v=new Set([c0]), p=[c0]; while(p.length){ const c=p.pop(); for(const d of [1,-1,COLS,-COLS]){ const q=c+d; if(casa[q]===casa[c0]&&!OB.g[q]&&!v.has(q)){ v.add(q); p.push(q); } } } return v.size===s.c.filter(c=>!OB.g[c]).length; };
  const pon=(n,x,y,s,pega)=>{ const d=HI_PEZAS[n], [hw,fo,r,alto,e]=d, px=(x+.5)*S, py=(y+fo)*S-(pega?4:2); if(reserva(px,py,r[0]*.8)) return false;
    for(let j=0;j<fo+2;j++) for(let i=-hw;i<=hw;i++) if(!chan(x+i,y+j)||usado[k(x+i,y+j)]) return false;
    const cy=py-r[1]*.7, novas=[]; for(let b=(cy-r[1]-6)/S|0;b<=(cy+r[1]+6)/S;b++) for(let a=(px-r[0]-6)/S|0;a<=(px+r[0]+6)/S;a++) if(chan(a,b)&&!OB.g[k(a,b)]&&((a*S+8-px)/(r[0]+4))**2+((b*S+8-cy)/(r[1]+5))**2<1) novas.push(k(a,b));
    for(const c of novas) OB.g[c]=1; if(!segue(s)){ for(const c of novas) OB.g[c]=0; return false; }
    for(let j=-1;j<fo+1;j++) for(let i=-hw-1;i<=hw+1;i++) if(chan(x+i,y+j)) usado[k(x+i,y+j)]=1;
    lista.push({n,x:px,y:py,e,alto,lg:r[0]}); return true; };
  const parede=baralla(['f_forno','f_andel','f_cadro','f_caldeira','f_mesa','f_prensa','f_posto','f_crisol','f_andel','f_mesa','f_cadro','f_lingotes','f_forno','i_caixas'],81), centro=baralla(['f_cinta','f_brazo','f_vagoneta','f_rodasd','f_crisol','i_tubos','f_cinta','f_lingotes','i_xerador'],82), solto=baralla(['i_caixas','i_bidons','i_pale','i_bobina','i_caixa1','i_motor','i_tubos','i_xerador','i_lume'],83);
  salas.forEach((s,q)=>{ if(s.n<20) return;
    /* pegado á parede do fondo, que é a que se ve de fronte */
    for(let y=s.y0;y<=s.y1;y++) for(let x=s.x0;x<=s.x1;x++){ if(casa[k(x,y)]!==q||!muro(x,y-1)||usado[k(x,y)]||s.y1-s.y0<4) continue; const n=parede(), hw=HI_PEZAS[n][0]; let ben=true; for(let i=-hw;i<=hw&&ben;i++) ben=muro(x+hw+i,y-1)&&casa[k(x+hw+i,y)]===q&&!porta(x+hw+i,y,2); if(!ben) continue; if(hdHash(x,y,84)<.30){ x+=2; continue; } if(pon(n,x+hw,y,s,true)) x+=2*hw+1+(hdHash(x,y,85)*2|0); }
    /* illas de traballo no medio das salas grandes */
    if(s.max>=4) for(let t=0,p=0;t<90&&p<s.n/85;t++){ const c=s.c[(hdHash(t,q,86)*s.n)|0], x=c%COLS, y=c/COLS|0; if(dist[c]<3||porta(x,y,4)) continue; if(pon(centro(),x,y,s)) p++; }
    /* material a carón das paredes laterais */
    for(const c of s.c){ const x=c%COLS, y=c/COLS|0; if(dist[c]!==1||muro(x,y-1)||usado[c]||hdHash(x,y,87)>.085||porta(x,y,2)) continue; pon(solto(),x+(muro(x-1,y)?1:-1),y,s); }
    for(const c of s.c){ const x=c%COLS, y=c/COLS|0; if(OB.g[c]||usado[c]) continue; if(at(x,y)===T.RUBBLE&&hdHash(x,y,88)<.40) lista.push({n:hdHash(x,y,89)<.7?'i_cascallo':'i_chatarra',x:x*S+8,y:y*S+10,e:.8+hdHash(x,y,90)*.4,chan:1}); else if(hdHash(x,y,91)<.006) lista.push({n:['i_pneus','i_conos','i_chatarra'][(hdHash(x,y,92)*3)|0],x:x*S+8,y:y*S+10,e:.95,chan:1}); } });
  lista.sort((a,b)=>a.y-b.y); HI.lista=lista; HD.todo=lista; HD.props=lista.filter(p=>p.alto).map(p=>({...p})); HI.cadrado=false; HD.grid=grid; HD.anacos={}; hdQuentar();
}
/* o tamaño dos debuxos sábese cando chegan as imaxes, non antes */
function hiMedir(){ if(HI.cadrado) return; HI.cadrado=true; for(const l of [HI.lista,HD.props]) for(const p of l){ const i=HD.im['p_'+p.n], q=TILE_SIZE/96*p.e; p.w=i.width*q; p.h=i.height*q; p.px=p.x-p.w/2; p.py=p.y-p.h+PROX.pe*TILE_SIZE*p.e; } }

function hiAnaco(ax,ay){
  hiMedir(); const K=HD.K, S=TILE_SIZE, L=HI.L, g=HD.grid, cv=hdLenzo(HD_L*K,HD_L*K), c=cv.getContext('2d'), X0=ax*HD_L, Y0=ay*HD_L, k=(x,y)=>y*COLS+x;
  const at=(x,y)=>x<0||y<0||x>=COLS||y>=ROWS?T.GRASS:g[y][x], muro=(x,y)=>at(x,y)===T.GRASS, sala=(x,y)=>x<0||y<0||x>=COLS||y>=ROWS?-1:HI.casa[k(x,y)];
  c.imageSmoothingQuality='high'; c.setTransform(K,0,0,K,-X0*K,-Y0*K);
  const pat={}; const de=n=>pat[n]||(pat[n]=(()=>{ const p=c.createPattern(HI.im[n],'repeat'); p.setTransform(new DOMMatrix([.25,0,0,.25,0,0])); return p; })());
  const x0=Math.floor(X0/S)-1, x1=Math.ceil((X0+HD_L)/S)+1, y0=Math.floor(Y0/S)-1, y1=Math.ceil((Y0+HD_L)/S)+3;
  const cadaCela=f=>{ for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) f(x,y,x*S,y*S); }, R=(a,b,w,h,q)=>{ c.fillStyle=q; c.fillRect(a,b,w,h); };
  /* 1 · chan */
  cadaCela((x,y,a,b)=>{ const t=at(x,y); if(t===T.GRASS) return; let n='reixa'; if(t!==T.BRIDGE){ let s=sala(x,y); if(s<0) s=[sala(x-1,y),sala(x+1,y),sala(x,y-1),sala(x,y+1)].find(q=>q>=0)??-1; n=s>=0?HI.salas[s].mat:t===T.WATER?'cume':'formigon'; } R(a,b,S,S,de(n)); });
  /* feluxe onde houbo derrube */
  c.fillStyle='rgba(20,16,16,.20)'; cadaCela((x,y,a,b)=>{ if(at(x,y)!==T.RUBBLE) return; c.beginPath(); for(let i=0;i<9;i++){ const t=i*.698, r=9+hdHash(x*9+i,y,93)*9; c.lineTo(a+8+Math.cos(t)*r*1.2,b+8+Math.sin(t)*r*.8); } c.fill(); });
  /* 2 · carrís pintados: por onde se anda sen estorbar */
  cadaCela((x,y,a,b)=>{ const s=sala(x,y); if(s<0||HI.salas[s].max<5||HI.dist[k(x,y)]!==2) return; const m=(i,j)=>sala(x+i,y+j)===s&&HI.dist[k(x+i,y+j)]===3; const L_=(px,py,w,h,i)=>{ if(hdHash(x*4+i,y,94)<.16) return; R(px-.5,py-.5,w+1,h+1,'rgba(38,30,22,.55)'); R(px,py,w,h,'#b98d2e'); }; if(m(1,0)) L_(a+S-1.2,b,2.4,S,0); if(m(-1,0)) L_(a-1.2,b,2.4,S,1); if(m(0,1)) L_(a,b+S-1.2,S,2.4,2); if(m(0,-1)) L_(a,b-1.2,S,2.4,3); });
  /* 3 · portas: raias de perigo nos dous limiares */
  const raias=(a,b,w,h)=>{ c.save(); c.beginPath(); c.rect(a,b,w,h); c.clip(); R(a,b,w,h,'#c9961f'); c.fillStyle='#1b191a'; const n=Math.max(w,h); for(let i=-h;i<n+w;i+=6){ c.beginPath(); if(w>=h){ c.moveTo(a+i,b+h); c.lineTo(a+i+3,b+h); c.lineTo(a+i+3+h,b); c.lineTo(a+i+h,b); } else { c.moveTo(a,b+i+w); c.lineTo(a,b+i+3+w); c.lineTo(a+w,b+i+3); c.lineTo(a+w,b+i); } c.fill(); } c.restore(); c.strokeStyle='#14110f'; c.lineWidth=.8; c.strokeRect(a,b,w,h); };
  cadaCela((x,y,a,b)=>{ if(at(x,y)!==T.BRIDGE) return; const f=(i,j)=>{ const t=at(x+i,y+j); return t!==T.BRIDGE&&t!==T.GRASS; }; if(f(0,-1)) raias(a,b,S,3.4); if(f(0,1)) raias(a,b+S-3.4,S,3.4); if(f(-1,0)) raias(a,b,3.4,S); if(f(1,0)) raias(a+S-3.4,b,3.4,S); });
  /* 4 · sombras de parede: caen á dereita e ao pé */
  c.fillStyle='rgba(18,16,26,.36)'; cadaCela((x,y,a,b)=>{ if(muro(x,y)) return; if(muro(x-1,y)){ const arr=muro(x-1,y-1); c.beginPath(); c.moveTo(a,b-(arr?0:0)); c.lineTo(a+9,b-(arr?7:-1)); c.lineTo(a+9,b+S-7); c.lineTo(a,b+S); c.fill(); } if(muro(x,y-1)) c.fillRect(a,b,S,3.2); });
  const cadra=p=>p.px<X0+HD_L+30&&p.px+p.w>X0-30&&p.py<Y0+HD_L+30&&p.py+p.h>Y0-30, props=HI.lista.filter(cadra);
  for(const p of props) c.drawImage(HD.im['p_'+p.n+'_z'],p.px,p.py,p.w,p.h);
  /* 5 · paredes e máquinas, de atrás a diante */
  let ip=0;
  for(let y=y0;y<=y1;y++){
    for(let x=x0;x<=x1;x++){ if(!muro(x,y)) continue; const a=x*S, b=y*S-L, nN=!muro(x,y-1), nS=!muro(x,y+1), nO=!muro(x-1,y), nE=!muro(x+1,y), mach=_machons&&x>=0&&y>=0&&_machons.has(k(x,y));
      R(a,b,S,S+.05,de('cume'));
      if(nS){ const g4=x-((x%4)+4)%4; let v=0, cheo=true; for(let i=0;i<4;i++) if(!muro(g4+i,y)||muro(g4+i,y+1)) cheo=false; if(cheo&&!mach){ const h=hdHash(g4,y,95); v=h<.34?0:h<.52?1:h<.64?2:h<.74?3:h<.85?4:h<.95?5:6; } c.drawImage(HI.im['par'+v],(x-g4)*96,0,96,HI.im['par'+v].height,a,b+S,S+.05,L); }
      /* canto claro por dentro, tinta por fóra */
      if(nS) R(a,b+S-1.6,S,1.8,'#6d6a72'); if(nN) R(a,b+.9,S,1.1,'#5b5861'); if(nO) R(a+.9,b,1.1,S,'#5b5861'); if(nE) R(a+S-2,b,1.1,S,'#4c4952');
      if(mach){ if(nN) raias(a,b+1,S,2.8); if(nS) raias(a,b+S-3.4,S,2.8); if(nO) raias(a+1,b,2.8,S); if(nE) raias(a+S-3.8,b,2.8,S); }
      const t='#100d0f'; if(nN) R(a-.5,b-.5,S+1,1.3,t); if(nS) R(a,b+S+L-.7,S,1.2,t); const al=S+(nS?L:0); if(nO) R(a-.5,b-.5,1.3,al+.8,t); if(nE) R(a+S-.8,b-.5,1.3,al+.8,t); }
    const lim=(y+1)*S+S; while(ip<props.length&&props[ip].y<=lim){ const p=props[ip++]; c.drawImage(HD.im['p_'+p.n],p.px,p.py,p.w,p.h); }
  }
  /* 6 · o que arde, alumea o chan */
  const luz=(x,y,r,q)=>{ const d=c.createRadialGradient(x,y,2,x,y,r); d.addColorStop(0,'rgba(255,150,50,'+q+')'); d.addColorStop(1,'rgba(255,120,30,0)'); c.save(); c.globalCompositeOperation='lighter'; c.translate(0,y*.4); c.scale(1,.6); c.fillStyle=d; c.fillRect(x-r,y-r,r*2,r*2); c.restore(); };
  for(const p of props){ if(p.n==='f_forno') luz(p.x,p.y+8,64,.38); else if(p.n==='f_crisol') luz(p.x,p.y-8,52,.30); else if(p.n==='f_lingotes') luz(p.x,p.y-4,40,.26); else if(p.n==='i_lume') luz(p.x,p.y,50,.32); }
  return {cv};
}
const _deDebuxar=hdDebuxar;
hdDebuxar=function(ctx){ if(!hdDentro()||!HI.lista||HD.grid!==window._terrainGrid) return _deDebuxar(ctx); HD.edif=[];
  const x0=Math.max(0,Math.floor(cam.x/HD_L)), y0=Math.max(0,Math.floor(cam.y/HD_L)), x1=Math.floor((cam.x+cv.width/camZoom)/HD_L), y1=Math.floor((cam.y+cv.height/camZoom)/HD_L); ctx.imageSmoothingEnabled=true;
  let feito=0; for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){ if(x*HD_L>=W||y*HD_L>=H) continue; const q=x+','+y; let a=HD.anacos[q]; if(!a){ a=HD.anacos[q]=hiAnaco(x,y); feito++; } ctx.drawImage(a.cv,x*HD_L,y*HD_L,HD_L+.05,HD_L+.05); }
  /* un por fotograma dos que aínda non se ven, para que non haxa tirón ao mover a cámara */
  if(!feito) busca: for(let y=0;y*HD_L<H;y++) for(let x=0;x*HD_L<W;x++) if(!HD.anacos[x+','+y]){ HD.anacos[x+','+y]=hiAnaco(x,y); break busca; } };
/* quen pasa por detrás dunha parede queda medio tapado */
const _deTapar=hdTapar;
hdTapar=function(ctx,x,y,w){ if(!PROX.fa) return; if(!hdDentro()||!HI.lista) return _deTapar(ctx,x,y,w); hiMedir(); const ga=ctx.globalAlpha, S=TILE_SIZE, L=HI.L; ctx.globalAlpha=ga*.62;
  const cy=Math.floor(y/S)+0; for(let b=cy;b<=cy+2;b++) for(let a=Math.floor((x-w*.4)/S);a<=Math.floor((x+w*.4)/S);a++){ if(!HD.grid[b]||HD.grid[b][a]!==T.GRASS||b*S-L>y||b*S+S<y-4) continue; const px=a*S, py=b*S-L, q=HD.anacos[Math.floor(px/HD_L)+','+Math.floor(py/HD_L)]; if(q){ const sy=py-Math.floor(py/HD_L)*HD_L, h=Math.min(S,HD_L-sy); ctx.drawImage(q.cv,(px%HD_L)*HD.K,sy*HD.K,S*HD.K,h*HD.K,px,py,S,h); } }
  ctx.globalAlpha=ga; _deTaparCorpo(ctx,x,y,w); };
function _deTaparCorpo(ctx,x,y,w){ const ga=ctx.globalAlpha; ctx.globalAlpha=ga*.55; for(const p of HD.props) if(p.y>y&&p.y-p.alto*PROX.fa<y&&Math.abs(p.x-x)<p.lg+w*.2) ctx.drawImage(HD.im['p_'+p.n],p.px,p.py,p.w,p.h); for(const e of HD.edif||[]) if(e.base>y&&e.y<y&&Math.abs(e.x+e.w/2-x)<e.w*.46+w*.2) ctx.drawImage(e.im,0,0,e.im.width,e.im.height,e.x,e.y,e.w,e.h); ctx.globalAlpha=ga; }
/* a luz de ambiente do interior, menos afogada: a arte xa trae as súas sombras */
const _ambDentro=luzAmbiente; luzAmbiente=function(h){ const a=_ambDentro(h); return hdDentro()?a.map(v=>Math.round(v+(255-v)*.62)):a; };

/* ---------- MUROS QUE SE ROMPEN, dentro e fóra ---------- */
function hdMuro(ctx,w){
  if(HI.faltan!==0||!(hdSi()||hdDentro())) return false; const S=TILE_SIZE, d=w.destroyed?2:w.hp/w.max>.7?0:w.hp/w.max>.38?1:2; let n='muro'+(w.cascallo?'C':w.tabique?'T':'B')+d, e=1;
  if(w.sabotaxe){ n='i_xerador'; e=1.05; } if(w.destroyed){ n='muroC2'; e=.72; }
  const im=HD.im['p_'+n]; if(!im) return false; const q=S/96*e, dw=im.width*q, dh=im.height*q, px=w.x-dw/2, py=w.y+S/2-dh+PROX.pe*S*e; ctx.imageSmoothingEnabled=true;
  if(!w.destroyed){ ctx.fillStyle='rgba(18,16,26,.34)'; ctx.beginPath(); ctx.moveTo(w.x+8,w.y+8); ctx.lineTo(w.x+17,w.y+1); ctx.lineTo(w.x+17,w.y-15); ctx.lineTo(w.x+8,w.y-9); ctx.fill(); (HD.edif=HD.edif||[]).push({im,x:px,y:py,w:dw,h:dh,base:w.y+8}); }
  ctx.drawImage(im,px,py,dw,dh); return true;
}
const _deTabique=abrirTabique; abrirTabique=function(w){ _deTabique(w); if((window._bioma||'VERDE')!=='INTERIOR') return; for(const i of [-20,20]) for(const j of [-30,20]) delete HD.anacos[Math.floor((w.x+i)/HD_L)+','+Math.floor((w.y+j)/HD_L)]; };
/* ---------- CAÍDOS ---------- */
/* a mancha de aceite e fume: irregular e sen bordo duro, feita unha soa vez */
function hdTisne(){ if(HI.tisne!==undefined) return HI.tisne; HI.tisne=null; if(typeof document==='undefined') return null; const l=document.createElement('canvas'); l.width=l.height=128; const c=l.getContext('2d'); if(!c||!c.createRadialGradient) return null; for(let i=0;i<15;i++){ const a=i*2.4, d=i?13+(i*7%23):0, r=i?13+(i*5%12):44, x=64+Math.cos(a)*d*1.1, y=64+Math.sin(a)*d, g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(20,16,14,.62)'); g.addColorStop(1,'rgba(20,16,14,0)'); c.fillStyle=g; c.fillRect(0,0,128,128); } return HI.tisne=l; }
/* tisne debaixo e chatarra enriba; sen sombra de estar de pé, porque non o está */
function hdCaido(ctx,r,h){ if(HI.faltan!==0||!(hdSi()||hdDentro())) return false; const c=HI_CAIDOS[r.unit.cls]||HI_CAIDOS.GRUNT, f=(c[r.unit.team]||c[2])[h%4], q=PROBA.robot/3, w=f[2]*q, b=f[3]*q;
  ctx.save(); const t=hdTisne(); if(t){ const q2=w*1.75, b2=q2*.86; ctx.globalAlpha=.62; ctx.drawImage(t,r.x-q2/2,r.y-b2/2+2,q2,b2); }
  ctx.globalAlpha=1; ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='high'; ctx.drawImage(HI.im.caidos,f[0],f[1],f[2],f[3],r.x-w/2,r.y-b/2,w,b); ctx.restore(); return true; }
/* ---------- CRÁTERES ---------- os que abre a batalla, coa mesma peza ca os do mapa */
function hdCrater(ctx,r){ if(!(hdSi()||hdDentro())) return false; const im=HD.im[(r.x+r.y|0)%2?'p_cratera0':'p_cratera1']; if(!im||!im.width) return false; const w=r.r*4.4, h=w*im.height/im.width; ctx.save(); ctx.imageSmoothingEnabled=true; ctx.globalAlpha=.92; ctx.drawImage(im,r.x-w/2,r.y-h/2,w,h); ctx.restore(); return true; }
/* ---------- RÓTULOS ---------- letra de estarcido con contorno de tinta */
function hdRotulo(ctx,t,x,y,tam,cor){ ctx.save(); ctx.font='900 '+tam+'px "Arial Narrow","Roboto Condensed",Impact,sans-serif'; ctx.textAlign='center'; ctx.lineJoin='round'; ctx.lineWidth=tam*.30; ctx.strokeStyle='#14110f'; ctx.strokeText(t,x,y); ctx.fillStyle=cor; ctx.fillText(t,x,y); ctx.restore(); }

/* ---------- por onde se pasa ---------- */
const _macizoFora=macizoEn;
macizoEn=function(x,y){ if(!OB.dentro||(window._bioma||'VERDE')!=='INTERIOR') return _macizoFora(x,y); if(_macizoFora(x,y)) return true; return OB.g[(y/TILE_SIZE|0)*COLS+(x/TILE_SIZE|0)]===1; };
const _rutaFora=rutaInterior;
rutaInterior=function(x0,y0,x1,y1,tab,u){ if(!OB.dentro||(window._bioma||'VERDE')!=='INTERIOR') return _rutaFora(x0,y0,x1,y1,tab,u); OB.pesada=false; OB.tab=!!tab; const r=obRuta(x0,y0,x1,y1); if(r||tab) return r; OB.tab=true; return obRuta(x0,y0,x1,y1); };
/* o guión non coloca a ninguén dentro dunha máquina */
function hiOcupado(px,py){ return !!OB.dentro&&[[0,0],[9,0],[-9,0],[0,9],[0,-9]].some(([a,b])=>macizoEn(px+a,py+b)&&!_macizoFora(px+a,py+b)); }
