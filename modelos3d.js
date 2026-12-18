// Modelos 3D de Margo Mates, hechos con geometría (sin archivos externos).
// Unidad: un mate mide ~1 de alto. Origen en la base de cada objeto.
import * as THREE from './three.module.min.js';
import { RoomEnvironment } from './room-environment.js';

export const COLORES = {
  cuero: 0x8a5a34, crudo: 0xc9a57a, algarrobo: 0x5e3a22, negro: 0x2a2724, avejentado: 0x6b4a33,
  alpaca: 0xdfe2e6, yerba: 0x7a9a3a,
  termoVerde: 0x388e3c, termoNegro: 0x232323, termoBordo: 0x7a2333, termoCrudo: 0xe3d3b8,
};

const cache = new Map();
const una = (clave, crear) => { if (!cache.has(clave)) cache.set(clave, crear()); return cache.get(clave); };

const hex = (c) => '#' + c.toString(16).padStart(6, '0');

/** Textura de cuero con grano, costuras y el "MRG" de Margo grabado. */
function texturaCuero(color) {
  return una('tex' + color, () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = hex(color); g.fillRect(0, 0, 512, 256);
    // grano del cuero
    for (let i = 0; i < 5000; i++) {
      const claro = Math.random() > 0.5;
      g.fillStyle = claro ? 'rgba(255,240,220,.07)' : 'rgba(30,15,5,.10)';
      g.fillRect(Math.random() * 512, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 2);
    }
    // vetas suaves
    g.strokeStyle = 'rgba(25,12,4,.12)'; g.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) {
      g.beginPath(); let x = Math.random() * 512, y = Math.random() * 256; g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += Math.random() * 40 - 20; y += Math.random() * 18 - 9; g.lineTo(x, y); }
      g.stroke();
    }
    // costura vertical
    g.strokeStyle = 'rgba(240,225,200,.55)'; g.setLineDash([6, 6]); g.lineWidth = 2;
    g.beginPath(); g.moveTo(400, 40); g.lineTo(400, 220); g.stroke(); g.setLineDash([]);
    // grabado MRG (dos veces alrededor del mate)
    g.font = '700 46px "Bricolage Grotesque", system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const x of [128, 384]) {
      g.fillStyle = 'rgba(255,235,205,.22)'; g.fillText('MRG', x + 1, 151);
      g.fillStyle = 'rgba(20,10,3,.55)'; g.fillText('MRG', x, 150);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  });
}

const matCuero = (color) => una('cuero' + color, () => {
  const t = texturaCuero(color);
  return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.6, roughness: 0.68, metalness: 0 });
});
const matMetal = () => una('metal', () => new THREE.MeshStandardMaterial({ color: COLORES.alpaca, roughness: 0.22, metalness: 0.95 }));
const matLiso = (color, rough = 0.45) => una('liso' + color + rough, () => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.15 }));
const matYerba = () => una('yerba', () => new THREE.MeshStandardMaterial({ color: COLORES.yerba, roughness: 0.95 }));

// Perfiles de calabaza suavizados con curva
function perfil(puntos) {
  const curva = new THREE.SplineCurve(puntos.map(([r, y]) => new THREE.Vector2(r, y)));
  return curva.getPoints(28);
}
const PERFILES = {
  camionero: () => una('pc', () => perfil([[0.001, 0], [0.26, 0.015], [0.42, 0.1], [0.5, 0.3], [0.49, 0.5], [0.43, 0.68], [0.37, 0.82]])),
  imperial: () => una('pi', () => perfil([[0.001, 0.1], [0.27, 0.115], [0.4, 0.22], [0.455, 0.42], [0.42, 0.62], [0.36, 0.78], [0.33, 0.86]])),
};

function geoMontanita(radio) {
  return una('mont' + radio.toFixed(3), () => {
    const g = new THREE.SphereGeometry(radio, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ruido = 1 + 0.07 * Math.sin(x * 47 + z * 29) + 0.05 * Math.cos(z * 53 - x * 19) + 0.03 * Math.sin(y * 80);
      p.setXYZ(i, x * ruido, y * 0.6 * ruido + (x / radio) * 0.14 * radio, z * ruido);
    }
    g.computeVertexNormals();
    return g;
  });
}

const sombras = (grupo) => grupo.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

