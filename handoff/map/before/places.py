"""Hand-made choices for the districts that are built from the plan (metres in the district's own file, after rot and at)."""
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
          (-81.5, -4.3, -69.4, 7.7), (-77.2, 7.6, -73.8, 11.2), (-69.6, 1.2, -65.6, 6.0)],   # the corral de vecinos, its way in, its store room
    wall=[(-90, -58.5, 10, -49.2)],         # the city wall
    skip=[(-49, -57, -40.4, -54.6), (-6, 119.9, 30, 122.5)],   # the postigo; the Puerta del Perdón: the district builds these
  ),
}
