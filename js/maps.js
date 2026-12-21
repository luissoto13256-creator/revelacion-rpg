// 8 interconnected top-down Pokémon-style open-world zones for Revelación RPG
// Tile codes:
// '.' = grass/ground, '#' = road/path, 'W' = wall/building, 'T' = tree/palm,
// 'S' = sand/dune, 'G' = glass/babel floor, 'F' = wood floor, 'A' = water/sea,
// 'C' = pew/furniture, 'R' = rubble/empty clothes, 'P' = portal marker

const WORLD_MAPS = {
  mella: {
    id: 'mella',
    name: 'Parada Mella & Charles',
    theme: 'barrio',
    atmosphere: 'zone-dusk',
    weather: 'overcast',
    splash: 'assets/art/splash_revelacion.jpg',
    splashKicker: 'Santo Domingo Este',
    splashQuote: '“Las doñas vendiendo empanadas, los cobradores voceando: Mella, Megacentro, Charles…”',
    width: 22,
    height: 16,
    palette: { ground: '#5e704c', road: '#7b746b', wall: '#b87654', roof: '#8f4c38', tree: '#3b5c3d', water: '#3f768a' },
    encounters: ['sombra_menor'],
    encounterRate: 0.015,
    build() {
      const g = makeGrid(this.width, this.height, '.');
      borderGrid(g, 'T');
      // Main avenue Charles / Mella road
      fillRect(g, 1, 7, 20, 3, '#');
      fillRect(g, 10, 1, 2, 14, '#');
      // Colmado / shops
      fillRect(g, 3, 2, 5, 3, 'W');
      fillRect(g, 14, 2, 5, 3, 'W');
      // Baseball "play" field patch
      fillRect(g, 14, 11, 6, 3, 'S');
      // Small water canal
      fillRect(g, 2, 12, 5, 2, 'A');
      // Portals
      g[1][10] = 'P'; g[1][11] = 'P'; // North -> Universidad
      g[8][20] = 'P'; // East -> Barrio / Habitación de Laura
      g[8][1] = 'P';  // West -> Iglesia de Barrio
      g[14][10] = 'P'; g[14][11] = 'P'; // South -> Distrito del Caos (Arrebato)
      return g;
    },
    portals: [
      { x: 10, y: 1, to: 'universidad', tx: 9, ty: 12, label: 'Universidad' },
      { x: 11, y: 1, to: 'universidad', tx: 10, ty: 12, label: 'Universidad' },
      { x: 20, y: 8, to: 'barrio', tx: 2, ty: 7, label: 'Barrio de Laura' },
      { x: 1, y: 8, to: 'iglesia', tx: 16, ty: 7, label: 'Iglesia de Barrio' },
      { x: 10, y: 14, to: 'caos', tx: 10, ty: 2, label: 'Distrito del Caos', requireAct: 5 },
      { x: 11, y: 14, to: 'caos', tx: 10, ty: 2, label: 'Distrito del Caos', requireAct: 5 },
    ],
    npcs: [
      { id: 'cobrador', name: 'Cobrador', x: 12, y: 6, color: '#d99b43', label: 'Hablar con cobrador', dialogue: 'cobrador', asterisk: 'guagua' },
      { id: 'dona', name: 'Doña Empanadas', x: 5, y: 5, color: '#b64f3b', label: 'Comprar / Recibir empanada', dialogue: 'dona_empanadas', action: 'give_empanada', asterisk: 'habichuelas' },
      { id: 'nino', name: 'Niño del Play', x: 16, y: 11, color: '#4c7c9a', label: 'Niño yendo al play', dialogue: 'ninos_play', asterisk: 'play' },
      { id: 'narrador_mella', name: 'Cuaderno (*)', x: 3, y: 11, color: '#f2be63', label: 'Nota escondida', dialogue: 'nota_narrador', asterisk: 'narrador', isSpark: true },
    ],
    start: { x: 10, y: 8 },
  },

  universidad: {
    id: 'universidad',
    name: 'Universidad & Aula de Historia',
    theme: 'barrio',
    atmosphere: 'zone-dusk',
    weather: 'overcast',
    splash: 'assets/art/splash_revelacion.jpg',
    splashKicker: 'Capítulo 1',
    splashQuote: '“Sentía que estaba sentada ahí, pero su mente estaba en otra época…”',
    width: 20,
    height: 14,
    palette: { ground: '#c7bba3', road: '#9b9182', wall: '#5f6f78', roof: '#46545e', tree: '#3b5c3d', water: '#3f768a' },
    encounters: ['sombra_menor'],
    encounterRate: 0.0,
    build() {
      const g = makeGrid(this.width, this.height, 'F');
      borderGrid(g, 'W');
      // Desks
      fillRect(g, 3, 4, 2, 1, 'C');
      fillRect(g, 7, 4, 2, 1, 'C');
      fillRect(g, 11, 4, 2, 1, 'C');
      fillRect(g, 15, 4, 2, 1, 'C');
      fillRect(g, 3, 7, 2, 1, 'C');
      fillRect(g, 7, 7, 2, 1, 'C');
      fillRect(g, 11, 7, 2, 1, 'C');
      fillRect(g, 15, 7, 2, 1, 'C');
      // Courtyard south
      fillRect(g, 1, 10, 18, 3, '.');
      fillRect(g, 8, 10, 4, 3, '#');
      g[13][9] = 'P'; g[13][10] = 'P';
      return g;
    },
    portals: [
      { x: 9, y: 13, to: 'mella', tx: 10, ty: 2, label: 'Parada Mella' },
      { x: 10, y: 13, to: 'mella', tx: 11, ty: 2, label: 'Parada Mella' },
    ],
    npcs: [
      { id: 'profesora', name: 'Profesora', x: 10, y: 2, color: '#4f6d7a', label: 'Escuchar clase de historia', dialogue: 'profesora', action: 'uni_class' },
      { id: 'trueno', name: 'Patio del Trueno', x: 10, y: 10, color: '#f2be63', label: 'Salir al trueno', dialogue: 'trueno_universidad', action: 'uni_thunder', isSpark: true },
      { id: 'storyboard', name: 'Borrador (*)', x: 17, y: 2, color: '#f2be63', label: 'Cuaderno de storyboard', dialogue: 'nota_nini', action: 'find_nini', asterisk: 'nini', isSpark: true },
    ],
  },

  barrio: {
    id: 'barrio',
    name: 'Barrio & Habitación de Laura',
    theme: 'barrio',
    atmosphere: 'zone-night',
    weather: 'none',
    splash: 'assets/art/splash_habitacion.svg',
    splashKicker: 'Capítulo 2 — La grieta',
    splashQuote: '“El bombillo parpadeó dos veces y una sombra cruzó la pared…”',
    width: 20,
    height: 14,
    palette: { ground: '#56644a', road: '#6f6a63', wall: '#8f5f4b', roof: '#693f32', tree: '#324d34', water: '#3f768a' },
    encounters: ['sombra_menor'],
    encounterRate: 0.02,
    build() {
      const g = makeGrid(this.width, this.height, '.');
      borderGrid(g, 'T');
      fillRect(g, 1, 6, 18, 2, '#');
      // Laura's house interior courtyard-style open top-down
      fillRect(g, 10, 2, 7, 1, 'W');
      fillRect(g, 10, 2, 1, 9, 'W');
      fillRect(g, 16, 2, 1, 9, 'W');
      fillRect(g, 10, 10, 7, 1, 'W');
      fillRect(g, 11, 3, 5, 7, 'F');
      g[7][10] = '#'; // Door
      // Bed and desk inside room
      g[4][14] = 'C'; g[4][15] = 'C';
      g[3][12] = 'C';
      g[7][1] = 'P';
      return g;
    },
    portals: [
      { x: 1, y: 7, to: 'mella', tx: 19, ty: 8, label: 'Parada Mella' },
    ],
    npcs: [
      { id: 'samuel_npc', name: 'Samuel', x: 6, y: 5, color: '#587856', label: 'Hablar con Samuel', dialogue: 'samuel_barrio', action: 'meet_samuel' },
      { id: 'espejo', name: 'Espejo de Laura', x: 13, y: 3, color: '#f4d38d', label: 'Mirar el espejo', dialogue: 'espejo_laura', action: 'fight_sombra', isSpark: true },
      { id: 'abanico', name: 'Abanico (*)', x: 15, y: 8, color: '#b7c3c9', label: 'Revisar el abanico', action: 'asterisk_only', asterisk: 'grieta', isSpark: true },
    ],
  },

  iglesia: {
    id: 'iglesia',
    name: 'Pequeña Iglesia de Barrio',
    theme: 'sacred',
    atmosphere: 'zone-dusk',
    weather: 'none',
    splash: 'assets/art/splash_iglesia.svg',
    splashKicker: 'Capítulo 3 — Los sueños se intensifican',
    splashQuote: '“A veces, Dios elige a los que dudan… para que la fe sea fuego que nace de dentro.”',
    width: 18,
    height: 14,
    palette: { ground: '#8c7a64', road: '#b6a58e', wall: '#6e5240', roof: '#4d372a', tree: '#3b5c3d', water: '#3f768a' },
    encounters: [],
    encounterRate: 0,
    build() {
      const g = makeGrid(this.width, this.height, 'F');
      borderGrid(g, 'W');
      fillRect(g, 8, 1, 2, 12, '#');
      // Pews
      fillRect(g, 3, 5, 3, 1, 'C'); fillRect(g, 12, 5, 3, 1, 'C');
      fillRect(g, 3, 8, 3, 1, 'C'); fillRect(g, 12, 8, 3, 1, 'C');
      fillRect(g, 3, 11, 3, 1, 'C'); fillRect(g, 12, 11, 3, 1, 'C');
      g[7][17] = 'P'; // East -> Mella
      g[1][8] = 'P'; g[1][9] = 'P'; // North -> Casa Abandonada
      return g;
    },
    portals: [
      { x: 17, y: 7, to: 'mella', tx: 2, ty: 8, label: 'Parada Mella' },
      { x: 8, y: 1, to: 'casa', tx: 9, ty: 12, label: 'Casa Abandonada' },
      { x: 9, y: 1, to: 'casa', tx: 9, ty: 12, label: 'Casa Abandonada' },
    ],
    npcs: [
      { id: 'jonas_npc', name: 'Jonás', x: 9, y: 3, color: '#8f7d6a', label: 'Hablar con Jonás', dialogue: 'jonas_iglesia', action: 'meet_jonas' },
      { id: 'vitral', name: 'Sello Antiguo (*)', x: 3, y: 2, color: '#f2be63', label: 'Descansar y orar', action: 'rest_heal', asterisk: 'jonas', isSpark: true },
    ],
  },

  casa: {
    id: 'casa',
    name: 'Casa Abandonada de los Siete',
    theme: 'sacred',
    atmosphere: 'zone-night',
    weather: 'none',
    splash: 'assets/art/splash_sellos.jpg',
    splashKicker: 'Capítulo 4 — El despertar',
    splashQuote: '“No era una iglesia ni un refugio. Era un campo de guerra espiritual.”',
    width: 19,
    height: 14,
    palette: { ground: '#4a4642', road: '#635c54', wall: '#3e3a38', roof: '#2a2625', tree: '#2f3d33', water: '#3f768a' },
    encounters: ['espiral_negra', 'sombra_menor'],
    encounterRate: 0.03,
    build() {
      const g = makeGrid(this.width, this.height, 'F');
      borderGrid(g, 'W');
      // Broken dark blankets & clutter
      g[3][3] = 'R'; g[4][14] = 'R'; g[9][4] = 'R'; g[9][14] = 'R';
      g[13][9] = 'P';
      return g;
    },
    portals: [
      { x: 9, y: 13, to: 'iglesia', tx: 8, ty: 2, label: 'Iglesia de Barrio' },
    ],
    npcs: [
      { id: 'anciana_npc', name: 'Anciana', x: 6, y: 5, color: '#c4b8b0', label: 'Reunión de los Siete', dialogue: 'casa_siete', action: 'fight_jinetes' },
      { id: 'embarazada_npc', name: 'Mujer Embarazada', x: 12, y: 5, color: '#a87d7a', label: 'Hablar sobre la espiral', action: 'asterisk_only', asterisk: 'marca' },
      { id: 'joven_npc', name: 'Joven Cruces Rotas', x: 14, y: 8, color: '#6b4844', label: 'Examinar grafitis', action: 'asterisk_only', asterisk: 'siete' },
    ],
  },

  caos: {
    id: 'caos',
    name: 'Distrito del Caos & Chip Babel',
    theme: 'babel',
    atmosphere: 'zone-babel',
    weather: 'digital',
    splash: 'assets/art/splash_babel.jpg',
    splashKicker: 'Acto V — El Arrebato Digital',
    splashQuote: '“144,000 personas desaparecieron dejando solo su ropa.”',
    width: 22,
    height: 16,
    palette: { ground: '#39414a', road: '#2b323a', wall: '#2f4554', roof: '#1e2c36', tree: '#2f3d42', water: '#2c5468' },
    encounters: ['banda_caos', 'dron_babel'],
    encounterRate: 0.045,
    build() {
      const g = makeGrid(this.width, this.height, '.');
      borderGrid(g, 'W');
      fillRect(g, 1, 7, 20, 3, '#');
      fillRect(g, 10, 1, 2, 14, '#');
      // Empty clothes piles (Arrebato Digital)
      g[4][4] = 'R'; g[5][15] = 'R'; g[12][6] = 'R'; g[11][17] = 'R';
      fillRect(g, 3, 2, 4, 2, 'W');
      fillRect(g, 14, 2, 5, 2, 'W');
      g[1][10] = 'P'; // North -> Mella
      g[14][10] = 'P'; g[14][11] = 'P'; // South -> Ciudad de Cristal
      return g;
    },
    portals: [
      { x: 10, y: 1, to: 'mella', tx: 10, ty: 13, label: 'Parada Mella' },
      { x: 10, y: 14, to: 'cristal', tx: 10, ty: 2, label: 'Ciudad de Cristal' },
      { x: 11, y: 14, to: 'cristal', tx: 10, ty: 2, label: 'Ciudad de Cristal' },
    ],
    npcs: [
      { id: 'ropas_144', name: 'Ropas Vacías (*)', x: 4, y: 5, color: '#f2be63', label: 'Examinar el Arrebato', dialogue: 'arrebato_entrada', action: 'see_rapture', isSpark: true },
      { id: 'daniel_npc', name: 'Daniel', x: 16, y: 7, color: '#45615c', label: 'Reclutar a Daniel', dialogue: 'daniel_encuentro', action: 'meet_daniel' },
      { id: 'operador_npc', name: 'Puesto Chip Babel', x: 10, y: 12, color: '#5ce1e6', label: 'Enfrentar Operador Babel', action: 'fight_operador' },
    ],
  },

  cristal: {
    id: 'cristal',
    name: 'Ciudad de Cristal de Dimitri',
    theme: 'babel',
    atmosphere: 'zone-babel',
    weather: 'digital',
    splash: 'assets/art/splash_babel.jpg',
    splashKicker: 'Acto VI — El Magnicidio',
    splashQuote: '“Desde su ciudad de cristal en el desierto, Dimitri controlaba la post-verdad.”',
    width: 20,
    height: 15,
    palette: { ground: '#4a6475', road: '#2c3d4a', wall: '#6d9cb5', roof: '#3d6378', tree: '#406070', water: '#2c5468' },
    encounters: ['dron_babel', 'banda_caos'],
    encounterRate: 0.04,
    build() {
      const g = makeGrid(this.width, this.height, 'G');
      borderGrid(g, 'W');
      fillRect(g, 8, 1, 4, 13, '#');
      fillRect(g, 3, 5, 3, 3, 'W');
      fillRect(g, 14, 5, 3, 3, 'W');
      g[1][10] = 'P';
      g[13][10] = 'P';
      return g;
    },
    portals: [
      { x: 10, y: 1, to: 'caos', tx: 10, ty: 13, label: 'Distrito del Caos' },
      { x: 10, y: 13, to: 'desierto', tx: 10, ty: 2, label: 'El Desierto' },
    ],
    npcs: [
      { id: 'dimitri_npc', name: 'Dimitri Candelop', x: 10, y: 9, color: '#5ce1e6', label: 'Confrontar a Dimitri', dialogue: 'dimitri_discurso', action: 'fight_dimitri' },
      { id: 'terminal_babel', name: 'Terminal Babel', x: 4, y: 9, color: '#f2be63', label: 'Restaurar fuerzas', action: 'rest_heal', asterisk: 'chip_babel', isSpark: true },
    ],
  },

  desierto: {
    id: 'desierto',
    name: 'Desierto de Dunas y Ojos',
    theme: 'desert',
    atmosphere: 'zone-desert',
    weather: 'desert',
    splash: 'assets/art/splash_desierto.svg',
    splashKicker: 'Acto VII — La Espera Final',
    splashQuote: '“Dunas sin fin, llenas de ojos abiertos que no parpadeaban…”',
    width: 22,
    height: 16,
    palette: { ground: '#c89d60', road: '#a67b45', wall: '#785a3c', roof: '#5a4128', tree: '#876d44', water: '#3f768a' },
    encounters: ['espiral_negra', 'dron_babel'],
    encounterRate: 0.035,
    build() {
      const g = makeGrid(this.width, this.height, 'S');
      borderGrid(g, 'W');
      fillRect(g, 9, 1, 4, 14, '#');
      // Refuge cave stone walls
      fillRect(g, 4, 8, 5, 4, 'F');
      g[8][4] = 'W'; g[8][5] = 'W'; g[8][7] = 'W'; g[8][8] = 'W';
      g[1][10] = 'P';
      return g;
    },
    portals: [
      { x: 10, y: 1, to: 'cristal', tx: 10, ty: 12, label: 'Ciudad de Cristal' },
    ],
    npcs: [
      { id: 'elias_moises', name: 'Visión Jerusalén', x: 16, y: 5, color: '#f2be63', label: 'Elías y Moisés', dialogue: 'elias_moises_vision', action: 'see_prophets', isSpark: true },
      { id: 'refugio_nino', name: 'Cuna en el Desierto', x: 6, y: 10, color: '#f7d894', label: 'Proteger al único niño', dialogue: 'unico_nino_escena', action: 'fight_bestia', isSpark: true },
      { id: 'fogata', name: 'Fogata del Refugio', x: 10, y: 11, color: '#e68c44', label: 'Orar y recuperar salud', action: 'rest_heal', isSpark: true },
    ],
  },
};

function makeGrid(w, h, fill) {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}

function borderGrid(g, tile) {
  const h = g.length, w = g[0].length;
  for (let x = 0; x < w; x++) { g[0][x] = tile; g[h - 1][x] = tile; }
  for (let y = 0; y < h; y++) { g[y][0] = tile; g[y][w - 1] = tile; }
}

function fillRect(g, x, y, w, h, tile) {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      if (g[j] && g[j][i] !== undefined) g[j][i] = tile;
    }
  }
}

window.WORLD_MAPS = WORLD_MAPS;
