// Capítulo 5 — Los Baños. El agua lo cuenta to, dos afiladores escuchan y una vieja vio la noche de los faroles.
// named_lucero: true = Espe dice el nombre de fray Lucero en voz alta en casa de la Vieja; false = se lo calla, que el agua repite.
// Escrito en andaluz, según la guía de STORY.md.
VAR trust_lucero = 0
VAR cedula = true
VAR named_lucero = false
VAR vieja_pregunta = ""
VAR barro = false

=== llegada ===
# sfx:door_slam
Madeja: Con Dios, puerta.
Espe: Ojú, qué fresquito. Yo aquí me empadrono.
Madeja: Habla bajo. Son los Baños de Doña María. El agua lo repite to.
Espe: ¿Los del Alcázar? Esos los tengo yo vistos. Una bóveda, un estanque y cuarenta guiris haciendo cola.
Madeja: Eso es arriba, que se acaban. Aquí abajo no se acaban.
Espe: Cosas que no existen, número doce: el sótano del sótano. ¿Y la vieja esa vive aquí? Po tendrá los huesos como pa escurrirlos.
Madeja: Mi madre le traía aceite pal candil, una vez al año. A mí no me dejó venir nunca. Decía que a esa mujer se le debe la verdá, y que la verdá gasta mucho aceite.
{ trust_lucero == 2: Espe: Bueno. Una cédula, un recao de una calavera y catorce pagas que no he dicho que sí. Peores jueves he tenío. | Espe: Bueno. Un papel que dice que estoy muerta y un recao de una calavera. Peores avisos he cogío yo. Pocos. }
-> END

=== paqui ===
Paqui: ¡Quilla! Pisa por lo seco, que estas hombreras son del ochenta y seis y encogen. ¿Tiene usté el resguardo?
Espe: Paqui, que soy yo. ¿Esto también se ha perdío aquí?
Paqui: Miarma, aquí se han perdío anillos, dentaduras y un infante de Castilla. To lo que se cae al agua llega. Llega tarde y mojao, pero llega.
Espe: Lleva usté las gafas en la frente. Tres pares.
Paqui: ¡Esas no son! Y tú quédate quieta, que te etiqueto. Una cosita te digo, y es de balde: ahí dentro hay dos con una rueda que han pasao por mi puesto y no han preguntao por na. Al que dice que no ha perdío na, yo le tengo miedo.
-> END

=== cartel ===
SE BUSCA. Por apertura sin licencia. La del dibujo lleva una chaqueta amarilla y cara de pan.
Espe: Esta no soy yo. Esta es mi prima la de Dos Hermanas.
Madeja: En el Jueves te sacaron peor. Van aprendiendo.
-> END

=== cinta ===
Cinta blanca, de pared a agua: SANTO OFICIO · NO PASAR. Está seca de vieja, y nadie la ha cortao.
Madeja: Es aquí. La pusieron pa que no subiera nadie a preguntar.
Espe: ¿Y ha subío alguien?
Madeja: Nosotras.
-> END

=== cola ===
Un romano con su toga, un flotador al hombro y cara de llevar mucho rato. Detrás, una señora de la Exposición del veintinueve, con su cartilla de baños.
Cayo: La cola empieza en mí. Llevo aquí desde Trajano.
Blanca: Este señor se cree que por llevar una sábana tiene preferencia. Yo tengo número. Me lo ha sellao un familiar.
Cayo: Y yo tengo el seis, señora. En números de los míos, que se ven mejor. El otro día grité «¡Agua!» porque venían los faroles, y se metió to el mundo en la piscina.
Espe: ¿Y a qué hora abren?
Blanca: Mañana, a las nueve.
Espe: ...Ojú. Aquí, mañana.
Cayo: Usté póngase detrás y no pregunte, que así empezó el de los pantalones de campana. Entró a tocar el pito y no ha salío. Y el del cuello duro, igual.
-> END

=== leccion ===
Madeja: Espérate. Antes de meter el pie. # shot:h1cam:h1look:50
Madeja: Por en medio se llega antes. Pero el agua suena, y aquí un chapoteo se oye en tres salas.
Espe: ¿Y por el filo?
Madeja: Por el filo no te oye nadie, si vas despacio. Por un lao está hundío. Por el otro hay cántaros, y un cántaro roto es una campana.
Espe: O sea: corto y con bulla, o largo y calladita. Como las bodas de mi familia. # sfx:key_jingle
Madeja: Y agárrate las ganzúas con la mano. Suenas como una mula cargá de cobre.
Espe: Habló la del abrigo con cascabeles.
-> END

