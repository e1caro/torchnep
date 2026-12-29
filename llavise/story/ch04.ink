// Capítulo 4 — La Calle de la Muerte. Una calle de puertas cerrás, una calavera que cuenta gente y la primera puerta, con la llave a media vuelta.
// trust_lucero: 2 = se lleva el contrato pa leerlo, 1 = ahora no, gracias por el papel, 0 = que no.
VAR trust_lucero = 0
VAR columnas = ""

=== llegada ===
# sfx:door_slam
Espe: ¡Cierra, cierra, que se nos cuela el río! Ojú. Llevo agua hasta en el IVA.
Madeja: Con Dios, agua. Y perdona el pisotón. # sfx:key_jingle
Espe: ¿Nos ha visto alguien?
Madeja: Ver, no. Oír, sí. Vas sonando como un cubo.
Espe: Po si nos cogen, somos las del gas. Que venimos a mirar una fuga.
Madeja: ¿Qué fuga?
Espe: ...Na, hija. Era un decir. ¿Y la Giganta? No me digas que la hemos dejao en remojo.
Giganta: ¡Sopla de levante! ¡Aquí arriba! ¡El bronce no nada! ¡Perdonen ustedes que les dé la espalda! # look:madeja:@giganta
Espe: Dos metros y medio de veleta, escurriéndose en un tejao. Cosas que no existen, número once. ¿Dónde estamos?
Madeja: En la Calle de la Muerte. Arriba le cambiaron el nombre porque daba fatiga vivir en ella. Aquí abajo los nombres no se dejan.
Madeja: Son cincuenta y dos puertas. Cuatro treces. Toas cerrás desde la misma noche. Y al final hay una que es de mi casa, y está de la otra manera.
Espe: ¿Abierta?
Madeja: ...De la otra manera.
-> END

=== paqui ===
Paqui: ¡Quieta! La muñeca. # sfx:page
Permanente, sombra azul y unas hombreras que no caben en el siglo. Te ata una etiqueta antes de que digas buenas noches.
Espe: Paqui. ¿Usté no estaba en el Jueves?
Paqui: Yo estoy donde tú pierdas algo, miarma. «Cerrajera, una, mojá.» ¿Tiene usté el resguardo? ¿Y mis gafas, las ha visto usté?
Espe: Lleva seis puestas.
Paqui: Esas son de otros.
-> END

=== regla ===
Madeja: Quieta. Sujétate las ganzúas, que suenas. # shot:camOrtiz:@ortiz:30
Sotana colorá hasta los pies, con un botón menos desde 1834. Se echa la teja pa atrás, se recoloca la espada, que le molesta, y se echa una pipa a la boca. # sfx:pin_set
Ortiz: A ver, señores, una mijita de atención, que tengo los pies como dos botijos. Orden de la Suprema: dos mujeres. Una abre. A la que abre se le pide la documentación, por favor y con usté.
Benítez: ¿Y si echan a correr, mi alguacil?
Ortiz: No se corre, Benítez. Se procede. Y póngase la venera del derecho.
Benítez: ¡A la orden! ¿Y les leo los derechos a las puertas?
Ortiz: ...Salúdelas, y vamos que nos vamos. En pareja, y sin pelearse, que mañana cobro la pensión y quiero llegar vivo. # walk:ortiz:ortizFuera
Madeja: Mañana. Lleva doscientos años cobrándola mañana. Escúchame, que la regla es corta. El Oficio ve con sus faroles. Fuera de la luz no eres nadie. # shot:camRegla:@madeja:34
Espe: Po menos mal. Porque en la luz soy una esquela.
Madeja: Ve por lo oscuro y ve despacio. Si corres, te oyen. Y si te alumbran, te han visto, y lo que se ve aquí abajo se juzga.
Espe: ¿Y si hay uno plantao en medio?
Madeja: Mi madre tiraba una naranja a la otra punta. Decía que un hombre con un farol no deja nunca un ruido sin mirar.
Espe: Po cuarenta euros el paseo, más las naranjas.
-> END

=== susurro1 ===
Benítez: ¡Buenas noches, puerta! ¡Sin novedá! # auto:3
Familiar: Benítez, que es la misma puerta de antes. # auto:3
Madeja: Pégate a la pared de poniente. O por el callejón de la izquierda, por detrás de las casas. Donde la cinta. # auto:4.5
Espe: Una cinta de «no pasar» con un metro de hueco. Eso es una invitación. # auto:4
-> END

