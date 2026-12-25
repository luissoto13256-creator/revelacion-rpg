// Top-down 2.5D handcrafted Dominican RPG renderer & movement engine
// Visual System v2.0 — «Códice Caribeño — Acuarela Sagrada»

class WorldEngine {
  constructor(canvas, minimapCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.minimap = minimapCanvas;
    this.mctx = minimapCanvas.getContext('2d');
    this.tileSize = 48;
    this.mapId = 'mella';
    this.grid = [];
    this.player = { x: 10, y: 8, px: 10 * 48, py: 8 * 48, dir: 'down', moving: false, stepTimer: 0 };
    this.keys = { up: false, down: false, left: false, right: false, run: false };
    this.camX = 0;
    this.camY = 0;
    this.animTime = 0;
    this.particles = [];
    this.onPortal = null;
    this.onInteract = null;
    this.onEncounter = null;
    this.stepsSinceBattle = 0;
    this.blocked = false;
  }

  loadMap(mapId, tx, ty) {
    const map = WORLD_MAPS[mapId];
    if (!map) return;
    this.mapId = mapId;
    this.map = map;
    this.grid = map.build();
    const sx = tx !== undefined ? tx : (map.start ? map.start.x : 10);
    const sy = ty !== undefined ? ty : (map.start ? map.start.y : 7);
    this.player.x = sx;
    this.player.y = sy;
    this.player.px = sx * this.tileSize;
    this.player.py = sy * this.tileSize;
    this.stepsSinceBattle = 0;
    this.initWeatherParticles();

    const atmo = document.getElementById('world-atmosphere');
    if (atmo) atmo.className = 'world-atmosphere ' + (map.atmosphere || '');
    this.renderMinimap();
  }

  initWeatherParticles() {
    this.particles = Array.from({ length: 48 }, () => ({
      x: Math.random() * 1400,
      y: Math.random() * 820,
      spd: 0.55 + Math.random() * 1.45,
      size: 1.5 + Math.random() * 2.8,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.2 + Math.random() * 0.45,
    }));
  }

  isSolid(tx, ty) {
    if (!this.grid[ty] || this.grid[ty][tx] === undefined) return true;
    const t = this.grid[ty][tx];
    if (t === 'W' || t === 'T' || t === 'A' || t === 'C') return true;
    if (this.map.npcs && this.map.npcs.some(n => n.x === tx && n.y === ty && !n.isSpark)) return true;
    return false;
  }

  tileAt(tx, ty) {
    if (!this.grid[ty] || this.grid[ty][tx] === undefined) return null;
    return this.grid[ty][tx];
  }

  getNearbyInteractable() {
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const [dx, dy] = dirs[this.player.dir] || [0, 1];
    const candidates = [
      [this.player.x + dx, this.player.y + dy],
      [this.player.x, this.player.y],
      [this.player.x + 1, this.player.y],
      [this.player.x - 1, this.player.y],
      [this.player.x, this.player.y + 1],
      [this.player.x, this.player.y - 1],
    ];
    for (const [cx, cy] of candidates) {
      const npc = (this.map.npcs || []).find(n => n.x === cx && n.y === cy);
      if (npc) return npc;
    }
    return null;
  }

  triggerInteract() {
    if (this.blocked) return;
    const npc = this.getNearbyInteractable();
    if (npc && this.onInteract) this.onInteract(npc);
  }

  update(dt) {
    this.animTime += dt;
    if (this.blocked) return;

    const ts = this.tileSize;
    const targetPx = this.player.x * ts;
    const targetPy = this.player.y * ts;
    const moveSpeed = (this.keys.run ? 295 : 200) * dt;

    if (Math.abs(this.player.px - targetPx) > 1 || Math.abs(this.player.py - targetPy) > 1) {
      const dx = targetPx - this.player.px;
      const dy = targetPy - this.player.py;
      const dist = Math.hypot(dx, dy);
      if (dist <= moveSpeed) {
        this.player.px = targetPx;
        this.player.py = targetPy;
        this.onArrivedTile();
      } else {
        this.player.px += (dx / dist) * moveSpeed;
        this.player.py += (dy / dist) * moveSpeed;
      }
      this.player.moving = true;
    } else {
      this.player.px = targetPx;
      this.player.py = targetPy;
      this.player.moving = false;
      let dx = 0, dy = 0;
      if (this.keys.up) { dy = -1; this.player.dir = 'up'; }
      else if (this.keys.down) { dy = 1; this.player.dir = 'down'; }
      else if (this.keys.left) { dx = -1; this.player.dir = 'left'; }
      else if (this.keys.right) { dx = 1; this.player.dir = 'right'; }

      if (dx !== 0 || dy !== 0) {
        const nx = this.player.x + dx;
        const ny = this.player.y + dy;
        if (!this.isSolid(nx, ny)) {
          this.player.x = nx;
          this.player.y = ny;
          if (window.audio) window.audio.sfx('step');
        }
      }
    }

    // Update nearby interact prompt
    const near = this.getNearbyInteractable();
    const prompt = document.getElementById('interact-prompt');
    const label = document.getElementById('interact-label');
    if (prompt && label) {
      if (near) {
        prompt.classList.remove('hidden');
        label.textContent = near.label || near.name;
      } else {
        prompt.classList.add('hidden');
      }
    }

    this.render(near);
  }

