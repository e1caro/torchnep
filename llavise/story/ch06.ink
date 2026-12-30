// Capítulo 6 — Maese Pérez. Un órgano precintao, un ciego que lo oye to y la Misa que no han dejao acabar.
// Escrito en andaluz, según la guía de STORY.md.
VAR named_lucero = false
VAR trust_lucero = 0
VAR madeja_rage = ""
VAR by_ear = false
VAR torno_dijo = ""

=== llegada ===
# sfx:door_slam
Madeja: Con Dios, puerta.
Espe: Todavía tengo agua en sitios que no tienen nombre. ¿Esto es Santa Inés?
Madeja: La calle Doña María Coronel. La iglesia del fondo es Santa Inés. Las monjas llevan aquí desde el siglo catorce, y no han salío ni a por pan.
La Giganta: Sopla de los tubos: yo ahí no entro.
Espe: ¿Por los hombros o por los principios?
La Giganta: Por el aire. Ese órgano tira del viento de media ciudá, y yo soy una veleta. Como entre, me pongo a dar vueltas y os saco la pila bautismal por el tejao.
La Giganta: Me quedo en la plaza. Si oís graznar a una paloma, soy yo perdiendo la paciencia. Y ustedes perdonad la espalda.
Madeja: Perdoná está.
-> END

=== plaza ===
Espe: Cinta blanca, una mesa sin nadie y un coche patrulla con cuatro patas. ¿Qué ha pasao aquí?
Madeja: La Misa del Gallo. Se junta gente, suena el órgano y, cuando se acaba, se hace de día. Pa la Suprema eso son tres delitos.
Espe: En mi barrio eso es un viernes.
La Giganta: Sopla de comisaría: han puesto precinto a los cuatro registros del órgano. Dicen que por alteración del orden. Yo he visto procesiones con menos papeles.
-> END

=== mesa ===
Un cartelito, con letra de funcionario: «Vuelvo en diez minutos. Sevilla, a 9 de julio de 1834».
Espe: Po va con retraso. Como el fontanero de mi madre.
-> END

=== cartel ===
SE BUSCA CERRAJERA. Por apertura con agravantes. Chaqueta amarilla, ganzúas, contestona. Se ofrece contrato fijo.
Espe: ...¿Me quieren detener o me quieren contratar?
Madeja: Las dos cosas. Por ese orden.
Espe: Y en este sí que me parezco.
Madeja: Te han puesto hasta el lápiz de la oreja.
Espe: En el de los Baños tenía cara de pan. ¿Quién me está dibujando a mí tan de cerca?
Madeja: Tápate con la capucha.
Espe: No tengo capucha.
Madeja: Po tápate con la cara de pan.
-> END

=== paqui ===
Paqui: ¡Quilla! ¿Tiene usté el resguardo? No me contestes, que ya sé que no.
Espe: Paqui, usté tenía el puesto en los Baños.
Paqui: Yo tengo el puesto donde se pierda algo. Y ahí dentro, miarma, se ha perdío media Misa. De la mitá pallá. Y nadie ha venío a reclamarla, por no rellenar el impreso.
Paqui: Ese señor del órgano, el pobre, vino una vez a preguntar por su pulso. Le dije que en existencias no me quedaba.
Espe: Las gafas las lleva usté en el moño.
Paqui: ¡Esas son las de lejos! Venga, mira y no toques. Bueno, toca y paga.
-> END

=== torno ===
# sfx:bell_small
Al otro lao de la madera hay una radio de pilas puesta mu bajito. Alguien la apaga.
Sor Quiteria: Ave María Purísima.
Espe: ...
Madeja: Te toca a ti. Si no contestas bien, no da ni la hora.
* [Sin pecao concebía.]
  ~ torno_dijo = "bien"
  Espe: Sin pecao concebía, hermana. Que mi abuela me traía a por los bollitos.
  Sor Quiteria: ¿Una con el dinero contao, y siempre un duro de menos? Esa ha estao aquí. En este torno. En este lao de abajo, digo.
  Espe: ...¿Mi abuela? ¿Cuándo?
  Sor Quiteria: Uy, hija, siempre está recién ida. Las abuelas no paran. El duro se lo tengo apuntao.
