// Pantalla de entrada: lluvia de mates de Margo con física, fondo beige. Una vez por visita.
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
  setTimeout(() => capa.remove(), 800);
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
  const celular = innerWidth < 700;
  const lienzo = capa.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, celular ? 1.5 : 2));
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  luces(escena, renderer, { sombra: !celular });

  // piso que solo muestra sombras sobre el beige
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: 0.22 }));
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; escena.add(piso);

  const mundo = new CANNON.World({ gravity: new CANNON.Vec3(0, -16, 0) });
  mundo.broadphase = new CANNON.SAPBroadphase(mundo);
  mundo.allowSleep = true;
  mundo.solver.iterations = 8;
  const material = new CANNON.Material('m');
  mundo.addContactMaterial(new CANNON.ContactMaterial(material, material, { friction: 0.35, restitution: 0.45 }));
  const pared = (pos, rot) => {
    const b = new CANNON.Body({ mass: 0, material, shape: new CANNON.Plane() });
    b.position.set(...pos); b.quaternion.setFromEuler(...rot); mundo.addBody(b); return b;
  };
  pared([0, 0, 0], [-Math.PI / 2, 0, 0]);
  pared([0, 0, -3], [0, 0, 0]);
  pared([0, 0, 3], [0, Math.PI, 0]);
  const izq = pared([-6, 0, 0], [0, Math.PI / 2, 0]);
  const der = pared([6, 0, 0], [0, -Math.PI / 2, 0]);

  let anchoMedio = 6;
  function medir() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    anchoMedio = Math.tan(THREE.MathUtils.degToRad(20)) * 13 * camara.aspect * 0.95;
    izq.position.x = -anchoMedio; der.position.x = anchoMedio;
  }
  medir(); addEventListener('resize', medir);

  const total = celular ? 50 : 110;
  const coloresMate = [COLORES.cuero, COLORES.crudo, COLORES.algarrobo, COLORES.negro, COLORES.avejentado];
  const coloresTermo = [COLORES.termoVerde, COLORES.termoNegro, COLORES.termoBordo, COLORES.termoCrudo];
  const cosas = [];
  const escala = celular ? 0.78 : 0.9;

  function soltar(i) {
    const esTermo = i % 8 === 7;
    const modelo = esTermo
      ? crearTermo({ color: coloresTermo[i % coloresTermo.length] })
      : crearMate({ tipo: i % 3 === 1 ? 'imperial' : 'camionero', color: coloresMate[(i * 7) % coloresMate.length] });
    const { alto, radio } = modelo.userData;
    const envoltorio = new THREE.Group();
    modelo.position.y = -alto / 2; envoltorio.add(modelo);
    envoltorio.scale.setScalar(escala);
    escena.add(envoltorio);
    const s = escala;
    const cuerpo = new CANNON.Body({ mass: esTermo ? 1.5 : 1, material, angularDamping: 0.08, linearDamping: 0.02, sleepSpeedLimit: 0.3 });
    if (esTermo) {
      cuerpo.addShape(new CANNON.Cylinder(radio * s, radio * s, alto * s, 12));
    } else {
      // calabaza redonda (rueda) + cuello con virola
      cuerpo.addShape(new CANNON.Sphere(0.47 * s), new CANNON.Vec3(0, (0.34 - alto / 2) * s, 0));
      cuerpo.addShape(new CANNON.Cylinder(0.38 * s, 0.4 * s, 0.32 * s, 10), new CANNON.Vec3(0, (0.82 - alto / 2) * s, 0));
    }
    cuerpo.position.set((Math.random() * 2 - 1) * anchoMedio * 0.92, 12 + Math.random() * 5, (Math.random() - 0.5) * 4);
    cuerpo.velocity.set(Math.random() * 6 - 3, -2 - Math.random() * 5, Math.random() * 2 - 1);
    cuerpo.quaternion.setFromEuler(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    cuerpo.angularVelocity.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7);
    mundo.addBody(cuerpo);
    cosas.push({ envoltorio, cuerpo });
  }

  // a mitad de la caída, un golpe desde abajo hace saltar la pila
  function golpe() {
    const centro = new CANNON.Vec3((Math.random() - 0.5) * anchoMedio, -0.5, 0);
    for (const { cuerpo } of cosas) {
      const d = cuerpo.position.vsub(centro); const dist = Math.max(1, d.length());
      if (dist > 9) continue;
      d.normalize();
      const fuerza = 11 / Math.sqrt(dist);
      cuerpo.wakeUp();
      cuerpo.applyImpulse(new CANNON.Vec3(d.x * fuerza, Math.abs(d.y) * fuerza + 6, d.z * fuerza * 0.5));
      cuerpo.angularVelocity.set(Math.random() * 16 - 8, Math.random() * 16 - 8, Math.random() * 16 - 8);
    }
  }

  const inicio = performance.now();
  let soltados = 0, ultimo = inicio, vivo = true, golpeado = false, sim = 0;
  const DURA_LLUVIA = 2.6, GOLPE = 2.9, MARCA = 3.6, FIN = 5.0;
  function cuadro(t) {
    if (!vivo) return;
    // la línea de tiempo sigue al tiempo simulado: en un celular lento se ve completa, no cortada
    const real = Math.max(0, (t - inicio) / 1000);
    const dt = Math.min(0.05, Math.max(0, (t - ultimo) / 1000));
    ultimo = t;
    mundo.step(1 / 60, dt, 4);
    sim += dt;
    const seg = sim;
    while (soltados < total && seg > soltados * (DURA_LLUVIA / total)) soltar(soltados++);
    if (!golpeado && seg > GOLPE) { golpeado = true; golpe(); }
    for (const c of cosas) { c.envoltorio.position.copy(c.cuerpo.position); c.envoltorio.quaternion.copy(c.cuerpo.quaternion); }
    // cámara que se acerca y se mece apenas
    const k = Math.min(1, seg / FIN);
    camara.position.set(Math.sin(seg * 0.7) * 0.6, 6.6 - k * 0.6, 14 - k * 1.5);
    camara.lookAt(0, 5.1, 0);
    renderer.render(escena, camara);
    if (seg > MARCA) capa.classList.add('con-marca');
    if (seg > FIN || real > 8) cerrar(); else requestAnimationFrame(cuadro);
  }
  function cerrar() {
    if (!vivo) return;
    vivo = false;
    removeEventListener('resize', medir);
    terminar();
    setTimeout(() => { renderer.dispose(); renderer.forceContextLoss(); }, 900);
  }
  capa.querySelector('.saltar').addEventListener('click', cerrar);
  requestAnimationFrame(cuadro);
}