=== llamar ===
Llamas con los nudillos. Al otro lao alguien arrima una silla. # sfx:staff
Vecina: Aquí no vive nadie.
Espe: ¿Y usté quién es?
Vecina: Nadie. Y nadie le alquila a usté el cuarto, que lo tengo apalabrao con un señor pa la Exposición.
Espe: ¿La del noventa y dos?
Vecina: La del veintinueve, hija, ¿cuál va a ser? Y quítese usté esa chaqueta, que se ve desde Triana. Vaya con Dios.
-> END

=== plazuela ===
Espe: Espérate. Un segundo. Que se me ha subío el alma a la garganta y no me baja.
Madeja: Trágatela. Aquí hay tiempo. Aquí no pasan: es la puerta de una iglesia, y el Oficio no se mete con los que piden.
Espe empuja la puerta de la capilla. No puede evitarlo. Tres tablas y ni un clavo flojo. # sfx:crate
Espe: Tapiá. Qué lástima de cerradura, con lo bonita que es.
Madeja: Están tapiás toas, desde la noche de los faroles. Mi bisabuela la conoció de mezquita chica, y ya se quejaba de la cerradura.
Espe: La noche de los faroles. ¿Eso fue cuándo?
Madeja: Anoche. Esta noche. Es la que hay. Era Nochebuena, y en mi casa estaba la mesa puesta. Trece platos. No se sentó nadie.
Espe: ...Cuando salgamos de esta te hago yo unas espinacas con garbanzos que te mueres.
Madeja: Entonces no me las hagas.
Espe: ...Que están ricas, Madeja. ¿Qué queda por delante?
Madeja: Un puesto de control, y luego una casa con una calavera. A la calavera háblale con respeto. Y mírala, que nadie la mira.
-> END

=== penas ===
Ropilla negra del año de la peste, gorra de cobrador de tranvía y seis brazaletes de luto en cada manga. Te da la mano y no te la suelta.
Penas: Te acompaño en el sentimiento, hija.
Espe: ¿Por quién?
Penas: Por ti. ¿Por quién va a ser? He leío la esquela. Mu sentía. Un poquito corta.
Espe: Caballero, que estoy aquí.
Penas: Y con qué entereza lo llevas. Yo despedía a la gente en esa puerta, con pañuelo, diez o doce al día. Desde aquella noche venir vienen, pero irse no se va nadie. Un profesional, parao. ¿Tú vas pa allá?
Penas: Qué lástima, tan joven. En la acera de enfrente del jardín hay una puertecita de hierro. Es el husillo. Está cerrá, pero a ti eso te dará igual.
Penas: Y en el jardín hay dos arcos y un pozo. Si el del farol va pa un lao, tú pal otro. Como los novios de antes. Ay, los novios de antes. Acabaron tos casaos.
-> END

=== cartel ===
Un papel con sello del Santo Oficio: SE BUSCA, por abrir. Alguien te ha dibujao. Esta vez mirándote.
Espe: En el del Jueves parecía un huevo con pelos. Aquí me han sacao los aros y to.
Madeja: Está más parecía. Eso es que alguien les cuenta.
Espe: ¿Y cuánto dan? «Se gratificará por triplicado». Ni el precio ponen. Qué poca vergüenza.
Madeja: Quítalo sin romperlo. Romper es... lo otro.
-> END

=== susurro2 ===
Familiar: Control de cédulas. ¿Novedades? Ninguna. Sello a la pared. # auto:4 # sfx:crate
Familiar: ¡Farol siete, y sin novedá! ...No me grites, si estoy aquí al lao. # auto:4
Madeja: Y a la silla. Y al compañero. Esa luz coge la calle entera, Espe. O el jardín, o que miren pa otro lao. # auto:4.5
-> END

=== llama ===
Susona: Cuatro millones ciento doce mil trescientas seis.
Espe: ¿Perdone?
Susona: Las que han pasao sin levantar la cabeza. Tú has pasao por aquí mil veces, arriba, con una moto. Ninguna miraste.
Madeja: Buenas noches, Susona. Hoy sí la mira.
Susona: Hoy sí. No sé dónde apuntarlo.
-> END

