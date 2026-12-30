// Capítulo 9 — La Giralda. Una torre que baja. Treinta y cinco rampas, según a quién se le pregunte, y una veleta al fondo.
VAR freed_mateo = false
VAR trato_con_medida = false
VAR mercy_ortiz = false
VAR by_ear = false
VAR giganta_forgiven = false
VAR c09_cuenta = 0
VAR fe_vida = false
VAR maravedis = false

=== llegada ===
# sfx:splash
{ fe_vida: Espe: Secas. De la Caridá salimos secas. «Por la cañería llegan ustedes antes». Por una fuente, Madeja. Como las ranas. | Espe: Tres horas de río negro pa salir por una fuente. Una fuente, Madeja. Como las ranas. }
Madeja: Es el Patio de los Naranjos. Aquí se lavaban los pies antes de rezar. Mi gente lo hizo. # sfx:key_jingle
Espe: Po yo ya voy lavá hasta el año que viene. Agua, frío y evasión: esto no lo cubre ni el seguro.
Madeja: Una, dos, tres... nueve. Siguen siendo nueve. La que hace diez está abajo del to. Se la tragó la Giganta en tiempos de mi bisabuela, pa que no la cogiera nadie.
Espe: La Giganta. La que en Triana se apartó y le dejó el paso a la Suprema. Esa.
Madeja: No se apartó. Se volvió. Llevaba toa la noche diciéndolo.
Espe: A mí me esposaron igual.
Madeja: Las liaron la noche de los faroles, pa que la Misa no tuviera con qué acabar. Y mientras estén liás, el viento sopla pal lao del Oficio, y ella con él. Hay que tocarlas. Las cuatro.
Espe: O sea: me fugo de comisaría, y lo primero que hago es ponerme a tocar las campanas. Discreta que soy.
-> END

=== paqui ===
Permanente, hombreras y un abrigo de guantes sueltos. Paqui te da la vuelta a la muñeca y te ata otra etiqueta encima de las que llevas. # sfx:page
Paqui: «Fugá, una, mojá.» ¿Tiene usté el resguardo de la cárcel?
Espe: Se me ha quedao en la otra chaqueta.
Paqui: Usté no tiene otra chaqueta. La otra la tengo yo desde el año dos mil once. ¿Ha visto usté mis gafas?
Espe: En la cabeza. Y en el cuello. Y ahí, y ahí.
Paqui: Esas son pa buscar las otras.
-> END

=== edicto ===
Un edicto del Santo Oficio, con el engrudo fresco. SE BUSCA. Esta vez el dibujo eres tú, hasta la oreja del lápiz. # sfx:page
Espe: Ojú. Por fin me han sacao bien, y es pa meterme presa.
Madeja: La recompensa son cuatrocientos maravedíes. Alguien ha tachao el cuatro y ha puesto un siete. Con otra letra.
Espe: Setecientos. A ese precio me entrego yo y nos vamos a medias.
Madeja: ...No. # auto:2.5
-> END

=== quinto ===
Delante de la torre hay una cinta blanca, un hombre con túnica romana y un silbato colgando, y en la mano un contador de los de la puerta de la Expo. # face:quinto:espe
Quinto: Treinta y cuatro. ¡Clic! No me hablen ustedes, que se me va. ...Ya se me ha ido. # sfx:pin_set
Espe: Perdone. ¿Esto está cerrao?
Quinto: Precintao. Por la autoridá. Quinto, pa servirla. Año ciento treinta, cantero. Yo vine con las piedras: cogieron mi lápida pa los cimientos y yo venía pegao.
Espe: Otro Quinto. ¿Usté también por ser el quinto?
Quinto: El tercero. Mi padre tampoco contaba bien.
Madeja: ¿Y qué cuenta usté?
Quinto: Las rampas, hija. Toas las noches, desde hace mil y pico años las piedras y ochocientos las rampas. Y no me ha salío nunca el mismo número. Ayer, treinta y seis. Antié, treinta y cuatro. Esta tablilla la tengo borrá de borrar.
Espe: Son rampas. No se mueven.
Quinto: Eso digo yo. Bájenlas ustedes y cuéntenmelas. A cambio miro pa otro lao cuando le hagan ustedes a esa puerta lo que le vayan a hacer. # sfx:coin
* [Trato hecho]
    Espe: Trato. Contar rampas, tarifa plana.
    ~ c09_cuenta = 1
