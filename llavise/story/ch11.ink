// Capítulo 11 — La Cadena. La ciudá entera en un muelle, la cerradura más vieja de Sevilla y un río con ganas de irse.
// Escrito en andaluz, según la guía de STORY.md. 
VAR keys = 12
VAR wish = ""
VAR tieso_toll = ""
VAR nino_toll = ""
VAR giganta_forgiven = false
VAR arenal_toll = ""
VAR grinders = ""
VAR c11_giganta = false
VAR c11_mateo = false
VAR c11_ortiz = false
VAR c11_rage = false
VAR cabildo = ""
VAR tren = ""
VAR barro = false

=== llegada ===
# sfx:gate_slam
{
- tren != "": Madeja: Con Dios, andén. Y a tu hora.
- cabildo != "": Madeja: Con Dios, patio. Y gracias por la silla.
- else: Madeja: Con Dios, calle. Y gracias por no apretar.
}
Espe: Doce llaves, una serpiente con gafas y arena en los calcetines. ¿Esto qué es, la playa?
Madeja: El Arenal. En mi siglo era arena y barcas. Luego trajeron las Indias y ya no se veía la arena.
{ wish:
- "home": Espe: Y yo con el billete de vuelta pagao. Pero al bicho ese se lo debo: que alguien le abra el río.
- "madeja": Espe: No me preguntes qué pedí. Está concedío, y con escamas. Ahora le toca al bicho: que alguien le abra el río.
- "truth": Espe: Ya sé quién me llamó aquella noche. Eso, luego, que ahora está tocando. Primero, el bicho: que alguien le abra el río.
- else: Espe: Le digo que no quiero na y encima me quedo debiéndole yo. Que alguien le abra el río, dice. Como el que pide un café.
}
Madeja: Lo otro, al río, no se lo ha hecho nadie. Tiene una cadena puesta desde antes de la primera llave.
Espe: Una cadena tiene un candao. Y un candao tiene un mal día. Enga, vamos a verlo.
-> END

=== paqui ===
Paqui: ¡Quieta, que te etiqueto! «Cerrajera, una, con arena.» ¿Tiene usté el resguardo? # sfx:page
Las hombreras no le caben en el puesto. Lleva seis gafas en la permanente y está buscando unas gafas.
Espe: Paqui, que viene la Suprema con to los faroles encendíos. ¿Tú qué haces aquí vendiendo?
Paqui: Miarma, yo me pongo donde se pierde algo. Y mira que he recogío cosas, ¿eh? Pero una ciudá entera no me cabe en la caja.
-> END

=== vista ===
Madeja: Mira enfrente. # shot:camLejos:mirLejos:42
Al otro lao del agua, encima del murallón, viene una fila de faroles fríos. Sotanas colorás, alabardas, varas, sillas de mano, un furgón. No se oye ni una bota.
Lucero: Les habla el Santo Oficio. Por su seguridá, permanezcan en sus casas y no abran nada. Circulen. Gracias por su colaboración. # auto:6.5
Espe: Con to los respetos, eso es la policía entera.
Madeja: La Suprema, de punta a punta. Trece por trece, y los que sobran llevan al rey. Van a la Puerta Real. Esta noche.
Cabeza: Condenamos este río, por parado. Y a este mosquito. ¿Nadie va a rascarnos la nariz? # shot:camRey:@cabeza:34 # auto:6
Espe: La cabeza esa. La llevan en paso y to. # shot:camLejos:mirLejos:42
Madeja: Rey ya tienen. Llaves tengo yo doce, y la que falta está en la puerta. Les faltas tú.
Espe: Po que esperen sentaos. ¿Y nosotras a quién tenemos?
{ cabildo != "": Madeja: A los Porteros. A los demás no les he preguntao nunca. | Madeja: ...No lo sé. Nunca lo he preguntao. }
Espe: Po se pregunta. Mira: allí los que piden, ahí los que venden, y ese muro está roncando en sol.
Madeja: Nadie le ha dicho nunca que no al Oficio, Espe. No tos a la vez.
Espe: Eso arriba se llama una huelga, hija. Y siempre empieza uno que tiene mala leche.
-> END

=== porteros ===
Cuatro sillas plegables en medio de la plaza. Cuatro personas en fila, como el que espera el autobús. Delante, una cinta blanca del Oficio, cortá con los dientes.
Tieso: Con la venia. No me levanto porque pa levantarme hacen falta dos, y pa sentarme ya he gastao la tarde.
Espe: Don Tieso. ¿Y se ha traío usté la silla y to?
Remedios: La silla, y lo que le queda de chistera, hija. ¿Tienes fuego? Yo a tu abuela la conocí. Tampoco tenía.
Niño: Yo he venío porque salió cara. Y le he dicho a la cara que era una cobarde, y ha salío cara otra vez. # sfx:coin
Seño: «He venío». Un nueve. Un punto menos por la postura. Derecho, Niño, que tienes setenta años.
{ cabildo:
- "todos": Tieso: El cabildo salió por aclamación, señora. El resto está repartío por la muralla, cada uno con su silla. Aquí venimos la junta directiva.
- "justos": Tieso: El cabildo salió por un voto, señora. Estamos los justos. Al que falta le he traío la silla, pa que le dé vergüenza.
- else: Tieso: Las sillas son del gremio. Con respaldo, que esto va pa largo.
}
{ tieso_toll != "": Tieso: Sus llaves, señora, bien. Una pregunta por usté. Le he dicho que está usté trabajando. }
{ nino_toll != "": Niño: Y de lo que me pagaste en Triana no me preguntes, que estoy encariñao. }
Espe: Necesito que no pase ni una sotana por las puertas chicas.
Tieso: Un piquete, entonces. A nosotros no nos pueden detener: no estamos escritos. Pero un piquete es un servicio, y el servicio lleva peaje.
Espe: Me lo veía venir.
-> puestos

