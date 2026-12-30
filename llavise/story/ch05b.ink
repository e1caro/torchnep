// Capítulo 5b — Extramuros. La muralla de la Macarena, una aduana con un solo empleao y la gente que se quedó fuera.
// Escrito en andaluz, según la guía de STORY.md. El reparto, los puntos y la puesta en escena, en handoff/story/CH05B.md.
VAR trust_lucero = 0
VAR extramuros = ""

=== adarve0 ===
# sfx:door_slam
Madeja: Con Dios, caño.
Espe: ¿A los caños también les dices adiós?
Madeja: A los caños, los primeros.
-> END

=== adarve0_paseo ===
Van por lo alto de la muralla, agachás detrás de las almenas. A la izquierda, tejaos. A la derecha, na.
-> END

=== adarve0_luces ===
Espe: ¿Y la Giganta?
Madeja: Aquí arriba se le mete el viento en el escudo. Va por la calle, de perfil.
Espe: Esas puertas de ahí abajo...
Madeja: La del Osario. La del Sol. Aquella es la de Córdoba.
Espe: ¿Y eso de fuera qué es? ¿Estrellas?
Por fuera, al pie de cada puerta, hay un puñao de lucecitas. Casi no se mueven. # shot:camLuces:lookLuces:50 # wait:1.6
Madeja: Las estrellas no tosen.
Espe: ...Eso es gente. # wait:1
Madeja: Mi madre salió por la que viene. La Macarena. La última.
Espe: Po vamos. ¿Qué pasa, que está cortao?
Madeja: De aquí en adelante hace falta un papel. Lo dan abajo.
Espe: ¿Quién?
Madeja: La Aduana.
-> END

=== aduana ===
Debajo del arco, tres mesas, una barrera y un torno de hierro que gira pa un lao na más. # codex:macarena
Encima, un letrero mu limpio: «ADUANA. SALIDA SIN RETORNO. Guarde usted cola, aunque no la haya».
En la cola hay uno. Lleva una maleta y un canario. # face:delcanario:espe
El del canario: Buenas. No se me cuelen.
Espe: ¿Se va usté de viaje?
El del canario: Me echan. Por silbar un villancico.
Espe: ¿Y eso es delito?
El del canario: Entero, sí. # wait:0.6
Aduanero: ¡El siguiente! # face:aduanero:espe
Espe: Buenas noches. Nosotras no queremos salir. Queremos subir ahí, a lo alto.
Aduanero: Al adarve se sube con pase. Y el pase lleva tres sellos. Entrada, en la mesa uno. Conforme, en la mesa dos. Salida, en la mesa tres.
Espe: Po póngamelos usté.
Aduanero: Yo soy la mesa uno. La mesa dos es otro negociao.
Se levanta. Anda tres pasos. Se sienta en la mesa dos y se cambia los manguitos. # walk:aduanero:mesa2 # wait:0.8
Aduanero: ¡El siguiente! ¿A usté quién la manda? # wait:2.4 # face:aduanero:espe
Espe: ...Usté.
Aduanero: ¿El de la mesa uno? Uy. Ese es mu particular. Que se lo selle él primero, y entonces hablamos.
El del canario: Yo llevo tres vueltas. El de la mesa tres es el más simpático.
-> END

=== sellos ===
Espe: Un hombre, tres mesas y tres sellos. Cuando está en una, no está en las otras dos.
Madeja: ¿Eso es robar?
Espe: Eso es autoservicio.
-> END

=== sello1 ===
Aduanero: «Artículo primero: nadie sale sin haber entrado. Artículo segundo: nadie entra». # auto:4.8
Espe: Entrada. # auto:1.6 # sfx:edict
-> END

=== sello2 ===
Aduanero: «Artículo tercero: quien no esté conforme, firmará conforme». # auto:4
Espe: Conforme. # auto:1.6 # sfx:edict
-> END

=== sello3 ===
Aduanero: «Artículo cuarto: la salida es voluntaria. Se avisará con un farol». # auto:4.2
Espe: Y salida. # auto:1.6 # sfx:edict
-> END

=== sello_mal ===
Aduanero: ¿Quién anda en la mesa dos? ¡Que la mesa dos soy yo! # auto:3.4
-> END

=== pase ===
Aduanero: Entrada, conforme y salida. Qué gusto da, cuando la gente viene con to hecho. ¿Motivo de la subida?
* [Una gotera]
    Espe: Una gotera.
    Aduanero: ¿En la muralla?
    Espe: Figúrese usté la gotera.
