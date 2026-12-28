# Telas

Baldosas de 512 px que se repiten, hechas con `tools/sastre/telas.py` a partir de escaneos de Poly Haven (CC0). Los números están también en `telas.json`.

- `<tela>.webp`: R, G = normal (OpenGL: x a la derecha, y hacia arriba, 128 = plano), B = altura (128 = media).
- `<tela>_r.webp`: rugosidad en gris, 256 px. Solo la tienen las telas en las que cambia de verdad (columna "mapa"). En las demás basta el número.
- La rugosidad no se puede sacar de la altura: en estos escaneos no van juntas (r2 de 0,00 a 0,11).
- Repetir según UV1, que está en metros sobre el patrón (x = trama, y = hilo): `uv = uv1 / mide`.
- Los canales son datos: leer sin sRGB (`NoColorSpace`), con mipmaps y anisotropía. No llevan color.
- La normal pierde algo al comprimir (mediana de 2 a 4 grados). De lejos la baldosa se aplana en los mipmaps: compensar subiendo la rugosidad.

"Varía" es la desviación de la rugosidad vista a 0,5 mm por punto.

| índice (vértice b × 16) | tela | mide (m) | rugosidad | varía | mapa | escaneo | para |
|---|---|---|---|---|---|---|---|
| 0 | pano | 0.118 × 0.122 | 0.81 | 0.075 | sí | [caban](https://polyhaven.com/a/caban) | sotana y manteo de Ortiz |
| 1 | lana | 0.091 × 0.102 | 0.67 | 0.027 | no | [terlenka](https://polyhaven.com/a/terlenka) | lana fina, trajes |
| 2 | espiga | 0.135 × 0.116 | 0.86 | 0.034 | no | [poly_wool_herringbone](https://polyhaven.com/a/poly_wool_herringbone) | abrigos de espiga |
| 3 | lino | 0.104 × 0.111 | 0.72 | 0.063 | sí | [rough_linen](https://polyhaven.com/a/rough_linen) | camisas y lienzo |
| 4 | terciopelo | 0.119 × 0.113 | 0.73 | 0.063 | sí | [velour_velvet](https://polyhaven.com/a/velour_velvet) | terciopelo |
| 5 | saten | 0.072 × 0.084 | 0.50 | 0.020 | no | [crepe_satin](https://polyhaven.com/a/crepe_satin) | seda: faja de Ortiz, forros |
| 6 | vaquero | 0.090 × 0.081 | 0.79 | 0.033 | no | [denim_fabric_05](https://polyhaven.com/a/denim_fabric_05) | vaqueros |
| 7 | sarga | 0.080 × 0.097 | 0.79 | 0.039 | no | [denim_fabric_04](https://polyhaven.com/a/denim_fabric_04) | pantalón de trabajo de Espe |
| 8 | punto | 0.089 × 0.072 | 0.80 | 0.029 | no | [cotton_jersey](https://polyhaven.com/a/cotton_jersey) | camiseta de Espe |
| 9 | canale | 0.083 × 0.079 | 0.66 | 0.038 | no | [jogging_melange](https://polyhaven.com/a/jogging_melange) | puños y cintura de punto, calcetines |
| 10 | cuero | 0.176 × 0.177 | 0.66 | 0.165 | sí | [brown_leather](https://polyhaven.com/a/brown_leather) | cuero |
| 11 | lona | 0.087 × 0.100 | 0.81 | 0.013 | no | [stretch_poplin](https://polyhaven.com/a/stretch_poplin) | chaqueta amarilla de Espe |
| 12 | brocado | 0.253 × 0.384 | 0.72 | 0.034 | no | [floral_jacquard](https://polyhaven.com/a/floral_jacquard) | brocado |

Avisos: `pano` y `terciopelo` tienen poco relieve (3 grados de media); su aspecto depende sobre todo del brillo rasante (sheen). `canale` es un punto jaspeado: el canalé grueso va en la normal cocida de la prenda, no aquí.