=== contesta ===
Espe: ...¿Eso ha sío el eco? # auto:2.5
Madeja: El eco no afina. Te ha contestao. # auto:3
-> END

=== calladitas ===
Madeja: Ni una gota. Mi madre no lo hacía mejor. # auto:3
Espe: Años de entrar en casas a las tantas, miarma. Con permiso del dueño. Casi siempre. # auto:4
-> END

=== alto ===
Madeja: Quieta. # sfx:flute # shot:rS:rE:44
Espe: No me digas que son ellos.
Madeja: Vienen de levante. Al agua no te acerques. No corras. Y ni respires, si puedes.
-> END

=== amolaos ===
Amolao: ¡Pasen y oigan, señoras y señores! ¡Agüita clara, silencio de primera calidá, y ni un alma en to el recinto! # auto:5
Amolao: Dice mi socio que tiene hambre. # sfx:flute # auto:3
Amolao: ...Que no, hijo, que ya te he entendío: que hay un alma, y lo menos dos. ¡Este niño tiene un oído que es una patología! # sfx:flute # auto:5.5
Amolao: Y ese paso, ¿lo oyes? Romo. Romo perdío. Ese paso lo cojo yo y te lo dejo que afeita. Presupuesto sin compromiso. # auto:5.5
Amolao: No me llores, Chiflo, que me oxidas la piedra. Y no les salgas entoavía. Que encuentren ellas a la señora de los candiles, que la hagan hablar, y nosotros, apuntando. Esta noche se paga por palabra. # sfx:flute # auto:6.5
-> END

=== orden ===
Espe: ¿Has oío eso? «Por palabra.» ¿Y estos dos cómo han llegao antes que nosotras?
Madeja: Porque yo dije adónde íbamos.
Espe: Se lo dijiste al Inquisidor General. En la cara.
Madeja: Me lo preguntó con mucha educación.
Espe: ...La próxima vez que te pregunten, tú tose.
Madeja: Antes afilaban. Venían a mi casa los jueves, a por las tijeras. El Chiflo me tocaba una canción.
Espe: ¿Y qué pasó?
Madeja: Que la gente dejó de afilar.
-> END

=== candao ===
Espe: Han echao la compuerta y le han puesto un candao. A una cerrajera. Qué detalle.
Madeja: A lo mejor es pa que tardes.
Espe: Enga, bonito, que no te hago na. ¿Quién te ha dejao aquí solo, con esta humedá?
Madeja: Es un candao, Espe.
Espe: Y tú les dices adiós a las puertas.
-> END

=== mesa ===
Espe: Dos vasos, una piedra de afilar y un lápiz con una punta que da miedo. Han estao aquí de tertulia, los hijos de su madre.
Espe: Y un papel doblao en cuatro. «Solicitud de regreso a la superficie. Dos plazas, tío y sobrino.» Está sin sellar.
Madeja: Se los prometieron. Los papeles. Por eso cuentan.
Espe: ¿De cuándo es esto? Si de tanto doblarlo ya es de tela.
Madeja: De la primera vez que contaron.
Espe: Po con lo que llevan contao, ya podían haber subío y bajao tres veces.
-> END

=== aljibe ===
Madeja: Están ahí dentro. Los dos.
Espe: No veo ni el techo.
Madeja: Ellos tampoco. No les hace falta. Don Amolao ve poco, de tanta chispa. Y el Chiflo oye caer un alfiler en Triana.
Espe: Entonces por la orillita, arrimá a los pilares, y cuando uno venga, me paro. ¿Y si tiro una naranja?
Madeja: Donde caiga la naranja irán ellos. Tírala lejos de nosotras.
Espe: Hija, eso ya lo traía yo pensao.
-> END

