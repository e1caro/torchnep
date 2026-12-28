// Capítulo 10b — El patio de Monipodio. La casa de los Porteros: un examen, un libro de encargos y una votación con habas.
// Escrito en andaluz, según la guía de STORY.md. Las variables se guardan solas en el juego.
// examen: "paga" | "favor" | "fuera" (lo que contesta Espe). cabildo: "todos" | "justos" (cómo sale la votación; siempre sale).
VAR examen = ""
VAR cabildo = ""
VAR fe_vida = false
VAR albaran = false
VAR mercy_ortiz = false
VAR tieso_toll = ""
VAR nino_toll = ""

=== llegada ===
Salen por una boca de alcantarilla a un callejón de Triana. Huele a río, a barro cocío y a lejía. Sobre to, a lejía. # sfx:gate_creak
Espe: Doce llaves y una deuda con una serpiente. ¿Aquí qué se nos ha perdío?
Madeja: Los Porteros. Las puertas grandes tienen llave. Las chicas tienen a alguien sentao. Si esta noche se levantan, el Oficio cruza por donde quiera.
Espe: ¿Y no se lo puedes pedir al Tieso?
Madeja: El Tieso preside. Pero aquí vota hasta el gato.
-> END

=== santo_sena ===
Una puerta baja, con una mirilla. En la mirilla, un ojo. # sfx:crate
Tagarete: ¿Quién vive?
{ fe_vida: Espe: Yo. Y traigo un papel que lo dice. | Espe: Últimamente, eso es mucho preguntar. }
Tagarete: Santo y seña.
Madeja: No la sé. Mi madre decía que era una cosa que no le dice nadie a uno que está en una puerta.
-> prueba
= prueba
* [«Abre, que soy cerrajera»]
    Tagarete: Po abra usté. A ver si con la puerta también abre al que está detrás.
    -> prueba
* [«Vengo de parte del Tieso»]
    Tagarete: De parte de uno. Eso me lo dicen tos. Siempre vienen a ver a otro.
    -> prueba
+ [«Buenas noches, hombre. ¿Y usté aquí solo?»]
    El ojo se queda quieto. Luego se pone brillante. # wait:0.8
    Tagarete: ...Es esa. # sfx:lock_open # door:monipodio:open
    Tagarete: Tagarete, pa servirla. Centinela. Y arroyo. Me enterraron por debajo de media Sevilla, y todavía no me había dao las buenas noches nadie. # codex:casa_porteros
-> END

=== patio ===
Un patio chico, de ladrillo, tan limpio que da apuro mirarlo. Un banco de tres patas, un cántaro desbocao, una maceta de albahaca y una estampa con un cestillo pa las limosnas. # codex:monipodio
Espe adelanta un pie.
Monipodio: ¡QUIETA AHÍ! ¡QUE ESTÁ RECIÉN FREGAO!
Espe se queda con el pie en el aire. Tiene arena hasta en las orejas.
Monipodio es altísimo, cejijunto, con la camisa abierta y un bosque en el pecho. Lleva unos zapatos como dos barcas y una fregona de esparto.
Monipodio: Por la orilla. Pisando los papeles. Aquí el que manda soy yo, y yo voy por la orilla.
Rinconete: Está recién fregado desde 1613, señora. Tenga paciencia.
Cortadillo: Esto es de vuesa merced. # sfx:key_jingle
Espe: ¡Mis ganzúas!
Cortadillo: Y esto. Y el metro. Y un caramelo. Perdone, es que si no practico se me va la mano.
Pipota: ¿Tienes suelto pa una velita, hija? Es pa santa Lucía, la de la vista. Pa que no nos vean.
Maniferro: Choca.
Espe le da la mano. Se arrepiente. La de él es de hierro. # sfx:steel
Monipodio: Sean ustedes bienvenidas a esta santa casa, donde se vive en popa y soledá.
Rinconete: Pompa y solemnidad.
Monipodio: Eso he dicho.
Madeja: Señor Monipodio. El Oficio va a la Puerta Real esta noche, con llaves o sin llaves. Venimos a pedirles las puertas chicas.
Monipodio: Aquí no se pide, señora. Pa pedir está la calle. Aquí se examina uno.
-> END

