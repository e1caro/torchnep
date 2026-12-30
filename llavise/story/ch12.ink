// Capítulo 12 — Dios abrirá. La trece, la Misa que no se acabó y una cerrajera que tiene que elegir.
// Escrito en andaluz, según la guía de STORY.md. Las variables fin_* las rellena js/chapters/ch12.js con lo que se trae de antes.
VAR fin_wish = "none"
VAR fin_reg = ""
VAR fin_offer = false
VAR fin_mercy = false
VAR fin_debt = false
VAR fin_forgiven = false
VAR fin_mateo = false
VAR fin_tieso = false
VAR fin_nino = false
VAR fin_rage = false
VAR fin_trust = 0
VAR fin_named = false
VAR fin_ear = false
// De los capítulos nuevos. En una partida guardada de antes no están: siempre hay rama para eso.
VAR tren = ""
VAR extramuros = ""
VAR columnas = ""
VAR fe_vida = false
VAR encarna_hombro = false
VAR king_nose = false
VAR grinders = ""

=== vispera ===
Aquí son las doce menos uno. En el resto de Sevilla siguen siendo las doce menos cuarto. De tanto mirar pa arriba, esta puerta ha arañao catorce minutos.
Espe: Ojú. Eso no es una puerta. Eso es un presupuesto.
Madeja: La Puerta Real. La trece. En la canción de mi madre, las otras doce tenían su camino. En esta se callaba.
Espe: Y eso de arriba son estrellas, Madeja. De las que no llevan el NO8DO. Esas las tacho de la lista: existen. # shot:camRaja:rajaL:46
Madeja: ...Son mu chicas.
-> END

=== espera ===
Madeja: Han apagao los faroles pa que no los cuenten. Y han venío. Está Sevilla entera, Espe. Toas las veces.
Espe: Hay un romano al lao de una con hombreras. Po que no me miren, que yo vengo a un aviso.
{ encarna_hombro: Un señor en babuchas: ¿Usté es la cerrajera de mi calle? Antonio, el de la Encarna. Dígale que el perejil, con menos agua. }
-> END

=== v_tieso ===
Tieso: Con la venia. He traío el felpudo. Donde yo lo pongo hay puerta, y en mi puerta no manda la Suprema.
{ fin_tieso: Tieso: Sus llaves, a buen recaudo. Pesan lo mismo. Los domingos las saco a que les dé el aire. | Dentro del sombrero sin tapa pía un gorrión. Uno solo. Bajito. }
-> END

=== v_remedios ===
Remedios: ¿Tienes un cigarrito, miarma? ¿No? Po toma tú: medalla del Gran Poder, pal mal de puertas. # sfx:key_jingle
Remedios: Y pal miedo tengo una guantá. Pero esa la guardo pal cura.
-> END

=== v_nino ===
La moneda, un duro del año sesenta, cae de canto y se queda mirándolo. # sfx:coin
Niño: ¡Eso no vale! ¡Que te estoy diciendo que no vale, sinvergüenza!
{ fin_nino: Niño: Lo que tú me pagaste no lo he gastao, ¿eh? Aquí lo llevo, cosío entre un Carlos III y un Franco. }
-> END

=== v_seno ===
Seño: A ver, la de amarillo. Diga usté «cerrado».
Espe: Cerrao.
Seño: Un nueve. El diez no lo doy desde el treinta y tres.
-> END

=== v_paqui ===
Paqui: ¡Quieta! «Espe. Frágil. No perder». Los he etiquetao a tos, por si se nos apagan. ¿Tú has visto mis gafas? # sfx:key_jingle
Seis llevaba colgás. Y otras en la permanente.
-> END

=== v_lagarto ===
Lagarto: El Lagarto está aquí en calidá de observador. Si sale mal, no vino. Y si sale bien, se le ocurrió a él.
{ tren == "carta": Lagarto: La carta va ya por Despeñaperros. Setecientos sesenta y seis años de retraso. El Lagarto no ha llorao na más que una vez, y se la ha bebío. | Lagarto: Y la carta, prenda, sin prisa. El primer camino que se abra. El Lagarto lleva aquí un botecito vacío, por si contestan. }
-> END

