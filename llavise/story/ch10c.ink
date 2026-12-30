// Capítulo 10c — Plaza de Armas. Una estación con todo cancelado, un billete para una cosa sola y un tren que sube a medianoche.
// Escrito en andaluz, según la guía de STORY.md. Las variables se guardan solas en el juego.
// tren: "carta" (la del Lagarto) | "aviso" (a la madre de Madeja) | "carmen" (se lo queda ella) | "" (no se ha llegado aquí).
VAR tren = ""
VAR mercy_ortiz = false
VAR wish = ""
VAR lucero_offer = ""
VAR trato_con_medida = false

=== llegada ===
Una nave de hierro y ladrillo, grande como media catedral. Huele a carbón, a naranjas y a gente que lleva mucho rato sentá en su maleta. # sfx:gate_slam
Espe: ¡La estación de Córdoba! Mi abuela me contaba los trenes. La cerraron en el noventa, antes de nacer yo.
Madeja: Y nos llegó aquí esa misma noche. Con los relojes puestos. # codex:estacion
Espe: Yo aquí me compré unas zapatillas. La hicieron centro comercial.
Madeja: ¿Y adónde iban las zapatillas?
Espe: ...A ningún lao, hija. Por eso lo digo.
-> END

=== tablon ===
Un tablón de letras negras, de las que dan la vuelta. Están toas quietas. # shot:camTablon:tablon:40
«Córdoba. Mañana. CANCELADO. Madrid. Mañana. CANCELADO. Londres. Mañana. CANCELADO».
Espe: Londres. La que es mu húmeda.
Madeja: Esa. Toas las ciudades han perdío a alguien. Antes venían los de unas a ver a los de otras. Mi abuelo tuvo un huésped de Venecia, que no se secaba nunca.
La última letra de la última fila da media vuelta. Y luego, las demás. # sfx:pin_tick
«ARRIBA. Vía única. Medianoche. SERVICIO OFICIAL». # wait:0.8
Espe: Ese no pone «mañana».
Madeja: Es el único que pone la hora.
-> END

=== ventanilla1 ===
Tres ventanillas. En la uno hay un señor con visera, manguitos y un sello en ca mano. # face:taquillero:espe
Taquillero: Información.
Espe: Buenas noches. ¿Sale algún tren?
Taquillero: Eso es pregunta. Yo doy información. Pa preguntar, con billete. Ventanilla dos. # sfx:lock_shut
-> END

=== ventanilla2 ===
Se oye correr a alguien por detrás de la paré. En la dos se sienta un señor con visera, manguitos y la respiración cortá. # face:taquillero:espe
Taquillero: Billetes.
Espe: ¿Usté no es el de la uno?
Taquillero: Ese es un compañero. Mu trabajador. ¿Destino?
Espe: Depende. ¿Cuál sale?
Taquillero: Señora, el destino lo tiene que traer usté informao. Ventanilla uno. O si no está conforme, la tres. # sfx:lock_shut
-> END

=== ventanilla3 ===
Taquillero: Re... reclamaciones. # face:taquillero:espe
Espe: Siéntese, hombre, que le va a dar algo. ¿Lleva usté así mucho rato?
Taquillero: Desde que ascendieron al de la dos.
En la cola de la tres hay un caballero con frac y guantes amarillos. No tiene a nadie delante. Aun así, espera. # face:larra:espe
Larra: No se canse. Ahora le dirá que vuelva usted mañana.
Taquillero: Vuelva usté mañana.
Larra: Es mío. Lo escribí yo, contra ellos. Era una burla. Lo han puesto en un marco y lo aplican. # codex:larra
Espe: Aquí mañana no llega.
Larra: Lo he observado. Es la primera oficina de España que cumple lo que promete.
-> END

=== cerrado ===
Al final del pasillo queda una cuarta ventanilla. Tiene la persiana echá, polvo de un siglo y un cartel: CERRADO.
Espe: ¿Y esta?
Larra: Esa es donde lo arreglan todo. Está cerrada, naturalmente.
Espe: A mí me ponen un cartel así y yo leo mi tarjeta.
-> END

