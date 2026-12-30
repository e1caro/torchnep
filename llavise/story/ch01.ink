// Capítulo 1 — La calor. Arriba, Barrio de Santa Cruz, las cuatro menos veinte de la noche más calurosa del año.
// Escrito en andaluz, según la guía de STORY.md, y con las manías de cada cual («Estrafalarios»).
VAR helped_encarna = false

=== call ===
# sfx:phone
Espe: Cerrajería Bravo, veinticuatro horas. Son las cuatro menos veinte, miarma, así que más vale que sea una puerta.
Voz: Alabao sea Dios. Contesta una.
Espe: Contesta una, sí, señor. ¿Qué le pasa a la puerta?
Voz: Que no abre. Callejón del Agua, pegao a la muralla. Se paga en mano.
Espe: Cuarenta la apertura, veinte la nocturnidá y el desplazamiento aparte. ¿Qué número?
Voz: Número no le veo, hija. Usté vaya, que ella está sonando.
Espe: «Está sonando». Ojú. Treinta y un graos a las cuatro de la mañana y me toca un poeta. Recargo por poesía: diez euros.
-> END

=== moto ===
Espe: Tú, quietecita aquí, bonita. Como se te lleve otra vez la grúa, voy andando al depósito con esta calor y luego te meto fuego.
Espe: ...Es broma. No te me pongas así, que luego no arrancas.
-> END

=== neighbour ===
Encarna: ¡Espe! Espe, miarma, gracias a Dios. Que he sacao la silla pa tomar el fresco, porque dentro no se puede estar, y se me ha cerrao la puerta con las llaves dentro. Y el gato mirándome por la ventana como si no me conociera de na.
Espe: Encarna. Que son las cuatro de la mañana.
Encarna: Y yo estoy en bata y con los rulos en mitá de la calle. Ya sé yo la hora que es, hija.
* [Abrirle la puerta]
    Espe: A ver, bonita, que no te hago na... Se lo digo a la cerradura, Encarna. Dos pasadores y un padrenuestro. Aguántame la linterna.
* [Tienes un aviso]
    Espe: Tengo un aviso esperando. ...Enga. Treinta segundos, y me aguantas la linterna. Tranquila, bonita. A ti no, Encarna. A la cerradura.
- ~ helped_encarna = true
-> END

=== neighbour_done ===
Encarna: Eres una santa, quilla. ¿Qué te debo?
Espe: Cuarenta más la nocturnidá. A ti, una tortilla.
Encarna: Te la dejo en el poyete de la ventana.
Espe: Eso me dijiste en marzo.
Encarna: ¿Y no te la dejé?
Espe: ...Me la dejaste.
Encarna: Po entonces. ¿Y tú adónde vas a estas horas?
Espe: Al Callejón del Agua. Pegao a la muralla.
Encarna: Por ese lao no hay puertas, hija. Eso es to muro. Te lo digo yo, que llevo cuarenta veranos sentá en esta puerta y me sé hasta los ladrillos.
-> END

=== remedios ===
Remedios: ¿Tienes fuego, miarma? ¿O un cigarrito? Un Ideales, si puede ser.
Espe: De esos ya no hay, señora. Tengo un euro y un dolor de cabeza.
Remedios: Pal dolor de cabeza, una rodaja de papa en cada sien y un pañuelo bien apretao. Y el euro me lo quedo yo. # sfx:coin
Remedios: Tú eres la nieta de la Esperanza. La misma barbilla. Tu abuela tampoco hacía caso.
Espe: Mi abuela murió en el dos mil seis, señora.
Remedios: Antié, como quien dice. Tú vas pa la muralla.
Espe: Yo voy a una puerta.
Remedios: Eso he dicho. Esa no la abras, hija.
Espe: Abrir es mi oficio. A mí me pagan pa eso.
Remedios: Pagar, alguien paga. Lo que yo no he dicho es que sea el cliente.
Remedios: Ea. Ya avisé. Más no me dejan.
-> END

=== tieso_asleep ===
Espe: Perdone usté. No lo quería despertar.
Tieso: Con la venia. No me ha despertao. Yo no duermo: me estoy quieto, que sale más barato.
Tieso: Esta noche no hay trato, señorita. Mañana le voy a hacer falta. Tráigase algo que no vaya a recuperar.
Espe: ¿Mañana? ¿Falta pa qué?
Tieso: Tenga. Por la molestia. # sfx:coin
Espe: ...Esto es una perra gorda. Esto dejó de valer antes de que naciera mi abuelo.
Tieso: Y no ha perdío na. Guárdela. Y no me dé las gracias, que me descompongo.
-> END

=== wall ===
Una chiquilla descalza, tirá en el suelo, con un ojo pegao al pie de la muralla y un puñao de llaves en la mano.
Espe: Buenas noches. ¿Tú eres la de la puerta que no abre?
Madeja: Yo soy la que la ha cerrao. Salí un momento, porque la muralla estaba hablando sola. Y cerré. Se cierra siempre.
Espe: Con las llaves dentro.
Madeja: Con las llaves aquí. Cuatrocientas once. Cierran toas.
Espe: ...¿Y qué puerta, miarma? Si esto es to muro.
Espe: Uy. Eso es una cerradura. Hay una cerradura en la muralla del Alcázar y no hay puerta alrededor. No ni na. Cosas que no existen: una.
Madeja: La ves. No la tenías que ver.
# sfx:flute
Espe: ¿Eso qué es? ¿Quién pasa pitando de afilador a las cuatro de la mañana?
Madeja: Dos que trabajan de noche. Si me cogen de este lao, me apuntan. Y si te cogen a ti haciéndole a una puerta... lo otro, te apuntan a ti, que es peor.
Espe: ¿Que me apuntan adónde?
Madeja: Vete. Yo na más que sé cerrarla. Lo otro no lo hace nadie.
* [Lo otro son cuarenta euros]
    Espe: Lo otro se llama abrir, y son cuarenta euros más la nocturnidá. Quita el ojo de ahí, que te lo vas a dejar.