=== cuenta ===
Espe: Usté es la del azulejo. Yo creía que eso estaba puesto pa asustar.
Susona: Está puesto pa avisar. ¿Quieres que te lo cuente? Es corto. # shot:camS1:@susona:26
Espe: Cuéntemelo.
Susona: Mil cuatrocientos ochenta y uno. Mi padre era Diego Susón. Éramos conversos, y ricos. Yo era guapa. Me lo decían tanto que creí que servía pa algo.
Susona: Aquel año llegó el Oficio y empezó a llevarse gente. Mi padre juntó en casa a sus amigos, de noche. Hablaron de defenderse. Hablaron de armas. Yo los oí desde la escalera.
Susona: Yo quería a un caballero cristiano. Tuve miedo por él y se lo dije. Na más que a él. Le pedí que no lo contara. # shot:camS2:@susona:22
Espe: Y lo contó.
Susona: Esa noche. Los cogieron aquí, cenando. A mi padre le dejaron ponerse los zapatos.
Susona: Los quemaron. A mi padre y a los demás. Yo fui a verlo. Me pareció que se lo debía. # wait:0.8
Madeja: Usté no encendió aquello.
Susona: No. Yo dije dónde estaba la leña. # shot:camS1:@susona:24
Susona: Cuando me tocó a mí, dejé dicho que me pusieran la cabeza a la puerta. No es un castigo. Es lo único útil que se me ocurrió. Desde entonces ni miento ni miro pa otro lao.
Espe: ¿Y él? El caballero.
Susona: No me acuerdo de su cara. De los zapatos, sí.
Espe: Su padre estará aquí Abajo. Digo yo. Como to el mundo.
Susona: Está. Nunca ha venío a mi puerta. # wait:0.8
Susona: Yo le tengo la silla puesta. # wait:1
Espe: Y debajo le han puesto un buzón. «Denuncias». Hay que tener cuajo.
Susona: Echan tres o cuatro cada noche. No les digo na. Los miro, y alguno se la lleva otra vez a su casa.
Espe: ¿Y ese clavel? Está fresco.
Susona: Me lo dejan. Tos los días uno. Yo cuento a tos los que pasan, y no sé quién es. ¿Tú sabes lo que es eso, llevar la cuenta de to y que te falte uno?
-> END

=== patrulla ===
# sfx:staff
Benítez: ¡Buenas noches, puerta! ¡Mi alguacil! ¡Que aquí hay una hablando!
Susona: Viene un farol. Dos. Mi puerta está abierta. Pasar pa dentro, y que nadie se siente en la silla de mi padre.
-> END

=== rendija ===
Ortiz: Buenas noches, señora. Alguacil Ortiz, del Santo Oficio. Perdone usté la hora.
Susona: Aquí siempre es la misma.
Ortiz: A mis pies se lo va usté a decir. ¿Una pipa? ...No. Claro. Perdone usté. # sfx:pin_set
Benítez: ¡Buscamos a dos mujeres, señora! Una lleva llaves, la otra no lleva papeles, y esta calle no tiene más que un camino. ¡Tiene usté derecho a confesar!
Susona: Ya confesé una vez. Mira pa lo que sirvió.
Ortiz: Perdónelo usté. Es mu nuevo.
Susona: Yo llevo más de quinientos contando a la gente que pasa por esta puerta. Y le digo a usté que por aquí no ha pasao nadie. # shot:camS3:@susona:26
Ortiz: ...Nadie.
Susona: Nadie, alguacil. Míreme bien. ¿Usté cree que esta boca va a volver a dar un nombre? # shot:camR1:@ortiz:26
Ortiz se quita la teja. Tarda. Se guarda las cáscaras en el bolsillo, pa no tirárselas en el escalón.
Ortiz: No, señora. No lo creo.
Benítez: Mi alguacil, esa puerta está entorná.
Ortiz: Esa puerta estaba entorná antes de que hubiera Benítez en el mundo. Salúdela usté y apunte: casa de la Susona, sin novedá.
Benítez: ¡Buenas noches, puerta! Pero si yo he oío...
Ortiz: Apunte, y circule, y a dormir, que lleva usté tres noches de guardia y ya le contestan las puertas. # sfx:crate
Ortiz: Señora. Con su permiso.
Al volverse, al alguacil se le cae de la manga un pétalo colorao. Desde el azulejo no se ve. Desde la rendija, sí.
-> END

