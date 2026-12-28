// Capítulo 2 — Nadie. Arriba, Barrio de Santa Cruz, a la mañana siguiente. En andaluz, según la guía de STORY.md.
VAR helped_encarna = true
VAR tieso_toll = ""
VAR tieso_pago = ""
VAR encarna_hombro = false

=== despertar ===
Espe: Madeja. Quilla, ¿cómo va ese costao?
Espe: ...¿Madeja?
# shot:camHilo:@espe:34
Espe: No veas. Me quedo dormía en un patio y amanezco tirá en la calle, contra un muro. Como los guiris.
Espe: Vamos a hacer la lista. Cosas que no existen. Una: un patio con ocho naranjos en medio de un aparcamiento. Dos: una puerta en la muralla.
Espe: Tres: este hilo colorao, que me lo han atao a la muñeca con un nudo que no tiene ni principio ni final.
Espe: Eso lo ha hecho alguien que sabe cerrar.
-> END

=== muro ===
Espe: Enga, bonita, sal, que no te hago na. Si anoche estabas aquí. Aquí mismo, a la altura de la mano.
Espe: Cal, ladrillo y una lagartija. Y la lagartija tampoco sabe na.
Espe: Apertura de urgencia, nocturna, con herida: ciento veinte más el desplazamiento. Y a ver a quién le cobro yo esto. Ea. La moto, la ducha y doce horas de persiana bajá.
-> END

=== grua ===
Gruista: Paco, otra. Una scooter celeste. Ni verde ni colorá: esta es de uno que no se moja.
Gruista: En el ordenador no sale na. Ni titular, ni seguro, ni na de na. Y date prisa, que a las diez me quitan la tostá.
Espe: ¡Eh! ¡Eh, jefe! ¡Que esa es mía! ¡Suéltela usté, que es mu nerviosa!
Gruista: Que no, Paco. Que pone que no es de nadie. Po pal depósito, que ahí cabe to.
Espe: Tranquila, bonita. No mires pa abajo. Que ya voy.
-> END

=== g_habla ===
Espe: Mire usté, yo le explico. Soy cerrajera, vivo ahí detrás, y le abro a usté lo que quiera gratis si me suelta la moto. Gratis. Yo. Apúntelo.
El gruista bosteza sin quitarse el palillo. Desde aquí se le ve hasta la muela de oro.
Espe: Y la boca no se la tapa, no. Pa qué.
-> END

=== g_claxon ===
Gruista: ¡La madre que me...! Otra vez el claxon solo. Esto es el relé, Paco. Lo vengo diciendo desde que bajó el Betis.
Espe: El relé. Encantá.
-> END

=== g_delante ===
Espe: De aquí no me muevo. Si se la quiere llevar, me pasa por encima. Y le va a salir por un pico.
Gruista: Cucha, po está esto despejao. No hay nadie. Salgo de frente y me da tiempo a la tostá.
Espe: ...Me va a atropellar. Me va a atropellar y va a decir que era un bache.
-> END

=== g_cajon ===
Espe: El destornillador bueno me lo llevo, por lo menos. Doce euros en la ferretería de la Alfalfa.
Gruista: Y ahora el cajón, que se abre solo. Vaya mañanita, Paco. Eso es que alguien me ha mirao mal la grúa. # sfx:door_slam
Espe: ¡Casi me coge los dedos! Y ni un perdón, el malaje.
-> END

=== g_arranca ===
Gruista: Enga, Paco, tiro por la fuente. Y pídeme media con aceite. ¡Y jamón! Que hoy me lo he ganao.
Espe: ¡Que te esperes! ¡Que te...! Ojú, la madre que lo parió.
-> END

=== ventanilla ===
# sfx:crate
Espe: ¡Jefe! ¡Pare el motor! ¡Que me mire usté a la cara!
Gruista: Y ahora un golpecito. Toc, toc, toc. Eso es la biela.
Espe: ¡Eso es un nudillo! ¡Son cuatro nudillos!
El gruista sube la radio. Suenan los Triana, pidiendo que abran la puerta. Él lleva el ritmo con el palillo, mal.
Espe: ...Mira qué graciosos.
-> END