=== puestos ===
Tieso: Antes del peaje, el orden. Tres puertas chicas y tres sillas. Usté que las abre, díganos quién las tapa.
-> postigo
= postigo
Madeja: El postigo no tiene tranca. Se la llevaron en mil ochocientos sesenta y ocho. # shot:camPostigo:postigo:46
+ [Que lo atranque el Tieso]
    Espe: Don Tieso. Usté no se dobla por ningún lao, ¿verdá?
    Tieso: Ni en la mili, señora. Ni en mi boda, que por eso no la hubo.
    Espe: Po ya tengo tranca. Me lo ponen ustedes atravesao.
    -> reja
+ [Que se ponga el Niño]
    Niño: Cara, aguanto. Cruz, me voy. ...Cruz. Pero no estoy de acuerdo. # sfx:coin
    Espe: Una tranca que se lo piensa no es una tranca.
    -> postigo
+ [Que se ponga la Seño]
    Seño: Yo a un portazo le pongo un cero, pero el portazo entra igual. Piensa, hija, que tú puedes.
    -> postigo
= reja
Remedios: Por la reja de la alcantarilla lo que se cuela es la luz fría. Se me mete en los huesos. Pa eso, romero. # shot:camReja:reja:46
* [La Seño]
    Seño: La luz no se corrige. Se corrige al que alumbra. Un seis.
    -> reja
* [El Niño, que le brillan las monedas]
    Espe: Niño, ¿tú te pones ahí encima y me das vueltas?
    Niño: ¿Que la luz me dé a mí y yo se la devuelva? ¡Con intereses! Llevo duros de cinco reyes y de un señor con bigote.
    -> escalera
* [La Remedios]
    Remedios: ¿Encima de una reja, con este reúma y siete rebecas? Dame un cigarro y me lo pienso. Ya me lo he pensao. No.
    -> reja
* -> escalera
= escalera
Seño: Queda la escalera del agua. Por ahí desembarcan, con el papel por delante. # shot:camEscalera:escalera:46
* [La Remedios]
    Remedios: Yo les doy un remedio a cada uno, y se curan, y pasan. Eso no te viene bien.
    -> escalera
* [Con un papel, la Seño]
    Espe: ¿Usté les ha visto la ortografía a los formularios?
    La Seño saca el tintero de la República y le sopla el polvo.
    Seño: «Por triplicado.» ¡Con de! ¡En mi escalera! De aquí no pasa uno sin copiarlo cien veces como Dios manda.
    -> peaje
* -> peaje

=== peaje ===
Tieso: Colocaos. Y ahora, con la venia, el peaje. Algo que no vaya usté a recuperar. Dinero no, que se me vuela por el sombrero. # cam:auto
Los gorriones de la chistera se asoman a ver qué paga.
+ [El olor a café de mi cocina]
    ~ arenal_toll = "cafe"
    Espe: El café de mi cocina. A las siete, con la ventana abierta y la radio del vecino.
    Tieso: ¿El café o el olor?
    Espe: ...El olor. Ojú, qué barato. Qué caro.
+ [El primer candao que abrí]
    ~ arenal_toll = "primera"
    Espe: El primero que abrí. El de la bici de mi primo. Ocho años tenía yo. Hacía un ruidito...
    Tieso: Dígame el ruidito.
    Espe: Hacía... hacía... Ojú. Ya no está.
+ [El mosqueo que traigo desde el primer día]
    ~ arenal_toll = "mosqueo"
    Espe: Un mosqueo. De primera calidá. Lo traigo desde que vi mi moto subía en la grúa.
    Tieso: ¿Y qué le va a quedar a usté debajo?
    Espe: ...No lo sé. Ganas de abrir algo, creo.
- El Tieso lo apunta en un billete de autobús y te da una moneda. De propina. # sfx:coin
Remedios: Chiquilla. El candil. Acércamelo.
El cigarro de la Remedios, que no se había encendío nunca, se enciende. # fx:light:@remedios
Remedios: Ea. Setenta años pidiendo fuego, y ahora no sé qué pedir. Con esto te hago la señal: una calá, viene uno. Dos calás, vienen dos.
Seño: Nueve y medio. El medio que falta es por fumar.
-> END

