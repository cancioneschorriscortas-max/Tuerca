/* VERSIÓN TINTA */
/* PROBA — TERREO HD. Substitúe buildTerrainCache(): mesma grella, outra pintura.
   Os materiais e a vexetación saen de Blender (chan.py, props.py). Só bioma VERDE. */
const PROX={v:'B',pe:1.9,fa:1.000,l:18,m:1.2};   /* A PROXECCIÓN: escríbea meter_prox.py. pe = aire baixo o pé, fa = canto tapa o alto, l = alto de parede, m = marxe de base e torretas */
/* PROBA A/B: abrindo o xogo con ?proba=1 os robots miden un 18 % máis e hai menos maleza onde se
   pelexa. Sen iso, todo queda coma estaba. Só é debuxo: nin colisións, nin alcances, nin velocidade. */
const PROBA = window._proba || (typeof location !== 'undefined' && /[?&]proba=1/.test(location.search || '')) ? {robot:1.18, limpo:true} : {robot:1, limpo:false};
const HD = {K:3, im:{}, faltan:0, props:[], nomes:["arbore0", "arbore1", "arbore2", "barreira", "bidons", "caixa1", "caixas", "cascallo", "chatarra", "coche", "herba0", "herba1", "mato0", "mato1", "mato2", "mato3", "morta0", "muro", "pneus", "poste", "rocha0", "rocha1", "ruina", "contedor", "deposito", "cano", "tanque", "barr0", "barr1", "barr2", "toco", "matov", "cratera0", "cratera1", "nave", "torrev", "antena", "bunker", "xigante", "grua", "camion", "surtidor", "chemineas", "sacos0", "sacos1", "ourizo", "ourizos", "valado0", "valado1", "bobina", "tubos", "pale", "farola", "sinal", "motor", "tenda", "lume", "xerador", "conos", "restos"]};
(function(){
  const cola = ['herba','terra','asfalto','auga','taboa'].concat(...HD.nomes.map(n => ['p_'+n,'p_'+n+'_s']));
  HD.faltan = cola.length;
  for(const n of cola){ const i = new Image(); i.onload = () => { if(--HD.faltan === 0 && window._terrainGrid) TERRAIN_CACHE = buildTerrainCache(window._terrainGrid); }; i.src = 'ui/hd/'+n+'.webp'; HD.im[n] = i; }
})();
const _chanVello = buildTerrainCache, _ondasVellas = drawWaterRipples, _trillaVella = _paintWear;
const hdSi = () => HD.faltan === 0 && (window._bioma || 'VERDE') === 'VERDE';
function hdHash(x,y,s){ let h = (x*374761393 + y*668265263 + s*1274126177)|0; h = Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; }
function hdRuido(x,y,s){ const X=Math.floor(x),Y=Math.floor(y); let u=x-X,v=y-Y; u=u*u*(3-2*u); v=v*v*(3-2*v);
  return (hdHash(X,Y,s)*(1-u)+hdHash(X+1,Y,s)*u)*(1-v)+(hdHash(X,Y+1,s)*(1-u)+hdHash(X+1,Y+1,s)*u)*v; }
/* O mapa pode medir 1920x1080 lóxicos: enteiro a 4x serían 33 Mpx. Píntase por
   ANACOS de 256 px lóxicos, só os que ve a cámara. Todo é función das
   coordenadas do mundo, así que os anacos casan sen costura. */
