/* ============================================================
   TORRETAS OCUPABLES (v0.8)
   ============================================================ */
function tickTurrets(g){
  for(const tu of g.turrets){
    if(tu.destroyed) continue;
    if(tu.cool>0) tu.cool--;
    /* Procesar intento de entrada: unidade aliada cerca con intent */
    for(const u of g.units){
      if(u.dead) continue;
      if(u.intentEnterTurret === tu){
        const d = Math.hypot(u.x-tu.x, u.y-tu.y);
        if(d < 14 && !tu.occupant && !tu.destroyed){
          /* Ocupar — calquera equipo se a torreta está baleira; o team aliña ao novo dono */
          tu.occupant = u;
          tu.team = u.team;
          u.inside = tu;
          u.x = tu.x; u.y = tu.y;
          u.intentEnterTurret = null;
          /* Transferir selección á estructura */
          if(u.sel){ u.sel = false; tu.sel = true; }
          if(u.team===PT){
            radio(TXT('r.ocupouTorreta', {n:u.name}), '#7fdc7f');
            if(typeof sfx==='function') sfx('order_confirm');
          }
        } else if(tu.occupant && tu.occupant.team !== u.team){
          /* Outro equipo xa a ocupou — cancelar */
          u.intentEnterTurret = null;
        }
      }
    }
    /* Se está ocupada, disparar a inimigos en rango */
    if(tu.occupant && !tu.occupant.dead && tu.team>=0){
      let foe = null, fd = 1e9;
      for(const v of g.units){
        if(v.dead || v.team===tu.team) continue;
        if(v.inside || v._sumido > g.t) continue;  /* non disparar a unidades dentro doutra torreta */
        const d = Math.hypot(v.x-tu.x, v.y-tu.y);
        if(d < fd && d <= tu.rng){ foe = v; fd = d; }
      }
      /* Rotar suavemente cara o obxectivo (sprite natural apunta cara sur = π/2) */
      if(foe){
        const angleToFoe = Math.atan2(foe.y - tu.y, foe.x - tu.x);
        const target = angleToFoe - Math.PI/2;
        /* Camiño máis curto na circunferencia */
        let diff = target - tu.angle;
        while(diff > Math.PI) diff -= 2*Math.PI;
        while(diff < -Math.PI) diff += 2*Math.PI;
        tu.angle += diff * 0.18;
        /* Só dispara cando o cañón está case aliñado (±20°) */
        const aligned = Math.abs(diff) < 0.35;
        if(aligned && tu.cool<=0){
          tu.cool = tu.fireRate; sfxT('shot_turret', 85);
          const _dCobT = habRecibe(foe, enCobertura(foe, {x:tu.x, y:tu.y, cls:''}, g) ? tu.dmg * 0.75 : tu.dmg, g);
          foe.hp -= _dCobT;
          if(foe.act) foe.act.dmgTaken += _dCobT;
          /* Boca do cañón: 18px desde o centro na dirección do foe */
          const mx = tu.x + Math.cos(angleToFoe) * 18;
          const my = tu.y + Math.sin(angleToFoe) * 18;
          g.tracers.push({x1:mx,y1:my,x2:foe.x,y2:foe.y,t:8,team:tu.team});
          if(foe.hp<=0 && !foe.dead && !cheatDeath(foe, g) && !habSalva(foe, g)){
            foe.dead = true;
            foe.deathCause = 'torreta';  /* (v0.12) memoria */
            if(typeof efxDesmontar === 'function') efxDesmontar(foe, 'torreta');
            if(tu.occupant) tu.occupant.kills++;
            g.kills[tu.team]++;
            if(foe.team !== PT) dropScrap(g, foe.x, foe.y, CHATARRA_VALUES[foe.cls] || 5);
            if(foe.team===PT){
              const place = (typeof placeAt==='function')?placeAt(foe.x,foe.y):'campo';
              g.remains.push({ x:foe.x, y:foe.y, unit:foe, timer:90*60, secured:false, place });
            }
          }
        }
      }
      /* (v0.17.1) Sen infantería en rango: atacar VEHÍCULOS inimigos (anti spawn-camp) */
      if(!foe && g.vehicles && tu.cool <= 0){
        let vf = null, vd = 1e9;
        for(const vv of g.vehicles){
          if(vv.destroyed || vv.team === tu.team || vv.team === -1) continue;
          if(vv.team === 2 && !vv.occupant) continue;   /* (v0.62.1) balón neutro baleiro */
          const d = Math.hypot(vv.x - tu.x, vv.y - tu.y);
          if(d <= tu.rng && d < vd){ vf = vv; vd = d; }
        }
        if(vf){
          const ang = Math.atan2(vf.y - tu.y, vf.x - tu.x);
          let df = (ang - Math.PI/2) - tu.angle;
          while(df > Math.PI) df -= 2*Math.PI;
          while(df < -Math.PI) df += 2*Math.PI;
          tu.angle += df * 0.18;
          if(Math.abs(df) < 0.35){
            tu.cool = tu.fireRate; sfxT('shot_turret', 85);
            const sp = vf.tipo === 'TANQUE' ? 0.85 : 0.70;
            if(vf.occupant && !vf.occupant.dead){
              vf.hp -= tu.dmg * sp;
              vf.occupant.hp -= tu.dmg * (1 - sp);
              if(vf.occupant.hp <= 0){
                const dead = vf.occupant;
                dead.dead = true; dead.deathCause = 'torreta';
                g.kills[tu.team]++;
                vf.occupant = null;
                if(dead.team !== PT) dropScrap(g, vf.x, vf.y, CHATARRA_VALUES[dead.cls] || 5);
              }
            } else vf.hp -= tu.dmg;
            const mx = tu.x + Math.cos(ang) * 18, my = tu.y + Math.sin(ang) * 18;
            g.tracers.push({x1:mx, y1:my, x2:vf.x, y2:vf.y, t:8, team:tu.team});
          }
        }
      }
    }
    /* (O dano contra a torreta xestiónase desde tickUnits, na IA de cada unidade) */
    /* Se a torreta cae → roll de supervivencia do ocupante (v0.12) */
    if(tu.hp <= 0 && !tu.destroyed){
      tu.destroyed = true;
      sfxT('expl_struct', 150); addShake(g, 5.5);
      dropScrap(g, tu.x, tu.y, CHATARRA_VALUES.torreta);
      if(tu.occupant){
        const u = tu.occupant;
        tu.occupant = null;
        tu.sel = false;
        resolveEjection(u, tu.x, tu.y, 'torreta', g);
      }
      tu.team = -1;
    }
  }
  /* IA inimiga: monitoriza continuamente a torreta vermella e reasigna canto quede baleira */
  if(g.modo === 'pvp') return;   /* (v0.35) en duelo, as torretas ocúpaas o XOGADOR 2, non a IA */
  const tRed = g.turrets.find(t=>t.id.startsWith('T_ROJO') && !t.destroyed && !t.occupant);
  if(tRed && !tRed.occupant && g.t > 60*4){
    /* ¿Algunha unidade vermella xa vai cara a torreta? */
    const someoneGoing = g.units.some(u =>
      u.team===ET && !u.dead && !u.inside && u.intentEnterTurret === tRed
    );
    if(!someoneGoing){
      /* Asignar a unidade vermella libre máis cercana */
      const candidates = g.units.filter(u =>
        u.team===ET && !u.dead && !u.inside && !u.intentEnterTurret
      );
      if(candidates.length >= 1){
        const closest = candidates.sort((a,b)=>dist(a,tRed)-dist(b,tRed))[0];
        closest.intentEnterTurret = tRed;
        if(typeof orderMove==='function') orderMove(closest, tRed.x, tRed.y);
      }
    }
  }
}

/* ============================================================
   VEHÍCULOS OCUPABLES (v0.10) — Jeeps móbiles
   ============================================================ */