=== cerrado_abre ===
Dentro hay una silla, un taco de billetes y el sello bueno. Espe se sienta. Le pilla la altura. # sfx:lock_open
Se oye correr a alguien por detrás de la paré. Llega. Ve la silla ocupá. Se queda mirando la persiana, por el lao de fuera. # face:taquillero:espe
Taquillero: ...Buenas noches. # wait:0.6
Espe: Buenas noches. Dígame.
Taquillero: ¿Yo? Yo quería... Bueno. Yo eché una solicitud. Pa un día libre. En mil novecientos veintinueve.
Espe: Concedío. # sfx:crate
Se quita la visera. Se mira los sellos, uno en ca mano. Los deja en el mostrador, mu juntos, como un par de zapatos.
Larra: Quince minutos, y la han atendido. A usted y a un funcionario. No me lo va a publicar nadie.
Espe: ¿Y usté qué venía a reclamar?
Larra: ...No lo recuerdo. Le había tomado afecto a la cola.
Espe: Po vuelva usté cuando quiera.
Larra se quita un guante, despacio. Saca un lápiz. Lo apunta. # wait:0.6
Espe arranca un billete y lo sella ella misma. «Vale por un viaje. Una persona o una cosa». Uno. No había más hojas en blanco. # sfx:crate # give:billete
-> END

=== becquer1 ===
Un hombre de capa y bigote, en la mesa del fondo, con la maleta entre los pies. Se tapa los oídos antes de que nadie abra la boca. # face:becquer:espe
Bécquer: Si viene usté a recitármela, por lo que más quiera, no.
Espe: Yo venía a por una servilleta.
Bécquer: Ay. Siéntese. Siéntese el tiempo que quiera. # codex:becquer
Bécquer: Llegué en el último que entró. Santa Inés está a un cuarto de hora andando, y aquí sigo. Escribí de un organista de allí, un ciego. Un hombre bueno. Y me da miedo ir, no sea que me lo haya inventao.
Espe: ¿Maese Pérez?
Bécquer: ...¿Usté lo ha leío?
Espe: Yo le he arreglao los tubos. Está tocando.
No dice na. Pone la mano plana en la mesa, como quien busca si tiembla. # wait:1
{ wish == "truth": Espe: Y me debe sesenta y dos con cincuenta. | Espe: Dice que lo suyo es un constipao. }
{ wish == "truth": Bécquer: Entonces existe. A mí un personaje no me ha dejao nunca una deuda. | Bécquer: Un constipao. No lo desmienta usté, por lo que más quiera. Que me costó mucho que no se enterara. }
-> END

=== golondrinas ===
Un viajante se levanta con la copa en la mano. Se conoce que la lleva preparando un rato.
Viajante: «Volverán las oscuras golondrinas...»
Bécquer: Que no.
Viajante: «...en tu balcón sus nidos a colgar...»
Bécquer: Que no vuelven. Que lo digo al final. Tres veces lo digo, y no llega nadie.
Madeja: ¿Quién no vuelve? # face:madeja:becquer
Bécquer: Las que se aprendieron nuestros nombres, niña. Esas... # wait:0.6
Le ve la cara. Se calla. Mira el dobladillo, las llaves, los pies descalzos.
Bécquer: Eso es una poesía. Yo aquel día estaba de mu mal humor.
Madeja: ¿Y las de verdá?
Bécquer: A las de verdá se les deja el balcón abierto. Y se les manda recao de cuál es.
-> END

=== figaro1 ===
Un barbero de chaleco a rayas afeita a un perchero. Le está quedando perfecto. # face:figaro:espe
Fígaro: ¡Fígaro aquí! ¡Fígaro allá! ¡El barbero de Sevilla, señora mía, pa servirla, rasurarla y casarla!
Espe: ¿Usté es de aquí?
Fígaro: ¡De toa la vida! ¡Desde París!
Espe: Po dígame por dónde se va a la calle Sierpes.
Fígaro: ¡A la izquierda! ...A la derecha. Según el acto.
Madeja: Este hombre no ha salío de esta puerta.
La navaja se para a medio perchero. Baja la voz. Sin cantarla es mu chiquitita.
Fígaro: Me hicieron en París, me pusieron música en Viena y en Roma, y a mí nadie me sacó del decorao. Señora. ¿Es bonita? # codex:figaro
Espe: ¿Quién?
Fígaro: Sevilla.
Espe: ...Ve por la sombra. Y no preguntes por las calles, que te mandan mal. Tú ve.
-> END

