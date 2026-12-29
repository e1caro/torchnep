// Las tiendas y las peñas. Nudos nuevos: nadie más los llama.
// La historia del seis doble: cada peña dice que la ficha es suya. Se puede llevar a una, a la otra, o ponerlos a jugar juntos.
VAR derbi = 0

=== verde ===
{ derbi:
- 0: -> verde_pide
- 1: Curro: ¿La tienes ya? Es la que tiene doce puntos y mala conciencia. Ahí enfrente.
- 2: -> verde_trae
- 3: Curro: ¡La cerrajera! Aquí tienes una silla pa toa la vida. Coja, pero tuya.
- 4: Curro: Te vi. Desde esta ventana te vi dársela. No pasa na. Estamos acostumbraos.
- 5: Curro: Esta noche les toca venir a ellos. Hemos comprao altramuces. De los caros.
}
-> END

= verde_pide
Curro: Chiquilla, tú no serás de los de enfrente.
Espe: Yo soy de la Macarena.
Curro: Eso no contesta, pero vale. Mira este dominó. Cuéntalo. Veintisiete.
Espe: Son veintiocho.
Curro: ¡Veintisiete! Falta el seis doble. Se lo llevaron esos en el 58, y desde entonces ni ellos ni nosotros hemos cerrao una partida. ¡Así estamos!
Curro: Tú que abres puertas. Cruza, y tráetelo. Está encima de la barra, los muy sinvergüenzas, a la vista.
* [Te lo traigo.]
  Espe: Te lo traigo. Pero yo no robo: lo pido.
  Curro: Pídelo, pídelo. A ver qué cara te ponen. # sfx:quest
  ~ derbi = 1
* [No me meto en eso.]
  Espe: Yo en eso no me meto, que tengo una ciudá que cerrar.
  Curro: Haces bien. Ahí se entra por una ficha y se sale por un entierro.
-
-> END

= verde_trae
Espe: Aquí está el seis doble.
Curro: Ay. Ay, que está igual. ¡Que tiene hasta la mancha de café de mi padre! # sfx:tile_get
* [Dárselo.]
  Curro: ¡Veintiocho! ¡Niños, son veintiocho! Toma, hija, la bufanda, que esto no se paga con dinero. Bueno, y tres perras, que tampoco somos unos tiesos.
  ~ derbi = 3
* [«Pues se juega aquí, con ellos».]
  Espe: Con una condición. Se juega esta noche, aquí, y con los de enfrente sentaos.
  Curro: ¿Con esos?
  Espe: ¿Y con quién vas a jugar al dominó tú, con uno que esté de acuerdo contigo?
  Curro: ... Que traigan ellos la bebía. # sfx:quest
  ~ derbi = 5
-
-> END

=== rojo ===
{ derbi:
- 0: Rosario: Pasa, guapa. Si vienes de enfrente, límpiate los pies. Si no, también.
- 1: -> rojo_da
- 2: Rosario: Llévaselo, anda. Y dile que mi abuelo jugaba con esa ficha mejor que él con las veintiocho.
- 3: Rosario: Los oigo. Llevan toa la noche cerrando a seises. No han ganao ninguna, ¿sabes? Pero qué contentos están.
- 4: Rosario: Aquí está, en su sitio. Sin dominó, pero en su sitio.
- 5: Rosario: Esta noche vamos nosotros. Llevamos la bebía y el árbitro. Por si acaso.
}
-> END

= rojo_da
Espe: Buenas. Vengo por el seis doble.
Rosario: ¡Hombre! ¿Y te ha mandao Curro o te has perdío?
Espe: Curro.
Rosario: Mira, reina. Esa ficha se la ganó mi abuelo al suyo en el 58, a un cierre, lloviendo. Y desde entonces está aquí, en lo alto de la barra. No se juega con ella. Se mira.
Espe: ¿Y ustedes con qué juegan?
Rosario: Con el nuestro. Que le falta el uno doble. Lo tienen ellos.
Espe: ...
Rosario: No me mires así.
* [«Pues déjamela. La llevo y vuelve».]
  Espe: Déjamela. Una ficha sola no es un trofeo, Rosario. Es un estorbo con puntos.
  Rosario: ... Mi abuelo decía lo mismo. Toma. Pero que conste que se la presto. # sfx:pickup
  ~ derbi = 2
* [«La verdá, bien ganá está».]
  Espe: Si la ganó, la ganó. Aquí se queda.
  Rosario: ¡Ole tú! Eso se llama tener vergüenza. Toma la bufanda, que te hace falta en ese cuello. Y tres perras, pa que no se diga. # sfx:tile_get
  ~ derbi = 4
-
-> END