=== v_giganta ===
Giganta: No sopla. Sin viento no tengo opinión. Esta noche me la voy a tener que hacer yo.
{ fin_forgiven: Giganta: Tú me perdonaste el viento que te debía. Eso pesa más que deberlo. | { fin_debt: Giganta: Te debo un viento. No hay, y te lo sigo debiendo. Eso es nuevo. | Una paloma se le posa en el casco. La Giganta no dice na. Se le nota. } }
-> END

=== v_mateo ===
Mateo: Me ha dao el alto un muchacho y me ha mandao arrodillarme. Fatal tengo yo las rodillas. No las tengo, y me duelen las dos.
-> END

=== cedula ===
Ortiz escupe una cáscara de pipa y se cala la teja. A medias. Como el que se arregla la corbata.
Ortiz: Documentación, haga usté el favor. ...Ah, que es usté. Pase. Formulario de entrada triunfal: firme aquí, aquí, y donde pone «la mano».
Benítez: ¡Tiene usté derecho a confesar! ¡To lo que calle...! ¿Se lo leo entero, mi alguacil, o ya va arreglá?
{ fin_mercy: Ortiz: Déjala, Benítez. Usté el otro día pudo, y no quiso. Eso lo apunto yo en mi casa, no en la oficina. | Ortiz: Déjala, Benítez. Un turno tranquilo, quillo. Que yo me jubilo mañana. ...Mañana. }
-> END

=== filas ===
Benítez: ¡Circulen, circulen! ¡Paso a la autora! # auto:2.8
Espe: Esto me pasó a mí una vez en una comunión. Me había equivocao de salón. # auto:3.5
-> END

=== lucero ===
Lucero: Gracias por venir, hija mía. Y gracias por su colaboración, que ha sido mucha.
Cabeza: Condenamos esa escalera. Por empinada. Y que alguien nos rasque la nariz. # shot:camRey:reyL:30
Cuatro familiares miran pal suelo. Seiscientos años lleva pidiéndolo.
{ king_nose: Cabeza: Vos, moza. Nos debéis una caña. }
Madeja: Fray Lucero. La noche de mi casa, cuando salió mi madre, ¿quién cerró la puerta? # shot:camTres:@madeja:34
Lucero: Nosotros. # cam:auto
Lucero: Entre catorce. No encajaba. Estuvo dando golpes hasta que se cansó.
Madeja: Porque no le dijeron ustedes na.
{ fin_rage: Madeja: Se lo dije yo. Desde debajo de la mesa, con la boca cerrá. Por si servía. | Madeja: Con Dios, se le dice. A la puerta. Y a mi madre, también se le decía. }
Lucero mira el lápiz. No apunta na. # wait:0.6
Espe: Siete mujeres a la calle, pa abrir una puerta. Haber llamao a un cerrajero. ...Ah.
-> END

