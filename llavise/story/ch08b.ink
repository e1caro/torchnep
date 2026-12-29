// Capítulo 8b — La Caridad. La casa que recibe, el libro de los que llegan y un papel firmao por el peor hombre del mundo.
// Escrito en andaluz, según la guía de STORY.md. Las variables se guardan solas en el juego.
VAR fe_vida = false
VAR murillo_visto = false
VAR registro = "none"
VAR mercy_ortiz = false

=== andas ===
Un techo. Se mueve. Cuatro velas, una campanilla y olor a ropa mojá. # sfx:bell_small
Facundo: Cuidaíto con el escalón, hermanos, que la difunta viene dormía.
Espe: ¿Qué difunta?
Facundo: Chist. Que la va usté a desvelar.
Bernardo: ¡Una limosna pa esta pobrecita, que la hemos sacao del río! # sfx:bell_small
Espe: Oiga. Que yo no estoy muerta. Que lo que estoy es chorreando.
Facundo: Claro que sí, reina. Tú échate.
Espe: Bájeme usté de aquí.
Bernardo: ¿Qué dice?
Facundo: Que la baje.
Bernardo: Dile que ahora mismo. A la difunta no se la contraría.
No la baja nadie. Le remeten la manta. # wait:0.6
Espe: El velatorio, el Registro y esto. Tres entierros llevo, y no me han dejao hablar en ninguno.
Madeja: Estoy aquí detrás, Espe. # shot:camCortejo:@madeja:36
Madeja va la primera del duelo, chorreando también, con una vela más grande que ella.
Espe: ¿Y tú qué haces con eso?
Madeja: Me han preguntao si era de la familia. He dicho que a cuenta. Y me han dao la vela.
Espe: ¿Pero esta gente quién es?
Madeja: La Caridá. Recogen a los del río. Si te bajas y te ven, te vuelven a acostar. Al señor de Utrera lo llevan acostao cuatro veces.
-> END

=== bajarse ===
Madeja: Cuando toca la campanilla, cierran los ojos y rezan. Son buenísimos. Se tiran un rato. # auto:4.5
-> END

=== bajarse_visto ===
{ shuffle:
- Facundo: ¡Uy, que se nos ha levantao! ¡Ea, ea! ¡Pa arriba! ¡Y la mantita! # auto:3.4
- Bernardo: Se levantan mucho, los primeros días. Es la costumbre. # auto:3.4
- Facundo: ¿Quieres agua, corazón? No, agua no. Perdona. # auto:3.4
}
-> END

=== bajarse_fin ===
La comitiva dobla la esquina, con sus velas, su campanilla y las andas vacías. No se ha enterao nadie. # shot:camCortejo:cortejo:46
Bernardo: Hermano, esta pesa cada vez menos.
Facundo: Eso es de tanto rezarle.
Espe: Ea. Ya me pueden enterrar tranquilos. # cam:auto
-> END

=== sopa ===
Una sala larga, con camas a los dos laos. En las camas, gente de camisón con un tazón en la mano y cara de haberse equivocao de autobús. # shot:camSala:salaFondo:58 # codex:caridad
Facundo: ¡Otra que viene del río! Siéntese, corazón, que esto levanta a un muerto. ...Es un decir. # cam:auto # flag:cari_sopa:1
Espe: ¿Usté no era el de las andas?
Facundo: Yo soy el que haga falta.
Purificación: ¿Esto lleva jamón? Es que el médico me tenía quitao el jamón. ...Bueno. Ahora que venga él y me lo quite.
Un señor con una linterna le alumbra a Espe el sitio, sin que se lo pida nadie.
Acomodador: Fila siete, butaca tres. Yo era de un cine de verano. A mí no me ha pasao na, ¿eh? Un lunes había pantalla, y el martes había pisos.
Eusebio: A mí me dieron por muerto en la ventanilla. Voy a cobrar la pensión y me piden la fe de vida. Y le digo yo a la muchacha: «Si estoy aquí». Y me dice: «Eso no es un papel».
Espe: ¿Y qué hizo usté?
Eusebio: Firmar. Donde me dijo. Y era el parte de defunción.
Facundo: ¿Y tú, hija? ¿De qué ha sío? Que hay que ponerlo en la cama.
+ [De la calor]
    Espe: De la calor, dicen.
    Facundo: Uy, qué mala. Esa cama tiene ventana.