=== turista ===
Turista: Oh! Sorry! Perdón, perdón, señora...
Turista: ...¿Señora? ¿Hola?
Espe: Na, mujer, si iba yo como las locas detrás de...
Acompañante: Maggie, darling. ¿Con quién tú hablas?
Turista: Yo he chocado con una persona, Colin. Con un... shoulder. ¡Un hombro! En Leeds esto no pasa.
Acompañante: En Leeds no hay este sol. Aquí no hay nadie. Nobody. Bebe agua, por favor.
Turista: Yo he dicho «perdón» a nadie. Oh, dear. Qué... ¿vergüenza?
Espe: A nadie, no. A Esperanza Bravo, veintinueve años, de aquí a la vuelta.
Espe: ...Y no me oye. No es que pase de mí. Es que no me oye.
-> END

=== movil ===
Espe: Vamos a ver. Esto es la calor y tres horas de sueño. Se llama a alguien y se arregla.
Espe: «No tienes contactos. Añade el primero». Cuatrocientos y pico tenía yo aquí. Tenía hasta al dentista.
Espe: De memoria me sé tres números. Qué vergüenza de siglo.
~ temp a = false
~ temp b = false
~ temp c = false
~ temp n = 0
- (marca)
+ {not a} [Llamar a tu cerrajería]
    ~ a = true
    # sfx:phone
    Voz: El número marcado no existe.
    Espe: ¿Cómo que no existe? Si lo tengo pegao en media Sevilla. Si me han multao por las pegatinas.
+ {not b} [Llamar a la pizzería]
    ~ b = true
    # sfx:phone
    Voz: Pizzería, dígame. Abrimos a la una. ...¿Diga? ¿Hay alguien?
    Espe: Loli, soy la Espe. La de la cuatro quesos sin el azul. Sí, la de tres quesos.
    Voz: Otra vez el que respira. Mira, hijo, vete a respirarle a tu madre.
+ {not c} [Llamar al 112]
    ~ c = true
    # sfx:phone
    Voz: Emergencias, dígame. ...Dígame. Si no puede hablar, dé usted un golpe.
    Espe: ¡Un golpe! ¡Y dos! ¡Y los que hagan falta! # sfx:crate
    Voz: ...Nada. No hay nadie. Cuelgo.
    Espe: Sí hay.
- ~ n = n + 1
{ n < 2: -> marca }
Espe: Se acabó. Pa mi casa. En mi casa sé yo quién soy. Lo pone en el buzón.
-> END

=== llave ===
Espe: La llave no entra. Entra la mitá y se para, mu educá, como si se hubiera equivocao de casa.
Espe: La cerradura la puse yo, hace cuatro años. Me hice hasta descuento. Y esta no es la que puse yo.
-> END

=== buzon ===
Espe: «E. Bravo». Lo escribí yo con rotulador y le puse celo encima, pa que no se corriera.
Espe: El celo está. Debajo no pone na.
-> END

=== timbre ===
# sfx:bell_small
Espe: Mi timbre suena a timbre. Este suena mu lejos.
Espe: Y aquí estoy, llamando a mi casa, a ver si me abro.
-> END

=== persiana ===
Espe: Esa es mi persiana. La raja es de cuando se me cayó el taladro.
Espe: Y esa ventana está limpia. Yo no he limpiao esa ventana en la vida.
-> END

=== cerradura ===
Espe: Mu bien. A mí no me hace falta llave. No me ha hecho falta nunca.
Espe: Hola, guapa. Enga, que no te hago na. Que tú y yo nos conocemos.
-> END

=== cerradura_no ===
Espe: Uno, dos... No. No, no, no. Yo he abierto esta marca con guantes, con sueño y con una señora llorándome en el cogote.
Espe: Los pasadores no están duros. Se me apartan. Me huyen.
Espe: Esta cerradura no me conoce.
Espe: Que la gente no me mire, bueno. La gente va a lo suyo. Pero una cerradura...
Espe: Cosas que no existen. Cuatro: Esperanza Bravo, cerrajera.
Espe: ...La Encarna. La Encarna me vio anoche. Le abrí la puerta y me debe una tortilla. Una que me debe algo no se olvida de mí.
-> END

=== e_saluda ===
Espe: Encarna, escúchame una cosa, que te vas a reír.
Encarna: Y tú, Puri, bonita mía, más agua, que hoy vamos a los cuarenta. Tu prima la Charo, ni gota, que está creía.
Espe: ...Le habla a los geranios. Por su nombre. Y a mí, na.
-> END

