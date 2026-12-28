# Prompt para seguir en una sesión local

Abre la app de Claude en el PC (pestaña Code), elige como carpeta el clon de `e1caro/torchnep` y pega uno de
estos dos textos. Uno por PC: así las dos sesiones no se pisan.

## PC con la mejor tarjeta gráfica: mundo y gráficos

```
Vas a continuar el juego «Llavisé» en este PC. Hasta ahora se hizo en una sesión en la nube sin tarjeta
gráfica; desde ahora se trabaja aquí, con gráfica de verdad.

1. Repositorio e1caro/torchnep, rama claude/focused-clarke-xgt3h2. Si esta carpeta no es un clon, clónalo.
   Después: git fetch origin claude/focused-clarke-xgt3h2, git checkout claude/focused-clarke-xgt3h2, git pull.
2. Lee entero handoff/HANDOFF.md (qué es el juego, todo lo que he pedido con mis palabras, las reglas y el
   estado de cada parte). Luego llavise/ENGINE.md y los STATUS.md de handoff/ que te tocan: map,
   districts-*, lock3d, lockreview, ui, anim y perf.
3. Arranca el juego (servidor estático dentro de llavise/, por ejemplo python -m http.server 8801) y ábrelo en
   un navegador que use la gráfica de este PC, en calidad alta. Juega diez minutos del capítulo 1 y enséñame
   capturas: nadie ha visto todavía este juego a velocidad real.
4. Este PC lleva el MUNDO: barrios sobre el plano real y barrios nuevos (la Alameda de Hércules primero),
   cerraduras en 3D, menús realistas, animación, memoria y rendimiento. En mi otro PC hay otra sesión con la
   historia, la música y las pruebas: haz git pull --rebase antes de cada push y no toques sus archivos
   (sección 6 de HANDOFF.md).
5. Trabaja en esa rama, con commits pequeños y sin pull request. Háblame en español. Dime siempre qué has
   probado de verdad y qué no.
```

## El otro PC: historia, música y pruebas

```
Vas a continuar el juego «Llavisé» en este PC. Hasta ahora se hizo en una sesión en la nube sin tarjeta
gráfica; desde ahora se trabaja aquí.

1. Repositorio e1caro/torchnep, rama claude/focused-clarke-xgt3h2. Si esta carpeta no es un clon, clónalo.
   Después: git fetch origin claude/focused-clarke-xgt3h2, git checkout claude/focused-clarke-xgt3h2, git pull.
2. Lee entero handoff/HANDOFF.md (qué es el juego, todo lo que he pedido con mis palabras, las reglas y el
   estado de cada parte). Luego llavise/STORY.md, llavise/ENGINE.md y los STATUS.md de handoff/story y
   handoff/music.
3. Arranca el juego (servidor estático dentro de llavise/, por ejemplo python -m http.server 8801), ábrelo en
   el navegador y juega el capítulo 1 con sonido. Pásame las pistas de música para que las escuche y dime
   cuáles suenan en cada escena: todavía no las ha oído nadie.
4. Este PC lleva las PALABRAS Y EL SONIDO: rehacer la historia para que sea propia y no se parezca a
   Neverwhere (mi lore: todas las ciudades tienen su ciudad de abajo, sus habitantes son los que arriba se
   dan por muertos y viajan de una a otra), más leyendas de Sevilla como Hércules en la Alameda, la historia
   más larga, la música ajustada a cada escena, los atascos que quedan abiertos y jugar los trece capítulos
   como una persona. Antes de reescribir en grande, enséñame el plan de la historia. En mi otro PC hay otra
   sesión con el mundo y los gráficos: haz git pull --rebase antes de cada push y no toques sus archivos
   (sección 6 de HANDOFF.md).
5. Trabaja en esa rama, con commits pequeños y sin pull request. Háblame en español. Dime siempre qué has
   probado de verdad y qué no.
```

## Si solo usas un PC

Pega el primero y cambia el punto 4 por: «Este PC lo lleva todo. Empieza por jugar y por enseñarme el plan de
la historia y la música; después sigue con el mundo».
