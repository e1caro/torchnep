// Capítulo 7 — Triana. El barrio de los alfareros, al otro lao del río enterrao. Diez mil cántaros y uno que suena distinto.
// Escrito en andaluz, según la guía de STORY.md.
VAR ortiz_lied = false
VAR mercy_ortiz = false
VAR nino_toll = ""
VAR giganta_hilo = false
VAR lanas_promesa = false
VAR maravedis = false

=== llegada ===
# sfx:door_slam
Madeja: Con Dios, puerta.
Espe: Ojú. ¿Eso es el Guadalquivir?
Madeja: El brazo que enterraron. Y ese, el puente de antes. Barcas amarrás con cadenas. Lo pusieron los míos pa unos días.
Espe: ¿Cuántos días?
Madeja: Casi setecientos años.
La Giganta pone un pie en las tablas. El puente entero se queja y baja un palmo. # sfx:gate_creak
Espe: A ver, el recao de Maese Pérez. La llave de plata la coció un alfarero dentro de un cántaro, pa que no la encontrara el Oficio. Un cántaro, entre diez mil. A cuarenta euros el aviso más el desplazamiento...
Madeja: Cuatrocientos mil. Y un solo desplazamiento.
Espe: Me gustas más cuando haces cuentas.
-> END

=== veleta ===
Espe: Oye, Giganta. Dice Maese Pérez que tintineas. # auto:3.2
Giganta: Será el viento. # auto:2.2
Espe: ¿Por dentro? # auto:1.8
Giganta: Ahora sopla pacá, y vengo. Cuando sople pallá, iré pallá. Es lo único que tengo que declarar. Fuera, paloma. # auto:6
-> END

=== hueco ===
Falta una barca. Donde tenía que estar hay cinco metros de agua negra. Al lao, en una gabarra, un muchacho con jubón, golilla y un loro en el hombro.
Grumete: ¡Alto! ¿Eso que traen ustedes detrás es la mar? # face:grumete:espe
Espe: Es una puerta, chiquillo.
Grumete: Menos mal. Me enrolé en la flota de Indias en mil quinientos ochenta y siete y me mareé en la tabla de subir. Embarco mañana.
Espe: ¿Y la barca que falta?
Grumete: La ha soltao la Suprema. Le echaron un candao al torno y un papel que pone «Por obras».
El loro lo repite. «Por obras.»
* [Ese candao lo abro yo]
    Espe: Ese candao son cuarenta euros más el desplazamiento.
    Grumete: Tengo tres granos de cacao, un bono del monorraíl y el loro.
* [¿Y si nos llevas en la gabarra?]
    Espe: ¿Y no nos puedes pasar tú en la gabarra?
    Se pone del color de la cera. El loro le abanica con un ala.
    Espe: Na, na. Dame el candao.
- -> END

=== barca ===
Grumete: ¡Ay, que se mueve! ¡Que esto es la mar!
Espe: Que es una barca, miarma. Y viene sola.
Grumete: Tenga usté, mi licencia de pasajero. Al final del puente hay un control, y sin papeles no se existe. Yo hasta mañana no la gasto.
Espe: La mía se me mojó en los Baños. Del sello queda un churrete.
-> END

=== control ===
Un mostrador, un sello y un brasero. El familiar del mostrador lleva la sotana colorá, la espada colgá de la silla pa que no le estorbe, y una taza que pone «Expo 92». # face:guardia:espe
Guardia: Buenas noches. Documentación, haga usté el favor.
Espe: Aquí tiene. Recién sacá del cajón.
-> nombre
= nombre
Guardia: ¿Nombre y oficio?
* [Esperanza Bravo, cerrajera]
    Guardia: Cerrajera no lo diga usté ni en broma, que ahí detrás hay un cartel. Aquí pone otra cosa.
    -> nombre
* {ortiz_lied} [Encarnación Vega, costurera]
    Guardia: Esa ya la tenemos. Aquí pone otra cosa.
    -> nombre
