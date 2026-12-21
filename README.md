# Revelación: Un Apocalipsis Dominicano — RPG

Juego RPG de mundo abierto con exploración *top-down* estilo Pokémon, diálogos de novela visual con estética *pixel art* en acuarela, combates por turnos contra jefes, banda sonora procedural, sistema de logros, controles táctiles para móvil y **Asteriscos de la Historia** (*lore*, notas culturales dominicanas, *easter eggs* y notas del autor).

> Basado 100 % en el borrador original **«Revelación»** de **Luis Soto** (incluyendo el texto íntegro de los capítulos 1–4, notas del autor y el resumen argumental de la trama de Dimitri Candelop, el Chip Babel, el Arrebato Digital, la Gran Tribulación y la Espera Final).

## Características

- **Mundo abierto interconectado (8 zonas):**
  1. **Parada Mella & Avenida Charles** (guaguas, doñas vendiendo empanadas, colmado, niños yendo al *play*).
  2. **Universidad & Aula de Historia** (clases sobre Cristóbal Colón y los taínos).
  3. **Barrio y Habitación de Laura** (abanico, bombillo amarillento, espejo del ángel sin rostro).
  4. **Pequeña Iglesia de Barrio** (encuentro con Jonás).
  5. **Casa Abandonada de los Siete** (los siete soñadores, la anciana con cataratas, el joven de las cruces rotas, la mujer embarazada).
  6. **Distrito del Caos & Chip Babel** (desaparición de las 144,000 personas, *deepfakes*, bandas criminales y refugio de Daniel).
  7. **Ciudad de Cristal de Dimitri** (torre de la IA Babel y plaza del magnicidio).
  8. **El Desierto de Dunas y Ojos** (dunas infinitas, visión de Elías y Moisés en Jerusalén, el único niño del mundo y la Espera Final).
- **Novela visual en pixel art acuarela:** retratos ilustrados y tipografía legible con texto progresivo, decisiones que afectan tus estadísticas de Fe/Curiosidad/Resistencia, historial de diálogos y botones *Auto* / *Saltar*.
- **Sistema RPG profundo (7 actos + jefes + post-game):**
  - Grupo de hasta 4 personajes: **Laura** (*Grieta de Fuego* inmune al hackeo de Babel), **Samuel**, **Jonás** y **Daniel** (*Tiro Certero*).
  - 7 jefes principales con mecánicas únicas (incluyendo la resurrección al tercer día de **Dimitri Candelop — La Bestia de Un Solo Ojo**).
  - Nivelación, habilidades, objetos culturales (Empanadas de la Doña, Café Dominicano, Agua del Play, Sello Antiguo, etc.), misiones secundarias y modo post-game *Visión de los Siete Sellos*.
- **Asteriscos de la Historia (18 notas / *easter eggs*):** accesibles directamente con el botón `*` dentro de los diálogos y explorando el mapa (culturalismos dominicanos, paralelismos bíblicos y notas del autor Luis Soto y Nini).
- **22 Logros desbloqueables** con notificaciones emergentes y guardado persistente.
- **Pantallas dinámicas de transición (*splash art*)** al cambiar de zona o capítulo.
- **Banda sonora original procedural (Web Audio API):** 6 temas musicales adaptativos y efectos de sonido sin archivos externos pesados.
- **Optimizado para móvil:** cruceta táctil virtual, botones `A` / `B` / `Menú`, respuesta visual háptica y soporte completo para teclado (`WASD`/Flechas, `Enter`/`Espacio`/`Z`, `X`/`Esc`, `M`).
- **Guardado automático + 3 ranuras manuales + exportar/importar JSON.**

## Cómo jugar localmente o en GitHub Pages

No requiere compilación ni dependencias externas.

### Opción 1: Servidor local rápido
```bash
python3 -m http.server 8000
```
Luego abre `http://localhost:8000` en tu navegador o teléfono (en la misma red).

### Opción 2: GitHub Pages
1. Sube esta carpeta a tu repositorio de GitHub.
2. Ve a **Settings → Pages**.
3. Selecciona la rama principal y la carpeta raíz (`/`).
4. Abre la URL generada desde tu móvil o PC.

## Créditos

- **Obra original, guion e historia:** Luis Soto (agradecimiento especial a Nini).
- **Adaptación interactiva, diseño de RPG, motor canvas y banda sonora procedural:** creada fielmente a partir del material original *Revelación*.
