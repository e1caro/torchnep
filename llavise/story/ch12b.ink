// Epílogo — Agosto. Santa Cruz por la mañana. Escrito en andaluz, según la guía de STORY.md.
// fin_* las rellena js/chapters/ch12b.js. fin_visto: Arriba la ven otra vez.
VAR fin_end = "open"
VAR fin_wish = "none"
VAR fin_reg = ""
VAR fin_visto = true
VAR fin_encarna = true
VAR fin_tieso = false
VAR fin_trust = 0

=== casa ===
Las diez de la mañana de un martes de agosto. Treinta y seis grados. Pasa el del butano.
{ fin_end == "open": Espe: Antes yo salía, pegaba un tirón y ya está. Ahora no me quedo tranquila. | Espe: No vengo a quedarme. Vengo a ver si me dejé algo encendío. }
-> END

=== casa_cerrada ===
Espe: Con Dios, puerta.
{ fin_end == "open": Espe: ...Se me ha pegao. }
-> END

=== manolo ===
{ fin_visto:
    Manolo: ¡Niña! ¿Tú dónde te metes? Que llevas un mes sin bajar la basura.
    Espe: ...¿Usté me ve?
    Manolo: Con esa chaqueta te ven desde Dos Hermanas.
- else:
    { fin_end == "shut":
        Manolo: Qué fresquito ha pasao, ¿no?
        Espe: Soy yo, Manolo. De na.
    - else:
        Manolo: ¿Quién echa la llave en el cinco? Si en el cinco no vive... ¿Quién vivía en el cinco?
        Espe: Me escribí en el libro que no era, Manolo. Con mi letra y to.
        Manolo: ...Buenos días. Por si acaso.
    }
}
-> END

=== moto ===
{ fin_end == "open": Espe: Hola, guapa. Te han echao del depósito: no sabían a quién cobrarle. Siete multas, y las siete a nombre de nadie. | Espe: Hola, guapa. Del depósito a la acera, y con un cartel. «Se vende». Pide más, hija. }
{ fin_wish:
- "home": Espe: Pedí volver a casa. Me lo dieron al pie de la letra, y la letra se acababa en la puerta. De ahí pacá voy yo andando.
- "madeja":
    El hilo de la muñeca da dos tironcitos. # sfx:key_jingle
    { fin_end == "open": Espe: ...Dos es que está bien. | Espe: Que ya voy, pesá. A salvo sí, pero con una prisa... }
- "truth": Espe: Una llamada, tres y cuarenta de la madrugá, número oculto. Ya sé quién eres. ...Borrar. # sfx:ui_ok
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
Remedios: Le he puesto una rebeca. Lleva tres noches sin apagarme na.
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
    Encarna: ¡Espe! ¡Hija, que se te enfría! Con cebolla, y al que no le guste, que se vaya a Madrí.
    { fin_encarna: Encarna: La puerta va como la seda. ¿Te debo algo? | Encarna: La puerta, regular. Le doy una patá y me hace caso. ¿Te debo algo? }
    Espe: Sí. No me lo pagues nunca.
- else:
    La Encarna pone un plato en el poyete. Le pone un tenedor al lao. Mira la plaza, que está vacía.
    { fin_encarna: Encarna: No sé pa quién es. Pero le debo una, eso sí que lo sé. | Encarna: No sé pa quién es. Me ha dao por ahí, y ya van cuatro martes. }
    { fin_end == "shut": Espe: Pa las dos, Encarna. Que la otra no había comío tortilla en ochocientos años. | Espe: Pa mí, Encarna. Es pa mí. }
    Encarna: Que aproveche.
    Lo dice pal aire. Y se queda tan contenta.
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
Tieso: Tenga. Cinco céntimos. Por las molestias. # sfx:coin
Espe: ...Esta vez los cojo.
-> END

=== nino ===
Niño: ¡Cara, buenos días! ¡Cruz, buenos días también! # sfx:coin # auto:3
Espe: ¡Buenos días, Niño! # auto:2
-> END

=== muro ===
El Callejón del Agua. Un muro. Esta mañana han pasao por aquí cuatrocientas personas, y no lo ha mirao ninguna.
Espe: Hola, bonita.
-> END

=== ojo ===
{ fin_end == "open": -> abierta | -> cerrada }
= abierta
Por el ojo de la cerradura sale una mijita de fresco. Huele a cera. Mu lejos, un órgano. Y unas llaves que andan descalzas.
Madeja: ...¿Quién es?
Espe: Cuarenta euros más el desplazamiento.
Al otro lao no contesta nadie. Y luego, una risa. A la primera.
-> END
= cerrada
Madeja: Espe. Que sube el río.
Espe: Ya voy. Estoy diciendo adiós.
Madeja: ¿A quién?
Espe: A nadie. ...A tos.
Madeja: Deja encajao. Y tráete la tortilla.
-> END