* [Diego Ruiz, grumete]
    Guardia: ...Está usté mu cambiao.
    Espe: La mar.
- -> motivo
= motivo
Guardia: ¿Lleva usté algo que declarar?
* [Na]
    Guardia: Aquí pone que sí. Un bicho.
    -> motivo
* [Un puñao de ganzúas]
    Guardia: No lo he oío. Vuelva usté a contestarme, que esta noche tengo mu poco papel.
    -> motivo
* [Un loro]
    El familiar mira el papel. Mira a Madeja. Mira el papel. # face:guardia:madeja
    Madeja: Yo no soy un loro.
    Espe: Habla mu bien. Lo tiene desde chico.
- Guardia: Uno con plumas y uno sin plumas. Pasen. ¿Y esa señora tan alta?
La Giganta ya ha pasao la barrera por encima. Sin darse cuenta.
Giganta: Con este viento, vengo con ellas.
Guardia: Po conste. «Con este viento.» # sfx:edict
-> END

=== cartel ===
SE BUSCA CERRAJERA. Han acertao con la chaqueta, con los aros y con la cara de sueño. La nariz es de otra. Debajo ponen el sueldo.
Espe: Me están cogiendo el aire. Y lo han subío. # auto:3.4
-> END

=== castillo ===
Espe: ¿Y ese muro qué es? # shot:camCastillo:lookCastillo:50
Madeja: El castillo de San Jorge. La Jefatura.
Espe: Venimos a robarle a la policía en el portal de al lao. Esto es meterse en la nevera de un guardia civil.
Madeja: ¿Pa qué se iba a meter nadie en la nevera de un guardia civil?
Espe: Déjalo, hija. Ya caerás. # shot:camGig:@giganta:40
Giganta: Sopla de poniente: yo sigo con ustedes. Pero esos patios son chicos. Iré por los tejaos.
-> END

=== agua ===
Vecina: ¡Agua! # auto:1.6
Vecino: ¡Agua! # auto:1.6
Zahra: ¡Chist! ¡La amarilla! ¡Pa dentro, que hay pareja en la calle! # auto:3.5
-> END

=== paqui ===
Paqui: ¡Quieta! «Cerrajera, una, sin puente de vuelta.» ¿Tiene usté el resguardo?
Espe: Paqui, que acabo de llegar.
Paqui: Y ya vas a perder algo. Algo gordo. Lo tengo hasta etiquetao, pero no me dejan decirlo.
-> END

=== multa ===
Guardia: Puerta de horno abierta. Sin licencia de apertura. Veinte maravedíes. # sfx:edict # shot:camMulta:@guardia:44
Zahra: ¡Que es un horno, criatura! ¿Por dónde le meto los cántaros?
Guardia: Con el horno cerrao, señora. Como to el mundo. Circulen.
Zahra se guarda la multa en una tinaja. Dentro hay otras cuatro mil. # cam:auto # hide:guardia
Zahra: Quinientos años de vecinos llevamos con ellos, y ni una vez han traío un cántaro de vuelta.
-> END

=== zahra ===
Zahra: ¡Cuidao! Que pisas a Manolo. # face:zahra:espe
Espe: ¿A quién?
Zahra: Al lebrillo. Pídele perdón, que es mu sentío.
Una aljuba almohade, de cuando se hizo la torre, y una gorra del Mundial del ochenta y dos. En los bolsillos, estrellas de barro.
Zahra: ¡Uy, tú eres del doce, como yo! Aquí son tos del dieciocho, del veinte... Gente nueva. # face:zahra:madeja
Espe: Señora, buscamos un cántaro con una llave dentro. No sé cómo se llama. # face:zahra:espe
Zahra le tapa las orejas a Manolo con las dos manos.
Zahra: El de Rufino el Sordo. En Triana se guardan cosas en los cántaros desde siempre, es un oficio. Pero Rufino la metió en el barro antes de cocerlo. Treinta años le preguntó la Suprema dónde estaba, y él: «¿Qué?».
Espe: Ese hombre es mi ídolo.
Zahra: ¿Tú tienes oído? Po a verlo. Esos son cinco hermanos, y suben como una escalera. Falta la chica, que se me ha escapao. Dale a los sueltos y tráemela.
-> END