=== cantaros ===
Madeja: Cuidao. Los bañeros guardaban aquí los cántaros. Trece docenas. Los he contao.
Espe: Esto no es un pasillo, esto es una cacharrería. ¿Y aquel del fondo qué hace? # shot:gIn:@chiflo:26
Madeja: El Chiflo. Se ha adelantao. Está en la puerta, escuchando. # sfx:flute
Espe: Con esa camiseta de grupo del setenta y cinco, y está llorando. Se está emocionando él solo con lo que toca.
Madeja: Esa es la que me tocaba a mí.
Espe: ...Po habrá que darle algo que escuchar. En la otra punta.
-> END

=== ventana ===
Espe: Quilla. # shot:hCam:hLook:42
Espe: Hay una casa. Hay una casa en mitá del agua, con sus macetas y to. Número trece.
Madeja: Y la ventana encendía. Seiscientos años, y no se ha apagao ni una noche.
Vieja: ¡Ustedes! ¡Las del agua! ¿Venís a mirar o a subir? # shot:hCam:@vieja:18
Espe: ¡Buenas noches, señora! ¿Usté es la Vieja del Candil?
Vieja: ¿Ves tú aquí otra vieja? ¿Ves tú otro candil? Po entonces. ¡Limpiarse los pies!
-> END

=== vieja1 ===
La Vieja va de saya y toca, como en tiempos del rey don Pedro, con un yugo en los hombros. Y colgando del yugo, doce candiles encendíos. El trece lo lleva en la cabeza.
Vieja: Ponte derecha, Dolores, que hay visita. Y tú, Encarnación, no me eches humo.
Espe: ...¿A quién le habla?
Madeja: A los candiles. No la interrumpas.
Vieja: Tú eres la chica de la Llavisé. Tienes la barbilla de tu madre. Mala barbilla, pa callarse.
Madeja: Buenas noches nos dé Dios. No le he traío aceite. Perdóneme usté.
Vieja: ¿Y esta otra? Esta no es de aquí. Ha desayunao media tostá con manteca colorá, y se la ha comío de pie. Yo lo vi.
Espe: Eso fue antié. Y arriba.
Vieja: Yo lo vi. Y mira las bisagras antes que a las personas.
Espe: Es que las bisagras engañan menos. Espe Bravo, cerrajera. Señora, nos manda la Susona.
Vieja: ¿Esa? Esa habló una vez de más, y yo vi una vez de más. Nos mandamos recuerdos por el agua. ¿Entonces no vienen ustedes de parte de la Suprema?
Espe: Qué va.
Vieja: Mejor. Seiscientos años llevo declarando, y ni una vez lo han escrito bien. Digo «un farol» y apuntan «un varón». La última vez pusieron que el muerto era yo. Lo firmé y to, por no discutir. Desde entonces, sorda.
-> END

=== rey ===
* [¿Usté es la del rey don Pedro?]
    ~ vieja_pregunta = "rey"
    Espe: Usté es la de la calle Candilejo. La del rey. Eso me lo contaron a mí en el colegio.
* [¿Y por qué se fía nadie de lo que usté vio?]
    ~ vieja_pregunta = "duda"
    Espe: Con to el respeto. De noche, desde una ventana, con un candil. ¿Usté qué pudo ver?
- Vieja: Lo que vi. Hace seiscientos años y pico, y lo tengo más fresco que el pan de hoy.
Vieja: Dos hombres riñendo en mi calle, de noche. Oigo los hierros, cojo el candil y me asomo. Uno en el suelo. El otro de pie, con la capa por la cara.
Vieja: Y se va. Y al andar le crujen las rodillas. Crac. Crac. En Sevilla no había más que un hombre que crujiera así, y vivía en el Alcázar.
Espe: El rey.
Vieja: ¡No me lo pises! El rey. Que había jurao poner en la calle la cabeza del que matara a nadie. ¡Figúrate tú! Buscando al culpable, con las rodillas que tenía.
Vieja: Me trajeron. Me dijeron: habla. Y yo dije lo que vi. A un rey, en su cara, con un candil en la mano y temblándome hasta la toca.
Madeja: ¿Y qué hizo?
Vieja: Cumplir. Mandó hacer su cabeza de piedra y ponerla en la esquina. Y a mí me dejó viva, que fue lo más raro.
{ vieja_pregunta == "duda": Vieja: Así que lo que yo digo que vi, lo vi. Y tú, la de las bisagras, eso lo apuntas. | Vieja: Y en los colegios lo cuentan mal. Dicen que se me cayó el candil. ¡A mí no se me ha caío un candil en la vida! }
-> END

