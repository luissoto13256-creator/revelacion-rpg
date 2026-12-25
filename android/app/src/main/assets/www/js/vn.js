// Visual Novel Dialogue Engine with typewriter, watercolor pixel-art portraits,
// clickable *asteriscos*, choices, dialogue log, auto-advance, and skip.

class VisualNovelEngine {
  constructor() {
    this.overlay = document.getElementById('vn-overlay');
    this.speakerEl = document.getElementById('vn-speaker');
    this.textEl = document.getElementById('vn-text');
    this.choicesEl = document.getElementById('vn-choices');
    this.nextArrow = document.getElementById('vn-next-arrow');
    this.btnAst = document.getElementById('vn-btn-asterisk');
    this.btnAuto = document.getElementById('vn-btn-auto');
    this.leftWrap = document.getElementById('vn-portrait-left');
    this.rightWrap = document.getElementById('vn-portrait-right');
    this.imgLeft = document.getElementById('vn-img-left');
    this.imgRight = document.getElementById('vn-img-right');
    this.cvsLeft = document.getElementById('vn-cvs-left');
    this.cvsRight = document.getElementById('vn-cvs-right');

    this.active = false;
    this.lines = [];
    this.idx = 0;
    this.typing = false;
    this.fullText = '';
    this.charIdx = 0;
    this.typeTimer = null;
    this.autoMode = false;
    this.autoTimer = null;
    this.textSpeed = 24;
    this.onDone = null;
    this.onChoice = null;
    this.onAsterisk = null;
    this.history = [];
    this.currentAsterisk = null;

    this.bindEvents();
  }

