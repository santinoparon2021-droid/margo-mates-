// Modelos 3D de Margo Mates, hechos con geometría (sin archivos externos).
// Unidad: un mate mide ~1 de alto. Origen en la base de cada objeto.
import * as THREE from './three.module.min.js';

export const COLORES = {
  cuero: 0x8a5a34, crudo: 0xc9a57a, algarrobo: 0x5e3a22, negro: 0x2a2724,
  alpaca: 0xd5d8dc, yerba: 0x7a9a3a, yerbaOscura: 0x5d7a2a,
  termoVerde: 0x388e3c, termoNegro: 0x232323, termoBordo: 0x7a2333, termoCrudo: 0xe3d3b8,
};

const mat = (color, metal = false) => new THREE.MeshStandardMaterial({
  color, roughness: metal ? 0.3 : 0.75, metalness: metal ? 0.45 : 0.05,
});

// Perfil de calabaza (radio, alto) para LatheGeometry
const PERFIL_CAMIONERO = [[0, 0], [0.3, 0.01], [0.43, 0.12], [0.5, 0.32], [0.48, 0.52], [0.42, 0.7], [0.37, 0.82]];
const PERFIL_IMPERIAL = [[0, 0.1], [0.28, 0.11], [0.4, 0.22], [0.45, 0.42], [0.42, 0.62], [0.36, 0.78], [0.33, 0.86]];

function montanita(radio) {
  // casquete de esfera con bultitos: la "montañita" de yerba, inclinada hacia un costado
  const g = new THREE.SphereGeometry(radio, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i), z = p.getZ(i);
    const ruido = 1 + 0.06 * Math.sin(x * 37 + z * 23) + 0.05 * Math.cos(z * 41 - x * 17);
    p.setXYZ(i, x * ruido, y * 0.55 * ruido + (x / radio) * 0.12 * radio, z * ruido);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(COLORES.yerba));
  m.rotation.z = 0.25;
  return m;
}

/** Mate con virola, bombilla y montañita. tipo: 'camionero' | 'imperial'. */
export function crearMate({ tipo = 'camionero', color = COLORES.cuero, conYerba = true } = {}) {
  const grupo = new THREE.Group();
  const perfil = tipo === 'imperial' ? PERFIL_IMPERIAL : PERFIL_CAMIONERO;
  const cuerpo = new THREE.Mesh(new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), 40), mat(color));
  grupo.add(cuerpo);
  const [rBoca, yBoca] = perfil[perfil.length - 1];
  const virola = new THREE.Mesh(new THREE.CylinderGeometry(rBoca + 0.015, rBoca + 0.01, 0.14, 40, 1, true), mat(COLORES.alpaca, true));
  virola.material.side = THREE.DoubleSide;
  virola.position.y = yBoca + 0.06;
  grupo.add(virola);
  if (tipo === 'imperial') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.12, 40), mat(COLORES.alpaca, true));
    base.position.y = 0.06; grupo.add(base);
  }
  if (conYerba) {
    const y = montanita(rBoca * 0.95); y.position.y = yBoca + 0.02; grupo.add(y);
  }
  // bombilla: caño de alpaca inclinado + pico
  const bombilla = new THREE.Group();
  const cano = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.9, 12), mat(COLORES.alpaca, true));
  cano.position.y = 0.45; bombilla.add(cano);
  const pico = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.12, 12), mat(COLORES.alpaca, true));
  pico.position.set(0.04, 0.93, 0); pico.rotation.z = -0.6; bombilla.add(pico);
  bombilla.position.set(-rBoca * 0.35, yBoca - 0.35, 0);
  bombilla.rotation.z = -0.32;
  grupo.add(bombilla);
  grupo.userData = { alto: yBoca + 0.13, radio: 0.5 };
  return grupo;
}

/** Termo de 1 L: cuerpo, tapón y pico cebador. */
export function crearTermo({ color = COLORES.termoVerde } = {}) {
  const grupo = new THREE.Group();
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 1.15, 40), mat(color));
  cuerpo.position.y = 0.575; grupo.add(cuerpo);
  const hombro = new THREE.Mesh(new THREE.SphereGeometry(0.27, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(color));
  hombro.scale.y = 0.45; hombro.position.y = 1.15; grupo.add(hombro);
  const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.05, 40), mat(COLORES.alpaca, true));
  aro.position.y = 0.04; grupo.add(aro);
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 24), mat(COLORES.alpaca, true));
  cuello.position.y = 1.32; grupo.add(cuello);
  const tapon = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 24), mat(COLORES.negro));
  tapon.position.y = 1.43; grupo.add(tapon);
  // pico cebador apuntando hacia +X
  const pico = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.16, 12), mat(COLORES.negro));
  pico.position.set(0.12, 1.4, 0); pico.rotation.z = -1.1; grupo.add(pico);
  grupo.userData = { alto: 1.5, radio: 0.28, pico: new THREE.Vector3(0.2, 1.44, 0) };
  return grupo;
}

export function luces(escena) {
  escena.add(new THREE.HemisphereLight(0xf4f1e6, 0x1f3d22, 1.4));
  const sol = new THREE.DirectionalLight(0xffffff, 2.2);
  sol.position.set(3, 6, 4);
  escena.add(sol);
  const relleno = new THREE.DirectionalLight(0xc8e6c9, 0.6);
  relleno.position.set(-4, 2, -2);
  escena.add(relleno);
}

export { THREE };