=== candil ===
Vieja: Toma. Este. El mismo de aquella noche. Se llama Pedro, y no le hables, que se crece. # pose:vieja:hold
Espe: ¿Me lo da usté? Esto en un anticuario son... Esto no tiene precio. Ojú, me está dando una cosa mala.
Vieja: Los otros alumbran lo que hay. Este alumbra lo que está escondío.
Vieja: Y ahora la mala noticia: también te alumbra a ti. El que mira con esta luz, se deja mirar. No hay candil que valga pa una cosa sola.
Vieja: Enciéndelo. Y dale las buenas noches a esa pared, la de la mesa.
-> END

=== encendio ===
Espe: Anda ya. Eso no estaba.
Vieja: Estaba desde el año de la riá grande. Le hice yo el retrato, pa que no se me olvidara la cara. No me salieron las rodillas.
Madeja: Es igual que el de la esquina.
Vieja: Mejor. En la esquina lo favorecieron.
-> END

=== testigo ===
Vieja: Ea. Ya ves con mi luz. Ahora te digo lo que vi yo con ella.
Vieja: Ustedes os creéis que esto es un charco. Por aquí pasa el agua de toa la muralla, y lo que se mira en ella, baja. Aquella Nochebuena tuve yo función hasta en el pozo. # shot:vCam2:@vieja:28
Madeja: Dígalo usté to. Sin guardarse na.
Vieja: Faroles. Blancos. Un candil tiembla, porque tiene miedo, como las personas. Aquellos no temblaban. Fueron derechos a tu casa, que no tiene número, y no le preguntaron a nadie.
Vieja: No les hacía falta. Delante iban dos con una rueda, uno largo y uno corto. El largo señaló la puerta y se quitó el sombrero. Eso me dio coraje. El sombrero.
Madeja: ...Las tijeras. Mi madre decía que les diéramos las tijeras, aunque cortaran.
Vieja: Y las fueron sacando. A cada una por su puerta, entre dos luces. A tu bisabuela, por la del Arenal, en su silla y dando órdenes. A tu abuela, por la de Jerez. Se paró a barrer el escalón.
Vieja: A tu tía Amparo, por la de Carmona, y no la dejaron acabar la vuelta. A las dos Aixas, por la del Osario y por la de Córdoba, que como no se hablaban, les dio lo mismo. Y a tu hermana Luna, por la del Sol. Ni queriendo. # wait:0.8
Espe: Madeja.
Madeja: Estoy bien. No. No estoy bien. Siga usté.
Vieja: Ahí es donde el escribiente cierra la carpeta. «Seis mujeres», y a merendar. Pero yo no he acabao. Nadie me pregunta si he acabao. # shot:vCam:@vieja:22
Vieja: Tu madre fue la última. Por la Macarena, que es la que pilla más lejos. Y to el camino mirando pa atrás, como quien se ha dejao algo en la lumbre.
Madeja: A mí.
Vieja: En la puerta se volvió. Le gritó algo a la ciudá. Le vi la boca. # wait:0.6
Vieja: Lo que dijo, no lo sé. El agua trae lo que se ve. Lo que se oye se lo queda.
-> END

=== mitades ===
Madeja: Yo estaba debajo de la mesa. Me dijo: no te muevas de tu sitio hasta que yo vuelva. # shot:vCam2:@madeja:26
Espe: ¿Y cuánto estuviste ahí debajo?
Madeja: Trece platos. # wait:0.8
Vieja: Esto es una declaración, y en una declaración hay que decir quién. Yo digo «faroles». Quién los mandaba lo dice la que pregunta. Ahora: aquí el agua lo repite to.
* [Decir su nombre en voz alta]
    ~ named_lucero = true
    Espe: Fray Lucero. Con toas sus letras. Y que el agua se lo lleve a su casa.
    El nombre baja la escalera, cruza la sala y se va de pilar en pilar. Tarda en apagarse.
    Madeja: Ahora ya sabe que lo sabemos.
    Espe: Eso me lo contó él. Lo que no sabía es que yo lo digo sin bajar la voz.
    Vieja: Ea. Apuntao. Y por una vez, bien escrito.