=== jorgito ===
Un inglés de dos metros, con el pelo blanco y una cartera de libros, le corta el paso a un farol. Al revés no se había visto nunca. # face:borrow:familiar
Borrow: ¡Buena noche! ¿Es usted el Santo Oficio? ¿El auténtico?
Familiar: Circule, caballero.
Borrow: ¡No circulo! ¡Yo vendo el Testamento! ¡Sin notas! ¡Sin licencia! ¡Es muy ilegal!
Familiar: Que circule usté, haga el favor.
El familiar se va por la otra acera. El inglés se queda con las muñecas juntas, ofreciéndolas. # face:borrow:espe
Borrow: En Madrid me metieron en la cárcel. Pero era un jefe político. Muy corriente. Yo he venido desde Norfolk para que me persiga el original.
Espe: Yo llevo toa la noche haciéndolo gratis. ¿Quiere usté que le enseñe?
Borrow: ¿Usted es perseguida? ¡Oh! ¡Es la chipén! ¡Déjeme estrecharle la mano! # codex:borrow
Espe: A usté lo que le falta es una chaqueta amarilla.
-> END

=== carmen1 ===
Una mujer con mantón y sin abanico, y un francés mu bien peinao. Entre los dos hay tres cafés fríos. # face:carmen:espe
Carmen: Siéntese, si quiere. Le he hecho una pregunta a este señor, y va por el tercero.
Mérimée: Es que, madame, yo se lo explico. El final lo pedía.
Carmen: El final lo pidió usted. Yo pedí un café.
Espe: ¿Qué le ha preguntao?
Carmen: Por qué me mata. En su libro, en un barranco. En la ópera, a la puerta de la plaza, que cabe más gente. Yo le dije a un hombre que no. Primero con buenas palabras. Y él escribió que era el destino.
Mérimée: Es una figura, madame. El destino.
Carmen: Era una navaja. # wait:1
Mérimée mira la taza. No encuentra na dentro. # codex:carmen
Madeja: En mi casa, cuando una dice que no, se cierra la puerta. Y se avisa a tol barrio.
Carmen: ¿Y la abren después?
Madeja: Cuando ella quiere.
Carmen: Mire. Eso lo podía haber puesto. # face:carmen:merimee
Mérimée: ...Sí. Eso no lo pensé.
-> END

=== vapor ===
Madeja: Los faroles no ven a través del vapor. Las máquinas soplan por turno. Una, dos, y la del fondo. # auto:4.5
Espe: O sea, que hay que cruzar cuando no se ve na. Como la Ronda un lunes. # auto:3.5
-> END

=== vapor_visto ===
{ shuffle:
- Familiar: ¡En el andén dos! ¡Una chaqueta! ...¡No! ¡Una nube! ¡Una nube con chaqueta! # auto:3.4
- Familiar: ¡Alto! ¡Billete! ¡Y cédula! ¡Y salga usté de esa nube! # auto:3
}
-> END

