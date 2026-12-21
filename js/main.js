// Master Game Controller for Revelación: Un Apocalipsis Dominicano (RPG)

const SAVE_PREFIX = 'revelacion_save_';
const PREFS_KEY = 'revelacion_prefs';

class RevelacionGame {
  constructor() {
    this.world = new WorldEngine(
      document.getElementById('world-canvas'),
      document.getElementById('minimap-canvas')
    );
    this.vn = new VisualNovelEngine();
    this.battle = new BattleEngine();
    this.state = this.createInitialState();
    this.rafId = null;
    this.lastTime = performance.now();
    this.currentMenuTab = 'party';

    this.initBootSplash();
    this.bindUI();
    this.bindControls();
    this.startTitleParticles();
    this.checkContinueButton();
    window.addEventListener('resize', () => this.world.resize());
  }

  createInitialState() {
    return {
      act: 1,
      mapId: 'mella',
      x: 10,
      y: 8,
      faith: 1,
      curiosity: 1,
      flags: {},
      visitedMaps: ['mella'],
      discoveredAsterisks: [],
      achievements: [],
      inventory: {
        empanada: 3,
        cafe: 2,
        agua_play: 2,
        aceite_fe: 1,
      },
      party: JSON.parse(JSON.stringify(GAME_DATA.initialParty)).filter(m => m.id === 'laura'),
      playSeconds: 0,
      updatedAt: Date.now(),
    };
  }

  initBootSplash() {
    const splash = document.getElementById('boot-splash');
    const bar = document.getElementById('boot-loader-bar');
    const status = document.getElementById('boot-status');
    const assets = [
      'assets/art/splash_revelacion.jpg',
      'assets/art/splash_sellos.jpg',
      'assets/art/splash_babel.jpg',
      'assets/art/splash_desierto.svg',
      'assets/art/splash_iglesia.svg',
      'assets/art/splash_habitacion.svg',
      'assets/art/portrait_laura.jpg',
      'assets/art/portrait_samuel.jpg',
      'assets/art/portrait_jonas.jpg',
      'assets/art/portrait_dimitri.jpg',
    ];
    let loaded = 0;
    const msgs = ['Preparando Santo Domingo…', 'Mezclando acuarelas…', 'Abriendo los sellos…', 'Listo para escuchar…'];
    const finishBoot = () => {
      if (bar) bar.style.width = '100%';
      if (status) status.textContent = 'Listo';
      setTimeout(() => {
        if (splash) {
          splash.classList.add('fade-out');
          setTimeout(() => splash.classList.add('hidden'), 480);
        }
      }, 260);
    };
    const timer = setTimeout(finishBoot, 2200);
    assets.forEach(src => {
      const img = new Image();
      const step = () => {
        loaded++;
        const pct = Math.round((loaded / assets.length) * 100);
        if (bar) bar.style.width = pct + '%';
        if (status) status.textContent = msgs[Math.min(msgs.length - 1, Math.floor((loaded / assets.length) * msgs.length))];
        if (loaded >= assets.length) {
          clearTimeout(timer);
          finishBoot();
        }
      };
      img.onload = step;
      img.onerror = step;
      img.src = src;
    });
  }