  onArrivedTile() {
    this.renderMinimap();
    const portal = (this.map.portals || []).find(p => p.x === this.player.x && p.y === this.player.y);
    if (portal && this.onPortal) {
      this.onPortal(portal);
      return;
    }
    this.stepsSinceBattle++;
    if (this.map.encounters && this.map.encounters.length > 0 && this.stepsSinceBattle > 7) {
      if (Math.random() < (this.map.encounterRate || 0.03) && this.onEncounter) {
        this.stepsSinceBattle = 0;
        this.onEncounter(this.map.encounters);
      }
    }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.canvas.width = Math.max(320, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(200, Math.floor(rect.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.viewW = rect.width;
    this.viewH = rect.height;
  }

  // Deterministic pseudo-random helper per tile coordinate
  tileHash(x, y, salt = 0) {
    const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  render(nearNpc = null) {
    const ctx = this.ctx;
    const w = this.viewW || 960;
    const h = this.viewH || 540;
    const ts = this.tileSize;
    const map = this.map;
    if (!map) return;

    const worldW = map.width * ts;
    const worldH = map.height * ts;
    this.camX = this.player.px + ts / 2 - w / 2;
    this.camY = this.player.py + ts / 2 - h / 2;
    if (worldW > w) this.camX = Math.max(0, Math.min(this.camX, worldW - w));
    else this.camX = (worldW - w) / 2;
    if (worldH > h) this.camY = Math.max(0, Math.min(this.camY, worldH - h));
    else this.camY = (worldH - h) / 2;

    // Deep obsidian parchment background outside world bounds
    ctx.fillStyle = '#0f0d0c';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-Math.floor(this.camX), -Math.floor(this.camY));

    const p = map.palette;
    const theme = map.theme || 'barrio';

    // PASS 1: Ground & floor tiles
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const t = this.grid[y][x];
        const px = x * ts;
        const py = y * ts;
        this.drawBaseTile(ctx, t, x, y, px, py, ts, p, theme);
      }
    }

    // PASS 2: Ambient occlusion shadows from walls/trees onto adjacent ground
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const t = this.grid[y][x];
        if (t !== 'W' && t !== 'T') {
          const px = x * ts;
          const py = y * ts;
          const north = this.tileAt(x, y - 1);
          const west = this.tileAt(x - 1, y);
          if (north === 'W' || north === 'T') {
            const sg = ctx.createLinearGradient(0, py, 0, py + 16);
            sg.addColorStop(0, 'rgba(12, 9, 8, 0.34)');
            sg.addColorStop(1, 'rgba(12, 9, 8, 0)');
            ctx.fillStyle = sg;
            ctx.fillRect(px, py, ts, 16);
          }
          if (west === 'W') {
            const sg = ctx.createLinearGradient(px, 0, px + 10, 0);
            sg.addColorStop(0, 'rgba(12, 9, 8, 0.2)');
            sg.addColorStop(1, 'rgba(12, 9, 8, 0)');
            ctx.fillStyle = sg;
            ctx.fillRect(px, py, 10, ts);
          }
        }
      }
    }

