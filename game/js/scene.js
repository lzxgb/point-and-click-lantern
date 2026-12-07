// Hand-painted 2D Canvas renderer for "The Last Lantern of Foghill".

export class SceneRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 960;
    this.sceneBottom = 738;
    this.time = 0;

    this.raindrops = Array.from({ length: 78 }, (_, i) => ({
      x: ((i * 173) % 1320) - 20,
      y: (i * 97) % 740,
      len: 14 + (i % 5) * 4,
      speed: 360 + (i % 4) * 55,
    }));

    this.fireflies = Array.from({ length: 28 }, (_, i) => ({
      baseX: 80 + ((i * 197) % 1140),
      baseY: 180 + ((i * 131) % 490),
      phase: i * 0.9,
      speed: 0.7 + (i % 4) * 0.25,
    }));

    this.musicNotes = [];
    this.noteSpawnTimer = 0;

    this.villageHouses = [
      { x: 64, y: 318, w: 68, h: 52, roof: 22, threshold: 0.12 },
      { x: 152, y: 292, w: 74, h: 56, roof: 24, threshold: 0.24 },
      { x: 248, y: 332, w: 60, h: 46, roof: 18, threshold: 0.36 },
      { x: 938, y: 326, w: 66, h: 50, roof: 22, threshold: 0.48 },
      { x: 1030, y: 298, w: 76, h: 58, roof: 25, threshold: 0.62 },
      { x: 1126, y: 322, w: 72, h: 54, roof: 22, threshold: 0.76 },
      { x: 1208, y: 344, w: 54, h: 44, roof: 18, threshold: 0.88 },
    ];
  }

  update(dt, state) {
    this.time += dt;

    if (state.lanternLit) {
      state.endingProgress = Math.min(1, state.endingProgress + dt * 0.55);
      state.lanternGlow = Math.min(1, state.lanternGlow + dt * 1.4);
    }

    const rainAlpha = 1 - state.lanternGlow;
    if (rainAlpha > 0.02) {
      for (const drop of this.raindrops) {
        drop.x -= drop.speed * 0.22 * dt;
        drop.y += drop.speed * dt;
        if (drop.y > this.sceneBottom) {
          drop.y = -20;
          drop.x = ((drop.x + 1340) % 1320) - 20;
        }
      }
    }

    if (state.gramophonePlaying) {
      this.noteSpawnTimer -= dt;
      if (this.noteSpawnTimer <= 0) {
        this.noteSpawnTimer = 0.34;
        this.musicNotes.push({
          x: 1038 + (Math.random() - 0.5) * 14,
          y: 438,
          vx: -48 - Math.random() * 24,
          vy: -36 - Math.random() * 18,
          age: 0,
          life: 2.3,
          glyph: Math.random() > 0.4 ? '♪' : '♫',
        });
      }
    }

    for (let i = this.musicNotes.length - 1; i >= 0; i -= 1) {
      const n = this.musicNotes[i];
      n.age += dt;
      n.x += n.vx * dt;
      n.y += n.vy * dt + Math.sin(n.age * 5) * 12 * dt;
      if (n.age >= n.life) {
        this.musicNotes.splice(i, 1);
      }
    }
  }

  render(state, pip, hotspots, hoveredSpot, pointer) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    this.drawSkyAndMountains(ctx, state);
    this.drawDistantVillage(ctx, state);
    this.drawMistBands(ctx, state);
    this.drawStreetAndReflections(ctx, state, pip);
    this.drawTeahouse(ctx, state);
    this.drawMailbox(ctx, state);
    this.drawCabinet(ctx, state);
    this.drawGramophone(ctx, state);
    this.drawWindowsillCatAndCanister(ctx, state);
    this.drawEaveLantern(ctx, state);
    this.drawGrannyWen(ctx, state);
    this.drawPip(ctx, pip, state);
    this.drawWeatherAndNotes(ctx, state);
    this.drawHotspotOverlays(ctx, state, hotspots, hoveredSpot, pointer);
  }

  drawSkyAndMountains(ctx, state) {
    const glow = state.lanternGlow;
    const sky = ctx.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, glow > 0.5 ? '#101d38' : '#0b1326');
    sky.addColorStop(0.55, glow > 0.5 ? '#1c2f50' : '#14223d');
    sky.addColorStop(1, glow > 0.5 ? '#2f4562' : '#22344f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.sceneBottom);

    // Crescent moon & halo (brighter once storm clears)
    const moonAlpha = 0.25 + glow * 0.75;
    ctx.save();
    ctx.globalAlpha = moonAlpha;
    const moonGrad = ctx.createRadialGradient(210, 108, 10, 210, 108, 120);
    moonGrad.addColorStop(0, 'rgba(255, 240, 195, 0.45)');
    moonGrad.addColorStop(1, 'rgba(255, 240, 195, 0)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(210, 108, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8e9be';
    ctx.beginPath();
    ctx.arc(210, 108, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = glow > 0.5 ? '#12203d' : '#0d172e';
    ctx.beginPath();
    ctx.arc(222, 102, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Twinkling stars
    ctx.save();
    for (let i = 0; i < 36; i += 1) {
      const sx = (i * 157 + 43) % 1250;
      const sy = 26 + ((i * 71) % 190);
      const twinkle = 0.45 + 0.55 * Math.sin(this.time * 2.1 + i);
      ctx.globalAlpha = (0.18 + glow * 0.65) * twinkle;
      ctx.fillStyle = i % 3 === 0 ? '#ffe7a3' : '#d6e6ff';
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 2) + 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Far mountain ridge
    ctx.fillStyle = '#182844';
    ctx.beginPath();
    ctx.moveTo(0, 390);
    ctx.quadraticCurveTo(150, 225, 310, 315);
    ctx.quadraticCurveTo(470, 195, 650, 285);
    ctx.quadraticCurveTo(840, 185, 1015, 278);
    ctx.quadraticCurveTo(1160, 210, 1280, 290);
    ctx.lineTo(1280, 520);
    ctx.lineTo(0, 520);
    ctx.closePath();
    ctx.fill();

    // Mid mountain slope
    ctx.fillStyle = '#132037';
    ctx.beginPath();
    ctx.moveTo(0, 410);
    ctx.quadraticCurveTo(140, 310, 320, 380);
    ctx.lineTo(910, 385);
    ctx.quadraticCurveTo(1100, 315, 1280, 375);
    ctx.lineTo(1280, 560);
    ctx.lineTo(0, 560);
    ctx.closePath();
    ctx.fill();

    // Pine silhouettes along the ridge
    ctx.fillStyle = '#0e192c';
    const treeXs = [28, 56, 118, 226, 304, 916, 1005, 1104, 1196, 1248];
    for (const tx of treeXs) {
      const ty = 358 + (tx % 27);
      ctx.beginPath();
      ctx.moveTo(tx, ty - 42);
      ctx.lineTo(tx - 16, ty + 8);
      ctx.lineTo(tx + 16, ty + 8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tx, ty - 26);
      ctx.lineTo(tx - 20, ty + 20);
      ctx.lineTo(tx + 20, ty + 20);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawDistantVillage(ctx, state) {
    for (const h of this.villageHouses) {
      const lit = state.lanternLit && state.endingProgress >= h.threshold;

      // House body
      ctx.fillStyle = '#18243b';
      ctx.fillRect(h.x, h.y, h.w, h.h);

      // Pitched eaves roof
      ctx.fillStyle = '#0f182a';
      ctx.beginPath();
      ctx.moveTo(h.x - 10, h.y + 4);
      ctx.lineTo(h.x + h.w / 2, h.y - h.roof);
      ctx.lineTo(h.x + h.w + 10, h.y + 4);
      ctx.closePath();
      ctx.fill();

      // Windows (turn warm gold sequentially in the ending!)
      const winW = 12;
      const winH = 14;
      const wy = h.y + 16;
      const wx1 = h.x + 12;
      const wx2 = h.x + h.w - 24;

      if (lit) {
        const halo = ctx.createRadialGradient(h.x + h.w / 2, wy + 7, 4, h.x + h.w / 2, wy + 7, 44);
        halo.addColorStop(0, 'rgba(255, 208, 105, 0.55)');
        halo.addColorStop(1, 'rgba(255, 208, 105, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(h.x + h.w / 2, wy + 7, 44, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = lit ? '#ffd36b' : '#263858';
      ctx.fillRect(wx1, wy, winW, winH);
      ctx.fillRect(wx2, wy, winW, winH);
    }
  }

  drawMistBands(ctx, state) {
    const mistAlpha = 0.22 * (1 - state.lanternGlow * 0.55);
    ctx.save();
    ctx.globalAlpha = mistAlpha;
    for (let i = 0; i < 3; i += 1) {
      const offset = Math.sin(this.time * 0.35 + i * 2) * 35;
      const y = 372 + i * 32;
      const grad = ctx.createLinearGradient(0, y - 16, 0, y + 26);
      grad.addColorStop(0, 'rgba(180, 206, 235, 0)');
      grad.addColorStop(0.5, 'rgba(180, 206, 235, 0.55)');
      grad.addColorStop(1, 'rgba(180, 206, 235, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(offset - 40, y - 16, 1360, 42);
    }
    ctx.restore();
  }

  drawStreetAndReflections(ctx, state, pip) {
    // Low stone wall & terrace behind sidewalk
    ctx.fillStyle = '#1b263c';
    ctx.fillRect(0, 560, this.width, 96);
    ctx.fillStyle = '#273552';
    ctx.fillRect(0, 554, this.width, 10);

    // Sidewalk & cobblestone road
    const roadGrad = ctx.createLinearGradient(0, 648, 0, this.sceneBottom);
    roadGrad.addColorStop(0, '#1f2b42');
    roadGrad.addColorStop(1, '#121a2a');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, 648, this.width, this.sceneBottom - 648);

    // Hand-drawn cobblestones
    ctx.strokeStyle = 'rgba(10, 15, 25, 0.55)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row += 1) {
      const y = 656 + row * 21;
      const shift = (row % 2) * 34;
      for (let x = -30 + shift; x < this.width + 40; x += 68) {
        ctx.fillStyle = (x + row * 19) % 3 === 0 ? '#24314a' : '#1d2940';
        ctx.beginPath();
        ctx.roundRect(x, y, 60, 16, 5);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Warm window & doorway puddle reflections on wet stones
    const refl = ctx.createRadialGradient(545, 682, 18, 545, 682, 180);
    refl.addColorStop(0, 'rgba(255, 191, 92, 0.34)');
    refl.addColorStop(1, 'rgba(255, 191, 92, 0)');
    ctx.fillStyle = refl;
    ctx.fillRect(320, 648, 460, 90);

    const winRefl = ctx.createRadialGradient(975, 682, 14, 975, 682, 175);
    winRefl.addColorStop(0, 'rgba(255, 186, 86, 0.28)');
    winRefl.addColorStop(1, 'rgba(255, 186, 86, 0)');
    ctx.fillStyle = winRefl;
    ctx.fillRect(760, 648, 430, 90);

    // Big lantern reflection once lit
    if (state.lanternGlow > 0) {
      ctx.save();
      ctx.globalAlpha = state.lanternGlow * 0.55;
      const lRefl = ctx.createRadialGradient(392, 690, 20, 392, 690, 310);
      lRefl.addColorStop(0, 'rgba(255, 214, 110, 0.65)');
      lRefl.addColorStop(1, 'rgba(255, 214, 110, 0)');
      ctx.fillStyle = lRefl;
      ctx.fillRect(60, 648, 700, 90);
      ctx.restore();
    }

    // Walk click ripple
    if (pip.ripple) {
      const progress = pip.ripple.age / 0.55;
      ctx.save();
      ctx.globalAlpha = (1 - progress) * 0.85;
      ctx.strokeStyle = '#ffd67d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(pip.ripple.x, pip.ripple.y, 10 + progress * 24, 4 + progress * 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawTeahouse(ctx, state) {
    // Main teahouse timber & plaster facade
    ctx.fillStyle = '#2d2428';
    ctx.fillRect(285, 265, 860, 385);

    // Warm inner plaster panels
    ctx.fillStyle = '#3d3031';
    ctx.fillRect(305, 285, 820, 360);

    // Porch wooden deck & steps
    ctx.fillStyle = '#473026';
    ctx.fillRect(455, 628, 390, 22);
    ctx.fillStyle = '#38251d';
    ctx.fillRect(442, 644, 416, 12);

    // Timber beams & columns
    ctx.fillStyle = '#221716';
    const cols = [292, 462, 636, 786, 954, 1126];
    for (const cx of cols) {
      ctx.fillRect(cx, 265, 18, 385);
    }
    ctx.fillRect(285, 265, 860, 22);
    ctx.fillRect(285, 392, 860, 14);

    // Sweeping curved mountain tile roof
    ctx.fillStyle = '#182438';
    ctx.beginPath();
    ctx.moveTo(222, 274);
    ctx.quadraticCurveTo(320, 232, 430, 165);
    ctx.lineTo(1045, 165);
    ctx.quadraticCurveTo(1140, 226, 1206, 268);
    ctx.lineTo(1188, 284);
    ctx.lineTo(240, 284);
    ctx.closePath();
    ctx.fill();

    // Roof ridge ornament & tile ribs
    ctx.strokeStyle = '#304366';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(430, 165);
    ctx.lineTo(1045, 165);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(78, 102, 142, 0.35)';
    ctx.lineWidth = 2;
    for (let rx = 310; rx <= 1130; rx += 46) {
      ctx.beginPath();
      ctx.moveTo(rx, 276);
      ctx.lineTo(rx + (rx < 720 ? 30 : -26), 174);
      ctx.stroke();
    }

    // Warm paper-screen teahouse doorway (center)
    const doorGlow = ctx.createLinearGradient(480, 410, 480, 628);
    doorGlow.addColorStop(0, '#ffd478');
    doorGlow.addColorStop(1, '#e8933c');
    ctx.fillStyle = doorGlow;
    ctx.fillRect(486, 414, 144, 214);

    // Door lattice mullions
    ctx.strokeStyle = '#472a1c';
    ctx.lineWidth = 4;
    ctx.strokeRect(486, 414, 144, 214);
    for (let dy = 456; dy < 610; dy += 44) {
      ctx.beginPath();
      ctx.moveTo(486, dy);
      ctx.lineTo(630, dy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(558, 414);
    ctx.lineTo(558, 628);
    ctx.stroke();

    // Carved hanging signboard: "MISTY PEAK TEA"
    ctx.fillStyle = '#251714';
    ctx.strokeStyle = '#d39c4b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(452, 312, 232, 54, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8d78e';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MISTY PEAK TEA', 568, 346);
    ctx.textAlign = 'left';

    // Left bay window (cat + tea canister sill)
    const win1 = ctx.createLinearGradient(810, 422, 810, 540);
    win1.addColorStop(0, '#ffd57b');
    win1.addColorStop(1, '#df8d3a');
    ctx.fillStyle = win1;
    ctx.fillRect(808, 422, 142, 112);
    ctx.strokeStyle = '#331f16';
    ctx.lineWidth = 5;
    ctx.strokeRect(808, 422, 142, 112);
    // Wooden windowsill ledge
    ctx.fillStyle = '#5d3c2b';
    ctx.fillRect(798, 530, 162, 16);

    // Right bay window (gramophone showcase)
    const win2 = ctx.createLinearGradient(980, 405, 980, 550);
    win2.addColorStop(0, '#ffda88');
    win2.addColorStop(1, '#da8436');
    ctx.fillStyle = win2;
    ctx.fillRect(982, 410, 140, 134);
    ctx.strokeStyle = '#331f16';
    ctx.lineWidth = 5;
    ctx.strokeRect(982, 410, 140, 134);
    ctx.fillStyle = '#5d3c2b';
    ctx.fillRect(974, 538, 156, 16);

    // Upper dormer window
    ctx.fillStyle = state.lanternGlow > 0.3 ? '#ffd87e' : '#3a4b68';
    ctx.fillRect(792, 298, 90, 62);
    ctx.strokeStyle = '#241714';
    ctx.lineWidth = 4;
    ctx.strokeRect(792, 298, 90, 62);
  }

  drawMailbox(ctx, state) {
    // Old clock-post mailbox on left foreground
    const x = 136;
    // Wooden pedestal post
    ctx.fillStyle = '#3f2c23';
    ctx.fillRect(x - 14, 555, 28, 108);
    ctx.fillStyle = '#2a1c16';
    ctx.fillRect(x - 24, 650, 48, 16);

    // Cast-iron mailbox body
    ctx.fillStyle = '#334d5c';
    ctx.strokeStyle = '#89a7b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x - 32, 512, 64, 56, 8);
    ctx.fill();
    ctx.stroke();

    // Door (ajar if searched)
    if (state.mailboxSearched) {
      ctx.fillStyle = '#18242c';
      ctx.fillRect(x - 20, 524, 40, 32);
      ctx.fillStyle = '#45677a';
      ctx.fillRect(x - 38, 522, 18, 36);
    } else {
      ctx.fillStyle = '#c99744';
      ctx.fillRect(x - 16, 524, 32, 6);
      ctx.beginPath();
      ctx.arc(x + 12, 542, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ornate brass clock turret on top of mailbox
    ctx.fillStyle = '#b98637';
    ctx.beginPath();
    ctx.arc(x, 492, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5e7c4';
    ctx.beginPath();
    ctx.arc(x, 492, 16, 0, Math.PI * 2);
    ctx.fill();
    // Stuck midnight clock hands
    ctx.strokeStyle = '#2b2018';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, 492);
    ctx.lineTo(x, 480);
    ctx.moveTo(x, 492);
    ctx.lineTo(x + 6, 492);
    ctx.stroke();
  }

  drawCabinet(ctx, state) {
    // Wall-mounted side cabinet between doorway and window
    const x = 678;
    const y = 498;
    ctx.fillStyle = '#4e3123';
    ctx.strokeStyle = '#24150e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, 74, 108, 6);
    ctx.fill();
    ctx.stroke();

    if (state.cabinetUnlocked) {
      // Open cabinet interior
      ctx.fillStyle = '#22150f';
      ctx.fillRect(x + 8, y + 10, 58, 88);
      // Shelf & teacups
      ctx.fillStyle = '#6c4732';
      ctx.fillRect(x + 8, y + 54, 58, 6);
      ctx.fillStyle = '#9cd0bc';
      ctx.fillRect(x + 16, y + 40, 14, 14);
      ctx.fillRect(x + 38, y + 40, 14, 14);
    } else {
      // Closed paneled door & gleaming brass padlock
      ctx.strokeStyle = '#754b34';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 10, y + 12, 54, 84);
      // Brass padlock
      ctx.strokeStyle = '#f5cb6e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + 22, y + 52, 6, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#e8b349';
      ctx.beginPath();
      ctx.roundRect(x + 14, y + 53, 16, 16, 3);
      ctx.fill();
      ctx.fillStyle = '#24150e';
      ctx.beginPath();
      ctx.arc(x + 22, y + 61, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawGramophone(ctx, state) {
    // Mahogany gramophone inside right bay window
    const bx = 1044;
    const by = 498;
    const pulse = state.gramophonePlaying ? Math.sin(this.time * 10) * 2.5 : 0;

    // Turntable base
    ctx.fillStyle = '#5c2d1e';
    ctx.strokeStyle = '#2b130c';
    ctx.lineWidth = 2.5;
    ctx.fillRect(bx - 32, by + 4, 64, 34);
    ctx.strokeRect(bx - 32, by + 4, 64, 34);

    // Spinning record disc
    ctx.fillStyle = '#181a20';
    ctx.beginPath();
    ctx.ellipse(bx - 4, by + 3, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brass tonearm & flared morning-glory horn
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(bx + 18, by + 4);
    ctx.quadraticCurveTo(bx + 26, by - 26, bx + 4, by - 42 + pulse * 0.4);
    ctx.stroke();

    const hornGrad = ctx.createLinearGradient(bx - 42, by - 75, bx + 16, by - 25);
    hornGrad.addColorStop(0, '#ffe394');
    hornGrad.addColorStop(0.55, '#dfa43e');
    hornGrad.addColorStop(1, '#9c671c');
    ctx.fillStyle = hornGrad;
    ctx.beginPath();
    ctx.moveTo(bx + 6, by - 40 + pulse * 0.4);
    ctx.quadraticCurveTo(bx - 18, by - 78, bx - 44, by - 66 + pulse);
    ctx.quadraticCurveTo(bx - 32, by - 36, bx - 38, by - 16 + pulse);
    ctx.quadraticCurveTo(bx - 12, by - 20, bx + 6, by - 36 + pulse * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#734a12';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  drawWindowsillCatAndCanister(ctx, state) {
    // Tea canister on sill (unless taken)
    if (!state.canisterTaken) {
      const tx = 900;
      const ty = 486;
      ctx.fillStyle = '#479c8b';
      ctx.strokeStyle = '#a4ebd8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(tx, ty, 30, 42, 6);
      ctx.fill();
      ctx.stroke();
      // Gold lid & moon emblem
      ctx.fillStyle = '#e5b95c';
      ctx.fillRect(tx + 4, ty - 7, 22, 8);
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.arc(tx + 15, ty + 21, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mochi the ginger tabby cat
    const catX = state.catMoved ? 792 : 865;
    const catY = state.catMoved ? 618 : 504;
    const bob = state.catMoved ? Math.sin(this.time * 6) * 2.5 : Math.sin(this.time * 2) * 1;

    ctx.save();
    ctx.translate(catX, catY + bob);

    // Tail
    ctx.strokeStyle = '#df8638';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 12);
    ctx.quadraticCurveTo(-34, 4 + Math.sin(this.time * 4) * 5, -28, -12);
    ctx.stroke();

    // Plump cat body
    ctx.fillStyle = '#e58e40';
    ctx.beginPath();
    ctx.ellipse(0, 8, 22, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    // White belly patch
    ctx.fillStyle = '#f8ead2';
    ctx.beginPath();
    ctx.ellipse(2, 12, 11, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head & ears
    ctx.fillStyle = '#e58e40';
    ctx.beginPath();
    ctx.arc(4, -12, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-8, -18);
    ctx.lineTo(-10, -32);
    ctx.lineTo(0, -24);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -24);
    ctx.lineTo(16, -32);
    ctx.lineTo(16, -18);
    ctx.fill();

    // Expressive eyes (sleepy guard vs happy closed arcs)
    ctx.strokeStyle = '#2d1c10';
    ctx.lineWidth = 2;
    if (state.catMoved) {
      ctx.beginPath();
      ctx.arc(-1, -13, 3.2, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, -13, 3.2, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2d1c10';
      ctx.beginPath();
      ctx.arc(-1, -13, 2.3, 0, Math.PI * 2);
      ctx.arc(10, -13, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little pink nose
    ctx.fillStyle = '#f08a8a';
    ctx.beginPath();
    ctx.arc(5, -9, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawEaveLantern(ctx, state) {
    const lx = 390;
    const ly = 326;
    const sway = Math.sin(this.time * 1.4) * (state.lanternLit ? 1.5 : 3);

    ctx.save();
    ctx.translate(lx, 268);
    ctx.rotate((sway * Math.PI) / 180);

    // Iron bracket & chain
    ctx.strokeStyle = '#1e2533';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 26);
    ctx.stroke();

    // Large golden halo when lit
    if (state.lanternGlow > 0) {
      ctx.save();
      ctx.globalAlpha = state.lanternGlow;
      const halo = ctx.createRadialGradient(0, 58, 12, 0, 58, 265);
      halo.addColorStop(0, 'rgba(255, 224, 124, 0.92)');
      halo.addColorStop(0.35, 'rgba(255, 180, 68, 0.42)');
      halo.addColorStop(1, 'rgba(255, 160, 50, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 58, 265, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Lantern roof cap
    ctx.fillStyle = '#232938';
    ctx.beginPath();
    ctx.moveTo(-34, 34);
    ctx.lineTo(0, 18);
    ctx.lineTo(34, 34);
    ctx.closePath();
    ctx.fill();

    // Lantern glass chamber
    let glassColor = '#557296';
    if (state.lanternLit) glassColor = '#ffe48a';
    else if (state.lanternOiled) glassColor = '#a89660';

    ctx.fillStyle = glassColor;
    ctx.strokeStyle = '#1f2330';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, 34);
    ctx.lineTo(24, 34);
    ctx.lineTo(18, 84);
    ctx.lineTo(-18, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner mullions & flame
    ctx.strokeStyle = '#2d2420';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-8, 34);
    ctx.lineTo(-6, 84);
    ctx.moveTo(8, 34);
    ctx.lineTo(6, 84);
    ctx.stroke();

    if (state.lanternLit) {
      const flicker = Math.sin(this.time * 14) * 2;
      ctx.fillStyle = '#fff8d4';
      ctx.beginPath();
      ctx.ellipse(0, 59 + flicker * 0.3, 8, 13 + flicker * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.lanternOiled) {
      ctx.fillStyle = '#f2d57c';
      ctx.fillRect(-14, 72, 28, 10);
    }

    // Bottom finial
    ctx.fillStyle = '#232938';
    ctx.beginPath();
    ctx.moveTo(-20, 84);
    ctx.lineTo(20, 84);
    ctx.lineTo(0, 98);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  drawGrannyWen(ctx, state) {
    const gx = 548;
    const gy = 636;
    const breathe = Math.sin(this.time * 2.2) * 1.6;

    ctx.save();
    ctx.translate(gx, gy);

    // Shadow
    ctx.fillStyle = 'rgba(12, 10, 18, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Indigo skirt
    ctx.fillStyle = '#2b3e63';
    ctx.beginPath();
    ctx.moveTo(-24, -76);
    ctx.lineTo(24, -76);
    ctx.lineTo(32, 2);
    ctx.lineTo(-32, 2);
    ctx.closePath();
    ctx.fill();

    // Cream tea apron
    ctx.fillStyle = '#efe2c7';
    ctx.beginPath();
    ctx.moveTo(-16, -72);
    ctx.lineTo(16, -72);
    ctx.lineTo(20, -4);
    ctx.lineTo(-20, -4);
    ctx.closePath();
    ctx.fill();

    // Warm plum quilted jacket
    ctx.fillStyle = '#7d3a4b';
    ctx.beginPath();
    ctx.roundRect(-24, -126 + breathe, 48, 56, 12);
    ctx.fill();

    // Collar trim
    ctx.strokeStyle = '#e7bd6f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-12, -122 + breathe);
    ctx.lineTo(0, -108 + breathe);
    ctx.lineTo(12, -122 + breathe);
    ctx.stroke();

    // Head & silver hair bun with jade pin
    ctx.fillStyle = '#f3cba8';
    ctx.beginPath();
    ctx.arc(0, -145 + breathe, 19, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#cfd7e3';
    ctx.beginPath();
    ctx.arc(0, -153 + breathe, 19, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(4, -172 + breathe, 10, 0, Math.PI * 2);
    ctx.fill();

    // Jade hairpin
    ctx.strokeStyle = '#55b89d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, -176 + breathe);
    ctx.lineTo(18, -168 + breathe);
    ctx.stroke();

    // Friendly eyes & smile
    ctx.fillStyle = '#2d1c16';
    ctx.beginPath();
    ctx.arc(-6, -144 + breathe, 2.2, 0, Math.PI * 2);
    ctx.arc(5, -144 + breathe, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b4636';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-0.5, -138 + breathe, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Wooden tea tray in left hand
    ctx.fillStyle = '#6e452b';
    ctx.beginPath();
    ctx.roundRect(-42, -96 + breathe, 28, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#d8ece2';
    ctx.fillRect(-35, -106 + breathe, 12, 10);

    // Subtle cheerful wave if ending reached
    if (state.endingReached) {
      ctx.strokeStyle = '#7d3a4b';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22, -114 + breathe);
      ctx.lineTo(36, -132 + Math.sin(this.time * 5) * 4);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawPip(ctx, pip, state) {
    const walking = pip.isWalking();
    const bob = walking ? Math.abs(Math.sin(pip.walkPhase)) * 6 : Math.sin(pip.idleTime * 2.5) * 1.6;
    const stride = walking ? Math.sin(pip.walkPhase) * 9 : 0;

    ctx.save();
    ctx.translate(pip.x, pip.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(8, 10, 18, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(pip.facing, 1);

    // Boots
    ctx.fillStyle = '#2e201b';
    ctx.beginPath();
    ctx.roundRect(-14 - stride, -12, 13, 14, 4);
    ctx.roundRect(2 + stride, -12, 13, 14, 4);
    ctx.fill();

    // Round saffron-amber apprentice cloak (distinct silhouette!)
    ctx.fillStyle = '#d98a36';
    ctx.strokeStyle = '#382112';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-26, -14 - bob);
    ctx.quadraticCurveTo(-24, -84 - bob, 0, -92 - bob);
    ctx.quadraticCurveTo(25, -84 - bob, 27, -14 - bob);
    ctx.quadraticCurveTo(0, -6 - bob, -26, -14 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cloak trim & satchel strap
    ctx.strokeStyle = '#f8d27d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-22, -17 - bob);
    ctx.quadraticCurveTo(0, -10 - bob, 23, -17 - bob);
    ctx.stroke();

    // Head & pointy hood
    ctx.fillStyle = '#f5cfb0';
    ctx.beginPath();
    ctx.arc(3, -102 - bob, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c47427';
    ctx.beginPath();
    ctx.arc(0, -105 - bob, 19, Math.PI * 0.72, Math.PI * 1.92);
    ctx.lineTo(-22, -112 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#382112';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#221610';
    ctx.beginPath();
    ctx.arc(9, -102 - bob, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Small apprentice brass hand-lantern carried at front
    ctx.fillStyle = state.lanternLit ? '#ffe68c' : '#6c84a3';
    ctx.strokeStyle = '#2b2016';
    ctx.lineWidth = 2;
    ctx.fillRect(18, -46 - bob, 12, 16);
    ctx.strokeRect(18, -46 - bob, 12, 16);

    ctx.restore();
  }

  drawWeatherAndNotes(ctx, state) {
    // Rain streaks fade out after lighting
    const rainAlpha = 0.28 * (1 - state.lanternGlow);
    if (rainAlpha > 0.02) {
      ctx.save();
      ctx.strokeStyle = `rgba(182, 210, 245, ${rainAlpha})`;
      ctx.lineWidth = 1.4;
      for (const drop of this.raindrops) {
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - drop.len * 0.22, drop.y + drop.len);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Warm golden fireflies appear after lighting
    if (state.lanternGlow > 0.25) {
      ctx.save();
      for (const f of this.fireflies) {
        const fx = f.baseX + Math.sin(this.time * f.speed + f.phase) * 18;
        const fy = f.baseY + Math.cos(this.time * f.speed * 1.3 + f.phase) * 14;
        const pulse = 0.4 + 0.6 * Math.sin(this.time * 3.5 + f.phase);
        ctx.globalAlpha = state.lanternGlow * pulse * 0.85;
        ctx.fillStyle = '#ffe585';
        ctx.beginPath();
        ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating golden musical notes from the gramophone
    ctx.save();
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    for (const n of this.musicNotes) {
      const alpha = Math.sin((n.age / n.life) * Math.PI);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = '#ffe082';
      ctx.fillText(n.glyph, n.x, n.y);
    }
    ctx.restore();
  }

  drawHotspotOverlays(ctx, state, hotspots, hoveredSpot, pointer) {
    const showAll = state.highlightHotspots;

    for (const spot of hotspots) {
      if (!spot.isVisible()) continue;
      const isHovered = hoveredSpot && hoveredSpot.id === spot.id;
      if (!showAll && !isHovered) continue;

      const { x, y, w, h } = spot.rect;
      const pad = 4;
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 4.5);

      ctx.save();
      ctx.strokeStyle = isHovered
        ? '#ffe07d'
        : `rgba(244, 203, 108, ${0.55 * pulse})`;
      ctx.lineWidth = isHovered ? 3 : 2;

      // Painted corner brackets around the hotspot
      const b = 12;
      const left = x - pad;
      const right = x + w + pad;
      const top = y - pad;
      const bottom = y + h + pad;

      ctx.beginPath();
      // Top-left
      ctx.moveTo(left, top + b);
      ctx.lineTo(left, top);
      ctx.lineTo(left + b, top);
      // Top-right
      ctx.moveTo(right - b, top);
      ctx.lineTo(right, top);
      ctx.lineTo(right, top + b);
      // Bottom-left
      ctx.moveTo(left, bottom - b);
      ctx.lineTo(left, bottom);
      ctx.lineTo(left + b, bottom);
      // Bottom-right
      ctx.moveTo(right - b, bottom);
      ctx.lineTo(right, bottom);
      ctx.lineTo(right, bottom - b);
      ctx.stroke();

      if (showAll && !isHovered) {
        this.drawLabelPill(ctx, x + w / 2, y - 14, spot.label, false);
      }
      ctx.restore();
    }

    // Crisp hover tooltip pill near hovered hotspot/cursor
    if (hoveredSpot) {
      const selected = state.selectedItemId
        ? {
            name:
              state.selectedItemId === 'brass_key'
                ? 'Brass Key'
                : state.selectedItemId === 'tea_canister'
                  ? 'Tea Canister'
                  : 'Storm Matches',
          }
        : null;
      const label = hoveredSpot.getHoverText(selected);
      const tx = Math.max(130, Math.min(this.width - 130, pointer.x));
      const ty = Math.max(58, Math.min(this.sceneBottom - 26, pointer.y - 26));
      this.drawLabelPill(ctx, tx, ty, label, true);
    }
  }

  drawLabelPill(ctx, cx, cy, text, emphasized) {
    ctx.save();
    ctx.font = emphasized ? '600 16px Georgia, serif' : '600 13px Georgia, serif';
    const metrics = ctx.measureText(text);
    const padX = emphasized ? 14 : 10;
    const boxW = metrics.width + padX * 2;
    const boxH = emphasized ? 30 : 24;
    const x = Math.max(12, Math.min(this.width - boxW - 12, cx - boxW / 2));
    const y = Math.max(12, cy - boxH / 2);

    ctx.fillStyle = emphasized ? 'rgba(18, 24, 38, 0.92)' : 'rgba(18, 24, 38, 0.78)';
    ctx.strokeStyle = emphasized ? '#f7cf72' : '#9ab0cc';
    ctx.lineWidth = emphasized ? 2 : 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = emphasized ? '#fff1c4' : '#dbe6f5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + boxW / 2, y + boxH / 2 + 1);
    ctx.restore();
  }
}
