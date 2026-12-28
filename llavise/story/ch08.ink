// Capítulo 8 — El Santo Oficio. El castillo de San Jorge de Abajo: una celda, un juicio, un rey sin cuerpo y un libro con to el mundo dentro.
VAR lucero_offer = "none"
VAR registro = "none"
VAR freed_mateo = false
VAR mercy_ortiz = false
VAR trust_lucero = 0
VAR king_nose = false

=== ficha1 ===
La Jefatura. Un mostrador, un paragüero lleno de espadas roperas y una cola que no se mueve desde 1834. Al fondo del pasillo, alguien canta la hora. # sfx:bell_small
Una voz: ¡Farol siete, y sin novedá!
Otra voz, más lejos: ¡Farol ocho, y me duelen los pies!
Ortiz se recoge la sotana colorá, se sienta y enseña la venera sin mirarla. # sfx:key_jingle
Ortiz: Nombre.
Espe: Esperanza Bravo.
Ortiz: Profesión.
Espe: Cerrajera.
Ortiz: ...Benítez, pon «sus labores», que me da fatiga.
Benítez: ¡Ya he puesto «peligrosísima», mi alguacil! ¡Tiene usté derecho a confesar! ¡To lo que calle podrá ser utilizao en su contra!
Ortiz: Doscientas ganzúas: a la bolsa, prueba dos. Un candil: prueba tres. Las naranjas se las queda, que no hay bolsa pa fruta. # sfx:key_jingle
Espe: ¿Y Madeja?
Ortiz: En otra ventanilla. El deo aquí, haga usté el favor. Quema una mijita.
-> END

=== ficha2 ===
Un funcionario con manguitos le hace la foto de frente. Al carboncillo. # sfx:page
Retratista: No se me mueva. El último salió ya viejo.
Espe: ¿Y me tengo que estar quieta to ese rato?
Retratista: Es la tercera chaqueta amarilla que gasto este mes. La nariz, por fin, le va saliendo.
-> END

=== ficha3 ===
Retratista: Ea. Clavaíta. De perfil, mañana.
Ortiz: Póngalo con los otros: «Se busca».
Espe: Pero si ya me tienen ustedes aquí.
Ortiz: Eso es otro formulario.
-> END

=== despierta ===
# sfx:door_slam
Espe: ¡Que tengo la moto en doble fila!
Gaspar: Fe de erratas, señora: donde dice «tengo», debe decir «tuve».
En la celda de enfrente, un hombre con golilla de 1559, los deos negros de tinta, una cinta en el pelo y unas gafas de sol de 1974. # face:gaspar:espe
Espe: Ojú. ¿Y usté quién es?
Gaspar: Maese Gaspar, impresor. Dentro por abrir libros que venían cerraos. Me queman mañana.
Espe: ...Lo siento, maese.
Gaspar: No se apure. Arriba ya me quemaron una vez, y aquí mañana no llega. Lo que cansa es la última cena: espinacas con garbanzos, toas las noches.
Espe: Esta puerta no tiene cerradura por dentro.
Gaspar: Ni una. Dicen que así se quita la tentación.
Espe: Una puerta no es una cerradura, maese. Una puerta es una cerradura, una hoja y tres bisagras. Y las bisagras están de este lao. ¿Con qué se come usté los garbanzos?
Gaspar: Con cuchara. # sfx:coin
-> END

=== cuchara ===
Espe: Cuchara de alpaca. «Renfe, coche restaurante». A saber de quién fue la última cena.
Gaspar: Haga palanca cuando el nuevo selle. Mientras sella no oye. Le tiene mucha ley a ese sello.
Espe: Enga, bonitas, que no les hago na. Tres pasadores. Uno, dos y tres.
-> END

=== gaspar ===
Gaspar: ¿Sabe usté leer tipos al revés? Es como abrir una puerta desde el lao malo. Usté y yo somos del mismo gremio.
Espe: Yo cobro desplazamiento.
Gaspar: Errata. Donde dice «cobro», debe decir «me lo deben».
-> END

