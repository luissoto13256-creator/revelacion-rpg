// Watercolor pixel-art procedural portraits (for secondary characters & Dimitri Resucitado)
// and crisp pixel-art battle sprites for enemies and bosses.

const PORTRAIT_IMAGES = {
  laura: 'assets/art/portrait_laura.jpg',
  samuel: 'assets/art/portrait_samuel.jpg',
  jonas: 'assets/art/portrait_jonas.jpg',
  dimitri: 'assets/art/portrait_dimitri.jpg',
  dimitri_beast: 'assets/art/portrait_dimitri_beast.png',
  narrador: 'assets/art/portrait_narrador.png',
  daniel: 'assets/art/portrait_daniel.png',
  angel: 'assets/art/portrait_angel.jpg',
  anciana: 'assets/art/portrait_anciana.png',
  joven: 'assets/art/portrait_joven.png',
  embarazada: 'assets/art/portrait_embarazada.png',
  profeta: 'assets/art/portrait_profeta.png',
  dona: 'assets/art/portrait_dona.png',
  profesora: 'assets/art/portrait_profesora.png',
};

function drawWatercolorWash(ctx, w, h, c1, c2, c3) {
  ctx.fillStyle = '#f5ead6';
  ctx.fillRect(0, 0, w, h);
  const blobs = [
    [w * 0.28, h * 0.3, w * 0.48, c1],
    [w * 0.72, h * 0.38, w * 0.46, c2],
    [w * 0.5, h * 0.72, w * 0.52, c3],
  ];
  blobs.forEach(([x, y, r, color]) => {
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(245, 234, 214, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function renderProceduralPortrait(canvas, key) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (key === 'angel') {
    drawWatercolorWash(ctx, w, h, 'rgba(244, 200, 106, 0.55)', 'rgba(217, 155, 67, 0.4)', 'rgba(62, 74, 98, 0.32)');
    // Wings
    ctx.fillStyle = '#fff8e2';
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.52);
    ctx.quadraticCurveTo(w * 0.12, h * 0.2, w * 0.08, h * 0.48);
    ctx.quadraticCurveTo(w * 0.25, h * 0.62, w * 0.5, h * 0.66);
    ctx.quadraticCurveTo(w * 0.75, h * 0.62, w * 0.92, h * 0.48);
    ctx.quadraticCurveTo(w * 0.88, h * 0.2, w * 0.5, h * 0.52);
    ctx.fill();
    // Radiant halo
    const hg = ctx.createRadialGradient(w * 0.5, h * 0.36, 10, w * 0.5, h * 0.36, 86);
    hg.addColorStop(0, 'rgba(255, 250, 224, 0.98)');
    hg.addColorStop(0.45, 'rgba(247, 205, 114, 0.55)');
    hg.addColorStop(1, 'rgba(247, 205, 114, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.36, 86, 0, Math.PI * 2); ctx.fill();
    // Robe
    ctx.fillStyle = '#fff3d4';
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.46);
    ctx.lineTo(w * 0.24, h);
    ctx.lineTo(w * 0.76, h);
    ctx.closePath();
    ctx.fill();
    // Faceless luminous head
    ctx.fillStyle = '#fffdf5';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.35, 28, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (key === 'dimitri_beast') {
    const img = new Image();
    img.src = PORTRAIT_IMAGES.dimitri;
    img.onload = () => {
      ctx.drawImage(img, 0, 0, w, h);
      // Dark red/babel corruption tint
      ctx.fillStyle = 'rgba(20, 10, 18, 0.38)';
      ctx.fillRect(0, 0, w, h);
      // Scar / band across right eye
      ctx.fillStyle = '#180f12';
      ctx.fillRect(w * 0.33, h * 0.38, w * 0.16, h * 0.08);
      // Single glowing crimson eye
      const eg = ctx.createRadialGradient(w * 0.58, h * 0.42, 2, w * 0.58, h * 0.42, 24);
      eg.addColorStop(0, '#ffecd0');
      eg.addColorStop(0.35, '#ff4838');
      eg.addColorStop(1, 'rgba(255, 72, 56, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.arc(w * 0.58, h * 0.42, 24, 0, Math.PI * 2); ctx.fill();
      // Glitch bars
      ctx.fillStyle = 'rgba(64, 212, 232, 0.24)';
      ctx.fillRect(0, h * 0.22, w, 4);
      ctx.fillRect(0, h * 0.67, w, 3);
    };
    drawWatercolorWash(ctx, w, h, 'rgba(130, 38, 38, 0.5)', 'rgba(30, 38, 52, 0.6)', 'rgba(42, 18, 22, 0.6)');
    return;
  }

  // Palette per secondary NPC
  const styles = {
    daniel:   { bg1: 'rgba(84, 114, 108, 0.48)', bg2: 'rgba(196, 152, 104, 0.32)', skin: '#c48d67', hair: '#231b18', shirt: '#344140', accent: '#8e6c4e', scarf: true },
    narrador: { bg1: 'rgba(116, 94, 68, 0.42)',  bg2: 'rgba(64, 78, 104, 0.35)',  skin: '#be8a66', hair: '#2d241f', shirt: '#2b2623', accent: '#d99b43', glasses: true },
    anciana:  { bg1: 'rgba(176, 152, 128, 0.45)', bg2: 'rgba(98, 86, 78, 0.3)',   skin: '#b78262', hair: '#d8d2c8', shirt: '#52404a', accent: '#cfc6b8', blind: true },
    joven:    { bg1: 'rgba(132, 74, 66, 0.38)',  bg2: 'rgba(62, 66, 78, 0.38)',   skin: '#b37953', hair: '#1d1715', shirt: '#3b3230', accent: '#9e4434' },
    embarazada:{ bg1: 'rgba(182, 146, 116, 0.42)', bg2: 'rgba(98, 112, 128, 0.3)', skin: '#cb9570', hair: '#2b1f1a', shirt: '#6a4d4c', accent: '#e0c098' },
    profeta:  { bg1: 'rgba(220, 176, 98, 0.5)',  bg2: 'rgba(148, 82, 48, 0.35)',  skin: '#b6835c', hair: '#dcd6c8', shirt: '#6d5438', accent: '#f2c86a', beard: true },
    dona:     { bg1: 'rgba(222, 168, 82, 0.46)', bg2: 'rgba(180, 92, 58, 0.32)',  skin: '#a86e4b', hair: '#201815', shirt: '#b64f3b', accent: '#f5d28c', scarfHead: true },
    profesora:{ bg1: 'rgba(116, 142, 152, 0.42)', bg2: 'rgba(196, 172, 130, 0.3)', skin: '#cfa07e', hair: '#3a2920', shirt: '#455a66', accent: '#e3cfa9', glasses: true },
    default:  { bg1: 'rgba(182, 156, 118, 0.45)', bg2: 'rgba(88, 96, 108, 0.28)', skin: '#c18c68', hair: '#261e1a', shirt: '#3c4048', accent: '#d99b43' },
  };
  const s = styles[key] || styles.default;
  drawWatercolorWash(ctx, w, h, s.bg1, s.bg2, 'rgba(38, 32, 26, 0.25)');

  // Shoulders / jacket
  ctx.fillStyle = s.shirt;
  ctx.beginPath();
  ctx.moveTo(w * 0.14, h);
  ctx.quadraticCurveTo(w * 0.22, h * 0.68, w * 0.5, h * 0.66);
  ctx.quadraticCurveTo(w * 0.78, h * 0.68, w * 0.86, h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(26, 18, 14, 0.75)';
  ctx.lineWidth = 3;
  ctx.stroke();

  if (s.scarf) {
    ctx.fillStyle = s.accent;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.71, 44, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Neck
  ctx.fillStyle = s.skin;
  ctx.fillRect(w * 0.44, h * 0.55, w * 0.12, h * 0.16);

  // Head
  ctx.fillStyle = s.skin;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.4, 44, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(32, 22, 16, 0.82)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Hair / Headscarf
  if (s.scarfHead) {
    ctx.fillStyle = s.accent;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.24, 48, 30, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = s.hair;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.34, 48, Math.PI * 0.96, Math.PI * 2.04);
    ctx.lineTo(w * 0.68, h * 0.24);
    ctx.lineTo(w * 0.5, h * 0.28);
    ctx.lineTo(w * 0.32, h * 0.24);
    ctx.closePath();
    ctx.fill();
  }

  // Eyes
  if (s.blind) {
    ctx.fillStyle = '#ece8df';
  } else {
    ctx.fillStyle = '#1f1612';
  }
  ctx.beginPath(); ctx.ellipse(w * 0.42, h * 0.41, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(w * 0.58, h * 0.41, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();

  // Brows
  ctx.strokeStyle = '#251c17';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w * 0.37, h * 0.36); ctx.lineTo(w * 0.46, h * 0.365); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.54, h * 0.365); ctx.lineTo(w * 0.63, h * 0.36); ctx.stroke();

  if (s.glasses) {
    ctx.strokeStyle = '#d99b43';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(w * 0.35, h * 0.38, w * 0.12, h * 0.065);
    ctx.strokeRect(w * 0.53, h * 0.38, w * 0.12, h * 0.065);
    ctx.beginPath(); ctx.moveTo(w * 0.47, h * 0.41); ctx.lineTo(w * 0.53, h * 0.41); ctx.stroke();
  }

  if (s.beard) {
    ctx.fillStyle = s.hair;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.53, 30, 18, 0, 0, Math.PI);
    ctx.fill();
  }

  // Mouth
  ctx.strokeStyle = 'rgba(72, 38, 28, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.44, h * 0.5);
  ctx.quadraticCurveTo(w * 0.5, h * 0.52, w * 0.56, h * 0.5);
  ctx.stroke();

  // Pixel art accent dots (subtle grain)
  ctx.fillStyle = 'rgba(255, 248, 232, 0.12)';
  for (let i = 0; i < 40; i++) {
    ctx.fillRect(Math.floor(Math.random() * w), Math.floor(Math.random() * h), 3, 3);
  }
}

// Crisp SVG pixel-art battle sprites for enemies & bosses
function getEnemySpriteSVG(type) {
  const sprites = {
    sombra: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <ellipse cx="16" cy="27" rx="10" ry="3" fill="#000" opacity="0.4"/>
      <path d="M10 26 L9 15 L12 8 L16 5 L21 8 L24 15 L22 26 Z" fill="#181622"/>
      <path d="M11 25 L11 16 L14 9 L19 9 L22 16 L21 25 Z" fill="#2c2438"/>
      <rect x="13" y="13" width="2" height="2" fill="#f5cd7c"/>
      <rect x="18" y="13" width="2" height="2" fill="#f5cd7c"/>
      <rect x="7" y="17" width="3" height="2" fill="#181622"/>
      <rect x="23" y="14" width="3" height="2" fill="#181622"/>
    </svg>`,
    jinete_blanco: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect x="8" y="16" width="16" height="8" fill="#efe9dc"/>
      <rect x="9" y="24" width="3" height="5" fill="#d9cfc0"/>
      <rect x="20" y="24" width="3" height="5" fill="#d9cfc0"/>
      <rect x="20" y="10" width="6" height="7" fill="#efe9dc"/>
      <rect x="12" y="7" width="7" height="10" fill="#d8a246"/>
      <rect x="13" y="4" width="5" height="4" fill="#fff6e0"/>
      <rect x="7" y="9" width="2" height="9" fill="#f5e3b0"/>
    </svg>`,
    jinete_rojo: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect x="8" y="16" width="16" height="8" fill="#a83228"/>
      <rect x="9" y="24" width="3" height="5" fill="#7a2018"/>
      <rect x="20" y="24" width="3" height="5" fill="#7a2018"/>
      <rect x="20" y="10" width="6" height="7" fill="#c74332"/>
      <rect x="12" y="7" width="7" height="10" fill="#4f1c18"/>
      <rect x="13" y="4" width="5" height="4" fill="#2c1412"/>
      <rect x="14" y="5" width="1" height="1" fill="#ffcf70"/>
      <rect x="16" y="5" width="1" height="1" fill="#ffcf70"/>
      <rect x="5" y="4" width="2" height="12" fill="#f59a38"/>
    </svg>`,
    jinete_palido: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect x="8" y="16" width="16" height="8" fill="#9fb0ab"/>
      <rect x="9" y="24" width="3" height="5" fill="#7c8d88"/>
      <rect x="20" y="24" width="3" height="5" fill="#7c8d88"/>
      <rect x="20" y="10" width="6" height="7" fill="#b4c4be"/>
      <rect x="11" y="5" width="8" height="12" fill="#24272c"/>
      <rect x="13" y="6" width="4" height="4" fill="#111216"/>
      <rect x="14" y="7" width="1" height="1" fill="#e5f7f0"/>
      <rect x="5" y="8" width="2" height="14" fill="#6f7a82"/>
    </svg>`,
    dron_babel: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect x="9" y="10" width="14" height="10" fill="#3a4c5c"/>
      <rect x="11" y="12" width="10" height="6" fill="#1b2630"/>
      <rect x="14" y="13" width="4" height="4" fill="#5ce1e6"/>
      <rect x="6" y="12" width="3" height="4" fill="#6e8699"/>
      <rect x="23" y="12" width="3" height="4" fill="#6e8699"/>
      <rect x="15" y="6" width="2" height="4" fill="#8ea7ba"/>
      <rect x="14" y="4" width="4" height="2" fill="#ff6b57"/>
    </svg>`,
    banda: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect x="11" y="6" width="10" height="8" fill="#8c6248"/>
      <rect x="11" y="8" width="10" height="3" fill="#222026"/>
      <rect x="13" y="9" width="2" height="1" fill="#ff7c5c"/>
      <rect x="17" y="9" width="2" height="1" fill="#ff7c5c"/>
      <rect x="9" y="14" width="14" height="10" fill="#3c3234"/>
      <rect x="10" y="24" width="4" height="5" fill="#1e1c22"/>
      <rect x="18" y="24" width="4" height="5" fill="#1e1c22"/>
    </svg>`,
    dimitri: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect x="11" y="4" width="10" height="3" fill="#1f2026"/>
      <rect x="11" y="7" width="10" height="7" fill="#dfbaa0"/>
      <rect x="13" y="10" width="2" height="1" fill="#1e2028"/>
      <rect x="17" y="10" width="2" height="1" fill="#1e2028"/>
      <rect x="8" y="14" width="16" height="12" fill="#242934"/>
      <rect x="14" y="15" width="4" height="5" fill="#6cd9e8"/>
      <rect x="10" y="26" width="4" height="4" fill="#141820"/>
      <rect x="18" y="26" width="4" height="4" fill="#141820"/>
    </svg>`,
    bestia_ojo: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect x="6" y="4" width="3" height="6" fill="#5e1b18"/>
      <rect x="23" y="4" width="3" height="6" fill="#5e1b18"/>
      <rect x="8" y="8" width="16" height="16" fill="#26141a"/>
      <rect x="10" y="10" width="12" height="12" fill="#3c1b22"/>
      <rect x="11" y="13" width="10" height="5" fill="#f7e7c8"/>
      <rect x="14" y="13" width="4" height="5" fill="#c92e28"/>
      <rect x="15" y="14" width="2" height="3" fill="#12090a"/>
      <rect x="12" y="24" width="3" height="4" fill="#5ce1e6"/>
      <rect x="17" y="24" width="3" height="4" fill="#5ce1e6"/>
    </svg>`,
    espiral: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <circle cx="16" cy="16" r="11" fill="#1c1922" stroke="#9e3f32" stroke-width="2"/>
      <circle cx="16" cy="16" r="7" fill="none" stroke="#f0d9b0" stroke-width="1.5"/>
      <circle cx="16" cy="16" r="3" fill="#c9382e"/>
    </svg>`,
  };
  return sprites[type] || sprites.sombra;
}

window.PORTRAIT_IMAGES = PORTRAIT_IMAGES;
window.renderProceduralPortrait = renderProceduralPortrait;
window.getEnemySpriteSVG = getEnemySpriteSVG;
