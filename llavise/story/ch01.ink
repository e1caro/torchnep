// Capítulo 1 — La calor. Arriba, Barrio de Santa Cruz, las cuatro menos veinte de la noche más calurosa del año.
VAR helped_encarna = false

=== call ===
# sfx:phone
Espe: Cerrajería Bravo, veinticuatro horas. Son las cuatro menos veinte, así que más vale que sea una puerta.
Voz: Una puerta que no abre. Callejón del Agua, junto a la muralla. Se paga en mano.
Espe: ¿Qué número?
Voz: Ya la verá usted.
Espe: «Ya la verá usted». Ojú. Treinta y un grados a las cuatro de la mañana y me toca un poeta.
-> END

=== moto ===
Espe: Tú, quieta aquí. Como se te lleve otra vez la grúa, voy andando al depósito con esta calor y luego le prendo fuego.
-> END

=== neighbour ===
Encarna: ¡Espe! Espe, mi arma, gracias a Dios. Que se me ha cerrado la puerta con las llaves dentro, y el gato me mira por la ventana como si no me conociera.
Espe: Encarna. Son las cuatro de la mañana.
Encarna: Y yo estoy en bata en mitad de la calle. Ya sé yo la hora que es.
* [Abrirle la puerta]
    Espe: Dos pasadores y un padrenuestro. Aguántame la linterna.
* [Tienes un aviso]
    Espe: Tengo un aviso esperando. ...Venga. Treinta segundos. Aguántame la linterna.
- ~ helped_encarna = true
-> END

=== neighbour_done ===
Encarna: Eres una santa. Te dejo una tortilla en el poyete de la ventana.
Espe: Eso me dijiste en marzo.
Encarna: ¿Y no te la dejé?
Espe: ...Me la dejaste.
Encarna: Pues entonces. ¿Y adónde vas tú a estas horas?
Espe: Al Callejón del Agua. Junto a la muralla.
Encarna: En ese lado no hay puertas, hija. Eso es todo muro.
-> END

=== remedios ===
Remedios: ¿Tienes un cigarrito?
Espe: Tengo un euro y un dolor de cabeza.
Remedios: Me quedo con el euro. El dolor de cabeza guárdatelo, que luego te va a hacer falta. # sfx:coin
Remedios: Tú vas a la muralla.
Espe: Yo voy a una puerta.
Remedios: Eso he dicho. Esa no la abras, hija.
Espe: Abrir es mi oficio, señora. A mí me pagan por eso.
Remedios: Pagar, alguien paga. Lo que no he dicho es que te paguen a ti.
Remedios: Ea. Ya avisé. Más no me dejan.
-> END

=== tieso_asleep ===
Espe: Perdone. No quería despertarlo.
Tieso: No me ha despertado. Yo no duermo. Me estoy quieto, que sale más barato.
Tieso: Esta noche no, señorita. Mañana le haré falta. Traiga algo que no vaya a recuperar.
Espe: ...Vale. Buenas noches.
-> END

=== wall ===
Espe: Callejón del Agua. Muro. Más muro. «Ya la verá usted».
Espe: ...Eso es una cerradura. Hay una cerradura en la muralla del Alcázar y no hay puerta alrededor.
Madeja: No. Por favor. Si la ves, no la toques.
Espe: Eh. Eh, que estás sangrando. Eso es mucha... Estate quieta. Voy a llamar a una ambulancia.
Madeja: No va a venir. A mí no me ven. Y a ti tampoco te verán, si te quedas.
# sfx:flute
Espe: ¿Eso qué es? ¿Quién pasa pitando de afilador a las cuatro de la mañana?
Madeja: Los que me han hecho esto. Llegan pronto. Siempre llegan pronto.
Madeja: La puerta. A mí solo se me cierra. No se me abre. No la abre nadie. Vete. Vete, por favor.
* [Forzar la cerradura]
    Espe: Que no la abre nadie. Ya. Agárrate a mi chaqueta y no te me mueras encima, que es alquilada.
* [Las preguntas, luego]
    Espe: Luego me lo cuentas todo. Dos veces. Despacito.
- -> END

=== inside ===
Espe: Esto no está aquí. Yo he abierto todas las cerraduras de aquí a los Jardines de Murillo. Detrás de ese muro no hay ningún patio. Hay un aparcamiento.
Madeja: Para ti ya no. Fuera de la luz, corre. Ellos buscan con la luz.
-> END

=== pass ===
Amolao: Una cerrajera, del lado malo de un muro. ¿Lo hueles, Chiflo? Aceite tres en uno y buenas intenciones. # auto:5
Amolao: Dice: sangre fresca en el escalón. Yo digo: paciencia. Un filo vale lo que vale su última pasada. # auto:5.5 # sfx:flute
Amolao: ¡Chiquilla de las llaves! Solo queremos la argolla. Los dedos pueden venir con ella o no, a tu gusto. # auto:5.5
Amolao: Dice que aquí no están. Rara vez se equivoca, y nunca tiene gracia. Vamos. El muro nos las guarda. # auto:5.5 # sfx:flute
-> END

=== after ===
Espe: Se han ido.
Madeja: No se van nunca. Dan la vuelta.
Madeja: Tengo que cerrarla. Ayúdame a levantarme.
-> END

=== shut ===
Madeja: ¡Ya avisé! # sfx:lock_shut # door:postigo:close
Espe: ...Es un muro. Era una puerta y ahora es un muro. Y eso lo has hecho tú con una llave.
Madeja: Yo cierro. Es lo único que hacemos. Mi madre cerraba, y la suya. Guardamos las trece puertas que Sevilla tiró, y cuando viene el río las cerramos y damos el aviso. Llave. Aviso. La Llavisé.
Espe: Las puertas las derribaron en mil ochocientos sesenta y tantos. Hice un cursillo.
Madeja: Arriba. Lo que se tira tiene que ir a alguna parte.
Madeja: Yo soy Madeja. Soy la última. Y tú has abierto una puerta, que es una cosa que no puede hacer nadie.
Espe: Yo soy Espe. Abro cosas por cuarenta euros más el desplazamiento. No es un milagro, es un oficio.
Madeja: Pues es un oficio muy peligroso, Espe. Esta noche alguien te ha llamado. Y no he sido yo.
-> END

=== gate ===
Madeja: Esa es la Puerta de la Carne. Estuvo al final de tu calle hasta los tiempos de tu tatarabuela. Ahora está aquí.
Madeja: Su llave es la única que no se llevaron. Una, de trece.
* [¿Qué hay detrás?]
    Madeja: Abajo. Todo lo que Sevilla ha olvidado.
* [¿Quiénes eran esos dos?]
    Madeja: Afiladores. Juramentados del Santo Oficio, para la ocasión. No me preguntes qué oficio. Arriba lo cerrasteis. Abajo no se lo ha dicho nadie.
- Madeja: Tengo que bajar antes de que amanezca. Tú vete a tu casa y olvídame. La gente lo hace. Les sale solo.
Espe: Tú no vas a ningún lado con ese boquete en el costado. Siéntate. Tengo un botiquín que solo lleva dos años caducado.
Madeja: ...¿Por qué la has abierto?
Espe: Porque lo has pedido por favor.
-> END

=== sleep ===
Madeja: Lo siento, Espe. Me parece que te he costado algo. # auto:4.5
-> END