=== rosario ===
Por un boquete de la paré asoma una maleta de cartón. Detrás, una mujer del cuarenta y siete, con el delantal de flores encima del luto y un broche romano. # sfx:crate
Rosario: Chiss. Rosario, la del Doble Fondo. Abrí un economato por la parte de atrás y aquí me ves. ¿Traes duende? Por encima te vendo una lima. Por debajo te digo que no me has visto.
Espe: ¿Le quitaron a usté la maleta?
Rosario: Me quitaron una. ¿Te lo envuelvo?
-> END

=== rosario2 ===
Rosario: Chiss. Por aquí. Por encima, esto es un desagüe. Por debajo, es mi tienda.
Espe: ¿Usté no estaba encerrá arriba?
Rosario: A la hora del recuento, sí. Tus hierros están ahí al lao, en Decomisos, con su etiqueta. Y ponte lejos de los faroles, hija, que esa chaqueta tuya se ve desde el racionamiento. Si oyes «¡agua!», no es una gotera: es la pareja.
-> END

=== salida ===
# sfx:gate_slam
Ortiz: Once minutos. # face:ortiz:espe
Espe: ...
Ortiz: El reloj está parao, pero once le pongo. Alguacil Ortiz, pa servirla otra vez. Se le ha caío a usté una puerta.
{ mercy_ortiz: Ortiz: Y me alegro de verla con los pies buenos. Lo de Triana no se me ha olvidao. No diga na, que lo tendría que apuntar. | Ortiz: Formulario de puerta en el suelo, por triplicao. Con copia pa la puerta. }
Benítez: ¡Mi alguacil! ¡La he saludao hace un momento y estaba puesta!
Ortiz: Lo sé, Benítez. Se la dejamos sin cerradura adrede. Fray Lucero quería ver lo que tardaba usté, señora. Pase, que ahora le toca el interrogatorio. Es una charlita.
-> END

=== turno ===
Una máquina de coger número, colorá, de una caja de ahorros de 1983. Escupe un papelito. # sfx:coin
Espe: El mil cuatrocientos ochenta y uno. ¿Por cuál van?
Engracia: Por el uno.
La última de la cola lleva casaca y tricornio de 1740, y lee el periódico de pasao mañana.
Engracia: Vengo a por la licencia pa abrir el paraguas. Póngase detrás y no se mueva, hija. A los de la cola no los mira nadie.
-> END

=== entrevista ===
Un cuarto con una mesa, dos sillas y un flexo. En la paré, una celosía de confesionario. Detrás no se ve na. # sfx:door_slam
Benítez: ¡Yo soy el bueno! ¿Quiere usté agua?
Ortiz: No, hijo. El bueno soy yo, que tengo los pies malos. Tú eres el malo.
Benítez: ¡CONFIESE! ...¿Quiere usté agua?
Ortiz: ¿Dónde estaba usté la noche de autos?
Espe: ¿Qué noche?
Ortiz: Esta. Aquí no hay otra.
* [Colaborar]
    Espe: En la calle, trabajando. Pregúntele a cualquiera que tenga puerta.
    Ortiz: ¿Ves, Benítez? Con educación. ¿Una pipa, señora?
* [Pedir un abogao]
    Espe: Quiero un abogao.
    Benítez: ¡Abogao hay! ¡Está el cuarto de la cola!
* [No decir ni mu]
    Espe se cruza de brazos.
    Ortiz: Silencio. Por triplicao. # sfx:crate
- Benítez: Mi alguacil, ¿ahora le pego un puñetazo a la mesa?
Ortiz: Dale flojito, que está inventariá.
La luz del flexo se apaga sola. Detrás de la celosía se encienden quince puntos blancos. # sfx:hiss # flag:ch8_flexo:1
Ortiz se sube la capucha y se pone derecho. Benítez se abrocha la sotana hasta el último botón y esconde el vaso de agua. Ninguno de los dos mira la paré.
Voz: Gracias, hijos míos. Ya seguimos nosotros.
-> END