function tickVehicles(g){
  if(!g.vehicles) return;
  for(const v of g.vehicles){
    if(v.destroyed) continue;
    if(v.cool > 0) v.cool--;

    /* Procesar intent de entrada (mesma lóxica das torretas) */
    for(const u of g.units){
      if(u.dead) continue;
      if(u.intentEnterVehicle === v){
        const d = Math.hypot(u.x-v.x, u.y-v.y);
        if(d < 18 && !v.occupant && !v.destroyed){
          /* Ocupar — calquera equipo pode tomar un vehículo baleiro */
          v.occupant = u;
          v.team = u.team;
          u.inside = v;
          u.x = v.x; u.y = v.y;
          u.intentEnterVehicle = null;
          /* Transferir selección á estructura para que o xogador vexa o panel do jeep */
          if(u.sel){ u.sel = false; v.sel = true; }
          if(u.team === PT){
            radio(TXT(VEHTXT(v, 'r.ocupouJeep'), {n:u.name}), '#7fdc7f');
            if(typeof sfx==='function') sfx('order_confirm');
          }
        } else if(v.occupant && v.occupant.team !== u.team){
          u.intentEnterVehicle = null;
        }
      }
    }

    /* Se está ocupado: pode moverse e dispara a inimigos en rango */
    if(v.occupant && !v.occupant.dead && v.team >= 0){
      /* Se hai waypoints e chegou ao actual, pasar ao seguinte */
      if(v.waypoints && v.waypoints.length > 0){
        const w = v.waypoints[0];
        if(Math.hypot(v.x - w.x, v.y - w.y) < 18){
          v.waypoints.shift();
          if(v.waypoints.length > 0){
            v.tx = v.waypoints[0].x;
            v.ty = v.waypoints[0].y;
          }
        }
      }
      /* Movemento: se hai destino (tx, ty) e non está xa alí, móvese cara el */
      const dx = v.tx - v.x, dy = v.ty - v.y;
      const dst = Math.hypot(dx, dy);
      const moving = dst > 5;
      /* (v0.17.2) O TANQUE avanza á parte: só cara ADIANTE, tras encarar (ver abaixo) */
      if(dst > 3 && v.tipo !== 'TANQUE'){
        /* Non entrar en auga */
        const nx = v.x + (dx/dst) * v.spd;
        const ny = v.y + (dy/dst) * v.spd;
        const vbw = inWall(g, nx, ny);
        if(vbw){ v._blockingWall = vbw; }
        /* (v1.01) O formigón dun interior tamén para os vehículos. Sen
           isto o tanque atravesaba o edificio, e como O PILOTO VAI
           DENTRO (v.occupant.x = v.x) arrastraba unha unidade viva ao
           medio da masa maciza. Era a última fuga que quedaba e só saía
           nas partidas que chegaban a producir un tanque. */
        else if(typeof macizoVeh === 'function' && macizoVeh(nx, ny)){ v.tx = v.x; v.ty = v.y; }
        else if(!inWater(nx, ny)){
          v._blockingWall = null;
          v.x = nx; v.y = ny;
          /* O piloto vai dentro: actualiza tamén a súa posición */
          v.occupant.x = v.x; v.occupant.y = v.y;
        } else {
          /* Auga no medio: parar (o xogador terá que reorientar) */
          v.tx = v.x; v.ty = v.y;
        }
      }
      /* Buscar foe en rango */
      let foe = null, fd = 1e9;
      for(const e of g.units){
        if(e.dead || e.team === v.team || e.inside || e._sumido > g.t) continue;
        const d = Math.hypot(e.x - v.x, e.y - v.y);
        if(d < fd && d <= v.rng){ foe = e; fd = d; }
      }
      /* Rotación intencionada:
         - Movendo: capó cara o destino. Como o sprite ten orientación natural
           "capó cara OESTE", v.angle = atan2(destino) + π fai que o sprite
           rote π e o capó pase a apuntar ao destino correcto.
         - Parado con foe: metralleta cara o foe. A metralleta está na
           traseira (lado leste do sprite natural), así que v.angle = atan2(foe)
           pon o sprite sen rotación adicional e a metralleta apunta ao foe. */
      /* (v0.20.1) TANQUE anti-vehículo: o blindado inimigo é a prioridade máxima */
      let vfoe = null, vfd = 1e9;
      /* (v0.62.2, regra de Agarfal ben lida agora): o JEEP tamén pode roer
         vehículos e estruturas — POUCO dano e só se non hai infantería á vista */
      if(v.tipo === 'TANQUE' || (v.tipo === 'JEEP' && !foe)){
        for(const w of g.vehicles){
          if(w === v || w.destroyed || w.team === v.team || w.team === -1) continue;
          if(w.team === 2 && !w.occupant) continue;   /* (v0.62.1) o balón baleiro non se toca */
          const d = Math.hypot(w.x - v.x, w.y - v.y);
          if(d <= v.rng && d < vfd){ vfoe = w; vfd = d; }
        }
      }
      /* (v0.17.1) Obxectivo estructural do TANQUE se non hai foe de infantería */
      let structT = null, structType = null;
      if((v.tipo === 'TANQUE' || v.tipo === 'JEEP') && !foe && !vfoe){
        let sd = 1e9;
        for(const tt of g.turrets){
          if(tt.destroyed || tt.team === v.team || tt.team === -1) continue;
          const d = Math.hypot(tt.x - v.x, tt.y - v.y);
          if(d <= v.rng && d < sd){ structT = tt; structType = 'tur'; sd = d; }
        }
        if(!structT){
          const hqF = g.hq[1 - v.team];
          const d = Math.hypot(hqF.x + hqF.w/2 - v.x, hqF.y + hqF.h/2 - v.y);
          if(d <= v.rng + 30){ structT = hqF; structType = 'hq'; }
        }
        if(!structT && v._blockingWall && !v._blockingWall.destroyed){
          const d = Math.hypot(v._blockingWall.x - v.x, v._blockingWall.y - v.y);
          if(d <= v.rng + 12){ structT = v._blockingWall; structType = 'wall'; }
        }
      }
      let targetAngle = v.angle;
      if(v.tipo === 'TANQUE'){
        /* (v0.17.2/v0.20.1) A torre é FIXA: xira o tanque enteiro cara ao que importa.
           Prioridade: VEHÍCULO inimigo > infantería > estructura > rumbo. */
        if(vfoe){
          targetAngle = Math.atan2(vfoe.y - v.y, vfoe.x - v.x);
        } else if(foe){
          targetAngle = Math.atan2(foe.y - v.y, foe.x - v.x);
        } else if(structT){
          const sx2 = structType === 'hq' ? structT.x + structT.w/2 : structT.x;
          const sy2 = structType === 'hq' ? structT.y + structT.h/2 : structT.y;
          targetAngle = Math.atan2(sy2 - v.y, sx2 - v.x);
        } else if(moving){
          targetAngle = Math.atan2(dy, dx);
        }
      } else if(moving){
        /* O sprite do jeep mira ao OESTE (+π) */
        targetAngle = Math.atan2(dy, dx) + Math.PI;
      } else if(foe){
        targetAngle = Math.atan2(foe.y - v.y, foe.x - v.x);
      }
      let diff = targetAngle - v.angle;
      while(diff > Math.PI) diff -= 2*Math.PI;
      while(diff < -Math.PI) diff += 2*Math.PI;
      v.angle += diff * (v.tipo==='TANQUE' ? 0.05 * (1 + ((v.occupant && v.occupant.skillVehFire)||0)*2) : 0.18);

      /* (v0.17.2) Avance do TANQUE: sempre cara ADIANTE no sentido do cañón.
         Só avanza se está aproximadamente encarado co destino e sen combate en rango
         (con inimigo diante, detense e bate; o xiro lento é a súa debilidade). */
      if(v.tipo === 'TANQUE' && dst > 3 && !foe && !vfoe && !structT && Math.abs(diff) < 0.5){
        const nx = v.x + Math.cos(v.angle) * v.spd;
        const ny = v.y + Math.sin(v.angle) * v.spd;
        const vbw2 = inWall(g, nx, ny);
        if(vbw2){ v._blockingWall = vbw2; }
        else if(typeof macizoVeh === 'function' && macizoVeh(nx, ny)){ v.tx = v.x; v.ty = v.y; }
        else if(!inWater(nx, ny)){
          v._blockingWall = null;
          v.x = nx; v.y = ny;
          v.occupant.x = v.x; v.occupant.y = v.y;
        } else {
          v.tx = v.x; v.ty = v.y;
        }
      }

      /* (v0.17.1) TANQUE: só dispara coa torreta encarada (±20°). Xiro lento = flanqueo real */
      const encarado = v.tipo !== 'TANQUE' || Math.abs(diff) < 0.35;
      /* (v0.20.1) Duelo de blindados: dano completo, split 85/15 ao piloto (70/30 se jeep) */
      if(vfoe && v.cool <= 0 && encarado){
        v.cool = Math.round(v.fireRate / (1 + ((v.occupant && v.occupant.skillVehFire) || 0)));
        const _kJeep = v.tipo === 'JEEP' ? 0.3 : 1;   /* (v0.62.2) metralleta pica, non fura */
        const sp = vfoe.tipo === 'TANQUE' ? 0.85 : 0.70;
        if(vfoe.occupant && !vfoe.occupant.dead){
          vfoe.hp -= v.dmg * _kJeep * sp;
          vfoe.occupant.hp -= v.dmg * _kJeep * (1 - sp);
          if(vfoe.occupant.hp <= 0){
            const dead = vfoe.occupant;
            dead.dead = true; dead.deathCause = 'TANQUE';
            if(typeof efxDesmontar === 'function') efxDesmontar(dead, 'TANQUE');
            g.kills[v.team]++;
            vfoe.occupant = null;
            if(dead.team !== PT) dropScrap(g, vfoe.x, vfoe.y, CHATARRA_VALUES[dead.cls] || 5);
            if(dead.team === 0) radioSay('fallen', dead, {place: placeAt(dead.x, dead.y)}, '#ff5340');
          }
        } else {
          vfoe.hp -= v.dmg * _kJeep * sp;
        }
        const _tq = v.tipo === 'TANQUE', bx = v.x + Math.cos(v.angle) * (_tq?38:28), by = v.y + Math.sin(v.angle) * (_tq?38:28) - (_tq?16:0);
        g.tracers.push({x1:bx, y1:by, x2:vfoe.x, y2:vfoe.y, t:8, team:v.team});
        v._revealT = g.t;
        sfxT('shot_tank', 110);
        addShake(g, 2.2);
      }
      /* Ataque a estructuras do TANQUE: 50% de dano */
      if(structT && v.cool <= 0 && encarado){
        v.cool = Math.round(v.fireRate / (1 + ((v.occupant && v.occupant.skillVehFire) || 0))); sfxT(v.tipo==='TANQUE'?'shot_tank':'shot_jeep', 110); v._revealT = g.t; if(v.tipo==='TANQUE') addShake(g, 2.2);
        const dS = v.dmg * 0.5 * (v.tipo === 'JEEP' ? 0.3 : 1);   /* (v0.62.2) o jeep pica na chapa */
        if(structType === 'wall'){
          damageWall(g, structT, dS);
        } else if(structType === 'hq'){
          const hqIdx2 = g.hq.indexOf(structT);
          if(hqEscudado(g, hqIdx2)){ avisoEscudo(g, hqIdx2, v.team); }
          else { structT.hp -= dS; structT.lastDamageT = g.t; }
        } else {
          if(structT.occupant && !structT.occupant.dead){
            structT.hp -= dS * 0.7;
            structT.occupant.hp -= dS * 0.3;
            if(structT.occupant.hp <= 0){
              const dead = structT.occupant;
              dead.dead = true; dead.deathCause = 'TANQUE';
            if(typeof efxDesmontar === 'function') efxDesmontar(dead, 'TANQUE');
              g.kills[v.team]++;
              structT.occupant = null;
              if(dead.team !== PT) dropScrap(g, structT.x, structT.y, CHATARRA_VALUES[dead.cls] || 5);
            }
          } else structT.hp -= dS;
        }
        const sx2 = structType === 'hq' ? structT.x + structT.w/2 : structT.x;
        const sy2 = structType === 'hq' ? structT.y + structT.h/2 : structT.y;
        const _tq = v.tipo === 'TANQUE', bx = v.x + Math.cos(v.angle) * (_tq?38:28), by = v.y + Math.sin(v.angle) * (_tq?38:28) - (_tq?16:0);
        g.tracers.push({x1:bx, y1:by, x2:sx2, y2:sy2, t:8, team:v.team});
      }
      if(foe && v.cool <= 0 && encarado){
        v.cool = Math.round(v.fireRate / (1 + ((v.occupant && v.occupant.skillVehFire) || 0))); sfxT(v.tipo==='TANQUE'?'shot_tank':'shot_jeep', 110); v._revealT = g.t; if(v.tipo==='TANQUE') addShake(g, 2.2);
        const _dCobV = habRecibe(foe, enCobertura(foe, {x:v.x, y:v.y, cls:''}, g) ? v.dmg * 0.75 : v.dmg, g);
        foe.hp -= _dCobV;
        if(foe.act) foe.act.dmgTaken += _dCobV;
        /* Boca do cañón: punta do tubo coa rotación real (28px no tanque) */
        const barrel = v.tipo === 'TANQUE' ? 38 : 16;   /* o canón en tinta chega máis lonxe e vai alto */
        const mx = v.x + Math.cos(v.angle) * barrel;
        const my = v.y + Math.sin(v.angle) * barrel - (v.tipo === 'TANQUE' ? 16 : 0);
        g.tracers.push({x1:mx, y1:my, x2:foe.x, y2:foe.y, t:8, team:v.team});
        if(foe.hp <= 0 && !foe.dead && !cheatDeath(foe, g) && !habSalva(foe, g)){
          foe.dead = true;
          foe.deathCause = (v.tipo==='TANQUE') ? 'TANQUE' : 'jeep';  /* (v0.12) memoria */
          if(v.occupant) v.occupant.kills++;
          g.kills[v.team]++;
          if(foe.team !== PT) dropScrap(g, foe.x, foe.y, CHATARRA_VALUES[foe.cls] || 5);
          if(foe.team === PT){
            const place = (typeof placeAt === 'function') ? placeAt(foe.x, foe.y) : 'campo';
            g.remains.push({ x:foe.x, y:foe.y, unit:foe, timer:90*60, secured:false, place });
          }
        }
      }
    }

    /* Se o vehículo cae → destruír, roll de supervivencia do ocupante (v0.12) */
    if(v.hp <= 0 && !v.destroyed){
      v.destroyed = true;
      sfxT('expl_struct', 150); addShake(g, 5.5);
      dropScrap(g, v.x, v.y, CHATARRA_VALUES.jeep);
      if(v.occupant){
        const u = v.occupant;
        v.occupant = null;
        v.sel = false;
        v.tx = v.x; v.ty = v.y;
        resolveEjection(u, v.x, v.y, v.tipo === 'TANQUE' ? 'tanque' : 'jeep', g);
      }
      v.team = -1;
    }
  }

  /* IA inimiga: monitoriza J_ROJO igual ca T_ROJO */
  const jRed = g.vehicles ? g.vehicles.find(j => j.id.startsWith('J_ROJO') && !j.destroyed && !j.occupant) : null;
  if(jRed && !jRed.occupant && g.t > 60*5 && g.modo !== 'pvp'){   /* (v0.35) o jeep é do xogador 2 */
    const someoneGoing = g.units.some(u =>
      u.team === ET && !u.dead && !u.inside && u.intentEnterVehicle === jRed
    );
    if(!someoneGoing){
      const candidates = g.units.filter(u =>
        u.team === ET && !u.dead && !u.inside && !u.intentEnterTurret && !u.intentEnterVehicle
      );
      if(candidates.length >= 1){
        const closest = candidates.sort((a,b) => dist(a, jRed) - dist(b, jRed))[0];
        closest.intentEnterVehicle = jRed;
        if(typeof orderMove === 'function') orderMove(closest, jRed.x, jRed.y);
      }
    }
  }
  /* Cando un jeep inimigo está ocupado, dálle ó condutor un destino útil:
     un sector inimigo cercano ou o HQ aliado */
  if(g.vehicles && g.modo !== 'pvp'){   /* (v0.35) en duelo conduce o xogador 2, non a IA */
    for(const veh of g.vehicles){
      if(veh.destroyed || !veh.occupant || veh.team !== ET) continue;
      /* Cada 90 frames asignar novo destino */
      if(g.t % 90 !== 0) continue;
      /* Buscar sector non controlado polo equipo 1 cercano */
      let targetX = g.hq[PT].x + g.hq[PT].w/2, targetY = g.hq[PT].y + g.hq[PT].h/2;
      let bestD = 1e9;
      for(const s of g.sectors){
        if(s.owner === ET) continue;
        const d = Math.hypot(s.x - veh.x, s.y - veh.y);
        if(d < bestD){ bestD = d; targetX = s.x; targetY = s.y; }
      }
      /* Se require cruzar río, vai pola ponte primeiro */
      if(crossesRiver(veh.x, targetX)){
        veh.waypoints = [{x:BRIDGE_CENTER.x, y:BRIDGE_CENTER.y}, {x:targetX, y:targetY}];
        veh.tx = BRIDGE_CENTER.x; veh.ty = BRIDGE_CENTER.y;
      } else {
        veh.waypoints = [];
        veh.tx = targetX; veh.ty = targetY;
      }
    }
  }
}

function tickSectors(g){
  for(const s of g.sectors){
    let n0=0, n1=0, e0=0;
    let capturing0 = null;  /* unidad propia para registrar evento */
    for(const u of g.units){
      if(u.dead) continue;
      if(dist(u,s)<s.r){
        if(u.team===PT){ n0++; if(u.eng)e0+=2; capturing0=capturing0||u; }
        else n1++;
      }
    }
    const prevOwner = s.owner;
    if(n0>0 && n1===0){
      s.prog += (n0+e0)*0.18;
      /* (v0.15) CONQUISTADOR: as unidades coa skill capturan máis rápido */
      for(const cu of g.units){
        if(!cu.dead && cu.team===PT && !cu.inside && cu.skillCap && dist(cu,s)<s.r) s.prog += 0.18 * cu.skillCap;
      }
      if(s.prog>=100 && s.owner!==PT){
        s.owner=PT; s.prog=100;
        sfx('order_confirm');
        if(prevOwner!==PT && capturing0){
          radioSay('captured_sector', capturing0, {place:s.place, sectorId:s.id}, '#7fdc7f');
          /* Registrar evento en todas las unidades azules dentro del sector */
          for(const u of g.units){
            if(u.dead||u.team!==PT) continue;
            if(dist(u,s)<s.r){
              logEvent(u, {type:'CAPTURO_SECTOR', place:s.place});
              if(u.team === PT) sfx('capture');
              u.capturesThisOp = (u.capturesThisOp||0) + 1;
              if(u.act) u.act.caps++;
            }
          }
        }
      }
    } else if(n1>0 && n0===0){
      s.prog -= n1*0.18;
      if(s.prog<=-100 && s.owner!==ET){
        s.owner=ET; s.prog=-100;
        radioSay('sector_lost', null, {sectorId:s.id}, '#ff5340');
      }
    }
    s.prog=clamp(s.prog,-100,100);
  }
}

function tickRadar(g){
  if(!g.radar || g.radar.oculto) return;
  const r = g.radar;
  /* Quién hay en el radio de captura */
  let n0 = 0, n1 = 0;
  for(const u of g.units){
    if(u.dead) continue;
    const d = Math.hypot(u.x - r.x, u.y - r.y);
    if(d < r.capRadius){
      if(u.team === PT) n0 += (u.eng ? 2 : 1);
      else             n1 += (u.eng ? 2 : 1);
    }
  }
  const prevOwner = r.owner;
  if(n0 > 0 && n1 === 0){
    r.prog += n0 * 0.22;
    if(r.prog >= 100 && r.owner !== PT){
      r.owner = PT; r.prog = 100;
      radioSay('radar_captured_blue', null, {}, '#7fdc7f');
      sfx('order_confirm');
      if(typeof vozMando === 'function') vozMando('r.radarNoso', TXT('r.radarNoso'));
      announceRecurring(g);
    }
  } else if(n1 > 0 && n0 === 0){
    r.prog -= n1 * 0.22;
    if(r.prog <= -100 && r.owner !== ET){
      r.owner = ET; r.prog = -100;
      if(prevOwner === 0){
        radioSay('radar_captured_red', null, {}, '#ff5340');
        if(typeof vozMando === 'function') vozMando('r.radarDeles', TXT('r.radarDeles'));
      } else {
        radioSay('radar_neutral', null, {}, '#ff8');
      }
    }
  }
  r.prog = clamp(r.prog, -100, 100);
}

/* Anuncia los enemigos recurrentes en el campo cuando el bando azul tiene el radar */
function announceRecurring(g){
  const recurrentEnemies = g.units.filter(u =>
    u.team === ET && !u.dead && u.traits.includes('VUELVE_A_POR_TI')
  );
  for(const r of recurrentEnemies){
    radioSay('recurring_announce', null, {name: r.name, appearances: r.appearances}, '#ffd24a');
  }
}