=== examen_ini ===
Monipodio: Noble arte de la ganzúa. Tres cerraduras. Por la casa, Maniferro, que las hace en nueve segundos.
Maniferro coge la primera con la mano de hierro. Aprieta. Se queda con la mitá en ca deo. # sfx:pot_smash
Maniferro: Nueve.
Espe: Eso no es abrir. Eso es enfadarse.
Chiquiznaque: ¡Oh! # wait:0.4
Monipodio: ¿Usté lo hace en menos?
Espe: En menos, no. Pero la mía luego cierra.
-> END

=== examen_1 ===
Espe: Una. Y ahora me la cierran, y la prueban. # sfx:lock_open # auto:2.8
Rinconete: Cierra. Señor Monipodio, ¡cierra! # sfx:lock_shut # auto:2.6
-> END

=== examen_2 ===
Maniferro: La mía también cerraba. Antes. # sfx:lock_open # auto:2.6
Pipota: ¡Santa Lucía bendita, qué deos! ¡Y se los lava! # auto:2.8
-> END

=== examen_mal ===
{ shuffle:
- Monipodio: Otra vez. Aquí no se suspende a nadie. Suspender es de colegio de pago. # auto:3.6
- Cortadillo: Vuesa merced respire. Y tenga, que se me ha vuelto a ir la mano. # sfx:key_jingle # auto:3.4
}
-> END

=== examen_fin ===
Maniferro coge la tercera cerradura. La abre y la cierra. La abre y la cierra. Con la mano buena. # sfx:lock_open
Maniferro: ...Hace un ruidito.
Espe: ¿A que sí?
-> END

=== pregunta ===
Monipodio suelta la fregona. Debe de ser grave, porque la suelta encima de lo mojao.
Monipodio: Esto último no va por tiempo. Tos los que estamos aquí nos hemos quedao alguna vez en la calle mirando una puerta. Así que piénselo. ¿Usté a quién le abre?
+ [Al que me llama y me paga]
    ~ examen = "paga"
    Espe: Al que me llama y me paga.
    Monipodio: Honrá es. Bonita, no.
    Espe: Y al que no me paga, también. Pero eso no lo pongo en la tarjeta, que me arruino.
+ [Al que me lo pide por favor]
    ~ examen = "favor"
    Espe: Al que me lo pide por favor.
    Madeja: Es verdá. Yo se lo pedí por favor. Y no sabía ni cómo se decía lo otro.
    Monipodio: ¿Y al que no se lo pide, porque le da vergüenza?
    Espe: A ese se le nota. Se queda al lao de la puerta, haciendo como que espera a alguien.
+ [Al que se ha quedao fuera de lo suyo]
    ~ examen = "fuera"
    Espe: Al que se ha quedao fuera de lo suyo.
    No se oye na. Se oye una gota, y Monipodio no va a secarla. # wait:1
    Pipota: Apágame esa vela, niño. Que ya nos han oío.
- Monipodio: Queda usté aprobá. Con derecho a banco, a manta y a naufragio por las ánimas.
Rinconete: Sufragio.
Monipodio: Que no me lo corrijas delante de la gente.
-> END

=== memoria ===
Rinconete abre un libro de cuentas. Monipodio mira la página con mucho interés. La está mirando del revés. # sfx:page
Monipodio: Léele los encargos, Rincón. Que yo hoy me he dejao los ojos en el suelo.
Rinconete: «Memoria de los trabajos de esta semana». Va siendo larga, la semana. «A un sastre de calle Francos, un susto de ocho reales. Dado». «A un casero, cuernos clavados en la puerta. Pendiente».
Espe: ¿A qué casero?
Rinconete: A uno que alquila la casa de una difunta. «Con encanto», pone.
Espe: ...¿Eso quién lo ha encargao?
Chiquiznaque: Nadie. Eso va de oficio.
Espe se tiene que sentar. No le sale ni el presupuesto. # wait:0.8
Rinconete: «Dos novicios, tío y sobrino, con una rueda. Hurto de una conversación. Expulsados».
Madeja: Don Amolao.
Monipodio: Aquí se examinó. Hablaba mejor que yo, fíjese. Y el sobrino tocaba en el adversario de los difuntos, que llorábamos tos.
Rinconete: Aniversario.
Monipodio: Aquí se roba una bolsa, una capa o una noche de sueño. Pero lo que uno dice en su casa, no. Eso tiene a la persona dentro. Lo oyeron por una ventana y lo vendieron. Y esa noche hubo una familia en la calle.
Madeja no dice na. Pasa el deo por el renglón y no lo levanta.
Espe: ¿Y lo mío, en cuánto lo vendieron?
Rinconete: Dos reales. Uno cada uno. El Oficio les da un estipendio.
Monipodio: Estupendo no será, con lo que comen.
-> END

