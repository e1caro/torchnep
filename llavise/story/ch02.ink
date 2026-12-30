// Capítulo 2 — No somos nadie. Arriba, Barrio de Santa Cruz, a la mañana siguiente: a Espe la han dao por muerta. En andaluz, según la guía de STORY.md.
// Nadie sabe de qué se murió: cada vecino da una causa distinta, y ninguno duda.
VAR helped_encarna = true
VAR tieso_toll = ""
VAR tieso_pago = ""
VAR encarna_hombro = false
VAR murillo_visto = false

=== despertar ===
Espe: Madeja. Quilla, son las... Ojú. Las nueve y pico.
Espe: ...¿Madeja?
# shot:camHilo:@espe:34
Espe: No veas. Me quedo dormía en un patio y amanezco tirá en la calle, contra un muro. Como los guiris.
Espe: Vamos a hacer la lista. Cosas que no existen. Una: una cerradura en la muralla. Dos: un patio con ocho naranjos en medio de un aparcamiento.
Espe: Tres: este hilo colorao, que me lo han atao a la muñeca con un nudo que no tiene ni principio ni final.
Espe: Eso lo ha hecho alguien que sabe cerrar.
-> END

=== muro ===
Espe: Enga, bonita, sal, que no te hago na. Si anoche estabas aquí. Aquí mismo, a la altura de la mano.
Espe: Cal, ladrillo y una lagartija. Y la lagartija tampoco sabe na.
Espe: Apertura de urgencia, nocturna y en muralla: sesenta y dos con cincuenta. Cobrao: un hilo. Ea. La moto, la ducha y doce horas de persiana bajá.
-> END

=== grua ===
Gruista: Paco, otra. Una scooter celeste. Ni verde ni colorá: esta es de una que no se mojaba.
Gruista: En el ordenador sale... Uy. «Titular: fallecida». Esta madrugá. Vaya por Dios, Paco. Con el depósito lleno.
Espe: ¡Eh! ¡Eh, jefe! ¡Que esa es mía! ¡Suéltela usté, que es mu nerviosa!
El gruista se quita la gorra delante de la moto. Se la vuelve a poner. Y le echa el gancho.
Gruista: Po pal depósito. Con respeto, ¿eh? Pero pal depósito.
Espe: ¿Fallecida quién?
-> END

=== g_habla ===
Espe: Mire usté, yo le explico. Aquí hay un error del ordenador. Yo soy la titular, y estoy la mar de bien. Un poquito de lumbago. Apúntelo.
Al gruista le da un escalofrío. Se abrocha la chaquetilla, con treinta y ocho graos, y mira pa otro lao.
Espe: Le estoy hablando a usté. ...Me ha oído. Me ha oído y ha mirao pa otro lao.
-> END

=== g_claxon ===
Gruista: ¡La madre que me...! ¡Paco, que ha pitao sola! Eso es la difunta, que no quiere. ...Señora, yo soy un mandao.
Espe: ¡A mí no me llame difunta!
Gruista: O el relé. También puede ser el relé.
-> END

=== g_delante ===
Espe: De aquí no me muevo. Si se la quiere llevar, me pasa por encima. Y le va a salir por un pico.
Gruista: Cucha qué frío hace aquí en medio, Paco. Como cuando entras en una iglesia. Salgo de frente y me da tiempo a la tostá.
Espe: ...Me va a atropellar. Me va a atropellar y va a decir que era un bache.
-> END

=== g_cajon ===
Espe: El destornillador bueno me lo llevo, por lo menos. Doce euros en la ferretería de la Alfalfa.
Gruista: Y ahora se abre el cajón solo. Si lleva hasta la fiambrera, la pobre. Una vida entera, Paco, y mira en lo que queda: una fiambrera. # sfx:door_slam
Espe: ¡Casi me coge los deos! Y es de anteayer, la fiambrera. Que la tire, por favor.
-> END

=== g_arranca ===
Gruista: Enga, Paco, tiro por la fuente. Y pídeme media con aceite. ¡Y jamón! Que esto a uno le da qué pensar, y hay que vivir.
Espe: ¡Que te esperes! ¡Que te...! Ojú, la madre que lo parió.
-> END

=== ventanilla ===
# sfx:crate
Espe: ¡Jefe! ¡Pare el motor! ¡Que me mire usté a la cara!
Gruista: Y ahora golpecitos. Toc, toc, toc. Que en paz descanse, que en paz descanse, que en paz descanse.
Espe: ¡Yo en paz no descanso hasta que usté me baje la moto!
El gruista sube la radio. Suenan los Triana, pidiendo que abran la puerta. Él se santigua con el palillo.
Espe: ...Mira qué graciosos.
-> END