* [Las vistas]
    Espe: Las vistas.
    Aduanero: No hay. Las quitaron por seguridá.
    Espe: Po ver dónde estaban.
- Aduanero: Suban. Y no se asomen pa fuera, que fuera no hay na. Lo pone aquí.
El del canario: Si ven ustedes a alguien, sílbenme. Pero a medias.
-> END

=== tomasa ===
La Torre Blanca no es blanca. Asomá a la ventana hay una mujer chiquitita, con una escoba más grande que ella. # codex:torre_blanca
Tía Tomasa: ¡Quieto to el mundo, que está fregao!
Espe: Señora, que esto es una muralla.
Tía Tomasa: Y yo la tengo como los chorros del oro. La Tía Tomasa, pa servirles. La torre se llama como yo. O yo como la torre. Eso no está claro.
Espe: ¿Y usté de quién es tía?
Tía Tomasa: Eso digo yo. Siglos nombrándome, y a nadie se le ha ocurrío preguntarlo.
Madeja: ¿Es usté un duende?
Tía Tomasa: Soy una señora que no sale en los papeles. Es parecío.
Tía Tomasa: Ea, pasar por mi escalera. Pero callás, no. Aquí se paga contando. ¿Qué se dice por ahí dentro?
* [Que me han dao por muerta]
    Espe: Que me he muerto. En mi velatorio dieron cinco causas, y no coincidían dos.
    Tía Tomasa: ¿Y tú con cuál te quedas?
    Espe: De trabajar.
    Tía Tomasa: Esa no te la va a creer nadie, hija.
* [Que el Inquisidor da trabajo]
    { trust_lucero == 2: Espe: Que el Inquisidor me ha ofrecío catorce pagas. Me está pasando el papel a limpio. | Espe: Que el Inquisidor me ha ofrecío catorce pagas. }
    Tía Tomasa: ¿A ti también? A mí me ofreció una torre.
    Espe: ¿Cuál?
    Tía Tomasa: Esta.
- Tía Tomasa: Con eso tengo yo pa la semana. Subir. Y pisar por lo seco.
-> END

=== adarve ===
Espe: Un farol en cada torre, y en medio ni un rincón. Esto es como cruzar el pasillo con tu madre despierta.
Madeja: De luz a luz hay trece pasos.
Espe: ¿Largos o cortos?
Madeja: De los míos.
-> END

=== torre1 ===
Espe: Hola, abuela. Cerradura de guardas, y con más años que la Giralda. Tú a mí no me conoces, pero yo a tu hija le he cambiao el bombín. # auto:5
-> END

=== torre2 ===
Al otro lao del muro alguien tose. Y luego, unas cartas dando en una sábana. # auto:4
Una voz de fuera: ¡Envido! # auto:1.6
Madeja: Fuera no hay na. Lo ponía el papel. # auto:2.8
Espe: Po na lleva buenas cartas. # auto:2.4
-> END

=== puertas ===
Puertas. Cientos. De casa, de cuadra, de convento, de ropero. Clavás unas con otras, de pie, de canto y del revés. Una valla hecha de puertas. # shot:camPuertas:lookPuertas:60 # codex:puertas_clavadas
Espe no dice na. Quita la mano de las ganzúas, pa que no suenen. # wait:1
Madeja: Las requisaron. Las que se movían después de la hora.
Espe: Esta es de un zapatero. Mira el roce, abajo. Le daba con el pie, porque llevaba las manos llenas.
Espe: Y esta tiene rayitas. Un chiquillo. Cuatro años, cinco, seis... # wait:0.8
Madeja: ¿Y siete?
Espe: Siete no hay. A los siete le quitaron la puerta.
Madeja: Con Dios. Con Dios. Con Dios. # face:madeja:puertasA
Espe: ¿Las vas a saludar a toas?
Madeja: Es que llevan ahí ni se sabe, y nadie las ha cerrao.
Espe: Mujer. Más cerrás no pueden estar.
Madeja: No. Una puerta clavá no está cerrá. Está castigá. # wait:0.8
Espe: Po alguna tendrá bisagras. Nadie clava seiscientas puertas sin cansarse en una. # cam:auto
Espe: El candil. Y ligerito, que esto se ve desde Camas.
-> END

=== frio ===
{ shuffle:
- Espe: Esta, no. Esta es de un ropero. # auto:2.4
- Espe: Tres clavos por bisagra. Qué saña. # auto:2.4
- Espe: Tú tampoco, guapa. Perdona. # auto:2.4
}
-> END

