// Capítulo 5 — Los Baños. El agua lo cuenta to, dos afilaores escuchan y una vieja vio lo que vio.
// Escrito en andaluz, según la guía de STORY.md.
VAR trust_lucero = 0
VAR cedula = true
VAR named_lucero = false
VAR vieja_pregunta = ""

=== llegada ===
# sfx:door_slam
Madeja: Con Dios, puerta.
Espe: Ojú, qué fresquito. Yo aquí me empadrono.
Madeja: Habla bajo. Son los Baños de Doña María. El agua lo repite to.
Espe: ¿Los del Alcázar? Esos los tengo yo vistos. Una bóveda, un estanque y cuarenta guiris haciendo cola.
Madeja: Eso es arriba, que se acaban. Aquí abajo no se acaban.
Espe: Cosas que no existen, número doce: el sótano del sótano. ¿Y la vieja esa vive aquí? Po tendrá los huesos como pa escurrirlos.
Madeja: Mi madre le traía aceite pal candil, una vez al año. A mí no me dejó venir nunca. Decía que a esa mujer se le debe la verdá, y que la verdá gasta mucho aceite.
{ trust_lucero == 2: Espe: Bueno. Tenemos cédula, tenemos recao y tenemos un cura que se preocupa. Peores avisos he cogío yo. | Espe: Bueno. Una cédula prestá y un recao de un señor demasiao educao. Peores avisos he cogío yo. Pocos. }
-> END

=== paqui ===
Paqui: ¡Quilla! Pisa por lo seco, que estas hombreras son del ochenta y seis y encogen. ¿Tiene usté el resguardo?
Espe: Paqui, que soy yo. ¿Esto también se ha perdío aquí?
Paqui: Miarma, aquí se han perdío anillos, dentaduras y un infante de Castilla. To lo que se cae al agua llega. Llega tarde y mojao, pero llega.
Espe: Tienes las gafas en la frente. Tres pares.
Paqui: ¡Esas no son! Y tú quédate quieta, que te etiqueto. Una cosita te digo, y es de balde: ahí dentro hay dos que han pasao por mi puesto y no han mirao na. Al que no ha perdío nunca na, yo le tengo miedo.
-> END

=== cartel ===
SE BUSCA. Por apertura sin licencia. La del dibujo lleva una chaqueta amarilla y cara de pan.
Espe: Esta no soy yo. Esta es mi prima la de Dos Hermanas.
Madeja: En el Jueves te sacaron peor. Van aprendiendo.
-> END

=== cinta ===
Cinta blanca, de pared a agua: SANTO OFICIO · NO PASAR. Está seca de vieja, y nadie la ha cortao.
Madeja: Es aquí.
Espe: Precintan el sitio y no preguntan a la que vive encima. Ya.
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
Amolao: ...Que no, hijo, que ya te he entendío: que hay un alma, y lo menos dos. ¡Secretas así no se jubilan! ¡Este niño tiene un oído que es una patología! # sfx:flute # auto:5.5
Amolao: Y ese paso, ¿lo oyes? Romo. Romo perdío. Ese paso lo cojo yo y te lo dejo que afeita. Presupuesto sin compromiso. # auto:5.5
Amolao: No me llores, Chiflo, que me oxidas la piedra. Y a la señora de los candiles no me la toques entoavía. Primero que la encuentre la clientela. Eso viene en la orden, letra chica. # sfx:flute # auto:6
-> END

