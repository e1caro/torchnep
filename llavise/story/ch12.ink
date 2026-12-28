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

=== vispera ===
Las doce menos uno. Llevan siendo las doce menos uno desde que hay quien se acuerde.
Espe: Ojú. Eso no es una puerta. Eso es un presupuesto.
Madeja: La Puerta Real. La trece. En la lista de mi madre, las otras doce tenían su explicación. Esta tenía un punto.
Espe: Y eso de arriba son estrellas, Madeja. De las que no llevan el NO8DO. Esas las tacho de la lista: existen. # shot:camRaja:rajaL:46
Madeja: ...Son mu chicas.
-> END

=== espera ===
Madeja: Han apagao los faroles pa que no los cuenten. Y han venío. Está Sevilla entera, Espe. Toas las veces.
Espe: Hay un romano al lao de una con hombreras. Po que no me miren, que yo vengo a un aviso.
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
Lagarto: El Lagarto está aquí en calidá de observador. Un favorcito: si sale mal, no vino. Y si sale bien, se le ocurrió a él.
-> END

=== v_giganta ===
Giganta: No sopla. Sin viento no tengo opinión. Es la primera vez en cuatro siglos.
{ fin_forgiven: Giganta: Tú me perdonaste la deuda. Eso pesa más que deberla. | { fin_debt: Giganta: Te debo una. Sin viento te la sigo debiendo. Eso es nuevo. | Una paloma se le posa en el casco. La Giganta no dice na. Se le nota. } }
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
Madeja: Fray Lucero. Usté mandó matar a mi madre. # shot:camTres:@madeja:34
Lucero: Sí. # cam:auto
Lucero: Hacía falta una que abriera, y en su casa solo sabían cerrar. Rezamos por ellas cada noche, por su nombre.
{ fin_rage: Madeja: No me diga usté sus nombres. Se le quedan grandes. | Madeja: Yo también. Y yo no los tengo que leer. }
Espe: Tanto muerto pa abrir una puerta. Haber llamao a un cerrajero. ...Ah.
-> END

=== razones ===
Lucero: En 1834 nos cerraron la jefatura, ahí arriba. Con un papel. Y después hicieron algo peor. Se olvidaron.
Lucero: No venimos a quemar a nadie, hija mía. Queremos la jurisdicción. Patrullar. Pedir los papeles. Que una madre vea un farol en la esquina y duerma tranquila.
Espe: Arriba ya hay policía, padre. Con coche.
Lucero: ¿Y mira? Nosotros miramos. Es la única caridá que no se acaba.
Al pasar junto a un brasero, dos dedos con guante blanco. El fuego se apaga, y él ni se interrumpe. # sfx:hiss # flag:fin_snuff:1
Lucero: Está escrito en la llave. «Dios abrirá, rey entrará.» Dios abrirá. Tú no eres más que la mano.
Espe: ...Me acaba usté de tutear.
Lucero: A las manos no se les habla de usté.
{ fin_offer: Lucero: Se lo ofrecimos en el castillo y se lo ofrecemos ahora, que somos gente de palabra. Por partidas. | Lucero: Y no le pedimos que lo haga de balde. Nuestro agradecimiento va por partidas. }
{ fin_wish:
- "home":
    Lucero: Partida primera, su casa. Usté la pidió, allá abajo, y se la dieron. ¿Quién la espera dentro? Nosotros ponemos a la vecina. Alguien que diga «buenas tardes, Espe».
    Espe: Eso ha sío un golpe bajo. Eso son cuarenta euros.
- "madeja":
    Lucero: Partida primera, ella. Usté pidió que estuviera a salvo, y lo está. No hay filo que la toque. ¿Y quién la acompaña? A salvo se puede estar muy sola.
    Madeja: ¿Tú pediste eso? ¿Pa mí?
- "truth":
    Lucero: Partida primera, la verdá, que es lo que usté compra. Ya sabe que la llamamos nosotros. ¿Sabe por qué a usté? De toda Sevilla, a las cuatro menos veinte, fue la única que lo cogió.
    Espe: ...Soy autónoma, padre. Eso no es un don. Eso es la cuota.
- else:
    Lucero: Usté estuvo delante de quien da lo que se le pide, y no pidió nada. Consta en el atestado, y no lo entendemos. ¿No quiere nada, hija mía?
    Espe: Dormir. Pero eso no se lo gasta una en un deseo.
}
{ fin_reg:
- "struck": Lucero: Partida segunda, su nombre. Se tachó usté de nuestro libro. Una tachadura también se lee. Se lo volveremos a escribir, con buena letra.
- "written": Lucero: Partida segunda, su nombre. Se escribió usté en nuestro libro, de su puño. A eso, aquí, lo llamamos querer quedarse. Haremos que le valga arriba.
- else: Lucero: Partida segunda, su nombre. En el buzón y en las bocas.
}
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
Espe: Enga, bonita. Que no te hago na. Uno, dos, tres... No se están quietos, Madeja. Los pasadores están cantando.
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
Maese: Quiere la de esta noche. La Misa del Gallo. La que no acabé. Me dio un mareo, al alzar, y me quedé con las manos puestas.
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
Va de brasero en brasero. Dos dedos. Dos dedos. Se apagan como si nadie los hubiera encendío nunca. # sfx:hiss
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
Pone dos dedos en la frente de Rocío, con mucho cuidao. No le hace daño. Le apaga el nombre. # shot:camSop:@rocio:36 # sfx:hiss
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
Espe: Fíate. Que yo he estao ahí arriba sin que me vea nadie. Y él no lo sabe.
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
La Giganta alarga un dedo de bronce. Uno. Despacito. # shot:camRey2:@giganta:44
Cabeza: Nos... Oh. Absolvemos. Absolvemos a todo el mundo. # shot:camRey:reyL:26
-> END

