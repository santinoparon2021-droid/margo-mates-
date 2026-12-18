// Interfaz de las webs de Margo Mates. Usa window.CATALOGO, window.Tienda y window.MODO.
(function () {
  const MODO = window.MODO || 'minorista';
  const T = window.Tienda, C = window.CATALOGO;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const todos = C.categorias.flatMap((c) => c.productos.map((p) => ({ ...p, cat: c.id })));
  const porId = Object.fromEntries(todos.map((p) => [p.id, p]));
  const SIN_FOTO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#e3d3b8"/><text x="5" y="6" font-size="2" text-anchor="middle" fill="#8a5a34">Margo</text></svg>');

  // Imagen con respaldo: thumbnail → original → placeholder
  window.fotoFalla = (img) => {
    const p = porId[img.dataset.id];
    if (p && p.imgGrande && img.src !== p.imgGrande) img.src = p.imgGrande; else { img.onerror = null; img.src = SIN_FOTO; }
  };
  const foto = (p, cls = '') => `<img class="${cls}" src="${esc(p.img || p.imgGrande || SIN_FOTO)}" data-id="${p.id}" alt="${esc(p.nombre)}" loading="lazy" onerror="fotoFalla(this)">`;
  const precioHTML = (p) => MODO === 'mayorista'
    ? `${T.plata(T.precioFinal(p, MODO))}<s>${T.plata(p.precio)}</s>`
    : T.plata(p.precio);

  // ---------- carrito ----------
  let carrito = [];
  try { carrito = JSON.parse(localStorage.getItem(T.claveCarrito(MODO)) || '[]').filter((i) => porId[i.id]); } catch (e) { carrito = []; }
  const items = () => carrito.map((i) => ({ prod: porId[i.id], cant: i.cant }));
  const guardar = () => { localStorage.setItem(T.claveCarrito(MODO), JSON.stringify(carrito)); pintarCarrito(); };
  function agregar(id, cant = 1) {
    const it = carrito.find((i) => i.id === id);
    if (it) it.cant += cant; else carrito.push({ id, cant });
    guardar(); aviso(`Agregaste ${porId[id].nombre}`);
  }
  function cambiar(id, d) {
    const it = carrito.find((i) => i.id === id); if (!it) return;
    it.cant += d; if (it.cant <= 0) carrito = carrito.filter((i) => i.id !== id);
    guardar();
  }

  function pintarCarrito() {
    const its = items(), total = T.totalCarrito(its, MODO), falta = T.faltaMinimo(total, MODO);
    const n = its.reduce((s, i) => s + i.cant, 0);
    $('#contador').textContent = n || '';
    $('#lista-carrito').innerHTML = its.length ? its.map((i) => `
      <div class="item">${foto(i.prod)}
        <div><div class="nom">${esc(i.prod.nombre)}</div>
          <div class="cant"><button type="button" data-menos="${i.prod.id}" aria-label="Quitar uno">−</button>${i.cant}<button type="button" data-mas="${i.prod.id}" aria-label="Agregar uno">+</button></div></div>
        <strong>${T.plata(T.precioFinal(i.prod, MODO) * i.cant)}</strong></div>`).join('')
      : '<p class="vacio">Tu carrito está vacío. Elegí tus productos del catálogo.</p>';
    $('#total').textContent = T.plata(total);
    const btn = $('#enviar');
    btn.disabled = !its.length || falta > 0;
    if (MODO === 'mayorista') {
      const pct = Math.min(100, (total / T.CONFIG.minimoMayorista) * 100);
      $('#barra-min span').style.width = pct + '%';
      $('#falta').textContent = falta > 0 ? `Te faltan ${T.plata(falta)} para llegar a la compra mínima de ${T.plata(T.CONFIG.minimoMayorista)}` : '¡Llegaste a la compra mínima!';
    }
  }

  // ---------- catálogo ----------
  // Arranca mostrando las categorías: los productos aparecen al elegir una (o al buscar).
  let catActiva = null, texto = '';
  const normal = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const catDe = Object.fromEntries(C.categorias.flatMap((c) => c.productos.map((p) => [p.id, c])));
  const ICONO_CARRITO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.6 12.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.5L21 8H6"/></svg>';
  function tarjeta(p) {
    const c = catDe[p.id];
    return `<article class="prod cat-${c.id}"><button type="button" class="ver" data-ver="${p.id}"><div class="foto-prod">${foto(p)}<span class="tag">${esc(c.nombre)}</span></div>
      <div class="info"><h4>${esc(p.nombre)}</h4><div class="precio">${precioHTML(p)}</div></div></button>
      <button type="button" class="agregar" data-agregar="${p.id}">${ICONO_CARRITO}Agregar</button></article>`;
  }
  function tarjetaCategoria(c) {
    const p = c.productos.find((x) => x.img) || c.productos[0];
    const n = c.productos.length;
    return `<button type="button" class="cat-tarjeta cat-${c.id}" data-cat="${c.id}">${foto(p)}<span><strong>${esc(c.nombre)}</strong><small>${n} ${n === 1 ? 'producto' : 'productos'}</small></span></button>`;
  }
  function marcarChips() {
    document.querySelectorAll('#chips button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === catActiva));
  }
  function pintarCatalogo() {
    const q = normal(texto.trim());
    const caja = $('#productos');
    if (!q && !catActiva) {
      caja.innerHTML = `<div class="elegir"><h3>Elegí qué estás buscando</h3><div class="cats-grilla">${C.categorias.map(tarjetaCategoria).join('')}</div></div>`;
      return;
    }
    let html = '';
    C.categorias.forEach((c) => {
      if (!q && c.id !== catActiva) return;
      const ps = c.productos.filter((p) => !q || normal(p.nombre + ' ' + p.desc).includes(q));
      if (ps.length) html += `<h3 class="cat-titulo">${esc(c.nombre)}</h3><div class="grilla">${ps.map(tarjeta).join('')}</div>`;
    });
    const volver = '<button type="button" class="volver-cats" data-cat="">‹ Ver otras categorías</button>';
    caja.innerHTML = volver + (html || `<p class="vacio">No encontramos "${esc(texto)}". Probá con otra palabra, por ejemplo "camionero" o "termolar".</p>`);
  }
  $('#chips').innerHTML = C.categorias.map((c) => `<button type="button" data-cat="${c.id}" aria-pressed="false">${esc(c.nombre)}</button>`).join('');

  // ---------- los más elegidos (flyers que giran) ----------
  const elegidos = $('#elegidos');
  if (elegidos) {
    const ids = elegidos.dataset.ids.split(',').filter((id) => porId[id]);
    const flyer = (id) => { const p = porId[id], c = catDe[id];
      return `<article class="flyer cat-${c.id}"><span class="dest-etiqueta">Más elegido</span><h3>${esc(p.nombre)}</h3><p class="flyer-precio">${T.plata(T.precioFinal(p, MODO))}</p>${foto(p)}<div class="flyer-acciones"><button type="button" class="btn dest-btn" data-ver="${id}">Ver</button><button type="button" class="btn flyer-agregar" data-agregar="${id}">${ICONO_CARRITO}Agregar</button></div></article>`; };
    const fila = ids.map(flyer).join('');
    elegidos.innerHTML = `<div class="elegidos-pista">${fila}${fila.replace(/<article class="flyer/g, '<article aria-hidden="true" class="flyer')}</div>`;
  }

  document.querySelectorAll('img[data-foto]').forEach((img) => { const p = porId[img.dataset.foto]; if (p) { img.dataset.id = p.id; img.src = p.imgGrande || p.img; img.onerror = () => fotoFalla(img); } });
  document.querySelectorAll('[data-precio]').forEach((el) => { const p = porId[el.dataset.precio]; if (p) el.textContent = (el.hasAttribute('data-desde') ? 'Desde ' : '') + T.plata(T.precioFinal(p, MODO)); });

  // ---------- slider de más vendidos y promos ----------
  const dest = $('#destacados');
  if (dest) {
    const pista = $('#dest-pista'), slides = [...pista.children], puntos = $('#dest-puntos');
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    puntos.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Ver ${i + 1} de ${slides.length}"></button>`).join('');
    let actual = 0, pausa = false;
    const ir = (i) => {
      actual = (i + slides.length) % slides.length;
      pista.style.transform = `translateX(${-actual * 100}%)`;
      slides.forEach((s, j) => s.setAttribute('aria-hidden', j !== actual));
      [...puntos.children].forEach((b, j) => b.setAttribute('aria-current', j === actual));
    };
    dest.querySelector('.ant').addEventListener('click', () => ir(actual - 1));
    dest.querySelector('.sig').addEventListener('click', () => ir(actual + 1));
    puntos.addEventListener('click', (e) => { const i = [...puntos.children].indexOf(e.target); if (i >= 0) ir(i); });
    dest.addEventListener('mouseenter', () => { pausa = true; });
    dest.addEventListener('mouseleave', () => { pausa = false; });
    dest.addEventListener('focusin', () => { pausa = true; });
    dest.addEventListener('focusout', () => { pausa = false; });
    // deslizar con el dedo
    let x0 = null;
    dest.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    dest.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) ir(actual + (e.clientX < x0 ? 1 : -1)); x0 = null; });
    ir(0);
    if (!quieto) setInterval(() => { if (!pausa && !document.hidden) ir(actual + 1); }, 4500);
  }

  // flechas de la barra de categorías
  document.querySelectorAll('[data-scroll-cats]').forEach((b) => b.addEventListener('click', () => {
    $('#chips').scrollBy({ left: Number(b.dataset.scrollCats) * 260, behavior: 'smooth' });
  }));

  // ---------- modal ----------
  let enModal = null;
  function abrirModal(id) {
    const p = porId[id]; enModal = id;
    $('#modal-cont').innerHTML = `${foto(p)}<div class="det"><h3 id="modal-titulo">${esc(p.nombre)}</h3>
      <div class="precio">${precioHTML(p)}</div>${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ''}
      <button type="button" class="btn btn-primario" data-agregar="${p.id}" data-cerrar-modal>Agregar al carrito</button></div>`;
    $('#modal-cont img').src = p.imgGrande || p.img;
    $('#modal').classList.add('abierto'); $('#velo').classList.add('abierto');
    $('#modal .cerrar').focus();
  }
  function cerrarTodo() {
    $('#modal').classList.remove('abierto'); $('#panel').classList.remove('abierto'); $('#velo').classList.remove('abierto'); enModal = null;
  }
  const abrirCarrito = () => { $('#panel').classList.add('abierto'); $('#velo').classList.add('abierto'); };

  let tAviso;
  function aviso(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('visible'); clearTimeout(tAviso); tAviso = setTimeout(() => t.classList.remove('visible'), 1800); }

  // ---------- eventos ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-agregar],[data-ver],[data-mas],[data-menos],[data-cat],[data-cerrar],#velo,#abrir-carrito');
    if (!el) return;
    if (el.dataset.agregar) { agregar(el.dataset.agregar); if (el.hasAttribute('data-cerrar-modal')) cerrarTodo(); }
    else if (el.dataset.ver) abrirModal(el.dataset.ver);
    else if (el.dataset.mas) cambiar(el.dataset.mas, 1);
    else if (el.dataset.menos) cambiar(el.dataset.menos, -1);
    else if (el.dataset.cat !== undefined) {
      catActiva = el.dataset.cat || null;
      texto = ''; $('#buscar').value = '';
      marcarChips(); pintarCatalogo();
      const top = $('#catalogo').getBoundingClientRect().top + window.scrollY - 130;
      if (window.scrollY > top || el.classList.contains('cat-tarjeta')) window.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    } else if (el.id === 'abrir-carrito') abrirCarrito();
    else cerrarTodo();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarTodo(); });
  $('#buscar').addEventListener('input', (e) => {
    texto = e.target.value; pintarCatalogo();
    if (texto && window.scrollY < $('#catalogo').offsetTop - 80) $('#catalogo').scrollIntoView();
  });
  const form = $('#form-pedido');
  form.entrega.addEventListener('change', () => { $('#campo-dir').hidden = form.entrega.value !== 'envio'; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const its = items(); if (!its.length || T.faltaMinimo(T.totalCarrito(its, MODO), MODO) > 0) return;
    const datos = Object.fromEntries(new FormData(form));
    window.open(T.linkWhatsApp(T.mensajeWhatsApp(its, datos, MODO)), '_blank');
  });

  pintarCatalogo(); pintarCarrito();
})();
