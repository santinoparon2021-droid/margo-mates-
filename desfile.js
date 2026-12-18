// Fila de mates y termos MRG en 3D que desfilan solos de costado, girando despacio.
import { THREE, crearMate, crearTermo, luces, COLORES } from './modelos3d.js';

const caja = document.getElementById('desfile');
if (caja) { try { iniciar(); } catch (e) { console.error('desfile', e); caja.remove(); } }

function iniciar() {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lienzo = document.createElement('canvas');
  caja.appendChild(lienzo);
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(26, 1, 0.1, 80);
  camara.position.set(0, 1.5, 11);
  camara.lookAt(0, 0.75, 0);
  luces(escena, renderer);

  const coloresMate = [COLORES.cuero, COLORES.crudo, COLORES.negro, COLORES.avejentado, COLORES.algarrobo];
  const coloresTermo = [COLORES.termoVerde, COLORES.termoNegro, COLORES.termoBordo, COLORES.termoCrudo];
  const SEP = 1.75, N = 14;            // separación y cantidad de piezas en la fila
  const largo = SEP * N;
  const piezas = [];
  for (let i = 0; i < N; i++) {
    const m = i % 3 === 2
      ? crearTermo({ color: coloresTermo[(i / 3 | 0) % coloresTermo.length] })
      : crearMate({ tipo: i % 2 ? 'imperial' : 'camionero', color: coloresMate[i % coloresMate.length] });
    if (m.userData.alto > 1.2) m.scale.setScalar(0.82);
    const g = new THREE.Group(); g.add(m);
    g.position.x = -largo / 2 + i * SEP;
    g.rotation.y = i * 0.9;
    escena.add(g); piezas.push(g);
  }

  function medir() {
    const w = caja.clientWidth, h = caja.clientHeight;
    renderer.setSize(w, h, false); camara.aspect = w / h;
    // que entren ~6 piezas en compu y ~3 en celular, ocupando el alto de la franja
    const anchoVisible = w < 700 ? 6 : 13;
    const z = (anchoVisible / 2) / (Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)) * camara.aspect);
    camara.position.set(0, 0.55 + z * 0.08, z); camara.lookAt(0, 0.7, 0);
    camara.updateProjectionMatrix();
  }
  medir(); new ResizeObserver(medir).observe(caja);

  let ultimo = performance.now();
  function pintar(ahora) {
    const dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora;
    const t = ahora / 1000;
    piezas.forEach((g, i) => {
      g.position.x -= dt * 0.9;
      if (g.position.x < -largo / 2) g.position.x += largo;   // vuelve a entrar por la derecha
      g.rotation.y += dt * 0.7;
      g.position.y = Math.sin(t * 1.6 + i) * 0.06;             // saltito suave
    });
    renderer.render(escena, camara);
  }

  if (quieto) { pintar(performance.now()); return; }
  let visible = true, corriendo = false;
  const arrancar = () => { if (!corriendo && visible && !document.hidden) { corriendo = true; ultimo = performance.now(); requestAnimationFrame(loop); } };
  function loop(ahora) {
    if (!visible || document.hidden) { corriendo = false; return; }
    pintar(ahora); requestAnimationFrame(loop);
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; arrancar(); }).observe(caja);
  document.addEventListener('visibilitychange', arrancar);
  arrancar();
}