* [Buenas. Cerrajería Bravo.]
  ~ torno_dijo = "bravo"
  Espe: Buenas. Cerrajería Bravo, veinticuatro horas. La puerta de la iglesia, que está cerrá.
  Sor Quiteria: Claro que está cerrá, hija. Es un convento de clausura. Si estuviera abierto sería un bar.
- Madeja: Hermana Quiteria. Soy la de la Llavisé.
Sor Quiteria: Uy. La niña de las llaves. Yo entré en el torno en mil trescientos setenta y cuatro, y no he visto una cara desde entonces, pero a tu gente la conozco por el tintineo.
Sor Quiteria: Han venío los de la Suprema y me han precintao al músico. Reunión no autorizá, dicen. Cuatro gatos esperando una Misa. ¡Cuatro gatos, y de los cuatro solo uno era gato!
Sor Quiteria: La llave no os la puedo dar, que me la requisaron. Pero os puedo decir que el portón tiene un pestillo que baila, y que yo soy sorda de este oído. Del otro estoy oyendo la radio.
Espe: Hermana, usté y yo podríamos poner un negocio.
# sfx:stone_move
El torno da media vuelta. Encima viene un paquetito de papel de estraza.
Sor Quiteria: Bollitos. Pal ciego. Que no coma muchos, que se me hincha.
Madeja: Si lleva tres siglos diciendo que no tiene gana.
Sor Quiteria: Niña. Eso a él no se lo digas. Está mu sensible con lo de la tos.
-> END

=== porton ===
Espe: Enga, bonita, que no te hago na. Seis siglos sujetando al personal, y mira qué bien estás. # auto:5.0
-> END

=== dentro ===
# music:organo
Suena una nota. Una sola. Larga, y más limpia que el agua.
Espe: Ojú.
Madeja: ¿Lloras?
Espe: Es la humedá. A mí la música de iglesia, ni fu ni fa.
En los bancos hay gente. Llevan siglos guardando el sitio, cada una con lo de su época y un abrigo encima.
-> END

=== gente ===
Sisebuta: Shhh. Que va a empezar.
Espe: ¿Lleva usté mucho esperando?
Sisebuta: Desde el rey Recaredo. Yo vine a otra cosa, a un concilio, pero me senté y ya me dio lástima irme.
Lleva una fíbula de oro del tamaño de un plato y, encima, una rebeca de punto con una bolita en cada manga.
Toñi: Doña Sisebuta, que esto no es un concilio, que es un concierto. Yo tengo la entrada. Quince de mayo del ochenta y tres. Triana, en el teatro.
Sisebuta: Esta criatura dice que viene a ver a Triana, y yo le digo que Triana está ahí enfrente, cruzando el río.
Toñi: Lleva así desde que me senté.
-> END

=== cosme ===
Un hombre con peluca empolvá y pantalones de chándal le pasa la gamuza a un candelero apagao.
Eulogio: Eulogio Baena, sacristán, pa servirle. Desde el terremoto. Se cayó la araña, dije «ahora lo recojo», y aquí estoy.
Espe: ¿Y los papeles esos de las puertas?
Eulogio: Precintos. Mil perdones, pero no se pueden tocar. Yo lo digo porque tengo que decirlo. Ahora, que si usté los toca, yo ahora mismo me voy a poner a limpiar este candelero por la otra cara.
-> END

