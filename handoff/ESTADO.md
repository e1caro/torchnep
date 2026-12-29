# Llavisé: estado a 29 de diciembre de 2026, 12:30

Para quien siga este trabajo, sea quien sea. Lo de siempre está en `HANDOFF.md`; esto es dónde estamos hoy.

## Qué hay puesto

| Dónde | Commit | Versión |
| --- | --- | --- |
| Los dos ordenadores (`Apps\Llavise\Llavise.exe`) | `71061c12` | la misma que la 1.6, y en el sobremesa también la anterior |
| Móvil (la app la ofrece) | `71061c12` | 1.6, número 7 |
| Artefacto para el móvil | uno viejo | cinco capítulos |

Una versión nueva llega al móvil solo cuando el jugador lo dice.

**Probado (1.6):** los 16 capítulos con los archivos del móvil y con toque, y los 16 en alta (parte de ellos justo antes de entrar las
30 caras de la calle), sin errores ni saltos; los 16 con el sonido puesto, cada tema en su sitio; en el Android emulado, pasar de la 1.4 a
la 1.6 tocando, con la partida guardada y la música sonando antes de tocar la pantalla.

**Sin probar:** un móvil de verdad, la calidad ultra, y el programa de Windows a mano. La música está medida; de oído, solo el jugador.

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
| `llavise-ligero` | menos trabajo por imagen | se junta `b786624a`; sigue con Sierpes en media |
| `llavise-objetos` | objetos con Sculta | se junta `487519aa`; sigue con la segunda tanda |
| `llavise-cuerpos` | mangas anchas, capas, coste de la tela en el móvil | mangas de Madeja lo primero |
| `llavise-costura` | Madeja en cuatro capas y el logo de la Expo | esperar a cuerpos, robots, foto y vídeo |
| `llavise-modista` | El Chiflo y los siguientes | esperar a costura |
| `llavise-sastre` | la capa del Inquisidor, la capucha | mirarla con la luz del juego |
| `llavise-caras` | la abuela y los cinco de La Caridad | empezar |
| `llavise-barbas`, `llavise-manos`, `llavise-piel`, `llavise-mallas` | pelos, manos, brillo de la piel | parados |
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