=== mal_igual ===
Zahra: ¡Ese es Paco! Dice lo mismo que su hermano. Por eso no se hablan. # auto:4
-> END

=== mal_alto ===
Zahra: ¡Esa es mi suegra! Se ha saltao tres escalones, como hacía siempre. # auto:4
-> END

=== familia ===
Zahra: ¡Mi Lucía! ¿Dónde te habías metío, sinvergüenza?
Zahra: Mira, te lo digo porque le has pedío perdón a Manolo. Rufino hizo dos cántaros del mismo pellizco de barro. Mellizas.
Zahra: Le das a una y contesta la otra, esté donde esté. La de la llave no se sabe. La otra la tiene Lucio, en las ánforas.
Espe: ¿Y cómo la conozco?
Zahra: Rufino firmaba con una oreja. La melliza lleva dos. Y eso solo lo enseña un candil de los buenos.
-> END

=== carro ===
Cinta de la Suprema de paré a paré. Un familiar. Y un farol que llena la calle entera. # shot:camCalle:guardia:26
Espe: Ni una sombra. Quien haya puesto ese farol no tiene corazón. # cam:auto
Madeja: Hay un carro. Un farol no alumbra lo que hay detrás de lo que alumbra.
Zahra: ¡Se llama Manolo! ¡Y empújalo por detrás, que por delante le da vergüenza!
-> END

=== carro_va ===
Familiar: Un carro. Viene un carro. ¿Formulario de carro? No me quedan. No lo he visto. # auto:4.5
-> END

=== cuenta ===
Lucio: Siete mil cuatrocientas once. Siete mil cuatrocientas doce...
Espe: Buenas noches.
Lucio: ...¡Me cago en los idus! Una. # sfx:crate # face:lucio:espe
Toga de cuando esto era Híspalis, corona de laurel y una tablilla de cera donde pasa las cuentas con un deo, parriba y pabajo.
Lucio: Dos mil años contando ánforas. Una vez iba por nueve mil, y va y tiembla la tierra. Mil setecientos cincuenta y cinco.
Espe: ¿Y no se le caen? Es que acaban en punta.
Lucio: ¡El ánfora se clava! Lo que tiene el culo plano es un mueble. Y el vidriao ese, una moda. Como el cero.
Madeja: El cero lo trajimos nosotros.
Benítez: ¡Registro! ¡Cántaro, uno! ¡Vacío! ¡Roto! ¡Y sellao! ¡Buenas noches, estantería! # sfx:pot_smash # shot:camLucio:b1:40
Lucio: Con orden judicial, dicen. Los rompen y luego los precintan. # cam:auto
Lucio: Lo de Rufino se lo digo contando, que me oyen. Una: al fondo, a poniente. Dos: dos orejas. Tres: como me hagan ustedes perder la cuenta otra vez, grito.
-> END

=== toque_pez ===
Espe: Un pez. Este era pa las sardinas. # auto:2.6
-> END

=== toque_oreja ===
Espe: Una oreja. Es de Rufino, pero está sola. # auto:2.8
-> END

=== toque_mano ===
Espe: Una mano. Tú no eres. Perdona el golpe. # auto:2.8
-> END

=== melliza ===
Le das con el nudillo. Suena aquí, y un latío después suena otra vez, lejos, por la parte de los hornos.
Espe: ...Te ha contestao tu hermana. # sfx:organ_note
Madeja: Llevan ni se sabe llamándose, y nadie las oía.
Espe: No me digas esas cosas a oscuras, Madeja, que estoy trabajando. Vente, bonita.
-> END

