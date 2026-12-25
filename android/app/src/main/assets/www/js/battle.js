// Turn-based RPG Combat Engine with multi-phase bosses and Grieta de Fuego mechanics

class BattleEngine {
  constructor() {
    this.overlay = document.getElementById('battle-overlay');
    this.bgEl = document.getElementById('battle-bg');
    this.badgeEl = document.getElementById('battle-type-badge');
    this.titleEl = document.getElementById('battle-title');
    this.turnEl = document.getElementById('battle-turn-info');
    this.enemiesEl = document.getElementById('battle-enemies');
    this.partyEl = document.getElementById('battle-party-status');
    this.actorEl = document.getElementById('battle-active-actor');
    this.commandsEl = document.getElementById('battle-commands');
    this.subpanelEl = document.getElementById('battle-subpanel');
    this.logEl = document.getElementById('battle-log');
    this.fxEl = document.getElementById('battle-fx-layer');

    this.active = false;
    this.enemies = [];
    this.party = [];
    this.inventory = {};
    this.targetIdx = 0;
    this.actorIdx = 0;
    this.turn = 1;
    this.isBoss = false;
    this.canFlee = true;
    this.defendSet = new Set();
    this.defBuffTurns = 0;
    this.onWin = null;
    this.onLose = null;
    this.busy = false;

    this.bindCommands();
  }

