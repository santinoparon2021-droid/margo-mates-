// Portada: mate con montañita y termo que lo ceba, en loop (3D).
import { THREE, crearMate, crearTermo, luces, COLORES } from './modelos3d.js';

const caja = document.getElementById('mate-hero');
if (caja) { try { iniciar(); } catch (e) { caja.remove(); } }

function iniciar() {
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lienzo = document.createElement('canvas');
  lienzo.setAttribute('aria-label', 'Termo cebando un mate con la montañita de yerba');
  lienzo.setAttribute('role', 'img');
  caja.appendChild(lienzo);
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camara.position.set(0.3, 2.3, 6.2);
  camara.lookAt(0.3, 0.95, 0);
  luces(escena);

  const todo = new THREE.Group(); escena.add(todo);
  const mate = crearMate({ tipo: 'camionero', color: COLORES.cuero });
  mate.scale.setScalar(1.25); mate.rotation.y = 0.5;
  todo.add(mate);
  const bocaMate = new THREE.Vector3(0.12, 1.15, 0); // dónde cae el agua (lado de la montañita)

  // termo: pivote a media altura para que se incline como al cebar
  const pivote = new THREE.Group(); pivote.position.set(1.3, 1.35, 0); todo.add(pivote);
  const termo = crearTermo({ color: COLORES.termoVerde });
  termo.rotation.y = Math.PI;            // pico mirando hacia el mate
  termo.position.y = -0.75; termo.scale.setScalar(0.95);
  pivote.add(termo);
  const puntaPico = new THREE.Object3D(); puntaPico.position.copy(termo.userData.pico); termo.add(puntaPico);

  // chorro de agua
  const chorro = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.035, 1, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.75, roughness: 0.1 }));
  chorro.visible = false; todo.add(chorro);

  // vapor
  const texVapor = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();
  const vapores = Array.from({ length: 10 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texVapor, transparent: true, opacity: 0, depthWrite: false }));
    s.userData.fase = i / 10; todo.add(s); return s;
  });

  function medir() {
    const w = caja.clientWidth, h = caja.clientHeight;
    renderer.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix();
  }
  medir(); new ResizeObserver(medir).observe(caja);

  const CICLO = 5.2; // seg: sube 1.1, ceba 1.8, baja 1.1, pausa 1.2
  const suave = (x) => x * x * (3 - 2 * x);
  const a = new THREE.Vector3(), b = new THREE.Vector3();

  function pintar(t) {
    const s = t % CICLO;
    let incl = 0;
    if (s < 1.1) incl = suave(s / 1.1);
    else if (s < 2.9) incl = 1;
    else if (s < 4.0) incl = 1 - suave((s - 2.9) / 1.1);
    pivote.rotation.z = incl * 2.05;
    pivote.position.y = 1.35 + incl * 0.55;
    pivote.position.x = 1.3 - incl * 0.15;
    todo.rotation.y = Math.sin(t * 0.4) * 0.18;

    const cebando = s > 1.0 && s < 3.0;
    chorro.visible = cebando;
    if (cebando) {
      todo.updateMatrixWorld();
      puntaPico.getWorldPosition(a); todo.worldToLocal(a);
      b.copy(bocaMate);
      const largo = a.distanceTo(b);
      chorro.position.copy(a).add(b).multiplyScalar(0.5);
      chorro.scale.set(1, largo, 1);
      chorro.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    }
    vapores.forEach((v) => {
      const f = (t * 0.35 + v.userData.fase) % 1;
      v.position.set(0.05 + Math.sin(f * 6 + v.userData.fase * 9) * 0.12, 1.25 + f * 1.1, Math.cos(f * 5) * 0.08);
      v.scale.setScalar(0.25 + f * 0.45);
      v.material.opacity = Math.sin(f * Math.PI) * (s > 1.4 && s < 4.6 ? 0.55 : 0.18);
    });
    renderer.render(escena, camara);
  }

  if (reducir) { pintar(2); return; }
  let visible = true, corriendo = false;
  const t0 = performance.now();
  const arrancar = () => { if (!corriendo && visible && !document.hidden) { corriendo = true; requestAnimationFrame(loop); } };
  function loop(ahora) {
    if (!visible || document.hidden) { corriendo = false; return; }
    pintar((ahora - t0) / 1000);
    requestAnimationFrame(loop);
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; arrancar(); }).observe(caja);
  document.addEventListener('visibilitychange', arrancar);
  arrancar();
}