=== corral ===
Úrsula: Pasen, pasen. No me levanto, que tardo. Salí con el miriñaque en mil ochocientos cincuenta y dos, a ver el puente nuevo, y al volver habían encogío las puertas. # face:ursula:espe
Alemán: En Alemania las puertas son más anchas. # face:aleman:espe
Chándal, gafas ahumás, cinta en el pelo y una maleta de cartón de mil novecientos setenta y cuatro. Sin deshacer.
Úrsula: El Alemán, le decimos. Cuatro años en Düsseldorf, y lleva cincuenta volviendo.
Giganta: Sopla de poniente: buen patio. Perdón por los geranios. # shot:corralIn:@giganta:44
Úrsula: Con poniente se puede tender. El malo es el levante, que aquí viene de la Jefatura: pone la ropa perdía de ceniza, y detrás de la ceniza vienen ellos. # cam:auto
Úrsula: Mire usté las sábanas y no me mire a mí. Cuando cambian de lao, ya es tarde.
-> END

=== hilo ===
Madeja se saca de la trenza una hebra colorá. Y sin preguntar, se la amarra a la Giganta en un deo de bronce. # face:madeja:giganta # pose:madeja:hold
Giganta: ¿Qué es esto?
Madeja: Un hilo. Se lo pongo a quien me fío. # pose:madeja
Giganta: No te fíes. Soy una veleta. Lo he dicho en tos los sitios.
Madeja: Ya lo sé. No es pa que te estés quieta. Es pa que sepas que está ahí.
Giganta: ...Pesa.
* [Si vas a cambiar, avísame]
    Espe: Si vas a cambiar, tú avísame. Con tiempo.
    Giganta: Yo me entero cuando se entera la ropa.
* [¿Y tú qué querrías?]
    Espe: Y si no soplara na, ¿tú qué querrías?
    Giganta: El viento no para nunca pa preguntármelo.
- ~ giganta_hilo = true
-> END

=== lanas ===
Lañas: ¿Quién ha roto algo? He oío romper. # sfx:door_creak # face:lanas:espe
Traje de lino y canotié, de cuando la Exposición del veintinueve. Lleva grapaos los zapatos, el reloj y dos dientes.
Espe: Na. Todavía. Buscamos un cántaro que está en sus hornos.
Lañas: Llévate el que quieras. Pero entero. Prométeme que no me rompes ninguno.
Madeja: Espe. Que aquí una promesa es una cosa. # face:madeja:espe
* [Prometérselo]
    ~ lanas_promesa = true
    Espe: ...Te lo prometo.
    Te pone en la mano una cosa de loza, blanca, fina como una cáscara de huevo. Luego se la guarda él, envuelta en un pañuelo. # sfx:coin
* [No prometerle na]
    ~ lanas_promesa = false
    Espe: No te lo puedo prometer, Lañas. Y mira que me da coraje.
    Lañas: Por lo menos esa verdá está entera.
- -> END

=== horno ===
Espe: Yo le doy a esta, y la otra contesta desde donde está. Frío, frío, caliente.
Madeja: Y ellos nos oyen a nosotras las dos veces.
Espe: Por eso: toco, y me quito de en medio. Como los niños con los timbres.
-> END

=== roto_mal ===
Lañas: ¡Ay! ¡Ay, que era del veintiocho! # auto:2.6
-> END

=== esta ===
Las demás dicen su nota y se callan. Esta se queda pensando, como si tuviera algo atravesao en la garganta. # sfx:organ_wrong
Espe: Eres tú. ¿A que sí? Enga, bonita, que no te...
Espe: Ojú. Esta vez no se lo puedo decir.
Lañas: ¡Quieta! Déjame que te la abra yo, con una sierrecita de pelo. En dos años no se nota. # face:lanas:espe
{ lanas_promesa: Lañas: Me lo habías prometío. | Lañas: Prometío no me lo habías. Eso es verdá. }
* [Romperla tú]
    Espe cierra los ojos. Es la primera vez en su vida que abre una cosa a golpes.