=== jueves ===
De una viga cuelga un embajador, cabeza abajo, de lino blanco y con turbante de seda. Está llorando dentro de un botecito.
Lagarto: ¡Doña Rocío! ¿Ese farol tiene permiso de residencia? ¡Po fuera!
Rocío: ¡Que ya voy, hombre! Quiere to el Jueves a oscuras. Dice que es una cosa de protocolo.
Espe: ¿Y usté qué hace ahí arriba?
Lagarto: Pensar, prenda. Que desde que soltó la carta el Lagarto no pesa na. Mira: donde hay luz, manda el Oficio. Eso es suyo, con sus sellos. Pero lo oscuro, ¿de quién es?
Espe: De nadie.
Lagarto: Po ya no. El Lagarto declara embajada to lo que esté sin luz. El Jueves, el Arenal y el que vaya por dentro.
Lagarto: Esta noche no hay en Sevilla a quién pedirle la cédula. Son tos egipcios. Y no me mires los dientes, que me pongo malo.
Rocío: Pero nadie quiere apagar el primero. La de las telas dice que después del romano. El romano, que después de los de la Expo. Y los de la Expo tienen una reunión.
Espe: O sea, que la primera soy yo. Como siempre. ¿Cuántos faroles?
Lagarto: Siete. Y la pareja entra por poniente en cuanto el Lagarto acabe de llorar. Le quedan dos lágrimas. # sfx:splash
-> END

=== jueves_corre ===
Lagarto: ¡Una! ¡A correr, prenda! # auto:2.2
Rocío: ¡Que te vean apagar a ti, y apagan tos! # auto:2.6
-> END

=== jueves_ronda ===
Rocío: ¡Agua! ¡Agua! # auto:1.6
Benítez: ¡Santo Oficio! ¡Documentación! ...Mi alguacil, aquí no hay nadie a quien pedírsela. # auto:4.5
Voz: Embajada de Egipto. Los faroles se dejan en la puerta, haga usté el favor. # auto:3.6
Ortiz: ...Ahí nos ha pillao, Benítez. Eso lo firmó un rey. # auto:3
Benítez: ¿Pongo «desaparecío»? # auto:2.5
Ortiz: Ponga usté «cerrao por descanso del personal». Y que descansen mis pies. # auto:4.5
-> END

=== jueves_fin ===
Y sin que nadie dé la orden se van apagando tos. Los de las tiendas. Los de las casas. Los de los barcos. # shot:camArenal:mirArenal:58
Rocío: Esto no lo ha visto nadie nunca. Ni ahora, claro, que no se ve ni papa. # cam:auto
Una voz, en lo oscuro: Buenas noches, embajador.
Otra voz: Embajador, buenas noches.
Y otra. Y otra más allá. To el Jueves, pasando por debajo, uno por uno.
Espe: ¿Qué le pasa a usté?
Lagarto: Na. Que eso, hasta hoy, se lo decía el Lagarto solo. Ay. Espérate. Espérate, que esta sale sola. # sfx:splash
Espe: No le ha puesto usté el tapón.
Lagarto: Esta no se vende.
-> END

=== maese ===
El muro respira. Cinco tubos de órgano salen de la piedra, y del más gordo sale una voz con carraspera. # sfx:organ_note # shot:camMaese:mirMaese:46
Maese: ¿Hija? La conozco por el paso. Anda usté en tres por cuatro y con arena en los calcetines.
Espe: Maese Pérez. ¿Dónde está usté?
Maese: En mi banqueta, en Santa Inés. No puedo levantarme: es un constipao que se me ha alargao. Pero el órgano llega hasta ahí. Llega hasta donde haya quien escuche.
{ tren != "": Maese: Y ha entrao uno con una maleta. No dice na. Llora afinao. }
{ wish == "truth":
    Espe: Y hasta un teléfono, llega. A las cuatro menos veinte.
    Los cinco tubos se callan a la vez. # wait:1
    Maese: ...Catorce, hija. A trece les colgué la voz en la oreja y se dieron la vuelta en la cama. Usté cogió. Y por coger la apuntaron. No he vuelto a dar una nota limpia.
    Espe: Me debe usté sesenta y dos con cincuenta.
    Maese: ¿Con el recargo de poesía?
    Espe: La poesía se la regalo.
}
Madeja: Maese, van a la Puerta Real.
Maese: Los oigo, niña. Van sin hacer ruido, y ese es un ruido feísimo. ¿Qué quieren ustedes de este viejo?
Espe: Que cuando yo le meta mano a la cadena toque usté tan fuerte que no se me oiga.
Maese: Tos los registros, entonces. Los cuatro que usté me quitó del lacre. Pero esos cinco grifos están duros. Yo le canto el orden, y usté me los da igual. Con cariño, que el quinto está mayor.
-> END

=== maese_otra ===
Maese: Mu bien, hija. Ahora una mijita más larga. La compuse pa un entierro y salió alegre. # auto:4.5
-> END

=== maese_mal ===
{ shuffle:
- Maese: Ese no, hija. Ese es el vecino. Otra vez, desde el principio. # auto:3.2
- Maese: Casi. En música, casi es peor que nunca. Se lo canto otra vez. # auto:3.2
}
-> END

=== maese_fin ===
Se menean los tubos, se menea el muro y hasta el agua tiembla. Y el agua, aquí, no temblaba. # sfx:organ_chord # shake:0.25
Maese: ¡Ay! Perdona, bonito, perdona, que te he pillao dormío. ...Se lo digo al órgano, no a usté.
Espe: Lo había entendío.
Maese: ¿Ve usté esa cadena? Quinientas arrobas de hierro, en re menor. No ha cantao nunca. Cuando llegue usté a la última, yo le doy la nota.
Madeja: Maese. ¿Le duele a usté?
Maese: Solo cuando paro, niña. Así que no paro.
-> END