* [Que las cuente ella]
    Espe: Yo cuento pasadores. Las rampas, la niña, que cuenta de trece en trece y no se cansa.
    ~ c09_cuenta = 2
- Quinto: Y acuérdense: aquí to es al revés que Arriba. Pa llegar a lo alto hay que bajar.
Madeja: Y lo que baja, lo hizo mi gente. Rampas, y no escalones, pa que el almuédano llegara a caballo.
Espe: A caballo. Y yo con los calcetines chorreando.
-> END

=== torre_abierta ===
Espe: Enga, bonita, que te han puesto una cinta y ni has cenao. Ea. ¿Ves? # sfx:lock_open # auto:4
Quinto: Yo no he visto na. Estaba contando nubes. No hay nubes. Cero. Mira, eso sí me ha salío. # auto:5
-> END

=== galeria ===
Un pozo cuadrao de ladrillo, setenta metros pa abajo. Y dando vueltas por la paré, una rampa y otra rampa y otra. En cada esquina, un farol blanco.
Espe: Madre mía. Es una lavadora. Una lavadora de ladrillo.
Madeja: Han apagao los faroles de las rampas y han puesto uno de ellos en cada descansillo. Pa que nadie doble una esquina sin que lo vean.
Espe: Po entonces la cosa es fácil. En las rampas, a oscuras. En las esquinas, deprisa. Y cuando suba alguien, nos metemos donde quepamos.
Madeja: Por fuera hay cuartos colgaos. Mi bisabuela decía que eran pa guardar los caballos cansaos.
Espe: Y si hace falta que miren pa otro lao, una naranja por el hueco. Setenta metros de naranja. Eso tiene que sonar a gloria.
-> END

=== mirador1 ===
Espe: Espérate. Cucha. ¿To eso es la ciudá? # auto:3
Madeja: To eso. To lo que Arriba han ido dando por perdío, que es más que lo que les queda. Las luces blancas son de ellos. Cuando yo era chica no había ninguna. # auto:6
Espe: ...Vámonos, que me pongo tonta. Van dos rampas. # auto:3
Madeja: Una. Esta es la una. # auto:2.5
-> END

=== agua1 ===
Madeja: ¡Agua! Suben dos. Un cuarto, a la vuelta de la esquina. # auto:3.5
Espe: La pareja. Pégate a la paré y no tintinees. # auto:3
-> END

=== control ===
Espe: Quieta. En la esquina de abajo hay una barrera. Y detrás de la barrera, una sotana mu planchá. # shot:camControl:@benitez:34
Benítez: ¡Control de rampas! ¡Documentación! ...Buenas noches, puerta. Documentación. ¿No tiene? Tiene usté derecho a confesar.
La puerta no confiesa. Benítez le sella la hoja y la saluda. Al darse la vuelta se le engancha la espada en la sotana. # sfx:staff
Madeja: Le está haciendo la ficha a una puerta cerrá. Eso es falta de respeto.
Espe: De ahí no se mueve ni con agua caliente. Hay que darle un ruido, y que sea abajo. Por los arcos se ve el hueco. Tira una naranja, y cuando baje a mirar, bajamos detrás de él.
Madeja: ¿Detrás? ¿Y cuando vuelva?
Espe: En la esquina de después hay otro cuarto. Nos cruza por delante y no nos ve. Es de primero de cerrajera.
-> END

=== naranja_hueco ===
Benítez: ¡Ruido en el hueco! ¡Artículo cuarto: to ruido se persigue hacia abajo! ¡Farol catorce, procedo! # auto:4.5
-> END