=== e_agua ===
Espe: Po me pongo aquí, delante de la Charo. A ver a quién riegas.
Encarna: Hay que ver. Le echo agua, le echo agua, y la tierra seca. # sfx:splash
Espe: Porque me la estás echando en los zapatos, Encarna. Y llevo un calcetín de cada.
-> END

=== e_gato ===
Espe: Tú, michino. Tú sí, ¿verdá? Ustedes los gatos veis cosas.
El gato mira justo adonde está Espe. Luego se ve que era una mosca.
Espe: Anoche lo contó la Encarna: que la mirabas como si no la conocieras. Po ya sé lo que es.
-> END

=== tortilla ===
Encarna suelta la regadera en el suelo. La Encarna, que no suelta la regadera ni pa coger el teléfono.
Encarna: ¿Y este plato? Si es una tortilla mía. Con su cebolla y to.
Encarna: ¿Y yo pa quién he dejao esto aquí?
Espe: Pa mí. Encarna, pa mí. Por la puerta. Dos pasadores y un padrenuestro.
Encarna: Si anoche no vino nadie. Se me cerró la puerta... y luego se abrió.
Encarna: Ay, qué tontería más grande. Po no estoy llorando. ¿Y yo por qué estoy llorando?
+ [Ponerle la mano en el hombro]
    ~ encarna_hombro = true
    Encarna se toca el hombro, como quien se acuerda de que tenía que comprar algo.
    Espe: Ea. Ya está. Ya está, miarma.
+ [No tocarla]
    Espe: No lo sé, miarma. Yo no te he hecho na. Yo solo te abrí la puerta.
- Encarna: Pa nadie. Una tortilla pa nadie.
Espe: Encarna. Mírame. Por favor.
-> END

=== remedios ===
Espe: ...¿Eso va por mí?
Remedios: Po claro que va por ti. A la pared no se lo voy a decir, que no fuma. ¿Tienes fuego?
Espe: Usté me ve.
Remedios: Te veo, te oigo y te huelo, hija. Te vi anoche y te veo hoy. Anoche te veía cualquiera y no tenía mérito.
La Remedios se echa pa alante. Siete rebecas, una encima de otra, y doscientas medallas que suenan como un chaparrón. # sfx:key_jingle
Remedios: Uy, qué ojeras. Eso, vinagre. Vinagre y una patata en la frente. Tu abuela, que en gloria esté, se la ponía hasta pa ir a la cola del pan.
Espe: Señora, que mi casa no me abre. ¿A mí qué me ha pasao?
Remedios: Que la abriste. Y yo avisé.
+ [¿Estoy muerta?]
    Remedios: ¡Qué va, hija! Pa eso no tengo na, y pa lo tuyo tengo romero. A los muertos les llevan flores. A ti no te echa de menos nadie. Y no es que no te quieran: es que no se acuerdan de a quién.
+ [¿Y esto cómo se quita?]
    Remedios: La mancha de tomate, con sal. El hipo, con un susto. Esto no se quita, chiquilla. Esto se cruza.
- Remedios: Sevilla tiene dos caras. La de Arriba se olvida de las cosas. La de Abajo se las queda. Tú le echaste una mano a una de Abajo, y la de Arriba te ha soltao.
Espe: Eso no existe. Lo apunto. Cinco: una Sevilla debajo de Sevilla.
Remedios: Apunta, apunta. Que yo tampoco existo, y me duele una cadera que es un gusto.
Espe: ¿Y usté por qué me ve?
Remedios: Porque a mí tampoco me mira nadie. En esta esquina llevo yo con mi silla desde la cartilla de racionamiento. ¿Cuántas veces me habías visto tú, antes de anoche?
Espe: ...Ninguna.
Remedios: Ninguna. Y mira que sueno. Te lo perdono porque me diste el euro. Que no sé lo que es, pero brilla.
Remedios: Trae pa acá esa muñeca. Uh. Un hilo. Eso es de la niña de las llaves.
Espe: Será pa que me acuerde de ella.
Remedios: Será pa que alguien se acuerde de ti. No te lo quites ni pa fregar. Y toma: una medallita de santa Rita, que es la de los imposibles. No, dámela, que esta es la buena. # sfx:key_jingle
Remedios: Y no mires pa la esquina del Callejón del Agua. ¡Que no mires! La Suprema tiene ahí a dos secretas desde anoche, vestíos de afiladores. Se creen que no se les nota.
Remedios: Tú vete a ver al Tieso, a la Puerta del Perdón, debajo de la Giralda. Él te abre pa abajo. Es mu antiguo, de cuando el tren era una novedá: háblale de usté y no le des las gracias, que se ofende.
Espe: Abrir es lo mío.
Remedios: Lo tuyo es lo que te ha traío aquí, cerrajera.
Remedios: Y no le entres de sopetón. Primero se llama. Tres tapas de alcantarilla, de las del nudo, y tres patás en cada una. Una, donde dejaste la moto. Otra, donde no te quiere tu puerta. Y otra, donde anoche había una puerta y hoy no hay na.
Espe: ¿Y quién contesta?
Remedios: Tú llama. Y si contestan antes de que llames, no te quedes ahí a charlar. Ea. Ya avisé. Más no me dejan.
-> END