=== despues ===
Espe: Susona. Lo del clavel...
Madeja le aprieta la muñeca, donde el hilo rojo. # pose:madeja:hold
Espe: ...Que es mu bonito. # pose:madeja
Susona: ¿Verdá que sí?
Espe: Creía yo que usté no podía mentir.
Susona: Y no he mentío. Fuera de la luz no eres nadie. Y nadie ha pasao. ¿Cómo quieres que lo diga más claro?
Susona: Y tú, la de las llaves. A tu tía Amparo la vi pasar aquella noche, entre dos faroles, calle abajo. La conté pa allá. No la he contao pa acá.
Madeja: ¿Iba sola?
Susona: Yo no veo más que mi calle. Quien lo vio to fue la Vieja del Candil, en los Baños, que tiene la ventana mejor puesta. Pregúntale a ella quién salió, y por dónde.
Susona: Dile que vas de mi parte. No le va a hacer gracia. Pero de ver y callarse, las dos sabemos una jartá.
Espe: Gracias, Susona.
Susona: Quinientos años esperando que me volvieran a preguntar. Vete, muchacha. Y si vuelves por arriba con la moto, levanta la cabeza.
-> END

=== susurro3 ===
Ortiz: Los del castillo quieren esto cerrao antes de las doce. No me han dicho de qué doce. Y yo con estos pies. # auto:4.5
Madeja: Hay un callejón a la derecha y un corral a la izquierda. El corral no tiene salía, pero tiene puerta. # auto:4.5
Espe: Una puerta cerrá es una salía con ganas de conversación. # auto:4
-> END

=== mirapuerta ===
Madeja: Ahí está. La Puerta de Carmona. # shot:camGate:mirKey:40
Espe: Está abierta de par en par. Perdona. De la otra manera.
Madeja: Era la de mi tía Amparo. La estaba cerrando, y la sacaron por ella a tirones, con la llave a media vuelta. A toas las sacaron igual. Cada una por la suya.
Espe: ¿Las sacaron? ¿Adónde?
Madeja: Fuera. Al camino, de noche y con el río subiendo. Yo era chica.
Espe: Ojú, Madeja. ...¿Y si está de par en par, por qué no vuelve a entrar?
Madeja: Porque a media vuelta una puerta no es ni una cosa ni la otra. No va a ningún lao. Un familiar salió por ahí a mirar y se encontró entrando. Se pidió la cédula.
Espe: ¿Y la llevaba?
Madeja: Caducá. Y la llave no sale hasta que una de nosotras termine la vuelta. No están guardando la puerta, Espe. Me están esperando a mí.
Espe: Po no los hagamos esperar. ¿Cómo pasamos esos faroles?
Madeja: Mira pa arriba. # shot:camGiganta:@giganta:34 # sfx:wind_gust
Giganta: Sopla de poniente: a mí los faroles esos no me gustan. ¡Fuera, paloma!
Espe: Cuando gira, se los apaga.
Madeja: Mientras sopla no ven, y no oyen más que el aire. Luego los vuelven a encender. Y ella cambia de opinión.
-> END

=== aviso ===
Madeja: Dame un momento. A mi tía no le gustaba que le metieran prisa. # shot:camLlave:mirKey:34
Espe: Enga, bonita, que no te hacemos na.
Madeja: ¿Le hablas a la puerta?
Espe: Tú empezaste.
Madeja: Tita. Soy la chica. Te dejaron la vuelta a medias. Ya te la termino yo. # pose:madeja:hold
Madeja: Una puerta se cierra con la mano y con la boca. Si no lo dices, es un portazo.
-> END

=== avisado ===
Madeja: ¡Ya avisé!
Madeja: ...Con Dios, tita.
-> END

=== quietas ===
Familiar: ¡Quietas ahí, hagan ustedes el favor! ¡Santo Oficio! ¡Documentación! ¿Quién ha dao ese portazo?
Espe: Cerrar es legal, ¿no? Po esto es lo más legal que he hecho en mi vida.
Voz: Lo es, hija mía. Baje usté el farol, familiar, que las está cegando.
-> END

=== lucero1 ===
Un fraile altísimo, sin una mancha, con gafas ahumás de juez antiguo. A la espalda, quince velas que arden en blanco y no calientan. # sfx:page
A los faroles se les pone la espalda recta de golpe. Uno se traga una pipa.
Lucero: Gracias por su sinceridá, hija mía.
Espe: Si no he dicho na.
Lucero: Por la que nos va a tener. Descansen, hijos míos. Circulen. Díganle al alguacil Ortiz que ha hecho un buen trabajo, y que se siente.
-> END