* [Darle el martillo a él]
    Espe: Toma. Mejor tú, que sabes por dónde le duele menos.
    El Lañas la toca con dos deos, busca, y da un golpecito. Uno solo. Le tiembla el canotié.
- -> END

=== cuatro ===
Entre los cascotes, negra de humo, una llave. Espe la frota con la manga y sale la plata. # sfx:key_jingle
Espe: Hola, preciosa. ¿Cuántas van?
Madeja: Cuatro. Mi madre decía que esta era la que más pesaba. Y que no era por la plata.
{ lanas_promesa: El Lañas saca el pañuelo. La promesa está en dos cachos. Los mira, y se lo guarda to junto. | El Lañas ya está recogiendo los cachos. Los cuenta como quien cuenta niños al salir del colegio. }
Lañas: Catorce. Con veintiocho lañas te lo dejo nuevo. { lanas_promesa: Lo otro va a tardar más. }
Benítez: ¡Mi alguacil! ¡He oío romper, y no he sío yo! # sfx:whistle
Lañas: ¡Por la puerta de atrás! ¡Y no me tiréis na! # door:salida:open
-> END

=== huida ===
Lañas: ¡Señor familiar! ¡Vengo a denunciar una rotura! ¡Son catorce cachos, uno por uno! # auto:4
-> END

=== nino ===
Al lao del altar de las santas alfareras hay un niño vestío de primera comunión. Al acercarte, el niño tiene setenta años.
Niño: Cara, hablo con ustedes. Cruz, no hablo. # sfx:coin # face:nino:espe
Niño: Cruz. ...¿Cómo que cruz? Repite, que no estaba mirando. # sfx:coin
Niño: Cara. ¿Ves tú? Si es hablando. Buenas noches.
Traje de marinerito del sesenta y uno, cosío de monedas como un pez de escamas: un sestercio en el codo, reales de a ocho en la pechera, veinte duros en la espalda.
Espe: Usté es un Portero.
Niño: El del postigo. Por debajo de la Jefatura se cruza a la otra orilla sin pisar el puente. Que el puente, ahora mismo, está lleno de faroles. Buscan a un grumete.
Espe: Ya sé cómo va lo del peaje.
Niño: Algo que no tenga repuesto. Cara, te pido poco. Cruz, te pido mucho. # sfx:coin
La moneda cae en la piedra, da siete vueltas y se queda de canto.
Niño: ...¡De canto no vale, malaje! Sesenta años sin hacerme esto. Po entonces eliges tú. Con lo poco que me gusta a mí que elija la gente.
* [La voz de tu madre]
    ~ nino_toll = "voz"
    Espe: Tengo un mensaje de mi madre en el móvil, de la tarde antes. «Niña, que soy yo.» Que quién iba a ser. Lo iba a contestar luego.
    Te saca algo del oído con dos deos, como quien quita una pelusa. En la palma suena a plata. # sfx:tile_get
    Espe: «Niña, que...» Sé lo que dice. Es que no me sale cómo.
* [La primera puerta que abriste]
    ~ nino_toll = "primera"
    Espe: La primera puerta que abrí. Siete años, una horquilla y mi abuelo encerrao en el lavadero. Me miró como si la puerta la hubiera inventao yo.
    Te lo saca de la frente con dos deos, con mucho cuidao. En la palma suena a plata. # sfx:tile_get
    Espe: Había una puerta. Y alguien detrás. Era alguien importante, ¿no?
* [Dormir una noche entera]
    ~ nino_toll = "sueno"
    Espe: Los domingos no cojo avisos. Duermo ocho horas de un tirón. Es lo único que tengo mío de verdá.
    Te lo saca de detrás de los ojos con dos deos. En la palma suena a plata. # sfx:tile_get
    Espe: Uf. Po qué claro se ve to de repente.