=== turista ===
Turista: Oh! Sorry! Perdón, perdón, señora...
Turista: ...¿Señora? ¿Hola?
Espe: Na, mujer, si iba yo como las locas detrás de...
Acompañante: Maggie, darling. ¿Con quién tú hablas?
Turista: Yo he chocado con una persona, Colin. Con un... shoulder. ¡Un hombro! Un hombro muy frío.
Acompañante: Frío. ¿Aquí? Oh. Oh! Maggie. It's a ghost.
Turista: ¿Un fantasma? ¿En la calle? ¿Y gratis? En York nosotros hemos pagado quince libras.
Espe: ¡Gratis, no! Cuarenta más el desplazamiento.
Acompañante: Ha dicho algo. Creo que ha dicho... «booo». Muy auténtico.
Turista: Rest in peace, señora. Muy bonita, su ciudad.
Espe: ...Me han dejao dos euros en el suelo.
-> END

=== movil ===
Espe: Vamos a ver. Esto es la calor y tres horas de sueño. Se llama a alguien y se arregla.
Espe: Ciento catorce mensajes. «Siempre en mi corazón». «No somos nadie». «Me debía doce euros, pero ya da igual». ¿Esto qué es? Si a mí por mi cumpleaños me escriben cuatro.
Espe: De memoria me sé tres números. Qué vergüenza de siglo.
~ temp a = false
~ temp b = false
~ temp c = false
~ temp n = 0
- (marca)
+ {not a} [Llamar a tu cerrajería]
    ~ a = true
    # sfx:phone
    Voz: Cerrajería Bravo. Cerrado por defunción. Si se ha quedado usted en la calle, resignación.
    Espe: ¡Ese contestador lo grabé yo! Y yo no dije eso. ¡Y está con mi voz!
+ {not b} [Llamar a la pizzería]
    ~ b = true
    # sfx:phone
    Voz: Pizzería, dígame. ...¿Diga? Ay, qué repelús. Vane, corre, que sale el número de la Espe. La que en gloria esté.
    Espe: Toñi, que soy yo. La de la cuatro quesos sin el azul. La de tres quesos.
    Voz: Ea. Po le ponemos el nombre a la pizza. «La Espe»: tres quesos. A doce euros, que es un homenaje. # sfx:crate
+ {not c} [Llamar a tu madre]
    ~ c = true
    # sfx:phone
    Voz: ¿Diga? ...¿Diga? No se oye na, Manoli. Se oye como un frío.
    Espe: Mamá. Que soy yo. Que estoy bien.
    Voz: ...Niña. Si eres tú, abrígate.
    Espe: ...Hace cuarenta graos, mamá.
- ~ n = n + 1
{ n < 2: -> marca }
Espe: Se acabó. Pa mi casa. En mi casa sé yo quién soy. Lo pone en el buzón.
-> END

=== llave ===
Espe: La llave no entra. Entra la mitá y se para, mu educá, como si se hubiera equivocao de casa.
Espe: La cerradura la puse yo, hace cuatro años. Me hice hasta descuento. Y esta no es la que puse yo. Cinco horas muerta y el casero ya me ha cambiao el bombín.
Espe: ...¿Y ese papel?
-> END

=== esquela ===
Espe: «Bravo García, Esperanza». Y mi segundo apellío. Mira qué bien. Pa esto sí se lo han aprendío.
Espe: «De repente». ¿Y de qué? Ni lo pone. ¡Que ni lo ponen, de qué!
Espe: «Se ruega no llamar al timbre». Ojú, Espe. Te has muerto y no te has enterao. Cosas que no existen, número cuatro: tú.
-> END

=== buzon ===
Espe: «E. Bravo». Lo escribí yo con rotulador y le puse celo encima, pa que no se corriera. Le han pintao una crucecita al lao.
Espe: Publicidá, publicidá, la luz... La luz sí que me la siguen mandando.
-> END

=== timbre ===
# sfx:bell_small
Vecina: ¿Quién?
Espe: ¡Yo! ¡Charo, soy yo, la del cinco! ¡Ábreme!
Vecina: ...No contestan. Será un niño. ¡Aquí no se juega, que hay luto! ¡Un poquito de vergüenza, que era una bellísima persona!
Espe: ¿Bellísima persona yo? Si no me hablas desde lo del trastero.
-> END