=== razones ===
Lucero: En 1834 nos cerraron la jefatura, ahí arriba. Con un papel. Nos dieron por difuntos sin venir a mirar si respirábamos. A usté le suena.
Espe: Yo tuve esquela.
Lucero: Nosotros salimos en la Gaceta. No llevó flores nadie.
Lucero: No venimos a quemar a nadie, hija mía. Queremos la jurisdicción. Patrullar. Pedir los papeles. Que una madre vea un farol en la esquina y duerma tranquila.
Espe: Arriba ya hay policía, padre. Con coche.
Lucero: ¿Y mira? Nosotros miramos. Es la única caridá que no se acaba.
Al pasar junto a un brasero, dos deos con guante blanco. El fuego se apaga, y él ni se interrumpe. # sfx:hiss # flag:fin_snuff:1
Lucero: Está escrito en la llave. «Dios abrirá, rey entrará.» Dios abrirá. Tú no eres más que la mano.
Espe: ...Me acaba usté de tutear.
Lucero: A las manos no se les habla de usté.
{ fin_offer: Lucero: Se lo ofrecimos en el castillo y se lo ofrecemos ahora, que somos gente de palabra. Por partidas. | Lucero: Y no le pedimos que lo haga de balde. Nuestro agradecimiento va por partidas. }
{ fin_wish:
- "home":
    Lucero: Partida primera, su casa. Usté la pidió, allá abajo, y que la vieran. Se lo dieron tal cual: la verán, y se santiguarán. Nosotros ponemos que la saluden.
    Espe: Eso ha sío un golpe bajo. Eso son cuarenta euros.
- "madeja":
    Lucero: Partida primera, ella. Usté pidió que estuviera a salvo, y lo está. No hay filo que la toque. ¿Y quién la acompaña? A salvo se puede estar muy sola.
    Madeja: ¿Tú pediste eso? ¿Pa mí?
- "truth":
    Lucero: Partida primera, la hoja. La verdá ya la compró usté. Le damos el renglón donde la apuntamos, para que haga con él lo que quiera. A quien la llamó no le pasará nada. Es un anciano, y toca muy bien.
    Espe: ...Lo sabían ustedes.
    Lucero: Contestó usté. Eso fue lo que nos llamó la atención. Lo demás era un ciego hablando solo por una tubería.
- else:
    Lucero: Usté estuvo delante de quien da lo que se le pide, y no pidió nada. Consta en el atestado, y no lo entendemos. ¿No quiere nada, hija mía?
    Espe: Dormir. Pero eso no se lo gasta una en un deseo.
}
{ fin_reg:
- "struck": Lucero: Partida segunda, su nombre. Se tachó usté de nuestro libro, y un tachón no vale si no lo salva nadie. Al margen le pondremos «vale». Y valdrá.
- "written": Lucero: Partida segunda, su nombre. «Abre cuando quiere», nos puso usté. Con dos bes el apellido y ninguna falta. Se lo pasaremos al libro de los vivos, sin tocarle una coma.
- else: Lucero: Partida segunda, su nombre. Fuera de la esquela, y otra vez en el buzón.
}
{ fe_vida: Espe: Fe de vida ya tengo, padre. Me la firmó el peor hombre del mundo. }
{ fe_vida: Lucero: Vale en su casa, y a la hora de comer. Nosotros le ofrecemos la calle. }
{ fin_named: Espe: El de usté ya lo dije yo una vez, en casa de una señora con candiles. Y mire, la lengua no se me ha caío. | { fin_trust > 0: Espe: Y pensar que usté a mí me cayó bien. Me gustaron hasta los guantes. | Espe: Como presupuesto está mu bien presentao. Eso hay que decirlo. } }
* [Eso me lo pone usté por escrito]
    Espe: Me lo pone usté por escrito. Con el IVA.
    Lucero saca un lápiz del tamaño de una cerilla. Y lo escribe. Con el IVA.
* [¿Y si digo que no?]
    Lucero: Entonces esperaremos. Aquí siempre es la víspera. Usté se hará mayor, hija mía. Nosotros no.
* [Con permiso, que voy a verla]
    Espe: Con permiso. Que no he visto una puerta así en mi vida, y me la tapa usté.
- -> END

=== primera ===
Espe pone la mano en el hierro. Está frío, y le late.
Espe: Enga, bonita. Que no te hago na. Ojo no tienes. Pero pasadores por dentro, sí. Uno, dos, tres... No se están quietos, Madeja. Están cantando.
Madeja: La llave trece no hay quien la saque. La lleva ella dentro.
{ fin_ear: Espe: Esto es lo de Maese Pérez. Una cerradura es un acorde. Y a esta le falta la música. | Madeja: Maese Pérez se lo decía a mi madre: una cerradura es un acorde. Y a esta le falta la música. }
Lucero: Hijos míos. Hay un organista, en esa terraza, sin licencia. Alúmbrenlo. # sfx:whistle
Madeja: Con esa luz encima no puede tocar. Son tres faroles. # shot:camOrgano:teclas:46
Espe: Po tres. Tú dale conversación al cura. De puertas. De trece en trece. # cam:auto
-> END

=== oscuro1 ===
Benítez: ¿Quién ha apagao eso? ¡Apagón sin licencia! ¡Mi alguacil! ¿Eso cuánto es? # auto:3.6
-> END

=== maese ===
Maese: Buenas noches, hija. Viene usté en fa sostenío. Y corriendo.
Maese: Y no me he levantao, que conste. Me han traío sentao, con banqueta y to, como a un paso.
Espe: Maese. La puerta quiere música. La suya.
Maese: Quiere la de esta noche. La Misa del Gallo. La que no acabé. Me dio un mareo, al alzar, y cuando quise seguir ya me tenían cogío por los codos. Mu finos.
* [Decírselo]
    Espe: Maese. Aquella noche usté no se mareó.
    Maese: Chist. Eso es un silencio, hija. Los silencios se saben y no se tocan. También van escritos.
* [Callártelo]
    Espe: ...Haría un frío malísimo, aquella noche.
    Maese: Eso fue. El frío. Qué bien miente usté, hija. Y qué afinaíta.