=== bisagras ===
La llama se para en una. Tiene el aldabón gastao, y no tiene número. # shot:camCasa:lookCasa:46
Espe: Esta. Bisagras de las buenas. Y engrasás. Con aceite de esta semana.
Madeja: ...
Espe: ¿Madeja?
Madeja: Ese bollo de abajo es mío. De la frente. Tenía dos años. # shot:camBollo:lookBollo:34 # wait:1.2
Espe: ¿Esta es la puerta de tu casa? # cam:auto
Madeja: Sí.
Espe: Clavos no le quedan. Se los han sacao por el otro lao, uno por uno, y con mucho cuidao.
Madeja: Mi madre dice que los clavos son de flojos.
Espe: «Dice».
Madeja: ...Dice. # wait:1
-> END

=== postigo_b ===
Espe: Tiene un ventanillo. Con permiso de la niña de la casa... # auto:3
Madeja: Tira pa ti, y luego parriba. Se atranca cuando va a llover. # auto:3.2
-> END

=== blanco1 ===
Se corre el ventanillo. Al otro lao hay un paraguas abierto. # sfx:door_creak # shot:camVentanillo:@blancowhite:44
El paraguas se levanta. Debajo hay un caballero de levita, negra cuando era nueva. # pose:blancowhite:alza # wait:0.8 # codex:blanco_white
Blanco White: Good evening. Buenas noches. Perdonen que no lo cierre: ahí dentro hace falta licencia, y me estoy dando el gusto.
Espe: Si no está lloviendo.
Blanco White: En Liverpool, esa frase no la ha dicho nadie.
Blanco White: Estoy mirando adelante a entrar.
Espe: ¿Adelante adónde?
Blanco White: I beg your pardon. Que me hace mucha ilusión. Se me mezclan. Salí un momento, en mil ochocientos diez.
Madeja: ¿Y no lo dejan?
* [¿Ha probao usté en otra puerta?]
    Blanco White: En las doce. En todas me piden un papel que solo lo dan dentro.
* [¿Qué se ve desde ahí?]
    Blanco White: La muralla. Por este lado es exactamente igual. No se lo digan a los de dentro, que se llevarían un disgusto.
- Blanco White: Yo nací en la calle Jamerdana. Me pasé treinta años escribiendo de esta ciudad, y en inglés. Es como dar un beso por carta.
Blanco White: En un soneto puse que la luz del día nos tapa las estrellas. Y que a saber qué nos estaba tapando la vida.
Espe: ¿Y qué era?
Blanco White: Ustedes. # wait:0.8
Blanco White: Retire la mano del ventanillo, si es tan amable. Viene el doctor, y examina todo lo que asoma.
-> END

=== fisico ===
Entra una mano con guante negro y una esponja de vinagre. Te coge la muñeca sin pedir permiso. # shot:camVentanillo:@fisico:46 # codex:peste
Físico: Frigida. Humida. Pulsus... el suyo. ¿Duerme?
Espe: Poco.
Físico: ¿Come?
Espe: De pie.
Físico: Difunta. La siguiente.
Espe: ¡Oiga, que yo estoy viva!
Físico: Eso es un síntoma.
Hace una cruz con tiza en una pizarra. Le queda poco sitio.
Físico: ¿Y la joven? Lengua. Mmm. Esta no está difunta.
Madeja: ¿No?
Físico: Esta está esperando. Para eso no tengo casilla.
-> END

=== difuntos ===
Detrás del médico hay un campo de gente echá en filas, cada uno en su sábana, mu derechos. Unos duermen. Otros juegan a las cartas sin incorporarse. # shot:camCampo:lookCampo:52
Una difunta: ¿Viene usté a echarse? Aquí hay un sitio. # shot:camCampo:lookDifunta:26
Espe: No, gracias. Yo sigo de pie.
Un difunto: Ya se le pasará. # shot:camCampo:lookCartas:28
Espe: ¿Ustedes de cuándo sois?
Una difunta: Del cuarenta y nueve. Del mil seiscientos cuarenta y nueve. # shot:camCampo:lookDifunta:26 # wait:0.8
Un difunto: Nos trajeron en carros. Muchos carros. Y una mañana ya no vino ninguno, y se quedó una tranquilidá... # shot:camCampo:lookCampo:46
Una difunta: Ya no hay bulla ninguna.
Espe: ¿Y no quieren ustedes entrar?
Una difunta: ¿A qué, hija? ¿A esperar en una silla? Pa eso espero echá. # shot:camCampo:lookDifunta:26
Un difunto: Y que estar muerto descansa mucho. Los que estáis malos sois ustedes, que no paráis. # shot:camCampo:lookCartas:28
Una difunta: Yo, lo único... Que me dejé la olla puesta. En San Gil, la tercera puerta. Si pasa usté por allí, mire a ver. # shot:camCampo:lookDifunta:22 # wait:1
Espe: Yo miro, señora. No se preocupe usté.
-> END

