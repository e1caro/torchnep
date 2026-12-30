// Epílogo — Agosto. Santa Cruz por la mañana. Escrito en andaluz, según la guía de STORY.md.
// fin_* las rellena js/chapters/ch12b.js. fin_visto: Arriba la ven otra vez.
VAR fin_end = "open"
VAR fin_wish = "none"
VAR fin_reg = ""
VAR fin_visto = true
VAR fin_encarna = true
VAR fin_tieso = false
VAR fin_trust = 0
// Lo que se trae de antes. Si no está, hay rama para eso.
VAR encarna_hombro = false
VAR fe_vida = false
VAR extramuros = ""

=== casa ===
Las diez de la mañana de un martes de agosto. Treinta y seis graos. Pasa el del butano.
{ fin_visto:
    Espe: Siete ramos, una corona del gremio y el casero, que me quiere cobrar el bombín. Resucitar es carísimo.
    Espe: Y antes yo salía, pegaba un tirón y ya está. Ahora no me quedo tranquila.
- else:
    Espe: Hay dos daneses durmiendo en mi casa. Les he arreglao la cisterna y les he dejao el café puesto.
    Espe: Van a poner que tiene encanto. Pero se dejan la puerta abierta, las criaturas, y así no se puede.
}
-> END

=== casa_cerrada ===
Espe: Con Dios, puerta.
{ fin_end == "open": Espe: ...Se me ha pegao. }
-> END

=== manolo ===
{ fin_visto:
    Manolo: ¡La madre que...! ¡Espe! ¡Que te dábamos por muerta! ¡Con esquela y to!
    Espe: Po mira. Y la comunidá la tengo pagá.
    { fe_vida: Espe: Si no te fías, fe de vida. Con su sello. No mires quién la firma. }
    Manolo: Yo dije que era de trabajar. La Charo, que de la calor. ¿De qué era, al final?
    Espe: De un error de copia.
    Manolo: Ya decía yo. ...¿Y la corona, eso lo devuelven? Que pusimos a doce euros.
- else:
    Manolo: ¡Que te lo juro, Charo! Las cuatro menos veinte, sin llaves y en calzoncillos. Y digo yo, por decir: «Espe, ábreme». Y la puerta, clac.
    Espe: Lo pidió por favor. A la tercera.
    Manolo: Y en la mesa, un papel. «Cuarenta euros más el desplazamiento».
    Espe: Y la comunidá, Manolo. Que también venía en el papel.
}
-> END

=== moto ===
{ fin_visto: Espe: Hola, guapa. Te han echao del depósito. «Titular: fallecida», y al lao, a boli: «po no». Siete multas. Esas no se mueren. | Espe: Hola, guapa. «La de la difunta», te han puesto. Te han dejao un clavel en el retrovisor y una multa debajo. }
{ fin_wish:
- "home": { fin_visto: Espe: Pedí volver a casa y que me vieran. Que me saluden, eso me lo he trabajao yo. | Espe: Pedí volver a casa y que me vieran. Anoche me vio un taxi. Libre. Y no paró. }
- "madeja":
    El hilo de la muñeca da dos tironcitos. # sfx:key_jingle
    { fin_end == "open": Espe: ...Dos es que está bien. | Espe: Que ya voy, pesá. A salvo sí, pero con una prisa... }
- "truth": Espe: Una llamada, las cuatro menos veinte, número oculto. Ya sé quién era usté, Maese. ...Guardar contacto. # sfx:ui_ok
- else:
    No hay ni una nube. Y le cae una gota en la nariz. Una. Huele a hierba y a manzana. # sfx:splash
    Espe: ...Me presta.
}
-> END

=== remedios ===
Espe: Buenos días, Remedios.
Remedios: Buenos días, miarma. ¿Tienes un cigarrito?
{ fin_end == "open": -> abierta | -> cerrada }
= abierta
Espe: Hoy sí. Hoy he comprao.
La Remedios lo huele. Se lo pone en la boca con mucho cuidao, al lao del otro.
Remedios: ¿Y fuego?
Espe: ...Fuego no.
Remedios: Ea. Po otro día.
{ fin_trust > 0: Remedios: Hay uno nuevo en la Magdalena, con unos guantes que dan lástima. ¿No le tenías tú aprecio? | Remedios: Hay uno nuevo en la Magdalena. Alto. Con unos guantes que dan lástima. }
Remedios: No pide dinero. Pide que lo miren. Yo voy por las tardes y lo miro un ratito.
-> END
= cerrada
Espe: Que no fumo, Remedios. ¿Qué tal el cura?
Remedios: Le he puesto una rebeca. Lleva tres días sin apagarme na. Tres. Con sus noches.
Remedios: Ayer me preguntó que cómo me llamaba. Quinientos años apuntando, y es la primera vez que lo pregunta.
-> END