=== juicio1 ===
La sala huele a cera fría y a papel carbón. En un lao, alguien escribe a máquina to lo que se dice. Y lo que no. # sfx:page
Benítez: ¡En pie! ¡Ah, que ya está de pie! ¡Muchas gracias!
Lucero: Gracias por su sinceridá, hija mía. # sfx:page
Espe: Todavía no he abierto la boca.
Lucero: Ha abierto otra cosa. Siéntese, si quiere. ¿Tiene sed? ¿Le molesta la luz?
Espe: Esas dos velas de ahí no. Las demás, sí.
Lucero: Ah. Perdone usté. Se nos habían pasado. # flag:ch8_vela:1
Sin dejar de mirarla, apaga la primera entre dos dedos. Luego la otra.
{ trust_lucero == 2: Lucero: En la calle de la Muerte nos trató usté sin hacer una mueca. No lo hemos olvidado. Está apuntado, y con buena letra. }
-> END

=== juicio2 ===
Lucero: Aquí cuidamos de que lo cerrado siga cerrado. La gente lo llama dormir tranquila. Así que hay un cargo, y es una sola palabra: «abrir».
Espe: Abrir es mi oficio.
Lucero: Exacto. Consta una puerta en Santa Cruz, a las cuatro de la mañana, que llevaba siglos cerrada. Constan otras. Consta una celda, hace un rato, con una cuchara. Es usté muy buena. Se lo decimos de corazón.
Espe: ¿Y lo de Santa Cruz quién lo vio? Porque en esa calle no había ni un gato.
Lucero: Verlo, nadie. Lo oyeron. Pase usté, don Amolao. # show:amolao # show:chiflo # sfx:grind
Amolao: Señorita. Un placer sin mella. Aquí servidor y el Chiflo: colaboración ciudadana, a tanto la pieza. # pose:amolao
Amolao: Nosotros no tocamos a la clientela. La oímos, y damos el parte. Una cerradura que dice que sí da un suspiro, y ese suspiro tiene su siglo y su hechura. Es una ciencia mu pulmonar. # sfx:flute
Espe: ¿Y mi nombre también lo suspiró?
Amolao: El nombre lo puso la moto, señorita, que la tiene usté divinamente rotulá. Nosotros, a la propina. Y con mucha discrecionalidá.
Amolao: Dice el Chiflo que lo siente mucho. Yo traduzco: que no ha sentío na en su vida.
Lucero: Gracias, hijo mío. Afile usté fuera. # hide:amolao # hide:chiflo
-> END

=== juicio3 ===
Lucero: No le vamos a mentir. Nunca le hemos mentido. # walk:lucero:lucDock
Lucero: Había una familia que guardaba las puertas. La noche de la riada las cerraron todas, y muy bien cerradas. Les pedimos una sola cosa más: que no avisaran. La gente, si no oye nada, duerme.
Espe: ¿Y?
Lucero: Avisaron.
Lucero: Así que las acompañamos. Extramuros. A cada una por su puerta, que era lo suyo, y con un farol delante, para que ninguna tropezase. No se le puso a nadie una mano encima. Consta.
Espe: Había una niña chica.
Lucero: Ah. Sí. Se nos había pasado.
Lo dice igual que lo de las velas. # wait:0.8
Espe: La dejaste sola. De noche. En una noche que no se acaba.
Lucero: No se acaba, no. Y desde entonces no ha entrado nadie en casa de nadie. Cuesta mucho una noche así, hija mía. No la hemos pagado nosotros solos.
Apunta algo con un lápiz del tamaño de una cerilla. Mira la hora en un reloj que no anda. # sfx:page
Espe: Y a mí me has dejao andar. Los Baños, el organista, Triana. Me has dejao andar mirándome las manos.
Lucero: Con admiración. Había cáscaras de pipa en el suelo y las mandamos barrer, para que no resbalara.
-> END