  startTitleParticles() {
    const cvs = document.getElementById('title-particles');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const resize = () => {
      cvs.width = window.innerWidth;
      cvs.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    const motes = Array.from({ length: 34 }, () => ({
      x: Math.random() * cvs.width,
      y: Math.random() * cvs.height,
      r: 1.5 + Math.random() * 2.5,
      vy: 0.25 + Math.random() * 0.6,
      a: 0.2 + Math.random() * 0.55,
    }));
    const loop = () => {
      if (document.getElementById('title-screen').classList.contains('active')) {
        ctx.clearRect(0, 0, cvs.width, cvs.height);
        motes.forEach(m => {
          m.y -= m.vy;
          if (m.y < -10) { m.y = cvs.height + 10; m.x = Math.random() * cvs.width; }
          ctx.fillStyle = `rgba(255, 228, 160, ${m.a})`;
          ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
        });
      }
      requestAnimationFrame(loop);
    };
    loop();
  }

  bindUI() {
    document.getElementById('btn-new-game').addEventListener('click', () => {
      audio.unlock();
      audio.sfx('select');
      this.startNewGame();
    });
    document.getElementById('btn-continue-game').addEventListener('click', () => {
      audio.unlock();
      audio.sfx('select');
      this.loadSlot('auto');
    });
    document.getElementById('btn-load-modal').addEventListener('click', () => {
      audio.unlock();
      audio.sfx('select');
      this.openMenu('save');
    });
    document.getElementById('btn-title-lore').addEventListener('click', () => {
      audio.unlock();
      audio.sfx('select');
      this.openMenu('lore');
    });
    document.getElementById('btn-audio-toggle').addEventListener('click', () => {
      audio.unlock();
      const muted = audio.toggleMute();
      document.getElementById('audio-icon').textContent = muted ? '🔇' : '🔊';
    });
    document.getElementById('btn-open-menu').addEventListener('click', () => {
      audio.sfx('select');
      this.openMenu('party');
    });
    document.getElementById('btn-close-menu').addEventListener('click', () => {
      document.getElementById('menu-overlay').classList.add('hidden');
      this.world.blocked = this.vn.active || this.battle.active;
    });
    document.getElementById('btn-close-asterisk').addEventListener('click', () => {
      document.getElementById('asterisk-overlay').classList.add('hidden');
    });
    document.getElementById('btn-fast-travel').addEventListener('click', () => {
      audio.sfx('select');
      this.openFastTravel();
    });
    document.getElementById('btn-close-travel').addEventListener('click', () => {
      document.getElementById('travel-overlay').classList.add('hidden');
    });

    document.querySelectorAll('.mtab').forEach(btn => {
      btn.addEventListener('click', () => {
        audio.sfx('select');
        this.currentMenuTab = btn.dataset.tab;
        this.renderMenuTab();
      });
    });

    this.world.onPortal = (portal) => this.handlePortal(portal);
    this.world.onInteract = (npc) => this.handleInteract(npc);
    this.world.onEncounter = (pool) => this.triggerRandomEncounter(pool);
  }

  bindControls() {
    const keyMap = {
      ArrowUp: 'up', KeyW: 'up',
      ArrowDown: 'down', KeyS: 'down',
      ArrowLeft: 'left', KeyA: 'left',
      ArrowRight: 'right', KeyD: 'right',
      ShiftLeft: 'run', ShiftRight: 'run',
    };
    window.addEventListener('keydown', (e) => {
      if (keyMap[e.code]) {
        this.world.keys[keyMap[e.code]] = true;
      } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ') {
        if (this.vn.active) this.vn.advance();
        else if (!this.battle.active && document.getElementById('menu-overlay').classList.contains('hidden')) {
          this.world.triggerInteract();
        }
      } else if (e.code === 'KeyM') {
        if (!this.battle.active && !this.vn.active) this.openMenu('party');
      } else if (e.code === 'Escape') {
        document.getElementById('menu-overlay').classList.add('hidden');
        document.getElementById('asterisk-overlay').classList.add('hidden');
        document.getElementById('travel-overlay').classList.add('hidden');
        document.getElementById('log-overlay').classList.add('hidden');
        this.world.blocked = this.vn.active || this.battle.active;
      }
    });
    window.addEventListener('keyup', (e) => {
      if (keyMap[e.code]) this.world.keys[keyMap[e.code]] = false;
    });

    // Mobile Touch D-Pad
    document.querySelectorAll('.dpad-btn').forEach(btn => {
      const dir = btn.dataset.dir;
      const start = (e) => {
        e.preventDefault();
        audio.unlock();
        this.world.keys[dir] = true;
        btn.classList.add('pressed');
      };
      const end = (e) => {
        e.preventDefault();
        this.world.keys[dir] = false;
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
      btn.addEventListener('pointerleave', end);
    });

    const actBtn = document.getElementById('btn-touch-act');
    actBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      actBtn.classList.add('pressed');
      if (this.vn.active) this.vn.advance();
      else this.world.triggerInteract();
    });
    actBtn.addEventListener('pointerup', () => actBtn.classList.remove('pressed'));