=== lucero2 ===
Mira la hora en un reloj de pulsera. El reloj está parao. A él le vale.
Lucero: Perdónenlos. Es por su seguridá, y a veces la seguridá es muy mal educada. Somos fray Lucero, al cuidado del Santo Oficio de esta ciudá. Vinimos de Córdoba de Abajo, cuando todavía se venía de los sitios. # walk:lucero:lucVela
Mientras habla, coge la llama de una vela entre dos dedos, como quien quita una pelusa. Se apaga.
Espe: Oiga. Que esa vela se la habrá puesto alguien a alguien.
Lucero: A doña Amparo, sí. Los vecinos se la encienden cada noche, por si vuelve. Nosotros se la apagamos por lo mismo.
Lucero: Usté es Madeja. La niña que no estaba en su cama. Buenas noches, hija mía. Tiene usté un renglón sin sellar desde entonces. # face:madeja:lucero
Madeja: Ustedes echaron a mi madre. Y a mis tías.
Lucero: Sí.
Lucero: Una por una, cada cual por su puerta, con su abrigo y sin un rasguño. Subía el río. Este Santo Oficio dijo una cosa y ellas gritaron otra. Una ciudá con dos avisos es una ciudá que corre.
Espe: Y lo dice usté así. Como quien da la hora.
Lucero: Mentir desordena mucho, hija mía. Luego hay que volver a archivarlo todo.
Saca un lápiz del tamaño de una cerilla y apunta algo. No dice qué. # sfx:page
Madeja: Y la llave de mi tía. ¿La tengo que entregar?
Lucero: No. Guárdela. Llevamos desde aquella noche tirando de ella con seis hombres y un buey, y usté ha tardado lo que se tarda en dar las buenas noches. Reúnalas usté. A nosotros se nos da peor.
Madeja: ¿Y luego?
Lucero: Luego se las pediremos. Por favor, primero.
-> END

=== lucero3 ===
Lucero: Y usté es la que abre. Esperanza Bravo, de Santa Cruz. La acompañamos en el sentimiento. # walk:lucero:lucero
Espe: Ya ni lo discuto.
Lucero: Lo que le firmó el señor embajador es papel mojado, hija mía. Dos veces. Tenga: su cédula, provisional. «Difunta en tránsito.» Con ella no la parará nadie, hasta que se le acabe. # give:cédula provisional:1 # flag:cedula:true # sfx:page
Espe: ¿En tránsito pa dónde?
Lucero: Es lo que veníamos a proponerle. Queremos las trece puertas cerradas, por seguridá. Y una vez, una sola, abrir la que sube. Con licencia. Aquí abajo no hay quien sepa. Usté sabe.
Lucero: Le ofrecemos trabajo, hija mía. Fijo. Con nómina.
Espe: ...¿Con nómina?
Lucero: Y catorce pagas. La de Navidá, aquí, toca todas las noches.
Espe: Eso es jugar sucio, padre.
* [Que me prepare el contrato, que me lo leo]
    ~ trust_lucero = 2
    Espe: Vaya usté preparándome el contrato. No digo que sí. Digo que me lo leo, y con la letra chica por delante.
    Lucero: No la hay. En esta casa toda la letra es del mismo tamaño. Gracias por la confianza, hija mía.
* [Ahora no, que tengo un aviso a medias]
    ~ trust_lucero = 1
    Espe: Ahora mismo tengo un aviso a medias. El papel me lo quedo, y gracias. Lo otro, ya veremos.
    Lucero: Es una respuesta honrada. La apuntamos tal cual.
* [Que no]
    ~ trust_lucero = 0
    Espe: Yo no le trabajo a uno que deja a la gente en la calle y encima le apaga la vela. Ni con nómina.
    Lucero: Gracias por su sinceridá. Se lo volveremos a preguntar. Tenemos toda la noche.
- Lucero: ¿Y ahora adónde van ustedes?
Espe: A dar una vuelta.
Madeja: A los Baños.
Espe: Madeja.
Lucero: Gracias, Madeja. Hijo mío, la verja. Y pisen por la izquierda, que el tercer escalón está suelto. # door:banos:open
-> END

=== vamos ===
Espe: Dos llaves y un papel. «Difunta en tránsito.» Diez años de autónoma pa esto. ¿Tú qué dices del fraile? # sfx:key_jingle
Madeja: Que no ha mentío ni una vez. Hubiera preferío que mintiera.
{ trust_lucero == 2: Espe: Yo no voy a firmar na, ¿eh? Pero catorce pagas, Madeja. Déjame que lo llore un poquito. | Espe: Es mu educao. A mí los mu educaos me dan ganas de contarme los deos. }
Madeja se para en seco, sola, y se echa a reír.
Madeja: ¡La fuga! ¡La fuga éramos nosotras!
Espe: ...Tela. Una calle entera después. Enga, a los Baños. Con lo bien que me estaba secando.
Giganta: Sopla de abajo: huele a mojao. Perdonen ustedes la espalda.
Espe: ¿Eso es bueno?
Giganta: Eso es viento. # sfx:wind_gust
-> END

