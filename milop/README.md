# Milop

Un asistente personal que vive entero en tus dispositivos: los ordenadores, el móvil y, si quieres, Alexa. Cada uno
tiene su copia completa, cifrada, y se ponen al día entre ellos por tu red. No hay cuenta, ni servidor, ni suscripción.

## Instalar

**Primer ordenador (Windows).** Abre `Milop.exe` y di que sí a instalarlo. Windows avisará de que no conoce al autor, porque el
programa no está firmado: «Más información» y «Ejecutar de todas formas». Cuando pregunte por la red, permite las
redes privadas: así lo encuentran tus otros dispositivos. Se abre con Ctrl+Alt+Espacio y vive junto al reloj.

**Segundo ordenador.** Lo mismo. Después, en el primero: Dispositivos, «Conectar otro», y en el segundo: Dispositivos,
«Tengo un código». En Linux es `milop-linux`, que se abre en el navegador (`./milop-linux --instalar` lo deja en el menú).

**Móvil (Android 8 o posterior).** Pasa `Milop.apk` al móvil y ábrelo. Android pedirá permiso para instalar desde ahí.
En el ordenador pulsa «Conectar otro» y apunta al código con la cámara del móvil, en el mismo wifi. Luego:

1. En Ajustes, «Permisos de este móvil», concede los que quieras. Leer WhatsApp es «Leer y contestar mensajes». Si Android dice «Ajuste
   restringido»: ficha de Milop, tres puntos de arriba, «Permitir ajustes restringidos», y otra vez.
2. Mantén pulsada la pantalla de inicio, «Widgets», «Milop»: *Tu día*, *Mes* y *Barra*.

**IA local.** Sin ella, Milop entiende un buen número de órdenes («recuérdame…», «apunta leche», «qué tengo mañana»). Para
hablarle como quieras: Dispositivos, «IA local», instala Ollama y elige el modelo que cabe en tu tarjeta gráfica. El móvil
usa la del ordenador cuando está encendido.

**Correo.** Ajustes, «Correo». Gmail pide una [contraseña de aplicación](https://myaccount.google.com/apppasswords), que
necesita la verificación en dos pasos.

**Alexa.** Ajustes, «Alexa», tiene los pasos: una skill privada en tu cuenta de Amazon, que habla con un ordenador tuyo
encendido. Se dice «Alexa, abre mi milop».

**Fuera de casa.** Con [Tailscale](https://tailscale.com/download) en todos, gratis para uso personal, se encuentran
también lejos. Sin él se ponen al día al volver al wifi.

## Qué hace

- **Hoy**: el cielo del día con tus citas, lo que toca, quién te espera y el tiempo.
- **Bandeja**: correo y mensajes de WhatsApp, Telegram, SMS y otros en una lista. Lees y contestas desde cualquiera.
- **Agenda, tareas, compra, notas, hábitos y gastos**, con avisos en todos los dispositivos.
- **Compras**: abre cada tienda con lo de tu lista ya buscado, y recuerda lo que compras cada cierto tiempo.
- **Dispositivos**: cómo va cada uno (gráfica, memoria, batería), apagarlos, bloquearlos, música, pasar texto y enlaces,
  hacer sonar el móvil para encontrarlo.
- **Tres widgets** y una tarjeta para hablarle o apuntar algo sin abrir la app. Puede ser el asistente del móvil.

Todo lo que sale fuera o no tiene vuelta atrás (enviar, borrar, apagar) espera a que digas que sí.

## Lo que conviene saber

- **El pago lo haces tú.** Milop no guarda tarjetas ni pulsa «comprar».
- **WhatsApp** se lee de las notificaciones, que es lo que Android permite: no ve lo anterior a instalarlo, ni los chats
  silenciados sin notificación, y contesta a quien te ha escrito desde que se encendió el móvil. A los demás les deja el
  mensaje escrito para que pulses enviar.
- **Alexa no es local**: lo que le dices pasa por Amazon.
- **Outlook y Hotmail** personales no dejan entrar con contraseña y no funcionan.
- **La voz** la entiende el móvil. Para que no use internet, descarga el español en sus ajustes de reconocimiento de voz.
- **Tus datos** están solo en tus dispositivos: si los pierdes todos, se pierden. En Ajustes puedes descargar una copia.

## Hacerlo de nuevo

`./build.sh` hace los programas para ordenador, solo con Go. `android/build.sh` hace la app con las herramientas de Android.
`.github/workflows/milop.yml` lo construye y lo prueba todo: el núcleo, la interfaz en un navegador, la instalación en
Windows y la app en un Android emulado conectado a un ordenador.

| Carpeta | |
|---|---|
| `core/` | los datos, la sincronización, las órdenes, el correo, Alexa y la IA |
| `ui/` | la interfaz, la misma en todos |
| `desktop/` | el programa de Windows y Linux |
| `android/` | la app y sus widgets |