=== hamete ===
Un cuarto lleno de campanas envueltas en paño negro, cada una con su etiqueta. PRECINTAO. Entre las campanas, un hombre con turbante y chándal de los ochenta, y un megáfono en la mano. # face:hamete:espe
Hamete: (mu bajito, por el megáfono apagao) Buenas noches.
Espe: ¿Por qué habla usté así?
Hamete: Porque está prohibío lo otro. Hamete, almuédano, año mil ciento noventa y ocho. Yo estrené esta torre. Subía en burro. Ojú, el burro, qué esaborío.
Madeja: ¡Usté llamaba desde aquí! Mi abuela decía que se le oía en Dos Hermanas. # face:madeja:hamete
Hamete: En Utrera, con viento bueno. Y luego me pusieron campanas. Ochocientos años de vecinas dando la hora encima de mi siesta. Las odiaba a muerte.
Hamete: Y ahora están liás, y no pego ojo. ¿Usté sabe lo que es una campana callá? Es como una suegra callá. Algo pasa.
Espe: Las vamos a tocar. Las cuatro grandes de abajo.
Hamete: ...¿Fuerte?
Espe: Pa que las oigan en Utrera.
Hamete: Po cuidao, que la rampa de aquí abajo se cayó. Por eso el Quinto no acierta: unos días la cuenta y otros no. Usen el andamio del Oficio, el que cuelga del hueco.
-> END

=== hamete_mas ===
Hamete: ¿No traerá usté un caramelo de eucalipto? Desde mil doscientos cuarenta y ocho pidiéndolo.
Espe: Tengo un tornillo y un tíquet de aparcamiento.
Hamete: Deme el tíquet.
-> END

=== andamio_peso ===
Un tablón de lao a lao del pozo, colgao de cuatro cuerdas. Espe lo pisa. No baja. Sube un deo.
Espe: Va con contrapeso. Está puesto pa bajar campanas, no señoritas. Nos falta peso. {by_ear: Suena a que faltan dos, y no gordas.}
Madeja: Yo llevo cuatrocientas once llaves.
Espe: Po ni por esas. En el cuarto hay dos campanas chicas que ya están apartás. Las traemos, y pa abajo.
-> END

=== mateo_peso ===
En la punta del tablón hay un romano de piedra, sentao como quien espera el autobús. En el hueco del brazo, el nío. # face:mateo:espe
Mateo: Buenas noches. Me he parao a descansar las rodillas.
Espe: ¡Mateo! ¿Usté no iba pa la Puerta de Triana?
Mateo: A mano derecha. Y me salió esto. Venga, subirse, que esto baja con peso, y peso es lo único que a mí me han dejao.
Madeja: Nos ha ahorrao usté dos campanas. Gracias.
Mateo: Las gracias, al nío. Son tres huevos y la madre. To suma.
-> END

=== carga_una ===
Espe: Una. Pesa como un lavavajillas. # auto:2.5
-> END

=== carga_dos ===
Espe: Y dos. Cien euros la mudanza, y eso porque no hay ascensor. Porque el ascensor es esto. # auto:4
-> END

=== bajando ===
Espe: No mires pa abajo. # auto:2.5
Madeja: ¿Por qué? Abajo es arriba. Tendría que no mirar pa arriba. # auto:3.5
Espe: ...Po no mires. # auto:2
Madeja: Antié dijiste que esto era una lavadora. ...Porque da vueltas. Y porque estamos mojás. # auto:4
Espe: Fue hace un rato, Madeja. # auto:2
Madeja: Es mu bueno. # auto:2
-> END

=== cuenta_mitad ===
Espe: ¿Por cuál vas tú? # auto:2
Madeja: Un trece y cuatro. ¿Tú? # auto:2.5
Espe: Yo iba bien hasta la campana. # auto:2.5
-> END