=== ortiz ===
Un hombre en una silla, al sol. Sin sotana. Con los zapatos quitaos y una bolsa de pipas.
Ortiz: Martes. ¿Usté sabía que después del lunes viene el martes? Y mañana, otro. No paran.
Espe: ¿Y los pies?
Ortiz: ¿Qué pies?
-> END

=== encarna ===
{ fin_visto:
    Encarna: ¡Espe! ¡Ay, Espe! ¡Siéntate, que me da algo! ¡Un mes poniéndole la cena a las ánimas, y era pa ti!
    Encarna: Con cebolla, y al que no le guste, que se vaya a Madrí.
    { encarna_hombro: Encarna: ...¿Y mi Antonio? | Espe: Encarna, que ya puedes dejar de llorar en la maceta. }
    { encarna_hombro: Espe: Que el perejil, con menos agua. | Encarna: Si es que se me ha acostumbrao. }
    { encarna_hombro: Encarna: Ese es él. }
    { fin_encarna: Encarna: La puerta va como la seda. ¿Te debo algo? | Encarna: La puerta, regular. Le doy una patá y me hace caso. ¿Te debo algo? }
    Espe: Sí. No me lo pagues nunca.
- else:
    La Encarna pone un plato en el poyete. Le pone un tenedor al lao. No mira la plaza. No le hace falta.
    Encarna: Y caliente, ¿eh? Que esa niña cena fatal.
    { encarna_hombro: Espe: Que dice tu Antonio que el perejil, con menos agua. }
    { encarna_hombro: La Encarna tiene la regadera encima de la maceta. La deja en el suelo, despacito. }
    { fin_encarna: Encarna: Y la puerta va como la seda. Lo digo por si alguien pregunta. | Encarna: Y la puerta, regular. Lo digo por si alguien pasa una noche, con las herramientas. }
    { fin_end == "shut": Espe: Somos dos, Encarna. Y la otra no la había probao en ochocientos años. | Espe: Mañana te la miro. }
    Encarna: Que aproveche, hija.
}
-> END

=== tortilla ===
{ fin_end == "shut": Espe: Le guardo la mitá. Si no, me la cuenta en treceavos. | Espe: Con cebolla. Apúntalo, Espe. Cosas que existen, número uno. }
-> END

=== tieso ===
Espe: Buenos días, don Florencio.
Al Tieso se le mueve algo en la cara. En otro sería una sonrisa. En él es una grieta.
Tieso: Buenos días, doña Esperanza. No lo diga usté mu alto, que se gasta.
{ fin_tieso: Tieso: Sus llaves. Con la venia, se las enseño, pa que vea que las tengo limpias. # sfx:key_jingle | Tieso: Le guardo el recibo. Por el otro lao, sirve. }
{ fin_tieso: Espe: Quédeselas. Me dijo usté algo que no fuera a recuperar, y yo cumplo. | Espe: Y yo le guardo a usté el sitio. }
{ extramuros:
- "blanco":
    Tieso: Esta mañana subió uno de levita, preguntando en inglés por la calle Jamerdana. Nació en ella. Le he dejao el felpudo un rato.
    Tieso: Y detrás, otro con una jaula. Que usté le debía una puerta. Le he dicho que la tiene abierta.
- "torno":
    Tieso: Esta mañana subió uno con una jaula, silbando. El pájaro no. El pájaro venía callao, de señor. Me ha dejao recuerdos pa usté.
}
Tieso: Tenga. Cinco céntimos. Por las molestias. # sfx:coin
Espe: ...No le doy las gracias.
Tieso: Se lo agradezco.
-> END

=== nino ===
Niño: ¡Cara, buenos días! ¡Cruz, buenos días también! # sfx:coin # auto:3
Espe: ¡Buenos días, Niño! # auto:2
-> END

=== muro ===
{ fin_visto: El Callejón del Agua. Un muro. Esta mañana han pasao por aquí cuatrocientas personas, y no lo ha mirao ninguna. | El Callejón del Agua. Un muro. Alguien ha escrito en la cal, a lápiz: «Espe, ábreme». Y debajo, con otra letra: «A mí me abrió». }
Espe: Hola, bonita.
-> END

=== ojo ===
{ fin_end == "open": -> abierta | -> cerrada }
= abierta
Por el ojo de la cerradura sale una mijita de fresco. Huele a cera. Mu lejos, un órgano. Y unas llaves que andan descalzas.
Madeja: ...¿Quién es?
Espe: Cerrajería Bravo. Vengo a cobrar.
Al otro lao no contesta nadie. Y luego, una risa. A la primera.
-> END
= cerrada
Madeja: Espe. Que sube el río.
Espe: Ya voy. Estoy cerrando.
Madeja: ¿Eso no lo hago yo?
Espe: Por este lao, no. Y a las cuatro menos veinte abro otra vez.
Madeja: Po deja encajao. Y tráete la tortilla, que tu abuela no se fía.
-> END