=== oferta ===
Lucero: Todo está cerrado, y bien cerrado. Queda una puerta que no tiene por dónde. La Puerta Real, la que va para arriba. Ábrala, una vez, y se la da a usté por viva. Se lo hemos detallado, para que no haya malentendidos.
Lucero: Uno, por viva, con acuse de recibo. Dos, su casa, con la cerradura que puso usté. Tres, la moto, con el depósito lleno. Cuatro, los buenos días de Encarna. Mirándola.
Lucero: Y cinco. Su madre tiene en la mesilla una foto suya, con una mariposa de aceite encendida delante. Mañana la apagaría ella misma, de un soplo, y la llamaría a usté para decirle que se abrigue. Y se oirían las dos.
Espe: ...
Lucero: No conteste deprisa. Aquí nunca es tarde. ¿Qué dice?
* [No]
    ~ lucero_offer = "refused"
    Espe: Que no.
    Lucero: ¿No quiere saber para qué subimos?
    Lucero: Allí llevan dos siglos sin una sola ronda. Todo abierto. Y nadie se acuerda ya de tenernos respeto. Subimos por su seguridá.
    Espe: Arriba está mi madre. Y tú con quince velas detrás, camino de su mesilla. No. Son cuarenta euros por decírtelo, más el desplazamiento.
    Lucero: Gracias. De verdá. Hay quien tarda años en dar una respuesta tan limpia.
* [Me lo tengo que pensar]
    ~ lucero_offer = "stalled"
    Espe: Me lo tengo que pensar.
    Lucero: Claro que sí. ¿Lo piensa por ella, o para ganar tiempo?
    Espe: ¿Tú qué crees?
    Lucero: Las dos cosas. Lo apuntamos así. Y se lo contaremos a Madeja tal cual, que tiene derecho a saberlo.
- Lucero: Entonces descanse. Cuando se le acabe la cera a esta noche, volveremos a preguntar. No le haremos daño. No hace falta: aquí la gente se cansa sola.
Lucero: Alguacil, una habitación sin bisagras. Por su seguridá. # sfx:edict
-> END

=== reflexion ===
Ortiz: Sala de Reflexión. Las bisagras, por fuera. Hemos tomao nota.
Espe: ¿Y la cuchara?
Ortiz: ¿Qué cuchara? # sfx:pin_set
Se come una pipa mirando al techo. La cuchara sigue en el bolsillo de la chaqueta.
Ortiz: Yo revisé puerta, ventana y techo. El suelo no viene en el formulario. Buenas noches, señora, que tengo los pies en carne viva. # sfx:door_slam
-> END

=== reja ===
Espe: A ver. Cuatro tornillos, una reja y humedá. Esto lo cobro yo como atasco.
Espe: Madeja, aguanta. Que voy por la tubería.
-> END

=== ganzuas ===
# sfx:key_jingle
Espe: Hola, guapas. ¿Qué te han hecho? Te han puesto una etiqueta. «Hierros varios. Doscientos». Ciento noventa y ocho, y dos horquillas de mi madre.
Espe: Y el candil. En este sitio, encenderlo es como tocar el timbre. Guardaíto.
-> END

=== loli ===
En una celda con la puerta de par en par, una muchacha con el chándal de voluntaria de la Expo, su gorra y una bufanda del Sevilla señala el pasillo con las dos manos. # face:loli:espe
Loli: ¡Bienvenida! ¡Hola! ¿Le puedo ayudar en algo?
Espe: Quilla, que tienes la puerta abierta. ¿Por qué no te vas?
Loli: Estoy de servicio. No ha venío el relevo. Me metieron por abrirle un plano a un señor de Osaka que buscaba la salida.
Espe: Eso fue en el noventa y dos.
Loli: ¡Po ya estará al llegar! Al fondo, patrimonio romano: Mateo. No le pregunte por calles, que manda a la gente a puertas que ya no están. La salida, por el agua. Siempre es por el agua.
-> END

=== mateo ===
Un hombre de piedra hasta el cuello, en toga, con verdina en los hombros. En el hueco del brazo, un nío de paloma. # face:mateo:espe
Mateo: Si vienes a decirme que me arrodille, tengo las rodillas malas.
Espe: Tiene usté las rodillas de piedra.
Mateo: Por eso. ¿Has visto el nío? Este año son dos huevos. No se lo digas a nadie, que me lo tasan.
Espe: Mateo, ¿no? ¿Usté qué abrió?
Mateo: Yo na. Yo no cerré. No cerré las piernas y no me agaché cuando pasaban ellos. Y me dejaron de muestra. Pa salir de aquí, chiquilla: tirando pa la Puerta de Triana, a mano derecha.
Espe: Esa la tiraron en 1868.
Mateo: Po cuando la levanten, a mano derecha.
Espe: Eso de los pies es una cadena con cuatro pasadores. Voy a hacer ruido.
-> END