=== cervantes ===
En el rincón hay un señor con la gola caía y unos papeles en las rodillas. La mano izquierda la lleva quieta, como quien lleva un pájaro dormío. # face:cervantes:espe
{ albaran:
    Cervantes: Debo a vuesa merced cuarenta euros.
    Espe: ¿Usté es el de la reja? ¿El del hidalgo?
    Cervantes: Lo leyó alguien. En mi vida me ha alegrado tanto una deuda. # sfx:page
- else:
    Cervantes: No se levante vuesa merced. Yo solo estoy esperando a que me corrijan.
    Espe: ¿Quién?
    Cervantes: La casa. La saqué en una novela.
}
Monipodio: ¡Ese! ¡Ese puso en un libro que yo digo «naufragio»!
Cervantes: Y lo dice.
Monipodio: ¡Po claro que lo digo! ¡Si es naufragio! # codex:cervantes
Cervantes: Yo no inventé nada, señora. Apunté.
Monipodio: Y de lo limpio que está el patio, ni una palabra.
Cervantes: Que parecía verter carmín de lo más fino. Segunda página.
Monipodio se queda con la fregona en alto. # wait:0.8
Monipodio: ...¿Eso pone? ¿Y a mí por qué no me lo ha leío nadie?
Rinconete mira pal techo. Cortadillo mira pal techo. La Pipota enciende otra vela.
Espe: A usté lo dieron por perdío una vez, ¿no? En Argel. Eso me lo contaron en el colegio.
Cervantes: Cinco años. Y al volver hube de probar, con testigos, que yo era yo. No me creyeron del todo.
Espe: ¿Y qué hizo?
Cervantes: Escribir. Es lo que hace el que no puede probar nada.
-> END

=== ortiz_cobra ===
Tagarete: ¡Agua! ¡Agua, que viene el gordo de los pies! # sfx:crate # auto:2.6
Monipodio: Ese viene a por lo suyo. Señoras, al banco. Manta por la cabeza y la mano fuera. Y pena. Echarle pena.
Espe: ¿Y si me conoce?
Pipota: A una que pide no la mira nadie, hija. Es lo mejor que tiene el oficio.
-> END

=== ortiz_dentro ===
Ortiz entra por la orilla, pisando los papeles. Se quita los zapatos sin que se lo pidan. # shot:camBanco:banco:42
Ortiz: Buenas noches. Vengo a por lo de siempre.
Pipota: ¿Con sal o sin sal?
Ortiz: Con. Que hoy me la merezco.
La Pipota le llena de pipas el sombrero de teja. Él va echando una moneda en ca mano del banco. Llega a la de Espe.
Ortiz: Tenga, buena mujer. ...Mu limpias tiene usté las manos, pa pedir.
Espe: Es que acabo de empezar.
{ mercy_ortiz: Ortiz: Po suerte. Y tápese esa manga, que ese amarillo se ve desde el castillo. No lo digo yo. Lo dice la manga. | Ortiz: Po le doy un consejo. Mire usté al suelo. Que a los que miran a la cara no les echan. }
Ortiz: Y una cosa que yo no he dicho: Benítez viene detrás. A ese no le hemos explicao lo de las pipas.
-> END

=== redada ===
Benítez: ¡Alto al Santo Oficio! ¡Redada! ¡Que no se mueva...! ¡Uy! # sfx:door_slam
Monipodio: ¡POR LA ORILLA! ¡QUE ESTÁ FREGAO!
Benítez: ¡Perdón! ¡Perdón! ¿Por dónde?
Pipota: Ven pa acá, criatura, que vienes sudando. ¿Tú has rezao hoy?
Benítez: Señora, que estoy de servicio.
Pipota: Primer misterio. De rodillas, que estás mu alto.
Madeja: Espe. Ahora. La escalera. # cam:auto
-> END