=== orden ===
Espe: ¿Has oío eso? «Primero que la encuentre la clientela». La clientela somos nosotras. ¿Y qué orden?
Madeja: Son secretas. Llevan la venera del Oficio colgá por dentro, y es de lata. Se la dieron pa la ocasión, y la ocasión no se acaba nunca.
Espe: O sea, que son policías. Y saben a qué hemos venío.
Madeja: Eso lo sabíamos tú, yo y fray Lucero.
Espe: ...Y Paqui. Que Paqui lo sabe to.
Madeja: Sí. Será Paqui.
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
Espe: Y una vela blanca, de las buenas, con su cruz verde en la cera. Esto no se vende en el Jueves.
Madeja: Los afilaores gastan sebo.
Espe: Po esta no la han comprao.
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
Madeja: Dicen que toca lo mismo antes y después.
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
Vieja: Tú eres la chica de la Llavisé. Tienes la barbilla de tu madre. Mala barbilla, pa vivir mucho.
Madeja: Buenas noches nos dé Dios. No le he traío aceite. Perdóneme usté.
Vieja: ¿Y esta otra? Esta no es de aquí. Ha desayunao media tostá con manteca colorá, y se la ha comío de pie. Yo lo vi.
Espe: Eso fue antié. Y arriba.
Vieja: Yo lo vi. Y mira las bisagras antes que a las personas.
Espe: Es que las bisagras engañan menos. Espe Bravo, cerrajera. Señora, nos manda...
Vieja: Ya sé yo quién las manda. La Suprema. Seiscientos años llevo declarando, y ni una vez lo han escrito bien. Digo «un farol» y apuntan «un varón».
Vieja: La última vez pusieron que el muerto era yo. Lo firmé y to, por no discutir. Desde entonces, sorda.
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
Vieja: Ea. Ya ves con mi luz. Ahora te digo lo que he visto yo con ella.
Vieja: Fue ahí abajo, en los escalones. Tu madre me traía el aceite. Con las llaves en la cintura. Se le oían desde la otra sala. # shot:vCam2:@vieja:28
Madeja: Dígalo usté to. Sin guardarse na.
Vieja: Había dos esperándola. Uno largo y uno corto. El corto tocó una cosita mu triste. El largo, uno de cuello duro, de cuando pusieron la luz eléctrica, se quitó el sombrero y le hizo una reverencia. Eso me dio coraje. La reverencia.
Vieja: No tardaron. Ella no gritó. Dijo «con Dios», como se lo dice una a una puerta. # wait:0.8
Espe: Madeja.
Madeja: Estoy bien. No. No estoy bien. Siga usté.
Vieja: Ahí es donde el escribiente cierra la carpeta. «Dos individuos», y a merendar. Pero yo no he acabao. Nadie me pregunta si he acabao. # shot:vCam:@vieja:22
Vieja: Había dos afilaores. Y una luz que se estuvo quieta, mirando.
Espe: ¿Una luz de qué? ¿Un candil?
Vieja: Un candil tiembla, hija, porque tiene miedo, como las personas. ¿A que sí, Dolores? Esta no temblaba. Blanca. Fría. Allí enfrente, en la puerta, tan derecha.
Vieja: Y cuando acabaron, los dos se volvieron pa ella y agacharon la cabeza. Y la luz se dio la vuelta y se fue. Sin prisa. Como quien ha oío misa.
-> END

=== mitades ===
Madeja: Blanca y fría es la luz del Oficio. Un familiar. Uno lo vio... y no hizo na. Le daría miedo. # shot:vCam2:@madeja:26
Espe: ¿Y los afilaores le agachan la cabeza a uno que tiene miedo?
Madeja: Fray Lucero tiene que saberlo. Que uno de los suyos... Espe. ¿Por qué pones esa cara?
* [Decirlo: «¿Y si fue él?»]
    ~ named_lucero = true
    Espe: Porque a lo mejor ya lo sabe. ¿Y si no era uno de los suyos? ¿Y si era él?
    Madeja: No. Él lee sus nombres cada noche.
    Espe: Eso dice. Yo también me sé los nombres de los que me deben dinero.
    Madeja: Me dejó la llave de mi tía en la mano. Me la dejó, Espe.
    Espe: Claro. Y mira qué bien se la estamos guardando.
    Vieja: Yo la cara no se la vi. La luz, sí. No me hagan jurar más de la cuenta.