* [Las preguntas, luego]
    Espe: Luego me lo cuentas to. Dos veces. Despacito. Enga, bonita, que no te hago na... A ti no, quilla. A la cerradura.
- -> END

=== inside ===
Espe: Esto no está aquí. Yo he abierto toas las cerraduras de aquí a los Jardines de Murillo. Detrás de ese muro no hay ningún patio. Hay un aparcamiento. Dos.
Madeja: ¿Dos qué?
Espe: Cosas que no existen. Llevo la cuenta.
Madeja: ¿Y hasta cuánto sabes contar? Fuera de la luz, corre. Ellos buscan con la luz.
-> END

=== pass ===
Amolao: Párate, Chiflo. ¿Tú has oído eso? Una cerradura que ha dicho que sí. Treinta años llevaba yo sin escuchar a ninguna. # auto:5.5
Amolao: Dice el Chiflo: aceite tres en uno, recién echao. Y yo le traduzco: propina. Una que abre, Chiflo. ¿Tú sabes a cómo pagan una que abre? # auto:6 # sfx:flute
Amolao: ¡Señorita! ¡Salga usté, si es tan amable, que na más es pa apuntarle el nombre! ¡Colaboración ciudadana! ¡Se afilan también tijeras! # auto:6
Amolao: Dice que no están. Ni falta que hace, Chiflo: a la vuelta hay una moto celeste que pone «Bravo, cerrajería», y el teléfono. Es de una perspicuidá que da fatiga. Vámonos a dar el parte. # auto:6 # sfx:flute
-> END

=== after ===
Espe: Se han ido.
Madeja: Se han ido a contarlo. Es lo que hacen. Antes afilaban.
Espe: ¿A contarlo a quién? ¿Qué he hecho yo?
Madeja: Lo otro.
Espe: ¿Y el canijo ese gordo, que no dice ni pío?
Madeja: Habla to el rato, con el chiflo. El largo se lo traduce mal aposta.
Madeja: Tengo que cerrarla. Dame la mano, que se me ha dormío una pierna. Llevo desde las doce con el ojo en el suelo.
-> END

=== shut ===
Madeja: ¡Ya avisé! # sfx:lock_shut # door:postigo:close
Madeja: Con Dios, puerta.
Espe: ...Es un muro. Era una puerta y ahora es un muro. Y eso lo has hecho tú con una llave. Tres. ¿Y encima le dices adiós?
Madeja: Se le dice siempre. Cerrar sin despedirse es de mala crianza.
Madeja: Yo cierro. Es lo único que hacemos en mi casa. Mi madre cerraba, y la suya, y así hasta dos treces y media de madres. Las trece puertas de la muralla. Cuando viene el río, las cerramos y damos el aviso. Llave. Aviso. La Llavisé.
Espe: Las puertas las tiraron en mil ochocientos sesenta y tantos. Que yo hice un cursillo.
Madeja: Arriba. Lo que se tira tiene que ir a alguna parte.
Madeja: Yo soy Madeja. Soy la que queda. Y tú le has hecho lo otro a una puerta, que eso allí de donde yo vengo no lo hace nadie. Lo hacen ellas solas, por la mañana. Cuando había mañana.
Espe: Abrir. Se dice abrir. Yo soy Espe, y abro cosas por cuarenta euros más el desplazamiento. No es ningún milagro, es un oficio.
Espe: Y hablando de oficio. Sesenta y dos con cincuenta. ¿Lo pagas tú o el señor que me llamó?
Madeja: ¿Qué señor?
Espe: El del teléfono. Uno mayor, mu educao.
Madeja: Yo no he llamao a nadie, Espe. Yo no sé lo que es un teléfono.
-> END

=== gate ===
Madeja: Esa es la Puerta de la Carne. Estuvo al final de tu calle hasta los tiempos de tu tatarabuela. Ahora está aquí.
Madeja: Su llave es la única que me queda. Una, de trece.
* [¿Qué hay detrás?]
    Madeja: Abajo. To lo que Sevilla da por perdío. Los de Híspalis, los de Isbiliya, los del veintinueve, los de la Expo. Tos a la vez, y ninguno se ha enterao de que lo suyo se acabó.
* [¿Quiénes eran esos dos?]
    Madeja: Afiladores. Ya no afila nadie, así que viven de contar lo que oyen. Se lo cuentan al Santo Oficio. Arriba lo cerraron ustedes. Abajo sigue poniendo multas.
- Madeja: Tengo que bajar antes de que se haga de día. Y ese postigo no se puede volver a usar, que ya lo han oído.
Espe: ¿Y a mí quién me paga?
Madeja: ¿Cuánto se debe?
Espe: Sesenta y dos con cincuenta. ...Mira, da igual. Siéntate, que tienes un siete en el abrigo de aquí a Coria.
Madeja: Me lo pillé con la puerta. Al cerrar.
Espe: Quilla, tú con las puertas...
Madeja: ¿Qué te dijo el señor? El que te llamó.
Espe: Que se pagaba en mano.
Madeja se lo piensa. Le coge la mano a Espe y le ata a la muñeca un hilo de lana colorá.
Espe: ¿Y esto?
Madeja: A cuenta. No te lo quites, que si no luego no sé a quién le debo.
-> END

=== sleep ===
Madeja: Lo siento, Espe. Me parece que te va a salir más caro a ti que a mí. # auto:4.5
-> END
