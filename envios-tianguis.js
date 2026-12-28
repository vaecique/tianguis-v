import { db } from "./firebase-config.js";
import {
  collection, doc, getDoc, addDoc, updateDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

let _getUsuario = () => null;
let _getPerfil = () => null;

let mapaEnvio = null;
let marcadorEnvio = null;
let coordsEntrega = { lat: 21.00728, lng: -89.70592 };
let contextoEnvio = null; // { pedido, tienda }

function calcularKm(lat1, lng1, lat2, lng2) {
  const rad = d => d * Math.PI / 180;
  const dLat = rad(lat2 - lat1), dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

function calcularCosto(km) {
  return Math.max(16, Math.round(km * 7 +1 ));
}

export function initEnviosTianguis({ getUsuario, getPerfil }) {
  _getUsuario = getUsuario;
  _getPerfil = getPerfil;

  // Modal Activación rigurosa de envíos (Vendedor)
  document.getElementById("btn-cerrar-activar-envios").onclick = () => {
    document.getElementById("modal-activar-envios").style.display = "none";
  };
  document.getElementById("btn-autocompletar-envios").onclick = autocompletarActivacion;
  document.getElementById("btn-guardar-activar-envios").onclick = guardarActivacionEnvios;

  // Modal Solicitar Envío (desde Chat)
  document.getElementById("btn-cerrar-solicitar-envio").onclick = () => {
    document.getElementById("modal-solicitar-envio").style.display = "none";
  };
  document.getElementById("btn-envio-gps").onclick = () => {
    navigator.geolocation?.getCurrentPosition((pos) => {
      coordsEntrega = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      mapaEnvio?.flyTo({ center: [coordsEntrega.lng, coordsEntrega.lat], zoom: 16 });
      marcadorEnvio?.setLngLat([coordsEntrega.lng, coordsEntrega.lat]);
      actualizarResumenTarifa();
    }, () => alert("Activa tu GPS o mueve el pin manualmente."));
  };
  document.getElementById("btn-confirmar-solicitar-envio").onclick = crearSolicitudEnvio;
}

// ============================================
// 1. ACTIVACIÓN RIGUROSA DE ENVÍOS (NEGOCIOS)
// ============================================
export async function abrirModalActivarEnvios() {
  const user = _getUsuario();
  if (!user) return;
  const snap = await getDoc(doc(db, "tiendas", user.uid));
  const t = snap.exists() ? snap.data() : {};
  const d = t.datosEnvio || {};

  document.getElementById("act-env-nombre").value = d.nombre || "";
  document.getElementById("act-env-tel").value = d.telefono || "";
  document.getElementById("act-env-wa").value = d.whatsapp || "";
  document.getElementById("act-env-correo").value = d.correo || "";
  document.getElementById("act-env-error").style.display = "none";
  document.getElementById("modal-activar-envios").style.display = "flex";
}

async function autocompletarActivacion() {
  const user = _getUsuario();
  const perfil = _getPerfil();
  if (!user) return;
  const snap = await getDoc(doc(db, "tiendas", user.uid));
  const t = snap.exists() ? snap.data() : {};

  document.getElementById("act-env-nombre").value = t.nombre || "";
  document.getElementById("act-env-tel").value = perfil?.celular || t.whatsapp || "";
  document.getElementById("act-env-wa").value = t.whatsapp || perfil?.celular || "";
  if (perfil?.correo) document.getElementById("act-env-correo").value = perfil.correo;
}

async function guardarActivacionEnvios() {
  const user = _getUsuario();
  const errEl = document.getElementById("act-env-error");
  errEl.style.display = "none";

  const nombre = document.getElementById("act-env-nombre").value.trim();
  const telefono = document.getElementById("act-env-tel").value.replace(/\D/g, "");
  const whatsapp = document.getElementById("act-env-wa").value.replace(/\D/g, "");
  const correo = document.getElementById("act-env-correo").value.trim();

  if (!nombre || telefono.length < 10 || whatsapp.length < 10 || !correo.includes("@")) {
    errEl.textContent = "Completa todos los campos (teléfonos de 10 dígitos y correo válido).";
    errEl.style.display = "block";
    return;
  }

  await updateDoc(doc(db, "tiendas", user.uid), {
    enviosHabilitados: true,
    datosEnvio: { nombre, telefono, whatsapp, correo, activadoEn: serverTimestamp() }
  });
  await updateDoc(doc(db, "usuarios", user.uid), { correo });

  document.getElementById("modal-activar-envios").style.display = "none";
  alert("✅ ¡Envíos activados! Ya puedes solicitar repartidores desde tus pedidos pagados.");
}

// ============================================
// 2. SOLICITAR ENVÍO DESDE UN TICKET PAGADO
// ============================================
export async function abrirModalSolicitarEnvio(pedido) {
  const user = _getUsuario();
  const perfil = _getPerfil();
  const snapTienda = await getDoc(doc(db, "tiendas", pedido.tiendaId));
  if (!snapTienda.exists()) return;
  const tienda = { id: snapTienda.id, ...snapTienda.data() };

  // Verificar que la tienda haya completado la activación rigurosa
  if (!tienda.enviosHabilitados) {
    if (user.uid === pedido.tiendaId) {
      alert("Primero debes activar el servicio de envíos de tu negocio.");
      abrirModalActivarEnvios();
    } else {
      alert("Esta tienda aún no ha activado el servicio de envíos a domicilio en Tianguis.");
    }
    return;
  }

  contextoEnvio = { pedido, tienda };
  const dirGuardada = user.uid === pedido.compradorUid ? perfil?.direccionEntrega : null;
  coordsEntrega = dirGuardada?.lat
    ? { lat: dirGuardada.lat, lng: dirGuardada.lng }
    : { lat: tienda.lat || 21.00728, lng: tienda.lng || -89.70592 };

  document.getElementById("env-dest-nombre").value = pedido.compradorNombre || "";
  document.getElementById("env-dest-tel").value = user.uid === pedido.compradorUid ? (perfil?.celular || "") : "";
  document.getElementById("env-dest-dir").value = dirGuardada?.referencia || "";
  document.getElementById("modal-solicitar-envio").style.display = "flex";

  setTimeout(() => {
    if (!mapaEnvio) {
      mapaEnvio = new maplibregl.Map({
        container: "mapa-solicitar-envio",
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: [coordsEntrega.lng, coordsEntrega.lat],
        zoom: 14
      });
      marcadorEnvio = new maplibregl.Marker({ draggable: true, color: "#3D5A34" })
        .setLngLat([coordsEntrega.lng, coordsEntrega.lat]).addTo(mapaEnvio);
      marcadorEnvio.on("dragend", () => {
        const p = marcadorEnvio.getLngLat();
        coordsEntrega = { lat: p.lat, lng: p.lng };
        actualizarResumenTarifa();
      });
    } else {
      mapaEnvio.resize();
      mapaEnvio.setCenter([coordsEntrega.lng, coordsEntrega.lat]);
      marcadorEnvio.setLngLat([coordsEntrega.lng, coordsEntrega.lat]);
    }
    actualizarResumenTarifa();
  }, 120);
}

function actualizarResumenTarifa() {
  if (!contextoEnvio) return;
  const { tienda } = contextoEnvio;
  const km = calcularKm(tienda.lat || 21.00728, tienda.lng || -89.70592, coordsEntrega.lat, coordsEntrega.lng);
  const costo = calcularCosto(km);
  document.getElementById("env-resumen-tarifa").textContent =
    `Distancia: ${km.toFixed(1)} km · Costo de envío: $${costo} MXN`;
}

async function crearSolicitudEnvio() {
  if (!contextoEnvio) return;
  const { pedido, tienda } = contextoEnvio;
  const destNombre = document.getElementById("env-dest-nombre").value.trim();
  const destTel = document.getElementById("env-dest-tel").value.replace(/\D/g, "");
  const destDir = document.getElementById("env-dest-dir").value.trim();
  const quienPaga = document.getElementById("env-quien-paga").value;

  if (!destNombre || destTel.length < 10 || !destDir) {
    alert("Completa nombre, teléfono (10 dígitos) y dirección/referencias de entrega.");
    return;
  }

  const km = calcularKm(tienda.lat || 21.00728, tienda.lng || -89.70592, coordsEntrega.lat, coordsEntrega.lng);
  if (km > 40) {
    alert("La dirección supera el límite máximo de 40 km para envíos en Tianguis. Cotiza directo con la tienda.");
    return;
  }

  // Verificar si el usuario está lejos de la dirección de entrega elegida (> 300 m)
  const gpsActual = await new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { timeout: 4000 }
    );
  });

  if (gpsActual && coordsEntrega?.lat) {
    const distKm = calcularKm(gpsActual.lat, gpsActual.lng, coordsEntrega.lat, coordsEntrega.lng);
    if (distKm > 0.3) {
      const ok = confirm(
        `No te encuentras en tu dirección de entrega (estás a ${distKm.toFixed(1)} km).\n\n¿Hay alguien ahí que pueda recibir el pedido por ti?`
      );
      if (!ok) return;
    }
  }

  const costo = calcularCosto(km);
  const pinEntrega = String(Math.floor(1000 + Math.random() * 9000));

  const envioRef = await addDoc(collection(db, "envios"), {
    origenApp: "tianguis",
    pedidoId: pedido.id,
    tiendaId: tienda.id,
    tiendaNombre: tienda.datosEnvio?.nombre || tienda.nombre,
    origen: {
      lat: tienda.lat || 21.00728,
      lng: tienda.lng || -89.70592,
      direccion: tienda.descripcion ? tienda.nombre : "Ubicación de la tienda",
      telefono: tienda.datosEnvio?.whatsapp || tienda.whatsapp || ""
    },
    destino: {
      lat: coordsEntrega.lat,
      lng: coordsEntrega.lng,
      nombre: destNombre,
      telefono: destTel,
      direccion: destDir
    },
    distanciaKm: km,
    costoEnvio: costo,
    quienPagaEnvio: quienPaga,
    pinEntrega,
    estado: "preparando", // preparando -> listo_recoger -> asignado -> en_camino -> completado
    repartidorUid: null,
    creadoEn: serverTimestamp()
  });

  await updateDoc(doc(db, "pedidos", pedido.id), {
    envioId: envioRef.id,
    envioEstado: "preparando",
    pinEntrega,
    ultimoMensaje: `🛵 Envío solicitado ($${costo} MXN) · PIN de entrega: ${pinEntrega}`
  });

  document.getElementById("modal-solicitar-envio").style.display = "none";
}

export async function marcarEnvioListoRecoger(envioId, pedidoId) {
  await updateDoc(doc(db, "envios", envioId), {
    estado: "listo_recoger",
    listoEn: serverTimestamp()
  });
  await updateDoc(doc(db, "pedidos", pedidoId), {
    envioEstado: "listo_recoger",
    ultimoMensaje: "📦 Pedido listo, buscando repartidor..."
  });
}