=== reja ===
Una reja de lao a lao de la rampa. De este siglo no es. De ninguno bueno. # sfx:gate_slam
Espe: Hola, guapa. Cuatro pasadores y mal genio. ¿Quién te ha puesto aquí a ti?
Madeja: Calla. Arriba. Vienen bajando.
{ mercy_ortiz: Ortiz: Más despacio, Benítez, que yo tengo los pies de mil ochocientos ocho. | Ortiz: Dese prisa, Benítez, que hay que cerrar la vuelta y mañana cobro la pensión. } # auto:4
Benítez: ¡Rampa diecisiete, y sin novedá! ¡Rampa dieciocho, y sin novedá! # auto:4
Espe: {by_ear: Vale. Cierro los ojos y escucho, como dice el maestro. Do, mi... y pasos. | Vale. Manos quietas, Espe. Que esto lo has hecho con un perro detrás.}
-> END

=== ortiz_paga ===
Ortiz: Espérese usté, Benítez. Aquí huele a pipas. # auto:3
Benítez: Son las suyas, mi alguacil. # auto:2.5
Ortiz: Po hay que levantar acta. Siéntese. Formulario de cáscara, por triplicao. Con buena letra. Despacito. # auto:4.5
Madeja: Lo está haciendo aposta. # auto:2.5
Espe: Ya lo sé. Calla y que no se entere él. # auto:2.5
-> END

=== reja_abierta ===
Espe: Pasa, pasa, pasa. Y ahora, lo tuyo. # auto:2.5
Madeja: Con Dios. # auto:2 # sfx:gate_slam
Benítez: ¡Mi alguacil! ¡La reja! ¡Está cerrá! # auto:3
Ortiz: Las rejas están cerrás, Benítez. Es a lo que se dedican. Vámonos pa arriba. # auto:4
-> END

=== pareja ===
Madeja: Aquí ya no han dejao ni un farol en las rampas. Suben de dos en dos, y vuelven a bajar. # auto:4.5
Espe: Hay cuartos a la vuelta de dos esquinas. Y donde no haya cuarto, lo oscuro de en medio. Sin correr. # auto:4.5
-> END

=== mirador2 ===
Madeja se para en el arco. La ciudá está ahora por encima. # face:madeja:espe
Madeja: Mi madre me trajo una vez a esta ventana. Me dijo: esto es to lo que tú cierras. Y me pareció mu poco trabajo.
Espe: ¿Y ahora?
Madeja: Ahora miro lo de fuera. La muralla acaba allí, y ella está del otro lao. Ca vez que cierro una puerta me da por pensar a cuál de las dos estoy dejando en la calle.
* [Te está oyendo]
    Espe: Con lo que chilla tu familia pa cerrar una puerta, tu madre te está oyendo. Tu madre y Utrera.
* [Cierra lo que haga falta]
    Espe: Tú cierra lo que haga falta. Que yo ya voy detrás haciendo lo otro.
    Madeja: ...Has dicho «lo otro».
- Madeja: Gracias.
Espe: Eso no te lo cobro. Tira, anda.
-> END

=== abajo ===
Espe: Y... treinta y cinco. ¡Treinta y cinco! Contando la que se cayó. ¿Tú?
Madeja: Dos treces y nueve.
Espe: Treinta y cinco. Dos personas, el mismo número. Al Quinto le va a dar algo.
Madeja: Escucha. Eso es ella. # sfx:gate_creak
-> END