=== dos_mas ===
Madeja: Uno. # auto:1.6
Espe: ¿Qué haces con el hilo? # auto:2
Madeja: Un nudo por cada uno que viene. Pa contarlos a la vuelta. # auto:3.4
-> END

=== uno_mas ===
Espe: Con estos va media Sevilla. La otra media estará diciendo que ella venía ya. # auto:4
-> END

=== gente ===
Van llegando al muelle sin luz, tentando la paré. Los que venden, los que piden, los que se ahogaron aquí mismo con la paga de las Indias en el bolsillo. # shot:camGente:mirGente:54
Espe: Ojú. ¿Han venío tos?
Madeja: Trece por trece. Y los que sobran.
Un señor en toga, con una bufanda verdiblanca, pasa el deo por una tablilla de cera. # cam:auto
Publio: Publio, de Híspalis, siglo segundo. De cadenas sé un rato: las hacía mi cuñao. La vuelta de más adentro es nuestra. No me la rayes.
Yoni: ¡Quilla, qué chaqueta más guapa! El Yoni, del ochenta y cuatro. Yo traigo el loro. ¡Seis pilas gordas!
Colás: ¿Loro? Eso es un arca con voces. Nicolás, gaviero, mil quinientos ochenta y siete. De cabrestantes, lo que usté mande.
Anselmo: Anselmo Rivas, ingeniero de la Exposición. La del veintinueve, naturalmente. El último candao de esa cadena lo puse yo. Le pido a usté perdón: era joven y creía en el progreso.
Seño: Un nueve, don Anselmo. Por lo de perdón. # auto:2.6
Espe: O sea, que son cuatro cerraduras.
Anselmo: Una por siglo que tuvo miedo. La mía es la de fuera.
Publio: Y la nuestra, la del fondo. Como en to.
-> END

=== giganta_entra ===
# sfx:wind_gust
Giganta: Sopla de poniente: con ustedes.
Espe: ¡Giganta! De cara y to.
{ giganta_forgiven: Giganta: Me perdonaste. Las veletas no sabemos qué hacer con eso. He traío catorce palomas. | Giganta: Debo una. Vengo a pagarla. Si rola, me sujetan. Si rola mucho, perdón por la espalda. }
Colás: ¡Viento en el muelle! ¡Desde mil setecientos diecisiete no teníamos viento!
-> END

=== mateo_entra ===
Mateo: Buenas noches. Siento el retraso. He tirao por la Puerta de Triana y resulta que la tiraron.
Espe: Hace siglo y medio, Mateo. ¿Usté ha venío andando?
Mateo: Arrastrándome, con dignidá. No me tengas lástima: me duelen las rodillas, y no tengo. ¿Dónde estorbo más?
Publio: ¡Paisano! ¿Tú no eras el de la esquina, el que no se arrodillaba?
Mateo: Y sigo. Cuidao con el nío, que hay tres huevos.
-> END

=== nadie_mas ===
Madeja mira pal fondo de la plaza un rato más, por si viene alguien. No viene nadie.
Espe: Con los que hay. En mi barrio, con menos se ha montao una boda.
-> END

=== reparto ===
Remedios: Dos calás. Vienen dos, y luego dos, y luego los de las alabardas. Ea. Ya avisé. Más no me dejan.
Espe: Yo a la cerradura. Los demás, que no me toquen la espalda.
Tieso: Nadie enseña la cédula. Nadie circula. Y nadie corre, que pa correr no se trae una silla. ¡A mí! ¡Atravesarme! # sfx:gate_slam
-> END

=== torno ===
La cadena entra por el arco, negra, gorda como un muslo, y se enrolla en el torno. El candao es más grande que un escudo.
Espe: Hola, preciosa. ¿Cuánto llevas tú aquí? No te muevas, que tengo las manos frías.
Madeja: Mi madre no me dejaba ni mirarla. Decía que esto no es una cerradura. Que es un susto que se quedó puesto.
Anselmo: ¡La primera es la mía! ¡Tres pasadores! ¡Escuche usté el muelle, señorita, que es suizo! # auto:3.4
Espe: Tres pasadores suizos. Eso son sesenta euros.
-> END

=== campana ===
Espe: Una. ¡Una fuera, don Anselmo! ¡Que era buena! # sfx:lock_open
Anselmo: ¡Era magnífica! ¡Tírela usté al río! # auto:2.4
Colás: ¡Agua! ¡Agua en el muelle! # auto:2 # shot:camMole:mSur:38
Espe: ¿Ya hay agua?
Madeja: No. Es lo que se grita cuando viene la policía.
{ c11_ortiz: Ortiz: Buenas noches, muelle. Despacito, Benítez, que esto resbala. Ni una prisa. Y si vemos a alguien, avisamos antes de verlo. | Ortiz: Buenas noches, muelle. Alguacil Ortiz. La que esté tocando la cadena, que se ponga en la luz, haga el favor. }
Benítez: ¡Farol nueve! ¡Procedemos al muelle! ...¡No contesta nadie, mi alguacil!
Madeja: Al final del pantalán hay una campana de niebla, y el cordel llega hasta aquí. Un farol no deja nunca un ruido sin mirar. # shot:camPantalan:campana:46
Espe: Y cuando estén los dos dentro...
Madeja: Cuando estén los dos dentro, me haces la seña y yo hago lo mío.
-> END