* [Callárselo, que el agua repite]
    ~ named_lucero = false
    Espe: Yo el nombre me lo guardo. Que aquí el agua lo cuenta to, y esta noche pagan por palabra.
    Madeja: Lo estás diciendo con la cara.
    Espe: Con la cara es gratis.
    Vieja: La que calla también atestigua, cerrajera. Yo lo vi.
- Vieja: Antes de sacarlas, uno les leyó un papel. Largo. Yo vi el papel y vi la boca. Lo que ponía, y lo que gritó tu madre, eso lo habrá oío alguien.
Madeja: El ciego de Santa Inés. Los tubos de su órgano pasan por debajo de toas las calles.
Vieja: Po con él. Y decirle que me debe un aguinaldo desde mil seiscientos y algo. ¿Tú qué haces en mi muñeca?
Madeja le ha atao un hilo colorao. No ha pedío permiso. # wait:0.6
Vieja: ...Tu madre me puso otro. Quita, quita, que Dolores se emociona. # sfx:flute
-> END

=== vienen ===
Amolao: ¡Señora mía de los candiles! ¡Buenas y santísimas noches! ¿Está usté visible? ¡Digo! ¡Si no ha estao usté otra cosa en su vida! # shot:vCam:hGrind:44
Amolao: ¡Colaboración ciudadana! ¡Que no se alarme nadie, que nosotros no tocamos el género! ¡A real la palabra, y los nombres propios, a dos!
{ named_lucero: Amolao: ¡Y ahí dentro se acaba de decir uno de los caros! ¡Lo ha traío el agua, clarito y con acento! }
Amolao: Dice mi socio que las macetas las tiene usté preciosas. # sfx:flute
Espe: Eso no es lo que ha dicho.
Amolao: ¡Qué oído, la niña! Ha dicho que en la puerta de la calle hay seis faroles esperándolas, y que alguien tendrá que irlas sacando. Con agüita. Como a los caracoles.
Vieja: ¡Sorda, hijo! ¡Estoy sorda!
Amolao: ¡No se moleste en bajar! ¡Que ya le subimos nosotros el agua! ¡Chiflo, dale a la rueda, con parsimonia y alevosidá! # sfx:flute
# sfx:stone_move # shake:0.4
Espe: ¿Eso qué ha sío?
Vieja: Las compuertas grandes. Las han soltao, los animales. Pa que salgamos por donde ellos quieren. Esto se llena hasta la ventana: yo lo vi en el sesenta y uno.
-> END

=== salia ===
Espe: ¿Hay otra puerta?
Vieja: Hay otra puerta. Lo que no hay es quien la vea. La encalé yo el año que vinieron a llevarse a los conversos. Por ahí salieron catorce. Dije que no había visto na, y es la única mentira que he dicho.
Vieja: Alúmbrame esa pared. Y detrás, seguir la madeja. Donde veas la madeja, vas bien. Donde veas la cruz, no.
Madeja: ¿Y usté? Véngase con nosotras.
Vieja: ¿Yo? A mí el agua me llega al poyete y se da la vuelta. Me tiene un respeto. Además, ¿quién iba a mirar?
-> END

=== puertavista ===
Espe: Ahí estás, guapa. Quinientos años tapaíta de cal. Anda, déjate.
Vieja: ¡Y no me apagues a Pedro! ¡Que da mala suerte!
-> END

=== marcas ===
Madeja: Aquí no se ve ni el suelo. Y está entrando agua. # auto:3
Espe: El candil. Busca una madeja pintá. A la primera pared que me mienta, le cobro el desplazamiento. # auto:4.5
-> END

=== marcabien ===
Madeja: Esta la pintó mi abuela. Las vueltas las hacía siempre de tres en tres. # auto:4.5
-> END

=== cruz ===
Espe: Cruz. Por aquí no era. Ojú, qué fatiga. # auto:3
-> END

=== rueda1 ===
Madeja: ¡Aquí hay una compuerta! ¡Suelta la rueda, Espe! ¡Yo la cierro! # auto:4
-> END

=== golpe ===
Madeja: ¡Con Dios! # sfx:gate_slam # auto:2
Amolao: ¡Uy! ¡Qué portazo! ¡Y a un trabajador autónomo! ¡Un pelito más y me lleva la guía del bigote, con lo que corta! # auto:5
Espe: ¡Las quejas, por escrito y en su siglo! ¡Que nosotras tenemos cédula! # auto:3.5
Amolao: ¡Y nosotros la tenemos pedía, prenda! ¡Desde hace treinta años! ¡En la mismita ventanilla! # auto:4.5
-> END