=== giganta ===
Cuatro arcos, cuatro campanas liás en paño negro. En medio, encima de un gozne, dos metros y medio de bronce verde, de espaldas. Lleva una citación pegá en el escudo y un hilo colorao en un deo.
Giganta: Sopla de poniente: no tendrían que haber venío. # sfx:gate_creak
Espe: Buenas noches. Yo también me alegro.
Giganta: Perdón por la espalda. No la elijo.
Espe: Mira, eso te quería yo preguntar. Porque a mí en Triana me diste tú la espalda, y por esa espalda me llevaron presa.
Giganta: Sí. Rolé.
Espe: ¿Ya está? ¿«Rolé»?
Giganta: Soy una veleta. Me hicieron en mil quinientos sesenta y ocho pa que señalara de dónde viene el viento. Lo señalo. No me hicieron pa tener razón. Cuando me vuelvo es que viene algo: pa eso sirvo.
El bronce gira medio palmo, chirría, y se para. Tres palomas giran con ella. # sfx:gate_creak
Giganta: Fuera. ...No se van. Llevo cuatro siglos y medio diciéndoselo.
Madeja: ¿Te pagaron?
Giganta: No. Me trajeron un papel. Una citación. «Preséntese usted del lado que corresponda.» Con sello. Y el viento venía de allí. ¿Quién discute con un sello y con el viento?
Espe: Yo. Tos los días.
Giganta: Ya. A mí eso me gusta de ti. Cuando sopla de levante me gusta mucho. Ahora, un poco na más.
Madeja: Te até un hilo.
Giganta: Lo llevo. Mira. Me han dicho que me lo quite. He dicho que sí. No me lo he quitao. Es lo único que no gira conmigo.
Se queda callá. Allí abajo, sin viento de cara, se le oye el hueco del pecho. Dentro suena una cosa chica, de metal. # sfx:key_jingle
Espe: Eso que suena es nuestro.
Giganta: Es de su bisabuela. Me dijo: trágatela y no se la des a nadie. Con este viento, se la daría al Oficio. Me da mucha pena. Se la daría igual.
Giganta: Así que no me lo pidan por favor. Pedir no pesa. Cámbienme el viento.
Madeja: Las campanas.
Giganta: Cuatro. Cuando suenan las cuatro, sopla de levante. Está escrito en el gozne. Vendrán a por ustedes a la primera. Y yo no voy a poder ayudar. Voy a estar mirando pa el otro lao.
Espe: Eres la persona más sincera que he conocío aquí abajo. Y me da un coraje que no veas.
-> END

=== plan ===
Madeja: Yo me quedo con ella. Si te cogen, cierro algo. # auto:3
Espe: La del norte está liá con cuerda: se corta. La del sur la tienen amarrá al torno de fuera. # auto:4.5
-> END

=== suena1 ===
Giganta: Sopla de... No. Sopla de poniente. Pero me lo he pensao. # auto:4
Benítez: ¡Una campana! ¡Una campana sin licencia! ¡A la terraza! # auto:3.5
Espe: Doscientas ganzúas, dos horquillas y una campana. Esto en la vida laboral no lo pongo. # auto:3.5
-> END

=== suena2 ===
Giganta: Sopla... del sur. Tengo una opinión nueva. Es rara. No la digo. # auto:4.5
Hamete: (por el megáfono, encendío) ¡SE OYE! ¡SE OYE DESDE EL CUARTO! ¡MÁS FUERTE, HIJA! # auto:4
Espe: Dos. A levante hay un andamio. Pa arriba. # auto:3
-> END

=== suena3 ===
Giganta: Perdón. Voy a girar. Apartarse de la palma. # auto:3 # sfx:gate_creak
Madeja: ¡Queda la de poniente! ¡Esa no está atá, Espe! ¡Pesa! ¡Hay que cogerla cuando viene! # auto:4
-> END

