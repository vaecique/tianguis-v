import { abrirModalSolicitarEnvio, marcarEnvioListoRecoger } from "./envios-tianguis.js";
import { db } from "./firebase-config.js";
import {
  collection, doc, getDoc, addDoc, updateDoc, getDocs, query, where, orderBy,
  onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

let _getUsuario = () => null;
let _getPerfil = () => null;
let _mostrarVista = () => {};

let pedidoActualId = null;
let pedidoActualData = null;
let unsubPedido = null;
let unsubMensajes = null;
let unsubMisCompras = null;
let unsubMisVentas = null;

let comprasLista = [];
let ventasLista = [];
let tabPedidosActual = "compras";
let ticketItemsTemp = [];

export function initChat({ getUsuario, getPerfil, mostrarVista }) {
  _getUsuario = getUsuario;
  _getPerfil = getPerfil;
  _mostrarVista = mostrarVista;

  // Navegación
document.getElementById("btn-volver-pedidos").onclick = () => {
  detenerEscuchaPedidos();
  if (window.tianguisVolverDesdePedidos) window.tianguisVolverDesdePedidos();
  else _mostrarVista("principal");
};
document.getElementById("btn-volver-chat").onclick = () => {
  detenerEscuchaChat();
  if (window.tianguisVolverDesdeChat) window.tianguisVolverDesdeChat();
  else abrirListaPedidos();
};
  
  // Tabs de Mis Pedidos (Compras vs Ventas)
  document.getElementById("tab-pedidos-compras").onclick = () => cambiarTabPedidos("compras");
  document.getElementById("tab-pedidos-ventas").onclick = () => cambiarTabPedidos("ventas");

  // Enviar mensaje
  document.getElementById("form-chat-enviar").onsubmit = async (e) => {
    e.preventDefault();
    const input = document.getElementById("chat-input-texto");
    const texto = input.value.trim();
    if (!texto || !pedidoActualId) return;
    input.value = "";
    await enviarMensaje(pedidoActualId, texto, "texto");
  };

  // Modal de Ticket (vendedor)
  document.getElementById("btn-abrir-modal-ticket").onclick = abrirModalTicket;
  document.getElementById("btn-cerrar-modal-ticket").onclick = () => {
    document.getElementById("modal-ticket").style.display = "none";
  };
  document.getElementById("btn-ticket-add-item").onclick = agregarItemTicketTemp;
  document.getElementById("btn-ticket-add-cat").onclick = agregarItemDesdeCatalogo;
  document.getElementById("ticket-select-catalogo").onchange = alCambiarSelectCatalogo;
  document.getElementById("btn-chip-envio").onclick = () => {
    document.getElementById("ticket-item-desc").value = "Envío a domicilio";
    document.getElementById("ticket-item-precio").focus();
  };
  document.getElementById("btn-chip-extra").onclick = () => {
    document.getElementById("ticket-item-desc").value = "Monto extra";
    document.getElementById("ticket-item-precio").focus();
  };
  document.getElementById("btn-ticket-enviar").onclick = enviarTicketAlChat;
}

// ============================================
// ABRIR O CREAR CHAT DESDE UNA TIENDA
// ============================================
export async function abrirChatConTienda(tienda, mensajePrefill = "") {
  const user = _getUsuario();
  const perfil = _getPerfil();
  if (!user) { _mostrarVista("cuenta"); return; }

  if (tienda.id === user.uid) {
    alert("Esta es tu propia tienda. Revisa tus mensajes en 'Mensajes → Ventas de mi tienda'.");
    return;
  }

  const q = query(collection(db, "pedidos"), where("compradorUid", "==", user.uid));
  const snap = await getDocs(q);
  const existente = snap.docs.find(d => d.data().tiendaId === tienda.id && d.data().estado !== "completado");

  if (existente) {
    abrirChatPorId(existente.id, mensajePrefill);
    return;
  }

  const nuevoRef = await addDoc(collection(db, "pedidos"), {
    tiendaId: tienda.id,
    tiendaNombre: tienda.nombre || "Tienda",
    compradorUid: user.uid,
    compradorNombre: perfil?.nombreUsuario || "Comprador",
    estado: "negociando",
    ticket: null,
    pagado: false,
    ultimoMensaje: "Inició una cotización",
    actualizadoEn: serverTimestamp(),
    creadoEn: serverTimestamp()
  });

  await enviarMensaje(nuevoRef.id, `Hola ${tienda.nombre}, quiero cotizar un pedido.`, "texto");
  abrirChatPorId(nuevoRef.id, mensajePrefill);
}

// ============================================
// BANDEJA: MIS PEDIDOS (COMPRAS Y VENTAS)
// ============================================
export function abrirListaPedidos() {
  const user = _getUsuario();
  const perfil = _getPerfil();
  if (!user) { _mostrarVista("cuenta"); return; }

  _mostrarVista("pedidos");

  // Mostrar tab de Ventas solo si el usuario es vendedor
  document.getElementById("pedidos-tabs").style.display = perfil?.roles?.vendedor ? "flex" : "none";
  if (!perfil?.roles?.vendedor) tabPedidosActual = "compras";

  if (unsubMisCompras) unsubMisCompras();
  if (unsubMisVentas) unsubMisVentas();

  const qCompras = query(collection(db, "pedidos"), where("compradorUid", "==", user.uid));
  unsubMisCompras = onSnapshot(qCompras, (snap) => {
    comprasLista = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    dibujarListaPedidos();
  });

  if (perfil?.roles?.vendedor) {
    const qVentas = query(collection(db, "pedidos"), where("tiendaId", "==", user.uid));
    unsubMisVentas = onSnapshot(qVentas, (snap) => {
      ventasLista = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      dibujarListaPedidos();
    });
  }
}

function cambiarTabPedidos(tab) {
  tabPedidosActual = tab;
  document.getElementById("tab-pedidos-compras").classList.toggle("activo", tab === "compras");
  document.getElementById("tab-pedidos-ventas").classList.toggle("activo", tab === "ventas");
  dibujarListaPedidos();
}

function badgeEstadoPedido(estado) {
  if (estado === "pagado") return `<span class="badge-estado badge-disponible">✓ Pagado</span>`;
  if (estado === "ticket_enviado") return `<span class="badge-estado badge-temporada">🧾 Ticket enviado</span>`;
  return `<span class="badge-estado" style="background:#F3E8D8; color:var(--texto);">💬 Negociando</span>`;
}

function dibujarListaPedidos() {
  const cont = document.getElementById("lista-pedidos-contenedor");
  const lista = (tabPedidosActual === "compras" ? comprasLista : ventasLista)
    .sort((a, b) => (b.actualizadoEn?.seconds || 0) - (a.actualizadoEn?.seconds || 0));

  cont.innerHTML = "";
  if (!lista.length) {
    cont.innerHTML = `<div class="sin-resultados">${tabPedidosActual === "compras" ? "Aún no tienes pedidos ni cotizaciones." : "Aún no recibes mensajes en tu tienda."}</div>`;
    return;
  }

  lista.forEach(p => {
    const card = document.createElement("div");
    card.className = "tienda-card";
    const titulo = tabPedidosActual === "compras" ? `🏪 ${p.tiendaNombre}` : `👤 @${p.compradorNombre}`;
    const totalTxt = p.ticket?.total ? `<strong>$${p.ticket.total.toFixed(2)}</strong>` : "";

    card.innerHTML = `
      <div class="tienda-encabezado">
        <div>
          <div class="tienda-nombre" style="font-size:16px;">${titulo}</div>
          <div class="nota-chica" style="margin-top:4px;">${p.ultimoMensaje || ""}</div>
        </div>
        <div style="text-align:right;">
          ${badgeEstadoPedido(p.estado)}
          <div style="margin-top:6px; font-size:14px; color:var(--principal);">${totalTxt}</div>
        </div>
      </div>
    `;
    card.onclick = () => abrirChatPorId(p.id);
    cont.appendChild(card);
  });
}

// ============================================
// PANTALLA DE CHAT EN TIEMPO REAL
// ============================================
function detenerEscuchaPedidos() {
  if (unsubMisCompras) { unsubMisCompras(); unsubMisCompras = null; }
  if (unsubMisVentas) { unsubMisVentas(); unsubMisVentas = null; }
}

function detenerEscuchaChat() {
  if (unsubPedido) { unsubPedido(); unsubPedido = null; }
  if (unsubMensajes) { unsubMensajes(); unsubMensajes = null; }
  pedidoActualId = null;
  pedidoActualData = null;
}

function abrirChatPorId(pedidoId, mensajePrefill = "") {
  detenerEscuchaChat();
  pedidoActualId = pedidoId;
  _mostrarVista("chat");

  const inputChat = document.getElementById("chat-input-texto");
  if (inputChat) {
    inputChat.value = mensajePrefill || "";
    if (mensajePrefill) setTimeout(() => inputChat.focus(), 100);
  }

  const user = _getUsuario();

  // Escuchar datos del pedido (estado y ticket)
  unsubPedido = onSnapshot(doc(db, "pedidos", pedidoId), (snap) => {
    if (!snap.exists()) return;
    pedidoActualData = { id: snap.id, ...snap.data() };
    const soyVendedor = pedidoActualData.tiendaId === user.uid;

    document.getElementById("chat-titulo").textContent = soyVendedor
      ? `👤 @${pedidoActualData.compradorNombre}`
      : `🏪 ${pedidoActualData.tiendaNombre}`;
    document.getElementById("chat-estado-badge").innerHTML = badgeEstadoPedido(pedidoActualData.estado);

    // Botón de crear/editar ticket solo para el vendedor (si aún no está pagado)
    const btnTicket = document.getElementById("btn-abrir-modal-ticket");
    btnTicket.style.display = (soyVendedor && !pedidoActualData.pagado) ? "inline-flex" : "none";

    renderBannerTicket(pedidoActualData, soyVendedor);
  });

  // Escuchar mensajes en tiempo real
  const qMsg = query(collection(db, "pedidos", pedidoId, "mensajes"), orderBy("creadoEn", "asc"));
  unsubMensajes = onSnapshot(qMsg, (snap) => {
    const cont = document.getElementById("chat-mensajes");
    cont.innerHTML = "";
    snap.docs.forEach(d => {
      const m = d.data();
      const div = document.createElement("div");
      if (m.tipo === "sistema") {
        div.className = "chat-msg-sistema";
        div.textContent = m.texto;
      } else {
        const esMio = m.autorUid === user.uid;
        div.className = `chat-burbuja ${esMio ? "mia" : "otra"}`;
        div.innerHTML = `
          <div class="chat-autor">${esMio ? "Tú" : m.autorNombre}</div>
          <div class="chat-texto">${m.texto.replace(/\n/g, "<br>")}</div>
        `;
      }
      cont.appendChild(div);
    });
    cont.scrollTop = cont.scrollHeight;
  });
}

function renderBannerTicket(p, soyVendedor) {
  const banner = document.getElementById("chat-ticket-banner");
  if (!p.ticket) {
    banner.style.display = "none";
    return;
  }

  banner.style.display = "block";
  const itemsHTML = (p.ticket.items || [])
    .map(i => `<div class="ticket-item-linea"><span>${i.desc}</span><strong>$${Number(i.precio).toFixed(2)}</strong></div>`)
    .join("");

  let accionHTML = "";
  if (p.pagado) {
    if (p.envioId) {
      const esPrep = p.envioEstado === "preparando";
      const etiquetasEnvio = {
        preparando: "⏳ Preparando pedido",
        listo_recoger: "🔎 Buscando repartidor...",
        asignado: "🛵 Repartidor en camino a tienda",
        en_camino: "📦 Repartidor en camino a entregar",
        completado: "✅ Pedido entregado",
        cancelado: "✕ Envío cancelado"
      };
      const txtEstadoEnvio = etiquetasEnvio[p.envioEstado] || p.envioEstado || "activo";

      const pinHTML = (!soyVendedor && p.pinEntrega)
        ? `<div class="perfil-envio-box" style="margin-top:8px; text-align:center;">🔑 Tu PIN de entrega: <strong style="font-size:18px; letter-spacing:3px; color:var(--principal);">${p.pinEntrega}</strong><div class="nota-chica">Dáselo al repartidor solo al recibir tu pedido.</div></div>`
        : "";
      accionHTML = `
        <div class="ticket-pagado-ok">${txtEstadoEnvio}</div>
        ${pinHTML}
        ${(soyVendedor && esPrep) ? `<button type="button" class="btn-guardar" id="btn-listo-recoger" style="margin-top:8px; background:var(--principal);">📦 Marcar listo para recoger (Avisar repartidores)</button>` : ""}
      `;
    } else {
      accionHTML = `
        <div class="ticket-pagado-ok">✓ Ticket pagado</div>
        <button type="button" class="btn-guardar" id="btn-solicitar-envio-chat" style="margin-top:8px; background:var(--cta);">🛵 Solicitar envío a domicilio</button>
      `;
    }
  } else if (soyVendedor) {
    accionHTML = `
      <button type="button" class="btn-guardar" id="btn-marcar-pagado" style="margin-top:8px; background:var(--cta);">✓ Confirmar que ya me pagaron</button>
    `;
  }

  banner.innerHTML = `
    <div style="font-weight:700; font-size:13.5px; margin-bottom:6px;">🧾 Ticket de compra</div>
    ${itemsHTML}
    ${p.ticket.nota ? `<div class="nota-chica" style="margin-top:6px;">Nota: ${p.ticket.nota}</div>` : ""}
    <div class="ticket-total-linea"><span>Total productos:</span><strong>$${Number(p.ticket.total).toFixed(2)} MXN</strong></div>
    ${accionHTML}
  `;

  const btnPagado = document.getElementById("btn-marcar-pagado");
  if (btnPagado) {
    btnPagado.onclick = async () => {
      if (!confirm("¿Confirmas que ya recibiste el pago de este ticket?")) return;
      await updateDoc(doc(db, "pedidos", p.id), {
        pagado: true,
        estado: "pagado",
        ultimoMensaje: "✓ Ticket marcado como pagado",
        actualizadoEn: serverTimestamp()
      });
      await enviarMensaje(p.id, "✓ La tienda confirmó el pago del ticket. Ya se puede solicitar el envío a domicilio.", "sistema");
    };
  }

  const btnEnvio = document.getElementById("btn-solicitar-envio-chat");
  if (btnEnvio) btnEnvio.onclick = () => abrirModalSolicitarEnvio(p);

  const btnListo = document.getElementById("btn-listo-recoger");
  if (btnListo) btnListo.onclick = () => marcarEnvioListoRecoger(p.envioId, p.id);
}

async function enviarMensaje(pedidoId, texto, tipo = "texto") {
  const user = _getUsuario();
  const perfil = _getPerfil();
  await addDoc(collection(db, "pedidos", pedidoId, "mensajes"), {
    autorUid: user.uid,
    autorNombre: perfil?.nombreUsuario || "Usuario",
    texto,
    tipo,
    creadoEn: serverTimestamp()
  });
  if (tipo === "texto") {
    await updateDoc(doc(db, "pedidos", pedidoId), {
      ultimoMensaje: texto,
      actualizadoEn: serverTimestamp()
    });
  }
}

// ============================================
// GENERADOR DE TICKET (VENDEDOR)
// ============================================
let opcionesCatalogoTicket = [];

function extraerNumeroPrecio(txt) {
  if (txt === null || txt === undefined) return "";
  const limpio = String(txt).replace(/[^0-9.]/g, "");
  return limpio ? parseFloat(limpio) : "";
}

async function abrirModalTicket() {
  ticketItemsTemp = pedidoActualData?.ticket?.items ? [...pedidoActualData.ticket.items] : [];
  document.getElementById("ticket-nota-input").value = pedidoActualData?.ticket?.nota || "";
  dibujarItemsTicketTemp();

  // Cargar productos de la tienda actual
  opcionesCatalogoTicket = [];
  const box = document.getElementById("ticket-catalogo-box");
  const select = document.getElementById("ticket-select-catalogo");
  select.innerHTML = "";

  try {
    const snap = await getDoc(doc(db, "tiendas", pedidoActualData.tiendaId));
    if (snap.exists()) {
      const t = snap.data();

      // 1) Catálogo simple
      (t.catalogoSimple || []).forEach(p => {
        opcionesCatalogoTicket.push({
          grupo: "Catálogo",
          label: `${p.nombre}${p.precio ? ` (${p.precio})` : ""}`,
          desc: p.nombre,
          precio: extraerNumeroPrecio(p.precio)
        });
      });

      // 2) Catálogo Google Sheets (si está en modo catálogo)
      if (t.tipoNegocio === "catalogo") {
        (t.catalogoSheets || []).forEach(i => {
          const detalle = [i.nombre, i.modelo, i.variante].filter(Boolean).join(" · ");
          opcionesCatalogoTicket.push({
            grupo: "Google Sheets",
            label: `${detalle}${i.precio !== null ? ` ($${i.precio})` : ""}`,
            desc: detalle,
            precio: i.precio ?? ""
          });
        });
      }

      // 3) Historias activas 24h (si está en modo diario)
      if (t.tipoNegocio === "diario") {
        const ahora = Date.now();
        (t.historias || []).filter(h => h.expiraEn > ahora).forEach((h, idx) => {
          const desc = h.nota || `Artículo de historia #${idx + 1}`;
          opcionesCatalogoTicket.push({
            grupo: "Historias de hoy (24h)",
            label: desc,
            desc,
            precio: extraerNumeroPrecio(h.nota)
          });
        });
      }
    }
  } catch (err) {
    console.error("Error cargando catálogo para ticket:", err);
  }

  if (opcionesCatalogoTicket.length) {
    box.style.display = "block";
    select.innerHTML = opcionesCatalogoTicket
      .map((op, idx) => `<option value="${idx}">[${op.grupo}] ${op.label}</option>`)
      .join("");
    alCambiarSelectCatalogo();
  } else {
    box.style.display = "none";
  }

  document.getElementById("modal-ticket").style.display = "flex";
}

function alCambiarSelectCatalogo() {
  const idx = parseInt(document.getElementById("ticket-select-catalogo").value, 10);
  const op = opcionesCatalogoTicket[idx];
  document.getElementById("ticket-cat-precio").value = op && op.precio !== "" ? op.precio : "";
}

function agregarItemDesdeCatalogo() {
  const idx = parseInt(document.getElementById("ticket-select-catalogo").value, 10);
  const op = opcionesCatalogoTicket[idx];
  const precio = parseFloat(document.getElementById("ticket-cat-precio").value);
  if (!op || isNaN(precio) || precio < 0) {
    alert("Escribe un precio válido antes de agregar.");
    return;
  }
  ticketItemsTemp.push({ desc: op.desc, precio });
  dibujarItemsTicketTemp();
}

function agregarItemTicketTemp() {
  const desc = document.getElementById("ticket-item-desc").value.trim();
  const precio = parseFloat(document.getElementById("ticket-item-precio").value);
  if (!desc || isNaN(precio) || precio < 0) return;
  ticketItemsTemp.push({ desc, precio });
  document.getElementById("ticket-item-desc").value = "";
  document.getElementById("ticket-item-precio").value = "";
  dibujarItemsTicketTemp();
}

function dibujarItemsTicketTemp() {
  const cont = document.getElementById("ticket-items-lista");
  cont.innerHTML = "";
  let total = 0;
  ticketItemsTemp.forEach((item, idx) => {
    total += Number(item.precio);
    const row = document.createElement("div");
    row.className = "producto-vendedor-item";
    row.innerHTML = `<span>${item.desc} — <strong>$${Number(item.precio).toFixed(2)}</strong></span><button type="button">✕</button>`;
    row.querySelector("button").onclick = () => { ticketItemsTemp.splice(idx, 1); dibujarItemsTicketTemp(); };
    cont.appendChild(row);
  });
  document.getElementById("ticket-total-preview").textContent = `$${total.toFixed(2)} MXN`;
}

async function enviarTicketAlChat() {
  if (!ticketItemsTemp.length) { alert("Agrega al menos un producto al ticket."); return; }
  const total = ticketItemsTemp.reduce((acc, i) => acc + Number(i.precio), 0);
  const nota = document.getElementById("ticket-nota-input").value.trim();

  await updateDoc(doc(db, "pedidos", pedidoActualId), {
    estado: "ticket_enviado",
    ticket: { items: ticketItemsTemp, total, nota },
    ultimoMensaje: `🧾 Ticket enviado ($${total.toFixed(2)})`,
    actualizadoEn: serverTimestamp()
  });

  await enviarMensaje(pedidoActualId, `🧾 La tienda envió un ticket por $${total.toFixed(2)} MXN.`, "sistema");
  document.getElementById("modal-ticket").style.display = "none";
}