- Maese: Yo le doy el acorde, y usté pone el oído. Y si yo me paro, usté siga. El que toca se para. La música no tiene por qué.
Maese: Perdóname, hermosa. Te voy a dar una noche malísima. # pose:maese:play
-> END

=== misa ===
La primera nota sube por la roca. Y Sevilla de Abajo se acuerda. # shot:camMisa:camMisaL:52
Paqui: ¡Quilla, los relojes! ¡Que me andan los ocho! # shot:camPaqui:@paqui:34
Encima de la puerta, la aguja da un paso. Suena como cuando se parte el pan. # shot:camReloj:relojL:30 # sfx:pin_set
A Lucero le suena algo en la muñeca. Un tictac. Se la tapa con la otra mano. # shot:camLucero:@lucero:30
Rocío: ¡Rocío Vargas! ¡Que yo tenía apellío! ¡Puesto once, y mi madre antes que yo! # shot:camGente:@rocio:40
Blanca: Blanca. Vine a la Exposición del veintinueve con este sombrero, y perdí el tranvía. # shot:camGente2:@blanca:38
Ginés: Ginés, calafate de la flota de Indias. Mil quinientos ochenta. Huelo a brea, usté perdone. # shot:camGente3:@gines:38
{ fin_mateo: Mateo: Mateo me pusieron luego. Yo me llamaba Flavio. De Híspalis. Se me había ido. # shot:camMateo:@mateo:36 }
Los faroles fríos tiemblan. Y uno por uno, se ponen amarillos, como la ventana de una cocina. # shot:camFila:camFilaL:48 # flag:fin_temblor:1
Familiar: ...Yo era pregonero. En tiempos de Felipe II. Tenía una voz preciosa. # shot:camFila:@f2:36
Ortiz: ¿Las doce y uno? Benítez, ¿qué día es? # shot:camOrtiz:@ortiz:34
Tieso: Florencio Cano, pa servirles. Con la venia. Hacía tiempo que no me lo ponía. # shot:camTieso:@tieso:34
Madeja: Madeja. La hija de la que cerraba. De cuando esto era Isbiliya. # shot:camEspe:@madeja:36
Espe: Esperanza Bravo. De Santa Cruz. De ahora. ...Po sí que hacía falta decirlo. # shot:camEspe:@espe:34
-> END

=== bajando ===
Maese: Primera estrofa. Corra, hija, que a los setenta compases yo me canso. # auto:4
-> END

=== uno_hecho ===
Lucero: Gracias, hijos míos. Por su seguridá: ya está bien de música. # shot:camLucero:@lucero:38
Va de brasero en brasero. Dos deos. Dos deos. Se apagan como si nadie los hubiera encendío nunca. # sfx:hiss
Madeja: ¡Espe, la lumbre! ¡Que sin lumbre se le hielan los tubos! # cam:auto
Espe: Que yo abro puertas. Que no llevo la calefacción.
-> END

=== aliados1 ===
Remedios: ¡Padre! ¿Me da usté fuego? # auto:2.4
Le coge una vela del halo. Se le apaga en la mano. # auto:2.6 # sfx:hiss
Remedios: ¡Ea! ¡Ni pa eso sirve! ¡Catorce te quedan! # auto:3
Tieso: Aquí está mi felpudo. Luego aquí hay una puerta. Y en esta puerta estoy yo. # auto:4
Benítez: ¡Farol siete! ¡Que no lo puedo apartar! ¡Que no consta! # auto:3.4
Lagarto: ¡Inmunidá diplomática! ¡Este brasero es suelo de Egipto! ¡Desde 1260! # auto:3.6
{ fin_debt or fin_forgiven: Giganta: Sopla del órgano. Este viento me gusta. A ese le voy a dar la espalda. # auto:4 | Giganta: Sopla del órgano. De momento estoy con ustedes. De momento es mucho. # auto:4 }
-> END

=== dos_hecho ===
Lucero: Entonces empezaremos por el otro lado. # shot:camLucero:@lucero:36
No va pa los braseros. Va pa la gente.
Pone dos deos en la frente de Rocío, con mucho cuidao. No le hace daño. Le apaga el nombre. # shot:camSop:@rocio:36 # sfx:hiss
Después, el de los relojes. Se le callan tos de golpe. # shot:camSop2:@custodio:36 # sfx:hiss
Y después uno de los suyos. Benítez estaba llorando con la música, y eso no tiene formulario. # shot:camSop3:@benitez:36 # sfx:hiss
Paqui: ¡A mí no se me pierde nadie! ¡Que los tengo etiquetaos! ...¡Mis gafas! ¡Que no veo lo que he puesto! ¡Dilo tú, Espe! # shot:camPaqui2:@paqui:34
-> END

=== nombra_rocio ===
La de la balanza. Tiene la aguja a cero, y los ojos también.
* [Angustias]
    Seño: Un tres. Angustias es la de las telas.
    -> nombra_rocio
+ [Rocío]
    Espe: Rocío. Que me pesaste una pregunta, y salió tonta.
    Rocío: ...Cuarto y mitá. ¡Y tonta! ¡Rocío, quilla, claro que sí! # sfx:bell_small
-> END

=== nombra_custodio ===
El de los relojes. Está buscando la hora en el suelo.
* [Manolo]
    Seño: Un cero. Manolo es tu vecino.
    -> nombra_custodio
+ [Custodio]
    Espe: Custodio. El que les habla a los relojes, como yo a las cerraduras. Son las doce y pico.
    Custodio: ¡Y pico! ¡Mil años que no oía yo un pico! # sfx:bell_small
-> END

=== nombra_benitez ===
Espe: De este no sé el nombre. Benítez, ¿qué más?
{ fin_mercy: Ortiz: Curro. Se llama Curro. Se lo digo yo, y que conste. | Ortiz: ...Curro. No me mire usté así. Lo llamaba su madre por la ventana, y yo tengo oídos. }
Espe: ¡Curro! ¡Que se te enfría la cena!
Benítez: ¡Voy! ...Mi alguacil. Me he perdío un rato. # sfx:bell_small
-> END

=== edicto ===
Lucero: De rodillas. Se lo pedimos por favor. # sfx:staff # shot:camLucero:@lucero:36
{ fin_mateo: Mateo: No puedo, padre. Estoy malísimo de las rodillas. # shot:camMateo2:@mateo:38 | El primero que no se arrodilla es el Tieso, que no se dobla. Y a los demás les va gustando la idea. # shot:camTieso2:@tieso:38 }
Seño: ¡Y esa orden trae dos faltas y un leísmo! ¡A septiembre! # shot:camSeno:@seno:36
Niño: Cara, la detienen. Cruz... ¡Canto! ¡Otra vez! Po la dejan. Lo dice el canto. # sfx:coin # shot:camNino:@nino:34
Ortiz: Con permiso, padre. Las doce y cuarto. Yo me jubilaba mañana. Y ya es mañana. # shot:camOrtiz2:@ortiz:36
Se descuelga la venera. La deja en el suelo con mucho cuidao, al lao de las pipas. Los demás se miran por debajo de las capuchas.
-> END

=== flojea ===
Maese: Voy a ir una mijita más despacio, hija. No es que me canse. Es que ya me sé el final, y no quiero que llegue. # shot:camOrgano:@maese:34
-> END

=== suelta ===
El último pasador cae en su sitio. No hace ruido. Hace una nota.
La puerta está quitá de llave. Abierta no está. No la empuja nadie.
Lucero: Gracias, hija mía. Ahora, la mano. # shot:camLucero2:@lucero:36
Madeja: Espe. A una puerta sin llave se le pueden hacer dos cosas. Yo sé hacer una. Tú sabes hacer lo otro. Y esta vez no te voy a decir na. # shot:camEspe2:@madeja:34
Detrás de la madera se oye pasar una moto. Una moto normal. De las de Arriba. # sfx:rush
Espe: Cuarenta euros más el desplazamiento... Ojú. ¿Y esto quién lo paga? # shot:camEspe2:@espe:32
-> END

// ---------------------------------------------------------------- abrir

=== abrir ===
Espe: ¿Usté quería subir, padre? Po suba.
Madeja: ¡Espe!
Espe: Fíate. Que yo he estao en mi velatorio, y no me miró más que el gato. Y él no lo sabe.
-> END

=== abre_ya ===
Entra calor. Calor de agosto, de asfalto, de las cuatro menos veinte de la madrugá. # shot:camAbre:camAbreL:50
Lucero: Sevilla. En pie, hijos míos. Con luz. # shot:camMarcha:@lucero:40
Cabeza: Nos, no. # shot:camRey:reyL:28
Lucero: Majestá. «Rey entrará.» Está escrito.
Cabeza: Nos hemos entrado ya. No valió la pena.
-> END

=== nariz ===
Cabeza: Y que alguien nos rasque la nariz, por el amor de Dios. # shot:camRey:reyL:28
La Giganta alarga un deo de bronce. Uno. Despacito. # shot:camRey2:@giganta:44
Cabeza: Nos... Oh. Absolvemos. Absolvemos a todo el mundo. # shot:camRey:reyL:26
-> END

=== lejos ===
Lucero: Buenas noches. Santo Oficio. Documentación, hagan el favor. # shot:calleCam:@lucero:42
Chica: Illo, qué fresquito ha entrao, ¿no? ...Mira. Una cofradía.
Chico: ¿En agosto? Tú has bebío. Tira, que mañana curro.
Pasan por en medio de la patrulla como quien pasa por en medio de una sombra. # sfx:wind_gust
Un familiar le pita a una moto. La moto lo cruza de parte a parte, y no frena. # sfx:whistle # shot:calleCam2:calleL:46
Otro pone la cinta de lao a lao de la calle. SANTO OFICIO, NO PASAR. Pasa to el mundo. # shot:cintaCam:cintaL:44
Vecino: ¡Quillo! ¡El del pito! ¡Que hay gente durmiendo!
Lucero: Hijos míos. Mírennos. # shot:calleCam:@lucero:34
Se apaga una vela. Y otra. No las toca nadie. # sfx:hiss
Lucero: Yo soy fray Lucero. Yo. Yo estoy aquí. # shot:calleCam:@lucero:24
Es la primera vez que lo dice. No le tiene miedo nadie. # sfx:hiss
-> END

=== cae ===
Abajo, la Misa llega al alzar. Al sitio donde se paró la otra vez. # shot:camOrgano2:@maese:32
Maese: Aquí fue. Hija... ¿cómo se oye?
Espe: Se oye entera, Maese.
Maese: Entonces no era un constipao.
Apoya la frente en la madera, como el que escucha detrás de una puerta. Y ya no la levanta. # pose:maese:rinde
-> END

=== sigue ===
Y el órgano sigue tocando. # shot:camTubos:camTubosL:50
Madeja: No hay nadie en las teclas. # shot:camTres:@madeja:34
Espe: No.
Madeja: ...Se ha ido de viaje. Y se ha dejao la música puesta, pa que no nos asustemos.
Espe: Como el que se va y deja la luz del pasillo. # shot:camEspe2:@espe:32
-> END

=== adios_madeja ===
Madeja: Escucha.
Abajo, mu lejos, una madera que cede. Y otra. Y otra. Hasta doce. No las ha tocao nadie. # sfx:gate_creak
Espe: ¿Quién está abriendo eso?
Madeja: La mañana. ...Mi madre estará ya en el camino, Espe. Y alguien tiene que estar en la puerta. La otra vez estaba yo debajo de la mesa.
Espe: Y la mía está de luto en agosto, con cuarenta graos. Eso hay que quitárselo ya.
Madeja: Po pasa. Arriba todavía es de noche, así que esta la cierro yo. Cuando les amanezca, ella sabrá.
Espe: ¿Toas las mañanas?
Madeja: Pa eso se cierra una puerta, Espe. Pa que mañana haya algo que abrir.
Lo ha dicho. Se tapa la boca con la mano. No pasa na. # wait:0.6
{ fin_wish:
- "home": Madeja: Pediste tu casa y te la dieron entera. Ve a ver si cabes.
- "madeja": Madeja: Tú pediste que no me pasara na malo. Así que esto no es malo. Está concedío.
- "truth": Madeja: Te llamó un ciego, y lo cogiste. Yo te dije que te fueras, y te quedaste. No sé qué más se le puede pedir a nadie.
- else: Espe: No pedí na, y ahora pediría que no llores. Eso no lo concede ni el Cuélebre.
}
A Madeja le entra la risa. Sola, sin avisar.
Madeja: «Eso no es una puerta. Eso es un presupuesto.» ...Porque es mu grande.
Espe: Has tardao to la noche.
Madeja: Trae la mano. El otro hilo era a cuenta. Este, también. # sfx:key_jingle
Espe: Son sesenta y dos con cincuenta, Madeja.
Madeja: No los tengo. Vas a tener que volver.
Espe: Mejor. A mí el que me debe algo no se me olvida.
Madeja: Con Dios, Espe.
Espe: Eso se lo dices tú a las puertas. A mí dime lo otro.
Madeja abre la boca. La cierra. Doce llaves le tiemblan en el bajo del vestío.
Madeja: ...Abre, Espe. # wait:0.6
-> END

=== detras ===
Madeja: ¡Ya avisé! # auto:3 # sfx:gate_slam
Espe: Con Dios, puerta. ...Y tú, hasta luego. # auto:3.4
-> END

=== cerrar ===
Espe: Madeja. Dame la mano. La de cerrar. Yo sé hacer una cosa na más. Enséñame la otra.
Lucero: Hija mía. Piénselo. Detrás de esa madera está su casa. Y su madre, de luto. # shot:camLucero2:@lucero:36
Espe: Ya. Con cuarenta graos. ...A ver cómo se lo explico.
-> END

=== adios_arriba ===
Espe pega la oreja a la puerta. Hay un aire acondicionao que gotea. Alguien se ríe en un balcón. # shot:camOido:@espe:28
Espe: Encarna, tápame la tortilla con un plato. Que voy, pero tardo. # sfx:heartbeat
Espe: Mamá, que estoy trabajando. Luego te llamo.
{ fin_wish:
- "home": Espe: Y mi casa la pedí yo, y me la dieron. Ahí me espera. Con la luz pagá, que ya es raro.
- "madeja": Espe: Yo pedí que esta estuviera a salvo. Po ea. Se vigila mejor de cerca.
- "truth": Espe: Me llamó un ciego, a las tantas, y fui la única que lo cogió. Po esto también lo cojo yo.
- else: Espe: No pedí na. Y mira tú, ahora ya sé lo que quería. En las tiendas me pasa igual.
}
Espe: Cerrajería Bravo. Veinticuatro horas. Abro y, si hace falta, cierro.
Madeja: ¿Estás segura?
Espe: No. Pon la mano.
-> END

=== avise ===
Espe y Madeja: ¡Ya avisé! # sfx:gate_slam # shake:0.5
Y en toa Sevilla de Abajo, una por una, contestan las otras doce. # sfx:bell_toll
Lucero: Majestá. Queda el rey. Ordene que la derriben. # shot:camLucero2:@lucero:36
Cabeza: ¿Entrar? Nos hemos entrado ya. No valió la pena. # shot:camRey:reyL:28
Lucero: Entonces nosotros... Este Santo Oficio... # shot:camLucero2:@lucero:32
Espe: ¿Quiénes, padre?
Mira patrás. La policía entera lo está mirando a él. Lo han visto perder. # shot:camFila:camFilaL:44
Lucero se sienta en el escalón. A su lao ya hay alguien, sentá desde el cincuenta y dos. # pose:lucero:sit # shot:camEscalon:escalonL:38
Remedios: ¿Tiene usté fuego, padre?
Lucero: ...No, hija mía. Ya no.
-> END

=== cartel ===
Paqui arranca el último SE BUSCA. Le pone una etiqueta, «Encontrá», y clava otra cosa en el mismo clavo. # shot:camCartel:cartelL:30
-> END

=== oficio ===
Madeja: Esto no se cobra, Espe. Se duerme de pie. Y cuando sube el río, hay que gritar. # shot:camEspe2:@madeja:34
Espe: Ya decía yo que tenía pega. Gritar, grito. Lo demás lo vamos viendo. # shot:camEspe2:@espe:32
Arriba del to, por las rejillas, la luz azul se pone del color del pan. # shot:camRaja:rajaL:46
Custodio: ¡Las siete! ¡Las siete de la mañana! ¡Y no las he dicho yo! # sfx:bell_small # shot:camSop2:@custodio:36
Lejos cede una madera. Y otra. Y otra. Hasta doce. # sfx:gate_creak
Espe: ¿Quién está abriendo eso? # shot:camEspe2:@espe:32
Madeja: Nadie. Es por la mañana. # shot:camEspe2:@madeja:34
Sereno: ¡Las siete... y serenooo!
Espe: A ese le debo yo una puerta. Y en San Gil hay una olla puesta. # shot:camEspe2:@espe:32
{ grinders == "almacen": Por la parte de las Atarazanas se oye una rueda. Todavía van por la primera pila. }
{ grinders == "rio": Río abajo, mu lejos, un chiflo. Es la de siempre, pero alegre. # sfx:chiflo }
Viene gente por toas las calles. Con maletas, con mulos, con el abrigo puesto. A una señora mu vieja la traen en una silla, y viene dando órdenes. # flag:fin_llega:1 # shot:camVienen:vienenL:50
Madeja: Mi bisabuela. Y aquellas dos, cada una por una acera, son mis tías. Todavía no se hablan. # shot:camSilla:@bisa:42
{ tren == "aviso":
    Y una que anda mu derecha, mirando pa tos laos, como quien se dejó algo en la lumbre. Se para. # flag:fin_llega:2 # shot:camMadre:madreL:44
    Madeja: Me he movío, mamá. Pero poco. # face:madeja:madre # shot:camHija:@madeja:38
    Madre: ...Estás más alta. # cam:auto
    Madeja: Hacía falta. # wait:1
- else:
    Madeja: Mi madre salió por la Macarena. Es la que pilla más lejos. # flag:fin_llega:2 # shot:camTres:@madeja:34
    Espe: Po la esperamos.
    Madeja: Sí. Yo no me muevo. # wait:0.8
}
{ extramuros:
- "blanco":
    Un señor de levita entra, sale, y vuelve a entrar. Tres veces. No lo para nadie. # flag:fin_llega:3 # shot:camBlanco:blancoL:48
    Blanco White: I beg your pardon. Es que no me lo acabo de creer. Con permiso. Otra vez. # flag:fin_blanco:1 # wait:0.35 # cam:auto
- "torno":
    Un señor de levita llega hasta la raya con el paraguas cerrao, y se para a buscar la mesa. # flag:fin_llega:3 # shot:camBlanco:blancoL:48
    Blanco White: ¿Y los papeles? # flag:fin_blanco:1 # wait:0.35
    Espe: No hay papeles. Es entrar. # cam:auto
    Blanco White: Good heavens. Con la práctica que yo tenía. # wait:0.6
}
Delante de Espe se ha parao una señora chica, con una bolsa de papel del convento. La mira de arriba abajo. # flag:fin_llega:4 # shot:camAbuela:abuelaL:40
Abuela: Niña. ¿Tú has comío? # cam:auto
Espe: ...Abuela.
Abuela: Que si has comío.
Madeja: Una tortilla, señora. Pero se la dejó en un poyete.
Abuela: ¿Con cebolla?
Espe: Con cebolla, abuela. # wait:0.8
A Madeja le entra la risa. Sola, sin avisar. # shot:camEspe2:@madeja:34
Madeja: «Eso no es una puerta. Eso es un presupuesto.»
Espe: Has tardao to la noche, hija. # wait:0.5
-> END

=== goles ===
Un señor de piedra, grande como un ropero, con una piel de león por los hombros. Se ha bajao de su columna, y trae una paloma que no se ha enterao.
Hércules: Esta puerta era mía. # cam:auto
{ columnas != "":
    Espe: Ya me lo dijo usté. Hércules, Ércoles, Goles.
    Hércules: La gente tiene prisa.
- else:
    Espe: ¿Esta no es la Real?
    Hércules: Después. Primero fue de Hércules. Luego, de Ércoles. Luego, de Goles. La gente tiene prisa.
}
{ columnas:
- "paz": Hércules: César me guarda el sitio. Se lo he pedido por favor. Se ha tenido que sentar.
- "guerra": Hércules: César dice que el muro es suyo, y la puerta también. Ya le contestaré. Dentro de un siglo.
- "tablas": Hércules: César ha mandado decir que no baja. Es lo primero que me manda decir.
- else: Hércules: No digas que me has visto. En la columna he dejado la piel de repuesto.
}
Espe: Y no tiene ojo. Usté que la conoce, ¿cómo se abre una puerta sin ojo?
Hércules: Yo empujaba.
Espe: ¿Y se abría?
Hércules: No, criatura. Había que llamar.
-> END

=== duenas ===
Sentao en una piedra, un señor mayor con el abrigo mal abrochao y ceniza en la solapa. Tiene la mano en el bolsillo, encima de un papel arrugao.
Señor: Perdone usted. En el patio de aquella casa había un limonero. # cam:auto
Espe: Y sigue. Yo le arreglé la cancela en marzo. Tenía limones.
Señor: Ah. # wait:1
-> END