=== levante ===
La cuarta campana. Los faroles se encogen, se ponen azules de frío, y se apagan. Por la escalera del aire sube algo que huele a romero y a tierra caliente. # sfx:wind_gust
En la ciudá se abre una ventana. Luego, trece. Alguien, en la calle, pregunta qué hora es. No lo había preguntao nadie en toa la noche.
Giganta: Sopla de levante. # sfx:gate_creak
Gira. Cuatrocientos cincuenta años de bronce dan la vuelta despacio, y por primera vez esta noche le ves la cara. # face:giganta:espe
Giganta: Sopla de levante: hola.
Espe: Hola, guapa.
Giganta: ¿Dónde están los del farol? Ya no me caen bien.
Tose. Suena a olla vacía. Tose otra vez, y le cae en el escudo una llave de bronce con dos deos de verdín. # sfx:coin
Giganta: Tomen. Perdón por las babas. Son aceite.
Madeja: ...Diez. De trece, me faltan tres. # sfx:key_jingle
Giganta: En Triana hice mal. Con aquel viento hice bien. Con este, mal. Este es el que me gusta a mí. Dime tú qué se hace con eso.
* [Perdonarla]
    ~ giganta_forgiven = true
    Espe: Na. Se hace na. Eres una veleta y me avisaste. La tonta fui yo, que me puse detrás. Estás perdoná.
    Giganta: ¿Sin papel?
    Espe: Sin papel, sin sello y sin IVA.
    La Giganta no sabe dónde poner la palma. Una paloma se le sube encima, y por una vez no dice na.
* [Hacerle la factura]
    ~ giganta_forgiven = false
    Espe: Se hace una factura. Una detención, doscientas ganzúas requisás, una noche en el calabozo y un río. Y la niña, que se fiaba de ti: eso va aparte.
    Giganta: ¿Cuánto es?
    Espe: Una. Cuando yo te llame, vienes. Sople lo que sople.
    Giganta: Sople lo que sople. Eso no lo he hecho nunca. ...Apúntamelo.
- Giganta: Les debo un viento. Lo digo ahora, que sopla bien. Que se me quede escrito.
Madeja le mira el hilo del deo, y le hace otro nudo. # face:madeja:giganta
Madeja: Escrito.
Giganta: Las dos que faltan están debajo de la calle Sierpes. Las tiene el que duerme ahí.
Espe: ¿Quién duerme en la calle Sierpes?
Giganta: La calle Sierpes.
Espe: ...Ojú. «Cosas que no existen». Hoja nueva.
-> END

=== salida ===
Quinto: ¡Un momento! ¡Un momento, que he bajao corriendo! ¿Cuántas? # sfx:pin_set
{ c09_cuenta == 2: Madeja: Dos treces y nueve. | Espe: Treinta y cinco. Y la niña, lo mismo. }
Quinto: Treinta y cinco. ...¿Contando la caía?
Espe: Contando la caía. Que se haya caío no quiere decir que no sea una rampa.
Quinto se sienta en el suelo. Escribe el número en la cera. Lo mira. No lo borra. # pose:quinto:sit
Quinto: Mil ochocientos noventa años. Treinta y cinco. ...¿Y de subía, serán las mismas?
Espe: Quinto. No.
Madeja: Espe. La trampilla. Está cerrá.
Espe: Eso tiene arreglo. ¿Y luego la cierras tú?
Madeja: Luego la cierro yo. Con Dios, Giganta.
Giganta: Con Dios. No me vuelvo: ya estoy vuelta.
-> END

=== justa_rufina ===
Justa: ¡Quilla, que se mueve! ¡Aprieta! # auto:3
Rufina: ¡Si estoy apretando! ¡Que en el terremoto pesaba menos! # auto:3.5
Justa: ¡No mires pa abajo! ¡Y la muchacha, que toque, que toque! # auto:3.5
-> END

