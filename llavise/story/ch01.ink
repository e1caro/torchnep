// Capítulo 1 — La calor. Arriba, Barrio de Santa Cruz, las cuatro menos veinte de la noche más calurosa del año.
// Escrito en andaluz, según la guía de STORY.md, y con las manías de cada cual («Estrafalarios»).
VAR helped_encarna = false

=== call ===
# sfx:phone
Espe: Cerrajería Bravo, veinticuatro horas. Son las cuatro menos veinte, miarma, así que más vale que sea una puerta.
Voz: Una puerta que no abre. Callejón del Agua, pegao a la muralla. Se paga en mano.
Espe: Cuarenta la apertura, veinte la nocturnidá y el desplazamiento aparte. ¿Qué número?
Voz: Ya la verá usté.
Espe: «Ya la verá usté». Ojú. Treinta y un grados a las cuatro de la mañana y me toca un poeta. Recargo por poesía: diez euros.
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
Espe: Mi abuela murió en el noventa y dos, señora.
Remedios: Antié, como quien dice. Tú vas pa la muralla.
Espe: Yo voy a una puerta.
Remedios: Eso he dicho. Esa no la abras, hija.
Espe: Abrir es mi oficio. A mí me pagan pa eso.
Remedios: Pagar, alguien paga. Lo que yo no he dicho es que te paguen a ti.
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
Espe: Callejón del Agua. Muro. Más muro. «Ya la verá usté».
Espe: ...Eso es una cerradura. Hay una cerradura en la muralla del Alcázar y no hay puerta alrededor. No ni na. Cosas que no existen: una.
Madeja: No. Por favor. Si la ves, no la toques.
Espe: Eh. Eh, quilla, que estás sangrando. Eso es mucha... Estate quieta. Voy a llamar a una ambulancia.
Madeja: No va a venir. A mí no me ven. Y a ti tampoco te van a ver, si te quedas.
# sfx:flute
Espe: ¿Eso qué es? ¿Quién pasa pitando de afilador a las cuatro de la mañana?
Madeja: Los que me han hecho esto. Llegan pronto. Siempre llegan pronto.
Madeja: Esa puerta, yo na más que la sé cerrar. Lo otro no. Lo otro no lo hace nadie. Vete. Vete, por favor.
* [Forzar la cerradura]
    Espe: ¿«Lo otro»? Lo otro son cuarenta euros. Agárrate a la chaqueta y no te me mueras encima, que es de la empresa.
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
Amolao: Una cerrajera, del lao malo de un muro. ¿Lo hueles, Chiflo? Aceite tres en uno y buenas intenciones. Una clientela exquisita. # auto:5
Amolao: Dice el Chiflo: sangre fresca en el escalón. Y yo le traduzco: paciencia. Un filo vale lo que vale su última pasá. # auto:5.5 # sfx:flute
Amolao: ¡Chiquilla de las llaves! ¡Santo Oficio, brigada secreta! Presupuesto sin compromiso: na más queremos la argolla. Los deditos pueden venir con ella o no, a gusto de la clienta. Garantía de por vida. # auto:6
Amolao: Dice que aquí no están. Rara vez se equivoca: es de una perspicuidá que da fatiga. Vámonos. El muro nos las guarda. # auto:5.5 # sfx:flute
-> END

=== after ===
Espe: Se han ido.
Madeja: No se van nunca. Dan la vuelta.
Espe: ¿Y el canijo ese gordo, que no dice ni pío?
Madeja: Habla to el rato, con el chiflo. El largo se lo traduce mal aposta.
Madeja: Tengo que cerrarla. Ayúdame a levantarme.
-> END

=== shut ===
Madeja: ¡Ya avisé! # sfx:lock_shut # door:postigo:close
Madeja: Con Dios, puerta.
Espe: ...Es un muro. Era una puerta y ahora es un muro. Y eso lo has hecho tú con una llave. Tres. ¿Y encima le dices adiós?
Madeja: Se le dice siempre. Cerrar sin despedirse es de mala crianza.
Madeja: Yo cierro. Es lo único que hacemos. Mi madre cerraba, y la suya, y así hasta dos treces y media de madres. Guardamos las trece puertas que Sevilla tiró, y cuando viene el río las cerramos y damos el aviso. Llave. Aviso. La Llavisé.
Espe: Las puertas las tiraron en mil ochocientos sesenta y tantos. Que yo hice un cursillo.
Madeja: Arriba. Lo que se tira tiene que ir a alguna parte.
Madeja: Yo soy Madeja. Soy la última. Y tú le has hecho lo otro a una puerta, que es una cosa que no puede hacer nadie.
Espe: Abrir. Se dice abrir. Yo soy Espe, y abro cosas por cuarenta euros más el desplazamiento. No es ningún milagro, es un oficio.
Madeja: Po es un oficio mu peligroso, Espe. Esta noche alguien te ha llamao. Y yo no he sío.
-> END

=== gate ===
Madeja: Esa es la Puerta de la Carne. Estuvo al final de tu calle hasta los tiempos de tu tatarabuela. Ahora está aquí.
Madeja: Su llave es la única que no se llevaron. Una, de trece.
* [¿Qué hay detrás?]
    Madeja: Abajo. To lo que Sevilla ha olvidao. Los de Híspalis, los de Isbiliya, los del veintinueve, los de la Expo. Tos a la vez, y ninguno se ha enterao de que lo suyo se acabó.
* [¿Quiénes eran esos dos?]
    Madeja: Afiladores. Secretas del Santo Oficio, juramentaos pa la ocasión. No me preguntes qué oficio. Arriba lo cerrasteis. Abajo no se lo ha dicho nadie, y sigue poniendo multas.
- Madeja: Tengo que bajar antes de que amanezca. Tú vete a tu casa y olvídame. La gente lo hace. Les sale solo.
Espe: Tú no vas a ningún lao con ese boquete en el costao. Siéntate. Tengo un botiquín que na más lleva dos años caducao.
Madeja: ...¿Por qué le has hecho lo otro?
Espe: Porque lo has pedío por favor. Y deja de decir «lo otro», quilla, que parece otra cosa.
Madeja: ¿Qué otra cosa?
Espe: ...Na. Déjalo.
Madeja le coge la muñeca a Espe y le ata un hilo de lana colorá. No pregunta.
Espe: ¿Y esto?
Madeja: Pa encontrarte. No te lo quites.
-> END

=== sleep ===
Madeja: Lo siento, Espe. Me parece que te he costao algo. # auto:4.5
-> END