=== maese1 ===
Maese Pérez: Pasen, pasen. Llevo una hora oyéndolas venir. Una que anda en ropa mojá y otra que suena a cuatrocientas llaves y no quiere que se le note.
Espe: ¿Una hora? ¿Por dónde?
Maese Pérez: Por los tubos, hija. No se acaban en la pared. Van por debajo de cada calle, y por cada boca me entra Sevilla. Ahora mismo hay un señor en la Alfalfa friendo un huevo. En si bemol.
Maese Pérez: Usté habla en fa sostenío. Y usté, la de las llaves, no habla en na. Se aguanta el tono. Eso le va a hacer daño en el pecho, criatura.
Madeja: Maese. La Hermana le manda bollitos.
Maese Pérez: Ay, qué mujer. Póngalos ahí, que ahora no tengo gana. Llevo un tiempo desganao. Un constipao que se me ha alargao.
Espe: ¿Cuánto se le ha alargao?
Maese Pérez: Desde una Nochebuena.
Espe: ¿Desde cuál?
Maese Pérez: No ponga usté el deo en esa tecla, hija mía, que esa no suena.
# pose:maese:listen
Madeja: La Vieja del Candil vio cómo sacaban a mi gente. Vio que les leían un papel. Lo que ponía, dice que lo habrá oío alguien.
Espe: Y que le debe usté un aguinaldo.
Maese Pérez: Tres le debo. Pero esa lo que quiere es que se los cante.
Madeja: Maese. El papel.
Maese Pérez: ...
Maese Pérez: Eso está en la voz humana. Es un registro: cuatro filas de tubos, y la última habla. Habla con to lo que ha entrao por ella. Y yo no se lo puedo tocar, porque me lo han cerrao.
Maese Pérez: Cuatro precintos. El flautao, la trompetería, los nasardos y la voz humana. Vino la pareja, mu educaos. «Reunión no autorizada con agravante de belleza», me leyeron. Eso último me gustó.
Espe: O sea, cuatro puertas cerrás y cuatro lacres. Eso son ciento sesenta euros más el desplazamiento.
Maese Pérez: Más el desplazamiento, sí. Viene usté de mu lejos. Eso también se le oye.
Maese Pérez: ¿Usté cómo abre, hija? ¿Con los deos?
Espe: Con los deos y con paciencia.
Maese Pérez: Con los deos abre cualquiera. Venga aquí. Ese arcón de aire se llama el secreto. No es broma, se llama así. Ábramelo, pero de oído.
-> END

=== leccion ===
Maese Pérez: Una cerradura es un acorde que alguien ha dejao a medias. Cada pitón tiene su nota. Usté empuje y escuche: cuando esté en su sitio, deja de quejarse.
Espe: Las cerraduras no se quejan.
Maese Pérez: Calle, que la está usté ofendiendo.
-> END

=== leccion2 ===
# sfx:organ_chord
Maese Pérez: ¡Ahí! ¿Lo ha oío usté? Do, mi, sol y un poquito de óxido.
Espe: Lo he oío. Me cago en to, lo he oío. Diez años en el oficio, y me estaban cantando.
Madeja: Cosas que no existen, número catorce.
Espe: No. Esto existe. Esto lo que pasa es que no me lo habían dicho.
Maese Pérez: Ande, vaya. El flautao y la trompeta están al levante. Los nasardos y la voz, al poniente, por el claustro. Yo la espero aquí. Ocho compases, o los que hagan falta.
~ by_ear = true
-> END

=== plomos ===
Espe: Mira. «Cerrado por orden». La cinta, el lacre y el papel. No les falta más que el lacito.
Madeja: El fuelle va por peso. En esta casa to pesaba trece: trece arrobas, y ni una más. A mi madre le parecía de buena educación.
Espe: Dos, cuatro, seis y siete. Y cuatro bultos de plomo, sin carretilla. Esto por teléfono no lo dicen.
-> END

=== plomos_mal ===
Espe: Eso no son trece. No sé lo que es, pero trece no es. # auto:3.4
-> END

=== plomos_bien ===
Madeja: Trece. # auto:2.2
Espe: Justas. Ni en la frutería de mi calle. Voy a la rueda. # auto:3.5
-> END

=== lacre1 ===
# sfx:organ_chord
Maese Pérez: ¡El flautao! ¡Alabao sea Dios, el flautao! Eso es respirar, hija. Perdóname, órgano, que te he tenío a media asta. # auto:5.0
Espe: ¿Se le oye desde aquí? # auto:2.2
Madeja: Se le oye desde Carmona. # auto:2.2
-> END

=== fuelle ===
Espe: Vale. Fuelle arriba. Rueda abajo, al fondo del pasillo. Y el aire se va por el camino.
Madeja: Mi abuela decía que la trompetería es como la gente: hay que darle aire y salir corriendo.
Maese Pérez: ¡Con el compás, hija! ¡Tire usté cuando baje, no cuando le dé la gana! ¡Que eso no es una cisterna!
-> END

=== fuelle_lleno ===
Maese Pérez: ¡Ya está hinchao! ¡Corra, corra, que son ocho compases y uno es de silencio! # auto:5.0
-> END

=== fuelle_vacio ===
Maese Pérez: Se nos ha desinflao. No pasa na. A mí me pasó una vez con un arzobispo delante. # auto:5.0
-> END