    const runBtn = document.getElementById('btn-touch-run');
    runBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.world.keys.run = true;
      runBtn.classList.add('pressed');
    });
    runBtn.addEventListener('pointerup', () => {
      this.world.keys.run = false;
      runBtn.classList.remove('pressed');
    });
    runBtn.addEventListener('pointercancel', () => {
      this.world.keys.run = false;
      runBtn.classList.remove('pressed');
    });
  }

  startNewGame() {
    this.state = this.createInitialState();
    this.enterGameScreen();
    this.showSplash(
      'assets/art/splash_revelacion.jpg',
      'Introducción — ¿Revelación?',
      'El llamado',
      '“Si las cosas grandes comienzan en lo pequeño, como una brisa ligera que se vuelve huracán…”',
      () => {
        this.loadZone('mella', 10, 8, false);
        this.playDialogue('intro');
      }
    );
  }

  enterGameScreen() {
    document.getElementById('title-screen').classList.remove('active');
    document.getElementById('game-screen').classList.add('active');
    this.world.resize();
    if (!this.rafId) {
      this.lastTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.world.update(dt);
        this.state.playSeconds += dt;
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
  }

  showSplash(imgUrl, kicker, title, quote, onDone) {
    const ov = document.getElementById('splash-overlay');
    document.getElementById('splash-bg').style.backgroundImage = `url('${imgUrl}')`;
    document.getElementById('splash-kicker').textContent = kicker;
    document.getElementById('splash-title').textContent = title;
    document.getElementById('splash-quote').textContent = quote;
    const bar = document.getElementById('splash-loader-bar');
    bar.style.width = '0%';
    ov.classList.remove('hidden');
    this.world.blocked = true;
    setTimeout(() => { bar.style.width = '55%'; }, 120);
    setTimeout(() => { bar.style.width = '100%'; }, 850);
    setTimeout(() => {
      ov.classList.add('hidden');
      this.world.blocked = this.vn.active || this.battle.active;
      if (onDone) onDone();
    }, 1350);
  }

  loadZone(mapId, tx, ty, withSplash = true) {
    const map = WORLD_MAPS[mapId];
    if (!map) return;
    const doLoad = () => {
      this.state.mapId = mapId;
      this.world.loadMap(mapId, tx, ty);
      this.state.x = this.world.player.x;
      this.state.y = this.world.player.y;
      if (!this.state.visitedMaps.includes(mapId)) {
        this.state.visitedMaps.push(mapId);
        if (this.state.visitedMaps.length >= 8) this.unlockAchievement('explorador');
      }
      if (mapId === 'cristal') this.unlockAchievement('ciudad_cristal');
      this.updateHUD();
      audio.playTheme(map.theme || 'barrio');
      this.saveSlot('auto', true);
    };
    if (withSplash) {
      this.showSplash(map.splash, map.splashKicker, map.name, map.splashQuote, doLoad);
    } else {
      doLoad();
    }
  }

  updateHUD() {
    const act = GAME_DATA.acts.find(a => a.id === this.state.act) || GAME_DATA.acts[0];
    document.getElementById('hud-act').textContent = act.label;
    document.getElementById('hud-zone-name').textContent = (WORLD_MAPS[this.state.mapId] || {}).name || 'Revelación';
    document.getElementById('hud-objective').textContent = act.objective;
  }

  handlePortal(portal) {
    if (portal.requireAct && this.state.act < portal.requireAct) {
      this.world.blocked = true;
      this.vn.play([
        { speaker: 'Laura', portraitLeft: 'laura', text: 'El camino hacia allá aún está bloqueado. Primero debo seguir las señales en la Universidad, mi barrio, la iglesia y la casa abandonada.' }
      ], { onDone: () => { this.world.blocked = false; this.world.player.y -= 1; } });
      return;
    }
    this.loadZone(portal.to, portal.tx, portal.ty, true);
  }

  playDialogue(key, onDone) {
    const lines = GAME_DATA.dialogues[key];
    if (!lines) { if (onDone) onDone(); return; }
    this.world.blocked = true;
    this.vn.play(lines, {
      onAsterisk: (astId) => this.openAsterisk(astId),
      onChoice: (eff) => this.applyChoiceEffect(eff),
      onDone: () => {
        this.world.blocked = this.battle.active;
        if (onDone) onDone();
      },
    });
  }

  applyChoiceEffect(eff) {
    if (eff.faith) this.state.faith += eff.faith;
    if (eff.curiosity) this.state.curiosity += eff.curiosity;
    if (eff.spBonus) this.state.party.forEach(m => { m.maxSp += eff.spBonus; m.sp = m.maxSp; });
    if (eff.atkBonus) this.state.party.forEach(m => { m.atk += eff.atkBonus; });
    if (eff.rejectChip) this.unlockAchievement('sin_chip');
  }

  handleInteract(npc) {
    if (npc.asterisk) this.discoverAsterisk(npc.asterisk);
    if (npc.action === 'asterisk_only') {
      if (npc.asterisk) this.openAsterisk(npc.asterisk);
      return;
    }
    if (npc.action === 'rest_heal') {
      this.state.party.forEach(m => { m.hp = m.maxHp; m.sp = m.maxSp; });
      audio.sfx('heal');
      this.toast('🕯', 'Descanso en el Refugio', 'Todo el grupo recuperó PV y FE.');
      return;
    }
    if (npc.action === 'give_empanada') {
      this.playDialogue(npc.dialogue, () => {
        if (!this.state.flags.empanada_given) {
          this.state.flags.empanada_given = true;
          this.addItem('empanada', 2);
          this.unlockAchievement('empanada_fan');
          this.toast('🥟', 'Objeto recibido', 'Obtuviste 2 Empanadas de la Doña.');
        }
      });
      return;
    }
    if (npc.action === 'find_nini') {
      this.playDialogue(npc.dialogue, () => {
        this.unlockAchievement('homenaje_nini');
      });
      return;
    }
    if (npc.action === 'uni_class') {
      this.playDialogue(npc.dialogue);
      return;
    }
    if (npc.action === 'uni_thunder') {
      this.playDialogue(npc.dialogue, () => {
        this.unlockAchievement('primer_llamado');
        if (this.state.act < 2) { this.state.act = 2; this.updateHUD(); }
        this.saveSlot('auto', true);
      });
      return;
    }
    if (npc.action === 'meet_samuel') {
      this.playDialogue(npc.dialogue, () => {
        this.unlockAchievement('la_grieta');
        this.state.flags.met_samuel = true;
      });
      return;
    }
    if (npc.action === 'fight_sombra') {
      this.playDialogue(npc.dialogue, () => {
        this.startBoss('boss_sombra', 'assets/art/splash_habitacion.svg', 'La Sombra de la Pared', () => {
          this.unlockAchievement('sombra_espejo');
          this.recruit('samuel');
          if (this.state.act < 3) { this.state.act = 3; this.updateHUD(); }
          this.playDialogue('post_sombra');
        });
      });
      return;
    }
    if (npc.action === 'meet_jonas') {
      this.playDialogue(npc.dialogue, () => {
        this.unlockAchievement('duda_y_fe');
        this.recruit('jonas');
        if (this.state.act < 4) { this.state.act = 4; this.updateHUD(); }
        this.saveSlot('auto', true);
      });
      return;
    }
    if (npc.action === 'fight_jinetes') {
      this.playDialogue(npc.dialogue, () => {
        this.unlockAchievement('siete_sonadores');
        this.startBoss(['boss_jinete_blanco', 'boss_jinete_rojo', 'boss_jinete_palido'], 'assets/art/splash_sellos.jpg', 'Los Jinetes de los Sellos', () => {
          this.unlockAchievement('jinetes_vencidos');
          if (this.state.act < 5) { this.state.act = 5; this.updateHUD(); }
          this.toast('🚌', 'Nuevo sector desbloqueado', 'Ahora puedes entrar al Distrito del Caos (sur de Parada Mella).');
          this.saveSlot('auto', true);
        });
      });
      return;
    }
    if (npc.action === 'see_rapture') {
      this.playDialogue(npc.dialogue, () => {
        this.unlockAchievement('arrebato_digital');
      });
      return;
    }
    if (npc.action === 'meet_daniel') {
      this.playDialogue(npc.dialogue, () => {
        this.recruit('daniel');
        this.unlockAchievement('aliado_daniel');
      });
      return;
    }
    if (npc.action === 'fight_operador') {
      this.startBoss('boss_operador', 'assets/art/splash_babel.jpg', 'Operador de la Red Babel', () => {
        if (this.state.act < 6) { this.state.act = 6; this.updateHUD(); }
        this.addItem('pan_desierto', 2);
        this.toast('🏙', 'Ciudad de Cristal abierta', 'Avanza hacia el sur para confrontar a Dimitri Candelop.');
      });
      return;
    }
    if (npc.action === 'fight_dimitri') {
      this.playDialogue(npc.dialogue, () => {
        this.startBoss('boss_dimitri', 'assets/art/splash_babel.jpg', 'Dimitri Candelop — Ciudad de Cristal', () => {
          this.unlockAchievement('disparo_ojo');
          if (this.state.act < 7) { this.state.act = 7; this.updateHUD(); }
          this.playDialogue('post_dimitri_magnicidio', () => {
            this.unlockAchievement('tercer_dia');
            this.saveSlot('auto', true);
          });
        });
      });
      return;
    }
    if (npc.action === 'see_prophets') {
      this.playDialogue(npc.dialogue, () => {
        this.unlockAchievement('elias_moises');
      });
      return;
    }
    if (npc.action === 'fight_bestia') {
      this.playDialogue(npc.dialogue, () => {
        this.unlockAchievement('unico_nino');
        this.startBoss('boss_bestia', 'assets/art/splash_desierto.svg', 'Dimitri Resucitado — La Bestia de Un Solo Ojo', () => {
          this.unlockAchievement('boss_rush');
          this.unlockAchievement('espera_final');
          this.playDialogue('final_espera', () => this.saveSlot('auto', true));
        });
      });
      return;
    }
    if (npc.dialogue) this.playDialogue(npc.dialogue);
  }

  startBoss(enemyIds, backdrop, title, onWin) {
    const ids = Array.isArray(enemyIds) ? enemyIds : [enemyIds];
    this.world.blocked = true;
    this.battle.start({
      enemyIds: ids,
      party: this.state.party,
      inventory: this.state.inventory,
      backdrop,
      title,
      isBoss: true,
      onWin: (xp) => {
        this.awardXP(xp);
        this.world.blocked = false;
        audio.playTheme((WORLD_MAPS[this.state.mapId] || {}).theme || 'barrio');
        if (onWin) onWin();
      },
      onLose: () => {
        this.world.blocked = false;
        audio.playTheme((WORLD_MAPS[this.state.mapId] || {}).theme || 'barrio');
      },
    });
  }

  triggerRandomEncounter(pool) {
    const id = pool[Math.floor(Math.random() * pool.length)];
    const map = WORLD_MAPS[this.state.mapId];
    this.world.blocked = true;
    this.battle.start({
      enemyIds: [id],
      party: this.state.party,
      inventory: this.state.inventory,
      backdrop: map ? map.splash : 'assets/art/splash_sellos.jpg',
      isBoss: false,
      onWin: (xp) => {
        this.awardXP(xp);
        if (Math.random() < 0.45) this.addItem('cafe', 1);
        this.world.blocked = false;
        audio.playTheme(map ? map.theme : 'barrio');
      },
      onLose: () => {
        this.world.blocked = false;
        audio.playTheme(map ? map.theme : 'barrio');
      },
    });
  }

  awardXP(xp) {
    this.state.party.forEach(m => {
      m.xp += xp;
      while (m.xp >= m.xpNext) {
        m.xp -= m.xpNext;
        m.lv++;
        m.xpNext = Math.round(m.xpNext * 1.28);
        m.maxHp += 16; m.hp = m.maxHp;
        m.maxSp += 6; m.sp = m.maxSp;
        m.atk += 3; m.def += 2; m.spd += 1;
        this.toast('⬆', `${m.name} subió a Nv.${m.lv}`, 'PV, FE y ataque aumentaron.');
        if (m.lv >= 10) this.unlockAchievement('nivel_10');
      }
    });
  }

  recruit(id) {
    if (this.state.party.some(m => m.id === id)) return;
    const base = GAME_DATA.initialParty.find(m => m.id === id);
    if (!base) return;
    this.state.party.push(JSON.parse(JSON.stringify(base)));
    this.toast('✦', `${base.name} se unió al grupo`, base.role);
  }

  addItem(id, qty = 1) {
    this.state.inventory[id] = (this.state.inventory[id] || 0) + qty;
  }

  discoverAsterisk(id) {
    if (!GAME_DATA.asterisks[id]) return;
    if (!this.state.discoveredAsterisks.includes(id)) {
      this.state.discoveredAsterisks.push(id);
      if (this.state.discoveredAsterisks.length >= 5) this.unlockAchievement('asterisco_5');
      if (this.state.discoveredAsterisks.length >= Object.keys(GAME_DATA.asterisks).length) this.unlockAchievement('asterisco_all');
    }
  }

  openAsterisk(id) {
    const ast = GAME_DATA.asterisks[id];
    if (!ast) return;
    this.discoverAsterisk(id);
    document.getElementById('ast-category').textContent = ast.category;
    document.getElementById('ast-title').textContent = ast.title;
    document.getElementById('ast-body').textContent = ast.body;
    document.getElementById('ast-source').textContent = ast.source;
    document.getElementById('asterisk-overlay').classList.remove('hidden');
  }

  unlockAchievement(id) {
    if (this.state.achievements.includes(id)) return;
    const ach = GAME_DATA.achievements.find(a => a.id === id);
    if (!ach) return;
    this.state.achievements.push(id);
    audio.sfx('achievement');
    this.toast(ach.icon, `Logro: ${ach.title}`, ach.desc);
  }

  toast(icon, title, desc) {
    const wrap = document.getElementById('toast-container');
    const div = document.createElement('div');
    div.className = 'toast';
    div.innerHTML = `<div class="toast-icon">${icon}</div><div><div class="toast-kicker">${title}</div><div class="toast-title">${desc}</div></div>`;
    wrap.appendChild(div);
    setTimeout(() => div.remove(), 3600);
  }

  openFastTravel() {
    const list = document.getElementById('travel-list');
    list.innerHTML = '';
    Object.values(WORLD_MAPS).forEach(m => {
      const unlocked = this.state.visitedMaps.includes(m.id);
      const btn = document.createElement('button');
      btn.className = 'travel-btn';
      btn.disabled = !unlocked;
      btn.innerHTML = `<span><strong>${m.name}</strong><br><small class="text-muted">${m.splashKicker}</small></span><span>${unlocked ? 'Ir →' : 'Bloqueado'}</span>`;
      btn.addEventListener('click', () => {
        document.getElementById('travel-overlay').classList.add('hidden');
        this.loadZone(m.id, m.start ? m.start.x : 10, m.start ? m.start.y : 7, true);
      });
      list.appendChild(btn);
    });
    document.getElementById('travel-overlay').classList.remove('hidden');
  }

  openMenu(tab = 'party') {
    this.currentMenuTab = tab;
    this.world.blocked = true;
    document.getElementById('menu-overlay').classList.remove('hidden');
    this.renderMenuTab();
  }

  renderMenuTab() {
    document.querySelectorAll('.mtab').forEach(b => b.classList.toggle('active', b.dataset.tab === this.currentMenuTab));
    const body = document.getElementById('menu-body');
    const title = document.getElementById('menu-title');

    if (this.currentMenuTab === 'party') {
      title.textContent = 'Estado del Grupo';
      body.innerHTML = `<div class="card-grid">${this.state.party.map(m => `
        <div class="info-card highlight">
          <div class="party-member-head">
            <img class="party-avatar" src="${PORTRAIT_IMAGES[m.portrait] || 'assets/art/portrait_laura.jpg'}" alt="${m.name}" />
            <div><h3>${m.name}</h3><p>${m.role} · Nv.${m.lv}</p></div>
          </div>
          <p>PV: ${m.hp}/${m.maxHp} · FE: ${m.sp}/${m.maxSp}</p>
          <p>ATQ: ${m.atk} · DEF: ${m.def} · VEL: ${m.spd}</p>
          <p class="mt-sm text-muted">EXP: ${m.xp}/${m.xpNext}</p>
        </div>
      `).join('')}</div>`;
    } else if (this.currentMenuTab === 'items') {
      title.textContent = 'Objetos y Provisiones';
      const items = Object.entries(this.state.inventory).filter(([, q]) => q > 0);
      body.innerHTML = items.length ? `<div class="card-grid">${items.map(([id, q]) => {
        const it = GAME_DATA.items[id];
        return `<div class="info-card"><h3>${it.name} (x${q})</h3><p>${it.desc}</p></div>`;
      }).join('')}</div>` : '<p class="text-muted">No llevas objetos ahora mismo.</p>';
    } else if (this.currentMenuTab === 'quests') {
      title.textContent = 'Actos de la Historia';
      body.innerHTML = `<div class="card-grid">${GAME_DATA.acts.map(a => `
        <div class="info-card ${a.id === this.state.act ? 'highlight' : ''} ${a.id > this.state.act ? 'locked' : ''}">
          <h3>${a.label}: ${a.title}</h3>
          <p>${a.id < this.state.act ? 'Completado' : a.objective}</p>
        </div>
      `).join('')}</div>`;
    } else if (this.currentMenuTab === 'lore') {
      title.textContent = `Asteriscos (${this.state.discoveredAsterisks.length}/${Object.keys(GAME_DATA.asterisks).length})`;
      body.innerHTML = `<div class="card-grid">${Object.entries(GAME_DATA.asterisks).map(([id, a]) => {
        const found = this.state.discoveredAsterisks.includes(id);
        return `<div class="info-card ${found ? 'highlight' : 'locked'}">
          <h3>${found ? a.title : '* Nota oculta'}</h3>
          <p>${found ? a.body : 'Explora el mundo y abre diálogos para descubrir este asterisco.'}</p>
        </div>`;
      }).join('')}</div>`;
    } else if (this.currentMenuTab === 'achievements') {
      title.textContent = `Logros (${this.state.achievements.length}/${GAME_DATA.achievements.length})`;
      body.innerHTML = `<div class="card-grid">${GAME_DATA.achievements.map(a => {
        const done = this.state.achievements.includes(a.id);
        return `<div class="info-card ${done ? 'highlight' : 'locked'}">
          <h3>${a.icon} ${a.title}</h3>
          <p>${a.desc}</p>
        </div>`;
      }).join('')}</div>`;
    } else if (this.currentMenuTab === 'save') {
      title.textContent = 'Guardar, Cargar y Ajustes';
      const slots = ['auto', '1', '2', '3'];
      body.innerHTML = slots.map(s => {
        const raw = localStorage.getItem(SAVE_PREFIX + s);
        const info = raw ? JSON.parse(raw) : null;
        return `<div class="info-card mt-sm">
          <div class="save-slot-row">
            <div><h3>${s === 'auto' ? 'Auto-guardado' : 'Ranura ' + s}</h3>
              <p class="text-muted">${info ? `Acto ${info.act} · ${(WORLD_MAPS[info.mapId] || {}).name || ''}` : 'Vacía'}</p>
            </div>
            <div class="flex-row">
              ${s !== 'auto' ? `<button class="btn btn-primary btn-sm" data-save="${s}">Guardar</button>` : ''}
              ${info ? `<button class="btn btn-secondary btn-sm" data-load="${s}">Cargar</button>` : ''}
            </div>
          </div>
        </div>`;
      }).join('') + `
      <div class="info-card mt-md">
        <h3>Audio y Velocidad</h3>
        <div class="settings-row"><span>Volumen de música y efectos</span><input id="set-vol" type="range" min="0" max="100" value="${Math.round(audio.volume * 100)}" /></div>
        <div class="settings-row"><span>Velocidad de texto</span><select id="set-speed"><option value="32">Pausada</option><option value="24" selected>Normal</option><option value="10">Rápida</option></select></div>
      </div>`;
      body.querySelectorAll('[data-save]').forEach(btn => btn.addEventListener('click', () => {
        this.saveSlot(btn.dataset.save, false);
        this.renderMenuTab();
      }));
      body.querySelectorAll('[data-load]').forEach(btn => btn.addEventListener('click', () => {
        this.loadSlot(btn.dataset.load);
        document.getElementById('menu-overlay').classList.add('hidden');
      }));
      body.querySelector('#set-vol').addEventListener('input', (e) => audio.setVolume(e.target.value / 100));
      body.querySelector('#set-speed').addEventListener('change', (e) => { this.vn.textSpeed = Number(e.target.value); });
    }
  }

  saveSlot(slot, silent = false) {
    this.state.x = this.world.player.x;
    this.state.y = this.world.player.y;
    this.state.updatedAt = Date.now();
    try {
      localStorage.setItem(SAVE_PREFIX + slot, JSON.stringify(this.state));
      if (!silent) this.toast('💾', 'Partida guardada', `Guardado en ranura ${slot}.`);
      this.checkContinueButton();
    } catch {}
  }

  loadSlot(slot) {
    const raw = localStorage.getItem(SAVE_PREFIX + slot);
    if (!raw) return;
    try {
      this.state = JSON.parse(raw);
      this.enterGameScreen();
      this.loadZone(this.state.mapId || 'mella', this.state.x || 10, this.state.y || 8, true);
    } catch {}
  }

  checkContinueButton() {
    const hasAuto = !!localStorage.getItem(SAVE_PREFIX + 'auto');
    document.getElementById('btn-continue-game').classList.toggle('hidden', !hasAuto);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.game = new RevelacionGame();
});