=== hilo ===
Madeja se ha quitao la madeja de la cintura. La pesa en la mano. # pose:madeja:bless # cam:auto
Madeja: ¿Está mu alto?
Espe: Cuatro metros. Tira fuerte y no pienses.
Madeja: ¿Y si no hay nadie?
Espe: Hay un señor con un paraguas. Peor no va a ser. # pose:madeja
La madeja pasa por encima de las puertas, colorá, soltando hilo. No se la oye caer. # shot:camHilo:lookHilo:54 # pose:madeja:throw # sfx:throw # wait:1.6
El hilo se tensa solo. Un tirón. Y luego trece, chiquititos. # pose:madeja:point # wait:1
Cuando vuelve la punta, trae un nudo: una lazá doble, mu apretá, con el cabo escondío. # pose:madeja:bless # sfx:pin_set
Espe: Eso no es de marinero. # cam:auto
Madeja: Eso es de mi casa. Así se atan las llaves. # wait:0.8
-> END

=== vecina ===
Al ventanillo se asoma una mujer. En el pelo lleva un hilo que fue colorao y ya es rosa. # shot:camVentanillo:@vecina:44
Vecina: A ver esa barbilla. ...Ay. Tú eres la que se quedó. # face:madeja:vecina
Madeja: ¿Quién le ha puesto a usté ese hilo?
Vecina: Maryam, la de las llaves. Sin preguntar.
Espe: No preguntan. Es de familia.
Madeja: ¿Dónde está?
Vecina: Aquí estuvo una pila de tiempo. Se sentaba ahí mismo, a sacarle los clavos a esta puerta con una cuchara. Decía: así, la que venga se la encuentra en condiciones.
Vecina: Y un día dijo: por esta no va a ser. Voy a probar otra. Y tiró por el camino, pegaíta a la muralla.
Madeja: ¿Y mi hermana? ¿Y mis tías?
Vecina: Cada una por fuera de la suya, por donde la echaron. Tu madre va de una en otra. Les lleva los recaos y les mira los cerrojos. Le da la vuelta a Sevilla como el que pasa lista.
Espe: ¿Están las siete?
Vecina: Las siete. La de la escoba da una guerra...
Madeja cuenta con los deos, mu despacio. Llega a siete, y se le quedan las dos manos abiertas. # shot:camCuenta:lookCuenta:44 # pose:madeja:count # wait:1.4
Vecina: ¿Le digo algo, cuando pase? # pose:madeja
Madeja: Dígale usté que no me he movío de mi sitio.
Vecina: ...Criatura. Que estás en la Macarena.
Madeja: Po dígale que me he movío. Pero poco. # wait:1
-> END

=== tijeras ===
# music:afiladores
Amolao: ¡Un hilo, Chiflo! ¡De un lao a otro de la muralla, y sin declarar! ¡Esto es una correspondencia de lo más pluscuamperfecta! # sfx:flute
Espe: ¡Madeja, recoge!
Amolao: Dice mi socio que es lana. ¡Lana merina! ¡A real el palmo! ¡Saca las tijeras, hijo, que esto es un corte y no lo nota nadie!
Madeja: Esas tijeras son las de mi casa.
Amolao: ¡Y mire usté cómo se las tenemos, señorita! ¡Ni una mella!
El Chiflo tiene el hilo entre las dos hojas. Mira a Madeja. Cierra la mano. El hilo sigue entero. # shot:camTijera:@chiflo:36 # face:chiflo:madeja # pose:chiflo:point # wait:1.2
Amolao: ¿Cómo que no cortan? ¡Si las afilaste tú el jueves! # cam:auto # sfx:flute
Amolao: ...Dice que está disgustadísimo. # wait:0.8
Amolao: ¡Faroles! ¡Aquí, a la valla! ¡Que lo que no corta mi socio lo cortará la autoridá!
-> END