=== lacre2 ===
# sfx:organ_chord
Espe: ¡Toma ya! Ese lacre te lo mandas a la Suprema por correo. # auto:3.7
Maese Pérez: ¡La trompetería! ¡Que se entere el barrio! # auto:3.2
Madeja: Se ha enterao el barrio. Vamos ligero. # auto:2.7
-> END

=== tubos ===
Espe: Tres faroles, y ni un guardia.
Madeja: Lo ponen así cuando faltan agentes. El farol mira, y lo que ve va al expediente. Se cierran un momento pa parpadear.
Espe: Vamos, una cámara. Cosas que no existen, número quince: el radar.
Maese Pérez: Hija, por ese tubo la oigo. Se cierran a compás. Tres tiempos de noche y tres de luz. Métase entre los tubos cuando toque luz, que yo la tapo.
-> END

=== lacre3 ===
# sfx:organ_chord
Maese Pérez: Los nasardos. Esos se ríen, ¿los oye? Suenan a niño con mocos. Llevaban cien años sin reírse. # auto:5.0
Madeja: Ja. # auto:2.2
Espe: ¿Qué? # auto:2.2
Madeja: «Si estuviera... lo otro, sería un bar». # auto:2.6
Espe: Eso ha sío hace media hora, Madeja. # auto:2.4
Madeja: Es mu bueno. # auto:2.2
-> END

=== pareja ===
Benítez: Artículo uno: lo cerrao, cerrao está. Buenas noches, puerta. Buenas noches, puerta. Buenas noches, puerta.
Ortiz: Benítez. A las puertas no se les pasa lista.
Benítez: Mi alguacil, he levantao acta del pozo. Está abierto. Por arriba.
Ortiz: Es un pozo, hijo.
Benítez: Eso ha alegao él. He leío la orden de las monjas otra vez y no me aclaro. ¿El delito es la Misa o es la música?
Ortiz: El delito es que se junten. Uno rezando es un vecino. Cuarenta rezando a la vez es orden público. Mañana me jubilo, y te lo quedas tú enterito.
Benítez: Eso me dijo usté el siglo pasao. ¿Y si un día la acaban, mi alguacil?
Ortiz: Po se hace de día, Benítez, y cada uno a su casa. ¿Tú te crees que yo no lo he pensao?
Ortiz: ...Ojú, los pies.
Espe: Son dos y un pasante. La puerta de la voz está en la paré del fondo.
Madeja: Por el jardín no miran. Les da coraje mancharse los zapatos.
-> END

=== voz ===
Espe: Aquí hace un frío que no es de frío.
Madeja: Es por los faroles. Es luz de archivo.
Espe: Mira el lacre. Este lo han puesto con ganas. Vamos a ver, bonita. Tú de esto tienes que estar harta. Cinco notas. Dime la primera.
-> END

=== voces ===
# sfx:organ_chord
El lacre se parte. El tubo grande coge aire, como quien lleva callao mucho tiempo.
Una voz de niño: ¡Agua! ¡Que viene el río!
Una voz con ese y toga: Decidle a mi mujer que la casa de Itálica no se vende.
Una voz por megafonía: Bienvenidos a la Isla de la Cartuja. Les rogamos no se separen de sus hijos.
Espe: Son... ¿Quiénes son?
Madeja: To lo que se dijo cerca de una boca de tubo. Está to ahí. No se tira na.
Una voz de mujer: Con Dios.
# face:madeja:sSello
Madeja: ...
Espe: Madeja. ¿Esa era...?
Madeja: Así cerraba ella. Con la mano plana, y como si la puerta fuera de la familia.
Madeja: Dame un momento. Solo trece segundos.
-> END

=== ortiz ===
Ortiz: No se asusten ustedes. O asústense, pero bajito, que hay que rellenar un impreso.
Espe: Documentación, ¿no?
Ortiz: Tendría que pedirla. Y tendría que ver ese lacre roto. Lo que pasa es que hoy traigo las gafas de cerca, y ustedes están lejos.
Madeja: Está usté a cuatro pasos.
Ortiz: Lejos, señorita. A mí esa música... En mil ochocientos y pico yo tenía un puesto aquí, en el tercer banco. Con mi mujer. Lo del precinto lo firmé yo, porque lo firma siempre el que no está de acuerdo.
Ortiz: En diez minutos doy parte. Los minutos míos son largos. Han llamao al de arriba, ¿estamos? Al de los guantes. Enga, circulen.
Espe: ...Gracias, alguacil.
Ortiz: No he dicho na. Eso conste en acta: que no he dicho na. Mañana me jubilo.
-> END