=== campana_suena ===
Benítez: ¡Una campana, mi alguacil! ¡Sin licencia! ¡Eso son cuatro multas! # auto:3.4
Ortiz: Vamos, hombre, vamos. Con lo lejos que está. # auto:3
-> END

=== campana_cierra ===
Madeja: ¡Ya avisé! # sfx:gate_slam # shake:0.2
Benítez: ¡Mi alguacil! ¡Que nos han detenío! ¡A nosotros!
Ortiz mira la reja. Mira el banco. Se sienta, se saca un zapato y saca las pipas.
{ c11_ortiz: Ortiz le baja la llama al farol, hasta que casi no alumbra. | Ortiz: Formulario de encierro, Benítez. Por triplicao. Y no corra usté, que mañana me jubilo y tenemos la noche entera. }
{ c11_ortiz: Ortiz: Señora, usté me perdonó una vez y eso no está puesto en ningún papel. Apunte, Benítez: «retenidos por fuerza mayor». La fuerza mayor es un banco. }
Madeja: Con Dios, reja. ...Y con Dios, señor. Que descanse.
-> END

=== espeque ===
Espe: Cuatro pasadores, y de bronce. Esta es de las tuyas, Colás. # auto:4
Colás: ¡De la flota de mil quinientos ochenta y siete! ¡La puso mi capitán el día que dijeron que venía el inglés! ¡Y el inglés tiró pa Cádiz! # auto:4
-> END

=== espeque_falta ===
Espe: Dos. ¿Y por qué no gira? # sfx:lock_open
Colás: ¡Porque le falta el espeque! ¡El palo! ¡Sin palo no hay cabrestante, eso lo sabe hasta un paje! # auto:3.4
Madeja: Lo vi al lao de la grúa. En la otra punta del muelle.
Espe: Con tres faroles en medio.
Yoni: ¡Quilla! ¡Te he dejao el loro a mitá de muelle, detrás de las cajas! ¡Tú dale al play y quítate! # auto:4
Colás: ¡Eso no es un loro! # auto:2
-> END

=== radio ===
Una guitarra eléctrica con mucho eco y un señor mu triste cantándole a la luna. Medio muelle vuelve la cabeza. # auto:4
Familiar: ¿Eso es una misa? # auto:2.4
Familiar: Eso es Triana. Precinta. # auto:2.4
-> END

=== espeque_cogido ===
Espe: Ya te tengo. Pesas más que una mudanza. # auto:3
Remedios: ¡Chiquilla! ¡Una calá! ¡Uno se ha dao la vuelta! ¡Vinagre, y pa lante! # auto:3.6
-> END

=== espeque_vuelta ===
Colás: ¡Ese es! ¡Métalo en el agujero y dígale algo bonito! # auto:3
Espe: Quieta, morena. Que esto es un momentito. # sfx:stone_move
Madeja: Tú les hablas más a los hierros que a la gente.
Espe: Los hierros no me dicen que ya me llamarán.
-> END

=== tercera ===
Madeja: Esta es de mi siglo. La hizo un herrero de Isbiliya que le tenía miedo al norte.
Espe: ¿Y qué me aconsejas?
Madeja: Que no la fuerces. Está cerrá por pena, no por hierro. Cuenta hasta trece y sube con ella.
-> END