// ---------- recados que pagan perras ----------
// trini: 0 sin pedir, 1 pendiente, 2 abriendo (la cerradura la pone js/tiendas/recados.js), 3 hecho
VAR trini = 0
// cascos: 0 sin pedir, 1 pedíos, 2 hecho.  llevas: los que ha cogío
VAR cascos = 0
VAR llevas = 0
// papelon: 0 sin pedir, 1 lo lleva, 2 entregao
VAR papelon = 0

=== lata ===
{ trini:
- 0: -> trini_pide
- else: -> trini_otra
}

= trini_pide
Trini: Para, para. ¿Eso que te suena en el bolsillo son ganzúas?
Espe: Depende de quién pregunte.
Trini: Pregunta una con la caja cerrá. Mira esta lata. El candao se comió media llave el martes, y desde el martes doy el cambio en papel de estraza.
Espe: ¿Y la gente lo coge?
Trini: Lo coge. Viene manchao de aceite, y dicen que sabe.
-> trini_ofrece

= trini_otra
Trini: ¿Y mi lata, niña? Que la muevo y se oye. Eso es lo peor, que se oye.
-> trini_ofrece

= trini_ofrece
* [«Trae acá la lata».]
  Espe: Trae acá. Y aparta la sartén, que esto se hace sin salpicar.
  ~ trini = 2
* [«Luego vengo».]
  Espe: Luego vengo, que ahora voy con el tiempo justo.
  Trini: Aquí el tiempo no se gasta. Se gasta el aceite.
  ~ trini = 1
-
-> END

=== lata_abierta ===
Trini: ¡Ese ruidito! ¿Tú sabes las noches que llevo soñando con ese ruidito?
Espe: Cambia el candao. A ese ya no le queda na que decir.
Trini: Toma, tres perras. De las del perro.
Espe: Eso es un león.
Trini: Eso es un perro con pelo. Lo sabe to el mundo menos el que lo dibujó.
-> END

=== botellas ===
{ cascos:
- 0: -> cascos_pide
- 1: -> cascos_cuenta
}
-> END

= cascos_pide
Salud: ¡Agua fresquita! El agua es gratis y el búcaro no.
Espe: ¿Viene mucha gente por aquí?
Salud: La que hay. Vienen, se beben la gaseosa y me dejan el casco tirao donde les pilla. Sin casco no hay botella, y sin botella estoy vendiendo burbujas.
Salud: Esta noche me faltan tres. A perra el casco, y otra por agacharte.
Espe: Si los veo, te los traigo.
{ llevas >= 3:
  Espe: Espérate. ¿Son estos?
  -> cascos_tres
}
~ cascos = 1
-> END

= cascos_cuenta
{ llevas:
- 0: Salud: ¿Na? Mira donde haya una silla. Donde hay una silla hay un casco.
- 1: Salud: Uno. Ese es de los de anoche, que lo conozco. Quédatelo y me traes los tres juntos.
- 2: Salud: Dos. Me falta el del gracioso. Siempre hay uno que lo esconde.
- else: -> cascos_tres
}
-> END

= cascos_tres
Salud: ¡Los tres! Y enteros. Tú no eres de por aquí: tú devuelves las cosas.
Espe: Soy cerrajera. Devolver es la mitá del oficio.
Salud: ¿Y la otra mitá?
Espe: Que no se note.
~ cascos = 2
-> END

=== pescao ===
{ papelon:
- 0: -> papelon_pide
- 1: Melchor: ¿Todavía estás aquí? Que eso frío es pescao con pena. Es ahí enfrente, donde los merengues.
- 2: Melchor: ¿Se lo comió? No me digas la cara que puso. Bueno, dímela.
}
-> END

= papelon_pide
Melchor: Oye. ¿Tú vas pa la confitería?
Espe: Yo voy pa donde me fíen.
Melchor: Po llévale esto a Dulcenombre. Un papelón de adobo. Y que no te vea la parroquia.
Espe: ¿Es contrabando?
Melchor: Es cena. Esa mujer lleva toa la vida diciendo que ella con una yema va servía.
* [«Dámelo».]
  Espe: Dámelo. Si me paran, digo que es colonia.
  Melchor: Nadie se lo va a creer, y nadie te va a decir na. Eso es Sevilla. # sfx:pickup
  ~ papelon = 1
* [«Yo no reparto».]
  Espe: Yo no reparto. Yo abro.
  Melchor: Po ábrele el apetito. En fin. Ya mando al niño.
-
-> END

=== pescao_llega ===
Dulcenombre: ¿A qué huele aquí?
Espe: Un recao de Melchor.
Dulcenombre: ¡Chiss! Detrás de la milhoja. Más pa atrás. Eso es pal gato.
Espe: ¿Usté tiene gato?
Dulcenombre: Mañana compro uno. Toma, hija, tres perras. Y tú no has visto a una confitera cenar vinagre.
Espe: Yo no he visto ni al gato.
~ papelon = 2
-> END