=== vuelta ===
Maese Pérez: Cuatro. Tengo los cuatro. Déjenme que me limpie los deos.
Espe: ¿Se encuentra usté bien?
Maese Pérez: Un poco de fatiga. Será el constipao. La última vez que tuve los cuatro era Nochebuena, y me quedé a medias. Estaba yo alzando el... y me quedé a medias. Me dio como un sueño.
Maese Pérez: Desde entonces no la he tocao entera. Me da apuro. No vaya a ser que termine.
Maese Pérez: Hija. Antes de ponerme, una cosita. Usté el teléfono... ¿lo coge siempre?
Espe: Veinticuatro horas, lo pone en la moto. ¿Y usté cómo sabe lo que es un teléfono?
Maese Pérez: ...De oídas.
Madeja: ¿Qué es un teléfono?
Maese Pérez: Na, hija. Una boca de tubo, con mu mal genio. Ya se lo digo luego, que ahora se me enfrían los deos.
* [Tóquela. Nosotras no nos movemos de aquí.]
  Espe: Tóquela, maestro. Que nosotras no nos movemos de aquí.
  Maese Pérez: Eso me dijo mi hija. Y no se movió. Mu buena niña. Ande, siéntese, que esto es largo y empieza bajito.
* [Si termina, se empieza otra vez.]
  Espe: Po si se termina, se empieza otra vez. Como el alquiler.
  Maese Pérez: ¡Je! Otra vez. Da capo. Fíjese usté: trescientos cincuenta años de oficio y no se me había ocurrío.
- -> END

=== toca ===
Nadie en los bancos respira. Tampoco es que respiraran mucho.
Sisebuta: ¡Ha empezao!
Toñi: Ahora sí que valía la entrada.
# sfx:stone_move
Y al fondo de la nave, una losa que llevaba siglos quieta decide apartarse.
Maese Pérez: Eso es por la nota grave. A los Llavisés les gustaba guardar las cosas donde solo entrara la música. Bajen, bajen. Yo sigo. No se me vaya a cortar otra vez.
-> END

=== cripta ===
Madeja: Doce nichos, uno por puerta. Y el de la Real, al fondo, vacío.
Espe: Doce cajas. ¿Y en cuál está la llave?
Madeja: En la que conteste. Esa bocina recoge el órgano. La caja que tiene llave suena igual. Las otras suenan a caja.
Espe: ¿Y por qué no pone «aquí»?
Madeja: Porque sabemos escribir, pero desconfiamos.
-> END

=== nicho_mal ===
Espe: Nada. Suena a caja de zapatos. # auto:2.2
-> END

=== nicho_bien ===
# sfx:organ_note
Espe: Esta. Esta canta. Hola, guapa.
# sfx:key_jingle
Madeja: La del Osario. Le falta un diente. Se lo partió mi tía Aixa discutiendo con mi otra tía Aixa.
Madeja: Tres.
Espe: Quedan nueve. Cuando empezó esto eran más, así que vamos de rebajas.
Madeja: Quedan diez. La trece no durmió aquí nunca, pero yo la cuento. Es de mala educación no contarla.
-> END

=== arriba ===
Maese Pérez: Ya la oigo en el aro. Tres llaves. Hacen un acorde menor. Pobrecitas.
Madeja: Maese. Toque la noche de los faroles.
Maese Pérez: Hija mía... Yo ese tubo lo tengo tapao con un pañuelo desde entonces. No por la Suprema. Por mí. Que no lo quería oír otra vez.
Madeja: Yo lo oí desde debajo de una mesa. Quiero oírlo de pie.
Maese Pérez: ...
Maese Pérez: Tiene usté razón. Es corto. Eso es lo peor que tiene: que es mu corto. Y mu educao.
-> END