+ [De trabajar]
    Espe: De trabajar. Lo dice mi vecino, que no ha trabajao nunca.
    Facundo: Po aquí se te ha acabao. ¿Me pasas esos platos?
+ [De na, que estoy viva]
    Espe: De na. Que estoy viva, padre.
    Facundo: Eso ponme. «De na.» Ay, qué lástima, y tan joven.
- Madeja se ha bebío su sopa y la de al lao. Está mirando el fondo del tazón.
Madeja: Nadie me ha pedío la cédula.
Facundo: Aquí se pide lo otro. ¿Repites?
-> END

=== manara1 ===
En la puerta de la iglesia hay un señor mu flaco, de negro, con una cruz colorá en el pecho y una escoba. Está barriendo una lápida. # shot:camLosa:@manara:46
Mañara: Pise usté, pise. Está puesta en la puerta pa eso. # cam:auto
Espe: ¿Eso es una tumba?
Mañara: La mía. Lea, lea, que la redacté yo.
Espe: «Aquí yacen los huesos y cenizas del peor hombre que ha habido en el mundo». ...¿Y qué barre usté? # shot:camLetras:losaLetras:40
Mañara: Las cenizas. To los días. Y no sale na. # cam:auto # codex:manara
Mañara: Escribí un libro, hija. Que somos polvo. Que somos gusanos. Un gusano en cada página. Me traen aquí, abro los ojos, y to el mundo estupendamente. Tres siglos y medio llevo con la cara colorá.
Espe: Qué corte.
Mañara: Ni un gusano. Lo tengo mirao.
Espe: Yo vengo de mi entierro. Del tercero.
Mañara: ¡No me diga! Siéntese. Yo uno na más, pero lo vi entero. De noche, en la calle del Ataúd. Paro a uno y le pregunto que a quién llevan. Y me dice: «A don Miguel Mañara».
Espe: A mí me lo dijo un gruista.
Mañara: ¿Y qué dijeron de usté?
Espe: Que era una bellísima persona.
Mañara: Lo mismo dijeron de mí. Fíjese usté si es de fiar.
Madeja: ¿Usté es don Juan?
A Mañara se le para la escoba. # wait:0.6
Mañara: No, señora. Cuando se imprimió esa comedia tenía yo tres años. Sería yo malo, pero no me daba tiempo.
Espe: Y lo de «peor hombre del mundo» yo lo iría mirando. En Triana hay un fraile que le viene pisando los talones.
Mañara: Ese título es mío. Está en piedra.
-> END

=== manara2 ===
Espe: Ese fraile me ha apuntao por difunta. Con su hora y to.
Mañara: En Triana apuntan a los que hay que dar por muertos. Aquí apuntamos a los que llegan. Son dos libros. Y yo daría un brazo por que dijeran lo mismo.
Espe: ¿Y el de usté se puede ver?
Mañara: Está en la sacristía, en un arca de tres llaves. Una cada hermano, pa que no la pueda abrir uno solo. La de Bernardo está con la campanilla. La de Facundo, en la sopa.
Espe: ¿Y la suya?
Mañara: La tiré al río, por no caer en la tentación. Y no me acuerdo de cuál era.
Tres golpes en la puerta de la calle. Mu educaos. # sfx:crate # flag:cari_golpes:1 # shot:camCalle:ortizF:40
Ortiz: ¡Ave María! ¡Santo Oficio! ¿Se puede?
Mañara: ¡No! # cam:auto
Ortiz: ¡Po me espero! # shot:camCalle:ortizF:40
Madeja: ¿Y se espera? # cam:auto
Mañara: En esta casa el Oficio llama tres veces, y entre llamá y llamá, un credo. Lo firmamos en 1834. Es un credo largo.
Benítez: ¡Mi alguacil! ¡Que en la iglesia sí se puede entrar! ¡A rezar! # flag:cari_entran:1 # shot:camIglesia:puertaIglesia:44
Mañara: ...Ese muchacho va a llegar lejos. Vayan ustedes por la sombra. # cam:auto
-> END