=== remedios_otra ===
Remedios: Donde la moto, donde tu casa y donde el muro. Tres patás en cada una. Y pa la memoria, rabitos de pasa. ¿Fuego no tienes, no?
-> END

=== tapa1 ===
Espe: Dándole patás a una alcantarilla. Menos mal que no me ve nadie. # auto:3.4
Espe: ...Han contestao. # auto:2.6
-> END

=== tapa2 ===
Espe: Eso es una tubería. Seis: una tubería que sabe contar hasta tres. # auto:3.8
-> END

=== tapa3 ===
Espe: Yo a esta no le he dao todavía. # auto:3
Espe: No me quedo a charlar. No me quedo a charlar. # auto:3
-> END

=== tieso_pronto ===
Tieso: Con la venia: todavía no, señorita. Usté se cree que ha perdío una moto. Vuelva cuando sepa lo que ha perdío.
Un gorrión se asoma por arriba del sombrero, la mira y se vuelve a meter.
-> END

=== tieso ===
Tieso: Con la venia. Siéntese usté. Hacia atrás y de golpe, que es como se hace.
Espe: Estoy bien de pie. Usté es el Tieso. La Remedios dice que le voy a hacer falta.
Tieso: Dirá que yo le voy a hacer falta a usté. No es lo mismo, y quiero que conste. ¡Usté se calla, Eufemio! # sfx:key_jingle
Dentro del sombrero, un gorrión se calla.
Espe: He llamao a las tres tapas.
Tieso: Ya la he oío. La Remedios: buena mujer, un poquito moderna. Tenga, cinco céntimos por la molestia. No me dé las gracias, que me voy. # sfx:coin
Espe: Aquí pone mil ochocientos setenta y nueve.
Tieso: Está nueva.
Espe: ¿Y me da usté una propina a mí?
Tieso: Uno es pobre, señorita. No es un cualquiera.
~ temp a = false
~ temp b = false
- (preguntas)
+ {not a} [¿Ustedes quiénes sois?]
    ~ a = true
    Tieso: Los Porteros. Los pobres de la puerta. Somos los que no mira nadie, así que somos los que miramos. Yo llevo la mía puesta: aldabón, felpudo y tejao con inquilinos.
    Espe: ¿Y quién les paga?
    Tieso: Nadie. Es un cliente mu fiel.
+ {not b} [¿Qué hay ahí abajo?]
    ~ b = true
    Tieso: Lo que Sevilla ya no quiere. Sus puertas, su río, su gente. Hay calles, hay mercao y está la Suprema, que es lo malo.
    Espe: ¿Eso qué es, la policía?
    Tieso: Peor: con archivo. Si ve usté venir un farol frío y una sotana colorá, no le dé su nombre. Y lo de cerrajera, menos: ahí abajo abrir es delito.
- { not a or not b: -> preguntas }
Espe: Yo quiero lo mío. Mi casa, mi moto y mi nombre en el buzón.
Tieso: Lo que se pierde Arriba aparece Abajo. Que se lo devuelvan ya es otra ventanilla.
Tieso: Y ahora, el peaje. Dinero no, que da vicio. Algo que no vaya usté a recuperar.
~ temp x = false
~ temp y = false
~ temp z = false
- (oferta)
+ {not x} [Ofrecerle el móvil]
    ~ x = true
    Espe: Trescientos euros, casi nuevo.
    Tieso: Un teléfono sin nadie dentro. Eso se pierde en cualquier taxi, mujer. Desestimao.