=== lavoz ===
# sfx:organ_note
Primero no es música. Es una calle llena de gente: agua por los tobillos, un perro, uno que pregunta si hay barcas.
Luego, una campanilla. Y una voz. No está enfadá. Es una voz que da las gracias. # sfx:bell_small
Fray Lucero: Vecinos, les agradecemos la puntualidá. Será un momento.
Fray Lucero: «Atendida la crecida del río, y por la seguridad de todos, este Santo Oficio dispone que nadie entre ni salga de la ciudad hasta que acabe la Misa del Gallo». Guarden el papel, que trae el sello.
Un vecino: ¿Y a qué hora acaba, padre?
Fray Lucero: A la suya, hijo mío. Como todos los años.
Un papel que se dobla. Pasos. Y la misma voz, bajito, como el que se acuerda de una cosa en la puerta. # sfx:page
Fray Lucero: Suban al coro. Que pare el organista. Con mucho cuidado, que es un señor mayor. Y pónganle un abrigo, que ahí arriba hay corriente.
El órgano se corta a media nota. No vuelve. # wait:1.4
Y en ese silencio, al fondo de la calle, una mujer a grito pelao.
Una voz de mujer: ¡Vecinos! ¡Que esto no es el río! ¡Que el río luego se va!
Fray Lucero: Señora Llavisé. Ya han avisado ustedes, y se lo agradecemos. Acompáñenlas. Cada una por su puerta. Y con luz, que no tropiecen.
Una rueda de afilar. Una flauta que baja la escala y se calla. Una tranca. Otra. Otra. # sfx:gate_slam # wait:0.8
Una voz de mujer: ¡Ya avisé!
Más lejos: ¡Ya avisé!
Y por fuera de la muralla, chiquitito, como una moneda en un pozo: ¡Ya avisé! # wait:1.2
Después, el agua. Que esa sí se fue. # codex:vispera
-> END

=== rabia ===
Madeja: Ese aviso lo oí yo. Desde debajo de la mesa. Creí que era por el río.
Madeja: Y salí, y cerré la ventana. Que es lo que se hace. # wait:1
{ named_lucero:
    Madeja: Tú dijiste su nombre en voz alta, y a mí me dio miedo. Ya no me da.
- else:
    Madeja: Tú no quisiste decir su nombre, por el agua. Dilo ahora. Aquí, que esto lo guarda.
    Espe: Fray Lucero.
}
Madeja: ¡Un abrigo! ¡Le mandó poner un abrigo! ¡Nos echó a la calle con luz, pa que no tropezáramos! # sfx:organ_wrong
Maese Pérez: Hija... Está usté sonando. Por primera vez. Dios mío, qué nota.
Madeja: Voy a salir por esa puerta. Voy a esperarlo. Y no voy a cerrar na.
* [Sujetarla. «Así no. Así te apunta a ti también.»]
  ~ madeja_rage = "held"
  Espe: No. Mírame. Así no. Ahí fuera hay cuarenta faroles, y él está esperando justo eso. Así te apunta a ti también.
  Madeja: ¡Suéltame!
  Espe: No te suelto. Si quieres me pegas. Tengo mutua.
  Madeja: ...
  Madeja: No me sueltes entonces.
  Espe: Que no. Que yo de aquí no me muevo hasta que se te pase, y si no se te pasa, me empadrono.
* [Ponerse a su lao. «Yo te lo abro.»]
  ~ madeja_rage = "shared"
  Espe: Vale.
  Madeja: ¿Vale?
  Espe: Que vale. Que yo también. Donde se meta ese hombre, sea la puerta que sea, yo te la abro. De balde. Ni el desplazamiento.
  Madeja: ...Tú nunca haces na de balde.
  Espe: Po por eso. Pero hoy no, que nos coge a las dos en zapatillas. Primero las llaves. Cuando le demos, que no le quede ni una.
- Madeja: No sé qué se hace ahora. En mi casa, cuando pasaba algo, se cerraba una puerta.
Maese Pérez: Ahora se llora, hija mía. Cuatro compases. Yo la acompaño. Y no se apure, que esto tampoco lo va a oír nadie: ha sío el órgano.
-> END