=== ictu ===
Al fondo, al lao de la puerta de la calle, un cuadro con un esqueleto. Le tiene puesta la mano encima a una vela. # shot:camIctu:ictu:38 # codex:ictu
Mañara: «En un abrir y cerrar de ojos», se llama. La muerte apagando una vela. Aquí, como no le hacía efecto, la vuelve a encender. Y así está la criatura. # cam:auto
Se apaga la vela pintá. Y se apagan toas las de la iglesia. # shot:camIctu:ictu:38 # flag:cari_vela:1 # wait:0.8
Espe: O sea, que cuando ese apaga, corro. # cam:auto
Mañara: Y cuando encienda, rece. Que aquí el que reza no llama la atención.
-> END

=== ictu_ronda ===
{ shuffle:
- Benítez: Ave María purísima. Detrás del púlpito, nadie. Sin pecado concebida. Debajo del banco, tampoco. # auto:5
- Familiar: Líbranos del mal. ...¿Tú has mirao en el confesionario? # auto:3.6
- Benítez: Ruega por nosotros. Farol siete, a la capilla. Ruega por nosotros. Farol nueve, conmigo. # auto:4.6
}
-> END

=== ictu_visto ===
Benítez: ¡Amén! ¡Digo, alto! # auto:2.2
-> END

=== pintores ===
Delante del cuadro de enfrente hay dos señores. Uno, redondo, con la bata llena de pintura. El otro, de negro, con un trapo en la nariz. # shot:camPintores:finis:52
Valdés Leal: Un obispo. Comío. Seis semanas me llevó el gusano chico. Y ahora me dicen que gusanos no hay. # cam:auto
Murillo: Compadre, esto hay que verlo con la mano en la nariz.
Valdés Leal: Tres siglos y medio. La misma gracia.
Murillo: Y se ríe la muchacha. ¿Ves? # codex:pintores
Espe: Perdone usté. Es que es verdá.
Murillo: Bartolomé, pa servirla. Los de los pobres son míos. Bueno: los huecos. Cuatro se me llevó un mariscal francés. Tengo uno en Londres, otro en Washington, otro en Otawa y otro en San Petersburgo.
Murillo: Yo, que pa ir a Madrí me tuvieron que empujar. Y mis cuadros, con abrigo.
Valdés Leal: Los míos no se los llevó nadie. # wait:0.8
Murillo: Hombre, es que el tuyo quita las ganas de cenar.
{ murillo_visto:
    Espe: ¿Se encontró usté?
    Murillo: ¡La del callejón! No. Voy ya por Mateos Gago. Si me ve usté, avise.
- else:
    Espe: ¿Usté no tendrá una tumba en mi plaza? En la de Santa Cruz.
    Murillo: ¡Ahí debajo estoy! O estaba. Tiraron la iglesia y no me encuentra nadie. Si me ve usté, avise.
}
Benítez: Santa Bárbara bendita... ¡La sacristía está cerrá, mi alguacil! ¡Por dentro! # flag:cari_salen:1 # shot:camIglesia:puertaIglesia:44 # auto:3.4
Valdés Leal: Esa no va con llave. Va con la balanza. En este plato, «ni más». En este otro, «ni menos». El día que se quede derecha, se abre. No se ha quedao nunca. # shot:camBalanza:balanzaM:46
Murillo: Porque le echas sermones. Échale pan. # cam:auto
-> END

=== balanza_mas ===
Valdés Leal: Demasiao. Como to el mundo. # auto:2.6
-> END

=== balanza_menos ===
{ shuffle:
- Murillo: Ahora falta. Mira por los bancos, que la gente se deja de to. # auto:3.4
- Valdés Leal: Poco. Eso es una promesa. Las promesas no pesan na. # auto:3.4
}
-> END