=== mateo_libre ===
~ freed_mateo = true
Mateo: Quieta. Que me voy a mover. Hace tiempo que no.
# sfx:stone_move # shake:0.4
Mateo: ...Ay. Ay, las rodillas. Las que no tengo.
Espe: ¿Puede usté andar?
Mateo: Despacio. Pero a mí no me para nadie: al revés sí. Vete tú, que yo voy pal agua. Donde me ponga, por ahí no pasa ni Dios bajo palio. # sfx:stone_move
-> END

=== rey ===
Detrás de la reja, una cabeza de piedra con corona y la nariz rota. Delante, dos velas de verdá. Son las únicas del castillo. # glow:cabeza:0.5
Cabeza: Condenamos a esa chaqueta. Por amarilla.
Espe: Una cabeza que habla. Cosas que no existen, número... ya he perdío la cuenta.
Cabeza: Nos somos don Pedro, rey de Castilla. Cruel los lunes, Justiciero los martes. Matamos a un hombre en una esquina, prometimos colgar la cabeza del matador, y Nos cumplimos. ¿Podéis rascarnos la nariz?
Espe: No llego, que hay una reja.
Cabeza: Nadie llega. Seiscientos años ha que nadie llega. Hablad. ¿A qué venís?
-> trato
= trato
* [Vengo a pedirle ayuda]
    Cabeza: Condenamos a la ayuda. Por vaga. Nos no ayudamos, moza: Nos juzgamos.
    -> trato
* [Le quiero hacer una pregunta]
    Cabeza: Una pregunta es un desacato con rabo. Veinte azotes a la pregunta.
    -> trato
* [Vengo a pedir justicia]
    Cabeza: ...Decidlo otra vez. Más despacio. Nadie nos pedía eso desde que teníamos cuello. ¿Contra quién?
    -> contra
= contra
* [Contra fray Lucero]
    Cabeza: Falta el reo. Nos no podemos ir a buscarlo, como veis. Traednos algo que no se mueva.
    -> contra
* [Contra la puerta del Registro]
    Cabeza: ¡Una puerta! Eso sí se está quieto. ¿De qué la acusáis?
    -> cargo
= cargo
* [De estar cerrá]
    Cabeza: Es su oficio. Absuelta, y con costas. Afinad.
    -> cargo
* [De quedarse con lo que no es suyo]
    Cabeza: Hurto. ¿Hay testigo?
    Espe: Una vieja con un candil.
    Cabeza: ...Siempre hay una vieja con un candil. Culpable. ¿Qué sentencia pedís? Pensadlo: se cumplirá a la letra.
    -> pena
= pena
* [Que se la castigue]
    Cabeza: Sea. Veinte azotes a la puerta. Seguirá cerrada, y además ofendida. Pedid mejor.
    -> pena
* [Que devuelva lo que tiene]
    Cabeza: ¿Con qué manos? Es una puerta. Pedid algo que una puerta sepa hacer.
    -> pena
* [Que se abra a quien traiga este papel]
    Cabeza: «Que se abra a quien traiga este papel». A la letra. ¡Escribano! No hay escribano. Escribid vos.
    -> sentencia
= sentencia
Espe escribe en la vuelta del número 1481. La cera de la vela cae sola encima, y la corona de piedra deja su marca. # sfx:edict # fx:seal:rey
-> END

=== rey_puerta ===
Espe: Ya que estamos con puertas. La Puerta Real. Lucero la quiere abierta. ¿Con qué llave?
Cabeza: Con ninguna que gire. La suya lo lleva escrito: «Dios abrirá, rey entrará». Leed a la letra, que es como se lee.
Espe: Dios abrirá. O sea, que la llave no abre. Que hace falta alguien que abra.
Cabeza: Una mano. Y luego un rey que entre el primero. Por eso nos tienen a Nos aquí, con velas y sin conversación. No somos su rey: somos su billete.
Espe: ¿Y usté quiere entrar?
Cabeza: Nos hemos entrado ya, una vez, a caballo. Había moscas. Condenamos a las moscas.
* [Prometerle que volverá a rascarle la nariz]
    ~ king_nose = true
    Espe: Cuando salga de esta, vuelvo con una caña y le rasco la nariz. Palabra.
    Cabeza: Palabra. Tened cuidado, moza. Aquí abajo, eso se queda uno con ello en la mano.