- Niño: Aquí te coso, en el lao del corazón. Ea. El postigo está al final, pegao a la muralla. Llave no tiene. Pa eso vienes tú.
Niño: Y de propina: antes la he tirao por ustedes. Por las tres. Dos caras y una cruz.
Espe: ¿Y quién es la cruz?
Niño: La moneda no da nombres, hija. Da fatiga.
-> END

=== postigo ===
La Giganta ya está allí, pegá a la muralla. No mira pa ningún lao.
Espe: ¿Cómo sopla?
Giganta: ...Flojo. Da vueltas. # sfx:gate_creak
Espe: Mejor, así no se me van las virutas. Cinco pasadores, y de plata. Enga, bonita. La última, y nos vamos a cenar.
A Madeja le entra la risa, sola, con las dos manos en la boca. # pose:madeja:hold
Madeja: ¡La nevera! ¡La nevera de un guardia civil! ¡Porque la pilla dentro! # pose:madeja
Espe: Quilla, que me haces reír y se me va el pulso.
-> END

=== clic ===
Espe: ...Y cinco. Hola, guapa.
Madeja: Espe. La ropa.
-> END

=== faroles ===
Suenan siete espadas saliendo de la vaina. Una se atasca. # sfx:steel
Ortiz: ¡Alto! ¡Santo Oficio! Y no corran ustedes, háganme el favor, que tengo los pies como dos lebrillos.
Espe: Madeja, detrás mía. ¡Giganta! ¡La puerta! # face:espe:giganta
-> END

=== cambio ===
Giganta: Ha cambiao el viento.
-> END

=== aparta ===
Madeja: Tienes un hilo. # face:madeja:giganta
Giganta: Lo noto.
Espe: ...Nos lo dijiste.
Giganta: Tos los días. Perdón por la espalda.
{ ortiz_lied: Ortiz: Encarnación Vega, costurera. La busqué, ¿sabe usté? Había una. La tuve tres horas sentá delante de un farol, por una cosa que me dijo usté a mí. | Ortiz: Usté a mí me dijo la verdá. Por eso he pedío venir yo. Pa que por lo menos fuera con educación. }
Se apoya en una rampa y se quita un zapato. Cuesta arriba, justo detrás, hay un carro cargao hasta los topes. Lo aguanta una cuña. La cuña la tienes tú al lao de la bota. # shot:camP:cunaPt:38
* [Darle una patá a la cuña]
    ~ mercy_ortiz = false
* [Dejar la cuña quieta]
    ~ mercy_ortiz = true
- -> END

=== golpe ===
Cuando se asienta el polvo, detrás de los cascotes hay otros seis faroles. Ni un hueco.
Benítez: ¡Atentao a la autoridá! ¡En el pie, mi alguacil! ¡En el bueno!
Ortiz mira la cuña. Te mira la bota. Tarda.
Ortiz: Accidente, Benítez. Ponga usté «accidente». Y ayúdeme.
Espe no dice na. Por una vez, no le sale el precio.
-> END

=== quieta ===
Espe quita el pie. Ortiz se saca una piedrecita del zapato, y entonces ve el carro. Y la cuña. Y la bota.
Ortiz: ¿Eso ha estao ahí tol rato?
Espe: Tol rato.
Ortiz: ...En el parte no lo puedo poner, señora. No hay casilla. Me lo quedo yo.
-> END

