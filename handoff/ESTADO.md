# Llavisé: estado a 29 de diciembre de 2026, 02:30

Para quien siga este trabajo, sea quien sea. Lo de siempre está en `HANDOFF.md`; esto es dónde estamos hoy.

## Qué hay puesto

| Dónde | Commit | Versión |
| --- | --- | --- |
| Los dos ordenadores (`Apps\Llavise\Llavise.exe`) | `338e2d22` | la última, y en el sobremesa también la anterior |
| Móvil (la app la ofrece) | `0697563e` | 1.3, número 4 |
| Artefacto para el móvil | uno viejo | cinco capítulos |

Una versión nueva llega al móvil solo cuando el jugador lo dice.

**Probado:** los 12 capítulos, ch03b, ch05b y ch12b con el jugador de prueba en alta y media, y ch01, ch03 y ch10 con los archivos del
móvil: sin errores y sin saltos. La 1.3, en el Android emulado: pasar de la 1.0 a la 1.2 y a la 1.3 tocando, y empezar partida.

**Sin probar:** un móvil de verdad, la calidad ultra, y el programa de Windows a mano. Nadie ha escuchado los sonidos de oído.

## Regla que costó cara

Lo que se VE y lo que PARA a la gente sale de la misma pieza. Un estanque, un foso o un arriate lleva su propio fondo; una fuente
es un anillo; el agua redonda va en borde redondo; ninguna pared invisible sin algo dibujado; ningún final de calle desde el que
se vea el vacío. Lo miran, en `llavise/tools`: `suelos.mjs`, `vacios.mjs`, `aguas.mjs` y `sonido.mjs` (y `bultos.mjs` y
`laminas.mjs`, que llegan con `llavise-arreglos`). Las páginas que miden llevan `lote=0`: los lotes solo dibujan lo que ve la cámara.

## Al juntar

1. Mezclar en `llavise-junta`, hornear los sólidos si cambió la forma de algo (`tools/solid.mjs --low` y `--high`).
2. `bash tools/hornea.sh` si cambiaron cabezas, manos, ropa o texturas: sin eso el móvil carga más despacio.
3. El jugador de prueba por todos los capítulos, y mirar fotos de la gente.
4. Pasar a la rama buena, subir, esperar la construcción e instalar en los dos.

## A medias, cada cosa en su rama

| Rama | Qué | Falta |
| --- | --- | --- |
| `llavise-arreglos` | cajas grandes, paredes invisibles, láminas que se salen | los robots |
| `llavise-tiendas` | cerrar los huecos por los que se ve el vacío | casi todos los capítulos |
| `llavise-objetos` | objetos con Sculta, el cuarto de la Susona | sólidos y robots |
| `llavise-cuerpos` | la ropa cosida puesta en cada persona | los hábitos, el sereno en móvil |
| `llavise-sastre` | la ropa de Espe, el armiño del Inquisidor | la chaqueta primero |
| `llavise-costura`, `llavise-modista` | Madeja, tejedores, La Vieja, el Candao, La Seño, El Chiflo | coser |
| `llavise-caras`, `llavise-barbas`, `llavise-manos` | las 30 caras de la calle, pelos, tono de las manos | hornear |
| `llavise-piel` | el pelo sin brillo de plástico | todo |
| `llavise-ligero`, `llavise-mallas` | menos trabajo por imagen; Sierpes en media es lo más pesado del móvil | un fallo de lotes |
| `llavise-caridad` | ch08b, La Caridad: se juega entero en baja | cuadros, sólidos, costuras con ch08 y ch09 |
| `llavise-monipodio` | ch10b, el patio de Monipodio | montar el capítulo y jugarlo |
| `llavise-estacion` | ch10c, la estación de Plaza de Armas | montar el capítulo y jugarlo |

El programa de coser de ZOZO se probó para las capas largas y no mejora a `cose.py` (sus pruebas, en la rama `llavise-sastre`).

## Después

1. Los cuerpos que faltan: la abuela (la más importante), Monipodio, Carmen y los de `HOOKS_B.md`.
2. Leer todos los capítulos seguidos; que `maese` deje el banco cuando `cae` en ch12; que `extramuros == "torno"` tenga pago.
3. Números de las casas y puerta 12 frente a «la del cinco».
4. **Lo último: el bar Pecata Mundi** (`llavise/tools/pecata/modelos.py` son las primeras esculturas).

## Cómo se prueba

En el sobremesa va tres o cuatro veces más rápido que en el portátil. Herramientas en `C:\Users\javic\Apps\llavise-tools`. Toda
página, Blender o simulación se arranca con `turno.sh <GB> <orden>`: espera a que haya memoria. Nunca una ventana a la vista ni
un puntero atrapado.