=== lejos ===
Lucero: Buenas noches. Santo Oficio. Documentación, hagan el favor. # shot:calleCam:@lucero:42
Chica: Illo, qué fresquito ha entrao, ¿no?
Chico: Ajolá. Tira, que mañana curro.
Pasan por en medio de la patrulla como quien pasa por en medio de una sombra. # sfx:wind_gust
Un familiar le pita a una moto. La moto lo cruza de parte a parte, y no frena. # sfx:whistle # shot:calleCam2:calleL:46
Otro pone la cinta de lao a lao de la calle. SANTO OFICIO, NO PASAR. Pasa to el mundo. # shot:cintaCam:cintaL:44
Lucero: Hijos míos. Mírennos. # shot:calleCam:@lucero:34
Se apaga una vela. Y otra. No las toca nadie. # sfx:hiss
Lucero: Yo soy fray Lucero. Yo. Yo estoy aquí. # shot:calleCam:@lucero:24
Es la primera vez que lo dice. No lo oye nadie. # sfx:hiss
-> END

// ---------------------------------------------------------------- la Misa se acaba (los dos finales)
=== cae ===
Abajo, la Misa llega al alzar. Al sitio donde se paró la otra vez. # shot:camOrgano2:@maese:32
Maese: Aquí fue. Hija... ¿cómo se oye?
Espe: Se oye entera, Maese.
Maese: Entonces no era un constipao.
Apoya la frente en la madera, como el que escucha detrás de una puerta. Y ya no la levanta. # pose:maese:down
-> END

=== sigue ===
Y el órgano sigue tocando. # shot:camTubos:camTubosL:50
Madeja: No hay nadie en las teclas. # shot:camTres:@madeja:34
Espe: Sí que hay. # shot:camEspe2:@espe:32
-> END

=== adios_madeja ===
Madeja: Tienes que pasar tú. Y yo la cierro detrás. Una puerta así no se deja encajá.
Espe: Vente.
Madeja: Yo arriba me canso, Espe. Y aquí hay doce más, y una ciudá entera que ya es mañana y no sabe qué se desayuna.
{ fin_wish:
- "home": Madeja: Pediste tu casa y te la dieron entera. Ve a ver si cabes.
- "madeja": Madeja: Tú pediste que no me pasara na malo. Así que esto no es malo. Está concedío.
- "truth": Madeja: Te llamaron ellos. Pero abriste tú. Y porque te lo pedí por favor.
- else: Espe: No pedí na, y ahora pediría que no llores. Eso no lo concede ni el Cuélebre.
}
A Madeja le entra la risa. Sola, sin avisar.
Madeja: «Eso no es una puerta. Eso es un presupuesto.» ...Porque es mu grande.
Espe: Has tardao to la noche.
Madeja: Trae la mano. El otro hilo era pa fiarme. Este es pa acordarme. # sfx:key_jingle
Espe: Eso son cuarenta euros más el desplazamiento.
Madeja: No los tengo.
Espe: Mejor. Me los debes. A mí el que me debe algo no se me olvida.
Madeja: Con Dios, Espe.
Espe: Eso se lo dices tú a las puertas. A mí dime lo otro.
Madeja abre la boca. La cierra. Doce llaves le tiemblan en el bajo del vestío.
Madeja: ...Abre, Espe. # wait:0.6
-> END

=== detras ===
Madeja: ¡Ya avisé! # auto:3 # sfx:gate_slam
Espe: ...Con Dios, puerta. # auto:3
-> END

// ---------------------------------------------------------------- cerrar
=== cerrar ===
Espe: Madeja. Dame la mano. La de cerrar. Yo sé hacer una cosa na más. Enséñame la otra.
Lucero: Hija mía. Piénselo. Detrás de esa madera está su casa. # shot:camLucero2:@lucero:36
-> END

=== adios_arriba ===
Espe pega la oreja a la puerta. Hay un aire acondicionao que gotea. Alguien se ríe en un balcón. # shot:camOido:@espe:28
Espe: Adiós, Encarna. Cómete tú la tortilla. # sfx:heartbeat
Espe: Adiós, guapa. Que te compre alguien que te cambie el aceite.
{ fin_wish:
- "home": Espe: Y mi casa la pedí yo, y me la dieron. Ahí se queda. Que no se diga que no tengo a dónde volver.
- "madeja": Espe: Yo pedí que esta estuviera a salvo. Po ea. Se vigila mejor de cerca.
- "truth": Espe: Me llamó un cura con guantes. Pero el teléfono lo cogí yo. Y esto también lo cojo yo.
- else: Espe: No pedí na. Y mira tú, ahora ya sé lo que quería. En las tiendas me pasa igual.
}
Espe: Adiós, Espe Bravo. Cerrajera. Veinticuatro horas.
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
A Madeja le entra la risa. Sola, sin avisar. # shot:camEspe2:@madeja:34
Madeja: «Eso no es una puerta. Eso es un presupuesto.»
Espe: Has tardao to la noche, hija. # wait:0.5
-> END