=== llaves ===
# pose:maese:listen
Maese Pérez: Chsss. Las dos. Que ya es su hora. # wait:0.8
Mu lejos, por dentro de los tubos, una mano plana da en una madera. Una vez. # sfx:land # wait:0.8
Una voz de mujer: Con Dios. # face:madeja:tubos
Madeja: Eso no es de aquella noche.
Maese Pérez: No, hija. Eso es de ahora. Viene cada noche a la misma hora, por fuera, y cada noche a una puerta. Ayer fue la del Sol. Hoy, la de Córdoba.
Espe: ¿Eso está lejos? Que yo corro mucho.
Maese Pérez: Da una vez na más, y se va. Que por los caminos también apuntan.
Madeja: Está dando la vuelta a la muralla. Como si fuera su casa.
Espe: Mirando a ver si está bien cerrá.
Madeja: Mirando a ver si alguien hace lo otro. # wait:0.8
Madeja pone la mano plana en el tubo. No dice na. La deja ahí trece segundos.
Espe: Maestro. El papel decía «hasta que acabe la Misa». O sea, que si usté la acaba...
Maese Pérez: Se hace de día. Y con el día se acaba la orden, que está por escrito. Yo empiezo toas las noches, hija. Y toas las noches, al llegar al alzar, sube uno mu amable con un abrigo.
Espe: Po alguna noche habrá que pillarlos sin abrigos.
Maese Pérez: Con las puertas atrancás, ¿pa qué? ¿Pa que vean el sol por el ojo de la cerradura? Primero, las llaves. Se oyen. Las llaves, de noche, tienen frío.
Maese Pérez: Una, de plata, está cocía dentro de un cántaro, en Triana. Cinco las tiene la Suprema en su Registro, en el Castillo de San Jorge, colgás y con su etiqueta. Esas no cantan: rezan.
Maese Pérez: Otra se la tragó la señora de bronce que tienen ustedes en la plaza.
Espe: ¿La Giganta? ¿Y no ha dicho na?
Maese Pérez: Le dará vergüenza. Le tintinea cuando se gira. Y las dos últimas las tiene el Cuélebre, debajo de to. A ese no lo oigo. A ese lo noto en los pies.
Espe: Tres nuestras, una, cinco, una y dos. Doce. ¿Y la trece?
Maese Pérez: La de la Puerta Real no salió nunca de su puerta. Ahí pone el tubo, y no suena. Un silencio mu bien afinao.
-> END

=== llaman ===
# sfx:matraca:puerta
Una voz fuera: ¡Santo Oficio! ¡Abran!
Maese Pérez: Esa matraca está un cuartito de tono baja.
Benítez: ¡Abran, hagan ustedes el favor! ¡Tienen derecho a confesar! ¡To lo que callen podrá ser utilizao en su contra!
Eulogio: ¡Ya va! ¡Que no encuentro la llave! ¡Desde el terremoto!
Maese Pérez: Váyanse por la cripta. Tiene una puerta que da al río, y el río da a Triana. Yo me quedo. Hoy tengo los cuatro registros y la casa llena. Voy a ver hasta dónde me dejan llegar.
Espe: Véngase usté. Lo van a detener.
Maese Pérez: ¿A mí? ¿Por qué? ¿Por tocar? ¿Y qué me van a hacer, hija? ¿Darme un disgusto?
Maese Pérez: ...
Maese Pérez: Que yo ya lo sé, criatura. Lo que tengo. No es un constipao. Pero si se dice, hay que pararse.
Espe: Po no se dice.
Maese Pérez: No se dice. ¡Corran! ¡En fa sostenío!
-> END

=== hilo ===
Madeja se para. Le ata un hilo colorao en la muñeca, por encima del encaje.
Maese Pérez: ¿Qué color tiene?
Madeja: Rojo.
Maese Pérez: Qué bonito. Suena a la.
-> END

=== rio1 ===
Espe: Se oye el portón. Enga, bonita, que vengo con prisa y con educación. # auto:4.4
Madeja: Han entrao. Están pidiendo la documentación a los bancos. # auto:3.8
-> END

=== rio2 ===
Madeja: Con Dios.
Madeja: No. Con Dios, no.
# sfx:gate_slam
Madeja: ¡Ya avisé!
-> END