  bindCommands() {
    this.commandsEl.querySelectorAll('.bcmd-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!this.active || this.busy) return;
        const cmd = btn.dataset.cmd;
        this.handleCommand(cmd);
      });
    });
  }

  start({ enemyIds, party, inventory, backdrop, title, isBoss = false, onWin, onLose }) {
    this.active = true;
    this.busy = false;
    this.isBoss = isBoss;
    this.canFlee = !isBoss;
    this.turn = 1;
    this.actorIdx = 0;
    this.targetIdx = 0;
    this.defendSet.clear();
    this.defBuffTurns = 0;
    this.party = party;
    this.inventory = inventory;
    this.onWin = onWin || null;
    this.onLose = onLose || null;

    this.enemies = enemyIds.map(id => {
      const base = GAME_DATA.enemies[id] || GAME_DATA.enemies.sombra_menor;
      return {
        ...base,
        maxHp: base.hp,
        hp: base.hp,
        revived: false,
      };
    });

    this.bgEl.style.backgroundImage = `url('${backdrop || 'assets/art/splash_sellos.jpg'}')`;
    this.badgeEl.textContent = isBoss ? 'Batalla de Jefe' : 'Encuentro RPG';
    this.titleEl.textContent = title || this.enemies[0].name;
    this.overlay.classList.remove('hidden');
    this.subpanelEl.classList.add('hidden');
    this.commandsEl.classList.remove('hidden');

    if (window.audio) window.audio.playTheme(isBoss ? 'boss' : 'battle');
    this.setLog(isBoss ? `¡${this.enemies[0].name} se interpone en tu camino!` : '¡Un enemigo emerge de las sombras!');
    this.advanceToLivingActor();
    this.render();
  }

  setLog(msg) {
    this.logEl.textContent = msg;
  }

  spawnFloat(text, cls = '', xPct = 50, yPct = 40) {
    const el = document.createElement('div');
    el.className = 'float-dmg ' + cls;
    el.textContent = text;
    el.style.left = xPct + '%';
    el.style.top = yPct + '%';
    this.fxEl.appendChild(el);
    setTimeout(() => el.remove(), 920);
  }

  render() {
    this.turnEl.textContent = `Turno ${this.turn}`;

    // Enemies
    this.enemiesEl.innerHTML = '';
    this.enemies.forEach((en, i) => {
      const card = document.createElement('div');
      card.className = `enemy-card ${en.boss ? 'boss' : ''} ${en.hp <= 0 ? 'dead' : ''} ${i === this.targetIdx && en.hp > 0 ? 'targeted' : ''}`;
      const hpPct = Math.max(0, Math.round((en.hp / en.maxHp) * 100));
      card.innerHTML = `
        <div class="enemy-sprite">${window.getEnemySpriteSVG(en.sprite)}</div>
        <div class="enemy-name">${en.name}</div>
        <div class="enemy-hp-bar"><div class="enemy-hp-fill" style="width:${hpPct}%"></div></div>
        <div class="stat-row"><span>${Math.max(0, en.hp)}/${en.maxHp} PV</span></div>
      `;
      card.addEventListener('click', () => {
        if (en.hp > 0) {
          this.targetIdx = i;
          if (window.audio) window.audio.sfx('select');
          this.render();
        }
      });
      this.enemiesEl.appendChild(card);
    });

    // Party status
    this.partyEl.innerHTML = '';
    this.party.forEach((m, i) => {
      const div = document.createElement('div');
      div.className = `pstat-card ${i === this.actorIdx && m.hp > 0 ? 'active-turn' : ''} ${m.hp <= 0 ? 'ko' : ''}`;
      const hpPct = Math.max(0, Math.round((m.hp / m.maxHp) * 100));
      const spPct = Math.max(0, Math.round((m.sp / m.maxSp) * 100));
      div.innerHTML = `
        <div class="pstat-name"><span>${m.name}</span><span>Nv.${m.lv}</span></div>
        <div class="stat-row"><span>PV</span><div class="mini-bar"><div class="mini-bar-hp" style="width:${hpPct}%"></div></div><span>${m.hp}</span></div>
        <div class="stat-row"><span>FE</span><div class="mini-bar"><div class="mini-bar-sp" style="width:${spPct}%"></div></div><span>${m.sp}</span></div>
      `;
      this.partyEl.appendChild(div);
    });

    const actor = this.party[this.actorIdx];
    this.actorEl.textContent = actor ? `Turno de ${actor.name} (${actor.role})` : '';
  }

  ensureValidTarget() {
    if (this.enemies[this.targetIdx] && this.enemies[this.targetIdx].hp > 0) return this.enemies[this.targetIdx];
    const idx = this.enemies.findIndex(e => e.hp > 0);
    if (idx === -1) return null;
    this.targetIdx = idx;
    return this.enemies[idx];
  }

  handleCommand(cmd) {
    const actor = this.party[this.actorIdx];
    if (!actor || actor.hp <= 0) return;

    if (cmd === 'attack') {
      const target = this.ensureValidTarget();
      if (!target) return;
      const dmg = Math.max(6, Math.round(actor.atk * (1.05 + Math.random() * 0.25) - target.def * 0.45));
      this.dealDamage(target, dmg, actor.id === 'daniel' ? 'shot' : 'hit', `${actor.name} ataca a ${target.name} por ${dmg} de daño.`);
      this.endActorTurn();
    } else if (cmd === 'pray') {
      const gainSp = 12 + Math.floor(actor.lv * 1.5);
      const gainHp = 10 + actor.lv * 2;
      actor.sp = Math.min(actor.maxSp, actor.sp + gainSp);
      actor.hp = Math.min(actor.maxHp, actor.hp + gainHp);
      if (window.audio) window.audio.sfx('heal');
      this.spawnFloat(`+${gainSp} FE`, 'heal', 32, 62);
      this.setLog(`${actor.name} ora en silencio y recupera ${gainSp} FE y ${gainHp} PV.`);
      this.endActorTurn();
    } else if (cmd === 'defend') {
      this.defendSet.add(actor.id);
      if (window.audio) window.audio.sfx('select');
      this.setLog(`${actor.name} se pone en guardia para resistir el próximo golpe.`);
      this.endActorTurn();
    } else if (cmd === 'flee') {
      if (!this.canFlee) {
        if (window.audio) window.audio.sfx('error');
        this.setLog('¡No puedes huir de un combate decisivo!');
        return;
      }
      if (window.audio) window.audio.sfx('select');
      this.close(false);
    } else if (cmd === 'skills') {
      this.openSkillsSubpanel(actor);
    } else if (cmd === 'items') {
      this.openItemsSubpanel(actor);
    }
  }

  openSkillsSubpanel(actor) {
    this.commandsEl.classList.add('hidden');
    this.subpanelEl.classList.remove('hidden');
    this.subpanelEl.innerHTML = '';

    actor.skills.forEach(sk => {
      const btn = document.createElement('button');
      btn.className = 'sub-item-btn';
      btn.innerHTML = `<span><strong>${sk.name}</strong> — <small>${sk.desc}</small></span><span class="sub-item-meta">${sk.cost} FE</span>`;
      btn.addEventListener('click', () => {
        if (actor.sp < sk.cost) {
          if (window.audio) window.audio.sfx('error');
          this.setLog(`No tienes suficiente FE para ${sk.name}.`);
          return;
        }
        actor.sp -= sk.cost;
        this.closeSubpanel();
        this.useSkill(actor, sk);
      });
      this.subpanelEl.appendChild(btn);
    });

    const back = document.createElement('button');
    back.className = 'sub-item-btn';
    back.innerHTML = '<span>↩ Volver</span>';
    back.addEventListener('click', () => this.closeSubpanel());
    this.subpanelEl.appendChild(back);
  }

  useSkill(actor, sk) {
    if (sk.type === 'dmg' || sk.type === 'dmgShot') {
      const target = this.ensureValidTarget();
      if (!target) return;
      const isCrit = sk.type === 'dmgShot' || Math.random() < 0.25;
      const dmg = Math.max(12, Math.round(actor.atk * sk.power * (isCrit ? 1.35 : 1) - target.def * 0.35));
      this.dealDamage(target, dmg, sk.type === 'dmgShot' ? 'shot' : 'crit', `${actor.name} usa ${sk.name}: ¡${dmg} de daño${isCrit ? ' crítico' : ''}!`, isCrit);
    } else if (sk.type === 'aoe' || sk.type === 'aoeShot') {
      let total = 0;
      this.enemies.forEach(en => {
        if (en.hp > 0) {
          const d = Math.max(10, Math.round(actor.atk * sk.power - en.def * 0.3));
          en.hp = Math.max(0, en.hp - d);
          total += d;
        }
      });
      if (window.audio) window.audio.sfx(sk.type === 'aoeShot' ? 'shot' : 'crit');
      this.spawnFloat(`-${total}`, 'crit', 50, 34);
      this.setLog(`${actor.name} usa ${sk.name} contra todos los enemigos.`);
    } else if (sk.type === 'heal') {
      const low = [...this.party].filter(m => m.hp > 0).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || actor;
      low.hp = Math.min(low.maxHp, low.hp + sk.power);
      if (window.audio) window.audio.sfx('heal');
      this.spawnFloat(`+${sk.power}`, 'heal', 35, 62);
      this.setLog(`${actor.name} usa ${sk.name} y cura a ${low.name} (+${sk.power} PV).`);
    } else if (sk.type === 'healAll') {
      this.party.forEach(m => { if (m.hp > 0) m.hp = Math.min(m.maxHp, m.hp + sk.power); });
      if (window.audio) window.audio.sfx('heal');
      this.spawnFloat(`+${sk.power}`, 'heal', 50, 62);
      this.setLog(`${actor.name} usa ${sk.name} y sana a todo el grupo (+${sk.power} PV).`);
    } else if (sk.type === 'buffDef') {
      this.defBuffTurns = 3;
      if (window.audio) window.audio.sfx('heal');
      this.setLog(`${actor.name} alza una Vigilia Nocturna: Defensa del grupo aumentada.`);
    }
    this.endActorTurn();
  }

  openItemsSubpanel(actor) {
    this.commandsEl.classList.add('hidden');
    this.subpanelEl.classList.remove('hidden');
    this.subpanelEl.innerHTML = '';

    const entries = Object.entries(this.inventory).filter(([, qty]) => qty > 0);
    if (entries.length === 0) {
      this.subpanelEl.innerHTML = '<div class="text-muted">No tienes objetos disponibles.</div>';
    } else {
      entries.forEach(([id, qty]) => {
        const it = GAME_DATA.items[id];
        if (!it) return;
        const btn = document.createElement('button');
        btn.className = 'sub-item-btn';
        btn.innerHTML = `<span><strong>${it.name}</strong> — <small>${it.desc}</small></span><span class="sub-item-meta">x${qty}</span>`;
        btn.addEventListener('click', () => {
          this.inventory[id] = Math.max(0, this.inventory[id] - 1);
          this.closeSubpanel();
          this.useItem(actor, it);
        });
        this.subpanelEl.appendChild(btn);
      });
    }
    const back = document.createElement('button');
    back.className = 'sub-item-btn';
    back.innerHTML = '<span>↩ Volver</span>';
    back.addEventListener('click', () => this.closeSubpanel());
    this.subpanelEl.appendChild(back);
  }

  useItem(actor, it) {
    if (it.type === 'healHp') {
      const target = [...this.party].filter(m => m.hp > 0).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || actor;
      target.hp = Math.min(target.maxHp, target.hp + it.amount);
      if (window.audio) window.audio.sfx('heal');
      this.setLog(`${actor.name} usa ${it.name} en ${target.name} (+${it.amount} PV).`);
    } else if (it.type === 'healSp') {
      actor.sp = Math.min(actor.maxSp, actor.sp + it.amount);
      if (window.audio) window.audio.sfx('heal');
      this.setLog(`${actor.name} toma ${it.name} (+${it.amount} FE).`);
    } else if (it.type === 'healBoth') {
      actor.hp = Math.min(actor.maxHp, actor.hp + it.hp);
      actor.sp = Math.min(actor.maxSp, actor.sp + it.sp);
      if (window.audio) window.audio.sfx('heal');
      this.setLog(`${actor.name} usa ${it.name} (+${it.hp} PV, +${it.sp} FE).`);
    } else if (it.type === 'healAllHp') {
      this.party.forEach(m => { if (m.hp > 0) m.hp = Math.min(m.maxHp, m.hp + it.amount); });
      if (window.audio) window.audio.sfx('heal');
      this.setLog(`Todo el grupo comparte ${it.name} (+${it.amount} PV).`);
    } else if (it.type === 'healAllSp') {
      this.party.forEach(m => { if (m.hp > 0) m.sp = Math.min(m.maxSp, m.sp + it.amount); });
      if (window.audio) window.audio.sfx('heal');
      this.setLog(`Todo el grupo lee ${it.name} (+${it.amount} FE).`);
    } else if (it.type === 'revive') {
      const dead = this.party.find(m => m.hp <= 0);
      if (dead) {
        dead.hp = Math.max(1, Math.round(dead.maxHp * it.pct));
        this.setLog(`${dead.name} vuelve en pie con ${it.name}.`);
      } else {
        actor.hp = Math.min(actor.maxHp, actor.hp + 45);
        this.setLog(`${actor.name} usa ${it.name} para fortalecer su cuerpo.`);
      }
      if (window.audio) window.audio.sfx('heal');
    } else if (it.type === 'damage') {
      const t = this.ensureValidTarget();
      if (t) this.dealDamage(t, it.amount, 'crit', `¡${it.name} impacta a ${t.name} por ${it.amount}!`, true);
    }
    this.endActorTurn();
  }

  closeSubpanel() {
    this.subpanelEl.classList.add('hidden');
    this.commandsEl.classList.remove('hidden');
  }

  dealDamage(target, dmg, sfxName, msg, crit = false) {
    target.hp = Math.max(0, target.hp - dmg);
    if (window.audio) window.audio.sfx(sfxName);
    this.spawnFloat(`-${dmg}`, crit ? 'crit' : '', 50 + (Math.random() * 14 - 7), 32);
    this.setLog(msg);

    // Boss revive mechanic (Dimitri Resucitado — Tercer Día!)
    if (target.hp <= 0 && target.reviveOnce && !target.revived) {
      target.revived = true;
      target.hp = Math.round(target.maxHp * 0.42);
      setTimeout(() => {
        this.setLog(`¡${target.name} se alza de nuevo con un ojo encendido! "Mi red no muere fácilmente…"`);
        this.render();
      }, 450);
    }
    this.render();
  }

  advanceToLivingActor() {
    while (this.actorIdx < this.party.length && this.party[this.actorIdx].hp <= 0) {
      this.actorIdx++;
    }
  }

  endActorTurn() {
    if (this.enemies.every(e => e.hp <= 0)) {
      this.winBattle();
      return;
    }
    this.actorIdx++;
    this.advanceToLivingActor();
    if (this.actorIdx >= this.party.length) {
      this.busy = true;
      this.render();
      setTimeout(() => this.runEnemyTurn(), 650);
    } else {
      this.render();
    }
  }

  runEnemyTurn() {
    if (!this.active) return;
    const livingEnemies = this.enemies.filter(e => e.hp > 0);
    const livingParty = this.party.filter(m => m.hp > 0);
    if (livingParty.length === 0) {
      this.loseBattle();
      return;
    }

    let messages = [];
    livingEnemies.forEach(en => {
      const target = livingParty[Math.floor(Math.random() * livingParty.length)];
      if (!target) return;
      const useSpecial = en.boss && Math.random() < 0.35;
      let dmg = Math.max(4, Math.round(en.atk * (useSpecial ? 1.32 : 1.0) - target.def * 0.42));
      if (this.defendSet.has(target.id)) dmg = Math.max(2, Math.round(dmg * 0.5));
      if (this.defBuffTurns > 0) dmg = Math.max(2, Math.round(dmg * 0.72));
      target.hp = Math.max(0, target.hp - dmg);
      messages.push(useSpecial ? `${en.name} usa ${en.skillName} (-${dmg} a ${target.name})` : `${en.name} golpea a ${target.name} (-${dmg})`);
    });

    if (window.audio) window.audio.sfx('hit');
    this.spawnFloat('¡Impacto!', 'hurt', 50, 62);
    this.setLog(messages.slice(0, 2).join(' · '));

    this.defendSet.clear();
    if (this.defBuffTurns > 0) this.defBuffTurns--;

    if (this.party.every(m => m.hp <= 0)) {
      this.render();
      setTimeout(() => this.loseBattle(), 750);
      return;
    }

    this.turn++;
    this.actorIdx = 0;
    this.advanceToLivingActor();
    this.busy = false;
    this.render();
  }

  winBattle() {
    this.busy = true;
    if (window.audio) window.audio.sfx('victory');
    const xpTotal = this.enemies.reduce((sum, e) => sum + (e.xp || 25), 0);
    this.setLog(`¡Victoria! El grupo gana ${xpTotal} EXP.`);
    setTimeout(() => {
      const cb = this.onWin;
      this.close(true);
      if (cb) cb(xpTotal);
    }, 950);
  }

  loseBattle() {
    this.setLog('El grupo cayó… pero la fe no se apaga. Recuperas fuerzas en el último refugio.');
    setTimeout(() => {
      this.party.forEach(m => { m.hp = m.maxHp; m.sp = m.maxSp; });
      const cb = this.onLose;
      this.close(false);
      if (cb) cb();
    }, 1200);
  }

  close() {
    this.active = false;
    this.busy = false;
    this.overlay.classList.add('hidden');
  }
}

window.BattleEngine = BattleEngine;