=== firmada ===
Espe: Treinta años pa un sello. A mí casi me da pena. # auto:3.5
Madeja: A mí no. # auto:2
{ named_lucero:
    Madeja: Y corre, que tú ya le has dejao el recao dicho. # auto:3
- else:
    Madeja: Corre, Espe. # auto:2
}
-> END

=== candao2 ===
Espe: Esta está echá. Y con cadena.
Madeja: Yo una cosa cerrá no la puedo... lo otro. No puedo, Espe.
Espe: Tú no. Aparta, que me toca. ¿Cuánta agua tenemos?
Madeja: Pregúntame mejor cuánto aire.
-> END

=== suelta2 ===
Espe: ¡Ea, guapa! ¡Cuarenta euros, más nocturnidá, más buceo! ¡Pasa, pasa, pasa!
Madeja: ¡Están saltando la otra por encima! ¡Los oigo!
Espe: ¡Po cierra esta! ¡Lo tuyo, Madeja! ¡Haz lo tuyo!
-> END

=== avise ===
Madeja: ¡Ya avisé! # sfx:gate_slam
Amolao: ¡La piedra, Chiflo! ¡Mete la piedra debajo! ¡No me llores y métela! # sfx:grind
Espe: Han metío la piedra de afilar. No baja. ¡Madeja, que no baja!
Madeja: ¡La escalera del fondo! ¡Corre y no mires pa atrás!
-> END

=== correr ===
Giganta: Sopla de levante: por aquí. # auto:3
Espe: ¿Esa es la Giganta? ¿Con una compuerta en lo alto? # auto:3
Amolao: ¡Señorita! ¡No corra usté, que yo no la toco! ¡Yo la señalo na más! ¡Con su factura y su garantía! # auto:4.5
-> END

=== giganta ===
La Giganta sostiene la compuerta con una mano. Tiene dos palomas en el casco y cara de no poder espantarlas.
Espe: ¡Quilla! ¿Pero tú cuánto llevas aguantando eso?
Giganta: Desde que cambió el aire. Las palomas, desde antes.
Madeja: ¡Vienen detrás! ¡Por Dios, suéltala cuando pasemos!
Giganta: Pasar.
-> END

=== suelta ===
Amolao: ¡Un momentito, señora estatua! ¡Que aquí hay dos profesionales con la entrada pagá! # shot:eCam2:@giganta:40
Giganta: Sopla de levante: no me caes bien.
Amolao: ¿Y si cambia?
Giganta: Entonces hablamos. # wait:0.5
-> END

=== despues ===
Espe: Está cerrá. ¿No? Dime que está cerrá.
Madeja: Con Dios, puerta. ...Eso no lo mueve nadie. Bueno. Tú sí.
Espe: Hoy no. Hoy estoy de vacaciones.
Espe: ¿Y esos dos? No se me irán a ahogar ahí abajo.
Madeja: Qué va. El agua los echa por la puerta de la calle. Con la rueda y to.
Espe: Donde los seis faroles. Mira tú qué bien.
Giganta: Sopla de donde tú abres. Por ahora. Cuando sople de otro lao, me iré con él.
Espe: ¿Eso es una amenaza?
Giganta: Eso es el parte.
Madeja: Una mula cargá de cobre. Y tú, que habló la de los cascabeles. # shot:eCam:@madeja:28
Espe: ¿Te estás riendo ahora? ¿Ahora?
Madeja: Es que tenía gracia. Mi madre tardaba más. # wait:0.8
{ named_lucero: Espe: Po ya hemos declarao. A ver quién es el guapo que le lleva eso escrito al fraile. | Espe: Y si alguien pregunta, la vieja estaba sorda. }
Madeja: Escucha. Por los caños. # music:organo # wait:1.5
Espe: ¿Eso es un órgano? ¿A estas horas?
Madeja: Aquí siempre son estas horas. Es el ciego. Santa Inés queda pa ese lao.
Espe: ¿Y pa este otro?
Madeja: Los Caños de Carmona. Van pegaos a la muralla. Por ahí se llega a toas las puertas. A la última, también.
Espe: La de tu madre.
Madeja: ...Es un rodeo.
Espe: Los rodeos los cobro. # wait:0.6
Espe: Enga. Este no.
-> END

