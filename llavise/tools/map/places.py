"""Hand-made choices for the districts that are built from the plan (metres in the district's own file, after rot and at).

A key that build.py does not know yet is a new place. How to add one: README.md beside this file."""
PLACES = {
  # rot 150: the Alcázar wall along the Callejón del Agua lies on x and the gardens are at -z.
  # at: puts the gap in that wall at the corner of Calle Pimienta where chapter 1 has its postigo, (-45, -55).
  'santacruz': dict(
    rot=150, at=(-4.5, 25.1), r=130, main='Callejón del Agua',
    play=[(-70.5, -56.2, 9.5, -36.9),        # Callejón del Agua, along the wall
          (-70.5, -41, 17.3, 20.1),          # Justino de Neve, Pimienta, Susona, the Callejón up to Doña Elvira
          (-86.5, 8, -54.5, 31.1),           # Plaza de los Venerables
          (-60, 11, 12, 53.1),               # Calle Gloria, Plaza de Doña Elvira
          (-2, 49, 26, 95),                  # Calle Rodrigo Caro
          (-18.5, 91, 33.5, 120.6)],         # Plaza de la Alianza
    void=[(-56.2, -91.4, -33.8, -56.2),      # the courtyard that is on no map
          (-81.5, -4.3, -69.4, 7.7), (-77.2, 7.6, -73.8, 11.2), (-69.6, 1.2, -65.6, 6.0),   # the corral de vecinos, its way in, its store room
          (-6, 120.6, 30, 124)],                   # the cathedral's wall and door
    wall=[(-90, -58.5, 10, -49.2)],         # the city wall
    skip=[(-49, -57, -40.4, -54.6), (-6, 119.9, 30, 122.5)],   # the postigo; the Puerta del Perdón: the district builds these
  ),
  # Sierpes from the Royal Prison to Rivero, the way round by Jovellanos, Tetuán and the Pasaje del Ateneo, and the block of Cerrajería and Rivero.
  'sierpes': dict(
    play=[(-12, 134, 16, 155), (-25, 125, 10, 143), (-24, 56, 10, 128),                 # Entre Cárceles, Sierpes up to Sagasta
          (-84, 50, 4, 69), (-83, -21.6, -62, 69), (-72, -22, 0, -4),                   # Jovellanos, Tetuán, Pasaje del Ateneo
          (-14, -40, 10, 60), (-9, -42, 12, -36), (-6, -84, 12, -36),                   # Sierpes again
          (-2, -88, 42, -70), (29, -84, 42, -60), (-2, -50, 42, -34), (32, -70, 40, -40)],   # Rivero, Almirante Torralva, Cerrajería, and the burrow between the last two
    cut=[(33.2, -68, 38.8, -42)],
    void=[(-52, -90, -7.5, -43), (36, -31, 66.2, 59.4), (24, 25.5, 38, 32.5), (35, -36.5, 54, -22.5)],   # the hoard; the sewer and its two ramps
    skip=[(35.3, -42.5, 39.7, -37)]),       # where the way up from the sewer comes out in Cerrajería
  # at: puts the middle of Alfonso XII on x = 0 and the real place of the gate at z = -48, where chapter 12 has it.
  'puertareal': dict(
    at=(2.2, -46),
    play=[(-9.5, -25.5, 10, 42), (3, 24, 24, 36), (-36, -5, -3, 26), (-22, -28, -3, -15),   # Alfonso XII; the mouths of Redes, Bailén, Gravina
          (-6, -50, 24, -24), (16, -34, 36, -20), (16, -57, 36, -42), (-38, -20, -9.5, 15)],   # the square, Antonio Salado, Goles, the fallen block
    cut=[(-17, -20, -10.3, 2.6), (-23, -20, -16.9, 5.4), (-30, -20, -22.9, 10), (-38, -20, -29.9, 14.6)],   # the block between Gravina and Bailén, fallen down
    void=[(-40, -60, -2.6, -24.9), (-40, -27, -20.9, -12), (-2.7, -60, 8.4, -47.9)],        # the organ's terrace on the site of San Laureano; the gate
    wall=[(8, -56, 37, -48.6)]),            # the city wall along Goles
  # The whole promenade laid along z, its axis on x = 0: the south end, where the Roman columns stand, at z = 0, and the north end, with
  # the lions, at about z = -400. The map does not have the columns themselves: the district puts them on the axis.
  'alameda': dict(name='Alameda de Hércules', anchor=(37.39705, -5.99400), rot=7.5, r=230, win=(-110, -470, 110, 75), main='Alameda de Hércules', street=19,
    play=[(-52, -418, 50, 30)]),
  # Calle Troya laid along z, the corner with Calle Betis (where the tile of the book is) at 0, 0, the river at -z. The map has a building
  # called «Corral La Casa de Monipodio» at x 14..29, z 8..38, with a courtyard in it: ours stands on that one, and reaches the street.
  'monipodio': dict(name='Calle Troya', anchor=(37.381858, -5.998454), rot=58, at=(0, 0), r=75, main='Calle Troya',
    play=[(-3, 4, 4, 58), (-13, 33, 0, 47), (0, 46, 12, 56), (-16, -9, 34, 12)],      # Troya; the mouths of Pureza and Fortaleza; Betis
    void=[(2.0, 9.5, 29.5, 47.2)]),       # the house, its roofs and the yard of the well
}
