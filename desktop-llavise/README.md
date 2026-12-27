# Llavisé para Windows

Un solo programa, `Llavise.exe`, con el juego entero dentro (`../llavise`): la Sevilla de Abajo, los doce capítulos,
los modelos, la música y las bibliotecas. Funciona sin conexión: no lee ni manda nada por la red.

Es un fichero portátil para Windows 10 y 11; no hay que instalar nada. No está firmado, así que la primera vez
Windows SmartScreen dice «Windows protegió su PC»: pulsa **Más información** y luego **Ejecutar de todas formas**.
La ventana se dibuja con el componente WebView2 que traen Windows 11 y los Windows 10 al día (si falta, el programa
ofrece descargarlo). Hace falta una tarjeta gráfica con WebGL 2; con gráficos integrados, pon la calidad en *Media* o
*Baja* en **Ajustes**.

## Dónde se descarga

No hay publicación con instalador: el `.exe` lo construye GitHub Actions en cada cambio y lo deja adjunto a la
ejecución.

1. En GitHub, pestaña **Actions**, flujo **desktop-llavise**.
2. Abre la ejecución más reciente con marca verde.
3. Abajo, en **Artifacts**, descarga **Llavise-windows** (un `.zip` con `Llavise.exe` dentro).

## Lo que añade el PC

| Tecla | Qué hace |
| --- | --- |
| `F11` o `Alt+Intro` | Pantalla completa, y vuelta. |
| `Esc` | Pausa: diario, ajustes, códice, salir. |

En el menú hay además **Salir al escritorio**. La ventana recuerda su tamaño y su sitio, y no se abre dos veces.

La partida se guarda dos veces en `%APPDATA%\Llavise`: en el almacén de la propia ventana y en `saved.json`, que el
programa escribe un momento después de cada cambio. Si el almacén de la ventana se pierde, al arrancar se repone lo
que haya en `saved.json`. Borrar esa carpeta empieza de cero.

## Construirlo

Hace falta Go (la versión de `go.mod`) y Python 3. Desde la raíz del repositorio:

```
python3 desktop-llavise/build.py          # deja desktop-llavise/dist/Llavise.exe (se compila desde Linux, macOS o Windows)
python3 desktop-llavise/build.py --frontend   # solo copia el juego a frontend/, para probar en un navegador
```

`build.py` copia `../llavise` (sin sus pruebas, herramientas ni documentos de diseño), le añade `overlay/store.js` y
`overlay/desk.js` (el guardado en fichero, la pantalla completa, salir) y compila con Wails v2.

## Cómo se prueba

El programa se comprueba a sí mismo (`tests/selftest.js`) cuando se arranca con `LLAVISE_SELFTEST=<fichero de
registro>`: que el juego arranca con WebGL 2, la física, la navegación, el sonido y la historia; que el menú está en
andaluz; que no se lee nada de la red; que la partida llega a `saved.json`; y luego el jugador de pruebas del propio
juego recorre el capítulo 1. Con `LLAVISE_SELFTEST_MODE=restart` solo comprueba que lo guardado sigue ahí. El flujo
`desktop-llavise` hace las dos cosas en un Windows de verdad, borrando entre medias el almacén de la ventana, y adjunta
una captura.

La misma comprobación se puede pasar en Chromium, sin Windows:

```
python3 desktop-llavise/build.py --frontend
NODE_PATH=$(npm root -g) node desktop-llavise/tests/browser.mjs full
```

En una máquina sin tarjeta gráfica el capítulo 1 puede no acabar a tiempo: se anota y no cuenta como fallo.