/** Mate con virola, bombilla y montañita. tipo: 'camionero' | 'imperial'. */
export function crearMate({ tipo = 'camionero', color = COLORES.cuero, conYerba = true } = {}) {
  const grupo = new THREE.Group();
  const pts = PERFILES[tipo === 'imperial' ? 'imperial' : 'camionero']();
  const geo = una('lathe' + tipo, () => new THREE.LatheGeometry(pts, 48));
  const cuerpo = new THREE.Mesh(geo, matCuero(color));
  cuerpo.rotation.y = Math.random() * Math.PI * 2;
  grupo.add(cuerpo);
  const { x: rBoca, y: yBoca } = pts[pts.length - 1];
  // virola de alpaca con borde redondeado
  const virola = new THREE.Mesh(una('vir' + tipo, () => new THREE.CylinderGeometry(rBoca + 0.018, rBoca + 0.012, 0.15, 48, 1, true)), matMetal());
  virola.material.side = THREE.DoubleSide;
  virola.position.y = yBoca + 0.06; grupo.add(virola);
  const borde = new THREE.Mesh(una('bor' + tipo, () => new THREE.TorusGeometry(rBoca + 0.016, 0.018, 8, 48)), matMetal());
  borde.rotation.x = Math.PI / 2; borde.position.y = yBoca + 0.135; grupo.add(borde);
  if (tipo === 'imperial') {
    const base = new THREE.Mesh(una('base', () => new THREE.CylinderGeometry(0.3, 0.35, 0.12, 48)), matMetal());
    base.position.y = 0.06; grupo.add(base);
  }
  if (conYerba) {
    const y = new THREE.Mesh(geoMontanita(rBoca * 0.97), matYerba());
    y.rotation.z = 0.25; y.position.y = yBoca + 0.02; grupo.add(y);
  }
  // bombilla de alpaca: caño + pico + virolita
  const bombilla = new THREE.Group();
  const cano = new THREE.Mesh(una('cano', () => new THREE.CylinderGeometry(0.026, 0.026, 0.9, 12)), matMetal());
  cano.position.y = 0.45; bombilla.add(cano);
  const pico = new THREE.Mesh(una('pico', () => new THREE.CylinderGeometry(0.02, 0.03, 0.12, 12)), matMetal());
  pico.position.set(0.04, 0.93, 0); pico.rotation.z = -0.6; bombilla.add(pico);
  const anillo = new THREE.Mesh(una('anillo', () => new THREE.TorusGeometry(0.032, 0.012, 6, 16)), matMetal());
  anillo.rotation.x = Math.PI / 2; anillo.position.y = 0.72; bombilla.add(anillo);
  bombilla.position.set(-rBoca * 0.35, yBoca - 0.35, 0); bombilla.rotation.z = -0.32;
  grupo.add(bombilla);
  sombras(grupo);
  grupo.userData = { alto: yBoca + 0.15, radio: 0.5, boca: rBoca };
  return grupo;
}

/** Termo de 1 L: cuerpo, tapón y pico cebador. */
export function crearTermo({ color = COLORES.termoVerde } = {}) {
  const grupo = new THREE.Group();
  const m = matLiso(color, 0.38);
  const cuerpo = new THREE.Mesh(una('tcu', () => new THREE.CylinderGeometry(0.27, 0.27, 1.15, 48)), m);
  cuerpo.position.y = 0.575; grupo.add(cuerpo);
  const hombro = new THREE.Mesh(una('tho', () => new THREE.SphereGeometry(0.27, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2)), m);
  hombro.scale.y = 0.45; hombro.position.y = 1.15; grupo.add(hombro);
  const aro = new THREE.Mesh(una('tar', () => new THREE.CylinderGeometry(0.275, 0.275, 0.05, 48)), matMetal());
  aro.position.y = 0.04; grupo.add(aro);
  const cuello = new THREE.Mesh(una('tcue', () => new THREE.CylinderGeometry(0.12, 0.14, 0.12, 24)), matMetal());
  cuello.position.y = 1.32; grupo.add(cuello);
  const tapon = new THREE.Mesh(una('tta', () => new THREE.CylinderGeometry(0.13, 0.13, 0.12, 24)), matLiso(COLORES.negro, 0.6));
  tapon.position.y = 1.43; grupo.add(tapon);
  const pico = new THREE.Mesh(una('tpi', () => new THREE.CylinderGeometry(0.03, 0.05, 0.16, 12)), matLiso(COLORES.negro, 0.6));
  pico.position.set(0.12, 1.4, 0); pico.rotation.z = -1.1; grupo.add(pico);
  sombras(grupo);
  grupo.userData = { alto: 1.5, radio: 0.28, pico: new THREE.Vector3(0.2, 1.44, 0) };
  return grupo;
}

/** Luces + reflejos de ambiente (para que el metal brille). sombra: activar sombras del sol. */
export function luces(escena, renderer, { sombra = false } = {}) {
  if (renderer) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const pmrem = new THREE.PMREMGenerator(renderer);
    escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    escena.environmentIntensity = 0.55;
    pmrem.dispose();
  }
  escena.add(new THREE.HemisphereLight(0xfff6e6, 0x6b5a40, 0.9));
  const sol = new THREE.DirectionalLight(0xfff1dc, 2.4);
  sol.position.set(1.5, 14, 3);
  if (sombra && renderer) {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 8, bottom: -8, near: 1, far: 40 });
    sol.shadow.bias = -0.0005;
  }
  escena.add(sol);
  const relleno = new THREE.DirectionalLight(0xc8e6c9, 0.5);
  relleno.position.set(-5, 3, -2);
  escena.add(relleno);
  return sol;
}

export { THREE };