=== enclavamiento ===
Arriba, en la garita, un hombre de gorra colorá le pasa un trapo a doce palancas. A una le está sacando brillo con el aliento. # face:jefe:espe
Jefe: ¡Viajeros al tren! # wait:0.6
Jefe: Perdone. Lo digo de vez en cuando, pa que no se me olvide el tono.
Espe: ¿Usté es el jefe de estación?
Jefe: Y me jubilaron con la estación puesta. Una estación sin trenes sigue siendo una estación. Pero un jefe sin estación es un señor con gorra.
Espe: Hay uno abajo echando humo.
Jefe: El correo. Cargao, con agua y con presión. Pero tengo toas las señales en rojo, por orden. Y aquí no se mueve una palanca hasta que no están bien las otras. Es pa que no se choque nadie.
Espe se agacha. Mira por debajo. Se le pone cara de domingo.
Espe: Doce pasadores. Con barandilla. ...Madeja, que esto es una cerradura. ¡Que estamos dentro!
Jefe: Si sale un tren, me abren expediente.
Espe: ¿Y eso es malo?
Jefe: ¿Malo? ¡Un papel con mi nombre! ¡Desde el noventa no me escribe nadie! Déle, señora. Déle.
-> END

=== encl_mal ===
{ shuffle:
- Jefe: Esa no baja, que está la cuatro de guardia. Antes, la cuatro. Con cariño, que chilla. # auto:3.6
- Jefe: Mire usté la vía, no la palanca. Si dos trenes se dan un beso, es que no. # auto:3.4
}
-> END

=== encl_bien ===
La última palanca baja sola. Fuera, al final de los raíles, una luz colorá se lo piensa. Y se pone verde. # sfx:lock_open # shot:camSenal:senal:36
Jefe: ...Verde. # wait:0.8
Jefe: Niña, dame la bandera. Esa no, la de los domingos.
-> END

=== correo ===
El correo tiembla en la vía tres. En el vagón de la saca hay un hueco. Uno. # sfx:rush
Espe: Un billete. Una persona o una cosa. # face:espe:correo
Madeja: ¿Y tú?
Espe mira el escalón. Está a la altura justa. # wait:0.6
Espe: En Madrí a mí no me ha llorao nadie. Me bajo, y viva. Viva en Madrí y muerta en Sevilla. ...Con lo que vale allí un café. Quita.
Jefe: Señora, que se me pasa el verde. ¿Quién sube?
* [La carta del Lagarto]
    ~ tren = "carta"
    Espe: Esto. Pa el Sultán de Egipto.{trato_con_medida: Con acuse de recibo.}
    El jefe la pesa en la mano. Es una hoja doblá, con una lágrima seca. # sfx:page
    Jefe: ¿Qué lleva?
    Espe: Una palabra. «No».
    Jefe: Pesa lo suyo. ¿Y el remite?
    Espe: Un cocodrilo.
    Jefe: ¿Con turbante? Ese viene aquí tos los años. Saca billete, se sienta en su maleta, y cuando llaman a los viajeros se va. Dice que se ha dejao el gas.
    Espe: Po esta vez ya está dentro.
* [Un aviso pa la madre de Madeja]
    ~ tren = "aviso"
    Espe: Un aviso. Pa una señora que se fue por la Macarena. Madeja. Díctale.
    Jefe: Se cobra por palabras. Sea usté breve.
    Madeja se lo piensa. Mueve los labios. Quita una. Quita otra. # wait:1
    Madeja: «Ya avisé. Puerta Real».
    Jefe: ¿Y la firma?
    Madeja: No hace falta. Eso en el mundo lo dice una familia na más.
    Jefe: ¿A qué estación?
    Madeja: No lo sé.
    El jefe levanta el lápiz. Mira a la niña, mira el papel. Escribe algo y se lo enseña a Espe. Pone: «A todas». # sfx:page
* [Que suba Carmen]
    ~ tren = "carmen"
    Carmen está en el andén, con el mantón cruzao y sin equipaje. No lo ha pedío. Se le nota.
    Espe: Tenga. Vale por un viaje.
    Carmen: ¿Adónde?
    Espe: No lo pone.
    Carmen se lee el billete por las dos caras. Es la primera vez que le dan un papel que no trae el final. # wait:0.8
    Mérimée: ¡Madame! ¿Y yo qué pongo?
    Carmen: Que me fui. # sfx:door_slam
    Mérimée se sienta en un banco. Saca la pluma. Tacha. Tacha. Tacha.
- -> END

