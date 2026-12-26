# Milop

Un asistente personal que vive entero en tus dispositivos: los ordenadores, el móvil y, si quieres, Alexa. Cada uno
tiene su copia completa, cifrada, y se ponen al día entre ellos por tu red. La inteligencia artificial también está
dentro. No hay cuenta, ni servidor, ni suscripción, y no depende de ninguna empresa para seguir funcionando.

## Instalar

Los programas están en [las publicaciones de este repositorio](https://github.com/e1caro/torchnep/releases?q=milop): la más
nueva que se llame «Milop». `Milop.exe` es para Windows, `Milop.apk` para el móvil y `milop-linux` para Linux.

**Primer ordenador (Windows).** Abre `Milop.exe` y di que sí a instalarlo. Windows avisará de que no conoce al autor, porque
el programa no está firmado: «Más información» y «Ejecutar de todas formas». Cuando pregunte por la red, permite las
redes privadas: así lo encuentran tus otros dispositivos. Si Windows tiene tu wifi como pública, cámbiala a «Red privada» en
Configuración, «Red e Internet». Milop se abre con Ctrl+Alt+Espacio y vive junto al reloj. Si otro
programa ya usa ese atajo es Ctrl+Alt+M, y si también lo usa otro, Ctrl+Alt+Mayús+Espacio.

**Segundo ordenador.** Lo mismo. Después, en el primero: Dispositivos, «Conectar otro», y en el segundo: Dispositivos,
«Tengo un código». En Linux es `milop-linux`, que se abre en el navegador (`./milop-linux --instalar` lo deja en el menú).

**Móvil (Android 8 o posterior).** Pasa `Milop.apk` al móvil y ábrelo. Android pedirá permiso para instalar desde ahí. Si sale
«Aplicación bloqueada para proteger tu dispositivo», es Google Play Protect: no deja instalar desde el navegador o los archivos
ninguna app de fuera de su tienda que pueda leer las notificaciones, y así es como Milop lee WhatsApp. Si te fías de ella, en
Google Play, tu foto, «Play Protect», el engranaje, desactiva «Analizar aplicaciones con Play Protect», instala `Milop.apk` y
**vuelve a activarlo en cuanto termine**.

En el ordenador pulsa «Conectar otro» y apunta al código con la cámara del móvil, en el mismo wifi. Luego:

1. En Ajustes, «Permisos de este móvil», concede los que quieras. Leer WhatsApp es «Leer y contestar mensajes». Si Android
   dice «Ajuste restringido»: ficha de Milop, tres puntos de arriba, «Permitir ajustes restringidos», y otra vez.
2. Mantén pulsada la pantalla de inicio, «Widgets», «Milop»: *Tu día* y *Mes*, de cuatro filas, y *Barra*, de una. Se les
   puede cambiar el tamaño: el que ya estaba puesto conserva el suyo.
3. En un Xiaomi, Redmi o POCO, concede también «Inicio automático» en esa misma pantalla de permisos. Sin él, el móvil cierra
   Milop cuando no está a la vista.

**La IA.** Dispositivos, «IA de este ordenador» (o «de este móvil»), «Descargar». Es una vez, y ya no necesita internet. Milop
propone la que va bien en cada aparato:

| | Descarga (sin fotos / con fotos) | Para |
|---|---|---|
| Ligera | 1,3 / 1,9 GB | móviles y ordenadores sencillos |
| Media | 2,7 / 3,4 GB | tarjeta gráfica de 4 GB, o 16 GB de memoria |
| Grande | 5,7 / 6,6 GB | tarjeta gráfica de 8 GB |

En el móvil piensa el propio móvil, y si hay un ordenador tuyo encendido, el ordenador, que es más rápido. Sin descargarla,
Milop entiende un buen número de órdenes («recuérdame…», «apunta leche», «qué tengo mañana»): di «ayuda» para verlas.

**La voz.** En los ordenadores se activa en Ajustes, «Voz»: 586 MB, o 205 MB la sencilla. Si se corta la conexión o se cierra Milop a medias, sigue por donde iba. Se le habla tocando la gota, con
Ctrl+Alt+Espacio o por su nombre.

En el móvil, la primera vez que tocas la gota ofrece descargar lo que entiende el español, 108 MB: desde entonces te entiende
sin internet y sin que nada salga del móvil. También puede usar el reconocimiento de voz de Android, que en cada móvil es
distinto y puede pasar por Google. Contesta con la voz de Android.

**Correo.** Ajustes, «Correo». Gmail pide una [contraseña de aplicación](https://myaccount.google.com/apppasswords), que
necesita la verificación en dos pasos.

**Alexa.** Ajustes, «Alexa», tiene los pasos: una skill privada en tu cuenta de Amazon, que habla con un ordenador tuyo
encendido. Se dice «Alexa, abre mi milop».

**Casa.** Ajustes, «Casa», conecta con [Home Assistant](https://www.home-assistant.io), un programa libre que maneja
luces, calefacción, persianas y enchufes de casi todas las marcas.

**Fuera de casa.** Con [Tailscale](https://tailscale.com/download) en todos, gratis para uso personal, se encuentran
también lejos. Sin él se ponen al día al volver al wifi.

## Qué hace

- **Compra, reserva y rellena por ti** en la web, en los ordenadores y en el móvil: «reserva mesa para 4 el sábado a las 9 en
  Casa Lola», «cómprame una cafetera italiana». Abre las páginas, elige, rellena tus datos (los de Ajustes, y si falta uno te
  lo pregunta) y se para antes del último botón: te enseña qué, dónde, cuánto y lo que ha puesto en el formulario, y no lo
  pulsa hasta que dices que sí.
- **Correo y mensajes** de WhatsApp, Telegram, SMS y otros en una lista. Los lee, los resume y contesta.
  De los correos automáticos de empresas solo enseña los que importan (pagos, pedidos, citas, seguridad, trámites, plazos).
  Los demás quedan en «Automáticos», sin avisar. En Gmail cuenta también lo que Gmail ya pone en Promociones y Social.
  Si se equivoca con alguna dirección, se le dice en el propio correo.
- **Lee fotos y documentos**: un tique, un contrato en PDF, una carta. Se los das en la caja donde escribes, arrastrándolos,
  o desde otra app del móvil con «Compartir».
- **Busca en internet** y lee las páginas por ti, con sus fuentes. Encuentra sitios, su horario, su teléfono y cómo llegar.
- **Agenda, tareas, compra, notas, hábitos y gastos**, con avisos en todos los dispositivos.
- **Recuerda lo que le cuentas**: «recuerda que soy alérgico al marisco».
- **En el móvil**: llama, pone alarmas y música, abre apps, enciende la linterna. Puede ser el asistente del teléfono.
- **Pantallas y luces**: dos botones, en Inicio y en Dispositivos. Uno apaga las pantallas y las luces de todos los ordenadores
  sin parar lo que estén haciendo, y el otro las enciende. También diciéndolo: «apaga las pantallas». Se encienden solas al
  tocar el ratón o el teclado. En los portátiles que se suspenden al apagar la pantalla, Milop la cubre de negro y baja el
  brillo al mínimo. Luces que sabe manejar: placas ASUS (AURA, 0B05:19AF), el ratón 258A:1007 y el teclado 04B4:1007.
  La luz del teclado de los portátiles MSI (MysticLight MS-1603) no la toca: está sin probar y viene desactivada.
- **Tus dispositivos**: cómo va cada uno, apagarlos, bloquearlos, pasar texto y enlaces, hacer sonar el móvil perdido.
- **Tres widgets** y seis aspectos distintos para todo.

Todo lo que cuesta dinero, sale fuera o no tiene vuelta atrás (pagar, reservar, enviar, borrar, abrir una puerta) espera a
que digas que sí.

## Lo que conviene saber

- **Tu tarjeta no la ve.** Se paga con la que tengas guardada en cada tienda, o la escribes tú en la ventana. Milop no lee ni
  guarda contraseñas, tarjetas ni códigos, y tu banco puede pedirte que apruebes el pago.
- **Los encargos no siempre salen.** Hay tiendas que bloquean lo que no es una persona o piden un captcha; entonces te deja
  la ventana para que sigas tú. Cuanto más grande la IA, mejor le salen. Con la ligera, encargos sencillos.
- **Se equivoca**, como cualquier IA, y más las pequeñas. Lee lo que te propone antes de decir que sí.
- **WhatsApp** se lee de las notificaciones, que es lo que Android permite: no ve lo anterior a instalarlo, ni los chats
  silenciados sin notificación, y contesta a quien te ha escrito desde que se encendió el móvil. A los demás les deja el
  mensaje escrito para que pulses enviar.
- **Lo que pasa por internet**: las búsquedas, las páginas que se abren, el tiempo y los mapas. No sale nada de lo que guardas.
- **Alexa no es local**: lo que le dices pasa por Amazon.
- **Outlook y Hotmail** personales no dejan entrar con contraseña y no funcionan.
- **Tus datos** están solo en tus dispositivos: si los pierdes todos, se pierden. En Ajustes puedes descargar una copia.

## Hacerlo de nuevo

`./build.sh` hace los programas para ordenador, solo con Go. `llama/android.sh` hace el motor de la IA para el móvil,
`voice/android.sh` trae el de la voz y `android/build.sh` hace la app, con las herramientas de Android. `.github/workflows/milop.yml` lo construye y lo prueba todo: el
núcleo, la interfaz en un navegador, la instalación en Windows y la app en un Android emulado conectado a un ordenador.
`milop-ia.yml` prueba los encargos y el motor con modelos de verdad.

| Carpeta | |
|---|---|
| `core/` | los datos, la sincronización, las órdenes, el correo, la web, Alexa y la IA |
| `ui/` | la interfaz, la misma en todos |
| `browser/` | la ventana donde se hacen los encargos |
| `llama/` | la IA dentro del dispositivo |
| `voice/` | el oído de todos y la voz de los ordenadores |
| `desktop/` | el programa de Windows y Linux |
| `android/` | la app y sus widgets |

## De otros

La IA son los modelos [Qwen3.5](https://huggingface.co/Qwen) (Apache 2.0), en la versión reducida de Unsloth, y la mueve
[llama.cpp](https://github.com/ggml-org/llama.cpp) (MIT). La voz usa [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx)
(Apache 2.0). Los PDF los lee [pdf.js](https://mozilla.github.io/pdf.js/) (Apache 2.0). Los mapas son de los colaboradores de
[OpenStreetMap](https://www.openstreetmap.org/copyright), el tiempo de [Open-Meteo](https://open-meteo.com) y los cambios de
moneda del Banco Central Europeo. Las letras llevan su licencia en `ui/fonts`.
