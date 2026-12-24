/* PROBA — OBSTÁCULOS NO EXTERIOR.
   Fóra dos interiores non había colisión ningunha: os robots atravesaban a base.
   Aquí a base, o radar e os obxectos grandes ocupan teselas, e rutaInterior()
   —a mesma porta pola que pasan o xogador e a IA— sabe rodealos. */
const OB = {on:false, g:null, casa:null};
const OB_RAIO = {arbore0:6,arbore1:6,arbore2:6,morta0:5,coche:[24,12],ruina:[42,22],contedor:[34,15],deposito:[24,14],cano:[30,9],tanque:[30,15],nave:[54,24],torrev:[22,13],antena:[20,10],bunker:[38,20],xigante:[42,16],grua:[30,16],camion:[44,14],surtidor:[44,20],chemineas:[32,16],sacos0:[22,9],sacos1:[24,7],ourizo:[13,6],ourizos:[28,7],valado0:[32,5],valado1:[32,5],bobina:13,tubos:[27,12],pale:13,farola:3,sinal:3,poste:3,motor:12,tenda:[32,16],lume:6,xerador:[19,10],restos:11,barr0:[21,8],barr1:[21,8],barr2:[17,8],toco:5,caixas:15,caixa1:9,bidons:13,muro:17,rocha0:9,rocha1:9,chatarra:9,pneus:9};
const obFora = () => OB.on && (window._bioma || 'VERDE') === 'VERDE';
const obAuga = (x,y) => inWater(x*TILE_SIZE+TILE_SIZE/2, y*TILE_SIZE+TILE_SIZE/2);
/* pé da base debuxada: a caixa de golpe non cambia, isto é só por onde non se pisa */
/* a 2,6 a base debuxada tapaba o sitio por onde saen os robots e pisaba a torreta do primeiro mapa */
const HQ_ANCHO=1.95;
function obPeHQ(h){ const tw=h.w*HQ_ANCHO, u=tw/7.6, b=h.y+h.h+16; return {x0:h.x+h.w/2-tw*.43, x1:h.x+h.w/2+tw*.43, y0:b-u*2.9, y1:b-4}; }
function obMontar(lista){
  const S=TILE_SIZE; OB.g=new Uint8Array(COLS*ROWS); OB.casa=new Uint8Array(COLS*ROWS);
  const marcar=(f,casa)=>{ for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++) if(f(x*S+S/2,y*S+S/2)){ OB.g[y*COLS+x]=1; if(casa) OB.casa[y*COLS+x]=1; } };
  for(const h of HQ){ const p=obPeHQ(h); marcar((a,b)=>a>p.x0&&a<p.x1&&b>p.y0&&b<p.y1,true); }
  const r=RADAR_DOME; if(r&&r.x>0) marcar((a,b)=>Math.abs(a-r.x)<18&&Math.abs(b-r.y-6)<11,true);
  for(const p of lista){ const k=OB_RAIO[p.n]; if(!k||inWater(p.x,p.y)) continue; const q=k.length?k[0]+3:k*p.e/1.3+3, qy=k.length?k[1]+4:q/1.3, cy=p.y-(k.length?k[1]*.6:3); const x0=Math.max(0,(p.x-q)/S|0), x1=Math.min(COLS-1,(p.x+q)/S|0), y0=Math.max(0,(cy-qy)/S|0), y1=Math.min(ROWS-1,(cy+qy)/S|0);
    for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) if(((x*S+S/2-p.x)/q)**2+((y*S+S/2-cy)/qy)**2<1) OB.g[y*COLS+x]=1; }
  OB.on=true;
}
/* onde non pode caer nada sólido: arredor de todo o que hai que alcanzar */
function obReservado(px,py,ex=0){
  const preto=(l,d)=>(l||[]).some(t=>t&&Math.hypot(t.x-px,t.y-py)<d+ex);
  if(preto(typeof TURRETS!=='undefined'&&TURRETS,52)||preto(typeof JEEPS!=='undefined'&&JEEPS,56)||preto(typeof SECTORS!=='undefined'&&SECTORS,64)) return true;
  if(RADAR_DOME&&Math.hypot(RADAR_DOME.x-px,RADAR_DOME.y-py)<70+ex) return true;
  if(Math.abs(px-(RIVER.x1+RIVER.x2)/2)<(RIVER.x2-RIVER.x1)/2+46+ex&&py>BRIDGE.y1-40&&py<BRIDGE.y2+40) return true;
  return HQ.some(h=>px>h.x-90-ex&&px<h.x+h.w+90+ex&&py>h.y-60-ex&&py<h.y+h.h+80+ex);
}
const _macizoVello=macizoEn;
macizoEn=function(x,y){ if(!obFora()) return _macizoVello(x,y); const a=x/TILE_SIZE|0,b=y/TILE_SIZE|0; if(a<0||b<0||a>=COLS||b>=ROWS) return true; return OB.g[b*COLS+a]===1||(OB.pesada&&inWater(x,y)); };
function macizoVeh(x,y){ if(!obFora()) return _macizoVello(x,y); const a=x/TILE_SIZE|0,b=y/TILE_SIZE|0; return !!OB.casa[b*COLS+a]; }
const _rutaVella=rutaInterior;
rutaInterior=function(x0,y0,x1,y1,tab,u){ if(!obFora()) return _rutaVella(x0,y0,x1,y1,tab); OB.pesada=!!(u&&u.heavy); try{ return obRuta(x0,y0,x1,y1); } finally{ OB.pesada=false; } };
function obRuta(x0,y0,x1,y1){
  const S=TILE_SIZE, N=COLS*ROWS, mal=(x,y)=>x<0||y<0||x>=COLS||y>=ROWS||OB.g[y*COLS+x]===1||(OB.pesada&&obAuga(x,y))||(OB.dentro&&!OB.tab&&window._terrainGrid[y][x]===T.DIRT);
  /* en liña recta e sen vadear: nada que calcular */
  if(!macizoEn(x1,y1)&&vistaLibre(x0,y0,x1,y1)&&!crossesRiver(x0,x1)) return [];
  const preto=(a,b)=>{ if(!mal(a,b)) return [a,b]; let m=null,d=1e9; for(let j=-7;j<=7;j++) for(let i=-7;i<=7;i++) if(!mal(a+i,b+j)&&i*i+j*j<d){d=i*i+j*j;m=[a+i,b+j];} return m; };
  const A=preto(x0/S|0,y0/S|0), B=preto(x1/S|0,y1/S|0); if(!A||!B) return null;
  const ini=A[1]*COLS+A[0], fin=B[1]*COLS+B[0]; if(ini===fin) return [];
  /* A*: a auga custa o triplo, así que as lixeiras tamén prefiren a ponte se queda a man */
  const G=new Float32Array(N).fill(Infinity), de=new Int32Array(N).fill(-1), fe=new Uint8Array(N), hp=[], hk=[];
  const mete=(k,f)=>{ let i=hp.length; hp.push(k); hk.push(f); while(i){ const p=(i-1)>>1; if(hk[p]<=f) break; hp[i]=hp[p]; hk[i]=hk[p]; i=p; } hp[i]=k; hk[i]=f; };
  const saca=()=>{ const r=hp[0], k=hp.pop(), f=hk.pop(), n=hp.length; if(n){ let i=0; for(;;){ let c=2*i+1; if(c>=n) break; if(c+1<n&&hk[c+1]<hk[c]) c++; if(hk[c]>=f) break; hp[i]=hp[c]; hk[i]=hk[c]; i=c; } hp[i]=k; hk[i]=f; } return r; };
  const est=k=>{ const a=Math.abs(k%COLS-B[0]), b=Math.abs((k/COLS|0)-B[1]); return Math.max(a,b)+.414*Math.min(a,b); };
  G[ini]=0; mete(ini,est(ini)); let ok=false;
  while(hp.length){ const c=saca(); if(c===fin){ok=true;break;} if(fe[c]) continue; fe[c]=1; const x=c%COLS,y=c/COLS|0;
    for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++){ if(!i&&!j||mal(x+i,y+j)||(i&&j&&(mal(x+i,y)||mal(x,y+j)))) continue; const k=(y+j)*COLS+x+i, g=G[c]+(i&&j?1.414:1)*(obAuga(x+i,y+j)?3:1); if(g<G[k]){ G[k]=g; de[k]=c; mete(k,g+est(k)); } } }
  if(!ok) return null;
  const cel=[]; for(let c=fin;c!==ini;c=de[c]) cel.push(c); cel.reverse();
  const px=c=>c%COLS*S+S/2, py=c=>(c/COLS|0)*S+S/2, out=[]; let ax=x0, ay=y0, i=0;
  const ve=(a,b,c,d)=>vistaLibre(a,b,c,d)&&(OB.pesada||!inWater((a+c)/2,(b+d)/2)||inWater(a,b)||inWater(c,d));
  while(i<cel.length){ let j=i; while(j<cel.length&&ve(ax,ay,px(cel[j]),py(cel[j]))) j++; if(j>=cel.length) break; const k=Math.max(i,j-1); ax=px(cel[k]); ay=py(cel[k]); out.push({x:ax,y:ay}); i=k===i?i+1:k; }
  out.push(!macizoEn(x1,y1)&&vistaLibre(ax,ay,x1,y1)?{x:x1,y:y1}:{x:px(fin),y:py(fin)}); return out;
}
/* ¿Está limpo o tramo para ESTA unidade? Para as pesadas a auga tamén é parede. */
function obTramoLimpo(u,x,y){ OB.pesada=obFora()&&!!u.heavy; try{ return vistaLibre(u.x,u.y,x,y); } finally{ OB.pesada=false; } }
/* SEPARACIÓN BRANDA — o que fan os RTS grandes: ninguén é un muro para ninguén,
   pero dous corpos que se pisan empúxanse. Sen azar, para non romper o determinismo.
   Quen xa chegara ao seu sitio dá por bo o sitio novo: se non, tremería tentando volver. */