const HD_L = 256, HD_P = 18; /* >= 17: a orela mira 34 filas (17 px) cara arriba */
function hdCampo(o,CO,RO,S){ const n=CO+4; return (px,py) => { const a = Math.max(0,Math.min(CO+2.99,px/S+1.5)), b = Math.max(0,Math.min(RO+2.99,py/S+1.5)), X = a|0, Y = b|0, u = a-X, v = b-Y, i = Y*n+X; return (o[i]*(1-u)+o[i+1]*u)*(1-v)+(o[i+n]*(1-u)+o[i+n+1]*u)*v; }; }
function hdLenzo(w,h){ if(typeof document==='undefined') return new OffscreenCanvas(w,h); const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
/* [alto en px que tapa, teselas que reserva arredor] */
const HD_ALTO = {nave:[58,4],torrev:[78,2],antena:[84,2],bunker:[36,3],xigante:[44,3],grua:[76,3],camion:[40,3],surtidor:[58,3],chemineas:[84,3],ruina:[60,4],contedor:[34,3],deposito:[54,3],cano:[42,2],tanque:[22,3],coche:[18,2],
  sacos0:[14,2],sacos1:[16,2],ourizo:[24,1],ourizos:[20,2],valado0:[26,2],valado1:[26,2],bobina:[24,1],tubos:[22,2],pale:[22,1],farola:[62,1],poste:[52,2],sinal:[40,1],motor:[16,1],tenda:[30,3],lume:[26,1],xerador:[24,2],conos:[0,1],restos:[20,1],caixas:[24,2],caixa1:[20,1],bidons:[20,2],muro:[20,2],barr0:[16,2],barr1:[16,2],barr2:[16,2],pneus:[0,1],chatarra:[0,1],toco:[0,1]};
/* [[medio ancho, medio alto]en teselas, [que, dx, dy, escala]…] — o primeiro é o que dá nome ao sitio */
const HD_LUGARES = [
  [[7,4],['nave',0,0,1.35],['motor',5,2],['bobina',5,-2],['pneus',-5,2],['chatarra',0,4]],
  [[7,4],['grua',-1,0,1.4],['coche',4,2],['chatarra',1,3],['pneus',-4,3],['chatarra',6,-1],['motor',-5,0]],
  [[6,4],['tenda',-3,0,1.35],['lume',1,1],['sacos0',4,3],['caixas',3,-2],['xerador',-4,4]],
  [[7,4],['bunker',0,0,1.4],['ourizos',5,2],['sacos1',-5,2],['valado0',-5,-2],['ourizo',1,4]],
  [[6,4],['torrev',0,0,1.4],['sacos0',3,3],['valado1',-4,1],['valado0',4,-1],['bidons',-2,3]],
  [[7,4],['surtidor',0,0,1.35],['bidons',5,1],['coche',-5,2],['conos',1,4],['pneus',5,-2]],
  [[6,4],['chemineas',0,0,1.4],['tubos',4,2],['pale',-3,2],['pale',-3,-1],['cascallo',1,3]],
  [[6,4],['antena',0,0,1.4],['xerador',3,2],['valado0',-4,2],['sinal',0,4]],
  [[6,4],['xigante',0,0,1.5],['cascallo',-4,2],['rocha0',4,3],['mato0',-3,-2],['mato2',5,-1]],
  [[7,3],['camion',0,0,1.35],['caixas',5,1],['pale',-5,1],['conos',1,3],['caixa1',4,-2]],
  [[7,4],['ruina',0,0,1.3],['valado1',6,2],['chatarra',-5,2],['cascallo',3,3]],
  [[6,3],['contedor',0,0,1.35],['pale',4,2],['bobina',-4,2],['caixa1',4,-1]],
  [[7,4],['deposito',-2,0,1.3],['cano',4,0],['bidons',-5,2],['tubos',2,3]],
  [[6,3],['tanque',0,0,1.35],['ourizo',4,1],['ourizo',-4,2],['cascallo',1,3]],
];
buildTerrainCache = function(grid){
  const vello = _chanVello(grid); HD.props = []; HD.anacos = {}; HD.trilla = []; HD.obra = null; HD.grid = grid;
  if((window._bioma||'VERDE')!=='VERDE'){ OB.on=false; return vello; }
  const S = TILE_SIZE, cl = v => v<0?0:v>1?1:v;
  const at = HD.at = (x,y) => grid[Math.max(0,Math.min(ROWS-1,y))][Math.max(0,Math.min(COLS-1,x))];
  /* campo suave 0..1 dun conxunto de tipos, interpolado entre centros de tesela */
  const campo = (tipos) => { const o = new Float32Array((COLS+4)*(ROWS+4)); for(let y=-2;y<ROWS+2;y++) for(let x=-2;x<COLS+2;x++) o[(y+2)*(COLS+4)+x+2] = tipos.includes(at(x,y)) ? 1 : 0; return o; };
  HD.fd = [campo([T.GRASS]),campo([T.WATER,T.BRIDGE]),campo([T.ROAD])]; HD.f = HD.fd.map(o=>hdCampo(o,COLS,ROWS,S));
  /* 7. vexetación e chatarra */
  const lista = [], ocup = new Uint8Array(COLS*ROWS);
  const pechado = (x,y,r,f) => { for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) if(f(x+i,y+j)) return true; return false; };
  const hq = (typeof HQ!=='undefined'&&HQ)||[], base = (px,py)=>hq.some(h=>h&&px>h.x-34&&px<h.x+h.w+34&&py>h.y-34&&py<h.y+h.h+44);
  const poñer = (n,x,y,e,gr,alto) => { const px=x*S+hdHash(x,y,31)*S, py=y*S+hdHash(x,y,32)*S, k=OB_RAIO[n], ex=k&&k.length?k[0]*.8:0; if(base(px,py)||(k&&obReservado(px,py,ex))) return false; const ra=k&&k.length?k[0]*1.15:16; if(alto>0&&((typeof SECTORS!=='undefined'&&SECTORS)||[]).some(q=>Math.abs(q.x-px)<q.r+ra&&py-alto<q.y+q.r&&py+10>q.y-q.r)) return false; lista.push({n,x:px,y:py,e,alto}); if(gr) for(let j=-gr;j<=gr;j++) for(let i=-gr;i<=gr;i++) if(x+i>=0&&y+j>=0&&x+i<COLS&&y+j<ROWS) ocup[(y+j)*COLS+x+i]=1; return true; };
  const de = (x,y,s,l) => l[(hdHash(x,y,s)*l.length)|0];
  const ceo = (x,y,r) => { for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) if(at(x+i,y+j)!==T.GRASS||ocup[Math.max(0,Math.min(ROWS-1,y+j))*COLS+Math.max(0,Math.min(COLS-1,x+i))]) return false; return true; };
  /* LUGARES: o grande non vai solto, vai en escena —un desguace, un campamento, un posto—.
     A baralla cambia con cada batalla e ningún sitio se repite ata que saíron todos. */
  const sem = ((typeof SECTORS!=='undefined'&&SECTORS)||[]).reduce((a,q)=>(a*31+(q.x|0)*7+(q.y|0))%99991, 17);
  const baralla = (l,k) => { const o=[...l]; for(let i=o.length-1;i>0;i--){ const j=(hdHash(i,sem%997,k)*(i+1))|0; [o[i],o[j]]=[o[j],o[i]]; } let n=0; return () => o[n++%o.length]; };
  const sitios = [], carta = baralla(HD_LUGARES,71), nSit = Math.round(COLS*ROWS/600);
  for(let q=0;q<nSit;q++){ const L=carta(), [rx,ry]=L[0]; let ben=null;
    for(let i=0;i<260&&!ben;i++){ const x=rx+1+(hdHash(i,q,sem%991+72)*(COLS-2*rx-2)|0), y=ry+2+(hdHash(i,q,sem%983+73)*(ROWS-2*ry-3)|0);
      if(sitios.some(t=>Math.hypot(t[0]-x,(t[1]-y)*1.3)<13)||base(x*S,y*S)||obReservado(x*S,y*S,30)) continue;
      let non=0; for(let b=-ry;b<=ry&&non<7;b++) for(let a=-rx;a<=rx;a++){ const t=at(x+a,y+b); if(t===T.WATER||t===T.BRIDGE) non=9; else if(t!==T.GRASS&&t!==T.DIRT) non+=(Math.abs(a)<4&&Math.abs(b)<3)?9:1; }
      if(non<7) ben=[x,y]; }
    if(!ben) continue; sitios.push(ben);
    for(const [n,dx,dy,e] of L.slice(1)){ const x=Math.round(ben[0]+dx), y=Math.round(ben[1]+dy), t=at(x,y); if(t===T.WATER||t===T.BRIDGE||t===T.ROAD||x<1||y<1||x>=COLS-1||y>=ROWS-1) continue; const g=HD_ALTO[n]||[0,1]; poñer(n,x,y,e||1.3,g[1],g[0]); }
    for(let b=-ry+1;b<ry;b++) for(let a=-rx+1;a<rx;a++) if(hdHash(ben[0]+a,ben[1]+b,74)<.72) ocup[(ben[1]+b)*COLS+ben[0]+a]=1; }   /* queda calvo: aí pisouse moito */
  for(let y=2;y<ROWS-2;y++) for(let x=2;x<COLS-2;x++) if(hdHash(x,y,62)<.0042 && !base(x*S,y*S) && [T.GRASS,T.DIRT].includes(at(x,y)) && !pechado(x,y,2,(i,j)=>at(i,j)===T.WATER||at(i,j)===T.BRIDGE||ocup[j*COLS+i])){ const q=S; lista.push({n:de(x,y,63,['cratera0','cratera1']),x:x*q,y:y*q,e:.75+hdHash(x,y,64)*.55,plano:true}); for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) ocup[(y+j)*COLS+x+i]=1; }
  const solto = baralla(['muro','ourizo','sacos1','pale','bobina','motor','chatarra','tubos','caixas','ourizos','bidons','valado1','caixa1','coche','sacos0','xerador'],75), beira = baralla(['barr0','sinal','barr1','conos','valado0','barr2','ourizos','conos'],76), lixo = baralla(['chatarra','pneus','toco','chatarra','toco','pneus','chatarra'],77);
  const mete = (n,x,y,e) => { const g=HD_ALTO[n]||[0,1]; return poñer(n,x,y,e,g[1],g[0]); };
  for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++){ if(ocup[y*COLS+x]) continue; const t=at(x,y), h=hdHash(x,y,11), bosque=hdRuido(x/6,y/6,12);
    if(t===T.GRASS){ const xunto=pechado(x,y,1,(i,j)=>at(i,j)!==T.GRASS), estr=pechado(x,y,2,(i,j)=>at(i,j)===T.ROAD);
      if(!xunto && h<.006+cl(bosque-.55)*.30) poñer(de(x,y,13,['arbore0','arbore0','arbore1','arbore2','arbore1','arbore2','morta0','toco']),x,y,1.20+hdHash(x,y,14)*.40,2,46);
      else if(estr&&!xunto&&x%11===4&&h>.35) mete(hdHash(x>>3,y>>4,78)<.4?'poste':'farola',x,y,1.35); else if(estr&&!xunto&&h>.945&&h<.980) mete(beira(),x,y,1.25);
      else if(h>.9950) poñer('morta0',x,y,1.45,2,40); else if(h>.9885&&!xunto) mete(solto(),x,y,1.3); else if(h>.9845) mete(lixo(),x,y,1.25);
      else if(h>.955) poñer(de(x,y,15,['rocha0','rocha1']),x,y,1+hdHash(x,y,14)*.7,1,0);
      else if(hdHash(x,y,16)<.035+cl(bosque-.42)*.42) poñer(de(x,y,17,['mato0','mato2','mato1','mato0','mato3','mato2','matov','mato1']),x,y,1+hdHash(x,y,14)*.5,0,0);
      else if(hdHash(x,y,18)<.085) poñer(de(x,y,19,['herba0','herba1','herba1']),x,y,.9+hdHash(x,y,14)*.45,0,0);
    } else if(t===T.RUBBLE) h>.86 ? mete(h>.93?'muro':'tubos',x,y,1.2) : h<.5 && poñer('cascallo',x,y,1.2,1,0);
    else if(t===T.DIRT && h>.95) poñer(de(x,y,15,['rocha0','cascallo','herba1']),x,y,1,1,0);
    else if(t===T.WATER && hdHash(x,y,20)>.94 && !pechado(x,y,1,(i,j)=>at(i,j)===T.BRIDGE)) poñer('rocha1',x,y,1.05,1,0); }
  /* menos ruído: fóra pedras, matos e herba ao pé dos sectores, da estrada e das bases; no resto, algo menos */
  if(PROBA.limpo){ const miudo=/^(rocha|mato|herba|chatarra|pneus|toco)/, zona=(x,y)=>hq.some(h=>Math.hypot(h.x+h.w/2-x,h.y+h.h/2-y)<170)||((typeof SECTORS!=='undefined'&&SECTORS)||[]).some(q=>Math.hypot(q.x-x,q.y-y)<q.r+62)||pechado(x/S|0,y/S|0,3,(i,j)=>at(i,j)===T.ROAD);
    for(let i=lista.length-1;i>=0;i--){ const p=lista[i]; if(!miudo.test(p.n)||at(p.x/S|0,p.y/S|0)===T.WATER) continue; if(hdHash(p.x|0,p.y|0,91)<(zona(p.x,p.y)?.80:.35)) lista.splice(i,1); } }
  lista.sort((a,b)=>(b.plano?1:0)-(a.plano?1:0)||a.y-b.y);
  for(const p of lista){ const i=HD.im['p_'+p.n+'_s'], k=S/96*p.e; p.w=(i.width||0)*k; p.h=(i.height||0)*k; p.px=p.x-p.w/2; p.py=p.plano?p.y-p.h/2:p.y-p.h+PROX.pe*S*p.e; p.lg=(OB_RAIO[p.n]||{}).length?OB_RAIO[p.n][0]:Math.min(p.w*.36,24); }
  obMontar(lista); HD.todo = lista; HD.props = lista.filter(p=>p.alto).map(p=>({...p,alto:p.alto*p.e/1.4}));
  hdFios(); return vello;
};
/* Xerador: cada `yield` é un punto onde se pode parar ata o fotograma seguinte. */
function hdAnaco(ax,ay){ const x=hdPintar(ax,ay); let v; do v=x.next(); while(!v.done); return v.value; }
function* hdPintar(ax,ay){
  const K = HD.K, Q = 2, S = TILE_SIZE, P = HD_P, LL = HD_L+2*P, X0 = ax*HD_L-P, Y0 = ay*HD_L-P, mw = LL*Q, mh = LL*Q, at = HD.at, [fH,fA,fR] = HD.f, cl = v => v<0?0:v>1?1:v;
  const tmp = HD.tmp || (HD.tmp = {}); const novo = (w,h,n) => { let c = tmp[n]; if(!c||c.width!==w||c.height!==h){ c = tmp[n] = hdLenzo(w,h); } const g = c.getContext('2d',{willReadFrequently:true}); g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='source-over'; g.globalAlpha=1; g.clearRect(0,0,w,h); return c; };
  const cv = novo(LL*K, LL*K, 'final'), c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
  /* os campos lentos calcúlanse a 1 px e interpólanse; a deformación compártena os tres */
  const n1 = LL+2, G1 = [0,1,2,3].map(() => new Float32Array(n1*n1));
  for(let y=0,i=0;y<n1;y++){ if(y%24===23) yield; for(let x=0;x<n1;x++,i++){ const a=X0+x,b=Y0+y;
    const wx=(hdRuido(a/15,b/15,41)-.5)+(hdRuido(a/6,b/6,43)-.5)*.45, wy=(hdRuido(a/15,b/15,42)-.5)+(hdRuido(a/6,b/6,44)-.5)*.45;
    G1[0][i]=fH(a+wx*26,b+wy*26); G1[1][i]=fA(a+wx*15,b+wy*15); G1[2][i]=fR(a+wx*7,b+wy*7); G1[3][i]=hdRuido(a/58,b/58,3)*.6+hdRuido(a/23,b/23,4)*.4; const cl_=(G1[3][i]-.60)*7; if(cl_>0) G1[0][i]-=Math.min(1,cl_)*.75; } }
  yield;
  const abrir = (g) => { const o = new Float32Array(mw*mh); for(let y=0,i=0;y<mh;y++){ const Y=y>>1, h=(y&1)*.5; for(let x=0;x<mw;x++,i++){ const k=Y*n1+(x>>1), u=(x&1)*.5; o[i]=(g[k]*(1-u)+g[k+1]*u)*(1-h)+(g[k+n1]*(1-u)+g[k+n1+1]*u)*h; } } return o; };
  const [cH,cA,cR,nG] = G1.map(abrir), nR = new Float32Array(mw*mh), nF = new Float32Array(mw*mh);
  for(let y=0,i=0;y<mh;y++){ if(y%80===79) yield; for(let x=0;x<mw;x++,i++){ const a=X0+x/Q,b=Y0+y/Q; nF[i]=hdRuido(a/2.2,b/2.2,1)-.5; nR[i]=(hdRuido(a/7,b/7,2)-.5)*.80+nF[i]*.10; } }
  yield;
  const masc = (f) => { const m = novo(mw,mh,'mask'), x2 = m.getContext('2d'), d = x2.createImageData(mw,mh); for(let y=0,i=0;y<mh;y++) for(let x=0;x<mw;x++,i++) d.data[i*4+3] = 255*cl(f(X0+x/Q,Y0+y/Q,i)); x2.putImageData(d,0,0); return m; };
  const pat = (g,n,ox,oy) => { const p = g.createPattern(HD.im[n],'repeat'), e = 256*K/1024; p.setTransform(new DOMMatrix([e,0,0,e,((ox||0)-X0)*K,((oy||0)-Y0)*K])); return p; };
  const capa = novo(cv.width,cv.height,'capa'), cc = capa.getContext('2d'); cc.imageSmoothingQuality='high';
  const botar = (n,m,ox,oy) => { cc.globalCompositeOperation='source-over'; cc.clearRect(0,0,capa.width,capa.height); cc.drawImage(m,0,0,capa.width,capa.height); cc.globalCompositeOperation='source-in'; cc.fillStyle=pat(cc,n,ox,oy); cc.fillRect(0,0,capa.width,capa.height); c.drawImage(capa,0,0); };
  const pinta = (f) => { const m = novo(mw,mh,'mask'), x2 = m.getContext('2d'), d = x2.createImageData(mw,mh), o=[0,0,0,0]; for(let y=0,i=0;y<mh;y++) for(let x=0;x<mw;x++,i++){ o[3]=0; f(X0+x/Q,Y0+y/Q,i,o); d.data[i*4]=o[0]; d.data[i*4+1]=o[1]; d.data[i*4+2]=o[2]; d.data[i*4+3]=o[3]*255; } x2.putImageData(d,0,0); c.drawImage(m,0,0,cv.width,cv.height); };
  const ix0=Math.max(0,Math.floor(X0/S)-1), ix1=Math.min(COLS,Math.ceil((X0+LL)/S)+1), iy0=Math.max(0,Math.floor(Y0/S)-1), iy1=Math.min(ROWS,Math.ceil((Y0+LL)/S)+1);
  /* 1. terra, 2. asfalto comesto polos bordos, 3. sinais, 4. herba que se mete por riba */
  c.fillStyle = pat(c,'terra'); c.fillRect(0,0,cv.width,cv.height);
  yield; botar('asfalto', masc((a,b,i)=>(cR[i]+nR[i]*.16-.47)*26));
  /* escurecido do canto do asfalto: dálle grosor */
  yield; pinta((a,b,i,o)=>{ const d=Math.abs(cR[i]+nR[i]*.16-.47); if(d<.034){ o[0]=38;o[1]=32;o[2]=27;o[3]=cl((.034-d)*90); } });
  yield; { const g = novo(cv.width,cv.height,'sinal'), x2 = g.getContext('2d'); x2.fillStyle='#c79a2a';
    x2.translate(-X0*K,-Y0*K); for(let y=iy0;y<iy1;y++) for(let x=ix0;x<ix1;x++) if(at(x,y)===T.ROAD && at(x,y+1)===T.ROAD && at(x,y-1)!==T.ROAD && x%3!==2) x2.fillRect((x*S+(x%3?0:3))*K,((y+1)*S-1.1)*K,(x%3?13:13)*K,2.2*K);
    x2.setTransform(1,0,0,1,0,0); x2.globalCompositeOperation='destination-in'; x2.drawImage(masc((a,b,i)=>.88-cl((nR[i]+nF[i]*.6-.02)*7)),0,0,g.width,g.height); c.drawImage(g,0,0); }
  const mH = (a,b,i)=>(cH[i]+nR[i]*.40-.53)*26;
  yield; /* sombra curta da herba sobre o que hai debaixo */
  c.globalAlpha=.5; { const m = masc((a,b,i)=>(cH[i]+nR[i]*.62-.50)*6); c.drawImage(m,1.2*K,1.8*K,cv.width,cv.height); } c.globalAlpha=1;
  yield; botar('herba', masc(mH));
  /* manchas amplas de luz e humidade: matan a repetición */
  yield; pinta((a,b,i,o)=>{ const u=Math.max(0,i-7*mw), h=cH[i]+nR[i]*.40, k=cH[u]+nR[u]*.40; if(h<.50&&k>.53){ o[0]=70;o[1]=60;o[2]=32;o[3]=1; } });
  yield; pinta((a,b,i,o)=>{ const d=Math.abs(cH[i]+nR[i]*.40-.51); if(d<.030){ o[0]=50;o[1]=42;o[2]=24;o[3]=cl((.030-d)*90); } });
  /* 5. auga: beira de lama, material, sombra do noiro e escuma */
  const vA = (a,b,i)=>cA[i]+nR[i]*.22;
  yield; pinta((a,b,i,o)=>{ const v=vA(a,b,i); if(v>.30&&v<.62){ o[0]=112;o[1]=88;o[2]=58;o[3]=cl((v-.30)*26); } });
  yield; botar('auga', masc((a,b,i)=>(vA(a,b,i)-.47)*30));
  yield; pinta((a,b,i,o)=>{ const v=vA(a,b,i); if(v<.43) return; const up=cA[Math.max(0,i-16*mw)]+nR[i]*.22;
    if(v<.495){ o[0]=26;o[1]=34;o[2]=36;o[3]=cl((.034-Math.abs(v-.463))*90); return; }
    if(v>.56&&v<.605&&cA[Math.max(0,i-22*mw)]+nR[Math.max(0,i-22*mw)]*.22>.50){ o[0]=176;o[1]=216;o[2]=212;o[3]=.85*cl((.0225-Math.abs(v-.5825))*140); return; }
    const A=n=>{ const u=Math.max(0,i-n*mw); return cA[u]+nR[u]*.22; }, c1=A(8), c2=A(18), c3=A(20);
    if(c1<.47){ o[0]=146;o[1]=114;o[2]=74;o[3]=1; } else if(c2<.47){ const ra=((a*.9+nF[i]*3)%7)<1.1; o[0]=ra?70:104;o[1]=ra?52:78;o[2]=ra?34:50;o[3]=1; } else if(c3<.47){ o[0]=24;o[1]=26;o[2]=26;o[3]=1; }
    else if(A(34)<.47){ o[0]=18;o[1]=52;o[2]=66;o[3]=.70; } });
  /* 6. ponte: táboas, vigas e sombra na auga */
  yield; c.save(); c.translate(-X0*K,-Y0*K); const tb=pat(c,'taboa'); tb.setTransform(new DOMMatrix([K/4,0,0,K/4,0,0]));
  yield; const bx = []; for(let x=ix0;x<ix1;x++) for(let y=0;y<ROWS;y++) if(at(x,y)===T.BRIDGE && (y===0||at(x,y-1)!==T.BRIDGE)){ let n=1; while(y+n<ROWS&&at(x,y+n)===T.BRIDGE) n++; bx.push([x,y,n]); }
  for(const [x,y,n] of bx){ const g=c.createLinearGradient(0,(y+n)*S*K,0,((y+n)*S+11)*K); g.addColorStop(0,'rgba(0,0,0,.72)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(x*S*K,(y+n)*S*K,S*K,11*K); }
  for(const [x,y,n] of bx){ c.fillStyle=tb; c.fillRect((x*S-1)*K,y*S*K,(S+2)*K,n*S*K); }
  for(const [x,y,n] of bx) for(const Y of [y*S-2,(y+n)*S-3.2]){ const g=c.createLinearGradient(0,Y*K,0,(Y+5.4)*K); g.addColorStop(0,'#8d7a54'); g.addColorStop(.25,'#4b4338'); g.addColorStop(.8,'#26231f'); g.addColorStop(1,'#0c0b0a'); c.fillStyle=g; c.fillRect((x*S-1)*K,Y*K,(S+2)*K,5.4*K);
      c.fillStyle='#c79a2a'; c.fillRect((x*S+2)*K,(Y+1.6)*K,5*K,1.5*K); c.fillStyle='#14130f'; c.beginPath(); c.arc((x*S+12)*K,(Y+2.4)*K,.8*K,0,7); c.fill(); }
  for(const [x,y,n] of bx){ const X=x*S*K, Y=((y+n)*S+2)*K; c.fillStyle='#5b3f27'; c.fillRect(X-K,Y,(S+2)*K,8*K); c.fillStyle='#3f2b1b'; c.fillRect(X-K,Y+5.4*K,(S+2)*K,2.6*K); c.fillStyle='#17110c'; c.fillRect(X-K,Y+8*K,(S+2)*K,.8*K); for(const q of[0,8]) c.fillRect(X+q*K,Y,.7*K,8*K);
    if((x-bx[0][0])%3===0) for(const [yy,al] of[[y*S+1,13],[(y+n)*S+1,13]]){ c.fillStyle='#17110c'; c.fillRect(X+4*K,(yy-al-.8)*K,6.6*K,(al+1.6)*K); c.fillStyle='#8a6238'; c.fillRect(X+4.8*K,(yy-al)*K,5*K,al*K); c.fillStyle='#b98a55'; c.fillRect(X+4.8*K,(yy-al)*K,5*K,2.4*K); }
    if((x-bx[0][0])%3===2){ c.fillStyle='#17110c'; c.fillRect(X+4*K,((y+n)*S+10)*K,6*K,9*K); c.fillStyle='#4a3420'; c.fillRect(X+4.8*K,((y+n)*S+10)*K,4.4*K,8*K); } }
  yield; c.restore(); c.setTransform(K,0,0,K,-X0*K,-Y0*K);
  for(const p of HD.todo) if(p.px<X0+LL&&p.px+p.w>X0&&p.py<Y0+LL&&p.py+p.h>Y0) c.drawImage(HD.im['p_'+p.n+'_s'],p.px,p.py,p.w,p.h);
  const im = hdLenzo(HD_L*K,HD_L*K); im.getContext('2d').drawImage(cv,-P*K,-P*K);
  return {cv:im};
}
/* O terreo píntano uns fíos á parte (workers), enteiro e xa desde que nace a
   batalla, empezando polo que se ve. O fío do xogo só pega imaxes: así non hai
   tirón ao mover a cámara. Se o navegador non deixa, píntase aquí coma antes. */
HD.ver=0; HD.fios=null; HD.fila=[];
function hdFios(){
  HD.ver++; HD.fila=[]; if(hdSi()) hdQuentar(); if(!hdSi()||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||window._hdSincrono) return;
  try{
    if(!HD.fios){
      const src='let T,TILE_SIZE,COLS,ROWS,W,H; const HD_L='+HD_L+',HD_P='+HD_P+',HD={K:'+HD.K+',im:{}};\n'+[hdHash,hdRuido,hdCampo,hdLenzo,hdPintar,hdAnaco].join('\n')+
        '\nlet P=Promise.resolve(); onmessage=e=>{ const d=e.data; if(d.bl){ const ns=Object.keys(d.bl); P=Promise.all(ns.map(n=>createImageBitmap(d.bl[n]))).then(bs=>{ ns.forEach((n,i)=>HD.im[n]=bs[i]); }); P.catch(q=>setTimeout(()=>{throw q})); return; } P.then(()=>{ if(d.mapa){ ({T,TILE_SIZE,COLS,ROWS,W,H}=d.mapa); const g=d.mapa.grid; HD.at=(x,y)=>g[Math.max(0,Math.min(ROWS-1,y))][Math.max(0,Math.min(COLS-1,x))]; HD.f=d.mapa.fd.map(o=>hdCampo(o,COLS,ROWS,TILE_SIZE)); HD.todo=d.mapa.todo; return; } const t=performance.now(), b=hdAnaco(d.x,d.y).cv.transferToImageBitmap(); postMessage({k:d.x+","+d.y,ver:d.ver,b,ms:performance.now()-t},[b]); }); };';
      const u=URL.createObjectURL(new Blob([src],{type:'text/javascript'})), n=Math.max(1,Math.min(3,(navigator.hardwareConcurrency||4)-2)); HD.fios=[];
      for(let i=0;i<n;i++){ const w=new Worker(u); w.libre=false; w.onmessage=e=>{ const d=e.data; w.libre=true; HD.ms=d.ms; if(d.ver===HD.ver) { HD.anacos[d.k]={cv:d.b}; } else d.b.close(); hdRepartir(); }; w.onerror=e=>{ console.warn('[terreo] fío caído, píntase no principal',e.message); for(const q of HD.fios||[]) q.terminate(); HD.fios=null; window._hdSincrono=true; }; HD.fios.push(w); }
      const ns=Object.keys(HD.im).filter(n=>!n.startsWith('p_')||n.endsWith('_s'));
      /* mándase o ficheiro, non a imaxe aberta: cada fío descodifica o seu e aquí non se para nada */
      HD.pronto=Promise.all(ns.map(n=>hdFicheiro(HD.im[n].src))).then(bs=>{ const bl=Object.fromEntries(ns.map((n,i)=>[n,bs[i]])); for(const w of HD.fios||[]) w.postMessage({bl}); });
      HD.pronto.catch(e=>{ console.warn('[terreo]',e.message); for(const w of HD.fios||[]) w.terminate(); HD.fios=null; window._hdSincrono=true; });
    }
    const v=HD.ver, mapa={T:{...T},TILE_SIZE,COLS,ROWS,W,H,grid:HD.grid,fd:HD.fd,todo:HD.todo};
    for(let y=0;y*HD_L<H;y++) for(let x=0;x*HD_L<W;x++) HD.fila.push([x,y]);
    HD.pronto.then(()=>{ if(v!==HD.ver||!HD.fios) return; for(const w of HD.fios){ w.postMessage({mapa}); w.libre=true; } hdRepartir(); });
  }catch(e){ console.warn('[terreo]',e.message); HD.fios=null; window._hdSincrono=true; }
}
function hdRepartir(){ for(const w of HD.fios||[]) if(w.libre&&HD.fila.length){ const cx=(cam.x+cv.width/camZoom/2)/HD_L-.5, cy=(cam.y+cv.height/camZoom/2)/HD_L-.5; let m=0,md=1e9; HD.fila.forEach(([x,y],i)=>{ const d=Math.hypot(x-cx,(y-cy)*1.4); if(d<md){md=d;m=i;} }); const [x,y]=HD.fila.splice(m,1)[0]; w.libre=false; w.postMessage({x,y,ver:HD.ver}); } }
function hdDebuxar(ctx){ HD.edif=[];
  if(!hdSi() || !HD.todo || HD.grid!==TERRAIN_GRID){ ctx.drawImage(TERRAIN_CACHE,0,0); return; }
  const x0=Math.max(0,Math.floor(cam.x/HD_L)), y0=Math.max(0,Math.floor(cam.y/HD_L)), x1=Math.floor((cam.x+cv.width/camZoom)/HD_L), y1=Math.floor((cam.y+cv.height/camZoom)/HD_L);
  ctx.imageSmoothingEnabled=true;
  for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){ const k=x+','+y; if(x*HD_L>=W||y*HD_L>=H) continue; let a=HD.anacos[k];
    if(!a&&!HD.fios){ const t=performance.now(); a=HD.anacos[k]=hdAnaco(x,y); HD.ms=performance.now()-t; }
    if(a) ctx.drawImage(a.cv,x*HD_L,y*HD_L,HD_L+.05,HD_L+.05); else { ctx.fillStyle='#6d6736'; ctx.fillRect(x*HD_L,y*HD_L,HD_L+.05,HD_L+.05); } }
  if(HD.trilla.length) ctx.drawImage(HD.capaTr,0,0);
}
function hdTrilla(c,[x,y,s]){ const px=(x+.5)*TILE_SIZE, py=(y+.5)*TILE_SIZE, g=c.createRadialGradient(px,py,1,px,py,TILE_SIZE*.95); g.addColorStop(0,'rgba(84,64,40,'+(.10+.10*s)+')'); g.addColorStop(1,'rgba(84,64,40,0)'); c.fillStyle=g; c.fillRect(px-20,py-20,40,40); }
/* unha unidade que pasa por detrás dun obxecto alto queda tapada por el */
/* O que tapa xa está pintado debaixo: repintalo a medias só esvaece a unidade.
   Así vese que está detrás sen perdela de vista. */
function hdTapar(ctx,x,y,w){ if(!hdSi()||!PROX.fa) return; const ga=ctx.globalAlpha; ctx.globalAlpha=ga*.55;
  for(const p of HD.props) if(p.y>y && p.y-p.alto*PROX.fa<y && Math.abs(p.x-x)<p.lg+w*.2) ctx.drawImage(HD.im['p_'+p.n],p.px,p.py,p.w,p.h);
  for(const e of HD.edif||[]) if(e.base>y && e.y<y && Math.abs(e.x+e.w/2-x)<e.w*.46+w*.2) ctx.drawImage(e.im,e.sx||0,0,e.sw||e.im.width,e.im.height,e.x,e.y,e.w,e.h);
  ctx.globalAlpha=ga; }
/* sombra deitada da propia silueta: a mesma dirección ca o sol das renderizacións */
HD.sil=new Map();
const HD_WU=n=>n.startsWith('tank')?5.4:n[0]==='j'?4.6:n[0]==='h'?7.6:3.6;   /* ancho de cada peza en unidades do modelo */
const hdDeita=(ctx,x,y)=>PROX.fa?ctx.transform(1,0,-.55,.36,x,y):ctx.transform(1,0,0,1,x+5,y-4);
function hdSombra(ctx,im,sx,sy,sw,sh,x,pe,w,h,op,ex=0){ let s=HD.sil.get(im); if(!s){ s=document.createElement('canvas'); s.width=im.width/2; s.height=im.height/2; const c=s.getContext('2d'); c.drawImage(im,0,0,s.width,s.height); c.globalCompositeOperation='source-in'; c.fillStyle='#14121c'; c.fillRect(0,0,s.width,s.height); HD.sil.set(im,s); }
  if(!w) return; ctx.save(); ctx.globalAlpha=op||.38; hdDeita(ctx,x,pe); ctx.drawImage(s,sx/2,sy/2,sw/2,sh/2,-w/2,-h+ex,w,h); ctx.restore(); }
/* a mesma sombra para un cadro recortado do atlas: a orixe é o punto onde pisa */
function hdSombraU(ctx,im,f,k,x,y,op){ hdSombra(ctx,im,0,0,0,0,0,0,0,0,0); const s=HD.sil.get(im); ctx.save(); ctx.globalAlpha=op; hdDeita(ctx,x,y); ctx.drawImage(s,f[0]/2,f[1]/2,f[2]/2,f[3]/2,f[4]/k,f[5]/k,f[2]/k,f[3]/k); ctx.restore(); }
function hdEdificio(ctx,n,cx,fondo,w,base){ const im=HD.ed&&HD.ed[n]; if(!im||!im.width) return; const h=w*im.height/im.width, m=PROX.m*w/HD_WU(n), hA=h-2*m; ctx.imageSmoothingEnabled=true; hdSombra(ctx,im,0,0,im.width,im.height,cx+w*.10,fondo-hA*.18,w*.86,h*.80,.36,m*.8); fondo+=m; ctx.drawImage(im,cx-w/2,fondo-h,w,h); (HD.edif=HD.edif||[]).push({im,x:cx-w/2,y:fondo-h,w,h,base}); }
function hdXira(ctx,n,ang,w,X,Y){ const im=HD.ed&&HD.ed[n]; if(!im||!im.width) return; const f=((Math.round(ang/(Math.PI/8))%16)+16)%16, sw=im.width/16, h=w*im.height/sw, m=PROX.m*w/HD_WU(n), hA=h-2*m, al=hA*.60+m; ctx.imageSmoothingEnabled=true; hdSombra(ctx,im,f*sw,0,sw,im.height,3,hA*.24,w,h*.8,.34,m*.8); ctx.drawImage(im,f*sw,0,sw,im.height,-w/2,-al,w,h); HD.edif.push({im,sx:f*sw,sw,x:X-w/2,y:Y-al,w,h,base:Y+8}); }
_paintWear = function(x,y,s){ if(!hdSi()) return _trillaVella(x,y,s); if(!HD.trilla.length){ HD.capaTr=document.createElement('canvas'); HD.capaTr.width=W; HD.capaTr.height=H; HD.cTr=HD.capaTr.getContext('2d'); } HD.trilla.push(1); hdTrilla(HD.cTr,[x,y,s]); };
/* Auga viva: a mesma textura desprazándose por riba, tesela a tesela e só o visible.
   (Con clip + patrón custaba 26 ms por fotograma; así, décimas.) */
drawWaterRipples = function(ctx,grid,g){ if(!hdSi()) return _ondasVellas(ctx,grid,g);
  if(!HD.mar){ HD.mar=document.createElement('canvas'); HD.mar.width=HD.mar.height=576; const c=HD.mar.getContext('2d'); for(const a of[0,512]) for(const b of[0,512]) c.drawImage(HD.im.auga,a,b,512,512); }
  const S=TILE_SIZE, dx=40+Math.sin(g.t/70)*5, dy=256-(g.t*.16%256), x0=Math.max(0,cam.x/S|0), y0=Math.max(0,cam.y/S|0), x1=Math.min(COLS-1,(cam.x+cv.width/camZoom)/S|0), y1=Math.min(ROWS-1,(cam.y+cv.height/camZoom)/S|0);
  ctx.save(); ctx.globalAlpha=.20; ctx.globalCompositeOperation='source-over'; ctx.imageSmoothingEnabled=true;
  for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) if(grid[y][x]===T.WATER){ let d=3; for(let k=1;k<4;k++) if((grid[y][x-k]??2)!==T.WATER||(grid[y][x+k]??2)!==T.WATER){ d=k-1; break; } if(!d) continue; ctx.globalAlpha=.10*d; ctx.drawImage(HD.mar,((x*S+dx)%256)*2,((y*S+dy)%256)*2,S*2,S*2,x*S,y*S,S,S); }
  ctx.restore(); };