// ---------- encuentros (los ganchos, en handoff/story/HOOKS_A.md) ----------

=== padilla ===
Una dama en el agua hasta los hombros, con la toca puesta, leyendo un pliego que no se moja.
Padilla: Salid. Y cerrad, que entra corriente.
Espe: Perdone usté, señora. ¿Es usté doña María? ¿La del rey?
Padilla: Seis siglos ha que me lo preguntan por ese orden. # shot:padC:padCara:30
Espe: ...¿Es usté doña María, y ya está? # shot:padB:padEspeCara:40
Padilla: Esa soy. Sentaos, que venís corrida. En el agua no. # shot:padC:padCara:30
Espe: Arriba cuentan que los caballeros se bebían el agua de su baño. # shot:pad:padMira:38
Padilla: Por contentar al rey. Bebían todos, y a todos les sabía a gloria. Sabía a pies. # shot:padC:padCara:28
Padilla: Uno hubo que no quiso. «Señor», le dijo, «no sea que, probada la salsa, se me antoje la perdiz». Y el rey rio, y la corte rio.
Espe: ¿Y usté? # shot:padB:padEspeCara:36
Padilla: La perdiz era yo. # shot:padC:padCara:22
Espe mira la puerta de la sala. No tiene ni un mal pestillo. Se saca uno del bolsillo y lo pone. Por dentro. # sfx:lock_shut # shot:pad:padMira:38
Padilla: ¿Esto qué es? # shot:padC:padCara:30
Espe: Que ahora se cierra desde ahí. Usté sabrá a quién. # shot:padB:padEspeCara:36
Padilla: Seis siglos de versos, señora, y es lo primero que me regalan. # shot:padC:padCara:26
-> END

=== itimad ===
Una señora descalza, con la seda remangá y barro hasta las rodillas. El barro huele a canela, a clavo y a almizcle. # codex:itimad
Itimad: Acercaos sin miedo. Mancha, pero mancha bien.
Espe: ¿Eso es barro? Si huele a pestiño. # shot:itiB:itiEspeCara:36
Itimad: Vi un día a unas mujeres pisar barro a la orilla del río, y lloré de envidia. Yo había sido una de ellas. Mi esposo, que era rey, me mandó hacer este. # shot:itiC:itiCara:34
Espe: A mí por mi cumpleaños me regalan calcetines. # shot:itiB:itiEspeCara:36
Itimad: Años después reñimos. Le dije que con él no había visto un solo día bueno. No alzó la voz. «¿Ni el día del barro?», me dijo. # wait:0.8 # shot:iti:itiMira:42
Itimad: Y me callé. Fue lo peor que le he hecho. # shot:itiC:itiCara:26
Itimad: Lo desterraron, y hace versos por esos caminos. Si lo encontráis antes que yo, decidle que ese sí. Él sabrá. # shot:itiC:itiCara:30
~ barro = true
Espe: «Ese sí.» ¿Y ya está? # shot:itiB:itiEspeCara:36
Itimad: Lleva nueve siglos esperándolo. No lo hagáis más largo. # shot:iti:itiMira:42
-> END

=== canos ===
Un hombre con capa de hule, botas hasta la ingle y un nivel de burbuja al cuello, como un escapulario. Tiene la oreja pegá a un caño. # codex:canos_carmona
Cañero: Chsss. Cuatro leguas de agua, y ni una gota fuera de su sitio. ¿Ustedes sois de Emasesa? # shot:canosC:canosCara:38
Espe: Autónoma. # shot:canosD:canosEllas:46
Cañero: Po pisar por el filo. Setecientos cuarenta años trayendo agua, y en el doce los tiraron. Que estorbaban, dijeron. ¿A usté le estorba el agua? # shot:canosC:canosCara:38
Espe: Yo llevo desde la Alameda con ella en los calcetines. # shot:canosD:canosEllas:46
Madeja: ¿Por aquí se llega a la Macarena?
Cañero: Por lo alto de la muralla, to seguío, y agacharse en las almenas, que andan los faroles. Y si por el camino veis un grifo abierto, lo cerráis, hacerme el favor. # shot:canosC:canosCara:38
Madeja: Eso siempre. # shot:canos:canosMira:40
-> END
