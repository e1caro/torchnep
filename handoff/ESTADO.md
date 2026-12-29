# Llavisé: estado a 28 de diciembre de 2026, 14:00

Para quien siga este trabajo, sea quien sea. Lo de siempre está en `HANDOFF.md`; esto es dónde estamos hoy.

## Dentro del juego y probado (rama `claude/focused-clarke-xgt3h2`)

Los 14 capítulos (ch01, ch02, ch03, ch03b, ch04 a ch12, ch12b) los pasa el jugador de prueba de principio a fin en el
sobremesa, sin errores y sin saltos. Dentro van: la historia nueva entera, la Alameda jugable (ch03b), los cuerpos
esculpidos, los materiales nuevos, el Patio San Eligio, La Campanilla, Cerrito Blanco, las dos peñas, los encuentros de
ch02, ch03 y ch04, y los menús nuevos. El programa de Windows abre a pantalla completa (F11 para quitarla).

Sin probar: un teléfono de verdad.

## A medias, cada cosa en su rama (guardada y subida, NO mezclada)

| Rama | Qué | Falta |
| --- | --- | --- |
| `llavise-tiendas` | cinco sitios más donde comprar | probarlos juntos; La Granada tiene una pared tras la ventana |
| `llavise-encuentros` | encuentros de ch05 a ch12 | `handoff/story/HOOKS_B.md` |
| `llavise-caridad` | ch08b, La Caridad | montar el capítulo y jugarlo |
| `llavise-macarena` | ch05b, Extramuros | montar el capítulo y jugarlo |
| `llavise-monipodio` | ch10b, el patio de Monipodio | montar el capítulo y jugarlo |
| `llavise-estacion` | ch10c, la estación de Plaza de Armas | montar el capítulo y jugarlo |
| `llavise-alameda` | que te pillen, desvío a los leones, partidas viejas | probarlo con teclas de verdad |
| `llavise-arreglos` | fallos sueltos, cámaras y rendimiento | lista en `handoff/arreglos` |

El texto de los cuatro capítulos nuevos ya está escrito (`llavise/story/*.ink`). Cada uno se añade en
`js/chapters/index.js`, `js/codex.js` y `js/emblems.js`; el número que se ve sale del puesto en la lista.

## Después

1. Los cuerpos que faltan: la abuela (la más importante), Monipodio, Carmen y los de `HOOKS_B.md`.
2. Leer todos los capítulos seguidos; que `maese` deje el banco cuando `cae` en ch12; que `extramuros == "torno"` tenga pago.
3. Créditos nuevos en `js/chapters/ch12b.js`.
4. Números de las casas y puerta 12 frente a «la del cinco».
5. **Lo último: el bar Pecata Mundi** (`llavise/tools/pecata/modelos.py` son las primeras esculturas).

## Cómo se prueba

En el sobremesa va tres o cuatro veces más rápido que en el portátil. Herramientas en `C:\Users\javic\Apps\llavise-tools`
(`BRIEF.md` lo explica). Una prueba no debe coger nunca el ratón de quien está delante: `lock()` en `js/player.js` no hace
nada si la página la lleva una máquina.