* [Darle las gracias y salir corriendo]
    Espe: Gracias, majestá. Me tengo que ir.
    Cabeza: Condenamos a la prisa. Adiós.
- -> END

=== barrera ===
Benítez: ¡Alto! ¡Buenas noches! ¡Alto! ¿Tiene usté número?
Espe: Tengo sentencia. Por las dos caras. Léela.
Benítez: «Que se abra a quien traiga este papel. Nos, el Rey». ...¡Majestá! ¡A la orden! # pose:benitez:point
Espe: Que el rey no está, chiquillo. Es un papel.
Benítez: ¡Po eso, señora! ¡Un papel! # sfx:edict # door:registro:open
Le pone un sello a la sentencia, otro a la barrera y otro a Espe, en la manga. # sfx:crate
-> END

=== llaves ===
Madera, cuero y polvo hasta el techo. To el que Arriba han dao por muerto, en fila y con el lomo pa fuera. # sfx:page
Espe: El abrigo no está. El llavero sí. Cuatro de ella y cinco que ya tenían ellos. Nueve. ¿Quién era antes el cerrajero de esta gente? Qué nudo más feo. # sfx:key_jingle
-> END

=== libro ===
El libro está abierto por la B. La última línea brilla todavía. # sfx:page
Espe: «Bravo García, Esperanza. Cerrajera. Abre. Désela por difunta». Y la hora: las cinco de la mañana. «Causa: la que refieran los vecinos».
Espe: Acabáramos. Un cable, la calor y no comer.
Espe: A las cinco estaba yo más viva que el que lo escribió. Y a las nueve tenía esquela, lazo negro y cerradura nueva.
Espe: Primero me apuntan. Y luego se lo cree Sevilla. # wait:0.8 # codex:registro
Al margen, con un lápiz mu chico: «Denunciada por dos afiladores. Gratificados».
Espe: Gratificaos. Y a mí los sesenta y dos con cincuenta me los siguen debiendo.
Pasa hojas hasta la L. Siete renglones seguíos, y encima un sello: EXTRAMUROS. Al lao de cada Llavisé, el nombre de una puerta. La última, la Macarena. # sfx:page
Debajo, uno sin sellar. «Llavisé, Madeja. Menor. No compareció».
Espe: No compareció. Ojú, chiquilla.
Más atrás hay dos hojas pegás con lacre. Se las han dejao cerrás a una cerrajera. Espe saca una horquilla. # sfx:pin_set
Espe: «Santo Oficio de Sevilla. Difunto desde 1834. Pendiente de entierro». Y el lápiz chico, al lao: «Error de copia. Corríjase mañana».
Espe: Mañana. ...Ay, hijo mío. Que tú también tienes esquela, y no te lo ha dicho nadie. # sfx:page
Vuelve a la B.
Espe: A ver. Si me tacho, Arriba se les acaba el velatorio, y aquí no le consto a nadie: ni me encuentran, ni me juzgan. Y si me dejo, difunta me quedo. Pero en regla, y con papeles.
* [Tachar su nombre]
    ~ registro = "struck"
    Espe coge la pluma. Le tiembla la mano una mijita, y luego no.
    Espe: Yo no soy un renglón tuyo. Ea. Nadie. Pero nadie por mi cuenta. # sfx:page
    Fuera, un farol la busca, le pasa por encima y sigue de largo.
* [Dejarlo escrito]
    ~ registro = "written"
    Espe: No. Si me borro, parece que no he estao. Ahí te quedas, Esperanza Bravo, con las dos bes.
    Tacha el «Abre» y escribe encima, con letra de factura: «Abre cuando quiere». Y arranca su cédula, con sello y to. # sfx:page # give:cedula_buena
    Espe: Que me encuentren. Los malos y los otros.