function tickEnd(g){
  if(g.over) return;
  if(typeof diarioVixiarBaixa === 'function') diarioVixiarBaixa(g);   /* (v0.64) o arquiveiro observa */
  /* (v1.04) A CONDICIÓN DE VITORIA É O OBXECTIVO DA MISIÓN.

     O que había debaixo —tirar o HQ inimigo— non é "a regra do xogo":
     é a regra do MODO LIBRE, escrita no sitio onde tiña que haber unha
     pregunta. Unha operación de campaña declara a súa e respóndese
     aquí; se non hai operación, todo segue igual que sempre. */
  if(typeof opActiva === 'function' && opActiva()){
    opTick(g);
    const r = opResultado(g);
    if(r){ g.over = true; g.result = r; }
    /* E PROGRAMAR O PECHE. Este `return` saltaba a liña do final desta
       función que chama a endBattle, así que ao cumprir o obxectivo a
       operación remataba por dentro e a pantalla quedaba parada para
       sempre: sen informe, sen mensaxe e sen nada que premer.
       Espérase un pouco máis se hai un diálogo aberto —a última liña da
       misión dise ANTES do informe, non por baixo del. */
    if(g.over && !g._pecheProgramado){
      g._pecheProgramado = true;
      const pechar = () => {
        if(window._opPausa){ setTimeout(pechar, 200); return; }
        endBattle(g);
      };
      setTimeout(pechar, 700);
    }
    return;
  }
  if(g.hq[ET].hp<=0){ g.over=true; g.result='victory'; g._munKO = g.modo === 'mundial'; }
  else if(g.hq[PT].hp<=0){ g.over=true; g.result='defeat'; g._munKO = g.modo === 'mundial'; }
  /* (v0.60) MUNDIAL: reloxo de 90', GOLES por manter a maioría de sectores */
  if(!g.over && g.modo === 'mundial' && window._mundial){
    const M = window._mundial;
    M.matchT++;
    /* (v0.61) comentarista: PRIMEIRO DERRIBO do partido */
    if(!M._firstBlood && (g.kills[0] + g.kills[1]) > 0){
      M._firstBlood = true;
      const _txtFB = TXT(g.kills[PT] > 0 ? 'mun.primeiroNoso' : 'mun.primeiroSeu');
      radio(_txtFB, '#7fd0ff');
      if(typeof vozComentarista === 'function') vozComentarista('mun.primeiro', _txtFB);
    }
    /* (v0.61) aviso do último minuto */
    if(!M._aviso85 && M.matchT >= 85 * MUN_MIN_TICKS){
      M._aviso85 = true;
      radio(TXT('mun.minuto85'), '#7fd0ff');
      if(typeof vozComentarista === 'function') vozComentarista('mun.minuto85', TXT('mun.minuto85'));
    }
    /* (v0.61.1) SUBSTITUCIÓNS DA IA: mesmo regulamento — ata 3 cambios,
       só repoñendo mortos, nunca as vermellas, tope de 11 vivos */
    if(M.matchT % 240 === 0 && (M.subsRival || 0) < MUN_SUBS_MAX){
      const vivosET = g.units.filter(u => u.team === ET && !u.dead).length;
      const morto = g.units.find(u => u.team === ET && u.dead &&
        !u._substituido && !M.vermellasRival.includes(u.id));
      if(morto && vivosET < MUN_XI){
        morto._substituido = true;
        M.subsRival = (M.subsRival || 0) + 1;
        const sp = nudgeSpawn(g, ET, ET === 0 ? g.hq[0].x + g.hq[0].w + 30 : g.hq[1].x - 30, g.hq[ET].y + 10);
        const u = mkUnit(ET, morto.cls, sp.x, sp.y, null);
        const k2 = 1 + 0.06 * M.ronda;
        u.max = Math.round(u.max * k2); u.hp = u.max;
        if(u.dmg) u.dmg = u.dmg * k2;
        g.units.push(u);
        radio(TXT('mun.cambioRival', {sae: morto.name, entra: u.name, n: M.subsRival}), '#7fd0ff');
      }
    }
    let s0 = 0, s1 = 0;
    for(const s of g.sectors){ if(s.owner === 0) s0++; else if(s.owner === 1) s1++; }
    const lider = s0 > s1 ? 0 : s1 > s0 ? 1 : -1;
    if(lider === -1){ M.golProg[0] = 0; M.golProg[1] = 0; }
    else {
      M.golProg[1 - lider] = 0;
      /* (v0.62.1) A PALLIZADA MARCA MÁIS: o progreso escala coa DIFERENZA
         de sectores (+1 → 45s por gol; +2 → 22s; dominancia total → ~11s).
         Resposta ao 1-1 de Agarfal dominando todo o mapa. */
      M.golProg[lider] += Math.min(4, Math.max(1, s0 > s1 ? s0 - s1 : s1 - s0));   /* teito ×4: gol cada ~11s como moito */
      if(M.golProg[lider] >= MUN_GOL_TICKS){
        M.golProg[lider] = 0;
        const iaAtras = M.goles[lider] < M.goles[1 - lider];   /* ía perdendo antes deste gol? */
        M.goles[lider]++;
        const empataOuAdianta = iaAtras && M.goles[lider] >= M.goles[1 - lider];
        const _txtGol = lider === PT ? TXT('mun.gol', {g: M.goles[PT], r: M.goles[1-PT]})
                                     : TXT('mun.golRival', {g: M.goles[PT], r: M.goles[1-PT]});
        radio(_txtGol, '#7fd0ff');
        if(typeof vozComentarista === 'function') vozComentarista(lider === PT ? 'mun.gol' : 'mun.golRival', _txtGol);
        if(empataOuAdianta){ radio(TXT('mun.remontada'), '#7fd0ff');
          if(typeof vozComentarista === 'function') vozComentarista('mun.remontada', TXT('mun.remontada')); }
      }
    }
    if(M.matchT >= MUN_MATCH_TICKS){
      g.over = true;
      const gf = M.goles[PT], gc = M.goles[1 - PT];
      g.result = gf > gc ? 'victory' : gf < gc ? 'defeat' : 'draw';
      const _txtFin = TXT('mun.final', {g: gf, r: gc});
      radio(_txtFin, '#7fd0ff');
      if(typeof vozComentarista === 'function') vozComentarista('mun.final', _txtFin);
    }
  }
  if(g.over) setTimeout(()=>endBattle(g), 700);
}

/* ---------- Render ---------- */
const cv=$('cv'), ctx=cv.getContext('2d');
/* ============================================================
   (v0.50.1) SPRITES DE UNIDADE VOXEL — porte do banco de probas
   (unit_lab/proto.py, validado visualmente). Sprite 16x18 centrado
   en (u.x, u.y). 2 frames de andar. face=-1 espella horizontalmente.
   ============================================================ */
/* (v0.51) cores VIVAS + contorno: a betatester dixo que se vían pouco no mapa.
   Estudo comparativo A/B/C/D sobre o terreo real: gañou contorno+vivas. */
