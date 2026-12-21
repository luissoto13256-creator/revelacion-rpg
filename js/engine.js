// Top-down orthographic Pokémon-style tile renderer & movement engine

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

    // Update atmosphere class
    const atmo = document.getElementById('world-atmosphere');
    if (atmo) atmo.className = 'world-atmosphere ' + (map.atmosphere || '');
    this.renderMinimap();
  }

  initWeatherParticles() {
    this.particles = Array.from({ length: 40 }, () => ({
      x: Math.random() * 1200,
      y: Math.random() * 720,
      spd: 0.6 + Math.random() * 1.4,
      size: 2 + Math.random() * 3,
      alpha: 0.25 + Math.random() * 0.45,
    }));
  }

  isSolid(tx, ty) {
    if (!this.grid[ty] || this.grid[ty][tx] === undefined) return true;
    const t = this.grid[ty][tx];
    if (t === 'W' || t === 'T' || t === 'A' || t === 'C') return true;
    // Check NPC collision
    if (this.map.npcs && this.map.npcs.some(n => n.x === tx && n.y === ty && !n.isSpark)) return true;
    return false;
  }

  getNearbyInteractable() {
    const dirs = {
      up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]
    };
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
    const moveSpeed = (this.keys.run ? 290 : 195) * dt;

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

    this.render();
  }

  onArrivedTile() {
    this.renderMinimap();
    // Portal check
    const portal = (this.map.portals || []).find(p => p.x === this.player.x && p.y === this.player.y);
    if (portal && this.onPortal) {
      this.onPortal(portal);
      return;
    }
    // Random encounter check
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

  render() {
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

    ctx.fillStyle = '#15181e';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-Math.floor(this.camX), -Math.floor(this.camY));

    const p = map.palette;
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const t = this.grid[y][x];
        const px = x * ts;
        const py = y * ts;
        // Base tile
        if (t === '#') {
          ctx.fillStyle = p.road;
          ctx.fillRect(px, py, ts, ts);
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(px + 4, py + 4, ts - 8, ts - 8);
        } else if (t === 'S') {
          ctx.fillStyle = ((x + y) % 2 === 0) ? '#cca266' : '#c09458';
          ctx.fillRect(px, py, ts, ts);
          ctx.fillStyle = 'rgba(255,235,190,0.16)';
          ctx.fillRect(px + 6, py + 12, ts - 12, 4);
        } else if (t === 'G') {
          ctx.fillStyle = ((x + y) % 2 === 0) ? '#506f82' : '#466475';
          ctx.fillRect(px, py, ts, ts);
          ctx.strokeStyle = 'rgba(130, 224, 240, 0.25)';
          ctx.strokeRect(px + 1, py + 1, ts - 2, ts - 2);
        } else if (t === 'F') {
          ctx.fillStyle = ((x + y) % 2 === 0) ? '#8a6c4e' : '#7f6245';
          ctx.fillRect(px, py, ts, ts);
          ctx.fillStyle = 'rgba(30,18,10,0.18)';
          ctx.fillRect(px, py + ts - 2, ts, 2);
        } else if (t === 'A') {
          ctx.fillStyle = p.water;
          ctx.fillRect(px, py, ts, ts);
          const wave = Math.sin(this.animTime * 2 + x) * 4;
          ctx.fillStyle = 'rgba(220,245,255,0.28)';
          ctx.fillRect(px + 6 + wave, py + 16, 18, 3);
        } else {
          ctx.fillStyle = ((x + y) % 2 === 0) ? p.ground : shiftColor(p.ground, -8);
          ctx.fillRect(px, py, ts, ts);
        }

        // Solid / Prop overlays
        if (t === 'W') {
          ctx.fillStyle = p.wall;
          ctx.fillRect(px, py + 8, ts, ts - 8);
          ctx.fillStyle = p.roof;
          ctx.fillRect(px, py, ts, 16);
          ctx.fillStyle = 'rgba(255,220,160,0.18)';
          ctx.fillRect(px + 10, py + 22, 10, 12);
        } else if (t === 'T') {
          ctx.fillStyle = '#4e3928';
          ctx.fillRect(px + 18, py + 24, 12, 18);
          ctx.fillStyle = p.tree;
          ctx.beginPath(); ctx.arc(px + 24, py + 18, 17, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(240,255,210,0.15)';
          ctx.beginPath(); ctx.arc(px + 19, py + 13, 8, 0, Math.PI * 2); ctx.fill();
        } else if (t === 'C') {
          ctx.fillStyle = '#6c4d34';
          ctx.fillRect(px + 4, py + 10, ts - 8, ts - 16);
          ctx.strokeStyle = '#3a2718';
          ctx.strokeRect(px + 4, py + 10, ts - 8, ts - 16);
        } else if (t === 'R') {
          // Empty clothes / rubble symbolic of Arrebato Digital & abandoned house
          ctx.fillStyle = '#d6cfc2';
          ctx.fillRect(px + 10, py + 20, 26, 12);
          ctx.fillStyle = '#8b4e43';
          ctx.fillRect(px + 14, py + 14, 16, 10);
        } else if (t === 'P') {
          const pulse = 0.45 + Math.sin(this.animTime * 4) * 0.25;
          ctx.fillStyle = `rgba(242, 190, 99, ${pulse})`;
          ctx.fillRect(px + 6, py + 6, ts - 12, ts - 12);
          ctx.strokeStyle = '#fff5da';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 8, py + 8, ts - 16, ts - 16);
          ctx.lineWidth = 1;
        }
      }
    }

    // NPCs & sparkles
    (map.npcs || []).forEach(npc => {
      const nx = npc.x * ts;
      const ny = npc.y * ts;
      if (npc.isSpark) {
        const bob = Math.sin(this.animTime * 4 + npc.x) * 4;
        ctx.fillStyle = npc.color || '#f2be63';
        ctx.beginPath();
        ctx.arc(nx + ts / 2, ny + ts / 2 + bob, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff8dc';
        ctx.beginPath();
        ctx.arc(nx + ts / 2, ny + ts / 2 + bob, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        this.drawCharacterSprite(ctx, nx, ny, npc.color, '#221a15', false);
      }
      // Subtle nameplate
      ctx.font = 'bold 10px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 13, 12, 0.72)';
      const tw = ctx.measureText(npc.name).width + 8;
      ctx.fillRect(nx + ts / 2 - tw / 2, ny - 12, tw, 13);
      ctx.fillStyle = '#f8e6bd';
      ctx.fillText(npc.name, nx + ts / 2, ny - 2);
    });

    // Player (Laura)
    this.drawCharacterSprite(ctx, this.player.px, this.player.py, '#3b648a', '#261b17', true, this.player.moving);

    ctx.restore();

    // Weather particles overlay
    if (map.weather === 'digital') {
      ctx.fillStyle = 'rgba(92, 225, 230, 0.35)';
      this.particles.forEach(pt => {
        pt.y += pt.spd * 2.2;
        if (pt.y > h) { pt.y = -10; pt.x = Math.random() * w; }
        ctx.fillRect(pt.x % w, pt.y, 2, pt.size * 4);
      });
    } else if (map.weather === 'desert') {
      ctx.fillStyle = 'rgba(255, 226, 160, 0.35)';
      this.particles.forEach(pt => {
        pt.x += pt.spd * 1.4;
        if (pt.x > w) { pt.x = -10; pt.y = Math.random() * h; }
        ctx.fillRect(pt.x, pt.y % h, pt.size * 2, pt.size);
      });
    } else if (map.weather === 'overcast') {
      ctx.fillStyle = 'rgba(220, 232, 245, 0.2)';
      this.particles.forEach(pt => {
        pt.y += pt.spd * 1.6;
        if (pt.y > h) { pt.y = -8; pt.x = Math.random() * w; }
        ctx.fillRect(pt.x % w, pt.y, 1.5, 10);
      });
    }
  }

  drawCharacterSprite(ctx, px, py, shirtColor, hairColor, isLaura, walking = false) {
    const bob = walking ? Math.abs(Math.sin(this.animTime * 14)) * 3 : Math.sin(this.animTime * 3) * 1;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath(); ctx.ellipse(px + 24, py + 41, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Legs
    ctx.fillStyle = '#262b36';
    ctx.fillRect(px + 16, py + 31 - bob * 0.4, 6, 10);
    ctx.fillRect(px + 26, py + 31 + bob * 0.4, 6, 10);
    // Body / jacket
    ctx.fillStyle = shirtColor;
    ctx.fillRect(px + 13, py + 18 - bob, 22, 15);
    // Laura's glowing golden crack accent
    if (isLaura) {
      ctx.fillStyle = '#f8d27c';
      ctx.fillRect(px + 22, py + 22 - bob, 4, 6);
      ctx.fillRect(px + 20, py + 24 - bob, 8, 2);
    }
    // Head
    ctx.fillStyle = '#c9936e';
    ctx.fillRect(px + 15, py + 5 - bob, 18, 15);
    // Hair
    ctx.fillStyle = hairColor;
    ctx.fillRect(px + 14, py + 3 - bob, 20, 7);
    if (isLaura) {
      ctx.fillRect(px + 13, py + 6 - bob, 4, 12);
      ctx.fillRect(px + 31, py + 6 - bob, 4, 12);
    }
    // Eyes
    ctx.fillStyle = '#18110e';
    ctx.fillRect(px + 19, py + 12 - bob, 3, 3);
    ctx.fillRect(px + 26, py + 12 - bob, 3, 3);
  }

  renderMinimap() {
    const ctx = this.mctx;
    const map = this.map;
    if (!map) return;
    const mw = this.minimap.width;
    const mh = this.minimap.height;
    const cw = mw / map.width;
    const ch = mh / map.height;
    ctx.fillStyle = '#14171d';
    ctx.fillRect(0, 0, mw, mh);

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const t = this.grid[y][x];
        if (t === '#') ctx.fillStyle = '#b4a58a';
        else if (t === 'W' || t === 'T') ctx.fillStyle = '#333a42';
        else if (t === 'P') ctx.fillStyle = '#f2be63';
        else if (t === 'S') ctx.fillStyle = '#c99c5e';
        else if (t === 'G') ctx.fillStyle = '#4e768c';
        else ctx.fillStyle = '#4d5d46';
        ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
      }
    }
    // Player dot
    ctx.fillStyle = '#ff6b57';
    ctx.fillRect(this.player.x * cw - 1, this.player.y * ch - 1, Math.max(4, cw + 2), Math.max(4, ch + 2));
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