    // PASS 3: Walls, Props, Portals, Furniture, Rubble
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const t = this.grid[y][x];
        const px = x * ts;
        const py = y * ts;
        if (t === 'W') this.drawWallTile(ctx, x, y, px, py, ts, p, theme);
        else if (t === 'T') this.drawTreeTile(ctx, x, y, px, py, ts, p, theme);
        else if (t === 'C') this.drawFurnitureTile(ctx, px, py, ts, theme);
        else if (t === 'R') this.drawRubbleTile(ctx, x, y, px, py, ts);
        else if (t === 'P') this.drawPortalTile(ctx, px, py, ts);
      }
    }

    // PASS 4: Depth-sorted entities (NPCs + Player)
    const entities = [];
    (map.npcs || []).forEach(npc => {
      entities.push({ type: 'npc', y: npc.y * ts, npc });
    });
    entities.push({ type: 'player', y: this.player.py });
    entities.sort((a, b) => a.y - b.y);

    for (const ent of entities) {
      if (ent.type === 'player') {
        this.drawCharacterSprite(ctx, this.player.px, this.player.py, {
          role: 'laura',
          shirt: '#3b648a',
          hair: '#221714',
          skin: '#c99068',
          dir: this.player.dir,
          walking: this.player.moving,
        });
      } else {
        const npc = ent.npc;
        const nx = npc.x * ts;
        const ny = npc.y * ts;
        const isNear = nearNpc && nearNpc.id === npc.id;

        if (isNear) {
          // Pulsing interactive halo beneath target
          const pulse = 0.55 + Math.sin(this.animTime * 6) * 0.25;
          ctx.save();
          ctx.strokeStyle = `rgba(245, 204, 122, ${pulse})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(nx + ts / 2, ny + 40, 20, 9, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (npc.isSpark) {
          this.drawSparkObject(ctx, nx, ny, ts, npc);
        } else {
          this.drawCharacterSprite(ctx, nx, ny, {
            role: npc.id,
            shirt: npc.color,
            hair: '#231a15',
            skin: '#bd845e',
            dir: 'down',
            walking: false,
          });
        }

        // Refined Códice Caribeño nameplate
        this.drawNameplate(ctx, nx + ts / 2, ny - (npc.isSpark ? 2 : 9), npc.name, isNear);
      }
    }

    ctx.restore();

    // PASS 5: Weather & atmospheric particles
    this.renderWeather(ctx, w, h, map.weather);
  }

  drawBaseTile(ctx, t, x, y, px, py, ts, p, theme) {
    const h1 = this.tileHash(x, y, 1);
    const h2 = this.tileHash(x, y, 2);

    if (t === '#' || t === 'P') {
      // Paved stone/asphalt road with subtle curb & aggregate texture
      ctx.fillStyle = p.road;
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = 'rgba(255, 244, 224, 0.05)';
      ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
      // Asphalt speckles
      ctx.fillStyle = h1 > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(px + Math.floor(h1 * 34) + 4, py + Math.floor(h2 * 34) + 4, 3, 3);
      ctx.fillRect(px + Math.floor(h2 * 30) + 8, py + Math.floor(h1 * 30) + 8, 2, 2);

      // Curb edges where road meets non-road
      const n = this.tileAt(x, y - 1);
      const s = this.tileAt(x, y + 1);
      const w = this.tileAt(x - 1, y);
      const e = this.tileAt(x + 1, y);
      ctx.fillStyle = 'rgba(242, 229, 203, 0.16)';
      if (n && n !== '#' && n !== 'P') ctx.fillRect(px, py, ts, 3);
      if (w && w !== '#' && w !== 'P') ctx.fillRect(px, py, 3, ts);
      ctx.fillStyle = 'rgba(15, 12, 10, 0.24)';
      if (s && s !== '#' && s !== 'P') ctx.fillRect(px, py + ts - 3, ts, 3);
      if (e && e !== '#' && e !== 'P') ctx.fillRect(px + ts - 3, py, 3, ts);

      // Subtle dashed lane markings on horizontal/vertical avenues
      if (theme === 'barrio' || theme === 'babel') {
        const isHoriz = (w === '#' || w === 'P') && (e === '#' || e === 'P') && (n === '#' || s === '#');
        const isVert = (n === '#' || n === 'P') && (s === '#' || s === 'P') && (w === '#' || e === '#');
        if (isHoriz && x % 2 === 0 && n !== '#' && s === '#') {
          ctx.fillStyle = theme === 'babel' ? 'rgba(92, 225, 230, 0.24)' : 'rgba(245, 204, 122, 0.28)';
          ctx.fillRect(px + 10, py + ts - 2, ts - 20, 3);
        } else if (isVert && y % 2 === 0 && w !== '#' && e === '#') {
          ctx.fillStyle = theme === 'babel' ? 'rgba(92, 225, 230, 0.24)' : 'rgba(245, 204, 122, 0.28)';
          ctx.fillRect(px + ts - 2, py + 10, 3, ts - 20);
        }
      }
      return;
    }

    if (t === 'S') {
      // Sculpted desert sand dunes with gentle ripples
      ctx.fillStyle = (x + y) % 2 === 0 ? '#d2a668' : '#c69a5c';
      ctx.fillRect(px, py, ts, ts);
      const waveY = py + 12 + Math.floor(h1 * 18);
      ctx.fillStyle = 'rgba(255, 238, 198, 0.2)';
      ctx.beginPath();
      ctx.ellipse(px + ts / 2, waveY, 20, 4, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(96, 62, 28, 0.14)';
      ctx.beginPath();
      ctx.ellipse(px + ts / 2, waveY + 5, 18, 3, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Subtle prophetic watchful eye etched in Act VII desert sand
      if (this.mapId === 'desierto' && h1 > 0.87) {
        ctx.strokeStyle = 'rgba(64, 42, 20, 0.34)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px + 12, py + 28);
        ctx.quadraticCurveTo(px + 24, py + 19, px + 36, py + 28);
        ctx.quadraticCurveTo(px + 24, py + 37, px + 12, py + 28);
        ctx.stroke();
        ctx.fillStyle = 'rgba(42, 28, 16, 0.42)';
        ctx.beginPath();
        ctx.arc(px + 24, py + 28, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (t === 'G') {
      // Reflective Babel glass tiles with circuit grid
      const grad = ctx.createLinearGradient(px, py, px + ts, py + ts);
      grad.addColorStop(0, (x + y) % 2 === 0 ? '#527387' : '#49687b');
      grad.addColorStop(1, (x + y) % 2 === 0 ? '#3e596a' : '#375060');
      ctx.fillStyle = grad;
      ctx.fillRect(px, py, ts, ts);
      ctx.strokeStyle = 'rgba(130, 232, 246, 0.2)';
      ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);
      // Specular glass sheen
      ctx.fillStyle = 'rgba(200, 248, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(px + 4, py + ts - 4);
      ctx.lineTo(px + 20, py + 4);
      ctx.lineTo(px + 28, py + 4);
      ctx.lineTo(px + 12, py + ts - 4);
      ctx.closePath();
      ctx.fill();
      return;
    }

    if (t === 'F') {
      // Warm hardwood planked floor
      ctx.fillStyle = (y % 2 === 0) ? '#88694a' : '#7e6043';
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = 'rgba(255, 232, 198, 0.06)';
      ctx.fillRect(px, py + 2, ts, 10);
      ctx.fillRect(px, py + 26, ts, 10);
      ctx.fillStyle = 'rgba(30, 18, 10, 0.22)';
      ctx.fillRect(px, py + 23, ts, 2);
      ctx.fillRect(px, py + ts - 2, ts, 2);
      // Staggered vertical plank joint
      const jx = px + (y % 2 === 0 ? 14 : 30);
      ctx.fillRect(jx, py, 2, 24);
      ctx.fillRect(px + ((y + 1) % 2 === 0 ? 14 : 34), py + 24, 2, 24);
      return;
    }

    if (t === 'A') {
      // Animated Caribbean turquoise-slate water with shimmer & foam
      ctx.fillStyle = p.water;
      ctx.fillRect(px, py, ts, ts);
      const wave1 = Math.sin(this.animTime * 2.2 + x * 0.9 + y) * 5;
      const wave2 = Math.cos(this.animTime * 1.6 + x * 0.6 - y) * 4;
      ctx.fillStyle = 'rgba(215, 246, 255, 0.28)';
      ctx.fillRect(px + 6 + wave1, py + 13, 18, 2.5);
      ctx.fillRect(px + 20 + wave2, py + 31, 14, 2);
      // Shoreline edge highlight
      const n = this.tileAt(x, y - 1);
      if (n && n !== 'A') {
        ctx.fillStyle = 'rgba(235, 250, 255, 0.32)';
        ctx.fillRect(px, py, ts, 4);
      }
      return;
    }

    // Lush dappled Dominican ground/grass
    ctx.fillStyle = (x + y) % 2 === 0 ? p.ground : shiftColor(p.ground, -7);
    ctx.fillRect(px, py, ts, ts);
    if (h1 > 0.35) {
      ctx.fillStyle = 'rgba(255, 244, 198, 0.08)';
      ctx.beginPath();
      ctx.arc(px + 10 + h1 * 24, py + 10 + h2 * 24, 6 + h1 * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tiny grass blade tufts
    if (h2 > 0.55) {
      const gx = px + 8 + Math.floor(h1 * 26);
      const gy = py + 12 + Math.floor(h2 * 22);
      ctx.fillStyle = 'rgba(34, 48, 28, 0.35)';
      ctx.fillRect(gx, gy, 2, 5);
      ctx.fillRect(gx + 3, gy + 1, 2, 4);
    }
    // Occasional tiny warm flower / pebble in barrio
    if (theme === 'barrio' && h1 > 0.9) {
      ctx.fillStyle = h2 > 0.5 ? '#f5cc7a' : '#f2e5cb';
      ctx.beginPath();
      ctx.arc(px + 14 + h2 * 20, py + 16 + h1 * 14, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWallTile(ctx, x, y, px, py, ts, p, theme) {
    const h = this.tileHash(x, y, 5);
    const hasSouthWall = this.tileAt(x, y + 1) === 'W';

    if (theme === 'babel') {
      // Sleek glass skyscraper curtain wall
      const wg = ctx.createLinearGradient(px, py, px, py + ts);
      wg.addColorStop(0, p.roof);
      wg.addColorStop(0.35, p.wall);
      wg.addColorStop(1, shiftColor(p.wall, -18));
      ctx.fillStyle = wg;
      ctx.fillRect(px, py, ts, ts);
      ctx.strokeStyle = 'rgba(120, 224, 244, 0.28)';
      ctx.strokeRect(px + 1, py + 1, ts - 2, ts - 2);
      if (!hasSouthWall) {
        ctx.fillStyle = 'rgba(92, 225, 230, 0.45)';
        ctx.fillRect(px + 6, py + 24, ts - 12, 3);
        ctx.fillStyle = 'rgba(12, 24, 34, 0.55)';
        ctx.fillRect(px, py + ts - 4, ts, 4);
      }
      return;
    }

    if (theme === 'desert') {
      // Layered carved sandstone rock wall
      ctx.fillStyle = p.wall;
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = p.roof;
      ctx.fillRect(px, py, ts, 16);
      ctx.fillStyle = 'rgba(255, 224, 172, 0.14)';
      ctx.fillRect(px, py + 14, ts, 3);
      ctx.fillStyle = 'rgba(42, 26, 14, 0.28)';
      ctx.fillRect(px, py + 28, ts, 3);
      return;
    }

    // Caribbean stucco / church masonry with 3D roof overhang & glowing windows
    ctx.fillStyle = p.wall;
    ctx.fillRect(px, py + 12, ts, ts - 12);
    // Warm eaves shadow
    ctx.fillStyle = 'rgba(22, 14, 10, 0.28)';
    ctx.fillRect(px, py + 16, ts, 6);
    // Roof with subtle rib texture
    ctx.fillStyle = p.roof;
    ctx.fillRect(px, py, ts, 18);
    ctx.fillStyle = 'rgba(255, 232, 194, 0.16)';
    ctx.fillRect(px, py + 2, ts, 3);
    for (let rx = 6; rx < ts; rx += 10) {
      ctx.fillStyle = 'rgba(18, 10, 8, 0.16)';
      ctx.fillRect(px + rx, py, 2, 18);
    }

    // South-facing facade details (glowing window or door)
    if (!hasSouthWall) {
      if (theme === 'sacred' && x % 2 === 0) {
        // Stained glass arched window
        ctx.fillStyle = '#f5cc7a';
        ctx.beginPath();
        ctx.arc(px + 24, py + 30, 6, Math.PI, 0);
        ctx.lineTo(px + 30, py + 41);
        ctx.lineTo(px + 18, py + 41);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#3b2416';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (h > 0.35) {
        // Warm illuminated Dominican house/colmado window
        ctx.fillStyle = '#2d1f16';
        ctx.fillRect(px + 12, py + 24, 14, 14);
        ctx.fillStyle = h > 0.65 ? '#f5cc7a' : '#89b4c4';
        ctx.fillRect(px + 14, py + 26, 10, 10);
        ctx.fillStyle = '#2d1f16';
        ctx.fillRect(px + 18.5, py + 26, 1, 10);
        ctx.fillRect(px + 14, py + 30.5, 10, 1);
      }
      // Subtle foundation trim
      ctx.fillStyle = 'rgba(20, 14, 10, 0.35)';
      ctx.fillRect(px, py + ts - 4, ts, 4);
    }
  }

  drawTreeTile(ctx, x, y, px, py, ts, p, theme) {
    const sway = Math.sin(this.animTime * 1.8 + x * 0.7 + y * 0.5) * 2.2;
    const isPalm = (theme === 'barrio' || theme === 'desert') && this.tileHash(x, y, 9) > 0.45;

    // Grounded shadow
    ctx.fillStyle = 'rgba(12, 10, 8, 0.32)';
    ctx.beginPath();
    ctx.ellipse(px + 26, py + 40, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isPalm) {
      // Iconic Dominican swaying palm tree
      ctx.strokeStyle = '#6c4d32';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px + 24, py + 40);
      ctx.quadraticCurveTo(px + 20 + sway * 0.4, py + 24, px + 24 + sway, py + 14);
      ctx.stroke();
      ctx.strokeStyle = '#8f6948';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Arching fronds
      const cx = px + 24 + sway;
      const cy = py + 14;
      const angles = [-2.6, -1.9, -1.1, -0.3, 0.5, 2.3];
      for (const a of angles) {
        ctx.strokeStyle = a < 0 ? '#4d7a47' : '#355933';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 10 - 5, cx + Math.cos(a) * 21, cy + Math.sin(a) * 14 + 5);
        ctx.stroke();
      }
      // Small coconuts
      ctx.fillStyle = '#5c3c1e';
      ctx.beginPath(); ctx.arc(cx - 3, cy + 3, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 3, cy + 2, 2.5, 0, Math.PI * 2); ctx.fill();
      return;
    }

    // Layered tropical broadleaf tree
    ctx.fillStyle = '#4f3825';
    ctx.fillRect(px + 19, py + 25, 10, 17);
    ctx.fillStyle = shiftColor(p.tree, -16);
    ctx.beginPath(); ctx.arc(px + 24 + sway * 0.5, py + 22, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.tree;
    ctx.beginPath(); ctx.arc(px + 22 + sway * 0.6, py + 16, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 29 + sway * 0.6, py + 19, 11, 0, Math.PI * 2); ctx.fill();
    // Sun-dappled canopy highlight
    ctx.fillStyle = 'rgba(244, 240, 196, 0.18)';
    ctx.beginPath(); ctx.arc(px + 18 + sway * 0.7, py + 11, 7, 0, Math.PI * 2); ctx.fill();
  }

  drawFurnitureTile(ctx, px, py, ts) {
    ctx.fillStyle = 'rgba(10, 8, 6, 0.34)';
    ctx.fillRect(px + 6, py + 32, ts - 12, 8);
    ctx.fillStyle = '#5c3e26';
    ctx.fillRect(px + 4, py + 10, ts - 8, ts - 16);
    ctx.fillStyle = '#7c5737';
    ctx.fillRect(px + 6, py + 12, ts - 12, 8);
    ctx.strokeStyle = '#332012';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 4, py + 10, ts - 8, ts - 16);
  }

  drawRubbleTile(ctx, x, y, px, py, ts) {
    // Empty clothes symbolic of the Arrebato Digital
    ctx.fillStyle = 'rgba(10, 8, 6, 0.28)';
    ctx.beginPath(); ctx.ellipse(px + 24, py + 30, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0d6c4';
    ctx.beginPath(); ctx.roundRect(px + 10, py + 20, 26, 11, 4); ctx.fill();
    ctx.fillStyle = (x + y) % 2 === 0 ? '#9e4b40' : '#4a6c7a';
    ctx.beginPath(); ctx.roundRect(px + 15, py + 13, 17, 11, 4); ctx.fill();
  }

  drawPortalTile(ctx, px, py, ts) {
    const cx = px + ts / 2;
    const cy = py + ts / 2;
    const pulse = 0.55 + Math.sin(this.animTime * 4) * 0.25;
    const rg = ctx.createRadialGradient(cx, cy, 3, cx, cy, 22);
    rg.addColorStop(0, `rgba(255, 240, 190, ${pulse})`);
    rg.addColorStop(0.55, `rgba(217, 155, 62, ${pulse * 0.65})`);
    rg.addColorStop(1, 'rgba(217, 155, 62, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#fff3cf';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cx, cy, 12 + Math.sin(this.animTime * 4) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff8e2';
    ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
  }

  drawSparkObject(ctx, nx, ny, ts, npc) {
    const bob = Math.sin(this.animTime * 3.8 + npc.x) * 4;
    const cx = nx + ts / 2;
    const cy = ny + ts / 2 + bob;

    const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 20);
    halo.addColorStop(0, 'rgba(255, 245, 200, 0.92)');
    halo.addColorStop(0.45, 'rgba(245, 204, 122, 0.42)');
    halo.addColorStop(1, 'rgba(245, 204, 122, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = npc.color || '#f5cc7a';
    ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#231d19';
    ctx.font = 'bold 13px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(npc.asterisk ? '✶' : '✦', cx, cy + 0.5);
    ctx.textBaseline = 'alphabetic';
  }

  drawCharacterSprite(ctx, px, py, opts) {
    const { role, shirt, hair, skin, dir = 'down', walking = false } = opts;
    const t = this.animTime;
    const bob = walking ? Math.abs(Math.sin(t * 13)) * 3.2 : Math.sin(t * 2.8) * 1.1;
    const stride = walking ? Math.sin(t * 13) * 4 : 0;

    // Grounded contact shadow
    ctx.fillStyle = 'rgba(12, 9, 8, 0.36)';
    ctx.beginPath();
    ctx.ellipse(px + 24, py + 41, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs with walk stride
    ctx.fillStyle = role === 'profeta' ? '#e8dcc6' : '#242934';
    ctx.beginPath(); ctx.roundRect(px + 16, py + 30 + stride * 0.5, 6, 11, 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(px + 26, py + 30 - stride * 0.5, 6, 11, 2); ctx.fill();

    // Shoes
    ctx.fillStyle = '#18120f';
    ctx.fillRect(px + 16, py + 39 + stride * 0.5, 6, 3);
    ctx.fillRect(px + 26, py + 39 - stride * 0.5, 6, 3);

    // Arms with swing
    ctx.fillStyle = shiftColor(shirt, -18);
    ctx.beginPath(); ctx.roundRect(px + 9, py + 19 - bob - stride * 0.4, 5, 13, 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(px + 34, py + 19 - bob + stride * 0.4, 5, 13, 2); ctx.fill();

    // Torso / layered jacket
    ctx.fillStyle = shirt;
    ctx.beginPath(); ctx.roundRect(px + 13, py + 18 - bob, 22, 15, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(18, 12, 10, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Role-specific attire details
    if (role === 'laura') {
      // White top V + golden Grieta de Fuego sigil
      ctx.fillStyle = '#fbf5e8';
      ctx.fillRect(px + 20, py + 18 - bob, 8, 13);
      ctx.fillStyle = '#f5cc7a';
      ctx.fillRect(px + 23, py + 21 - bob, 2, 7);
      ctx.fillRect(px + 21, py + 23 - bob, 6, 2);
    } else if (role === 'dona') {
      // Cream apron front
      ctx.fillStyle = '#f2e5cb';
      ctx.fillRect(px + 18, py + 22 - bob, 12, 11);
    } else if (role === 'jonas_npc' || role === 'daniel_npc') {
      // Scarf / sling accent
      ctx.fillStyle = role === 'daniel_npc' ? '#8e6c4e' : '#e3cfa9';
      ctx.fillRect(px + 14, py + 18 - bob, 20, 4);
    } else if (role === 'dimitri_npc') {
      // Crystalline Babel brooch
      ctx.fillStyle = '#62e0f0';
      ctx.fillRect(px + 27, py + 22 - bob, 4, 5);
    }

    // Neck
    ctx.fillStyle = skin;
    ctx.fillRect(px + 21, py + 15 - bob, 6, 4);

    // Head
    ctx.fillStyle = role === 'anciana_npc' ? '#c29276' : skin;
    ctx.beginPath();
    ctx.roundRect(px + 14, py + 4 - bob, 20, 15, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(22, 14, 10, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Hair / Headwear
    if (role === 'dona') {
      // Dominican patterned gold pañuelo
      ctx.fillStyle = '#e6b24c';
      ctx.beginPath(); ctx.roundRect(px + 13, py + 1 - bob, 22, 9, 5); ctx.fill();
      ctx.fillStyle = '#b64f3b';
      ctx.fillRect(px + 14, py + 7 - bob, 20, 2);
    } else if (role === 'cobrador') {
      ctx.fillStyle = '#263442';
      ctx.beginPath(); ctx.roundRect(px + 13, py + 2 - bob, 22, 7, 4); ctx.fill();
      ctx.fillRect(px + 11, py + 7 - bob, 26, 2);
    } else {
      ctx.fillStyle = role === 'anciana_npc' ? '#dcd5c9' : hair;
      ctx.beginPath(); ctx.roundRect(px + 13, py + 2 - bob, 22, 8, 5); ctx.fill();
      if (role === 'laura' || role === 'profesora' || role === 'embarazada_npc') {
        ctx.fillRect(px + 12, py + 6 - bob, 4, 12);
        ctx.fillRect(px + 32, py + 6 - bob, 4, 12);
      }
    }

    // Face features (hidden when facing up)
    if (dir !== 'up') {
      const exOff = dir === 'left' ? -2 : (dir === 'right' ? 2 : 0);
      ctx.fillStyle = role === 'anciana_npc' ? '#f0ede4' : '#1b120e';
      ctx.fillRect(px + 18 + exOff, py + 11 - bob, 3, 3.5);
      ctx.fillRect(px + 27 + exOff, py + 11 - bob, 3, 3.5);
      // Tiny crisp eye catchlights
      if (role !== 'anciana_npc') {
        ctx.fillStyle = '#fffaf0';
        ctx.fillRect(px + 19 + exOff, py + 11.5 - bob, 1.2, 1.2);
        ctx.fillRect(px + 28 + exOff, py + 11.5 - bob, 1.2, 1.2);
      }
    }
  }

  drawNameplate(ctx, cx, y, text, isNear) {
    ctx.font = '700 10.5px "Frank Ruhl Libre", Georgia, serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(text).width + 14;
    ctx.fillStyle = isNear ? 'rgba(35, 29, 25, 0.94)' : 'rgba(15, 13, 12, 0.72)';
    ctx.beginPath();
    ctx.roundRect(cx - tw / 2, y - 12, tw, 15, 7);
    ctx.fill();
    ctx.strokeStyle = isNear ? 'rgba(245, 204, 122, 0.9)' : 'rgba(217, 155, 62, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = isNear ? '#f5cc7a' : '#f2e5cb';
    ctx.fillText(text, cx, y - 1);
  }

  renderWeather(ctx, w, h, weather) {
    if (weather === 'digital') {
      ctx.fillStyle = 'rgba(98, 180, 194, 0.38)';
      this.particles.forEach(pt => {
        pt.y += pt.spd * 2.4;
        if (pt.y > h) { pt.y = -14; pt.x = Math.random() * w; }
        ctx.fillRect(pt.x % w, pt.y, 1.8, pt.size * 5);
      });
    } else if (weather === 'desert') {
      ctx.fillStyle = 'rgba(245, 204, 122, 0.34)';
      this.particles.forEach(pt => {
        pt.x += pt.spd * 1.45;
        pt.y += Math.sin(this.animTime + pt.phase) * 0.25;
        if (pt.x > w) { pt.x = -12; pt.y = Math.random() * h; }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y % h, pt.size * 0.8, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (weather === 'overcast') {
      ctx.strokeStyle = 'rgba(220, 232, 245, 0.22)';
      ctx.lineWidth = 1.2;
      this.particles.forEach(pt => {
        pt.y += pt.spd * 2.8;
        pt.x -= pt.spd * 0.35;
        if (pt.y > h) { pt.y = -12; pt.x = Math.random() * (w + 100); }
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x - 2, pt.y + 10);
        ctx.stroke();
      });
    } else {
      // Soft golden floating firefly motes
      this.particles.slice(0, 18).forEach(pt => {
        pt.y -= pt.spd * 0.25;
        pt.x += Math.sin(this.animTime + pt.phase) * 0.3;
        if (pt.y < -10) { pt.y = h + 10; pt.x = Math.random() * w; }
        const a = 0.16 + Math.sin(this.animTime * 2 + pt.phase) * 0.12;
        ctx.fillStyle = `rgba(245, 204, 122, ${a})`;
        ctx.beginPath(); ctx.arc(pt.x % w, pt.y, pt.size * 0.9, 0, Math.PI * 2); ctx.fill();
      });
    }
  }

  renderMinimap() {
    const ctx = this.mctx;
    const map = this.map;
    if (!map) return;
    const mw = this.minimap.width;
    const mh = this.minimap.height;
    const cw = mw / map.width;
    const ch = mh / map.height;
    ctx.fillStyle = '#141210';
    ctx.fillRect(0, 0, mw, mh);

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const t = this.grid[y][x];
        if (t === '#') ctx.fillStyle = '#9e8f77';
        else if (t === 'W') ctx.fillStyle = '#4a3d33';
        else if (t === 'T') ctx.fillStyle = '#2d4030';
        else if (t === 'P') ctx.fillStyle = '#f5cc7a';
        else if (t === 'S') ctx.fillStyle = '#c89b5c';
        else if (t === 'G') ctx.fillStyle = '#4d9aa8';
        else if (t === 'A') ctx.fillStyle = '#316278';
        else ctx.fillStyle = '#3f4f38';
        ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
      }
    }
    // Player golden marker
    const px = this.player.x * cw + cw / 2;
    const py = this.player.y * ch + ch / 2;
    ctx.fillStyle = '#f5cc7a';
    ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#141210';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function shiftColor(hex, amt) {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (num & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

window.WorldEngine = WorldEngine;