=== sale ===
Jefe: ¡Viajeros al tren!
Esta vez no es pa no olvidar el tono. Se le va la voz a la mitá, y la segunda mitá la pone la máquina. # sfx:whistle
Los que esperaban en las maletas se ponen de pie. No hay sitio pa ellos. Se quitan el sombrero. # shot:camAnden:correo:50
Taquillero: ...¡Ha salío! ¡Ha salío uno! ¡Y yo de día libre!
Larra: Con retraso. No perdamos las formas.
-> END

=== archivo ===
Vía única. Una máquina negra, sin número, con un farol frío en la frente. Van cargando cajones, tos iguales. ARCHIVO. # shot:camUnica:archivo:40
Madeja: Se están llevando el Registro.
Espe: Se lo suben. Pa seguir apuntando. A ver qué más. «Faroles, catorce mil». «Cinta, mil kilómetros». «Sellos». «Cédulas en blanco, seiscientas ochenta mil».
Madeja: ¿Eso es mucho?
Espe no contesta. Pone la mano en la tapa, como si estuviera caliente. # wait:1
Madeja: ¿Espe?
Espe: Eso es el padrón. Una por cada uno que está ahora mismo durmiendo ahí arriba. Las traen contás.
Hay un cajón más chico, atao con guita. «Letra B. Pendiente de firma».
Espe: Y a mí me traen aparte. Qué detalle.
{ lucero_offer == "stalled": Espe: Yo le dije que me lo estaba pensando. Han reservao asiento. }
-> END

=== ortiz_anden ===
Hay alguien sentao encima de la letra B. Se ha quitao un zapato. # face:ortiz:espe
{ mercy_ortiz: Ortiz: Buenas noches, señora. No me levanto, que estoy vigilando esta caja y si me levanto la veo a usté. | Ortiz: ¡Alto al Santo Oficio! ...Más bajo, Ortiz, que viene Benítez y luego hay que correr. }
Espe: ¿Usté sube?
Ortiz: Me han dao asiento. De ventanilla. Y yo digo: ¿pa ver qué? A mí Arriba no se me ha perdío na. Yo tengo aquí mi silla, mis pipas y mi mañana.
Espe: Po no suba.
Ortiz: Eso no viene en ningún formulario. Lo he mirao.
{ mercy_ortiz:
    Se pone el zapato. Se levanta. Se pone de espaldas, y estira el farol pal otro lao to lo que le da el brazo.
    Ortiz: Voy a contar cajones. En voz alta. Hasta el veinte, que es hasta donde me gusta.
- else:
    Ortiz: Dígame una cosa, y no la he visto. ¿Arriba hay bancos? De sentarse.
    Espe: Los están quitando.
    Ortiz: ...Pase usté. Pase, que me ha dao el viaje.
}
-> END

=== medianoche ===
Megafonía: Señores viajeros. El servicio con destino Arriba efectuará su salida a medianoche, cuando se abra la puerta. Disculpen las molestias. # sfx:bell
El reloj grande marca las doce menos cuarto. Lo ha marcao siempre. Debajo, tol mundo se mira la muñeca.
Madeja: «Cuando se abra». Lo tienen to cargao menos eso.
Espe: Les falta el cerrajero. Que soy yo. En la vida me ha esperao un tren.
Bécquer pasa a su lao, con la maleta en la mano. Se para. Escucha. # face:becquer:espe
Bécquer: ¿Eso es él?
Mu lejos, por debajo de las vías, una nota. Y otra. # music:organo # sfx:organ_note
Espe: Ese es. Tire usté por donde suene.
Bécquer: No me diga la calle. Déjeme que llegue así.
Se le van las primeras tres pisás a compás. Al salir por la puerta, ni se acuerda de taparse los oídos. # wait:0.8
Jefe: Los raíles acaban en el muelle, señora. Cuando huela a arena, ya no hay más estación. ¡Vayan con Dios! ¡Viajeros al tren! # auto:4
-> END

=== via ===
Madeja: «A ningún lao, hija». ...Ah. Las zapatillas. # auto:3.6
Espe: Ese ni era un chiste, Madeja. # auto:2.4
Madeja: Po es de los buenos. # auto:2.2
-> END