* [Callárselo]
    ~ named_lucero = false
    Espe: Por na. Que me ha dao frío.
    Madeja: Mientes fatal.
    Espe: Ya. Luego te lo digo. Cuando esté segura, y cuando no haya tanta agua escuchando.
    Vieja: Lo ha pensao. Yo lo vi. La que calla también atestigua, cerrajera.
- Vieja: Yo veo. Oír, oigo lo que me conviene. Pero una orden no se da con una luz: se da con la boca. Y eso lo habrá oío alguien.
Madeja: El ciego de Santa Inés. Los tubos de su órgano pasan por debajo de toas las calles.
Vieja: Po con él. Y decirle que me debe un aguinaldo desde mil seiscientos y algo. ¿Tú qué haces en mi muñeca?
Madeja le ha atao un hilo colorao. No ha pedío permiso. # wait:0.6
Vieja: ...Tu madre me puso otro. Quita, quita, que Dolores se emociona. # sfx:flute
-> END

=== vienen ===
Amolao: ¡Señora mía de los candiles! ¡Buenas y santísimas noches! ¿Está usté visible? ¡Digo! ¡Si no ha estao usté otra cosa en su vida! # shot:vCam:hGrind:44
Amolao: ¡Santo Oficio, de paisano! ¡La venera! Es de lata, pero la he afilao, y corta. Tienen ustedes derecho a confesar, y un diez por ciento por ser la primera vez.
Amolao: Dice mi socio que las macetas las tiene usté preciosas. # sfx:flute
Espe: Eso no es lo que ha dicho.
Amolao: ¡Qué oído, la niña! Ha dicho que las ahoguemos a las tres. Pero yo lo encontraba una mijita romo, y le he sacao punta.
Vieja: ¡Sorda, hijo! ¡Estoy sorda!
Amolao: ¡No se moleste en bajar! ¡Que ya le subimos nosotros el agua! ¡Chiflo, dale a la rueda, con parsimonia y alevosidá! # sfx:flute
# sfx:stone_move # shake:0.4
Espe: ¿Eso qué ha sío?
Vieja: Las compuertas grandes. Las han soltao, los animales. Esto se llena hasta la ventana. Yo lo vi en el sesenta y uno.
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
Amolao: ¡Y nosotros, prenda! ¡Y nosotros! ¡Firmá por la mismita mano! # auto:4.5
-> END

=== firmada ===
Espe: ¿Tú has oío lo que ha dicho? # auto:2.5
{ named_lucero: Madeja: Lo he oío. No me lo digas otra vez. Todavía no. | Madeja: Que tienen cédula. De la misma mano. Eso es que... Corre, Espe. Luego. Corre. } # auto:5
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
Amolao: ¡Señorita! ¡Está usté detenía! ¡Con sus derechos, su factura y su garantía! ¡No corra, que se me va a escurrir! # auto:4.5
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
Giganta: Perdonar que me dé la vuelta. El Lagarto pagó hasta esta puerta. Desde aquí, sopla lo que sople.
Espe: ¿Eso qué quiere decir?
Giganta: Eso. Que soy una veleta.
Madeja: Una mula cargá de cobre. Y tú, que habló la de los cascabeles. # shot:eCam:@madeja:28
Espe: ¿Te estás riendo ahora? ¿Ahora?
Madeja: Es que tenía gracia. Mi madre tardaba más. # wait:0.8
{ named_lucero: Espe: Vamos a ver al ciego ese. Y a fray Lucero, de momento, ni los buenos días. | Espe: Vamos a ver al ciego ese. Y si alguien pregunta, la vieja estaba sorda. }
Madeja: Santa Inés no queda lejos. Escucha. # music:organo # wait:1.5
Espe: ¿Eso es un órgano? ¿A estas horas?
Madeja: Aquí siempre son estas horas.
-> END