=== persiana ===
Espe: Esa es mi persiana. La raja es de cuando se me cayó el taladro.
Espe: Y esa ventana está limpia. Yo no he limpiao esa ventana en la vida.
Espe: Y tiene un cartel. «Apartamento turístico. Con encanto». ...Con encanto. Hijo de la gran... ¡Que todavía no me han enterrao!
-> END

=== cerradura ===
Espe: Mu bien. A mí no me hace falta llave. No me ha hecho falta nunca.
Espe: Hola, guapa. Tú eres nueva. Enga, que no te hago na. Que esto entre tú y yo.
-> END

=== cerradura_no ===
Espe: Uno, dos... No. No, no, no. Yo he abierto esta marca con guantes, con sueño y con una señora llorándome en el cogote.
Espe: Los pasadores no están duros. Se me apartan. Con respeto. Como la gente cuando pasa la familia.
Espe: Que me dé el pésame el gruista, bueno. Que me lo dé la Toñi. Pero una cerradura...
Espe: A mí. Que no he dejao a ninguna en la calle en la vida.
Espe: ...La Encarna. La Encarna me vio anoche. Le abrí la puerta y me debe una tortilla. Y esa, si le ha dao por llorarme, se la voy a quitar yo del susto.
-> END

=== e_saluda ===
Espe: Encarna, escúchame una cosa, que te vas a reír.
Encarna: Ay, Puri, bonita mía. ¿Tú sabes quién se ha muerto? La Espe. De un cable, me han dicho. Bebe, reina, bebe, que hay que ser fuertes.
Espe: ¿De un cable? ¿De qué cable? ...Se lo está contando a los geranios. Y a mí, na.
-> END

=== e_agua ===
Espe: Po me pongo aquí, delante de la Charo. A ver a quién riegas.
Encarna: Hay que ver, le echo agua y la tierra seca. Es que hasta la maceta lo está sintiendo. # sfx:splash
Espe: Es que me la estás echando en los zapatos, Encarna. Y llevo un calcetín de cada.
-> END

=== e_gato ===
Espe: Tú, michino. Tú sí, ¿verdá? Ustedes los gatos veis cosas.
El gato mira justo adonde está Espe. Se pone de pie, muy serio. Y le bufa.
Espe: ...Me ha visto. Me ha visto y le he caído mal. Es lo mejor que me ha pasao en to la mañana.
-> END

=== tortilla ===
Encarna suelta la regadera en el suelo. La Encarna, que no suelta la regadera ni pa coger el teléfono.
Encarna: Mírala. Con su cebolla y to. Se la dejé en el poyete, como le dije. Y no ha venío.
Espe: Sí ha venío. Encarna, que sí ha venío.
Encarna: Cuarenta veranos llevo en esta puerta, y me la abrió en treinta segundos. Que no ha habío nadie que abriera una puerta como esa niña. Y no me cobró.
+ [Ponerle la mano en el hombro]
    ~ encarna_hombro = true
    Encarna se toca el hombro. Se queda quieta, como cuando una oye la llave en la cerradura.
    Encarna: Qué fresquito. ...Espe, hija, si eres tú: dale recuerdos a mi Antonio. Y dile que el perejil ha agarrao.
    Espe: ...Se lo diré, miarma.
+ [No tocarla]
    Espe: No llores, mujer. Que estoy aquí. Que lo que estoy es desesperá, no muerta.
    Encarna: Qué fresquito más bueno ha entrao. Pa mí que le ha gustao.
- Encarna: Esto se queda aquí to las noches. Que las ánimas comen de noche, y esa niña cenaba fatal. # sfx:key_jingle
Espe: Encarna. Mírame. Por favor.
-> END

=== remedios ===
Espe: ...¿Eso va por mí?
Remedios: Po claro que va por ti. A la pared no se lo voy a decir, que no fuma. ¿Tienes fuego?
Espe: Usté me ve.
Remedios: Te veo, te oigo y te huelo, hija. Pa eso estoy. Los demás también te ven, no te creas. Pero a un muerto no se le mira a la cara, que da fatiga.
La Remedios se echa pa alante. Siete rebecas, una encima de otra, y doscientas medallas que suenan como un chaparrón. # sfx:key_jingle
Remedios: Uy, qué ojeras. Eso, vinagre. Vinagre y una papa en la frente. Tu abuela, que en gloria esté, se la ponía hasta pa ir a la cola del pan.
Espe: Señora, que tengo una esquela en mi portal. ¿A mí qué me ha pasao?
Remedios: Que la abriste. Y yo avisé.
+ [¿Estoy muerta?]
    Remedios: ¡Qué va, hija! Si estuvieras muerta te dolería algo menos la espalda. A ti te han dao por muerta, que no es lo mismo. Es peor. De lo otro se descansa.