const ROBOT_TEAM = {
  0: {base:'#4a8ad8', light:'#74b2ff', dark:'#2c5a94', side:'#1e3f68'},
  1: {base:'#d84a3c', light:'#ff7862', dark:'#942e24', side:'#661f18'},
  2: {base:'#9aa0a8', light:'#c8ced6', dark:'#5a5e64', side:'#404348'},
};
const ROBOT_METAL = {base:'#9aa0a8', light:'#c8ced6', dark:'#5a5e64', side:'#3d4045'};
const ROBOT_OUTLINE = '#10160a';
const ROBOT_EYE = '#7fe8e8';
function drawRobot(ctx, ux, uy, cls, team, frame, face){
  const p = ROBOT_TEAM[team] || ROBOT_TEAM[2], M = ROBOT_METAL;
  const ox = ux - 8, oy = uy - 9, cx = ux, fy = oy + 17;
  const _rects = [];
  const R = (x, y, w, h, c) => {
    if(face < 0) x = 2*cx - x - w;
    _rects.push([x, y, w, h, c]);
  };
  const _flush = () => {
    /* contorno: silueta desprazada nas 4 direccións, en escuro */
    ctx.fillStyle = ROBOT_OUTLINE;
    for(const [x, y, w, h] of _rects){
      ctx.fillRect(x-1, y, w, h); ctx.fillRect(x+1, y, w, h);
      ctx.fillRect(x, y-1, w, h); ctx.fillRect(x, y+1, w, h);
    }
    for(const [x, y, w, h, c] of _rects){ ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  };
  const cube = (x, y, w, h, pal) => {
    const sh = Math.max(1, (h/4)|0);
    R(x, y, w, h-sh, pal.base); R(x, y+h-sh, w, sh, pal.side); R(x, y, w, 1, pal.light);
  };
  const legs = (wide) => {
    const lw = wide ? 3 : 2;
    if(frame === 0){
      R(cx-2, fy-4, lw, 4, p.dark); R(cx-2, fy-4, lw, 1, p.light);   /* esq adiante+arriba */
      R(cx+1, fy-2, lw, 3, p.side);                                   /* der apoiada */
    } else {
      R(cx-5, fy-2, lw, 3, p.side);
      R(cx+4, fy-4, lw, 4, p.dark); R(cx+4, fy-4, lw, 1, p.light);
    }
  };
  if(cls === 'GRUNT'){
    legs(false);
    cube(cx-4, oy+6, 8, 7, p);
    R(cx-5, oy+8, 1, 3, p.dark);
    cube(cx-3, oy+1, 6, 5, M);
    R(cx-1, oy+3, 3, 1, ROBOT_EYE);
    R(cx+4, oy+8, 4, 1, M.dark); R(cx+4, oy+7, 2, 1, M.base);
  } else if(cls === 'HEAVY'){
    legs(true);
    cube(cx-6, oy+5, 12, 8, p);
    R(cx-6, oy+4, 4, 2, p.light); R(cx+2, oy+4, 4, 2, p.light);
    cube(cx-3, oy+0, 6, 5, M);
    R(cx-1, oy+2, 3, 1, ROBOT_EYE);
    R(cx+5, oy+7, 5, 2, M.dark); R(cx+5, oy+6, 2, 1, M.light);
  } else if(cls === 'ENGINEER'){
    legs(false);
    cube(cx-3, oy+8, 6, 6, p);
    R(cx-5, oy+7, 2, 5, '#c8a832'); R(cx-5, oy+7, 2, 1, '#e8cc60');
    cube(cx-3, oy+3, 6, 5, M);
    R(cx-1, oy+5, 3, 1, ROBOT_EYE);
    R(cx+3, oy+10, 3, 1, '#c8a832'); R(cx+5, oy+9, 1, 3, '#c8a832');
  } else if(cls === 'SNIPER'){
    legs(false);
    cube(cx-2, oy+5, 5, 9, p);
    cube(cx-2, oy+0, 5, 5, M);
    R(cx-1, oy+2, 4, 1, ROBOT_EYE);
    R(cx+3, oy+7, 7, 1, M.dark); R(cx+8, oy+6, 2, 1, M.light);
  } else if(cls === 'BOMBARDERO'){
    legs(true);
    cube(cx-5, oy+6, 10, 8, p);
    R(cx-7, oy+4, 3, 3, '#e8883a'); R(cx-7, oy+4, 3, 1, '#ffb060');
    R(cx+4, oy+4, 3, 3, '#e8883a'); R(cx+4, oy+4, 3, 1, '#ffb060');
    cube(cx-3, oy+1, 6, 5, M);
    R(cx-1, oy+3, 3, 1, ROBOT_EYE);
    R(cx+4, oy+9, 4, 2, M.dark);
  } else {   /* fallback: caixa co equipo */
    R(cx-5, oy+4, 10, 12, p.base); R(cx-5, oy+13, 10, 3, p.side);
  }
  _flush();
}
/* ============================================================
   (v0.49) FX DE RENDER — partículas puramente cosméticas.
   Viven FÓRA da simulación: nin o host nin o convidado as
   comparten; cada cliente xera as súas ao ver os eventos
   (booms/tracers do estado). Actualízanse por TEMPO REAL
   (px/segundo), así que duran igual a 60Hz ca a 144Hz.
   ============================================================ */
let _fx = [], _fxLastT = 0, _fxSeen = new Map();
function _fxDedup(key, ms){
  const now = performance.now();
  const prev = _fxSeen.get(key);
  if(prev && now - prev < ms) return false;
  _fxSeen.set(key, now);
  if(_fxSeen.size > 300){ for(const [k, t] of _fxSeen){ if(now - t > 2000) _fxSeen.delete(k); } }
  return true;
}
function fxBurst(x, y, big){
  /* cascallos + chispas + fume dunha explosión */
  const n = big ? 14 : 7;
  for(let i = 0; i < n; i++){
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * (big ? 150 : 90);
    _fx.push({t:'spark', x, y, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp - 30, life:0.35+Math.random()*0.3, max:0.65,
              col: Math.random()<0.5 ? '#ffd24a' : '#ff8a50'});
  }
  for(let i = 0; i < (big ? 6 : 3); i++){
    const a = Math.random() * Math.PI * 2, sp = 14 + Math.random() * 30;
    _fx.push({t:'smoke', x: x + (Math.random()*10-5), y: y + (Math.random()*8-4),
              vx:Math.cos(a)*sp*0.4, vy:-14 - Math.random()*16, life:0.9+Math.random()*0.7, max:1.6,
              r: (big ? 5 : 3) + Math.random()*3});
  }
  if(_fx.length > 420) _fx.splice(0, _fx.length - 420);
}
function fxSparks(x, y, team){
  for(let i = 0; i < 3; i++){
    const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 60;
    _fx.push({t:'spark', x, y, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp, life:0.16+Math.random()*0.14, max:0.3,
              col: team === 0 ? '#bdf' : '#ffb08a'});
  }
}
function fxSmokePuff(x, y){
  _fx.push({t:'smoke', x: x + (Math.random()*6-3), y, vx:(Math.random()*8-4), vy:-10-Math.random()*8,
            life:0.8+Math.random()*0.5, max:1.3, r:2+Math.random()*2});
}
function fxTick(){
  /* (v0.55.1) reloxo separado do debuxo: o dt calcúlase ao PRINCIPIO do draw
     (HQ/vehículos úsano antes da capa de partículas); as partículas debúxanse
     despois na súa capa. Antes _fxDt declarábase tarde → TDZ. */
  const now = performance.now();
  let dt = _fxLastT ? (now - _fxLastT) / 1000 : 0.016;
  _fxLastT = now;
  if(dt > 0.1) dt = 0.1;
  return dt;
}
function fxUpdateDraw(dt){
  for(const p of _fx){
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if(p.t === 'spark'){ p.vy += 260 * dt; }             /* gravidade */
    else { p.vx *= (1 - 1.6*dt); p.r += 5 * dt; }        /* o fume frea e medra */
  }
  _fx = _fx.filter(p => p.life > 0);
  for(const p of _fx){
    const a = Math.max(0, p.life / p.max);
    if(hdParticula(ctx, p, a)) continue;
    if(p.t === 'spark'){
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a;
      ctx.fillStyle = p.col;
      ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = a * 0.30;
      ctx.fillStyle = '#8a8a82';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      ctx.restore();
    }
  }
}
/* (v0.52.1) IDADE DE OCUPACIÓN: cantos ticks leva o sector co dono actual.
   Vive na capa de render (mapa externo por id — o snap do convidado recrea
   os obxectos sector 10 veces/s e borraría calquera campo neles). Resetea
   ao cambiar de dono ou de batalla. */
let _secAge = {g: null, m: {}};
/* (v0.55) FÁBRICA VIVA: detectar unidades NOVAS na capa de render (ids non
   vistos) para os efectos de saída — vale igual para host e convidado. */
let _seenU = {g: null, s: new Set()};
function secAgeTicks(g, s){
  if(_secAge.g !== g){ _secAge.g = g; _secAge.m = {}; }
  const e = _secAge.m[s.id];
  if(!e || e.owner !== s.owner){ _secAge.m[s.id] = {owner: s.owner, t0: g.t}; return 0; }
  return g.t - e.t0;
}
/* (v0.52.1) DECORACIÓN DE OCUPACIÓN: canto máis tempo baixo o mesmo dono,
   máis atrezzo aparece arredor da plataforma — o mapa conta a historia da
   partida (idea de Agarfal). Só decoración, determinista polo id do sector.
   Fases: 20s sacos terreiros · 45s caixas+bidón · 90s valla+bidón+saco extra. */
function drawSectorProps(ctx, s, age, owner){
  if(hdOcupado(ctx, s, age, owner)) return;
  if(owner !== 0 && owner !== 1) return;
  const hs = (s.id.charCodeAt ? s.id.charCodeAt(0)*31 : s.id*31) | 0;
  const hr = (n) => { const v = Math.sin(hs + n*7)*10000; return v - Math.floor(v); };
  const ang = (i) => hr(i)*Math.PI*2;
  const at = (a, d) => [s.x + Math.cos(a)*(s.r + d), s.y + Math.sin(a)*(s.r + d)];
  const saco = (x, y) => {   /* saco terreiro caqui */
    ctx.fillStyle = '#8a7d4a'; ctx.fillRect(x, y, 7, 4);
    ctx.fillStyle = '#a8985c'; ctx.fillRect(x, y, 7, 1);
    ctx.fillStyle = '#5c5230'; ctx.fillRect(x, y+3, 7, 1);
  };
  const caixa = (x, y) => {
    ctx.fillStyle = '#6a5230'; ctx.fillRect(x, y, 8, 6);
    ctx.fillStyle = '#8a6f42'; ctx.fillRect(x, y, 8, 2);
    ctx.fillStyle = '#4a3820'; ctx.fillRect(x, y+5, 8, 1); ctx.fillRect(x+4, y, 1, 6);
  };
  const bidon = (x, y, r2) => {
    ctx.fillStyle = r2 ? '#7a3a30' : '#54585e'; ctx.fillRect(x, y, 5, 7);
    ctx.fillStyle = r2 ? '#9a5a4a' : '#787e86'; ctx.fillRect(x, y, 5, 2);
    ctx.fillStyle = '#26251f'; ctx.fillRect(x, y+3, 5, 1);
  };
  const valla = (x, y) => {
    ctx.fillStyle = '#5a5a50';
    ctx.fillRect(x, y, 12, 1); ctx.fillRect(x, y+3, 12, 1);
    ctx.fillRect(x, y-1, 1, 6); ctx.fillRect(x+11, y-1, 1, 6); ctx.fillRect(x+5, y-1, 1, 6);
  };
  if(age > 1200){                                   /* ~20s: sacos */
    let [x, y] = at(ang(1), 6); saco(x, y);
    [x, y] = at(ang(2), 8); saco(x, y);
  }
  if(age > 2700){                                   /* ~45s: caixas + bidón */
    let [x, y] = at(ang(3), 7); caixa(x, y);
    [x, y] = at(ang(4), 9); bidon(x, y, hr(20) > 0.5);
  }
  if(age > 5400){                                   /* ~90s: valla + máis */
    let [x, y] = at(ang(5), 10); valla(x, y);
    [x, y] = at(ang(6), 7); bidon(x, y, hr(21) > 0.5);
    [x, y] = at(ang(7), 8); saco(x, y);
  }
}
/* (v0.52) Plataforma de sector: formigón circular con marcas, integrada no
   terreo (vai BAIXO todo). O dono só cambia a capa dinámica tardía. */
function drawSectorPad(ctx, s){
  ctx.save();
  /* base de formigón */
  ctx.fillStyle = '#4d4c45';
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
  /* bordo exterior escuro */
  ctx.strokeStyle = '#33322c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r - 1, 0, 7); ctx.stroke();
  /* centro de asfalto máis escuro */
  ctx.fillStyle = '#3a3a34';
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.62, 0, 7); ctx.fill();
  /* marca amarela descontinua no asfalto */
  ctx.strokeStyle = '#b09a30'; ctx.lineWidth = 2;
  ctx.setLineDash([9, 8]);
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.62, 0, 7); ctx.stroke();
  ctx.setLineDash([]);
  /* gretas e placas: liñas radiais tenues + parafusos */
  ctx.strokeStyle = '#42413a'; ctx.lineWidth = 1;
  for(let i = 0; i < 4; i++){
    const a = i * Math.PI/2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(s.x + Math.cos(a)*s.r*0.64, s.y + Math.sin(a)*s.r*0.64);
    ctx.lineTo(s.x + Math.cos(a)*(s.r-3), s.y + Math.sin(a)*(s.r-3));
    ctx.stroke();
  }
  /* franxa de perigo amarela/negra ao sur (entrada) */
  const by = s.y + s.r - 7;
  for(let i = 0; i < 5; i++){
    ctx.fillStyle = i % 2 ? '#b09a30' : '#26251f';
    ctx.fillRect(s.x - 15 + i*6, by, 6, 4);
  }
  ctx.restore();
}
function draw(g){
  const _fxDt = fxTick();   /* (v0.55.1) dt real dispoñible desde o primeiro rect */
  /* Fondo: terreno por celdas (cache estático + ondas de agua animadas) */
  if(TERRAIN_CACHE){
    hdDebuxar(ctx);
    /* (v0.52) plataformas de sector: zona industrial integrada no chan */
    if(g.sectors) for(const s of g.sectors){
      drawSectorPad(ctx, s);
      drawSectorProps(ctx, s, secAgeTicks(g, s), s.owner);   /* (v0.52.1) historia da ocupación */
    }
    drawWaterRipples(ctx, TERRAIN_GRID, g);
  } else {
    ctx.fillStyle='#161d12';
    ctx.fillRect(0,0,W,H);
  }
  /* Sectores */
  for(const s of g.sectors){
    /* (v0.52) por riba das unidades só o DINÁMICO: aro do dono, luces, bandeira */
    const ocol = s.owner===0?'#4f8aff': s.owner===1?'#ff5340':'#8a8a80';
    if((s.owner===0 || s.owner===1) && !hdDono(ctx, s, g.t, hdBando(s.owner))){
      /* aro do equipo en segmentos (fronte lexible sen tapar o xogo) */
      ctx.save();
      ctx.strokeStyle = ocol; ctx.lineWidth = 2.5;
      ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r - 2, (g.t*0.002)%7, (g.t*0.002)%7 + 7);
      ctx.stroke();
      ctx.restore();
      /* bandeiriña do equipo */
      const fx = s.x + s.r*0.62, fy = s.y - s.r*0.62;
      ctx.fillStyle = '#3a3a34'; ctx.fillRect(fx, fy-12, 1, 12);
      ctx.fillStyle = ocol; ctx.fillRect(fx+1, fy-12, 7, 5);
    }
    /* 4 luces de perímetro (cor do dono; grises se neutral) con brillo */
    for(let i = 0; i < 4 && !hdT(); i++){
      const a = i*Math.PI/2 + Math.PI/4;
      const lx = s.x + Math.cos(a)*(s.r-4), ly = s.y + Math.sin(a)*(s.r-4);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + 0.3*Math.sin(g.t*0.06 + i*1.7);
      ctx.fillStyle = ocol;
      ctx.fillRect(lx-1, ly-1, 3, 3);
      ctx.restore();
    }
    ctx.fillStyle='#999'; ctx.font='bold 13px Courier New';
    if(typeof hdRotulo === 'function' && hdSi()) hdNome(ctx, 'SECTOR '+s.id, s.x, s.y-s.r-8, 13, s.owner===0?'#8fb8ec':s.owner===1?'#f0907c':'#e6dcc0');
    else ctx.fillText('SECTOR '+s.id, s.x-32, s.y-s.r-6);
    if(Math.abs(s.prog)>2 && Math.abs(s.prog)<100 && !hdBarra(ctx, s.x-26, s.y+s.r+5, 52, 4, Math.abs(s.prog)/100, hdBando(s.prog>0?0:1))){
      ctx.fillStyle='#000'; ctx.fillRect(s.x-26,s.y+s.r+4,52,5);
      ctx.fillStyle=s.prog>0?'#4f8aff':'#ff5340';
      ctx.fillRect(s.x-26,s.y+s.r+4,52*Math.abs(s.prog)/100,5);
    }
  }
  /* (v0.67) SOMBRAS PROXECTADAS — aquí e non antes: o chan (terreo e
     plataformas de sector) xa está posto, e todo o sólido debúxase
     despois, así que cada sprite tapa a súa propia sombra. Definida en
     15-luz.js; se peta, xógase sen ela. */
  try{
    if(typeof sombrasDebuxar === 'function') sombrasDebuxar(g);
  }catch(e){ console.error('[sombras]', e); }
  /* (v0.96) Pezas de robots desfeitos. AQUÍ e non en efxDebuxar(), que
     se chama ao final: teñen que ir por riba do chan e por BAIXO das
     unidades vivas. Unha peza voando non pode tapar un robot que che
     importa. */
  try{
    if(typeof efxPezasDebuxar === 'function') efxPezasDebuxar(g, _fxDt);
  }catch(e){ console.error('[pezas]', e); }
  /* HQs */
  for(const h of g.hq){
    /* (v1.04) Unha operación de campaña non ten bases. Existen como
       coordenadas —medio motor pregúntalles por onde entra a xente—
       pero non se debuxan nin se poden tocar. */
    if(h.oculto) continue;
    const cx = h.x + h.w/2, cy = h.y + h.h/2;
    /* (v0.52) MANDIL DE BASE: formigón preparado arredor do HQ + atrezzo
       (caixas, bidóns, valla) determinista pola posición — parece base militar,
       non un edificio "pousado enriba" da herba. Vai baixo o sprite do HQ;
       as unidades píntanse despois, así que camiñan por riba. */
    if(!(typeof hdSi==='function' && hdSi())){   /* TINTA: a base nova xa trae a súa plataforma */
      const M = 14;
      const ax = h.x - M, ay = h.y - M, aw = h.w + M*2, ah = h.h + M*2;
      ctx.fillStyle = '#4a4a42'; ctx.fillRect(ax, ay, aw, ah);
      ctx.fillStyle = '#3a3a34'; ctx.fillRect(ax, ay+ah-3, aw, 3); ctx.fillRect(ax+aw-3, ay, 3, ah);
      ctx.fillStyle = '#5a5a50'; ctx.fillRect(ax, ay, aw, 1); ctx.fillRect(ax, ay, 1, ah);
      /* esquinas amarelas de sinalización */
      ctx.fillStyle = '#b09a30';
      ctx.fillRect(ax+2, ay+2, 7, 2); ctx.fillRect(ax+2, ay+2, 2, 7);
      ctx.fillRect(ax+aw-9, ay+2, 7, 2); ctx.fillRect(ax+aw-4, ay+2, 2, 7);
      ctx.fillRect(ax+2, ay+ah-4, 7, 2); ctx.fillRect(ax+2, ay+ah-9, 2, 7);
      ctx.fillRect(ax+aw-9, ay+ah-4, 7, 2); ctx.fillRect(ax+aw-4, ay+ah-9, 2, 7);
      /* atrezzo determinista pola posición do HQ */
      const hs = (h.x*7 + h.y*13) | 0;
      const hr = (n) => { const s = Math.sin(hs + n*7)*10000; return s - Math.floor(s); };
      const propSide = h.team === 0 ? ax + aw - 11 : ax + 3;   /* cara á retagarda */
      /* caixas (madeira) */
      for(let i = 0; i < 2; i++){
        const bx2 = propSide + Math.floor(hr(10+i)*4), by2 = ay + 12 + i*13 + Math.floor(hr(20+i)*4);
        ctx.fillStyle = '#6a5230'; ctx.fillRect(bx2, by2, 8, 6);
        ctx.fillStyle = '#8a6f42'; ctx.fillRect(bx2, by2, 8, 2);
        ctx.fillStyle = '#4a3820'; ctx.fillRect(bx2, by2+5, 8, 1); ctx.fillRect(bx2+4, by2, 1, 6);
      }
      /* bidóns */
      for(let i = 0; i < 2; i++){
        const dx2 = propSide + Math.floor(hr(30+i)*5), dy2 = ay + ah - 16 - i*9;
        ctx.fillStyle = i ? '#7a3a30' : '#54585e'; ctx.fillRect(dx2, dy2, 5, 7);
        ctx.fillStyle = i ? '#9a5a4a' : '#787e86'; ctx.fillRect(dx2, dy2, 5, 2);
        ctx.fillStyle = '#26251f'; ctx.fillRect(dx2, dy2+3, 5, 1);
      }
      /* (v0.55) vida: un dos bidóns fumea de cando en vez */
      if(Math.random() < _fxDt * 0.5){
        fxSmokePuff(propSide + Math.floor(hr(30)*5) + 2, ay + ah - 17);
      }
      /* valla curta na fronte */
      const vx = h.team === 0 ? ax + aw - 2 : ax, vy = ay + 8;
      ctx.fillStyle = '#5a5a50';
      for(let i = 0; i < 3; i++) ctx.fillRect(vx, vy + i*12, 2, 7);
    }
    /* (v0.55) FÁBRICA VIVA mentres produce: soldaduras dentro, porta acesa */
    {
      const prod = g.prod && g.prod[h.team];
      if(prod){
        /* porta cara á fronte, con luz laranxa pulsante */
        const dx2 = h.team === 0 ? h.x + h.w - 2 : h.x - 4;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.30 + 0.22 * Math.sin(g.t * 0.11);
        ctx.fillStyle = '#ff9a3c';
        ctx.fillRect(dx2, cy - 8, 6, 16);
        ctx.restore();
        /* soldaduras: chispas breves en puntos aleatorios do interior */
        if(Math.random() < _fxDt * 5){
          fxSparks(h.x + 5 + Math.random() * (h.w - 10), h.y + 8 + Math.random() * (h.h - 16), h.team);
        }
        /* destello interior ocasional (o flash da soldadura ilumina a nave) */
        if(Math.random() < _fxDt * 1.4){
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.18;
          ctx.fillStyle = '#cfe8ff';
          ctx.fillRect(h.x + 3, h.y + 4, h.w - 6, h.h - 8);
          ctx.restore();
        }
      }
    }
    /* (v0.54) BANDEIRA do HQ ondeando — (v0.60) no Mundial, a do PAÍS */
    {
      const fx2 = h.team === 0 ? h.x - 8 : h.x + h.w + 6;
      const fy2 = h.y - 4;
      ctx.fillStyle = '#3a3a34'; ctx.fillRect(fx2, fy2 - 14, 1, 16);
      ctx.fillStyle = '#26251f'; ctx.fillRect(fx2 - 1, fy2 + 1, 3, 1);
      const fw = ((g.t >> 4) & 1);   /* frame de onda */
      const _M = (g.modo === 'mundial' && window._mundial) ? window._mundial : null;
      const _pais = _M ? (h.team === PT ? MUN_PAISES.find(x => x.id === MDATA.pais) : _M.rival) : null;
      if(_pais && typeof drawBandeira === 'function'){
        drawBandeira(ctx, fx2 + 1, fy2 - 14 + fw, 9, 6, _pais.band);
      } else {
        const fcol = h.team === 0 ? '#4a8ad8' : '#d84a3c';
        const flit = h.team === 0 ? '#74b2ff' : '#ff7862';
        ctx.fillStyle = fcol;
        ctx.fillRect(fx2 + 1, fy2 - 14, 5, 5);
        ctx.fillRect(fx2 + 6, fy2 - 14 + fw, 3, 5 - fw);
        ctx.fillStyle = flit;
        ctx.fillRect(fx2 + 1, fy2 - 14, 5, 1);
        ctx.fillRect(fx2 + 6, fy2 - 14 + fw, 3, 1);
      }
    }
    const img = h.team===0 ? ASSETS.hqBlue : ASSETS.hqRed;
    if(img){
      /* Sprite escalado para que cuadre coa hitbox h.w x h.h, con un pouco máis de altura */
      const sw = h.w * 1.45, sh = h.h * 1.35;
      hdEdificio(ctx, 'hq'+(h.team===0?'Blue':'Red'), cx, h.y+h.h+16, h.w*HQ_ANCHO, h.y+h.h-6); /* TINTA */
    } else {
      /* Fallback rectángulo da v0.4 */
      ctx.fillStyle = h.team===0?'#27406e':'#6e2a22';
      ctx.fillRect(h.x,h.y,h.w,h.h);
      ctx.strokeStyle=h.team===0?'#4f8aff':'#ff5340'; ctx.strokeRect(h.x,h.y,h.w,h.h);
      ctx.fillStyle='#ddd'; ctx.font='11px Courier New';
      ctx.fillText('HQ', h.x+h.w/2-8, h.y+h.h/2+4);
    }
    /* Barra de HP encima */
    if(!hdBarra(ctx, h.x, h.y+h.h+21, h.w, 4, h.hp/h.max, hdBando(h.team))){
    ctx.fillStyle='#000'; ctx.fillRect(h.x,h.y-10,h.w,5);
    ctx.fillStyle=h.team===0?'#4f8aff':'#ff5340';
    ctx.fillRect(h.x,h.y-10,h.w*Math.max(0,h.hp)/h.max,5); }
  }
  /* Radar Central */
  const r = g.radar;
  /* (v1.04) Nunha nave industrial non hai unha cúpula de radar no medio. */
  if(!r || r.oculto){ /* nada que debuxar */ } else {
  /* Radio de captura */
  ctx.beginPath(); ctx.arc(r.x, r.y, r.capRadius, 0, 7);
  ctx.strokeStyle = r.owner===0?'#4f8aff':(r.owner===1?'#ff5340':'#777');
  ctx.lineWidth = 1; ctx.stroke();
  /* Sprite do Radar segundo dono */
  const radarImg = r.owner===0 ? ASSETS.radarBlue : (r.owner===1 ? ASSETS.radarRed : ASSETS.radarNeutral);
  if(radarImg){
    const sw=0, sh=0; hdEdificio(ctx, 'radar'+(r.owner===0?'Blue':r.owner===1?'Red':'Neutral'), r.x, r.y+30, r.w*1.9, r.y+10);  /* máis alto para incluír antena */
    
  } else {
    /* Fallback debuxo da v0.4 */
    ctx.fillStyle = r.owner===0?'#27406e':(r.owner===1?'#6e2a22':'#3a3530');
    ctx.fillRect(r.x - r.w/2, r.y - r.h/2, r.w, r.h);
    ctx.strokeStyle = r.owner===0?'#4f8aff':(r.owner===1?'#ff5340':'#999');
    ctx.lineWidth = 2; ctx.strokeRect(r.x - r.w/2, r.y - r.h/2, r.w, r.h);
    ctx.fillStyle = r.owner>=0?'#ffd24a':'#888';
    ctx.fillRect(r.x - 2, r.y - r.h/2 - 14, 4, 14);
    ctx.save();
    ctx.translate(r.x, r.y - r.h/2 - 14);
    const rot = (g.t / 60) % (Math.PI*2);
    ctx.rotate(rot);
    ctx.fillStyle = r.owner===0?'#4f8aff':(r.owner===1?'#ff5340':'#aaa');
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 3, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  }
  /* Etiqueta */
  ctx.fillStyle = '#999'; ctx.font='10px Courier New';
  if(typeof hdRotulo === 'function' && hdSi()) hdNome(ctx, 'RADAR', r.x, r.y + r.h/2 + 22, 10, '#e6dcc0');
  else ctx.fillText('RADAR', r.x-15, r.y + r.h/2 + 18);
  /* Barra de progreso */
  if(Math.abs(r.prog)>2 && Math.abs(r.prog)<100 && !hdBarra(ctx, r.x-22, r.y+r.h/2+27, 44, 4, Math.abs(r.prog)/100, hdBando(r.prog>0?0:1))){
    ctx.fillStyle='#000'; ctx.fillRect(r.x-22, r.y + r.h/2 + 24, 44, 5);
    ctx.fillStyle = r.prog>0?'#4f8aff':'#ff5340';
    ctx.fillRect(r.x-22, r.y + r.h/2 + 24, 44*Math.abs(r.prog)/100, 5);
  }
  }   /* fin do bloque do radar visible */
  /* (v0.23) Marcadores de subquests: diamante violeta pulsante */
  if(g.subquests){
    for(const q of g.subquests){
      if(q._gone || q.done || q.failed || q.campana) continue;   /* o obxectivo da operación non é un punto do mapa */
      const pulso = 0.5 + 0.5 * Math.sin(g.t * 0.12);
      const _tq = hdFrecha(ctx, q.x, q.y - 26, g.t, '#b48aff') && hdAro(ctx, q.x, q.y, 15 + pulso, '#b48aff', [7, 5]);
      if(!_tq){
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.4 * pulso;
      ctx.strokeStyle = '#b48aff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(q.x, q.y - 14); ctx.lineTo(q.x + 10, q.y); ctx.lineTo(q.x, q.y + 14); ctx.lineTo(q.x - 10, q.y);
      ctx.closePath(); ctx.stroke();
      ctx.restore();
      }
      /* a caixa da tecnoloxía */
      if(q.tipo === 'TECNOLOXIA' && !q.done){
        ctx.fillStyle = '#4a4058';
        ctx.fillRect(q.x - 7, q.y - 5, 14, 10);
        ctx.strokeStyle = '#b48aff'; ctx.lineWidth = 1;
        ctx.strokeRect(q.x - 7, q.y - 5, 14, 10);
        if(q.progress > 0){
          ctx.fillStyle = '#333'; ctx.fillRect(q.x - 9, q.y - 12, 18, 3);
          ctx.fillStyle = '#b48aff'; ctx.fillRect(q.x - 9, q.y - 12, Math.round(18 * q.progress / q.progressMax), 3);
        }
      }
    }
  }
  /* (v0.22) Pantasma de colocación do muro */
  if(g.wallPlacing){
    const r = cv.getBoundingClientRect();
    if(r.width > 0){
      const mx = (_mouseClient.x - r.left) * (cv.width / r.width) / camZoom + cam.x;
      const my = (_mouseClient.y - r.top) * (cv.height / r.height) / camZoom + cam.y;
      const ok = validWallSpot(mx, my, g);
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = ok ? '#5a5a4a' : '#6e2a22';
      ctx.fillRect(mx - 8, my - 8, 16, 16);
      ctx.strokeStyle = ok ? '#7fdc7f' : '#ff5340';
      ctx.strokeRect(mx - 8, my - 8, 16, 16);
      ctx.restore();
    }
  }
  /* (v0.22) Obras en curso: contorno + barra de progreso */
  for(const u of g.units){
    if(u.dead || !u.buildTask) continue;
    const bt = u.buildTask;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#c8a86a';
    ctx.setLineDash([3,3]);
    ctx.strokeRect(bt.x - 8, bt.y - 8, 16, 16);
    ctx.setLineDash([]);
    if(bt.progress > 0){
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#333';
      ctx.fillRect(bt.x - 9, bt.y - 14, 18, 3);
      ctx.fillStyle = '#c8a86a';
      ctx.fillRect(bt.x - 9, bt.y - 14, Math.round(18 * bt.progress / WALL_BUILD.frames), 3);
    }
    ctx.restore();
  }
  /* (v0.20) Pantasma de colocación da torreta */
  if(g.turretPending > 0){
    const r = cv.getBoundingClientRect();
    if(r.width > 0){
      const mx = (_mouseClient.x - r.left) * (cv.width / r.width) / camZoom + cam.x;
      const my = (_mouseClient.y - r.top) * (cv.height / r.height) / camZoom + cam.y;
      const ok = validTurretSpot(mx, my, g);
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = ok ? '#3a6e3a' : '#6e2a22';
      ctx.fillRect(mx - 12, my - 12, 24, 24);
      ctx.strokeStyle = ok ? '#7fdc7f' : '#ff5340';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(mx, my, TURRET_BUILD.rng, 0, 7); ctx.stroke();
      ctx.setLineDash([4,4]);
      ctx.beginPath(); ctx.arc(mx, my, VISION.TURRET, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }
  /* (v0.20) Círculo de visión das unidades seleccionadas (mostra o sniper asentándose) */
  for(const u of g.units){
    if(u.dead || u.inside || !u.sel || u.team !== PT) continue;
    let vr;
    if(u.cls === 'SNIPER'){
      vr = (g.t - (u._movedT || 0) > VISION.SNIPER_STILL_FRAMES) ? VISION.SNIPER_STILL : VISION.SNIPER_MOVE;
    } else vr = VISION[u.cls] || 150;
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#8ac0ff';
    ctx.setLineDash([3,5]);
    ctx.beginPath(); ctx.arc(u.x, u.y, vr, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  /* (v0.26.2) CAMPO DE FORZA do escudo de subministro: cúpula translúcida */
  for(let hi = 0; hi < g.hq.length; hi++){
    /* (v1.04) O escudo píntase á parte do sprite do HQ, así que ocultar
       o edificio non abondaba: nunha operación quedaba a cúpula e o
       rótulo flotando onde xa non hai base. */
    if(g.hq[hi].oculto) continue;
    if(g.hq[hi].hp <= 0 || !hqEscudado(g, hi)) continue;
    const h = g.hq[hi];
    const cx2 = h.x + h.w/2, cy2 = h.y + h.h/2;
    const R = Math.max(h.w, h.h) * 0.85;
    const col = hi === 0 ? '110,170,255' : '255,140,110';
    const p = 0.5 + 0.3 * Math.sin(g.t * 0.07);
    ctx.save();
    /* cúpula: recheo translúcido con dobre bordo */
    const grad = ctx.createRadialGradient(cx2, cy2, R * 0.5, cx2, cy2, R);
    grad.addColorStop(0, `rgba(${col},0.04)`);
    grad.addColorStop(0.8, `rgba(${col},0.10)`);
    grad.addColorStop(1, `rgba(${col},${0.20 * p})`);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(cx2, cy2, R, R * 0.8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(${col},${0.55 * p})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx2, cy2, R, R * 0.8, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(${col},0.25)`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx2, cy2, R - 4, (R - 4) * 0.8, 0, 0, 7); ctx.stroke();
    /* faísca hexagonal viaxeira: o campo está VIVO */
    const a1 = (g.t * 0.03) % 6.283;
    ctx.strokeStyle = `rgba(${col},0.8)`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx2, cy2, R, R * 0.8, 0, a1, a1 + 0.5); ctx.stroke();
    ctx.font = 'bold 9px Courier New';
    ctx.fillStyle = `rgba(${col},0.9)`;
    if(typeof hdRotulo === 'function' && hdSi()) hdNome(ctx, TXT('hud.escudoCanvas').replace(/^[^A-ZÁÉÍÓÚÑ]+/i, ''), cx2, h.y + h.h + 37, 9, hi === 0 ? '#a9cdf7' : '#f7b3a4');
    else ctx.fillText(TXT('hud.escudoCanvas'), cx2 - 62, cy2 - R * 0.8 - 6);
    ctx.restore();
  }
  /* (v0.26) Cráteres: as cicatrices do chan */
  if(g.craters){
    for(const cr of g.craters){
      if(typeof hdCrater === 'function' && hdCrater(ctx, cr)) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(18,14,10,0.5)';
      ctx.beginPath(); ctx.ellipse(cr.x, cr.y, cr.r, cr.r*0.72, 0, 0, 7); ctx.fill();
      /* (v1.07) Bordo ACESO, non escuro. Un cráter debuxado só con
         negro sobre un chan escuro non se ve, e nunha misión que empeza
         cunha explosión os cráteres son a proba de que houbo unha. O
         labio queimado é o que fai que se lea. */
      ctx.strokeStyle = 'rgba(150,120,88,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cr.x, cr.y, cr.r, cr.r*0.72, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(30,22,16,0.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cr.x, cr.y, cr.r-2, (cr.r-2)*0.72, 0, 0, 7); ctx.stroke();
      ctx.restore();
    }
  }
  /* (v1.03) OBXECTOS DE INTERIOR — caixas, bidóns, paletas, consolas.

     Van nas celas de ESCOMBRO, que xa marcan "aquí houbo algo" e xa
     están postas polo xerador de plantas. Así non fai falla tocar o
     alfabeto nin a navegación: son decoración, e o escombro xa era
     transitable antes e séguevo sendo.

     Van POR FOTOGRAMA e non na caché do terreo a propósito: os activos
     cárganse por `new Image()` e non hai garantía de que estean listos
     cando se constrúe a caché. Son unha vintena de celas por planta;
     custa menos ca comprobalo. */
  if((window._bioma || 'VERDE') === 'INTERIOR' && typeof PROPS_INTERIOR !== 'undefined'
     && window._terrainGrid && PROPS_INTERIOR.length && !(typeof hdDentro === 'function' && hdDentro())){
    const gr = window._terrainGrid;
    for(let cy = 0; cy < ROWS; cy++){
      const fila = gr[cy];
      if(!fila) continue;
      for(let cx = 0; cx < COLS; cx++){
        if(fila[cx] !== T.RUBBLE) continue;
        /* Hash da cela: a mesma planta pon sempre o mesmo obxecto no
           mesmo sitio, e non baila entre fotogramas. */
        const h = ((cx * 73856093) ^ (cy * 19349663)) >>> 0;
        /* (v1.07) MOITO MÁIS ESPARSOS. Estaba en 45 e nunha planta con
           moito escombro iso alfombraba a nave de caixas: parecía un
           almacén ordenado, os obxectivos perdíanse no medio, e nunha
           misión que empeza cunha explosión iso conta o contrario do
           que se quere. Un prop é un acento, non un chan. */
        if((h % 100) < 88) continue;
        const def = PROPS_INTERIOR[h % PROPS_INTERIOR.length];
        const img = ASSETS[def.clave];
        if(!img) continue;
        /* O sprite é máis alto ca a cela e sae por riba dela. Se
           enriba hai formigón, o obxecto acaba pintado ENCIMA DO MURO,
           que foi o que apareceu na primeira captura: unha caixa
           flotando nunha parede. Cando o veciño de arriba é macizo,
           báixase para que quede dentro da sala. */
        const arribaMacizo = !gr[cy-1] || gr[cy-1][cx] === undefined || gr[cy-1][cx] === T.GRASS;
        const subida = arribaMacizo ? Math.min(6, def.h - TILE_SIZE) : def.h - 6;
        const ox = cx*TILE_SIZE + 8 - def.w/2 + ((h >> 8) % 5) - 2;
        const oy = cy*TILE_SIZE + 8 - subida + ((h >> 12) % 3) - 1;
        if(!posVisible(cx*TILE_SIZE + 8, cy*TILE_SIZE + 8)) continue;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(ox + 1, oy + def.h - 2, def.w - 1, 3);
        ctx.drawImage(img, Math.round(ox), Math.round(oy));
      }
    }
  }

  /* (v1.04) OS INERTES TEÑEN QUE VERSE COMO O QUE SON.

     Sen isto, unha unidade inerte debúxase igual ca calquera outra e o
     xogador non sabe se é un obxectivo, un inimigo parado ou un erro.
     Un aro que respira e unha frecha: o mesmo idioma que xa usan os
     marcadores de misión secundaria. */
  if(typeof opActiva === 'function' && opActiva()){
    const pulso = 0.55 + 0.45 * Math.sin(g.t * 0.09);
    for(const u of g.units){
      if(!u.inerte || u.dead) continue;
      if(!posVisible(u.x, u.y)) continue;
      if(hdAro(ctx, u.x, u.y + 6, 15 + 2 * pulso, '#b48aff', [7, 5])){ hdFrecha(ctx, u.x, u.y - 26, g.t, '#b48aff'); if(u._act > 0) hdBarra(ctx, u.x - 12, u.y + 16, 24, 3, u._act / 180, '#b48aff'); continue; }
      ctx.save();
      ctx.strokeStyle = `rgba(180,138,255,${0.35 + 0.4 * pulso})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(u.x, u.y, 15 + 3 * pulso, 0, 7); ctx.stroke();
      /* Progreso da activación: o anel énchese mentres o ENGINEER está
         ao lado, para que os tres segundos se vexan e non se adiviñen. */
      if(u._act > 0){
        ctx.strokeStyle = '#b48aff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(u.x, u.y, 15, -Math.PI/2, -Math.PI/2 + 7 * (u._act / 180));
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(200,170,255,${0.5 + 0.5 * pulso})`;
      ctx.font = 'bold 11px Courier New';
      ctx.fillText('▲', u.x - 4, u.y - 20);
      ctx.restore();
    }
  }

  /* (v0.13) Muros */
  if(g.walls){
    /* (v1.00) MUROS QUE SE UNEN. Cada bloque pintaba liña escura nos dous
       lados, así que dous muros pegados deixaban unha xuntura cada 16
       píxeles: nun campo aberto con catro muros non se nota, nunha planta
       de interior con catrocentos o edificio parece feito de caixas.

       Agora cada bloque pregunta polos veciños e só pinta o bordo, a
       sombra e a liña de luz nas caras que dan ao baleiro. O índice
       constrúese unha vez e cáchase: os muros non se moven. */
    if(!g._wallIx || g._wallIxN !== g.walls.length){
      g._wallIx = new Set();
      for(const w of g.walls) if(!w.destroyed) g._wallIx.add(w.x + ',' + w.y);
      g._wallIxN = g.walls.length;
    }
    const veciño = (w, dx, dy) => g._wallIx.has((w.x + dx*16) + ',' + (w.y + dy*16));
    for(const w of g.walls){
      if(typeof hdMuro === 'function' && hdMuro(ctx, w)) continue;
      if(w.destroyed){
        ctx.fillStyle = '#3a352c';
        ctx.fillRect(w.x-7, w.y-4, 5, 4); ctx.fillRect(w.x+1, w.y-2, 6, 5);
        continue;
      }
      const dmg = 1 - w.hp / w.max;
      const vN = veciño(w,0,-1), vS = veciño(w,0,1), vE = veciño(w,1,0), vO = veciño(w,-1,0);
      /* (v0.55) MURO BRANCO con altura de bloque (pedido de Agarfal) */
      /* (v1.01) …agás nun interior, onde as cores saen da paleta do
         TABIQUE. Estaban fixas aquí, e como este sprite se debuxa por
         riba do terreo, era el quen decidía a cor real do tabique: coa
         masa clara resultaba tabique pálido sobre muro pálido, que é
         exactamente o que non pode pasar —o xogador ten que ver de
         lonxe o que pode abrir—. Agora as dúas capas din o mesmo. */
      const _int = (window._bioma || 'VERDE') === 'INTERIOR'
        && typeof TABIQUE_INTERIOR !== 'undefined';
      const _c = _int ? TABIQUE_INTERIOR
        : {tapa:'#d8d5c8', lateral:'#8a887c', canto:'#f0eee4',
           rego:'#6a685e', bordo:'#10160a', sombra:'rgba(0,0,0,0.28)'};
      /* A sombra só cae onde remata o muro: se hai outro debaixo, aí non
         hai chan que sombrear. */
      if(!vS){
        ctx.fillStyle = _c.sombra;
        ctx.fillRect(w.x-8, w.y+8, 17, 3);
      }
      ctx.fillStyle = _c.lateral;
      ctx.fillRect(w.x-8, w.y-2, 16, 10);
      ctx.fillStyle = _c.tapa;
      ctx.fillRect(w.x-8, w.y-9, 16, 8);
      /* A liña de luz é o CANTO SUPERIOR. Con outro muro enriba non hai
         canto: é parede continua. */
      if(!vN){
        ctx.fillStyle = _c.canto;
        ctx.fillRect(w.x-8, w.y-9, 16, 1);
      }
      /* Os regos interiores danlle textura e non marcan xunturas: quedan
         sempre, e son o que impide que un muro longo sexa unha mancha. */
      ctx.fillStyle = _c.rego;
      ctx.fillRect(w.x-3, w.y-9, 1, 17);
      ctx.fillRect(w.x+3, w.y-9, 1, 17);
      /* E o bordo escuro SÓ nas caras que dan ao baleiro. Isto é todo o
         arranxo: era a liña que costuraba o edificio en caixas. */
      ctx.fillStyle = _c.bordo;
      if(!vO) ctx.fillRect(w.x-8, w.y-9, 1, 17);
      if(!vE) ctx.fillRect(w.x+7, w.y-9, 1, 17);
      if(dmg > 0.3){ ctx.fillStyle = '#5a584e'; ctx.fillRect(w.x-4, w.y-7, 2, 12); ctx.fillRect(w.x-5, w.y-3, 4, 2); }
      if(dmg > 0.6){ ctx.fillStyle = '#3a382e'; ctx.fillRect(w.x+1, w.y-8, 3, 14); ctx.fillRect(w.x-1, w.y+1, 6, 2); }
    }
  }
  /* (v0.12) Chatarra no chan */
  if(g.scrap){
    for(const s of g.scrap){
      if(s.collected) continue;
      if(!posVisible(s.x, s.y)) continue;   /* (v0.20) néboa */
      if(s.peza){
        /* Peza dun caído: vermello-dourado pulsante con engrenaxe */
        const pulse = 0.65 + 0.35*Math.sin(g.t*0.18);
        ctx.fillStyle = `rgba(255,120,60,${pulse})`;
        ctx.fillRect(s.x-6, s.y-6, 12, 12);
        ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 1;
        ctx.strokeRect(s.x-9, s.y-9, 18, 18);
        ctx.fillStyle = '#ffd700'; ctx.font='9px Courier New';
        ctx.fillText('⚙', s.x-4, s.y+3);
        continue;
      }
      if(s.loot){
        /* Botín: peza dourada pulsante */
        const pulse = 0.7 + 0.3*Math.sin(g.t*0.15);
        ctx.fillStyle = `rgba(255,215,0,${pulse})`;
        ctx.fillRect(s.x-5, s.y-5, 10, 10);
        ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 1;
        ctx.strokeRect(s.x-8, s.y-8, 16, 16);
        ctx.fillStyle = '#ffd700'; ctx.font='8px Courier New';
        ctx.fillText('★', s.x-3, s.y+14);
        continue;
      }
      /* montonciño de pezas gris/ferruxe */
      ctx.fillStyle = '#6a5a48';
      ctx.fillRect(s.x-5, s.y-3, 10, 6);
      ctx.fillStyle = '#8a7a60';
      ctx.fillRect(s.x-3, s.y-6, 6, 4);
      ctx.fillStyle = '#4a3a30';
      ctx.fillRect(s.x+1, s.y-1, 5, 4);
      ctx.fillStyle = '#c8a86a';
      ctx.font='8px Courier New';
      ctx.fillText('+'+s.amount, s.x-6, s.y+12);
    }
  }
  /* Restos */
  for(const r of g.remains){
    if(r.expired) continue;
    /* (v1.05) O CORPO, RENDERIZADO.

       Aquí había un cadrado marrón de 14 píxeles cunha cruz negra. Nun
       xogo que trata de recuperar corpos antes de que os reciclen, e no
       que cada unidade son oito direccións renderizadas en Blender con
       bisel e oclusión, o obxecto máis importante era o único que
       quedara en marcador de posición.

       A cor do bando mantense porque é información que se xoga: unha
       operación de recuperación consiste en decidir a quen vas buscar,
       e para iso hai que ver de lonxe de quen é o que hai no chan. */
    let pintado = false;
    if(typeof RESTOS3D !== 'undefined' && r.unit){
      const eq = r.unit.team === 0 ? '0' : r.unit.team === 1 ? '1' : '2';
      const cls = (RESTOS3D.meta[r.unit.cls] ? r.unit.cls : 'GRUNT');
      /* A variante e a dirección saen do id do caído: o mesmo corpo cae
         sempre igual, e dous que caen ao lado non quedan calcados. */
      let h = 0;
      for(const c of String(r.unit.id || 'x')) h = ((h << 5) - h + c.charCodeAt(0)) >>> 0;
      const vs = RESTOS3D.variantes;
      /* Os desfeitos e queimados non son os teus mortos recentes: son
         restos vellos. Un caído de agora sae enteiro. */
      const vi = vs[h % 2];
      const dir = (h >> 4) % RESTOS3D.dirs;
      const im = ASSETS['rst_' + cls + '_' + eq + '_' + vi + '_' + dir];
      if(typeof hdCaido === 'function' && hdCaido(ctx, r, h >>> 3)) pintado = true;
      else if(im){
        const m = RESTOS3D.meta[cls][eq];
        ctx.save();
        ctx.globalAlpha = 0.30;
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(r.x, r.y + 4, m.w*0.42, 4, 0, 0, 7); ctx.fill();
        ctx.restore();
        ctx.drawImage(im, Math.round(r.x - m.w/2), Math.round(r.y - m.h/2));
        pintado = true;
      }
    }
    if(!pintado){
      /* Reserva: se o banco non cargou, o xogo píntase igual. */
      ctx.fillStyle = r.secured ? '#ffd24a' : '#5a3a30';
      ctx.fillRect(r.x-7, r.y-7, 14, 14);
      ctx.strokeStyle = r.secured ? '#ffd24a' : '#8a4a40';
      ctx.strokeRect(r.x-7, r.y-7, 14, 14);
      ctx.strokeStyle = '#000';
      ctx.beginPath(); ctx.moveTo(r.x-5,r.y-5); ctx.lineTo(r.x+5,r.y+5);
      ctx.moveTo(r.x+5,r.y-5); ctx.lineTo(r.x-5,r.y+5); ctx.stroke();
    }
    /* ASEGURADO: un aro dourado arredor, non unha caixa por riba. O
       corpo ten que seguir véndose — é o que estás a mirar. */
    if(r.secured && !hdT()){
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(r.x, r.y + 3, 13, 6, 0, 0, 7); ctx.stroke();
    }
    /* Timer si no asegurado */
    const _marca = lectCaido(ctx, r);   /* en tinta: reloxo pequeno e só nos teus */
    if(!_marca && !r.secured && !r.escenario){
      const pct = r.timer/(90*60);
      /* (v1.05) NUNCA VERDE. Isto pintaba en verde mentres quedase máis
         da metade do tempo — a mesma cor exacta que a barra de vida
         dunha unidade viva. Cun corpo debuxado debaixo, o resultado era
         un cadáver cunha barra verde chea, que le como "está ben".
         Isto non é saúde: é o tempo que queda antes de perdelo para
         sempre, así que vai de ámbar a vermello e nada máis. E máis
         fina, porque compite co corpo, que é o que hai que mirar. */
      ctx.fillStyle='rgba(0,0,0,0.55)'; ctx.fillRect(r.x-8, r.y+10, 16, 2);
      ctx.fillStyle = pct>0.35 ? '#c8a86a' : (pct>0.15 ? '#e08040' : '#ff5340');
      ctx.fillRect(r.x-8, r.y+10, 16*pct, 2);
    }
    /* Etiqueta — os de escenario non a levan: non son ninguén que
       coñezas, e poñerlles nome converteríaos en obxectivos. */
    if(!_marca && !r.escenario){
      ctx.fillStyle = r.secured ? '#ffd24a' : '#aa6a60';
      ctx.font='9px Courier New';
      ctx.fillText(r.unit.name, r.x - r.unit.name.length*2.5, r.y-12);
    }
  }
  /* Torretas (v0.8) — pequenas, rotan cara o obxectivo */
  for(const tu of g.turrets){
    if(tu.destroyed) continue;
    /* (v0.49) sombra */
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(tu.x, tu.y + 13, 13, 4, 0, 0, 7); ctx.fill();
    ctx.restore();
    let img = null;
    if(tu.occupant && tu.team===0) img = ASSETS.turretBlueManned;
    else if(tu.occupant && tu.team===1) img = ASSETS.turretRedManned;
    else if(tu.team===0) img = ASSETS.turretBlueEmpty;
    else if(tu.team===1) img = ASSETS.turretRedEmpty;
    else img = ASSETS.turretNeutral;
    const sw = 62, sh = 62; ctx.imageSmoothingEnabled=true;
    if(img){
      ctx.save();
      ctx.translate(tu.x, tu.y);
      hdXira(ctx, tu.occupant&&tu.team<2&&tu.team>=0 ? 'turret'+(tu.team?'Red':'Blue')+'Manned' : tu.team===0?'turretBlueEmpty':tu.team===1?'turretRedEmpty':'turretNeutral', (tu.angle||0)+Math.PI/2, 68, tu.x, tu.y);
      ctx.restore();
    } else {
      ctx.fillStyle = tu.team===0?'#27406e':(tu.team===1?'#6e2a22':'#3a3a3a');
      ctx.beginPath(); ctx.arc(tu.x, tu.y, 14, 0, 7); ctx.fill();
      ctx.strokeStyle = '#bbb'; ctx.stroke();
    }
    /* HP bar (cinza se está baleira, verde/amarela/vermella se ocupada ou neutral) */
    const hpFrac = Math.max(0, tu.hp/tu.max);
    const empty = !tu.occupant && tu.team>=0;  /* baleira pero ten cor de equipo */
    if(!hdBarra(ctx, tu.x-14, tu.y-24, 28, 2.6, hpFrac, empty ? '#8a8478' : hdVida(hpFrac))){
    ctx.fillStyle = '#000'; ctx.fillRect(tu.x-15, tu.y-22, 30, 3);
    if(empty){
      ctx.fillStyle = '#666';
    } else {
      ctx.fillStyle = hpFrac>0.5?'#7fdc7f':(hpFrac>0.25?'#ffd24a':'#ff5340');
    }
    ctx.fillRect(tu.x-15, tu.y-22, 30*hpFrac, 3); }
    /* Anel de selección */
    if(tu.sel && !hdAro(ctx, tu.x, tu.y, 22, '#f6e3b4', [7, 5])){
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3,3]);
      ctx.beginPath(); ctx.arc(tu.x, tu.y, 20, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
    /* Etiqueta: LIBRE (neutral) ou VACIA (cor pero sen piloto) */
    if(!tu.occupant && !tu.destroyed){
      ctx.font = '8px Courier New';
      ctx.textAlign = 'center';
      if(tu.team===-1){
        ctx.fillStyle = '#bbb';
        if(hdT()) hdNome(ctx, TXT('hud.libre'), tu.x, tu.y + 28, 8, '#e6dcc0'); else ctx.fillText(TXT('hud.libre'), tu.x, tu.y + 26);
      } else {
        /* Pulsar a etiqueta para chamar a atención */
        const pulse = 0.5 + 0.5*Math.sin(g.t * 0.15);
        ctx.fillStyle = tu.team===0 ? `rgba(127,176,255,${0.55+0.45*pulse})` : `rgba(255,127,127,${0.55+0.45*pulse})`;
        if(hdT()) hdNome(ctx, 'VACIA', tu.x, tu.y + 28, 8, ctx.fillStyle); else ctx.fillText('VACIA', tu.x, tu.y + 26);
      }
      ctx.textAlign = 'start';
    }
  }
  /* Vehículos JEEP (v0.9) — móbiles. Render parecido ás torretas */
  if(g.vehicles){
    for(const v of g.vehicles){
      if(v.destroyed) continue;
      if(v.team === ET && !vehVisible(v, g)) continue;   /* (v0.20) néboa */
      /* (v0.49) sombra do vehículo */
      /* TANQUE en tinta: 16 xiros de Blender, coma o jeep. Sen as imaxes, o sprite de sempre. */
      const tqN = v.tipo !== 'TANQUE' ? '' : v.team !== 0 && v.team !== 1 ? 'tankNeutral' : 'tank' + (v.team ? 'Red' : 'Blue') + (v.occupant ? '' : 'Empty');
      const tqT = !!tqN && typeof HD !== 'undefined' && !!HD.ed && !!HD.ed[tqN] && HD.ed[tqN].width > 0;
      if(tqT){ ctx.save(); ctx.translate(v.x, v.y); hdXira(ctx, tqN, v.angle||0, 96, v.x, v.y); ctx.restore(); }
      ctx.save();
      ctx.globalAlpha = tqT ? 0 : 0.26;
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(v.x, v.y + (v.tipo==='TANQUE'?15:12), v.tipo==='TANQUE'?20:16, 5, 0, 0, 7); ctx.fill();
      ctx.restore();
      if(v.tipo === 'TANQUE' && !tqT){
        /* (v0.17.2) Sprite do tanque: cañón cara ao SUR na imaxe →
           rotar por (v.angle - π/2) para que o cañón apunte na dirección real */
        const timg = v.team===0 ? ASSETS.tankBlue : (v.team===1 ? ASSETS.tankRed : ASSETS.tankNeutral);
        if(timg && timg.complete){
          ctx.save();
          ctx.translate(v.x, v.y);
          ctx.rotate((v.angle || 0) - Math.PI/2);
          ctx.drawImage(timg, -timg.width/2, -timg.height/2);
          ctx.restore();
        } else {
          /* Fallback mínimo se o sprite non cargou */
          ctx.fillStyle = v.team===0 ? '#2f5a96' : (v.team===1 ? '#a03028' : '#7a7a7a');
          ctx.fillRect(v.x-16, v.y-16, 32, 32);
        }
        /* HP + selección + etiqueta reutilizan o código común de abaixo */
      }
      let img = null;
      if(v.tipo !== 'TANQUE'){
        if(v.team === 0) img = ASSETS.jeepBlue;
        else if(v.team === 1) img = ASSETS.jeepRed;
        else img = ASSETS.jeepNeutral;
      }
      /* Sprite natural cara LESTE → ángulo 0 = leste */
      const sw = 80, sh = 65; ctx.imageSmoothingEnabled=true;
      if(img){
        ctx.save();
        ctx.translate(v.x, v.y);
        hdXira(ctx, v.team===0?'jeepBlue':v.team===1?'jeepRed':'jeepNeutral', v.angle||0, 88, v.x, v.y);
        ctx.restore();
      } else if(v.tipo !== 'TANQUE'){
        /* Fallback */
        ctx.fillStyle = v.team===0?'#27406e':(v.team===1?'#6e2a22':'#3a3a3a');
        ctx.fillRect(v.x-22, v.y-18, 44, 36);
      }
      /* (v0.55) DETERIORO: os vehículos contan o combate no chasis.
         Arañazos deterministas (pola matrícula do vehículo) + fume + faíscas. */
      {
        const vd = 1 - v.hp / v.max;
        if(vd > 0.3){
          const vs = ((v.id ? String(v.id).length * 31 : 7) + ((v.max|0) * 13)) | 0;
          const vr = (n) => { const q = Math.sin(vs + n*7)*10000; return q - Math.floor(q); };
          ctx.fillStyle = 'rgba(20,18,12,0.75)';
          const nSc = vd > 0.6 ? 4 : 2;
          for(let i = 0; i < nSc; i++){
            ctx.fillRect(v.x - 14 + Math.floor(vr(i)*24), v.y - 10 + Math.floor(vr(10+i)*18), 5 + Math.floor(vr(20+i)*5), 1);
          }
          if(vd > 0.5){   /* pintura queimada: mancha escura */
            ctx.fillStyle = 'rgba(30,22,14,0.6)';
            ctx.fillRect(v.x - 6 + Math.floor(vr(30)*8), v.y - 6 + Math.floor(vr(31)*8), 8, 6);
          }
        }
        if(vd > 0.6 && Math.random() < _fxDt * 2.2) fxSmokePuff(v.x + (Math.random()*10-5), v.y - 6);
        if(vd > 0.8 && Math.random() < _fxDt * 1.5) fxSparks(v.x, v.y - 2, v.team);
      }
      /* HP bar */
      const hpFrac = Math.max(0, v.hp/v.max);
      const empty = !v.occupant && v.team>=0;
      if(!hdBarra(ctx, v.x-19, v.y-(tqT?48:30), 38, 2.8, hpFrac, empty ? '#8a8478' : hdVida(hpFrac))){
      ctx.fillStyle = '#000'; ctx.fillRect(v.x-22, v.y-26, 44, 3);
      ctx.fillStyle = empty ? '#666' : (hpFrac>0.5?'#7fdc7f':(hpFrac>0.25?'#ffd24a':'#ff5340'));
      ctx.fillRect(v.x-22, v.y-26, 44*hpFrac, 3); }
      /* Selección */
      if(v.sel && !hdAro(ctx, v.x, v.y, tqT ? 40 : 30, '#f6e3b4', [7, 5])){
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3,3]);
        ctx.beginPath(); ctx.arc(v.x, v.y, 28, 0, 7); ctx.stroke();
        ctx.setLineDash([]);
      }
      /* Etiqueta LIBRE/VACIA */
      if(!v.occupant && !v.destroyed){
        ctx.font = '8px Courier New';
        ctx.textAlign = 'center';
        if(v.team === -1){
          ctx.fillStyle = '#bbb';
          if(hdT()) hdNome(ctx, TXT('hud.libre'), v.x, v.y + 32, 8, '#e6dcc0'); else ctx.fillText(TXT('hud.libre'), v.x, v.y + 32);
        } else {
          const pulse = 0.5 + 0.5*Math.sin(g.t * 0.15);
          ctx.fillStyle = v.team===0 ? `rgba(127,176,255,${0.55+0.45*pulse})` : `rgba(255,127,127,${0.55+0.45*pulse})`;
          if(hdT()) hdNome(ctx, 'VACIO', v.x, v.y + 32, 8, ctx.fillStyle); else ctx.fillText('VACIO', v.x, v.y + 32);
        }
        ctx.textAlign = 'start';
      }
    }
  }
  /* Tracers */
  /* (v0.25) Explosións: anel expansivo */
  fxUpdateDraw(_fxDt);   /* (v0.49) partículas na súa capa */
  /* (v0.55) FÁBRICA VIVA: unidade acabada de saír → refacho na porta */
  {
    if(_seenU.g !== g){ _seenU.g = g; _seenU.s = new Set(g.units.map(u => u.id)); }
    for(const u of g.units){
      if(_seenU.s.has(u.id)) continue;
      _seenU.s.add(u.id);
      if(u.dead || u.team === 2) continue;
      /* saíu da fábrica: fume + chispas + mini-flash no punto de aparición */
      fxSmokePuff(u.x - 3, u.y - 2); fxSmokePuff(u.x + 3, u.y - 4);
      fxSparks(u.x, u.y, u.team);
    }
    if(_seenU.s.size > 600) _seenU.s = new Set(g.units.map(u => u.id));
  }
  /* (v0.53) camiños trillados: cada unidade en movemento desgasta o chan
     baixo os pés (vehículos o dobre). Escalado por tempo real. */
  if(typeof addWear === 'function' && _fxDt > 0){
    for(const u of g.units){
      if(u.dead || u.inside) continue;
      if(Math.abs(u.x - (u.tx ?? u.x)) + Math.abs(u.y - (u.ty ?? u.y)) > 2) addWear(u.x, u.y + 7, _fxDt);
    }
    if(g.vehicles) for(const v of g.vehicles){
      if(v.destroyed) continue;
      if(Math.abs(v.x - (v.tx ?? v.x)) + Math.abs(v.y - (v.ty ?? v.y)) > 2) addWear(v.x, v.y + 8, _fxDt * 2);
    }
  }
  if(g.booms){
    for(const b of g.booms){
      /* (v0.49) partículas ao nacer o boom (dedup por posición: o snap do
         convidado re-entrega o mesmo boom en varios frames) */
      if(b.t >= 13 && _fxDedup('b' + (b.x|0) + '_' + (b.y|0), 600)){
        fxBurst(b.x, b.y, b.big); hdBum(b.x, b.y, b.big);
        /* (v0.83) o que lle faltaba ao bombardeiro non eran máis chispas:
           era a ONDA, e o destello que a capa de luz converte en fogonazo */
        if(typeof efxOnda === 'function') efxOnda(b.x, b.y, b.big);
      }
      b.t -= _fxDt * 60;   /* (v0.49) decae por TEMPO, non por frame do monitor */
      if(hdT()) continue;
      const prog = 1 - b.t / 14;
      const r = prog * (b.big ? 34 : 16);
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.t / 14);
      ctx.strokeStyle = b.big ? '#ffb050' : '#ff8a50';
      ctx.lineWidth = b.big ? 3 : 2;
      ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, 7); ctx.stroke();
      if(prog < 0.4){
        ctx.fillStyle = '#fff2c8';
        ctx.beginPath(); ctx.arc(b.x, b.y, (b.big ? 8 : 4) * (1 - prog*2), 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    g.booms = g.booms.filter(b => b.t > 0);
  }
  for(const t of g.tracers){
    /* (v0.49) chispas no punto de impacto ao nacer o tracer */
    if(t.t >= 6 && _fxDedup('t' + (t.x2|0) + '_' + (t.y2|0), 140)) fxSparks(t.x2, t.y2, t.team);
    if(hdTrazo(ctx, t)){ t.t -= _fxDt * 60; continue; }
    /* (v0.25) fogonazo de boca nos primeiros frames — (v0.49) con brillo aditivo */
    if(t.t >= 6){
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#fff7d0';
      ctx.beginPath(); ctx.arc(t.x1, t.y1, 3.5, 0, 7); ctx.fill();
      ctx.restore();
    }
    /* (v0.49) dobre pasada: halo groso aditivo + liña nítida enriba */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.30 * Math.min(1, t.t / 6);
    ctx.strokeStyle = t.team===0?'#6ab0ff':'#ff9a60';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(t.x1,t.y1); ctx.lineTo(t.x2,t.y2); ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = Math.min(1, t.t / 5);
    ctx.strokeStyle = t.team===0?'#bdf':'#fb9';
    ctx.beginPath(); ctx.moveTo(t.x1,t.y1); ctx.lineTo(t.x2,t.y2); ctx.stroke();
    ctx.globalAlpha = 1;
    t.t -= _fxDt * 60;   /* (v0.49) por tempo real */
  }
  g.tracers=g.tracers.filter(t=>t.t>0);
  /* Unidades, de atrás cara a diante */
  for(const u of [...g.units].sort((a,b)=>a.y-b.y)){
    if(u.dead) continue;
    if(u.inside) continue;  /* dentro dunha torreta — non debuxar */
    if(u.team === ET && !foeVisible(u, g)) continue;   /* (v0.20) néboa */
    /* (v0.49) SOMBRA elíptica no chan — profundidade (queda fixa, non boba) */
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(u.x, u.y + 10, 8, 3, 0, 0, 7); ctx.fill();
    ctx.restore();
    lectAro(ctx, u);
    /* (v0.49) FUME nas feridas graves (só se visible) */
    if(u.hp < u.max * 0.4 && Math.random() < _fxDt * 2.5) fxSmokePuff(u.x, u.y - 6);
    /* (v0.49.1) bob retirado: cos sprites rectangulares parecía un glitch (feedback de Agarfal) */
    const c = u.team===0?'#4f8aff':(u.team===2?'#b8bcc0':'#ff5340');
    /* (v0.50.1) SPRITE voxel animado (2 frames de andar, espellado por dirección).
       Vai ANTES dos acentos de identidade (medallas, soldadura, estrela, nome),
       que pintan POR RIBA e seguen visibles — son sagrados en TUERCA. */
    {
      const _dx = (u.tx ?? u.x) - u.x, _dy = (u.ty ?? u.y) - u.y;
      const _mv = Math.abs(_dx) + Math.abs(_dy) > 2;
      const _fr = _mv ? ((g.t >> 3) & 1) : 0;
      let _fc = u.team === 0 ? 1 : -1;
      if(_mv && Math.abs(_dx) > 1) _fc = (_dx > 0) ? 1 : -1;
      /* (v0.63) SPRITES 3D: 8 direccións reais no canto de espellar dúas.
         A dirección conxélase ao pararse — se non, unha unidade quieta
         volvería mirar ao sur e daría un tirón sen moverse do sitio. */
      let _pintado = false;
      if(typeof spr3dDebuxar === 'function'){
        if(_mv) u._dir3d = spr3dDir(_dx, _dy);
        else if(u._dir3d === undefined) u._dir3d = u.team === 0 ? 2 : 6;   /* quieto: cara ao inimigo (2 = dereita) */
        /* (v0.64) Os cinco estados que os modelos saben facer. A orde
           importa: un golpe interrompe o que esteas a facer, e curar
           manda sobre andar porque o enxeñeiro para para reparar. */
        const _fc3 = (u.fireCool || 46);
        const _golpe = u._golpeT !== undefined && g.t - u._golpeT < 14;
        const _cura  = u._curaT  !== undefined && g.t - u._curaT  < 10;
        const _disp  = u.cool > _fc3 - 12;
        /* Quen dispara mira a quen dispara, non a onde ía: o trazador di cara a onde. */
        if(_disp){ for(const t of g.tracers) if(t.team === u.team && Math.abs(t.x1-u.x) < 4 && Math.abs(t.y1-u.y) < 4){ u._dirTiro = spr3dDir(t.x2-t.x1, t.y2-t.y1); break; }
          if(u._dirTiro !== undefined) u._dir3d = u._dirTiro; }
        else u._dirTiro = undefined;
        const _est = _golpe ? 'IMPACTO' : _cura ? 'CURAR'
                   : _disp ? 'DISPARAR' : (_mv ? 'ANDAR' : 'REPOUSO');
        const _f3 = _golpe ? Math.min(3, (g.t - u._golpeT) >> 2)
                  : _cura  ? ((g.t >> 3) & 3)
                  : _disp  ? (((_fc3 - u.cool) / 3) | 0)
                  : (_mv ? ((g.t >> 3) & 3) : 0);
        /* (v0.64) MONTAXE POR PEZAS, detrás do F10. Mentres o xogador non
           poida montar robots, próbase coa mesma clase en todos os slots:
           se as dúas vías dan o mesmo, o camiño está ben. */
        /* (v0.84) A montaxe por pezas usa se a unidade TEN unha —é dicir,
           se foi reconstruída con pezas doutras clases— ou se se pide co
           F10 para comparar as dúas vías. Para unha unidade reensamblada
           non é unha opción de depuración: o sprite da clase estaría
           mentindo sobre de que está feita. */
        if(u._sumido > g.t) ctx.globalAlpha = .38;   /* habilidade Desaparecer */
        if(typeof mon3dDebuxar === 'function' &&
           (u.montaxe || (typeof MON3D_ACTIVO !== 'undefined' && MON3D_ACTIVO))){
          if(!u._mont3d) u._mont3d = u.montaxe ? mon3dDeMontaxe(u.montaxe, u.cls) : mon3dDeClase(u.cls);
          _pintado = mon3dDebuxar(ctx, u._mont3d, u.team, u.x, u.y, _est, u._dir3d, _f3);
        }
        if(!_pintado) _pintado = spr3dDebuxar(ctx, u.cls, u.team, u.x, u.y, _est, u._dir3d, _f3);
        ctx.globalAlpha = 1;
      }
      if(!_pintado) drawRobot(ctx, u.x, u.y, u.cls, u.team, _fr, _fc);
      if(typeof debuxarDano === 'function') debuxarDano(ctx, u, g);
      /* (v0.54) MUESCAS DE KILLS no torso (carreira completa): unha raia
         branca por baixa (máx 4) e unha DOURADA por cada 5 (máx 3) — como
         as marcas de vitoria nos avións. Recoñeces o veterano sen abrir a
         ficha: o filtro de deseño de TUERCA en píxeles. */
      const _kt = (u.pastKills || 0) + (u.kills || 0);
      if(_kt > 0){
        const _g5 = Math.min(3, (_kt / 5) | 0);
        const _b1 = Math.min(4, _kt - _g5 * 5);
        let _mx = u.x - 4;
        ctx.fillStyle = '#e8c84a';
        for(let i = 0; i < _g5; i++){ ctx.fillRect(_mx, u.y + 2, 1, 3); _mx += 2; }
        ctx.fillStyle = '#e8e4d0';
        for(let i = 0; i < _b1; i++){ ctx.fillRect(_mx, u.y + 3, 1, 2); _mx += 2; }
      }
    }
    ctx.fillStyle=c;
    /* (v0.84) Os adornos de enriba cólganse do ALTO REAL do sprite, non
       dun 14 fixo: desde que cada clase ten a súa altura, un HEAVY sobe
       dez píxeles máis ca un GRUNT e o nome caíalle na cabeza. `_cima` é
       o bordo de arriba do robot; o que ía en y-14 vai agora en _cima e
       o que ía en y-16 en _cima-2, así que se conserva a separación. */
    const _cima = u.y + 8 - (typeof spr3dAlto === 'function' ? ((u._mont3d && u._mont3d._alto) || spr3dAlto(u.cls)) : 22);
    /* (v0.24.1) Veterano de VOLT: nome vermello — sabes a quen estás matando */
    const _pl = lectPlaca(ctx, u, _cima);   /* distintivo e vida; o nome vai por riba */
    if(u._voltVet && !u.dead){
      ctx.fillStyle = '#ff7a5a';
      ctx.font = '8px Courier New';
      if(!hdNome(ctx, u.name, u.x, _cima - 2 - _pl, 7.5, '#ff9a7e')) ctx.fillText(u.name, u.x - 12, _cima);
      ctx.fillStyle = c;
    }
    /* (v0.23.2) Acentos de identidade: medalla (pixel dourado fixo) + soldadura (reensamblado) */
    if(u.team === PT && u.medalsN > 0){
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(u.x + 6, _cima + 5, 2, 2);
      if(u.medalsN >= 3) ctx.fillRect(u.x + 6, _cima + 8, 2, 2);
      ctx.fillStyle = c;
    }
    if(u.team === PT && u.reensamblado){
      ctx.strokeStyle = '#ff9a3c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(u.x - 5, u.y + 2); ctx.lineTo(u.x + 5, u.y - 1);
      ctx.stroke();
    }
    /* (v0.21 R2) Vínculo activo: estrela dourada */
    if(u._vinculoActivo && !u.dead && u.team === PT){
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(u.x - 1, _cima - 1, 3, 3);
      ctx.fillRect(u.x - 3, _cima, 7, 1);
      ctx.fillStyle = c;
    }
    if(u._pezaPortada && !u.dead){
      const pp = 0.5 + 0.5*Math.sin(g.t*0.2);
      ctx.fillStyle = `rgba(255,150,60,${pp})`;
      ctx.fillRect(u.x-3, _cima - 2, 6, 4);
      ctx.fillStyle = c;
    }

    /* O recadro de selección envolve o sprite REAL. Eran 20×24 fixos,
       que daban xusto cando todas as clases medían o mesmo; un HEAVY de
       42 de ancho saíase por ambos lados. */
    if(u.sel && !hdT()){
      const _an = typeof spr3dAncho === 'function' ? ((u._mont3d && u._mont3d._ancho) || spr3dAncho(u.cls)) : 20;
      ctx.strokeStyle = '#fff';
      ctx.strokeRect(u.x - _an/2 - 1, _cima - 1, _an + 2, u.y + 8 - _cima + 2);
    }
    if(u.ops>=3){ ctx.fillStyle='#ffd24a'; ctx.fillRect(u.x-8,_cima + 2,3,3); }
    /* Marca de enemigo recurrente: corona pequeña sobre la cabeza */
    if(u.team===ET && u.traits && u.traits.includes('VUELVE_A_POR_TI')){
      ctx.fillStyle='#ff8050';
      ctx.fillRect(u.x-4, _cima, 8, 2);
      ctx.fillRect(u.x-2, _cima - 2, 4, 2);
    }
    if(!_pl && !hdBarra(ctx, u.x-8, u.y+12, 16, 2.2, u.hp/u.max, hdVida(u.hp/u.max))){
    ctx.fillStyle='#000'; ctx.fillRect(u.x-8,u.y+9,16,3);
    ctx.fillStyle=u.hp>u.max*0.34?'#7fdc7f':'#ff5340';
    ctx.fillRect(u.x-8,u.y+9,16*Math.max(0,u.hp)/u.max,3); }
    if(u.sel || (u.warned && u.team===PT && !u.dead)){
      ctx.fillStyle='#ffd24a'; ctx.font='10px Courier New';
      const _lbl2 = (g.modo === 'mundial' && u.dorsal) ? u.dorsal + '·' + u.name : u.name;
      if(!hdNome(ctx, _lbl2, u.x, _cima - 3 - _pl, 8.5, '#ffd24a')) ctx.fillText(_lbl2, u.x - _lbl2.length*3, _cima - 2);
    }
  }
  /* (v0.49.1) luz ambiental retirada: ensuciaba a paleta fósforo (feedback de Agarfal) */
  /* (v0.55) O TEMPO PASA: mañá lixeiramente fría → tarde lixeiramente cálida.
     1 hora do mundo = 150s de sim (20 min ≈ 09:00→17:00). MOI sutil (alpha<=0.05)
     — a tintura forte por mapa retirouse na v0.49.1 por "quedar rara"; isto é
     progresivo e case subliminal, como pediu Agarfal. */
  {
    const _wh = mundoHora(g);
    if(_wh < 11){
      ctx.fillStyle = `rgba(120,160,255,${(0.03 * (11 - _wh) / 2).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    } else if(_wh > 15){
      ctx.fillStyle = `rgba(255,140,50,${(0.05 * Math.min(1, (_wh - 15) / 3)).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  /* Caja de selección */
  if(g.drag){
    ctx.strokeStyle='#fff'; ctx.setLineDash([4,4]);
    ctx.strokeRect(g.drag.x, g.drag.y, g.drag.x2-g.drag.x, g.drag.y2-g.drag.y);
    ctx.setLineDash([]);
  }
  /* (v0.83) Capa de efectos de lectura, por riba de todo o do mundo:
     ondas de choque, marcas de abate e cruz de reparación. */
  try{
    if(typeof efxDebuxar === 'function') efxDebuxar(g, _fxDt);
  }catch(e){ console.error('[efectos]', e); }
  /* Info producción */
  const p=g.prod[PT];
  const _pon = (el, v) => { if(el && el._txt !== v){ el._txt = v; el.textContent = v; } };   /* reescribir o mesmo texto 60 veces por segundo obriga a recolocar a páxina */
  _pon($('prodinfo'), p
    ? TXT('hud.fabricando', {cls: clsLabel(p.cls), s: Math.ceil(p.left/60), n: g.sectors.filter(s=>s.owner===PT).length, pct: Math.round((1-prodFactor(g,PT))*100)})
    : TXT('hud.colaLibre', {n: g.sectors.filter(s=>s.owner===PT).length}));
  /* (v0.22) Botón de muro: só visible con ENGINEER seleccionado */
  $('pMuro').style.display = g.units.some(u => u.team===PT && !u.dead && !u.inside && u.sel && u.eng) ? '' : 'none';
  /* (v0.11) Indicador de formación */
  const formInfo = $('forminfo');
  if(formInfo){
    if(formacionAtiva){
      formInfo.style.color = '#7fdc7f';
      formInfo.style.borderColor = '#7fdc7f';
      _pon(formInfo, TXT('hud.formOn'));
    } else {
      formInfo.style.color = '#888';
      formInfo.style.borderColor = '#555';
      _pon(formInfo, TXT('hud.formOff'));
    }
  }
  /* Indicador del radar central */
  const radarInfo = $('radarinfo');
  /* (v1.04) Sen radar no mapa, tampouco chapa no HUD: dicir "RADAR:
     NEUTRAL" nunha operación onde non hai radar é prometer algo que
     capturar que non existe. */
  if(g.radar && g.radar.oculto){ radarInfo.style.display = 'none'; return; }
  radarInfo.style.display = '';
  if(g.radar.owner === PT){
    radarInfo.style.color = '#4f8aff';
    radarInfo.style.borderColor = '#4f8aff';
    _pon(radarInfo, TXT('hud.radarTeu'));
  } else if(g.radar.owner === ET){
    radarInfo.style.color = '#ff5340';
    radarInfo.style.borderColor = '#ff5340';
    _pon(radarInfo, TXT('hud.radarInimigo'));
  } else {
    radarInfo.style.color = '#8a6200';
    radarInfo.style.borderColor = '#8a6200';
    _pon(radarInfo, TXT('hud.radarNeutral'));
  }
}

