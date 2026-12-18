// Pantalla de entrada: lluvia de mates y termos 3D con física. Una vez por visita.
// Forzar para mostrarla: agregar ?intro al link.
import { THREE, crearMate, crearTermo, luces, COLORES } from './modelos3d.js';
import * as CANNON from './cannon-es.js';

const forzar = new URLSearchParams(location.search).has('intro');
const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
const capa = document.getElementById('intro');

function terminar() {
  if (!capa || capa.dataset.fin) return;
  capa.dataset.fin = '1';
  capa.classList.add('saliendo');
  document.documentElement.classList.remove('con-intro');
  setTimeout(() => capa.remove(), 700);
}

if (!capa) {
  // nada
} else if ((sessionStorage.getItem('margo-intro') && !forzar) || reducir) {
  capa.remove();
  document.documentElement.classList.remove('con-intro');
} else {
  sessionStorage.setItem('margo-intro', '1');
  try { arrancar(); } catch (e) { console.error('intro', e); terminar(); }
}

function arrancar() {
  const lienzo = capa.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camara.position.set(0, 5.2, 12);
  camara.lookAt(0, 4.1, 0);
  luces(escena);

  const mundo = new CANNON.World({ gravity: new CANNON.Vec3(0, -14, 0) });
  mundo.allowSleep = true;
  const material = new CANNON.Material('m');
  mundo.addContactMaterial(new CANNON.ContactMaterial(material, material, { friction: 0.4, restitution: 0.35 }));
  const pared = (pos, rot) => {
    const b = new CANNON.Body({ mass: 0, material, shape: new CANNON.Plane() });
    b.position.set(...pos); b.quaternion.setFromEuler(...rot); mundo.addBody(b); return b;
  };
  pared([0, 0, 0], [-Math.PI / 2, 0, 0]);        // piso
  pared([0, 0, -2.5], [0, 0, 0]);                 // fondo
  pared([0, 0, 2.5], [0, Math.PI, 0]);            // frente
  const izq = pared([-6, 0, 0], [0, Math.PI / 2, 0]);
  const der = pared([6, 0, 0], [0, -Math.PI / 2, 0]);

  let anchoMedio = 6;
  function medir() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    anchoMedio = Math.tan(THREE.MathUtils.degToRad(21)) * 12 * camara.aspect * 0.92;
    izq.position.x = -anchoMedio; der.position.x = anchoMedio;
  }
  medir(); addEventListener('resize', medir);

  const celular = innerWidth < 700;
  const total = celular ? 16 : 28;
  const coloresMate = [COLORES.cuero, COLORES.crudo, COLORES.algarrobo, COLORES.negro];
  const coloresTermo = [COLORES.termoVerde, COLORES.termoNegro, COLORES.termoBordo, COLORES.termoCrudo];
  const cosas = [];

  function soltar(i) {
    const esTermo = i % 3 === 2;
    const modelo = esTermo
      ? crearTermo({ color: coloresTermo[i % coloresTermo.length] })
      : crearMate({ tipo: i % 2 ? 'imperial' : 'camionero', color: coloresMate[i % coloresMate.length] });
    const { alto, radio } = modelo.userData;
    // el cuerpo físico está centrado; el modelo tiene el origen en la base
    const envoltorio = new THREE.Group();
    modelo.position.y = -alto / 2; envoltorio.add(modelo);
    if (celular) envoltorio.scale.setScalar(0.8);
    escena.add(envoltorio);
    const s = celular ? 0.8 : 1;
    const cuerpo = new CANNON.Body({
      mass: esTermo ? 1.4 : 1, material, shape: new CANNON.Cylinder(radio * s, radio * s, alto * s, 12),
      position: new CANNON.Vec3((Math.random() * 2 - 1) * anchoMedio * 0.8, 9 + Math.random() * 3, (Math.random() - 0.5) * 2),
      angularDamping: 0.2, linearDamping: 0.05,
    });
    cuerpo.quaternion.setFromEuler(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    cuerpo.angularVelocity.set(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3);
    mundo.addBody(cuerpo);
    cosas.push({ envoltorio, cuerpo });
  }

  const inicio = performance.now();
  let soltados = 0, ultimo = inicio, vivo = true;
  function cuadro(t) {
    if (!vivo) return;
    const seg = (t - inicio) / 1000;
    while (soltados < total && seg > soltados * (2.0 / total)) soltar(soltados++);
    mundo.step(1 / 60, Math.min(0.05, (t - ultimo) / 1000), 3);
    ultimo = t;
    for (const c of cosas) { c.envoltorio.position.copy(c.cuerpo.position); c.envoltorio.quaternion.copy(c.cuerpo.quaternion); }
    renderer.render(escena, camara);
    if (seg > 2.6) capa.classList.add('con-marca');
    if (seg > 3.8) cerrar(); else requestAnimationFrame(cuadro);
  }
  function cerrar() {
    if (!vivo) return;
    vivo = false;
    removeEventListener('resize', medir);
    terminar();
    setTimeout(() => { renderer.dispose(); renderer.forceContextLoss(); }, 800);
  }
  capa.querySelector('.saltar').addEventListener('click', cerrar);
  requestAnimationFrame(cuadro);
}