=== balanza_bien ===
Los platos suben, bajan, se lo piensan. Y se quedan quietos, uno enfrente del otro. # shot:camBalanza:balanzaM:42 # sfx:stone_move
Valdés Leal: ...Ha salío. # cam:auto # wait:0.6
Espe: Un pan, un misal y una zapatilla. Ni más ni menos.
Murillo: ¿Qué te dije? Pan.
Valdés Leal: Lo voy a tener que pintar otra vez entero. Con una zapatilla.
-> END

=== arca ===
Un arca de hierro, con tres cerraduras. Ca una de su padre y de su madre. # shot:camArca:arcaF:44
Espe: Tres hermanos, tres llaves, y si no están los tres no se abre. Eso es una comunidá de vecinos. # cam:auto
Madeja: ¿Y la de tu casa se abre?
Espe: La de mi casa no se ha reunío nunca. Enga, guapas. De una en una, que hay pa toas.
-> END

=== arca_1 ===
Espe: Esta es la de la sopa. Está pringosa. # sfx:lock_open # auto:2.6
Ortiz: ¡Van dos! ¿Se puede ya? # auto:2.2
Mañara: ¡No! ¡Que vamos por lo de Poncio Pilato! # auto:2.8
-> END

=== arca_2 ===
Espe: La de la campanilla. Esta suena sola. # sfx:lock_open # auto:2.4
Madeja: Está rezando. Déjala que termine. # auto:2.6
-> END

=== arca_3 ===
Espe: Y esta lleva tres siglos y medio sin que la toque nadie. Hola, bonita. Que no te han tirao a ti. Han tirao la llave. # sfx:lock_open
-> END

=== libro ===
«Libro de Entradas». El papel está gastao de pasarle el deo. Ca renglón, una persona, y lo que traía puesto. # shot:camLibro:pagina:44 # sfx:page
Espe: «Purificación. Camisón de felpa. Llegó preguntando por el jamón». «Eusebio. Chaqueta buena. Llegó sin papel». «Una señora que no quiso decir el nombre. Se le dio la cama del rincón». # shot:camPagina:pagina:42
Espe: A ver la B. Bejarano, Blanco, Borja... Buzón. Aquí falto yo. # flag:cari_pag:2 # sfx:page
Madeja: Porque no has llegao. # cam:auto
Espe: ¿Cómo que no? ¿Y yo dónde estoy?
Madeja: De visita. # music:hilo # wait:0.8
Mañara: Pal libro de Triana, está usté muerta desde las cinco. Pal mío, no ha venío. Con los demás no me pasa. A los demás los lloran, y vienen. A usté la apuntaron, y después la lloraron. # face:manara:espe
Espe: ¿Y eso qué quiere decir?
Mañara: Que alguien ha escrito mal, y ha sío en el otro.
{ registro:
- "struck": Espe: Del otro ya me taché yo, don Miguel. Con su pluma.
- "written": Espe: Al otro le dejé yo puesto que abro cuando quiero.
}
Mañara: Y ahora búsqueme usté la S. Santo Oficio.
Espe: Santiago, Santisteban... No está. # flag:cari_pag:3 # sfx:page # shot:camPagina:pagina:42
Mañara: Vinieron en 1834, con sus velas y sus archivadores. Les puse la sopa. Me dijeron que gracias, que ellos estaban de paso. # cam:auto
Espe: ¿Y la sopa?
Mañara: Ahí sigue. Se la caliento los domingos. Es el único vecino de Sevilla de Abajo que no me ha firmao la entrada.
Espe se queda mirando el hueco. # shot:camHueco:hueco:26 # music:st_reveal # wait:1.2
Espe: Por eso quiere la puerta. No es que quiera volver. Es que se cree que no ha venío. # cam:auto
Madeja ha pasao dos hojas. Tiene el deo puesto en la L.
Madeja: Aquí tampoco hay ninguna. De mi casa. Siete, y ninguna.
Mañara: Yo pregunté por ellas, hija. Tos los días. Y me alegro mucho de no tenerlas. Aquí apunto al que llega. Ellas se fueron.
-> END

