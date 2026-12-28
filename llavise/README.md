# Llavisé

Un juego de sigilo y cerraduras en tercera persona, en una Sevilla que tiene otra debajo.

Espe es cerrajera de guardia. Una noche de agosto, en el Barrio de Santa Cruz, abre una puerta que no está en el
plano, y desde entonces Sevilla no la ve: su casa no la conoce, su madre no la reconoce por teléfono. Debajo de la
ciudad hay otra, hecha de todos los siglos que Sevilla ha ido tapando, donde siempre es la víspera y donde abrir
está perseguido. Allí manda el Santo Oficio, que hace de policía con sus sotanas coloradas, sus roperas y sus
faroles fríos; allí toca Maese Pérez un órgano que no se calla; y en la calle Sierpes vive un Cuélebre asturiano
que concede deseos y se muere de calor. El juego está en andaluz.

Tres actos, doce capítulos, diez barrios. El guion entero está en `STORY.md`; cómo está hecho, en `ENGINE.md` y
`DESIGN.md`.

## Jugar

En un navegador con WebGL 2 (Chrome, Edge, Firefox o Safari recientes), sirviendo esta carpeta:

```
python3 -m http.server 8000      # y abre http://localhost:8000/
```

No hay que compilar nada ni hace falta conexión: las bibliotecas van dentro, en `vendor/`. En Windows hay además un
programa aparte, `Llavise.exe`, que se explica en `../desktop-llavise/README.md`.

| | Teclado y ratón | Móvil |
| --- | --- | --- |
| Moverse | `W` `A` `S` `D` o flechas | palanca izquierda |
| Mirar | ratón | arrastrar a la derecha |
| Correr / andar despacio | `Mayús` / `C` | botón |
| Saltar | `Espacio` | botón |
| Usar, hablar, abrir | `E` o `Intro` | botón |
| Tirar una naranja | `F` | botón |
| Candil | `Q` | botón |
| Silbar | `R` | botón |
| Diario | `Tab` | botón |
| Pausa y ajustes | `Esc` o `P` | botón |

También se puede jugar con mando.

En **Ajustes** están la calidad gráfica, el brillo, el volumen y la sensibilidad. La partida se guarda sola en el
navegador, en cada punto de control.

## Con qué está hecho

Sin motor comercial ni paso de compilación: módulos de JavaScript y estas bibliotecas, todas dentro de `vendor/`
con su licencia.

| Para qué | Biblioteca | Licencia |
| --- | --- | --- |
| Dibujo en 3D | [three.js](https://github.com/mrdoob/three.js) r180 | MIT |
| Física y colisiones | [Jolt Physics](https://github.com/jrouwe/JoltPhysics.js) (WebAssembly) | MIT |
| Caminos de los personajes y multitudes | [Recast Navigation](https://github.com/isaac-mason/recast-navigation-js) (WebAssembly) | MIT |
| Efectos de partículas | [Effekseer](https://github.com/effekseer/EffekseerForWebGL) (WebAssembly) | MIT |
| Imagen: bloom, niebla, color, grano | [postprocessing](https://github.com/pmndrs/postprocessing) | Zlib |
| Oclusión ambiental | [N8AO](https://github.com/N8python/n8ao) | CC0 |
| Música y sonido, todo sintetizado | [Tone.js](https://github.com/Tonejs/Tone.js) | MIT |
| Cómo ven, oyen y persiguen los guardias | [Yuka](https://github.com/Mugen87/yuka) | MIT |
| Diálogos y decisiones | [inkjs](https://github.com/y-lohse/inkjs) (el lenguaje ink de inkle) | MIT |
| Palanca táctil | [nipplejs](https://github.com/yoannmoinet/nipplejs) | MIT |
| Transiciones | [tween.js](https://github.com/tweenjs/tween.js) | MIT |
| Las personas: cuerpos, caras, esqueletos y movimientos | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), muy retocados (`assets/people/LICENSES.md`) | MIT |
| Descompresión de modelos | [meshoptimizer](https://github.com/zeux/meshoptimizer) | MIT |

De la lista de la que salió el encargo, Jolt, Recast y Effekseer están dentro. **Terrain3D** y **Voxel Tools** no:
son extensiones del motor Godot y no existen para el navegador.

Todo lo demás está hecho en código para este juego: los monumentos y las calles (`js/monu.js`, `js/monu2.js`,
`js/kit.js`, `js/districts/`), los materiales (`js/mats.js`), los que no son personas (`js/chars.js`), la ropa y
los trastos de cada personaje (`js/people.js`), la música y los ruidos (`js/audio.js`).

## Lo que no es

- No hay voces grabadas. Los personajes hablan por escrito, con un soniquete sintetizado para cada uno.
- No es fotorrealista. Las personas son modelos con esqueleto y caras de verdad, pero esto corre en un navegador
  y está lejos de una superproducción.
- Los monumentos están hechos a mano y de memoria: se parecen a Sevilla, no la miden.

## Carpetas

```
index.html      la página
js/             el motor (core, gfx, world, phys, nav, player, actors, game, ui, audio, story, fx)
js/chapters/    un fichero por capítulo
js/districts/   un fichero por barrio
story/          los diálogos, en ink (.ink) y compilados (.json): node tools/build_story.mjs
assets/people/  cuerpos, cabezas y movimientos
vendor/         las bibliotecas
tests/          páginas de taller: personajes, monumentos, materiales, sonido
```

Para probar un capítulo sin jugarlo, el juego trae un jugador de pruebas: `index.html?bot=ch03` lo recorre solo y
deja el resultado en `window.__report`; `?ch=ch03&beat=nombre` empieza en un punto concreto.