/* A arte nova xa trae a súa luz e as súas sombras de Blender: o multiplicado do ambiente afogábaa dúas veces. */
const _ambVello = luzAmbiente; luzAmbiente = function(h){ const a = _ambVello(h); return hdSi() ? a.map(v => Math.round(v + (255-v)*.78)) : a; };

/* Base, máquinas e sectores en tinta */
HD.ed={}; for(const n of ['hqBlue','hqRed','radarBlue','radarRed','radarNeutral','turretBlueEmpty','turretRedEmpty','turretBlueManned','turretRedManned','turretNeutral','jeepBlue','jeepRed','jeepNeutral','tankBlue','tankRed','tankBlueEmpty','tankRedEmpty','tankNeutral']){ const i=new Image(); i.src='ui/hd/'+n+'.webp'; HD.ed[n]=i; }
HD.sector=new Image(); HD.sector.src='ui/hd/sector.webp';
const _padVello=drawSectorPad; drawSectorPad=function(ctx,s){ if(!hdSi()) return _padVello(ctx,s); const r=s.r*1.09; ctx.imageSmoothingEnabled=true; ctx.drawImage(HD.sector,s.x-r,s.y-r,r*2,r*2); };
/* PREQUENTADO — a primeira vez que se pega unha imaxe, o navegador descodifícaa
   nese mesmo fotograma e hai que facerlle a sombra: 20-60 ms de tirón xusto cando
   aparece algo novo. Faise antes, ao nacer a batalla e de unha en unha. Os Grises
   (equipo 2) só saen na campaña: quéntanse cando hai algún, para non gastar memoria. */