const SEP_RAIO = {HEAVY:12, ENGINEER:10, GRUNT:9, SNIPER:8, BOMBARDERO:10};
function separarUnidades(g){
  const l=[]; for(const u of g.units) if(!u.dead&&!u.inside&&!u.inerte&&!u.extraido) l.push(u);
  const quieta=u=>Math.hypot(u.tx-u.x,u.ty-u.y)<16&&!(u.waypoints&&u.waypoints.length>1);
  /* se quen empuxa vai de paso, o posto non se move: apártase e volve a el */
  const move=(u,dx,dy,outraQuieta)=>{ const x=clamp(u.x+dx,8,W-8), y=clamp(u.y+dy,8,H-8), mal=(a,b)=>macizoEn(a,b)||(u.heavy&&inWater(a,b)&&!inWater(u.x,u.y))||(typeof inWall==='function'&&inWall(g,a,b));
    const parada=outraQuieta&&quieta(u), ax=u.x, ay=u.y;
    if(!mal(x,y)){ u.x=x; u.y=y; } else if(!mal(x,u.y)) u.x=x; else if(!mal(u.x,y)) u.y=y;
    if(parada){ u.tx+=u.x-ax; u.ty+=u.y-ay; } };
  for(let i=0;i<l.length;i++) for(let j=i+1;j<l.length;j++){ const a=l[i], b=l[j], R=(SEP_RAIO[a.cls]||9)+(SEP_RAIO[b.cls]||9); let dx=b.x-a.x, dy=(b.y-a.y)*1.25; if(dx>R||dx<-R||dy>R||dy<-R) continue;
    let d=Math.hypot(dx,dy); if(d>=R) continue; if(d<.5){ const t=(i*2.399+j)%6.283; dx=Math.cos(t); dy=Math.sin(t); d=1; }
    /* o pesado cede menos; de fronte, cada un sae un pouco pola súa dereita */
    const f=Math.min(.9,(R-d)*.10), ma=a.heavy?1:2, mb=b.heavy?1:2, ux=dx/d, uy=dy/d, lx=-uy*.35, ly=ux*.35, ka=ma/(ma+mb), kb=mb/(ma+mb);
    const qa=quieta(a), qb=quieta(b); move(a,(-ux+lx)*f*ka*1.4,(-uy+ly)*f*ka*1.1,qb); move(b,(ux-lx)*f*kb*1.4,(uy-ly)*f*kb*1.1,qa); }
}