=== colon ===
Un caballero sentao encima de una maleta, con cinco etiquetas de viaje colgás de la capa. A su lao, cuatro heraldos de bronce se frotan los hombros. # face:colon:espe
Colón: Signora. Usted abre, se le ve en las manos. Ábrame questo y mire si estoy dentro. # cam:auto
Espe: ¿Y usté no lo sabe?
Colón: Con tanta mudanza, uno pierde cosas. Valladolid, Sevilla, Santo Domingo, La Habana y otra vez Sevilla. He viajado más de muerto que de vivo. Y con mejor comida.
Espe le da media vuelta a una caja de plomo. Se asoma. # sfx:lock_open # shot:caja:cajaMira:40 # flag:c9_caja:1
Espe: Hay... una mijita. ¿Esto es to? # cam:auto
Colón: Poco, pero estoy. Cierre, cierre, que me vuelo. # sfx:lock_shut # codex:sepulcro_colon # flag:c9_caja:0
Espe: ¿Y usté de dónde es? Que no le pillo el acento.
Colón: Del mar.
Espe: ¿Y antes del mar?
Colón: De la orilla.
{ maravedis: Espe: Hay un vigía en Triana que dice que la tierra la vio él. Y que los diez mil maravedís los cobró usté. | Espe: Vamos, que no lo va usté a decir. }
{ maravedis: Colón: ...¿Oye usted qué viento? Precioso, el viento. ¡Heraldos! ¡Arriba, que nos mudamos! | Colón: Signora, llevan cinco siglos preguntándolo en ocho idiomas. Si lo digo, ¿quién va a venir a verme? }
Los cuatro heraldos se miran. Uno escupe en las manos. # shot:hera:heraMira:48 # flag:c9_heraldos:1
-> END

=== hernando ===
Un señor con anteojos y una pluma en cada oreja le pasa el deo al lomo de una fila de libros que no se acaba. # face:hernando:espe
Hernando: Quince mil trescientos sesenta y nueve. Falta uno. ¿Ha devuelto vuestra merced todo lo que le prestaron? # cam:auto # pose:hernando
Espe: ¿A mí quién me ha prestao na?
Hernando: Eso dicen todos. Hernando Colón, para servirla. Los quise tener todos: los buenos, los malos y las coplas de ciego. Y en cada uno apunté dónde lo compré, qué día y cuánto me costó. # codex:hernando_colon
Espe: Eso es una factura.
Hernando: ¡Eso es una factura! Cinco siglos esperando que alguien lo entendiera.
Espe: ¿Y el de la maleta es familia?
Hernando: Mi padre. Él descubre. Yo ordeno. Alguien tenía que quedarse en casa.
Espe: ...En segundo de la ESO saqué un libro del instituto. «Cerraduras y candados». No lo he devuelto.
Hernando se quita la pluma de la oreja derecha. La mira mucho rato.
Hernando: ¿Lo ha leído?
Espe: Me sé hasta las erratas.
Hernando: Entonces, devuelto. Quince mil trescientos setenta. # sfx:page
-> END

=== colgaos ===
Del techo de la nave cuelgan un colmillo de elefante, un bocao y una vara. Entre el colmillo y el bocao hay un hueco de cuatro metros, con las cadenas puestas. # sfx:gate_creak
Colmillo: Niña. ¿Tú has visto a un cocodrilo con turbante? # shot:colm:colmMira:44
Espe: En las Gradas. Me ha dao una carta. # cam:auto
Los tres dejan de columpiarse. # shot:hueco:huecoMira:62 # flag:c9_colg:1
Bocado: ¿La ha soltao? # shot:boca:bocaMira:44
Espe: {trato_con_medida:Con acuse de recibo. Pa|Pa} cuando haya camino. # cam:auto
Vara: Setecientos sesenta y tantos años con ella en el bolsillo. Y se ponía a llorar cuando la tocaba, y decía que era de la humedá. # shot:vara:varaMira:44
Colmillo: Veníamos tos en el mismo barco, a pedir la mano de una infanta. Dijeron que no. A nosotros nos colgaron, y tan a gusto: se ve entrar a la gente. # shot:colm:colmMira:44
Espe: ¿Y el bocao de quién es? Porque caballo de ese tamaño no hay. # cam:auto
Bocado: De la jirafa. No preguntes por la jirafa. # shot:boca:bocaMira:40
Las cadenas vacías se mueven solas. En la nave no corre aire. # sfx:gate_creak # shot:hueco:huecoMira:62 # flag:c9_colg:2
Vara: Dile que aquí tiene el sitio. Que no lo ha cogío nadie. # shot:vara:varaMira:44
Colmillo: Y que el «no» no era suyo, hija. Que él na más que lo traía. # shot:colm:colmMira:40
-> END
