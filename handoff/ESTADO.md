# Llavisé: estado a 30 de diciembre de 2026, de madrugada

Para quien siga este trabajo, sea quien sea. Lo de siempre está en `HANDOFF.md`; esto es dónde estamos hoy.

## Qué hay puesto

| Dónde | Commit | Versión |
| --- | --- | --- |
| Los dos ordenadores (`Apps\Llavise\Llavise.exe`) | `866b7833` | la 1.7 más los dos capítulos nuevos, y en el sobremesa también la anterior |
| Móvil (la app la ofrece) | la 1.7 | número 8; la siguiente será la 1.8, número 9 |
| Artefacto para el móvil | uno viejo | cinco capítulos |

Una versión nueva llega al móvil solo cuando el jugador lo dice.

**Probado (`866b7833`):** los 18 capítulos con el jugador de prueba, en baja con toque y en alta, sin errores ni saltos. Con la regla
nueva de cámara: la sigue siempre, siete tomas de 2.400 con algo cerca del objetivo (dos, a propósito), y quien habla está en el plano.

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
| `llavise-molde` | piel y telas nuevas con Pixal3D (`llavise/tools/molde/LEEME.md`) | las 61 personas pasan de noche por el sobremesa; `aplica.py` las mete; luego objetos |
| `llavise-mallas` | lo que se ve en el móvil, mirado desde muchas más cámaras | hornear los sitios; no juntar hasta que lo diga |
| `llavise-modista` | hábitos, Purificación, el Acomodador, Eusebio, Blanco White; luego Monipodio, Carmen, el taquillero y el jefe de estación | en ello |
| `llavise-costura` | diez vestidos cosidos para la gente de la calle | los dos primeros |
| `llavise-caras` | Murillo e Irving, y caras propias para ch10b y ch10c | en ello |
| `llavise-objetos` | segunda tanda de objetos con Sculta | `f27496fb` a medias: no juntar |
| `llavise-sastre` | la capa del Inquisidor | `922521a2`: no juntar todavía |

El programa de coser de ZOZO se probó para las capas largas y no mejora a `cose.py` (sus pruebas, en la rama `llavise-sastre`).

## Después

1. Los cuerpos que faltan: los de `HOOKS_B.md` y los personajes de ch10b y ch10c que aún llevan cuerpo de la calle.
2. Leer todos los capítulos seguidos; que `maese` deje el banco cuando `cae` en ch12; que `extramuros == "torno"` tenga pago.
3. Números de las casas y puerta 12 frente a «la del cinco».
4. **Lo último: el bar Pecata Mundi** (`llavise/tools/pecata/modelos.py` son las primeras esculturas).

## Cómo se prueba

En el sobremesa va tres o cuatro veces más rápido que en el portátil. Herramientas en `C:\Users\javic\Apps\llavise-tools`. Toda
página, Blender o simulación se arranca con `turno.sh <GB> <orden>`: espera a que haya memoria. Nunca una ventana a la vista ni
un puntero atrapado.