// ---------- encuentros que se pueden pasar de largo (los ganchos, en handoff/story/HOOKS_A.md) ----------

=== vida ===
Un azulejo de calle, chico, que pone «Vida». # codex:calle_vida
Espe: Mira tú. La calle Vida, al lao mismo de la Calle de la Muerte. # cam:auto
Madeja: Son vecinas. Se prestan la sal.
-> END

=== marmoles ===
Tres columnas romanas en un hoyo, sin na encima que aguantar. Hablan las tres a la vez, como tres tías en una boda. # codex:marmoles
Columnas: Quieta ahí. ¿Tú qué sujetas? # shot:marmolesB:marmolesCap:64
Espe: ¿Yo? Un negocio. Regular. # shot:marmolesC:@espe:34
Columnas: Nosotras, na. El techo se cayó hace una pila de siglos, y nadie nos ha dicho que descansemos. # shot:marmolesA:marmolesTop:58
Columnas: Éramos seis. A una la quiso mover un rey, y se partió. Dicen que se partió. Se tiró. Y a otras dos se las llevaron en carro a la Alameda, pa ponerles un señor encima a cada una. # shot:marmolesD:marmolesHoyo:48
Columnas: ¿Tú vienes de allí? ¿Cómo están? # shot:marmolesB:marmolesCap:64
{ columnas:
- "paz": Espe: Están bien. Los dos señores ya se hablan. # shot:marmolesC:@espe:34
    Columnas: Ay, pobrecitas. Con lo tranquilas que estaban. # shot:marmolesA:marmolesTop:58
- "guerra": Espe: Ellas, enteras. Los de encima se han dicho de to. # shot:marmolesC:@espe:34
    Columnas: Y ellas debajo, sin poder taparse los oídos. Como en casa. # shot:marmolesA:marmolesTop:58
- "tablas": Espe: Aguantan. Los de encima ni se hablan ni se callan. # shot:marmolesC:@espe:34
    Columnas: Eso es un matrimonio. Se les pasará cuando se caigan. # shot:marmolesA:marmolesTop:58
- else: Espe: Yo las veo mucho, Arriba. Están de pie. # shot:marmolesC:@espe:34
    Columnas: De pie. Eso era to lo que queríamos saber. # shot:marmolesA:marmolesTop:58
}
Columnas: Si pasas, dales recuerdos. Diles que aquí siguen los dos boquetes. Que no hemos dejao que se siente nadie. # shot:marmolesD:marmolesHoyo:48
-> END

=== sefardi ===
Un hombre mayor, con abrigo de viaje y un fez doblao en el bolsillo, delante de una puerta chica. Lleva una llave en la palma como quien lleva un pájaro.
Espe: Buenas noches. ¿Se le ha atrancao? Soy cerrajera. # cam:auto # pose:viajero
Viajero: Buenas noches, sinyora. No kero ke me la avran. Kero ke la yave dé la vuelta. # codex:llave_juderia
Viajero: Es la yave de muestra kaza. La tuvo mi madre, i la madre de mi madre. Kinyentos anyos en un kashón, en Salonik, embuelta en un panyo.
Espe: Y ha venío usté desde Salónica con ella.
Viajero: Kuando avia kamino. Yegí la notche antes de ke serraran. Agora no puedo tornar, i no me pesa.
A Espe se le va la mano sola a las ganzúas. Mira la cerradura, mira la llave, y las suelta. # sfx:pin_set # shot:sefCerr:sefCerradura:34
Espe: Esa cerradura no es de entonces, caballero. La habrán cambiao veinte veces. # cam:auto
Viajero: Lo sé. I la puerta tambien. Ama la kaye es esta. # walk:madeja:sefMad1
Madeja: ¿Me deja usté? # pose:viajero:point # pose:madeja:point
Madeja pone la mano encima de la de él. La llave entra donde no tenía que entrar, y da la vuelta entera. # sfx:lock_shut # pose:madeja # shot:sefCerr:sefCerradura:34
Madeja: Ya está cerrá. Con su llave, y por el de la casa. # cam:auto # pose:viajero
Viajero: Ansina la desharon eyos. Barrida, i serrada. ...Munchas grasias, ija.
Por una vez en la vida, Espe no dice cuánto es. # shot:sefA:sefMira:36
-> END