=== barriles ===
Espe: Tres. Ya no me sé el nombre de los deos. # sfx:lock_open
Lucero: Al muelle de la cadena: disuélvanse. Esto que hacen ustedes es abrir. Agradecemos de antemano su sinceridá. # auto:5.5
Remedios: ¡Tres calás! ¡Cuatro! ¡Que me quedo sin cigarro! ¡Los de las alabardas! # shot:camCarga:mSur:46 # sfx:matraca
Lagarto: ¡Inmunidá diplomática, desde mil doscientos sesenta! ¡A ver quién le pide la cédula al Lagarto! ...Este no era dentista, ¿no? # auto:5
Remedios: ¡A ti lo que te hace falta es una guantá, hijo! ¡Toma! ¡Una cada ocho horas! # sfx:splat # auto:3.6
{ c11_giganta: Giganta: Sopla de aquí: agarrarse las tejas. # sfx:wind_gust # auto:3 }
{ c11_mateo: Mateo: Yo me he puesto en medio de la boca. Por este lao no pasa ni un recibo. # auto:3.4 }
Colás: ¡Los barriles! ¡Dos cabos, uno a cada lao! ¡Suéltelos usté cuando los tenga en mitá del muelle! # auto:4
-> END

=== barriles_fin ===
Una teja colorá se va flotando por el agua quieta. Detrás van una vaina sin espada, tres sellos y un libro de multas.
Publio: ¡Pleno! En mi época esto se hacía con leones, y era mucho más caro.
Tieso: ¡El postigo sigue atrancao, señora! ¡Me han puesto dos multas y las llevo pegás! ¡Una es por estar tieso! # auto:4.5
Espe: Queda una. ¿Publio?
Publio: La nuestra. No tiene truco. Mi cuñao le puso una cosa por dentro, en latín.
Espe: ¿Y qué pone?
Publio: «Hasta que alguien pregunte.»
-> END

=== ultima ===
Maese: Hija. Está en re. Yo le aguanto el acorde, y usté sube por él como por una escalera. No mire el hierro. Oígalo. # sfx:organ_chord
Espe: Seis. Ojú, seis. Y se me mueven.
Madeja: Espe.
Espe: Qué.
Madeja: Mi madre decía que esto no lo podía hacer nadie. No decía que no se debiera. ...Dime cómo se dice.
Espe: Abrir, Madeja. Se dice abrir.
-> END

=== ultima_otra ===
{ shuffle:
- Maese: No ha pasao na, hija. Es un silencio. Los silencios también cuentan. Otra vez. # auto:3.5
- Publio: ¡Mi cuñao también se atrancaba ahí! ¡Dale, que es floja de la izquierda! # auto:3.5
}
-> END

=== suelta ===
Espe: El que tuviera miedo ya no está, preciosa. Suelta.
-> END

=== rota ===
Publio: ¡Mi cuñao me mata! # auto:2.2
Colás: ¡Agua! ¡Agua! # auto:1.8
Espe: ¿Otra pareja? # auto:1.8
Colás: ¡No! ¡Agua, señora! ¡Agua de la que corre! ¡Que huele a sal! # auto:3
-> END

=== cuelebre ===
Cuélebre: Guaja. Oyóse desde l'Alameda. Clin, clin, clin, y luego nada. Esi nada ye lo más guapo que oí en seiscientos años.
Espe: Yo cumplo, bicho. Cuarenta euros más el desplazamiento.
Cuélebre: «Que alguien abra el río.» Cláusula única. ¿Alguien? Alguien. ¿Abrió? Abrió. ¿El río? El río. Conforme, y sin tachones.
Madeja: Adiós, señor. Que tenga usté frío.
Cuélebre: Ay, nina. Qué cosa más bien dicha. Voy pa la Mar Cuajada, onde van los cuélebres vieyos a escuchar llover. El tesoro queda ordenáu, por fechas. Y el hielo, pa quien faga la sidra.
-> END

=== regalo ===
Cuélebre: Tú nun pidiste nada. Eso nun lo tengo archiváu. Busqué en tolos caxones, y nun había otro casu.
Cuélebre: Así que esto nun ye un deséu, miarma. Ye un regalu. Nun lo perdió nadie: ye míu. Trájelu del norte.
Un paraguas negro, con el puño de madera gastao, se queda de pie en la piedra delante de Espe. # sfx:quest
Espe: ¿Un paraguas? ¿En Sevilla?
-> END

=== lluvia ===
Cuélebre: Y pa toos, por les molesties, una mijitina d'orbayu.
Empieza a caer del techo del mundo, finito, sin hacer ruido. Agua. Hay quien no la había sentío nunca en la cara. # sfx:wish
Paqui: ¿Quién ha perdío esto? ¿De quién es? ¡Que no tengo etiquetas pa tanto!
Cuélebre: Adiós, Sevilla. Prestóme. # sfx:wings
-> END

=== chiflo_oye ===
Entre la lluvia, detrás de la carga, suena un chiflo. # sfx:chiflo
Espe: No.
Madeja: Sí.
Amolao: ¡Señoras! ¡Buenas y remojás! ¡Vengo a participarles una desgracia laboral! ¡El Santo Oficio sube esta noche, y nos ha devuelto la solicitud! ¡Sin sellar! ¡«Soplones: no constan»!
Amolao: ¡Treinta años de oído fino! ¡Pero al que se presente con la que abre no le van a decir que no consta! ¡Este último parte es de pura vocación, y de carácter testamental!
{ wish == "truth": Espe: Uno me llama, dos me apuntan, y los dos se han quedao en la calle. Como yo. | Espe: Con toa la policía enfrente, y los soplones vienen por detrás. }
{ c11_rage: Madeja: Esta vez no me agarres. | Madeja: Venían a mi casa los jueves, a por las tijeras. Y una noche ese señaló la puerta y se quitó el sombrero. }
Espe: Escúchame. Aquí no se muere nadie, así que lo que les hagas te lo vas a encontrar en el mercao toa la vida.
Espe: ¿Qué es lo que ese hombre no puede dejar en paz?
Madeja: ...Una cosa roma.
Espe: Aquí hay carga de cinco siglos. Algo habrá que no corte.
Madeja: En el almacén de las Atarazanas hay diez mil espadas que no cortan. Y en el noray de poniente hay un bote amarrao. Yo voy por lo oscuro.
-> END

=== caza1 ===
Amolao: Dice mi socio que huele a chaqueta mojá. ¡Con lo bien que se le daba a él la calle Betis! # sfx:chiflo # auto:4.5
Amolao: Que no llores, hijo, que se te encoge la flauta. ¡Ay, esta humedá! ¡A mí me va a entrar una filoxera en las tijeras! # auto:6
-> END

=== caza2 ===
Amolao: ¿Sale usté, señorita? ¡Que el parte lo llevo relleno desde Santa Cruz, y na más me falta poner dónde! # auto:5
Amolao: Dice el Chiflo que él esto ya no lo disfruta. ¡Falso! ¡Míralo, si está hecho un mar de lágrimas! # sfx:chiflo # auto:5
-> END

=== espada ===
Espe: Una espada. De la Conquista, o de una función de colegio. Esto no corta ni una conversación.
Espe: Al bote o al almacén. Donde la suelte va él. Y donde va él, va el otro.
-> END

=== cebo_bote ===
Tiras la espada dentro del bote. Suena a campana rota. # sfx:pin_fail
Amolao: ...Chiflo. ¿Tú has oío lo que yo he oío? ¡Eso no tiene filo! ¡Eso no lo ha tenío nunca! ¡Criatura! # auto:4.5
-> END

=== bote ===
Don Amolao se mete en el bote con la rueda y to, sin mirar dónde pisa. Se le está poniendo cara de domingo. # sfx:grind
Amolao: ¿Quién te ha hecho esto a ti, prenda? ¿Quién? Ven con papá. Siéntate, Chiflo, y dale al pedal, que esto es una emergencia.
El Chiflo se sienta. Mira el cabo. Te mira a ti. Se le llenan los carrillos de aire, y no sopla.
-> END

=== bote_suelto ===
Espe: Yo también tengo un oficio, don Amolao. Yo suelto. # sfx:rush
Amolao: ¡Señora! ¡Que nos movemos! ¡Que este hombre no sabe nadar y yo estreno botines!
Madeja: ¿Adónde los lleva?
Espe: Al mar. Detrás del bicho. Anclas, arpones, barcos enteros. To romo. Tienen faena pa cuatro siglos.
{ tren == "carmen": Espe: Y quitando al bicho, son los segundos que salen de Sevilla desde aquella noche. La primera fue una señora, y con billete. | Espe: Y quitando al bicho, son los primeros que salen de Sevilla desde aquella noche. Que lo pongan en el parte. }
{ cabildo != "": Espe: ¡Chiflo! ¡De parte de Monipodio! ¡Que tu plaza sigue sin cubrir! ¡La de tu tío, no! }
Ca vez más chico, cada vez más lejos, llega un chiflo. Es la de siempre, pero alegre. # sfx:chiflo
Madeja: Así era. Así me la tocaba a mí, los jueves.
Amolao: ¡Dice que gracias! ...¡Dice que esto nos lo van a pagar! ¡Dice las dos cosas! # auto:4
{ c11_rage: Madeja: Yo quería otra cosa. ...No. Yo quería a mi madre. No es la misma cosa. | Madeja: Con Dios, no. Con el río. }
-> END

=== cebo_almacen ===
Tiras la espada dentro del almacén. Cae encima de las otras. Suena a diez mil cubiertos. # sfx:pot_smash
Amolao: ...Chiflo. Eso no ha sío una. Eso han sío muchas. ¡Eso es una epidemia! # auto:4.5
-> END

=== almacen ===
Don Amolao se para en la puerta, se quita el sombrero y se lo pone en el pecho.
Amolao: Diez mil. Diez mil, y ni una corta. Chiflo... Es lo más bonito que he visto en mi vida. Es la capilla sinfónica.
El Chiflo ya está llorando. Le ha dao una vuelta a la piedra, a ver cómo suena. # sfx:grind
Amolao: No nos esperen ustedes levantás.
-> END

=== almacen_cerrado ===
Madeja: ¡Ya avisé! # sfx:door_slam
Madeja se queda con la mano en la puerta. No le dice con Dios.
{ c11_rage: Madeja: Mi madre se llama Maryam. Mi hermana, Luna. Mis tías, Amparo y las dos Aixas. Cuando entren por la puerta, se quitan ustedes el sombrero otra vez. | Madeja: Ahí tienen techo y tienen trabajo. Es más de lo que nos dejaron a nosotras. Me parece que está bien. }
{ cabildo != "": Espe: ¡Chiflo! ¡De parte de Monipodio! ¡Que tu plaza sigue sin cubrir! ¡La de tu tío, no! }
Espe: ¿Y si acaban?
Madeja: Cuando lleguen a la última, la primera ya se ha oxidao. Lo tengo contao.
Del otro lao se oye la piedra, y un chiflo que le lleva el compás. Es la de siempre, pero alegre. # sfx:chiflo
Madeja: Así era. Así me la tocaba a mí, los jueves.
-> END

=== muelle_final ===
La lluvia afloja. El río, no. El río pasa cantando bajito, como el que se va a su casa. # shot:camGente:mirGente:54
Remedios: Ven pa acá, que estás chorreando. Siete rebecas, coge la que quieras. La de debajo es de tu abuela. Me la dejó pa un ratito. # cam:auto
{ c11_mateo: Mateo: El nío está bien. Lo digo por si alguien iba a preguntar. }
{ c11_giganta: Giganta: No sopla, y no me vuelvo pa ningún lao. No sé qué pienso. Se descansa. }
Lagarto: El Lagarto lleva un siglo con este puro. ¿Nadie tiene fuego? Con estas uñas...
La Remedios le arrima la colilla. El puro se enciende, por fin. El Lagarto tose tres veces, mu digno. # sfx:lagarto
Espe: ¿Y los faroles?
Nadie contesta. Se han vuelto tos pa la otra orilla.
-> END

=== puerta_real ===
Madeja: Han llegao. # shot:camReal:real:30
Lucero: Hemos llegado, hija mía. No hay prisa. La puerta está cerrada, y usté no sabe pasar de largo. # auto:6
Cabeza: Nos hemos entrado ya por ahí. No valía la pena. Condenamos esta puerta, por pesada. # auto:6 # shot:camReal2:@cabeza:40
Espe: ¿Esa es? ¿La trece? # shot:camCantil:@espe:34
Madeja: La Puerta Real. «Dios abrirá, rey entrará.» No tiene ojo y no tiene pestillo.
Espe: Entonces no pueden.
Madeja: Entonces te están esperando a ti.
{ arenal_toll:
- "cafe": Espe: ¿Sabes qué? Iba a decir que me tomaba un café. Y no sé a qué huele.
- "primera": Espe: No me acuerdo del primer candao que abrí. A ver si me va a hacer falta pa la última puerta.
- else: Espe: Es raro. Se me ha quitao el mosqueo. Y ahora no sé qué hacer con las manos.
}
Maese: Hija. Han parao de andar. ¿Lo oye usté? Es la hora de afinar. # sfx:organ_note
+ [Vamos pa la puerta]
    Espe: Enga. Que no se diga que hice esperar a un cliente.
+ [Un minuto más, aquí]
    Espe: Un minuto. Que en mi vida había visto llover sin que la gente saliera corriendo.
    Madeja: Un minuto. Yo te lo cuento. Son sesenta. Cuatro treces y ocho.
- Madeja le coge el hilo colorao de la muñeca y le hace otro nudo encima.
Madeja: Espe. ¿Lo de la abuela y la rebeca era una broma?
Espe: No, hija. Me parece que no.
Y al otro lao del río, una detrás de otra, los faroles fríos se vuelven pa acá. # sfx:bell_toll # shot:camReal:real:24
-> END

=== elcano ===
Dieciocho hombres descalzos, en fila, cada uno con una vela. Son las únicas luces calientes de to el muelle. # face:elcano:espe
Elcano: Vela para usted. Descalza ponga. Luego, hablar. # cam:auto
Espe: ¿Yo? Si yo vengo a abrir la cadena.
Elcano: Vuelto usted ha. Eso, o volver quiere. En la cara se ve.
Espe: ...A mí me han dao por muerta. ¿A ustedes también?
Elcano: Doscientos y pico salimos. Tres años. Dieciocho volvimos. Las misas dichas estaban, y dos viudas casadas.
Espe: ¿Y cómo se hace? Volver.
Elcano: En orden. Primero, gracias dar. Descalzo, con vela, a Santa María de la Victoria. Aquí al lado, en Triana. Después, cobrar. # codex:elcano
Espe: ¿Y si lo primero que quiero es cobrar?
Elcano: Sueldo todavía me deben. Cinco siglos hace. Vela coja, coja.
Le pone una vela en la mano. La mira, le mira los calcetines, uno de cada color, y no dice na. # flag:c11_vela:1 # shot:pies:pies:40
Elcano: Y otra cosa. Cuando de lejos vuelva, a la gente la mano no dé. Los hombros, dé. Se creen mejor. # cam:auto
-> END

=== bonifaz ===
Bonifaz: ¡Atrás, atrás todo el mundo! Esa cadena la rompí yo. Año cuarenta y ocho. Con dos naos y viento de popa.
Espe: ¿Y qué hace puesta? # cam:auto
Bonifaz: ...La volvieron a poner.
Lleva un escudo en el pecho con un barco, una torre y una cadena rota. Lo saca lustroso de tanto pasarle la manga. # shot:esc:esc:30
Bonifaz: ¡Ramón Bonifaz, de Burgos! Almirante. Allí no hay mar, ya lo sé, me lo dicen todos. # cam:auto
Espe: Yo no la quiero rompía. La quiero abierta. Pa que no se vuelva a poner sola.
Bonifaz: Abierta. ¿Y no hace ruido?
Espe: Un clic.
Bonifaz: Qué lástima. Pues mire: canta por el centro, pero cede por la punta. Donde se enrolla. Eso lo aprendí tarde, y con el barco encima. # codex:bonifaz # shot:pta:pta:44
-> END

=== mutamid ===
Por el agua que ya corre viene una barca, río arriba. Dentro, un rey sin corona, con el turbante deshecho y una hebra de grillete en el tobillo. # face:mutamid:espe
Mutamid: Señora de amarillo. ¿Esto que se mueve es mi río? # cam:auto
Espe: Desde hace un ratito.
Mutamid: Salí de aquí preso, en un barco, y la gente lloraba en las dos orillas. Escribí que aquello no se me olvidaría. Fue lo único que me dejaron llevarme. # shot:gril:gril:36
Espe: ¿Y ha vuelto usté remando? # cam:auto
Mutamid: Un rey no rema. Un rey se deja llevar, y procura que sea hacia casa. # codex:mutamid
{ barro: Espe: Me dieron un recao pa usté. Una señora en los Baños, descalza y con barro hasta las rodillas. | Mutamid: ¿No habrá visto usted a una mujer con los pies llenos de barro? Una vez se le antojó pisarlo, como las de la orilla. }
{ barro: Mutamid: ¿Está enfadada? | Espe: Lo siento. No la he visto. }
{ barro: Espe: Dice: «Ese sí». Y que no lo haga yo más largo. | Mutamid: Le hice uno de almizcle y agua de rosas. Y luego, un día, me dijo que no había sido feliz nunca. «¿Ni el día del barro?», le dije yo. Y se puso colorada. }
Mutamid: Entonces no me entretenga usted, que llego novecientos años tarde.
-> END
