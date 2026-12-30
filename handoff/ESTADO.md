# Llavisé: estado a 30 de diciembre de 2026, de madrugada

Para quien siga este trabajo, sea quien sea. Lo de siempre está en `HANDOFF.md`; esto es dónde estamos hoy.

## Qué hay puesto

| Dónde | Commit | Versión |
| --- | --- | --- |
| Los dos ordenadores (`Apps\Llavise\Llavise.exe`) | `6d02bb1e` | la 1.7 más los dos capítulos nuevos, la historia repasada y todas las caras con nombre; en el sobremesa también la anterior |
| Móvil (la app la ofrece) | la 1.7 | número 8; la siguiente será la 1.8, número 9 |
| Artefacto para el móvil | uno viejo | cinco capítulos |

Una versión nueva llega al móvil solo cuando el jugador lo dice.

**Probado (`6d02bb1e`):** los 18 capítulos con el jugador de prueba, en baja con toque, y los dos finales de ch12, sin errores ni
saltos. En alta, los 18 con el árbol de una hora antes (las mismas escenas, sin las últimas 32 cabezas). La historia se leyó entera y se
retocaron unas ochenta frases para que un capítulo no contradiga a otro; compila y se recorren sus 579 nudos.

**Ojo con las fotos de gente en baja:** `tests/people.html?q=low` NO usa la simplificación del móvil (`js/pocos.js`, que se llama desde
`js/turnos.js`). Solo el juego enseña a la gente como la dibuja un teléfono. La capa corta de Ortiz tenía un hueco que esas fotos no enseñaban.

**Sin probar:** un móvil de verdad, la calidad ultra, el programa de Windows a mano, y los dos capítulos nuevos con las manos. La
música está medida; de oído, solo el jugador.

## Regla que costó cara

Lo que se VE y lo que PARA a la gente sale de la misma pieza. Un estanque, un foso o un arriate lleva su propio fondo; una fuente
es un anillo; el agua redonda va en borde redondo; ninguna pared invisible sin algo dibujado; ningún final de calle desde el que
se vea el vacío. Lo miran, en `llavise/tools`: `suelos.mjs`, `vacios.mjs`, `aguas.mjs` y `sonido.mjs` (y `bultos.mjs` y
`laminas.mjs`, que llegan con `llavise-arreglos`). Las páginas que miden llevan `lote=0`: los lotes solo dibujan lo que ve la cámara.

## Al juntar

1. Mezclar en `llavise-junta`, hornear los sólidos si cambió la forma de algo (`tools/solid.mjs --low` y `--high`).
2. `bash tools/hornea.sh 8891` si cambiaron cabezas, manos, ropa o texturas: sin eso el móvil carga más despacio.
3. El jugador de prueba por todos los capítulos, y mirar fotos de la gente.
4. Pasar a la rama buena, subir, esperar la construcción e instalar en los dos.

## A medias, cada cosa en su rama

| Rama | Qué | Falta |
| --- | --- | --- |
| `llavise-molde` | rama donde se junta todo; las telas y caras de Pixal3D (`llavise/tools/molde/LEEME.md`) | la gente que cosan modista y costura |
| `llavise-mallas` | la memoria en alta: las imágenes comprimidas también en el ordenador (BC7, `de03a769`): el Jueves de 6,8 a 4,8 GB | comparar fotos y pasar los bots; no juntar hasta que lo diga |
| `llavise-modista` | la calle de hoy (ch01, ch02, ch12, ch12b): vaqueros, chinos, camisa, jersey, chaqueta | en ello |
| `llavise-costura` | la camisa de lino (doña María de Padilla, los cinco de Elcano, Rodrigo), delantales, abrigo del viajero y capa de hule | patrones hechos, sin coser |
| `llavise-caras` | sienes de Murillo, el marqués y don Juan; las caras que hablan, de cerca | en ello |
| `llavise-criaturas` | Lagarto y Giganta, dentro; Mateo, Cabeza del Rey, Susona y Cuélebre con Pixal3D; la paloma nueva en la Giganta (`d67e2f6e`) | bots |
| `llavise-piezas` | quinta hoja de objetos (carreta, hamaca, hato, maleta, bolsa, cojín, vela, carrete, tambor: `bc6bda10`, `05d91fb1`) | radio, paloma y patas de cama; bots de ch09, ch11 y ch12 |
| `llavise-objetos` | segunda tanda de objetos con Sculta | `f27496fb` a medias: no juntar |
| `llavise-sastre` | la capa del Inquisidor | `922521a2`: no juntar todavía |

El programa de coser de ZOZO se probó para las capas largas y no mejora a `cose.py` (sus pruebas, en la rama `llavise-sastre`).

## Después

1. Trajes a medida para quien tiene cara propia y va con traje de vecino elegido para su época (`HOOKS_B.md`, ch10b y ch10c).
2. Que `maese` deje el banco cuando `cae` en ch12. Los que duermen en el campo de ch05b (`js/muralla.js`, `tendidos`) son figuras sin
   cara: bien de lejos, mal si la cámara baja a la arena.
3. Números de las casas y puerta 12 frente a «la del cinco».
4. **Lo último: el bar Pecata Mundi** (`llavise/tools/pecata/modelos.py` son las primeras esculturas).

## Cómo se prueba

En el sobremesa va tres o cuatro veces más rápido que en el portátil. Herramientas en `C:\Users\javic\Apps\llavise-tools`. Toda
página, Blender o simulación se arranca con `turno.sh <GB> <orden>`: espera a que haya memoria. Nunca una ventana a la vista ni
un puntero atrapado.