=== final ===
Arriba, el órgano ha empezao otra vez. Desde el principio. Va subiendo, y sube, y llega al sitio. Y se para. # wait:1.2
Espe: Ya le han puesto el abrigo.
Madeja: Mañana empieza otra vez.
Espe: Aquí mañana no hay.
Madeja: Po luego. # wait:0.8
Espe: Cosas que no existen, número dieciséis. Un río debajo de un convento.
Madeja: Es el de siempre. Lo que pasa es que lo taparon.
{ madeja_rage == "held": Madeja: Gracias por no soltarme. | Madeja: Eso que has dicho. Lo de la puerta. ¿Me lo pones por escrito? }
{ madeja_rage == "held": Espe: Me has dejao el brazo pa llevarlo al Virgen del Rocío. De na. | Espe: Con membrete. Cerrajería Bravo, veinticuatro horas. }
Espe: ¿Y eso de allí?
Madeja: Triana. Huele a barro cocío. Tú no toques los cántaros.
Espe: ¿Por qué nadie me dice nunca «toca, Espe, toca»?
-> END

// ---------- encuentros (los ganchos, en handoff/story/HOOKS_A.md) ----------

=== coronel ===
Una monja alta, con el velo echao hasta la barbilla. Está sentada al lao de una puerta chica, como quien guarda un sitio. # codex:tile_coronel
Coronel: Miradla bien, vos que sois del oficio. La mandé hacer yo. # shot:coroB:coroPuerta:40
Espe: Hoja de nogal, tres cerrojos... Por este lao no tiene ojo. # cam:auto
Coronel: No.
Espe: ¿Y si alguien llama?
Coronel: Se le oye. # wait:0.8
Espe: Esta no la toco yo, madre. Ni por cuarenta, ni por cuatro mil.
Coronel: Pues sois el primer cerrajero a quien le oigo una cosa sensata.
Espe le ha mirao el velo. Un momento na más.
Coronel: Miráis, y hacéis bien. Os dirán que lo hice por no ser suya. Lo hice por ser mía.
Madeja: Con Dios, madre. Está mu bien cerrá.
Coronel: Otra cosa. Dicen que el Oficio guarda en un armario la cabeza del rey don Pedro, y que habla. Si un día la lleváis encima, que los oficios dan muchas vueltas, por mi casa no pasa.
Espe: ¿Ni envuelta?
Coronel: Ni en cabeza.
-> END

=== demandadera ===
Una mujer con mantón y una cesta tapá, en el sitio donde se ve a to el que entra. Habla de lao, sin mover la cabeza. # codex:tile_becquer
Demandadera: ¿Ves al de la capa grana? Marqués. Viene por la condesa viuda. La condesa viuda viene por el sermón. Así llevan desde Felipe Segundo. # shot:demB:demMarques:30
Demandadera: Ese otro, con tanta cruz en el pecho, tiene pa comprar la calle. Y se trae el cabo de vela de su casa, y luego se lo lleva. # shot:demB:demCruces:28
Espe: ¿Y esa del abrigo? # cam:auto
Demandadera: Esa ha llegao a su hora, no tiene na. Ahora, la de amarillo... Esa está en los papeles. Muerta de un susto, dicen. Y en zapatillas de deporte. # shot:demB:demAbrigo:24
Espe: Señora, que la de amarillo soy yo. # cam:auto
Demandadera: Calla, hija, que me pierdo.
Espe: ¿Y al organista qué le pasó?
Demandadera: Un mareo, dicen. Yo no digo na. Yo digo que subieron al coro cuatro mareos, y con guantes.
Demandadera: Esto se lo conté yo tal cual a un muchacho con ojeras, que lo apuntaba to. Los guantes los quitó. Y puso ángeles.
-> END

=== hija ===
Una novicia limpia una reja con un pañito, mu despacio. Al otro lao de la reja está el fuelle del órgano.
Novicia: Bajito, que oye crecer la hierba. Ese de arriba es mi padre. # cam:auto # pose:novicia
Espe: Dice que está constipao.
Novicia: Ustedes decirle que sí. # wait:0.6
Novicia: Al año de aquello me senté yo en su banco, por no dejarlo solo. Puse las manos. Y sonó. Y yo no había apretao entoavía.
Espe: ¿Y ya no toca usté?
Novicia: Limpio las teclas, sin apretar. ¿Y si toco, y me contesta?
Espe: Eso está bien, ¿no?
Novicia: Es que me va a corregir.
Madeja: ¿Él sabe que está usté aquí?
Novicia: Yo le dije que no me movía. Y no me he movío. De noche, cuando va llegando al alzar, le doy yo al fuelle. Él se cree que es el viento.
-> END