+ [¿Y esto cómo se quita?]
    Remedios: La mancha de tomate, con sal. El hipo, con un susto. Esto no se quita, chiquilla. Esto se cruza.
- Remedios: Tú abriste una puerta y te oyeron. Esta mañana estabas apuntá. Y Sevilla, cuando le dicen que se ha muerto alguien, no pregunta: saca el luto, que lo tiene planchao.
Espe: ¿Y si voy y les digo que estoy viva?
Remedios: ¿Tú te lo creerías? Si se te presenta una difunta diciendo que está mu bien, ¿tú qué haces? Rezarle más fuerte.
Espe: ¿Y usté por qué me mira?
Remedios: Porque es mi oficio, y tengo la plaza en propiedá. En esta esquina llevo yo con mi silla desde la cartilla de racionamiento. ¿Cuántas veces me habías visto tú, antes de anoche?
Espe: ...Ninguna.
Remedios: Ninguna. Y mira que sueno. Te lo perdono porque me diste el euro. Que no sé lo que es, pero brilla.
Remedios: Trae pa acá esa muñeca. Uh. Un hilo. Eso es de la niña de las llaves.
Espe: Me lo dio a cuenta.
Remedios: Po es más de lo que ha dao esa familia en siete siglos. No te lo quites ni pa fregar. Y toma: una medallita de santa Rita, que es la de los imposibles. No, dámela, que esta es la buena. # sfx:key_jingle
Remedios: Y no mires pa la esquina del Callejón del Agua. ¡Que no mires! Están ahí los dos afiladores, a ver si vuelves. Cobran por pieza.
Remedios: Arriba esto no tiene arreglo, hija. Abajo a lo mejor hay ventanilla. Tú vete a ver al Tieso, a la Puerta del Perdón, debajo de la Giralda. Es mu antiguo, de cuando el tren era una novedá: háblale de usté y no le des las gracias, que se ofende.
Espe: ¿Abajo de dónde?
Remedios: De donde va lo que ustedes dais por perdío. Que tú te crees que se pierde.
Remedios: Y no le entres de sopetón. Primero se llama. Tres tapas de alcantarilla, de las del nudo, y tres patás en cada una. Una, donde dejaste la moto. Otra, donde no te quiere tu puerta. Y otra, donde anoche había una puerta y hoy no hay na.
Espe: ¿Y quién contesta?
Remedios: Tú llama. Y si contestan antes de que llames, no te quedes ahí a charlar. Ea. Ya avisé. Más no me dejan.
-> END

=== remedios_otra ===
Remedios: Donde la moto, donde tu casa y donde el muro. Tres patás en cada una. Y pa la memoria, rabitos de pasa. ¿Fuego no tienes, no?
-> END

=== tapa1 ===
Espe: Dándole patás a una alcantarilla el día de mi entierro. Menos mal que nadie mira. # auto:3.6
Espe: ...Han contestao. # auto:2.6
-> END

=== tapa2 ===
Espe: Eso es una tubería. Cinco: una tubería que sabe contar hasta tres. # auto:3.8
-> END

=== tapa3 ===
Espe: Yo a esta no le he dao todavía. # auto:3
Espe: No me quedo a charlar. No me quedo a charlar. # auto:3
-> END

=== tieso_pronto ===
Tieso: Con la venia: todavía no, señorita. Usté se cree que ha perdío una moto. Vuelva cuando haya leío el periódico.
Un gorrión se asoma por arriba del sombrero, la mira y se vuelve a meter.
-> END

=== tieso ===
Tieso: Con la venia. La acompaño en el sentimiento. Siéntese usté. Hacia atrás y de golpe, que es como se hace.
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
    Tieso: Peor: con archivo. Si ve usté venir un farol frío y una sotana colorá, no le dé su nombre. Que lo tiene ya. Y lo de cerrajera, menos: ahí abajo abrir es delito.
- { not a or not b: -> preguntas }
Espe: Yo quiero que me quiten la esquela. Mi casa, mi moto y mi nombre sin la crucecita.
Tieso: A usté la han dao por muerta, señorita. Eso Arriba no tiene arreglo: a un muerto no le dan la razón ni con testigos. Abajo la apuntaron. Que la borren ya es otra ventanilla.
Tieso: Y ahora, el peaje. Dinero no, que da vicio. Algo que no vaya usté a recuperar.
~ temp x = false
~ temp y = false
~ temp z = false
- (oferta)
+ {not x} [Ofrecerle el móvil]
    ~ x = true
    Espe: Trescientos euros, casi nuevo.
    Tieso: Un teléfono lleno de pésames. Eso se pierde en cualquier taxi, mujer. Desestimao.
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
Tieso: Mientras las lleve encima, usté va a estar volviendo a su casa. Y ahí abajo no se puede andar de espaldas.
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
Tieso: Cóbreselo a sus herederos.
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
Tieso: Pa subir hace falta que la crean a usté. Y esa puerta no la tengo yo.
Espe: Seis: esto. Lo que sea esto. Seis.
Tieso: Cuidao con el escalón. Es to escalón.
Espe: ...Ojú.
-> END