=== torno ===
Otra vez el arco. Los faroles vienen por lo alto, de torre en torre. El torno está solo, y gira con un deo. # shot:camTorno:@madeja:48
Madeja le ha puesto el deo.
Espe: Madeja.
Madeja: Al otro lao están las siete. Es una vuelta. Una.
Espe: Y no se puede volver. Lo pone arriba, en grande. # wait:0.8
Espe: Si te vas, yo te aguanto la barrera. Y no te voy a decir na. Te lo digo pa que lo sepas.
Madeja: Me dijo: no te muevas de tu sitio hasta que yo vuelva. # wait:0.8
Madeja: No me dijo: vente. Dijo: hasta que yo vuelva. Y pa que vuelva...
Espe: Hay que abrir.
Madeja: Hay que hacer lo otro. Sí.
Quita el deo. Le cuesta más que tirar de un cerrojo. # pose:madeja # cam:auto
El del canario: Perdonen. Si ustedes no van a pasar, me toca a mí. # face:delcanario:espe
A él lo traen dos faroles. En el ventanillo sigue el paraguas. A Espe le queda una ganzúa buena, y tiempo pa una cosa.
* [Atrancar el torno. «De aquí no echan a nadie más.»]
    ~ extramuros = "torno"
    Espe: De aquí no echan a nadie más. # flag:extramuros:torno
    La ganzúa entra entre dos dientes, y se parte. Al torno le da hipo. Y se clava. # shot:camDiente:lookDiente:40 # pose:delcanario:point # sfx:pin_fail # shake:0.2
    Aduanero: ¡Avería en la mesa tres! ¡Que venga la mesa uno! # shot:camAveria:@aduanero:26 # face:aduanero:espe
    Se levanta corriendo. Y viene. # walk:aduanero:averia # wait:0.6
    El del canario: ¿Entonces me puedo ir a mi casa? # cam:auto # pose:delcanario
    Espe: Silbando.
    El del canario: ...¿Entero?
    Espe: Entero, miarma.
    En el ventanillo, el paraguas se inclina, como un sombrero. # shot:camVentanillo:@blancowhite:44 # pose:blancowhite:inclina # wait:0.8
    Blanco White: Well done. Por mí no se apuren. Tengo mucha práctica en no entrar.
* [Abrirle a uno. «¡El del paraguas, corra!»]
    ~ extramuros = "blanco"
    Espe: ¡El del paraguas, corra! # flag:extramuros:blanco
    La puerta de la casa de Madeja se mueve por primera vez desde aquella noche. Un palmo. Dos. No chirría. # shot:camAbre:lookAbre:46 # sfx:lock_open # door:casa:open # wait:1.4
    Un caballero entra de lao, cierra el paraguas y se queda con un pie en el aire. # wait:1.6
    Blanco White: ¿Ya?
    Espe: Ya.
    Blanco White: Pues no noto nada. ...Oh, dear. # wait:0.8
    Blanco White: Lo noto todo. # wait:0.6
    Madeja: Con Dios, puerta. # cam:auto # door:casa:close # sfx:door_slam
    Detrás, el torno hace clac. Una vez. Al canario se le oye ya por fuera. # shot:camClac:lookClac:54 # pose:delcanario:point # sfx:gate_slam # wait:1.6
    Espe: ...
    Madeja: Había tiempo pa una cosa.
    Espe: Ya lo sé.
- -> END

=== vuelta ===
Lejos del arco, por dentro, donde no llega ningún farol. Madeja se está trenzando el hilo. El nudo lo ha dejao arriba, donde se vea.
Espe: ¿Estás bien?
Madeja: No. # wait:0.6
Madeja: Pero están. Enfadás, seguro. Pero están.
{ extramuros:
- "blanco": Espe: ¿Y el del paraguas?
    Madeja: Camino de la calle Jamerdana. Va despacio, pa que no se le acabe.
    Espe: Al del canario le debo yo una puerta. Apúntamela.
- "torno": Espe: El del paraguas sigue ahí fuera.
    Madeja: Po son ocho. Ocho que tienen que entrar.
- else: Espe: Con la guerra que dan.
}
A Madeja le entra la risa. Sola, tapándose la boca con la trenza.
Espe: ¿Qué?
Madeja: «¿A usté quién la manda?» «Usté.» ¡Y dijo que ese era mu particular!
Espe: Madeja, que de eso hace un rato.
Madeja: Llevo tres mesas aguantándome.
Espe: Enga, a ver al ciego. Si alguien oyó lo que gritó tu madre en esa puerta, fue él.
Madeja: Santa Inés. Pallá. # music:organo # wait:1
Espe: Y apunta otra. Cosas que no existen: fuera.
Madeja: ¿Fuera?
Espe: Lo pone en un papel. Y está lleno de gente.
-> END
