# Llavisé para Android

El juego entero (`../llavise`) dentro de una app: siempre tumbado, a pantalla completa y sin conexión. Android 8 o más, con WebGL 2.
La página es la misma que en el ordenador; lo propio del móvil está aquí y en `../llavise/js/fono.js` (márgenes, botón Atrás, versiones nuevas).

## Lo que cambia en un móvil

- Cada capítulo trae solo a su gente (`js/reparto.js`, hecho por `tools/reparto.mjs`: pasarlo al cambiar quién sale en un capítulo).
- La escena se dibuja con menos puntos que la pantalla y se amplía siguiendo los bordes (`js/nitido.js`): se ve casi como a tamaño completo.
- Calidad media en los móviles de gama alta y baja en los demás; si va lento, baja sola y se acuerda. En Ajustes se elige otra.

## Hacer la app

```
python android-llavise/build.py app 1 1.0        # device-out/Llavise-1.0.apk, con el juego del último commit
```

Pesa unos 176 MB, demasiado para mandarla a un móvil por algunos sitios. Con `--ligera` sale un instalador pequeño (`instalador/index.html`) que se baja el juego de GitHub al abrirse, por el mismo camino que una versión nueva:

```
python android-llavise/build.py app 0 1.0 --ligera     # device-out/Llavise-1.0-instalador.apk
```

Va firmada con la clave de este ordenador (`~/.android/debug.keystore`). Con otra clave el móvil no acepta ni la app ni sus versiones: guardar copia.

## Sacar una versión nueva

La app mira al abrirse `publicado/version.json` de esta rama en GitHub. Si el número es mayor, pregunta, y baja solo los ficheros que han cambiado.

1. Commit de los cambios del juego y `git push`.
2. `python android-llavise/build.py version 2 1.1 "Lo que trae, en andaluz y en una frase."` (el número sube de uno en uno).
3. Commit de `publicado/` y `git push`. Desde ese momento la ofrecen todos los móviles que tengan la app (GitHub tarda hasta cinco minutos).

Solo hay que hacer e instalar una app nueva si cambia la parte de Java: entonces se sube `SHELL` en `build.py`.
La lista va firmada y cada fichero se comprueba. Una versión que falla tres veces al arrancar se tira y vuelve la de dentro de la app.

## Probarlo

`build.py app 1 1.0 --prueba` hace una app que se deja conducir desde el ordenador (`am start … --es prueba 'ch=ch03&beat=paqui'`).