=== detenidas ===
Ortiz: Ea. Quedan ustedes detenías. Han dao el parte dos con una rueda, y traía hasta dibujo. Benítez, los derechos.
Benítez: ¡Tienen ustedes derecho a confesar! ¡To lo que callen podrá ser utilizao en su contra! ¡Tienen derecho a un abogao, pero está preso! ¡Buenas noches!
Los grilletes están fríos. Benítez pide perdón al cerrar cada uno. Al grillete. # sfx:lock_shut
Madeja: ¿Y por qué puerta nos echan?
Ortiz: Por ninguna, señorita. A ustedes las quieren dentro. # wait:0.6
Ortiz: La argolla. No sabe usté la fatiga que me da.
Madeja: Yo no la doy. Me la quita usté. Que conste.
Ortiz: Que conste, Benítez.
Madeja les dice «con Dios» a las cuatro llaves, una por una, bajito. A la última le tarda en salir. # pose:madeja:hold
Benítez: ¡Prueba número uno! ¡Llaves, cuatro! ¡A la bolsa! ¡Etiquetá! ¡Y sellá! # sfx:key_jingle # pose:madeja
Espe: Que conste también que esa puerta la he abierto yo. Son cuarenta euros más el desplazamiento.
Ortiz: El desplazamiento lo ponemos nosotros. Al furgón. Cuidao con la cabeza.
-> END

=== furgon ===
Por entre los barrotes se ve el postigo, cada vez más cerca. Se abre mu bien. No chirría na.
Espe: Madeja. ¿Tú me has visto a mí quedarme detrás de una puerta?
Madeja: No.
Espe: Po ya está.
-> END

=== viento ===
La Giganta se ha quedao sola en el callejón, de espaldas a la Jefatura. Tiene un hilo colorao en un deo. No se lo quita. # auto:6
Giganta: ...Fuera, paloma. # auto:3
No hay ninguna paloma. # auto:3.5
-> END

// ---------- encuentros (los ganchos, en handoff/story/HOOKS_A.md) ----------

=== justa_rufina ===
Dos hermanas con delantal y barro hasta los codos descargan botijos al lao de un altar. En el azulejo del altar están ellas, y no se parecen. # codex:justa_rufina
Justa: No mires el azulejo, que a mí me sacaron con cara de susto. # shot:sanB:sanTeja:32
Rufina: Te sacaron con la que tenías. # cam:auto
Espe: ¿Ustedes sois...? ¿Las que sujetaron la Giralda?
Justa: Un terremoto. Un ratito. Y desde entonces nos pintan a toas horas con la torre en la mano. Yo lo que vendo son botijos.
Madeja: ¿Y el cántaro nuevo que sale cada noche en el altar? ¿Quién lo pone?
Justa: Esta.
Rufina: Esta.
Espe: Arriba cuentan que fueron a pediros pa un ídolo y que dijisteis que no.
Justa: Y nos rompieron el puesto. Entero.
Rufina: Y nosotras a ellos, el ídolo. Se cayó.
Justa: Se cayó, dice. # wait:0.8
Espe: ¿Y luego?
Rufina: Lo de luego no se cuenta con el puesto abierto, hija. Toma, un botijo. Y a la de bronce, que pise con cuidao por allí arriba. Que la que lo sujeta después soy yo.
-> END

=== rodrigo ===
Un marinero subío en un noray, con la mano de visera, mirando la otra orilla. Del cuello le cuelga un cartón: «SE ME DEBE». # codex:rodrigo
Rodrigo: ¡Tierra!
Espe: Eso es Sevilla. # cam:auto
Rodrigo: Ya. Es por no perder la mano. Rodrigo, pa servirla. De Triana. # pose:rodrigo
Madeja: Tiene usté un deje de Lepe.
Rodrigo: Chsss. Bajito, que aquí me han puesto estatua.
Espe: ¿Y qué es lo que le deben?
Rodrigo: Diez mil maravedís de renta y un jubón de seda, pal primero que viera tierra. La vi yo, a las dos de la madrugá. Y los cobró el almirante. Que él ya había visto de antes una lucecita, dijo.
Espe: ¿Una lucecita?
Rodrigo: «Como una candelita, que subía y bajaba». Eso es uno fumando en la playa, señora. Y el tabaco no lo habíamos descubierto. ¿Cómo lo iba a saber él?
Espe: A mí me deben un bombín en la calle Feria desde marzo. Lo entiendo a usté perfectamente.
~ maravedis = true
Rodrigo: Si se lo cruza, dígaselo. No es por los cuartos. Es por el jubón.
-> END
