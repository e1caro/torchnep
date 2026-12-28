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
  Curro: ¡Veintiocho! ¡Niños, son veintiocho! Toma, hija, la bufanda, que esto no se paga con dinero. Bueno, y tres de duende, que tampoco somos unos tiesos.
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
  Rosario: ¡Ole tú! Eso se llama tener vergüenza. Toma la bufanda, que te hace falta en ese cuello. Y tres de duende, pa que no se diga. # sfx:tile_get
  ~ derbi = 4
-
-> END