+ {not y} [Ofrecerle las ganzúas]
    ~ y = true
    Tieso: Eso le va a hacer falta. No me haga usté quedar como un ladrón, que yo soy pobre, pero con carrera.
+ {not z} [Ofrecerle el hilo colorao]
    ~ z = true
    Tieso: Guárdese usté esa mano. Eso no es suyo pa darlo. Es de quien le hizo el nudo.
+ [¿Y usté qué quiere?]
    -> llaves
- -> oferta
- (llaves)
Tieso: Las llaves de su casa.
Espe: Si no abren.
Tieso: Justo. Y lleva usté to el rato con la mano en el bolsillo, agarrá a ellas.
Espe: ...
Tieso: Mientras las lleve encima, usté va a estar volviendo a su casa. Y por ahí abajo no se puede andar de espaldas.
+ [Dárselas toas, sin mirarlas]
    ~ tieso_pago = "enteras"
    Espe: Tenga. No me las cuente. # sfx:key_jingle
    Tieso: No me hace falta. Pesan lo que pesa una casa.
+ [Quedarte con la anilla vacía]
    ~ tieso_pago = "anilla"
    Espe: Las llaves, sí. La anilla me la quedo yo. # sfx:key_jingle
    Tieso: Una anilla sin llaves. Se lleva usté el hueco. Conforme: el hueco no paga.
+ [Decirle qué abre cada una]
    ~ tieso_pago = "nombradas"
    Espe: Esta, el portal. Esta, mi casa. La chica, el buzón. Y esta no sé de qué es. La llevo de toa la vida. # sfx:key_jingle
    Tieso: Esa es la que más vale. Tomo nota de las cuatro.
- ~ tieso_toll = "keys"
Tieso: Aguarde. No me meta usté prisa, que el recibo es lo que nos separa de los animales.
-> END

=== recibo ===
Espe: Esto es un billete del autobús. Del veintitrés. Usao.
Tieso: Por el otro lao, sirve. To lo de este mundo, por el otro lao, sirve.
Tieso: De la puerta grande olvídese usté, que esa es pa la gente con perdón. Usté va por la chica. Y ahora, si es tan amable, levánteme. Yo no me doblo.
-> END

=== palanca ===
Espe: A ver. Pie contra la suela, mano en el cuello... ¿Esto es cartón?
Tieso: De una sombrerera. El cuello bueno lo empeñé pa la boda de Alfonso doce. ¡Arriba! # sfx:door_creak
Espe: He levantao cierres metálicos que pesaban menos. Eso son treinta euros.
Tieso: Póngalo en la cuenta de nadie.
-> END

=== bajada ===
El Tieso desenrolla su felpudo al lado de la tapa. Pone «BIENVENÍO».
Tieso: Los pies, señorita. Que se entra a una casa.
Tieso: Y ahora se llama. Con educación. # sfx:crate
# wait:1
Espe: ...¿Se acaba usté de llamar en el pecho?
Tieso: ¿Dónde quiere usté que lleve la puerta?
-> END

=== abierta ===
Espe: No se le ve el fondo.
Tieso: Por eso se baja.
Espe: ¿Y pa subir?
Tieso: Pa subir hace falta una puerta que no la tengo yo.
Espe: Siete: esto. Lo que sea esto. Siete.
Tieso: Cuidao con el escalón. Es to escalón.
Espe: ...Ojú.
-> END

=== oscuro ===
Tieso: ¡Va una pa abajo! ¿Nombre? Nadie. De momento. # auto:4
-> END

=== corral_a ===
Vecina: Anoche, la bulla en el Callejón del Agua. Un afilador, a las cuatro de la madrugá. Yo lo oí desde la silla.
Vecino: A las cuatro no hay afiladores. A las cuatro había repetición del partío, y perdieron los tuyos.
Vecina: ¡Robaron! Y no me cambies de tema. Se lo voy a decir a la del cinco... ¿Cómo se llama la del cinco? La de las llaves.
Vecino: En el cinco no vive nadie.
Espe: En el cinco vivo yo. Y pago la comunidá, Manolo, que es más de lo que haces tú.
-> END

=== corral_b ===
Vecino: ¿Tú no notas como un fresquito?
Vecina: Es el ventilador de pilas, Manolo. Y me lo devuelves.
-> END