=== oscuro ===
Tieso: ¡Va una pa abajo! ¡La difunta Bravo! ¡Que dice que no! # auto:4
-> END

=== corral_a ===
Vecina: De la calor, Manolo. Se quedó en la moto, la pobre, tiesa. Me lo ha dicho la del estanco.
Vecino: Qué calor ni calor. De trabajar. Que esa niña no dormía. Yo se lo dije: «Espe, tú te vas a morir».
Vecina: Y acertaste, hijo. Lo que hay que ver. Con lo apañá que era. Y lo calladita.
Vecino: ¿Calladita? Me debía dos meses de comunidá. Se lo perdono. Que descanse.
Espe: ¡Que la comunidá la tengo pagá, Manolo! ¡Que el que la debe eres tú!
-> END

=== corral_b ===
Vecino: ¿Tú no notas como un fresquito?
Vecina: Es la Espe, que ha pasao. Santíguate. Y devuélveme el ventilador.
-> END

// ---------- optional encounters: the only ones in the quarter who look her in the face, and she does not wonder why

=== irving ===
En el portal, un señor con chistera apunta cosas en una libreta. Levanta la vista. Es el primero que la mira en toa la mañana. # codex:irving
Irving: Muy buenos días tenga usted, señorita. ¿Ha descansado bien en el suelo?
Espe: De escándalo. ¿Usté es el del piso turístico?
Irving: Con encanto, sí, señora. Vine para unas semanas. En mil ochocientos veintiocho.
Espe: ...Ya. Como to el mundo. Vienen pa el puente y se quedan.
Irving: Permítame una pregunta de oficio. ¿Es usted leyenda, vecina o aparición? Lo llevo en columnas.
Espe: Cerrajera.
Irving: Cerrajera. Magnífico. La pondré en apariciones, a lápiz.
Irving: Y no se disguste si hoy la saludan poco. Al principio cuesta. Después se ahorra uno muchísima conversación.
Espe: ¿Cómo dice?
Irving: Buenos días, señorita. Se los doy dos veces. Por si acaso. # wait:0.6
-> END

=== donjuan ===
Un caballero con capa y pluma, pegao a la pared, vigila la bocacalle como quien espera a un cobrador. # codex:don_juan
Don Juan: Hablad bajito, os lo ruego. ¿Sigue la estatua en su puesto?
Espe: ¿Qué estatua?
Don Juan: La de Refinadores. Bronce, capa, espada y mal gesto.
Espe: Hombre. Pero esa es de usté. Lo pone abajo.
Don Juan: Por eso la temo, dama. Convidé a una estatua un día, y vino. Y se sentó. Y a esa la conozco yo: esa no espera a que inviten.
Espe: Oiga, ¿y usté por qué me ve?
Don Juan: Las muertas sois mi descanso. Ninguna se me ha muerto luego.
Espe: Yo no estoy muerta.
Don Juan: Yo tampoco lo creía. Y ya ves: van siete óperas.
-> END

=== murillo_sc ===
~ murillo_visto = true
Un señor redondo, con la bata llena de pintura, va contando pasos por el callejón. Se para. Mira el suelo. # codex:murillo_sc
Murillo: Cuarenta y tres. Tampoco. Con permiso, hija: levante usté el pie.
Espe: ¿Se le ha perdío algo?
Murillo: Yo. Me enterraron ahí al lao, en Santa Cruz, cuando la plaza era iglesia. Luego vinieron los franceses, la tiraron, y pusieron la plaza. Con cuatro rosales. Con mu buena intención.
Espe: ¿Y no sabe usté por dónde cae?
Murillo: Por debajo. Empecé en medio de la plaza, y mire por dónde voy.
Espe: ¿Y el día que se encuentre?
Murillo: Me doy los buenos días, y a cenar. # wait:0.5
Murillo: Usté tiene cara de que hoy tampoco la encuentra nadie. ...Pero yo la estoy viendo, ¿eh? Pa las caras tengo ojo.
-> END