=== tejados ===
{ shuffle:
- Pipota: ¡Segundo misterio! ¡Y ahora por los que van por los tejaos, que no se caigan! # auto:4
- Benítez: Ruega por nosotros. ¿Los que van por dónde, señora? # auto:3.4
- Cortadillo: Por aquí, vuesas mercedes. La tercera teja canta. Písenla las que vengan detrás. # auto:4
}
-> END

=== tejados_visto ===
Familiar: ¡Arriba! ¡En el tejao! ¡Una chaqueta! # auto:2.4
-> END

=== pozo ===
Cortadillo: Al pozo. No tiene agua. Tiene a la junta. # sfx:rush
-> END

=== votar ===
El fondo del pozo es una sala redonda, seca, con sillas plegables. Tos los pobres de Sevilla. Los de las iglesias, los del semáforo, los de la puerta del supermercao. En medio, el cántaro desbocao. # shot:camCabildo:cantaro:54
Tieso: Con la venia. Se abre el cabildo. Haba blanca, sí. Haba negra, no. Garbanzo, abstención.
Tieso: Único punto: si esta noche nos movemos de la puerta o no nos movemos.
Chiquiznaque: Contra el Oficio no se puede.
Tieso: Señora Bravo. Tiene usté la palabra. No es suya: es prestá.
Espe: Yo no vengo a pedirles que peleen. Que los he visto, y Maniferro es el que está mejor. # cam:auto
Espe: Vengo a pedirles que se sienten.
Se miran los unos a los otros. # wait:0.8
Espe: En la puerta. Donde siempre. Y que cuando vengan los de los faroles y les digan que circulen, no circulen. Ya está. No pueden multarlos. No están ustedes escritos.
Monipodio: ¿Que nos sentemos? Señora, de eso somos catedrales.
Rinconete: Catedráticos.
Monipodio: No, no. Catedrales.
-> habas
= habas
Van pasando de uno en uno. En el cántaro suena ca haba. # sfx:pin_tick
{ examen != "paga" and tieso_toll != "" and nino_toll != "":
    ~ cabildo = "todos"
    Rinconete: Blancas: todas. Y un garbanzo.
    Pipota: Ese es mío. Que no veo.
    Tieso: Por aclamación, entonces. No pasaba desde que se cayó la muralla, y aquel día votamos en contra.
    Tieso: Dejó usté unas llaves en mi puerta y una cosa suya en la del Niño. En esta casa se sabe quién ha pagao el peaje sin mirar la vuelta.
- else:
    ~ cabildo = "justos"
    Rinconete: Blancas, trece. Negras, doce.
    Madeja: Trece.
    Tieso: Sale por una. Se levanta acta, y que conste que las negras no son de miedo. Son de reúma.
    Espe: ¿Y quién ha sío esa una?
    Maniferro mira pal suelo. Tiene en la mano una cerradura. La abre y la cierra. # sfx:lock_open
}
Tieso: Queda aprobao. Mañana, silla. ...Hoy, silla. Usté me entiende.
-> END

=== postigo_m ===
Monipodio las acompaña hasta un postigo de tablas. Por la orilla. # sfx:gate_creak
Monipodio: Ahí tienen la barca de un primo mío. Los deja en la otra orilla, en la vía del tren. Cobra, pero no sabe contar.
Monipodio: Y si ven a los dos de la rueda, les dicen que la plaza del chico sigue sin cubrir. La del tío, no.
Cortadillo: Esto también es de vuesa merced. Y el hilo de la muñeca, no se lo he podido quitar. Está atado por dentro.
Espe: Lo hizo una profesional.
Madeja se pone como la grana. # face:madeja:espe
Espe: Oiga. Y lo del casero...
Monipodio: Eso está pagao.
Madeja: Con Dios, patio.
Monipodio: Vayan ustedes en popa y soledá.
Espe: Igualmente.
Y antes de que se cierre el postigo, se oye a Monipodio, bajito: «Rincón. Lo del carmín. Léemelo otra vez». # sfx:gate_slam
-> END

=== via ===
Madeja: «Es que acabo de empezar». ...Ah. A pedir. # auto:3.6
Espe: Con lo que saqué. Cinco céntimos y una lección. # auto:3
-> END