=== fe ===
Mañara moja la pluma. Escribe despacio, con la lengua fuera, como el que firma un cheque. # shot:camFe:@manara:44 # sfx:page
Mañara: «Yo, Miguel Mañara, el peor hombre que ha habido en el mundo, doy fe de que Esperanza Bravo García está viva». ¿Pongo algo más? # flag:cari_fe:4 # shot:camPapel:papel:34
Espe: Que tengo hambre. # cam:auto
Mañara: «Y con hambre». Esto en Triana se llama fe de vida. Falta un testigo que sepa dibujar. # flag:cari_fe:5
+ [Que firme Murillo]
    Murillo: Con mucho gusto. Le pongo un angelito al lao. Dos. Bueno, una mijita de nube.
    Espe: Parece la caja de unos polvorones. # flag:cari_fe:6 # shot:camPapel:papel:34
    Murillo: ¡Gracias! # cam:auto
+ [Que firme Valdés Leal]
    Valdés Leal: ...¿Yo? ¿Me ha elegío a mí?
    Le pinta una calavera chica, con su sombra. Se lo piensa, y le pone un lacito. # flag:cari_fe:7 # shot:camPapel:papel:34
    Valdés Leal: Es que está usté viva. Algo hay que hacer. # cam:auto
- Espe: ¿Y esto vale?
Mañara: Aquí, pa reírse un rato. Arriba, el día que alguien la mire a la cara y le diga su nombre, será verdá. Un papel no hace verdá na, hija. Le guarda el sitio. # give:fe de vida:1 # codex:fe_vida
~ fe_vida = true
Espe dobla el papel y se lo guarda donde llevaba las llaves de su casa. # flag:cari_fe:9
Eusebio: Perdonen ustedes. ¿De esos me haría usté otro? # sfx:crate
Mañara: ¿Nombre?
Eusebio: Eusebio Cruz. Estoy aquí.
Mañara: «Está aquí». Mire usté qué fácil era.
-> END

=== ortiz_llama ===
Ortiz: ¡Y van tres! ¡El tercero lo hemos rezao cantao! ¿Se puede? # shot:camCalle:ortizF:40 # sfx:crate
Mañara: Pase usté, Ortiz. ¿Una sopa? # cam:auto
Ortiz: Si insiste usté. # shot:camCalle:ortizF:36
Benítez: ¡Mi alguacil! ¡La orden! ¡Que se nos van por los rosales! # flag:cari_ortiz:2 # shot:camSopa:sopaMedio:46
{ mercy_ortiz: Ortiz: Benítez. ¿Usté ve ahí algo amarillo? | Ortiz: Benítez, la orden dice «registrar». Yo estoy registrando. Tiene fideos. }
{ mercy_ortiz: Benítez: ¡Sí, mi alguacil! | Benítez: ¿Y qué pongo? }
{ mercy_ortiz: Ortiz: Son rosas. Siéntese. | Ortiz: Ponga usté que quema. }
-> END

=== rosales ===
Un patio con naranjos y unos rosales más viejos que la casa. Están tos abiertos, de noche y sin sol. # shot:camRosal:rosal:44
Mañara: Los planté yo. Y siguen dando. Eso también me desbarata el libro.
Espe: Don Miguel. Si aquí no se muere nadie, ¿pa qué sigue usté poniendo camas? # cam:auto
Mañara: Porque llegan de noche, hija. Y al que llega de noche no se le explica na. Se le da sopa. # wait:0.8
Madeja: Mi madre hacía eso. Gritaba, y luego ponía la olla.
Mañara levanta una losa con el palo de la escoba. Abajo corre un caño, con su bordillo seco. # flag:cari_losa:1 # shot:camLosaC:losaCano:46 # sfx:stone_move
Mañara: A la Catedral van ustedes. Por la cañería llegan antes, y secas. Es la del riego. # cam:auto
Madeja: Con Dios, don Miguel.
Mañara: Y al salir písenme la losa, hagan el favor. Las dos. Con ganas.
-> END

=== caneria ===
Madeja: «Hermano, esta pesa cada vez menos». ...Ah. Porque no estabas. # auto:4.5
Espe: Llevo media hora esperándola, Madeja. # auto:2.6
Madeja: Es que he comío mucho. # auto:2.4
-> END