  bindEvents() {
    document.getElementById('vn-box').addEventListener('click', () => this.advance());
    this.btnAst.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.currentAsterisk && this.onAsterisk) {
        this.onAsterisk(this.currentAsterisk);
      }
    });
    this.btnAuto.addEventListener('click', (e) => {
      e.stopPropagation();
      this.autoMode = !this.autoMode;
      this.btnAuto.classList.toggle('active', this.autoMode);
      if (this.autoMode && !this.typing) this.scheduleAuto();
    });
    document.getElementById('vn-btn-skip').addEventListener('click', (e) => {
      e.stopPropagation();
      this.finish();
    });
    document.getElementById('vn-btn-log').addEventListener('click', (e) => {
      e.stopPropagation();
      this.openLog();
    });
    document.getElementById('btn-close-log').addEventListener('click', () => {
      document.getElementById('log-overlay').classList.add('hidden');
    });
  }

  play(lines, { onDone, onChoice, onAsterisk } = {}) {
    if (!lines || lines.length === 0) {
      if (onDone) onDone();
      return;
    }
    this.active = true;
    this.lines = lines;
    this.idx = 0;
    this.onDone = onDone || null;
    this.onChoice = onChoice || null;
    this.onAsterisk = onAsterisk || null;
    this.overlay.classList.remove('hidden');
    this.showLine();
  }

  setPortrait(side, key, isSpeaking) {
    const wrap = side === 'left' ? this.leftWrap : this.rightWrap;
    const img = side === 'left' ? this.imgLeft : this.imgRight;
    const cvs = side === 'left' ? this.cvsLeft : this.cvsRight;
    if (!key) {
      wrap.classList.add('hidden');
      return;
    }
    wrap.classList.remove('hidden');
    wrap.classList.toggle('speaking', !!isSpeaking);
    wrap.classList.toggle('dimmed', !isSpeaking);

    if (window.PORTRAIT_IMAGES && window.PORTRAIT_IMAGES[key]) {
      img.src = window.PORTRAIT_IMAGES[key];
      img.classList.remove('hidden');
      cvs.classList.add('hidden');
    } else {
      img.classList.add('hidden');
      cvs.classList.remove('hidden');
      window.renderProceduralPortrait(cvs, key);
    }
  }

  showLine() {
    clearTimeout(this.typeTimer);
    clearTimeout(this.autoTimer);
    this.choicesEl.classList.add('hidden');
    this.choicesEl.innerHTML = '';

    const line = this.lines[this.idx];
    if (!line) {
      this.finish();
      return;
    }

    if (line.sfx && window.audio) window.audio.sfx(line.sfx);

    this.speakerEl.textContent = line.speaker || 'Narrador';
    this.setPortrait('left', line.portraitLeft || null, !!line.portraitLeft && !line.portraitRight);
    this.setPortrait('right', line.portraitRight || null, !!line.portraitRight);

    // Handle * asterisk button
    if (line.asterisk && GAME_DATA.asterisks[line.asterisk]) {
      this.currentAsterisk = line.asterisk;
      this.btnAst.classList.remove('hidden');
      this.btnAst.textContent = '* ' + GAME_DATA.asterisks[line.asterisk].title.replace(/^\*\s*/, '');
    } else {
      this.currentAsterisk = null;
      this.btnAst.classList.add('hidden');
    }

    this.fullText = line.text || '';
    this.charIdx = 0;
    this.typing = true;
    this.textEl.textContent = '';
    this.nextArrow.style.visibility = 'hidden';

    // Save to log
    this.history.push({ speaker: this.speakerEl.textContent, text: this.fullText });
    if (this.history.length > 80) this.history.shift();

    this.typeStep(line);
  }

  typeStep(line) {
    if (this.charIdx < this.fullText.length) {
      this.textEl.textContent += this.fullText[this.charIdx];
      if (this.charIdx % 3 === 0 && window.audio) window.audio.sfx('talk');
      this.charIdx++;
      this.typeTimer = setTimeout(() => this.typeStep(line), this.textSpeed);
    } else {
      this.typing = false;
      this.onLineTyped(line);
    }
  }

  onLineTyped(line) {
    if (line.choices && line.choices.length > 0) {
      this.choicesEl.classList.remove('hidden');
      line.choices.forEach((choice) => {
        const btn = document.createElement('button');
        btn.className = 'vn-choice-btn';
        btn.textContent = '▸ ' + choice.label;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (window.audio) window.audio.sfx('select');
          if (this.onChoice && choice.effect) this.onChoice(choice.effect);
          this.idx++;
          this.showLine();
        });
        this.choicesEl.appendChild(btn);
      });
    } else {
      this.nextArrow.style.visibility = 'visible';
      if (this.autoMode) this.scheduleAuto();
    }
  }

  scheduleAuto() {
    clearTimeout(this.autoTimer);
    this.autoTimer = setTimeout(() => {
      if (this.active && !this.typing && this.autoMode) this.advance();
    }, 1800);
  }

  advance() {
    if (!this.active) return;
    const line = this.lines[this.idx];
    if (!line) return;
    if (this.typing) {
      clearTimeout(this.typeTimer);
      this.textEl.textContent = this.fullText;
      this.typing = false;
      this.onLineTyped(line);
      return;
    }
    if (line.choices && line.choices.length > 0) return;
    if (window.audio) window.audio.sfx('select');
    this.idx++;
    if (this.idx >= this.lines.length) this.finish();
    else this.showLine();
  }

  finish() {
    clearTimeout(this.typeTimer);
    clearTimeout(this.autoTimer);
    this.active = false;
    this.autoMode = false;
    this.btnAuto.classList.remove('active');
    this.overlay.classList.add('hidden');
    const cb = this.onDone;
    this.onDone = null;
    if (cb) cb();
  }

  openLog() {
    const list = document.getElementById('log-list');
    list.innerHTML = '';
    if (this.history.length === 0) {
      list.innerHTML = '<p class="text-muted">Aún no hay diálogos registrados.</p>';
    } else {
      this.history.slice(-30).forEach(entry => {
        const div = document.createElement('div');
        div.className = 'log-entry';
        div.innerHTML = `<strong>${entry.speaker}</strong><p>${entry.text}</p>`;
        list.appendChild(div);
      });
    }
    document.getElementById('log-overlay').classList.remove('hidden');
  }
}

window.VisualNovelEngine = VisualNovelEngine;
