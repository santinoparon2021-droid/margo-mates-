// Lógica común de las webs de Margo Mates (minorista y mayorista).
(function (root) {
  const CONFIG = {
    whatsapp: '5493516608458',
    descuentoMayorista: 0.25,   // EJEMPLO: cambiar por la lista real de Margo
    minimoMayorista: 150000,    // EJEMPLO: compra mínima por mayor
  };

  const plata = (n) => '$' + Math.round(n).toLocaleString('es-AR').replace(/,/g, '.');

  function precioFinal(prod, modo) {
    if (modo !== 'mayorista') return prod.precio;
    return Math.ceil((prod.precio * (1 - CONFIG.descuentoMayorista)) / 100) * 100;
  }

  const totalCarrito = (items, modo) =>
    items.reduce((s, it) => s + precioFinal(it.prod, modo) * it.cant, 0);

  const faltaMinimo = (total, modo) =>
    modo === 'mayorista' ? Math.max(0, CONFIG.minimoMayorista - total) : 0;

  function mensajeWhatsApp(items, datos, modo) {
    const l = ['*Margo Mates*', 'Muchas gracias por su pedido, a la brevedad le hacemos la devolución y confirmación de pago!', '',
      modo === 'mayorista' ? '*PEDIDO MAYORISTA*' : '*PEDIDO*'];
    items.forEach((it) => l.push(`${it.cant} x ${it.prod.nombre} — ${plata(precioFinal(it.prod, modo) * it.cant)}`));
    l.push('', '*TOTAL*', plata(totalCarrito(items, modo)), '', '*DESCRIPCIÓN*');
    if (datos.nombre) l.push('Nombre: ' + datos.nombre);
    if (datos.negocio) l.push('Negocio: ' + datos.negocio);
    if (datos.cuit) l.push('CUIT: ' + datos.cuit);
    l.push('Entrega: ' + (datos.entrega === 'envio' ? 'Envío' : 'Retiro en el local'));
    if (datos.entrega === 'envio' && datos.direccion) l.push('Dirección: ' + datos.direccion);
    if (datos.nota) l.push('Nota: ' + datos.nota);
    return l.join('\n');
  }

  const linkWhatsApp = (msg) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
  const claveCarrito = (modo) => 'margo-carrito-' + modo;

  const api = { CONFIG, plata, precioFinal, totalCarrito, faltaMinimo, mensajeWhatsApp, linkWhatsApp, claveCarrito };
  if (typeof module !== 'undefined') module.exports = api; else root.Tienda = api;
})(this);
