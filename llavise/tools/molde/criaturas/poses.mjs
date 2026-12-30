// How each creature stands for its photographs (bone: [x, y, z] turned from the bind pose, YXZ), and the parts that are photographed on their own, nearer: [bone or point, dy, dz, side of the cube in metres]
export const POSES = {
  lagarto: { armL: [0, 0, 0.62], armR: [0, 0, -0.62], jaw: [0.26, 0, 0], thL: [0, 0, 0.12], thR: [0, 0, -0.12] },
  giganta: { armL: [0, 0, 0.62], armR: [0, 0, -0.62], thL: [0, 0, 0.1], thR: [0, 0, -0.1], jaw: [0.16, 0, 0] },
  cuelebre: { jaw: [0.3, 0, 0] },
  mateo: { jaw: [0.16, 0, 0] }, cabeza: { jaw: [0.2, 0, 0] }, susona: { jaw: [0.2, 0, 0] },
};