- -> END

=== alarma ===
Benítez: ¡Mi alguacil! ¡Que falta un llavero y sobra un renglón! ¿Qué formulario es? # auto:4
Ortiz: To ellos, Benítez. To ellos. # auto:3
{ registro == "struck": Benítez: ¡Aquí farol nueve! ¡La he visto! ¡Ah, no! ¿A quién he visto? # auto:3.5 | Benítez: ¡Es Bravo, Esperanza! ¡Consta! ¡Tiene cédula! ¿La saludo o la detengo? # auto:4 }
-> END

=== ortiz_mira ===
Ortiz: Alto ahí. # face:ortiz:espe
Ortiz: ...No. Alto ahí la paré esta. Que tiene una grieta. Llevo un rato vigilándola. # face:ortiz:pared
Espe: Ortiz.
Ortiz: No se me ponga delante de la grieta, señora, que la tendría que ver. Cuatro cáscaras me duran. Una.
-> END

=== madeja1 ===
A Madeja no la han encerrao. Le han quitao la puerta. Está de pie en mitá del cuarto, sin na donde apoyarse. # face:madeja:espe
Madeja: No te acerques todavía. Dime primero una cosa.
Espe: ¿Qué te ha dicho?
{ lucero_offer == "refused": Madeja: Que te daba por viva, con tu madre y to, y que dijiste que no. Y me preguntó, con mucha amabilidá, si yo pienso que valgo una madre. | Madeja: Que te lo estás pensando. Me lo enseñó escrito. No mentía, Espe. Es lo que más coraje me da: que no mentía. }
{ lucero_offer == "refused": Espe: No eres tú contra mi madre. Es él contra las dos. Y a mi madre le caerías bien, que también es mu seria. | Espe: Se lo dije pa ganar tiempo. Y porque duele. Las dos cosas, y las dos son verdá. Pero he venío por ti, no por su puerta. }
Madeja: A mí me ha ofrecío la mía. Si tú haces lo otro, mi madre vuelve a entrar. Ella sola. Con dos faroles, uno a cada lao.
Espe: ...¿Y qué le has dicho?
Madeja: Que mi madre no ha entrao escoltá en su casa en la vida. # wait:0.6
Madeja: Te escribieron en ese libro por venir a mi puerta.
Espe: Sí. Y si me vuelven a llamar, vuelvo a ir.
Madeja: ¿Por cuarenta euros?
Espe: Más el desplazamiento.
-> END

=== madeja2 ===
Espe: Toma. Esto es tuyo. # sfx:key_jingle
Madeja: Una. Dos. Cinco. Nueve. ...De trece, me faltan cuatro. Puedo respirar.
Espe: Tú también estás en el libro. «No compareció».
Madeja: Es verdá. Me habían dicho que no me moviera de mi sitio. Y no me moví.
Le ata a Espe otro hilo colorao, encima del primero. No le pregunta. # sfx:tile_get
Madeja: Vámonos. En este cuarto no hay na de lo que despedirse. # sfx:alert
-> END

=== bajada ===
Madeja: El río está ahí debajo. Lo oigo. Hay una compuerta, y está cerrá. Bien cerrá. # auto:4.5
Espe: Po por una vez me lo dices como si fuera una pena. # auto:3.5
Amolao: ¡Señoritas! ¡Que se dejan el presupuesto sin firmar! # auto:4 # sfx:flute
-> END

=== mateo_aguanta ===
# sfx:stone_move
Mateo: Yo me quedo en la escalera. Tengo el sitio cogío.
Amolao: Caballero, apártese, que le hago un bisel. # auto:3.5
Mateo: Prueba. Y cuidao con el nío. # auto:3
-> END

=== solas ===
Espe: No hay nadie pa pararlos. Tú vigila la escalera y yo le doy a la rueda. Y si ves una sombra con sombrero, me lo dices bajito.
Madeja: Yo no sé decir las cosas bajito, Espe. Yo sé dar el aviso.
-> END

=== postigo ===
# sfx:rush
Madeja: Está... está de la otra manera.
Espe: Abierta, Madeja. Se dice abierta. No muerde.
Lucero: Déjenlas ir. # sfx:edict # shot:camEsc:@lucero:30
En lo alto de la escalera, quince velas blancas. No corre. No ha corrío nunca.
Lucero: Nueve llaves en un solo llavero, y la que abre al lado. Eso no se mete en un calabozo. Eso se acompaña. En la Puerta Real las esperamos, hijas mías. Se lo decimos ya, para que no se lleven un susto. # sfx:page
# cam:auto
Espe: No corre porque sabe adónde vamos.
Madeja: Entonces que espere. Con Dios. # door:postigo:close # sfx:gate_slam
{ freed_mateo: Mateo: ¡A mano derecha, chiquilla! ¡Siempre a mano derecha! }
-> END

=== rio ===
Espe: Agua helá, a oscuras, y no sé nadar bien. Apúntame esto pa la factura. # auto:4
Madeja: «Son cuarenta euros más el desplazamiento». ...Ah. Porque hemos venío nosotras. El desplazamiento. # auto:4.5
Espe: ¿Ahora te ríes? # auto:2.5
Madeja: Es mu bueno. # auto:3
-> END

=== estatua ===
Entre los decomisos, sentao en un baúl, un fraile de paja con los pies negros. Se va metiendo por la manga las briznas que se le caen. # face:estatua:espe
Estatua: ¿Usté viene de la calle? ¿Ha acabao ya ese hombre la Biblia?
Espe: ¿Qué hombre?
Estatua: Casiodoro. El mío. Se fue de Sevilla por piernas, y como no lo cogían me hicieron a mí y me quemaron en su lugar. En el sesenta y dos. De cintura pa abajo, que luego se puso a llover.
Espe: ¿Y él?
Estatua: Él, por esos mundos, con un diccionario y mucho frío. Ni se enteró. # codex:estatua_paja
Estatua: Esto lo hacen siempre por el mismo orden. El que no está, lo apuntan. El que está apuntao, lo lloran. Y al que ya han llorao, le hacen el muñeco. ¿A usté le han sacao ya el retrato?
Espe: Al carboncillo.
Estatua: Po la paja va detrás.
Espe recoge un puñao del suelo y se lo mete por el cuello, con cuidao.
Espe: En los hoteles de Arriba hay una. Una Biblia. En el cajón de toas las mesillas.
Estatua: ¿En cristiano? ¿Que la pueda leer cualquiera?
Espe: En cristiano. No la lee nadie, pero ahí está.
Se le cae un puñao de paja del pecho. Esta vez no lo recoge.
Estatua: Entonces la acabó.
-> END

=== olavide ===
Un caballero con casaca y peluca de 1771 mide el pasillo a pasos, con los grilletes puestos. Cada siete, una raya de tiza. # face:olavide:espe # sfx:steel
Olavide: Cuarenta y uno. Cuarenta y dos. No se mueva, señora, que está usted en el margen.
Espe: ¿Está usté midiendo la cárcel?
Olavide: Levantando el plano. Pablo de Olavide, de Lima. Me dieron el gobierno de esta ciudad y no había ni un mapa. ¿Usted se imagina, mandar en un sitio y no saber dónde está?
Espe: Aquí siempre se ha mandao así.
Olavide: Por eso estoy aquí. La hice dibujar entera, y a las casas les puse número. Después leí unos libros franceses, y el número me lo pusieron a mí. # codex:olavide
Espe: En mi calle queda un azulejo de esos. «Manzana» no sé cuántos.
Se quita la peluca. Se le olvida pa qué. Se la vuelve a poner.
Olavide: ¿Todavía? Señora, eso no me lo habían dicho en dos siglos y medio.
Olavide: Le debo una cortesía. Aquí todos los pasillos salen al patio, el libro gordo está al otro lado, y lo que se cae al suelo acaba en el río. Si se pierde, siga usted el agua, nomás.
Espe: Eso me lo ha dicho aquí hasta la de la gorra.
Olavide: Seguro. Pero yo lo tengo a escala.
-> END