const hdFicheiro=src=>fetch(src,{cache:'force-cache'}).then(r=>{ if(!r.ok) throw new Error(src+' '+r.status); return r.blob(); });
/* do ficheiro ao mapa de bits sen pasar polo fío do xogo; se non se pode (file://), polo camiño de sempre */
const hdMapa=im=>hdFicheiro(im.src).then(b=>createImageBitmap(b)).catch(()=>im.decode().then(()=>createImageBitmap(im)));
/* ESTREA DE EFECTOS — a tarxeta gráfica compila cada mestura de debuxo a primeira vez
   que a ve, e iso para o xogo 60-180 ms xusto cando entra a primeira luz en pantalla.
   Pídense todas unha vez, nun lenzo que non se ve, mentres se está no hangar. */
function hdEstrear(){
  if(HD.estreado||typeof createImageBitmap==='undefined'||typeof document==='undefined'||window._hdSincrono) return; HD.estreado=true;
  const novo=()=>{ const c=document.createElement('canvas'); c.width=c.height=600; return c; }, a=novo(), b=novo(), c=a.getContext('2d'), d=b.getContext('2d'); d.fillStyle='#777'; d.fillRect(0,0,600,600); d.clearRect(0,0,300,300);
  const im=HD.im.p_rocha0, L=[], grd=(t,n)=>{ const g=t==='r'?c.createRadialGradient(99,99,0,99,99,90):t==='q'?c.createRadialGradient(99,99,9,99,99,90):c.createLinearGradient(0,0,0,99); for(let i=0;i<n;i++) g.addColorStop(i/(n-1),i%2?'rgba(9,9,9,.4)':'rgba(255,200,90,'+(1-i/n)+')'); return g; };
  for(const op of ['source-over','lighter','multiply','source-in','destination-out','destination-in','screen']) for(const al of [1,.4]) L.push(()=>{ c.globalCompositeOperation=op; c.globalAlpha=al;
    for(const f of ['#345','rgba(9,8,7,.5)',grd('r',2),grd('r',3),grd('r',4),grd('q',2),grd('q',3),grd('l',2),grd('l',3)]){ c.fillStyle=f; c.fillRect(4,4,180,180); c.beginPath(); c.arc(99,99,60,0,7); c.fill(); c.beginPath(); c.ellipse(99,99,60,30,.3,0,7); c.fill(); c.beginPath(); c.moveTo(5,5); c.lineTo(90,20); c.lineTo(40,99); c.fill(); }
    for(const f of ['#345','rgba(9,8,7,.5)']) for(const w of [1,3]) for(const r of [[],[5,4]]){ c.strokeStyle=f; c.lineWidth=w; c.setLineDash(r); c.strokeRect(9,9,80,50); c.beginPath(); c.arc(99,99,60,0,5); c.stroke(); c.beginPath(); c.moveTo(4,4); c.lineTo(150,77); c.stroke(); } c.setLineDash([]);
    for(const i of [im,b]) for(const s of [1,0]) for(const k of [.4,1,1.9]) for(const x of [0,-.5]) for(const ca of s?['high','low']:['low']){ if(!i||!i.width) continue; c.save(); c.imageSmoothingEnabled=!!s; c.imageSmoothingQuality=ca; c.transform(1,0,x,1,60,5); c.drawImage(i,0,0,i.width*k,i.height*k); c.drawImage(i,3,3,50,50,9,9,50*k,50*k); c.restore(); }
    c.save(); c.beginPath(); c.arc(99,99,50,0,7); c.clip(); c.fillRect(0,0,200,200); if(im&&im.width) c.drawImage(im,0,0); c.restore();
    c.font='900 13px "Arial Narrow",Impact,sans-serif'; c.fillText('SECTOR A',9,99); c.lineJoin='round'; c.strokeText('SECTOR A',9,99);
    /* as formas grandes van por outro camiño na tarxeta: hai que estrealas tamén */
    for(const f of ['#345','rgba(9,8,7,.5)',grd('r',2),grd('r',3)]) for(const R of [130,290]){ c.fillStyle=f; c.strokeStyle=f; for(const y of [1,.6]){ c.beginPath(); c.ellipse(300,300,R,R*y,0,0,7); c.fill(); c.beginPath(); c.moveTo(300,300); c.arc(300,300,R,.2,1.1); c.closePath(); c.fill(); for(const w of [2,6]) for(const r of [[],[8,6]]){ c.lineWidth=w; c.setLineDash(r); c.beginPath(); c.ellipse(300,300,R,R*y,0,0,7); c.stroke(); c.beginPath(); c.arc(300,300,R,-1.5,2); c.stroke(); } c.setLineDash([]); } }
    c.save(); c.beginPath(); c.arc(300,300,250,0,7); c.clip(); c.fillRect(0,0,600,600); if(im&&im.width) c.drawImage(im,0,0,600,600); c.restore(); });
  const un=()=>{ const f=L.shift(); if(!f) return; f(); createImageBitmap(a,0,0,8,8).then(q=>q.close()).catch(()=>{}).then(()=>setTimeout(un,30)); }; un();
}
/* no hangar xa se vai abrindo todo: cando nace a batalla está feito */
if(typeof addEventListener==='function') addEventListener('load',()=>{ const v=()=>{ if(window._hdSincrono) return; if(HD.faltan>0) return setTimeout(v,200); hdQuentar(); hdEstrear(); }; setTimeout(v,300); });
function hdQuentar(){
  const bio=window._bioma||'VERDE'; if(HD.quente===bio||typeof createImageBitmap==='undefined'||typeof document==='undefined'||window._hdSincrono) return; HD.quente=bio; const dentro=bio==='INTERIOR';
  const c=[]; for(const n in HD.ed) c.push([HD.ed,n,1]);
  if(typeof SPR3D!=='undefined') for(const k in SPR3D.imx) if(SPR3D.imx[k].fr&&(dentro?!k.endsWith('|1'):!k.endsWith('|2'))) c.push([SPR3D.imx[k],'im',1]);
  for(const n in HD.im) if(n.startsWith('p_')&&!/_[sz]$/.test(n)&&(n.startsWith('p_muro')||n==='p_i_xerador'||/^p_[fi]_/.test(n)===dentro)) c.push([HD.im,n,0]);
  if(typeof HI!=='undefined') c.unshift([HI.im,'caidos',0]);
  c.push([HD,'sector',0]);
  const un=()=>{ const q=c.shift(); if(!q) return; const im=q[0][q[1]], segue=()=>setTimeout(un,16);
    if(!im||!im.decode||(im.complete&&!im.width)) return segue();
    hdMapa(im).then(b=>{ if(q[2]) hdSombra(null,b,0,0,0,0,0,0,0,0,0); q[0][q[1]]=b; }).catch(()=>{}).then(segue); };
  un(); un();
}
