import { validarNombreSoloLetras, validarTelefonoMX, contieneOfensa, aplicarFiltrosEnVivo } from "./validaciones.js";
import { initEnviosTianguis, abrirModalActivarEnvios } from "./envios-tianguis.js";
import { initChat, abrirChatConTienda, abrirListaPedidos } from "./chat.js";
import { auth, db } from "./firebase-config.js";
import { ZONAS_COMERCIALES } from "./zonas-comerciales.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged, 
  updatePassword
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, addDoc, deleteDoc,
  query, where, orderBy, limit, increment,
  onSnapshot, arrayUnion, arrayRemove, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// ============================================
// CONSTANTES
// ============================================
const LAT_DEFAULT = 21.00728;
const LNG_DEFAULT = -89.70592;
const ZOOM_MAPA_INICIAL = 10.8; // Usa 10.3 para igualar la captura o 11.2 si lo quieres más cerca
let mapaYaCentradoEnUsuario = false;
const DIAS_SEMANA = [
  { key: "lunes", label: "Lunes" }, { key: "martes", label: "Martes" },
  { key: "miercoles", label: "Miércoles" }, { key: "jueves", label: "Jueves" },
  { key: "viernes", label: "Viernes" }, { key: "sabado", label: "Sábado" },
  { key: "domingo", label: "Domingo" }
];
const MAP_DIA_JS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];

const ZONA_CAUCEL_COORDS = [
  [-89.7382803,20.9880941],[-89.7387953,20.9860907],[-89.7204276,20.9860106],
  [-89.7209425,20.9819235],[-89.7117587,20.9821639],[-89.7093554,20.9808016],
  [-89.7117587,20.9787981],[-89.7115012,20.9768747],[-89.7021456,20.9745505],
  [-89.6997424,20.9835263],[-89.6959658,20.9827249],[-89.689786,20.9803207],
  [-89.6855803,20.9790385],[-89.6829195,20.9817632],[-89.6770831,20.9905783],
  [-89.673049,20.9970691],[-89.679658,21.0016366],[-89.6798296,21.0061237],
  [-89.6793147,21.0133349],[-89.6814604,21.015338],[-89.6828337,21.0204657],
  [-89.6800013,21.0267148],[-89.6915026,21.0359278],[-89.6957941,21.0400134],
  [-89.7018023,21.0391322],[-89.7031971,21.0343656],[-89.7045061,21.0302398],
  [-89.7092696,21.0318421],[-89.7186681,21.0271958],[-89.7278948,21.0275961],
  [-89.7337313,21.0152578],[-89.7324011,20.9953254],[-89.7366497,20.9943038],
  [-89.7382803,20.9880941]
];

function fechaHoyISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const categorias = [
  { nombre: "Todas", emoji: "" },
  { nombre: "Comida y Bebida", emoji: "🌮" },
  { nombre: "Abarrotes", emoji: "🛒" },
  { nombre: "Moda y Textiles", emoji: "👗" },
  { nombre: "Tecnología", emoji: "📱" },
  { nombre: "Belleza", emoji: "💄" },
  { nombre: "Hogar y Ferretería", emoji: "🔧" },
  { nombre: "Artesanías y Bazares", emoji: "🎨" },
  { nombre: "Salud y Mascotas", emoji: "💊" },
  { nombre: "Oficios", emoji: "🛠️" },
  { nombre: "Servicios", emoji: "📦" },
  { nombre: "Reciclaje y Eco", emoji: "♻️" }
];

const subcategoriasPorCategoria = {
  "Comida y Bebida": [
    "Antojitos y Tacos",
    "Cocinas y Comida Casera",
    "Panadería y Postres",
    "Botanas y Snacks",
    "Cafeterías y Bebidas",
    "Frutas y Verduras"
  ],
  "Abarrotes": [
    "Abarrotes y Tienditas",
    "Carnes, Pollo y Pescado",
    "Tortillerías y Molinos",
    "Agua Purificada",
    "Artículos de Limpieza"
  ],
  "Moda y Textiles": [
    "Ropa de Paca / Segunda Mano",
    "Ropa Nueva",
    "Prendas Regionales",
    "Calzado",
    "Bolsos y Mochilas",
    "Joyería y Bisutería"
  ],
  "Tecnología": [
    "Accesorios de Celular",
    "Reparación de Equipos",
    "Gadgets y Audio",
    "Computación y Videojuegos"
  ],
  "Belleza": [
    "Maquillaje y Cosméticos",
    "Perfumería",
    "Salón de Belleza",
    "Barbería",
    "Spa y Uñas"
  ],
  "Hogar y Ferretería": [
    "Artículos de Hogar y Cocina",
    "Ferretería y Tlapalería",
    "Viveros y Plantas",
    "Material Eléctrico"
  ],
  "Artesanías y Bazares": [
    "Bazares y Colectivos",
    "Hecho a Mano",
    "Regalos y Detalles",
    "Arte y Decoración",
    "Piñatas y Fiestas"
  ],
  "Salud y Mascotas": [
    "Farmacias",
    "Consultorios",
    "Veterinarias",
    "Alimento y Accesorios Mascotas"
  ],
  "Oficios": [
    "Climas y Refrigeración",
    "Plomería",
    "Electricidad",
    "Mecánica (Autos y Motos)",
    "Carpintería y Herrería",
    "Limpieza"
  ],
  "Servicios": [
    "Mensajería y Paquetería",
    "Lavandería",
    "Fotografía, Video y Diseño",
    "Clases y Asesorías",
    "Servicios Profesionales"
  ],
  "Reciclaje y Eco": [
    "Acopio de PET y Reciclables",
    "Electrónicos y Pilas",
    "Composta y Orgánicos",
    "Productos Ecológicos / Granel"
  ]
};

const FILTROS_ZONAS = [
  { key: "todos", label: "Todos", emoji: "" },
  { key: "hoy", label: "Abiertos hoy", emoji: "🟢" },
  { key: "tianguis", label: "Tianguis", emoji: "🎪" },
  { key: "mercado", label: "Mercados", emoji: "🧺" },
  { key: "zona_comercio", label: "Zonas", emoji: "🛍️" }
];

// ============================================
// ESTADO GLOBAL
// ============================================
let tiendas = [];
let ubicacionUsuario = null;
let usuarioActual = null;
let perfilUsuario = null;
let categoriaActiva = "Todas";
let subcategoriaActiva = "Todas";
let textoBusqueda = "";
let soloFavoritos = false;
let modoLista = "negocios";     // "negocios" | "zonas"
let filtroZonaActivo = "todos"; // "todos" | "hoy" | "tianguis" | "mercado" | "zona_comercio"
// Estado recomendaciones por zona
let zonaTipsActual = null;
let unsubTips = null;
let tipsActuales = [];
let ordenTipsActual = "relevantes"; // "relevantes" | "recientes"
let tagTipSeleccionado = "";
const conteoTipsCache = {};
// Estado colecciones / listas personalizadas
let misListas = [];
let listaActiva = null;
let listaPendienteId = null;
let tiendaParaGuardarEnLista = null;
let listaEnEdicion = null;
// Navegación / barra inferior
let vistaActual = "principal";
let modoPrincipalActual = "mapa"; // "mapa" | "lista"
let tiendaPerfilActual = null;
let origenChat = null;    // { nombre, tienda }
let origenPedidos = null; // { nombre, tienda }
let productoDetalleActual = null;
let vistaAntesDeBuscar = null;
let mapa = null;
let negocioSeleccionadoEnMapa = null;

// Estado vendedor
let esRegistroNuevo = false;
let mapaPicker = null;
let marcadorPicker = null;
let pickerCoords = { lat: LAT_DEFAULT, lng: LNG_DEFAULT };
let tipoUbicacionActual = "fijo";
let tipoNegocioActual = "catalogo";
let catalogoSimple = [];   // [{ nombre, precio, estado, foto }]
let catalogoSheets = [];   // [{ codigo, categoria, nombre, modelo, variante, precio, stock }]
let historiasVendedor = []; // [{ img, nota, expiraEn }]
let fotoPortadaBase64 = null;
let fotoPerfilBase64 = null;
let tempProdFotoBase64 = null;

// ============================================
// UTILIDADES
// ============================================
function calcularDistanciaKm(lat1, lng1, lat2, lng2) {
  const rad = d => d * Math.PI / 180;
  const dLat = rad(lat2 - lat1), dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

function calcularTarifaEnvio(km) {
  if (km === null || km === undefined) return null;
  if (km > 40) return "cotizar";
  return Math.max(16, Math.round(km * 7 + 1));
}

function textoEnvioCorto(costo) {
  if (costo === null || costo === undefined) return "";
  if (costo === "cotizar") return "Envío: cotizar con tienda";
  return `Envío est. $${costo}`;
}

function textoDistancia(km) {
  if (km === null || km === undefined) return "Activa ubicación";
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

function extraerCoordsDeMaps(url) {
  if (!url) return null;
  const m1 = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (m1) return { lat: parseFloat(m1[1]), lng: parseFloat(m1[2]) };
  const m2 = url.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (m2) return { lat: parseFloat(m2[1]), lng: parseFloat(m2[2]) };
  return null;
}

function obtenerCoordsActivasTienda(t) {
  if (t.tipoUbicacion === "dias" && t.ubicacionesDias) {
    const hoyKey = MAP_DIA_JS[new Date().getDay()];
    const hoy = t.ubicacionesDias[hoyKey];
    if (hoy?.url) {
      const c = extraerCoordsDeMaps(hoy.url);
      if (c) return c;
    }
  }
  return (t.lat && t.lng) ? { lat: t.lat, lng: t.lng } : null;
}

function badgeEstadoHTML(estado) {
  if (estado === "agotado") return `<span class="badge-estado badge-agotado">Agotado</span>`;
  if (estado === "temporada") return `<span class="badge-estado badge-temporada">Por temporada</span>`;
  return `<span class="badge-estado badge-disponible">Disponible</span>`;
}

function formatearPrecio(precio) {
  if (!precio) return "Cotizar";
  const txt = String(precio).trim();
  if (txt.startsWith("$")) return txt;
  return /^\d/.test(txt) ? `$${txt}` : txt;
}

function emojiDeCategoria(nombre) {
  const c = categorias.find(x => x.nombre === nombre);
  return c ? c.emoji : "";
}

function textoCategorias(t) {
  const cats = t.categorias || [], subs = t.subcategorias || [];
  if (!cats.length) return "Sin categoría";
  return cats.map((cat, i) => `${emojiDeCategoria(cat)} ${cat}${subs[i] ? " · " + subs[i] : ""}`).join(" / ");
}

function actualizarNavInferior(nombreVista) {
  const nav = document.getElementById("nav-inferior");
  if (!nav) return;

  const ocultar = nombreVista === "chat" || nombreVista === "vendedor";
  document.body.classList.toggle("ocultar-nav", ocultar);

  let idx = 0;
  if (document.body.classList.contains("modo-busqueda")) {
    idx = 2; // Buscar
  } else if (nombreVista === "pedidos") {
    idx = 3; // Mensajes
  } else if (nombreVista === "cuenta" || nombreVista === "listas") {
    idx = 4; // Perfil
  } else {
    idx = modoPrincipalActual === "lista" ? 1 : 0;
  }

  nav.style.setProperty("--nav-index", idx);
  nav.querySelectorAll(".nav-btn").forEach((btn, i) => {
    btn.classList.toggle("activo", i === idx);
  });
}

function mostrarSubVistaCuenta(panel = "hub") {
  const hub = document.getElementById("cuenta-menu-hub");
  const datos = document.getElementById("cuenta-sub-datos");
  const btnVolver = document.getElementById("btn-volver-cuenta");
  if (!hub || !datos) return;
  const enDatos = panel === "datos";
  hub.style.display = enDatos ? "none" : "block";
  datos.style.display = enDatos ? "block" : "none";
  if (btnVolver) btnVolver.style.display = enDatos ? "none" : "inline-flex";
}

function mostrarVista(nombre, tiendaId = null, opciones = {}) {
  if (!opciones.esRegreso) {
    if (nombre === "chat" && vistaActual !== "chat") {
      origenChat = {
        nombre: vistaActual,
        tienda: vistaActual === "perfil" ? tiendaPerfilActual : null
      };
    } else if (nombre === "pedidos" && vistaActual !== "pedidos" && vistaActual !== "chat") {
      origenPedidos = {
        nombre: vistaActual,
        tienda: vistaActual === "perfil" ? tiendaPerfilActual : null
      };
    }
  }

  ["principal", "perfil", "vendedor", "cuenta", "pedidos", "chat", "listas"].forEach(v => {
    const el = document.getElementById(`vista-${v}`);
    if (!el) return;
    el.style.display = v === nombre ? (v === "chat" ? "flex" : "block") : "none";
  });

  vistaActual = nombre;
  const enModoMapa = nombre === "principal" && modoPrincipalActual === "mapa";
  document.body.classList.toggle("modo-mapa", enModoMapa);
  actualizarNavInferior(nombre);
  sessionStorage.setItem("tianguis_vista", JSON.stringify({ nombre, tiendaId }));
  window.scrollTo(0, 0);
}

function volverDesdeChat() {
  if (origenChat?.nombre === "perfil" && origenChat.tienda) {
    abrirPerfilTienda(origenChat.tienda, { esRegreso: true });
    return;
  }
  if (origenChat?.nombre === "pedidos") {
    abrirListaPedidos();
    return;
  }
  mostrarVista("principal", null, { esRegreso: true });
  cambiarVistaListaMapa(modoPrincipalActual);
}
window.tianguisVolverDesdeChat = volverDesdeChat;

function volverDesdePedidos() {
  if (origenPedidos?.nombre === "perfil" && origenPedidos.tienda) {
    abrirPerfilTienda(origenPedidos.tienda, { esRegreso: true });
    return;
  }
  if (origenPedidos?.nombre === "cuenta" || origenPedidos?.nombre === "listas") {
    mostrarVista(origenPedidos.nombre, null, { esRegreso: true });
    return;
  }
  mostrarVista("principal", null, { esRegreso: true });
  cambiarVistaListaMapa(modoPrincipalActual);
}
window.tianguisVolverDesdePedidos = volverDesdePedidos;

// Comprime conservando la relación de aspecto ORIGINAL (vertical, horizontal o cuadrada)
function comprimirImagenOriginal(archivo, maxLado = 720, calidad = 0.72) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      let w = img.naturalWidth, h = img.naturalHeight;
      if (w > maxLado || h > maxLado) {
        if (w >= h) { h = Math.round(h * (maxLado / w)); w = maxLado; }
        else { w = Math.round(w * (maxLado / h)); h = maxLado; }
      }
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", calidad));
    };
    img.onerror = reject;
    img.src = url;
  });
}

// ============================================
// PARSERS CSV (GOOGLE SHEETS AVANZADO Y SIMPLE)
// ============================================
function parseCSV(texto) {
  const filas = [];
  let fila = [], celda = "", enComillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i], sig = texto[i + 1];
    if (c === '"' && enComillas && sig === '"') { celda += '"'; i++; }
    else if (c === '"') { enComillas = !enComillas; }
    else if (c === ',' && !enComillas) { fila.push(celda.trim()); celda = ""; }
    else if ((c === '\n' || c === '\r') && !enComillas) {
      if (c === '\r' && sig === '\n') i++;
      fila.push(celda.trim());
      if (fila.some(x => x !== "")) filas.push(fila);
      fila = []; celda = "";
    } else { celda += c; }
  }
  if (celda || fila.length) { fila.push(celda.trim()); if (fila.some(x => x !== "")) filas.push(fila); }
  return filas;
}

function normalizarHeader(h) {
  return (h || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function parsePrecio(str) {
  if (!str) return null;
  let limpio = str.replace(/[^0-9.,]/g, "");
  if (limpio.includes(",") && !limpio.includes(".")) limpio = limpio.replace(",", ".");
  else if (limpio.includes(",") && limpio.includes(".")) limpio = limpio.replace(/,/g, "");
  const num = parseFloat(limpio);
  return isNaN(num) ? null : num;
}

async function sincronizarSheetsAvanzado(url) {
  const estado = document.getElementById("sheets-estado");
  if (!url) { estado.textContent = "Pega primero el enlace CSV publicado."; return; }
  estado.textContent = "⏳ Sincronizando...";
  try {
    const resp = await fetch(url);
    const filas = parseCSV(await resp.text());
    if (filas.length < 2) throw new Error("Vacío");
    const headers = filas[0].map(normalizarHeader);
    const idx = (claves) => headers.findIndex(h => claves.some(k => h.includes(k)));
    const iCod = idx(["codigo", "sku"]), iCat = idx(["categoria"]), iNom = idx(["nombre", "producto"]);
    const iMod = idx(["modelo"]), iVar = idx(["variante", "color", "talla"]), iPre = idx(["precio"]), iStk = idx(["stock", "existencia", "cantidad"]);
    if (iNom === -1) throw new Error("Falta columna Nombre");

    const items = [];
    for (let r = 1; r < filas.length; r++) {
      const f = filas[r], nombre = f[iNom] || "";
      if (!nombre) continue;
      const precio = iPre !== -1 ? parsePrecio(f[iPre]) : null;
      const modelo = iMod !== -1 ? (f[iMod] || "") : "";
      const variante = iVar !== -1 ? (f[iVar] || "") : "";
      const stockRaw = iStk !== -1 ? f[iStk] : "";
      const stock = stockRaw !== "" ? parseInt(stockRaw, 10) : null;
      if (precio === null && !modelo && !variante) continue;
      items.push({ codigo: iCod !== -1 ? (f[iCod] || "") : "", categoria: iCat !== -1 ? (f[iCat] || "") : "", nombre, modelo, variante, precio, stock: isNaN(stock) ? null : stock });
    }
    catalogoSheets = items;
    estado.textContent = `✓ ${items.length} variantes cargadas. Guarda los cambios de tu tienda.`;
  } catch {
    estado.textContent = "✕ Error al leer el Sheet. Verifica que esté publicado en la web como CSV.";
  }
}

async function sincronizarSheetsSimple(url) {
  const estado = document.getElementById("sheets-simple-estado");
  if (!url) { estado.textContent = "Pega primero el enlace CSV publicado."; return; }
  estado.textContent = "⏳ Actualizando precios...";
  try {
    const resp = await fetch(url);
    const filas = parseCSV(await resp.text());
    if (filas.length < 2) throw new Error("Vacío");
    const headers = filas[0].map(normalizarHeader);
    const idx = (claves) => headers.findIndex(h => claves.some(k => h.includes(k)));
    const iNom = idx(["nombre", "producto"]), iPre = idx(["precio"]), iEst = idx(["estado", "disponib"]);
    if (iNom === -1) throw new Error("Falta columna Nombre");

    let actualizados = 0;
    for (let r = 1; r < filas.length; r++) {
      const f = filas[r], nombre = f[iNom] || "";
      if (!nombre) continue;
      const precio = iPre !== -1 ? (f[iPre] || "") : "";
      const estRaw = iEst !== -1 ? normalizarHeader(f[iEst]) : "disponible";
      const est = estRaw.includes("agot") ? "agotado" : estRaw.includes("temp") ? "temporada" : "disponible";

      const existente = catalogoSimple.find(p => normalizarHeader(p.nombre) === normalizarHeader(nombre));
      if (existente) {
        if (precio) existente.precio = precio;
        existente.estado = est;
      } else {
        catalogoSimple.push({ nombre, precio, estado: est, foto: null });
      }
      actualizados++;
    }
    dibujarCatalogoSimpleVendedor();
    estado.textContent = `✓ ${actualizados} productos actualizados. Recuerda guardar los cambios.`;
  } catch {
    estado.textContent = "✕ Error al leer el Sheet simple.";
  }
}

// ============================================
// AUTENTICACIÓN Y PERFIL PERSONAL
// ============================================
function usuarioAEmail(u) {
  return `${u.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "")}@tianguis.app`;
}

onAuthStateChanged(auth, async (user) => {
  usuarioActual = user;
  const lblVendedor = document.getElementById("perfil-vendedor-label");
  const btnRepartidor = document.getElementById("perfil-btn-repartidor");
  if (user) {
    const snap = await getDoc(doc(db, "usuarios", user.uid));
    perfilUsuario = snap.exists() ? snap.data() : { nombreUsuario: user.email.split("@")[0], celular: "", favoritos: [], roles: { comprador: true, vendedor: false, repartidor: false } };
    document.getElementById("cuenta-invitado").style.display = "none";
    document.getElementById("cuenta-perfil").style.display = "block";
    mostrarSubVistaCuenta("hub");
    document.getElementById("cuenta-nombre-usuario").textContent = `@${perfilUsuario.nombreUsuario}`;
    document.getElementById("cuenta-input-celular").value = perfilUsuario.celular || "";
    const dir = perfilUsuario.direccionEntrega;
    const dirResumen = document.getElementById("cuenta-dir-resumen");
    if (dirResumen) {
      dirResumen.textContent = dir?.lat
        ? `✓ Guardada: ${dir.referencia || "Ubicación en mapa"} (${dir.lat.toFixed(4)}, ${dir.lng.toFixed(4)})`
        : "Aún no configuras una dirección fija (se usa tu GPS actual).";
    }
    if (lblVendedor) lblVendedor.textContent = perfilUsuario.roles?.vendedor ? "🏪 Mi tienda" : "🚀 Quiero vender";
    if (btnRepartidor) btnRepartidor.style.display = perfilUsuario.roles?.repartidor ? "flex" : "none";
    actualizarContadorFavoritos();
    cargarMisListas();
    if (listaPendienteId) {
      const idRetry = listaPendienteId;
      listaPendienteId = null;
      cargarListaPorId(idRetry);
    }
  } else {
    perfilUsuario = null;
    document.getElementById("cuenta-invitado").style.display = "block";
    document.getElementById("cuenta-perfil").style.display = "none";
    if (lblVendedor) lblVendedor.textContent = "🚀 Quiero vender";
    if (btnRepartidor) btnRepartidor.style.display = "none";
    const badgeFav = document.getElementById("perfil-contador-favoritos");
    if (badgeFav) badgeFav.textContent = "";
    misListas = [];
    if (listaActiva && !listaActiva.publica) salirDeListaActiva();
  }

  dibujarTiendas();
});

function actualizarContadorFavoritos() {
  const total = perfilUsuario?.favoritos?.length || 0;
  const badgeFav = document.getElementById("perfil-contador-favoritos");
  if (badgeFav) badgeFav.textContent = total > 0 ? total : "";
}

document.getElementById("btn-toggle-login").onclick = () => {
  document.getElementById("btn-toggle-login").classList.add("activo");
  document.getElementById("btn-toggle-registro").classList.remove("activo");
  document.getElementById("form-login").style.display = "block";
  document.getElementById("form-registro").style.display = "none";
};
document.getElementById("btn-toggle-registro").onclick = () => {
  document.getElementById("btn-toggle-registro").classList.add("activo");
  document.getElementById("btn-toggle-login").classList.remove("activo");
  document.getElementById("form-registro").style.display = "block";
  document.getElementById("form-login").style.display = "none";
};

document.getElementById("form-login").onsubmit = async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("login-error"); errEl.style.display = "none";
  try {
    await signInWithEmailAndPassword(auth, usuarioAEmail(document.getElementById("login-usuario").value), document.getElementById("login-password").value);
    mostrarVista("principal");
  } catch { errEl.textContent = "Usuario o contraseña incorrectos."; errEl.style.display = "block"; }
};

document.getElementById("form-registro").onsubmit = async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("registro-error"); errEl.style.display = "none";
  const u = document.getElementById("registro-usuario").value.trim();
  const cel = document.getElementById("registro-celular").value.trim();
  const pass = document.getElementById("registro-password").value;
  const passConfirm = document.getElementById("registro-password-confirm").value;

  const errU = validarNombreSoloLetras(u, false);
  if (errU) { errEl.textContent = errU; errEl.style.display = "block"; return; }
  const errCel = validarTelefonoMX(cel);
  if (errCel) { errEl.textContent = errCel; errEl.style.display = "block"; return; }
  if (pass.length < 6) { errEl.textContent = "La contraseña debe tener al menos 6 caracteres."; errEl.style.display = "block"; return; }
  if (pass !== passConfirm) { errEl.textContent = "Las contraseñas no coinciden."; errEl.style.display = "block"; return; }

  try {
    const cred = await createUserWithEmailAndPassword(auth, usuarioAEmail(u), pass);
    await setDoc(doc(db, "usuarios", cred.user.uid), {
      nombreUsuario: u,
      celular: cel,
      favoritos: [],
      roles: { comprador: true, vendedor: false, repartidor: false },
      creadoEn: serverTimestamp()
    });
    mostrarVista("principal");
  } catch (err) {
    errEl.textContent = err.code === "auth/email-already-in-use" ? "Ese usuario ya existe." : "Error al crear cuenta.";
    errEl.style.display = "block";
  }
};

document.getElementById("btn-guardar-perfil-usuario").onclick = async () => {
  if (!usuarioActual) return;
  const cel = document.getElementById("cuenta-input-celular").value.trim();
  await updateDoc(doc(db, "usuarios", usuarioActual.uid), { celular: cel });
  perfilUsuario.celular = cel;
  const nota = document.getElementById("cuenta-guardado-nota");
  nota.textContent = "✓ Perfil actualizado"; nota.style.display = "block";
  setTimeout(() => nota.style.display = "none", 2500);
};

document.getElementById("btn-cerrar-sesion").onclick = async () => { await signOut(auth); mostrarVista("principal"); };

// ============================================
// FEED PRINCIPAL (TIENDAS POR FUERA + MAPA)
// ============================================
onSnapshot(collection(db, "tiendas"), (snap) => {
  tiendas = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  dibujarTiendas();
});

if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      ubicacionUsuario = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      if (mapa && !mapaYaCentradoEnUsuario) {
        mapaYaCentradoEnUsuario = true;
        mapa.easeTo({
          center: [ubicacionUsuario.lng, ubicacionUsuario.lat],
          zoom: ZOOM_MAPA_INICIAL,
          duration: 600
        });
      }
      dibujarTiendas();
    },
    () => {}, { timeout: 6000 }
  );
}

function dibujarCategorias() {
  const cont = document.getElementById("categorias"); cont.innerHTML = "";
  categorias.forEach(cat => {
    const pill = document.createElement("div");
    pill.className = "pill" + (cat.nombre === categoriaActiva ? " activa" : "");
    pill.textContent = cat.emoji ? `${cat.emoji} ${cat.nombre}` : cat.nombre;
    pill.onclick = () => { soloFavoritos = false; categoriaActiva = cat.nombre; subcategoriaActiva = "Todas"; dibujarCategorias(); dibujarSubcategorias(); dibujarTiendas(); };
    cont.appendChild(pill);
  });
}

function dibujarSubcategorias() {
  const cont = document.getElementById("subcategorias"); cont.innerHTML = "";
  if (categoriaActiva === "Todas") return;
  const subs = subcategoriasPorCategoria[categoriaActiva] || [];
  if (!subs.length) return;
  ["Todas", ...subs].forEach(sub => {
    const pill = document.createElement("div");
    pill.className = "pill-sub" + (sub === subcategoriaActiva ? " activa" : "");
    pill.textContent = sub;
    pill.onclick = () => { subcategoriaActiva = sub; dibujarSubcategorias(); dibujarTiendas(); };
    cont.appendChild(pill);
  });
}

function sincronizarControlesVista() {
  const enLista = document.getElementById("lista-tiendas").style.display === "flex";
  const selWrap = document.getElementById("selector-contenido-lista");
  const catsEl = document.getElementById("categorias");
  const subsEl = document.getElementById("subcategorias");
  const filtrosZonasEl = document.getElementById("filtros-zonas");

  if (selWrap) selWrap.style.display = enLista ? "flex" : "none";

  const mostrarZonas = enLista && modoLista === "zonas";
  if (catsEl) catsEl.style.display = mostrarZonas ? "none" : "flex";
  if (subsEl) subsEl.style.display = mostrarZonas ? "none" : "flex";
  if (filtrosZonasEl) filtrosZonasEl.style.display = mostrarZonas ? "flex" : "none";

  document.querySelectorAll("#selector-contenido-lista .tab-contenido-lista").forEach(btn => {
    btn.classList.toggle("activa", btn.dataset.modo === modoLista);
  });

  renderBannerListaActiva();
}

function dibujarFiltrosZonas() {
  const cont = document.getElementById("filtros-zonas");
  if (!cont) return;
  cont.innerHTML = "";
  FILTROS_ZONAS.forEach(f => {
    const pill = document.createElement("div");
    pill.className = "pill" + (f.key === filtroZonaActivo ? " activa" : "");
    pill.textContent = f.emoji ? `${f.emoji} ${f.label}` : f.label;
    pill.onclick = () => {
      filtroZonaActivo = f.key;
      dibujarFiltrosZonas();
      dibujarTiendas();
    };
    cont.appendChild(pill);
  });
}

function obtenerPuntoCotizacion() {
  const dir = perfilUsuario?.direccionEntrega;
  if (dir?.lat && dir?.lng) return { lat: dir.lat, lng: dir.lng };
  return ubicacionUsuario;
}

function normalizarTexto(str) {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function distanciaLevenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + costo);
    }
    prev = curr;
  }
  return prev[b.length];
}

function coincideAproximado(textoOriginal, consultaOriginal) {
  const texto = normalizarTexto(textoOriginal);
  const consulta = normalizarTexto(consultaOriginal);
  if (!consulta) return true;
  if (!texto) return false;
  if (texto.includes(consulta)) return true;

  const palabrasQuery = consulta.split(/\s+/).filter(Boolean);
  const palabrasTexto = texto.split(/[\s,./\-_()]+/).filter(Boolean);

  return palabrasQuery.every(pq => {
    if (texto.includes(pq)) return true;
    const maxErrores = pq.length <= 3 ? 0 : pq.length <= 6 ? 1 : 2;
    return palabrasTexto.some(pt => {
      if (Math.abs(pt.length - pq.length) > maxErrores) return false;
      return distanciaLevenshtein(pq, pt) <= maxErrores;
    });
  });
}

function obtenerTiendasFiltradas() {
  const favs = new Set(perfilUsuario?.favoritos || []);
  const idsLista = listaActiva ? new Set(listaActiva.tiendaIds || []) : null;
  const q = textoBusqueda.trim();
  const origenCot = obtenerPuntoCotizacion();
  return tiendas
    .map(t => {
      const coords = obtenerCoordsActivasTienda(t);
      const km = (origenCot && coords) ? calcularDistanciaKm(origenCot.lat, origenCot.lng, coords.lat, coords.lng) : null;
      return { ...t, coordsActivas: coords, distanciaKm: km, costoEnvio: calcularTarifaEnvio(km), esFavorito: favs.has(t.id) };
    })
    .filter(t => !idsLista || idsLista.has(t.id))
    .filter(t => idsLista || !soloFavoritos || t.esFavorito)
    .filter(t => categoriaActiva === "Todas" || (t.categorias || []).includes(categoriaActiva))
    .filter(t => subcategoriaActiva === "Todas" || (t.subcategorias || []).includes(subcategoriaActiva))
    .filter(t => {
      if (!q) return true;
      const bolsaTexto = [
        t.nombre,
        t.descripcion,
        ...(t.categorias || []),
        ...(t.subcategorias || []),
        ...(t.catalogoSimple || []).map(p => p.nombre),
        ...(t.catalogoSheets || []).map(i => `${i.nombre} ${i.modelo} ${i.variante}`)
      ].filter(Boolean).join(" ");
      return coincideAproximado(bolsaTexto, q);
    })
    .sort((a, b) => (a.distanciaKm === null ? 1 : b.distanciaKm === null ? -1 : a.distanciaKm - b.distanciaKm));
}

function obtenerCentroZona(z) {
  const pts = z.coords.slice(0, -1);
  return {
    lng: pts.reduce((s, p) => s + p[0], 0) / pts.length,
    lat: pts.reduce((s, p) => s + p[1], 0) / pts.length
  };
}

function obtenerZonasFiltradas({ soloPorBusqueda = false } = {}) {
  const q = textoBusqueda.trim();
 if (soloPorBusqueda && (!q || soloFavoritos || listaActiva)) return [];
  const diaHoy = new Date().getDay();
  const origen = obtenerPuntoCotizacion();

  return ZONAS_COMERCIALES
    .map(z => {
      const centro = obtenerCentroZona(z);
      const km = origen ? calcularDistanciaKm(origen.lat, origen.lng, centro.lat, centro.lng) : null;
      return {
        ...z,
        activoHoy: z.dias.includes(diaHoy),
        centro,
        distanciaKm: km
      };
    })
    .filter(z => {
      if (soloPorBusqueda) return true;
      if (filtroZonaActivo === "hoy") return z.activoHoy;
      if (filtroZonaActivo !== "todos") return z.categoria === filtroZonaActivo;
      return true;
    })
    .filter(z => {
      if (!q) return true;
      const labelCat = z.categoria === "mercado"
        ? "mercado municipal"
        : z.categoria === "zona_comercio"
          ? "zona de comercio local"
          : "tianguis";
      const bolsa = `${z.nombre} ${z.lugar} ${z.categoria} ${labelCat} ${z.diasTexto}`;
      return coincideAproximado(bolsa, q);
    })
    .sort((a, b) => {
      if (a.distanciaKm !== null && b.distanciaKm !== null) return a.distanciaKm - b.distanciaKm;
      if (a.distanciaKm !== null) return -1;
      if (b.distanciaKm !== null) return 1;
      return a.nombre.localeCompare(b.nombre, "es");
    });
}

function crearCardZona(z) {
  const icono = z.categoria === "mercado" ? "🧺" : z.categoria === "zona_comercio" ? "🛍️" : "🎪";
  const card = document.createElement("div");
  card.className = "tienda-card";
  card.innerHTML = `
    <div class="tienda-nombre">${icono} ${z.nombre}</div>
    <div class="tienda-subfila">
      <div>
        <div class="tienda-categoria">📍 ${z.lugar}</div>
        <div class="tienda-badge">🗓️ ${z.diasTexto} · ⏰ ${z.horario}</div>
      </div>
      <div class="tienda-meta-derecha">
        <div class="tienda-distancia">${textoDistancia(z.distanciaKm)}</div>
        <span class="badge-estado ${z.activoHoy ? "badge-disponible" : "badge-temporada"}" style="white-space:nowrap;">
          ${z.activoHoy ? "Abierto hoy" : "Hoy no abre"}
        </span>
      </div>
    </div>
  `;
   card.onclick = () => {
   cerrarBusquedaSinRestaurar();
    cambiarVistaListaMapa("mapa");
    setTimeout(() => {
      mapa?.flyTo({ center: [z.centro.lng, z.centro.lat], zoom: 15.5 });
      mostrarTarjetaTianguis(z);
    }, 150);
  };
  return card;
}

function dibujarTiendas() {
  const cont = document.getElementById("lista-tiendas");
  cont.innerHTML = "";

  if (modoLista === "zonas") {
    const zonas = obtenerZonasFiltradas({ soloPorBusqueda: false });
    if (!zonas.length) {
      const msg = textoBusqueda.trim()
        ? "No encontramos tianguis ni mercados con esa búsqueda."
        : "Aún no hay lugares registrados en este filtro.";
      cont.innerHTML = `<div class="sin-resultados">${msg}</div>`;
    } else {
      zonas.forEach(z => cont.appendChild(crearCardZona(z)));
    }
  } else {
    const lista = obtenerTiendasFiltradas();
    const zonasEncontradas = obtenerZonasFiltradas({ soloPorBusqueda: true });

    if (!lista.length && !zonasEncontradas.length) {
      let msgVacio = "No encontramos tiendas ni tianguis con ese filtro.";
      if (listaActiva) {
        msgVacio = !(listaActiva.tiendaIds || []).length
          ? "Esta lista aún no tiene negocios agregados."
          : "Ningún negocio de esta lista coincide con el filtro actual.";
      } else if (soloFavoritos) {
        msgVacio = "Aún no tienes tiendas en favoritos.";
      }
      cont.innerHTML = `<div class="sin-resultados">${msgVacio}</div>`;
    } else {
      const ahora = Date.now();
      lista.forEach(t => {
        const card = document.createElement("div"); card.className = "tienda-card";
        const envioTxt = textoEnvioCorto(t.costoEnvio);
        const historiasActivas = t.tipoNegocio === "diario" ? (t.historias || []).filter(h => h.expiraEn > ahora).length : 0;
        let badge = t.tipoUbicacion === "dias" ? "🗓️ Ubicación por días" : t.tipoUbicacion === "hora" ? "🚐 Negocio móvil" : "";
        if (historiasActivas > 0) badge += (badge ? " · " : "") + `✨ ${historiasActivas} historia(s) hoy`;

        card.innerHTML = `
          <div class="tienda-nombre">${t.nombre}</div>
          <div class="tienda-subfila">
            <div>
              <div class="tienda-categoria">${textoCategorias(t)}</div>
              ${badge ? `<div class="tienda-badge">${badge}</div>` : ""}
            </div>
            <div class="tienda-meta-derecha">
              <div class="tienda-distancia">${textoDistancia(t.distanciaKm)}</div>
              <div class="tienda-envio-chip">${envioTxt}</div>
            </div>
          </div>
        `;
        card.onclick = () => { negocioSeleccionadoEnMapa = t; mostrarTarjetaMapa(t); };
        cont.appendChild(card);
      });

      if (zonasEncontradas.length) {
        const titulo = document.createElement("div");
        titulo.className = "lista-seccion-titulo";
        titulo.textContent = "Tianguis y mercados encontrados";
        cont.appendChild(titulo);
        zonasEncontradas.forEach(z => cont.appendChild(crearCardZona(z)));
      }
    }
  }

  if (mapa) dibujarMarcadoresMapa();
}

// ============================================
// MAPA PRINCIPAL
// ============================================
function cambiarVistaListaMapa(nombre) {
  modoPrincipalActual = nombre;
  document.getElementById("lista-tiendas").style.display = nombre === "lista" ? "flex" : "none";
  document.getElementById("mapa-contenedor").style.display = nombre === "mapa" ? "block" : "none";
  document.body.classList.toggle("modo-mapa", nombre === "mapa");
  sincronizarControlesVista();
  actualizarNavInferior(vistaActual);
  if (nombre === "lista") { cerrarTarjetaMapa(); dibujarTiendas(); }
  if (nombre === "mapa") { if (!mapa) inicializarMapa(); else mapa.resize(); dibujarMarcadoresMapa(); }
}

let marcadorUsuarioMapa = null;

function registrarEmojisEnMapa(mapaInstancia) {
 const emojis = [...new Set(["🏪", "🎪", "🧺", "🛍️", ...categorias.map(c => c.emoji).filter(Boolean)])];
  emojis.forEach(emoji => {
    if (mapaInstancia.hasImage(emoji)) return;
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.font = "44px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(emoji, 32, 35);
    const imgData = ctx.getImageData(0, 0, 64, 64);
    mapaInstancia.addImage(emoji, { width: 64, height: 64, data: imgData.data }, { pixelRatio: 2 });
  });
}

function inicializarMapa() {
  const lngs = ZONA_CAUCEL_COORDS.map(c => c[0]), lats = ZONA_CAUCEL_COORDS.map(c => c[1]);
  const vistaInicial = ubicacionUsuario
    ? {
        center: [ubicacionUsuario.lng, ubicacionUsuario.lat],
        zoom: ZOOM_MAPA_INICIAL
      }
    : {
        bounds: [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
        fitBoundsOptions: { padding: 30 }
      };
  if (ubicacionUsuario) mapaYaCentradoEnUsuario = true;

  mapa = new maplibregl.Map({
    container: "mapa-contenedor",
    style: "https://tiles.openfreemap.org/styles/liberty",
    ...vistaInicial
  });

  mapa.on("load", () => {
    registrarEmojisEnMapa(mapa);

    // 1. Polígono de Caucel
    mapa.addSource("zona-caucel", {
      type: "geojson",
      data: { type: "Feature", geometry: { type: "Polygon", coordinates: [ZONA_CAUCEL_COORDS] } }
    });
    mapa.addLayer({ id: "zona-relleno", type: "fill", source: "zona-caucel", paint: { "fill-color": "#C1440E", "fill-opacity": 0.06 } });
    mapa.addLayer({ id: "zona-borde", type: "line", source: "zona-caucel", paint: { "line-color": "#C1440E", "line-width": 2, "line-dasharray": [2, 2] } });

    // 1.5 Polígonos de Tianguis, Mercados y Zonas de Comercio Local
    const diaHoy = new Date().getDay();
    const metaCategoria = {
      tianguis:      { icono: "🎪", colorInactivo: "#C1440E", colorActivo: "#3D5A34" },
      mercado:       { icono: "🧺", colorInactivo: "#1E6091", colorActivo: "#1E6091" },
      zona_comercio: { icono: "🛍️", colorInactivo: "#D97706", colorActivo: "#3D5A34" }
    };

    // Dibujamos mercados al final para que queden visualmente encima si están dentro de un tianguis
    const zonasOrdenadas = [...ZONAS_COMERCIALES].sort((a, b) =>
      (a.categoria === "mercado" ? 1 : 0) - (b.categoria === "mercado" ? 1 : 0)
    );

    const tianguisFeatures = zonasOrdenadas.map(z => {
      const meta = metaCategoria[z.categoria] || metaCategoria.tianguis;
      const activoHoy = z.dias.includes(diaHoy);
      return {
        type: "Feature",
      geometry: { type: "Polygon", coordinates: [z.coords, ...(z.huecos || [])] },
        properties: {
          id: z.id,
          categoria: z.categoria,
          nombre: z.nombre,
          activoHoy,
          color: activoHoy ? meta.colorActivo : meta.colorInactivo,
          opacidad: z.categoria === "mercado" ? 0.30 : (activoHoy ? 0.35 : 0.22)
        }
      };
    });

    const tianguisCentros = zonasOrdenadas.map(z => {
      const meta = metaCategoria[z.categoria] || metaCategoria.tianguis;
      const activoHoy = z.dias.includes(diaHoy);
      const pts = z.coords.slice(0, -1);
      const lng = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const lat = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      return {
        type: "Feature",
        geometry: { type: "Point", coordinates: [lng, lat] },
        properties: {
          id: z.id,
          categoria: z.categoria,
          nombre: z.nombre,
          icono: meta.icono,
          color: activoHoy ? meta.colorActivo : meta.colorInactivo
        }
      };
    });

    mapa.addSource("tianguis-fisicos-src", {
      type: "geojson",
      data: { type: "FeatureCollection", features: tianguisFeatures }
    });

mapa.addSource("tianguis-centros-src", {
      type: "geojson",
      data: { type: "FeatureCollection", features: tianguisCentros },
      cluster: true,
      clusterMaxZoom: 15, // A partir de zoom 15 siempre se muestran separados
      clusterRadius: 32   // Radio corto: solo agrupa los que realmente se enciman
    });

    mapa.addLayer({
      id: "tianguis-fisicos-fill",
      type: "fill",
      source: "tianguis-fisicos-src",
      paint: {
        "fill-color": ["get", "color"],
        "fill-opacity": ["get", "opacidad"]
      }
    });

    mapa.addLayer({
      id: "tianguis-fisicos-borde",
      type: "line",
      source: "tianguis-fisicos-src",
      paint: {
        "line-color": ["get", "color"],
        "line-width": 2.2
      }
    });

    // Burbuja cuando 2 o más tianguis/mercados se enciman
    mapa.addLayer({
      id: "tianguis-clusters",
      type: "circle",
      source: "tianguis-centros-src",
      filter: ["has", "point_count"],
      paint: {
        "circle-color": "#C1440E",
        "circle-radius": ["step", ["get", "point_count"], 15, 5, 19, 10, 23],
        "circle-stroke-width": 2.5,
        "circle-stroke-color": "#FFFFFF"
      }
    });

    mapa.addLayer({
      id: "tianguis-cluster-count",
      type: "symbol",
      source: "tianguis-centros-src",
      filter: ["has", "point_count"],
      layout: {
        "text-allow-overlap": true,
        "text-ignore-placement": true,
        "text-field": "{point_count_abbreviated}",
        "text-font": ["Noto Sans Regular"],
        "text-size": 13
      },
      paint: {
        "text-color": "#FFFFFF"
      }
    });

    // Ícono individual (solo cuando no está agrupado)
    mapa.addLayer({
      id: "tianguis-centro-bg",
      type: "circle",
      source: "tianguis-centros-src",
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-color": ["get", "color"],
        "circle-radius": 13,
        "circle-stroke-width": 2.5,
        "circle-stroke-color": "#FFFFFF"
      }
    });

    mapa.addLayer({
      id: "tianguis-centro-icono",
      type: "symbol",
      source: "tianguis-centros-src",
      filter: ["!", ["has", "point_count"]],
      layout: {
        "text-field": ["step", ["zoom"], "", 13.5, ["get", "nombre"]],
        "icon-image": ["get", "icono"],
        "icon-size": 0.65,
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "text-font": ["Noto Sans Regular"],
        "text-size": 11,
        "text-offset": [0, 1.7],
        "text-anchor": "top",
        "text-optional": true,
        "text-allow-overlap": false
      },
      paint: {
        "text-color": ["get", "color"],
        "text-halo-color": "#FFFFFF",
        "text-halo-width": 1.8,
        // Debajo de zoom 13.5 solo se ve el ícono; al acercarte aparece el nombre
        "text-opacity": ["step", ["zoom"], 0, 13.5, 1]
      }
    });

    // Al tocar una burbuja de zonas -> hace zoom automático para separarlas
    mapa.on("click", "tianguis-clusters", async (e) => {
      const f = mapa.queryRenderedFeatures(e.point, { layers: ["tianguis-clusters"] })[0];
      if (!f) return;
      const zoom = await mapa.getSource("tianguis-centros-src").getClusterExpansionZoom(f.properties.cluster_id);
      mapa.easeTo({ center: f.geometry.coordinates, zoom: Math.min(zoom + 0.8, 17) });
    });

    const abrirTianguisDesdeMapa = (e) => {
      const hitsBloqueo = mapa.queryRenderedFeatures(e.point, {
        layers: ["clusters", "punto-tienda-bg", "punto-tienda-icono", "tianguis-clusters"]
      });
      if (hitsBloqueo.length) return;

      const hitsZona = mapa.queryRenderedFeatures(e.point, {
        layers: ["tianguis-centro-icono", "tianguis-centro-bg", "tianguis-fisicos-fill"]
      });
      if (!hitsZona.length) return;

      // Si el clic cayó sobre un Mercado dentro de un Tianguis (como San Roque), priorizamos el Mercado
      const f = hitsZona.find(h => h.properties.categoria === "mercado") || hitsZona[0];
      const tf = ZONAS_COMERCIALES.find(x => x.id === f.properties.id);
      if (tf) mostrarTarjetaTianguis(tf);
    };

    mapa.on("click", "tianguis-fisicos-fill", abrirTianguisDesdeMapa);
    mapa.on("click", "tianguis-centro-bg", abrirTianguisDesdeMapa);
    mapa.on("click", "tianguis-centro-icono", abrirTianguisDesdeMapa);
    
    // 2. Fuente de tiendas con Clustering nativo
    mapa.addSource("tiendas-src", {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
      cluster: true,
      clusterMaxZoom: 15, // A partir de zoom 15 se separan por completo
      clusterRadius: 48   // Radio en px para agrupar negocios cercanos
    });

    // Círculo del grupo (cluster)
    mapa.addLayer({
      id: "clusters",
      type: "circle",
      source: "tiendas-src",
      filter: ["has", "point_count"],
      paint: {
        "circle-color": ["step", ["get", "point_count"], "#C1440E", 10, "#E8A317", 25, "#3D5A34"],
        "circle-radius": ["step", ["get", "point_count"], 18, 10, 22, 25, 26],
        "circle-stroke-width": 3,
        "circle-stroke-color": "#FFFFFF"
      }
    });

  // Número dentro del grupo
    mapa.addLayer({
      id: "cluster-count",
      type: "symbol",
      source: "tiendas-src",
      filter: ["has", "point_count"],
      layout: {
        "text-field": "{point_count_abbreviated}",
        "text-size": 13,
        "text-font": ["Noto Sans Regular"],
        "text-allow-overlap": true,
        "text-ignore-placement": true
      },
      paint: { "text-color": "#FFFFFF" }
    });

    // Fondo circular compacto para negocio individual
    mapa.addLayer({
      id: "punto-tienda-bg",
      type: "circle",
      source: "tiendas-src",
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-color": "#FFFFFF",
        "circle-radius": 14,
        "circle-stroke-width": 2.5,
        "circle-stroke-color": "#C1440E"
      }
    });

    // Ícono (emoji de categoría) encima del círculo
    mapa.addLayer({
      id: "punto-tienda-icono",
      type: "symbol",
      source: "tiendas-src",
      filter: ["!", ["has", "point_count"]],
      layout: {
        "icon-image": ["get", "emoji"],
        "icon-size": 0.65,
        "icon-allow-overlap": true
      }
    });

    // Al tocar un grupo -> hace zoom para separar los negocios
    mapa.on("click", "clusters", async (e) => {
      const f = mapa.queryRenderedFeatures(e.point, { layers: ["clusters"] })[0];
      if (!f) return;
      const zoom = await mapa.getSource("tiendas-src").getClusterExpansionZoom(f.properties.cluster_id);
      mapa.easeTo({ center: f.geometry.coordinates, zoom: Math.min(zoom + 1, 17) });
    });

    // Al tocar un negocio individual -> abre su tarjeta
    // Al tocar un negocio individual -> abre su tarjeta
    const abrirDesdeMapa = (e) => {
      const f = e.features?.[0];
      if (!f) return;
      const t = obtenerTiendasFiltradas().find(x => x.id === f.properties.id);
      if (!t) return;
      negocioSeleccionadoEnMapa = t;
      mostrarTarjetaMapa(t);
    };
    mapa.on("click", "punto-tienda-bg", abrirDesdeMapa);
    mapa.on("click", "punto-tienda-icono", abrirDesdeMapa);

    // Cerrar tarjeta si toca el mapa vacío
    mapa.on("click", (e) => {
      const hits = mapa.queryRenderedFeatures(e.point, {
        layers: [
          "clusters", "punto-tienda-bg", "punto-tienda-icono",
          "tianguis-clusters", "tianguis-fisicos-fill", "tianguis-centro-bg", "tianguis-centro-icono"
        ]
      });
      if (!hits.length) cerrarTarjetaMapa();
    });

    dibujarMarcadoresMapa();
  });
}

function dibujarMarcadoresMapa() {
  if (!mapa || !mapa.getSource("tiendas-src")) return;

  const features = obtenerTiendasFiltradas()
    .filter(t => t.coordsActivas)
    .map(t => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [t.coordsActivas.lng, t.coordsActivas.lat] },
      properties: {
        id: t.id,
        emoji: emojiDeCategoria(t.categorias?.[0]) || "🏪"
      }
    }));

  mapa.getSource("tiendas-src").setData({ type: "FeatureCollection", features });

  // Punto azul de tu ubicación
  if (ubicacionUsuario) {
    if (!marcadorUsuarioMapa) {
      const elU = document.createElement("div");
      elU.className = "marcador-usuario";
      marcadorUsuarioMapa = new maplibregl.Marker({ element: elU })
        .setLngLat([ubicacionUsuario.lng, ubicacionUsuario.lat])
        .addTo(mapa);
    } else {
      marcadorUsuarioMapa.setLngLat([ubicacionUsuario.lng, ubicacionUsuario.lat]);
    }
  }
}

function mostrarTarjetaMapa(t) {
  const tarjeta = document.getElementById("tarjeta-mapa");
  const msg = encodeURIComponent(`Hola ${t.nombre}, te vi en Tianguis.`);
  const urlMaps = t.coordsActivas
    ? `https://www.google.com/maps/dir/?api=1&destination=${t.coordsActivas.lat},${t.coordsActivas.lng}`
    : "#";

  const svgMaps = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s-7-6.5-7-12a7 7 0 1 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>`;
  const svgWa = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12.03 2C6.5 2 2 6.48 2 12c0 1.96.56 3.79 1.54 5.33L2 22l4.82-1.51A9.96 9.96 0 0 0 12.03 22C17.56 22 22 17.52 22 12S17.56 2 12.03 2zm5.82 14.12c-.24.68-1.42 1.3-1.96 1.38-.5.07-1.15.1-1.85-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.47.27-.3.6-.37.8-.37h.58c.18 0 .43-.07.67.51.25.6.84 2.06.92 2.21.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.31.4-.45.53-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.14 1.01 2.09 1.33 2.39 1.48.3.15.47.12.65-.07.18-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.35.08.13.08.73-.17 1.41z"/></svg>`;

  tarjeta.innerHTML = `
    <button class="tarjeta-cerrar" id="tarjeta-cerrar-btn" aria-label="Cerrar">✕</button>
    <div class="tienda-nombre" style="padding-right:32px;">${t.nombre}</div>
    <div class="tienda-categoria">${textoCategorias(t)}</div>
    <div class="perfil-distancia" style="margin-top:4px;">${textoDistancia(t.distanciaKm)} ${t.costoEnvio ? `· ${textoEnvioCorto(t.costoEnvio)}` : ""}</div>
    ${t.descripcion ? `<div class="tarjeta-desc">${t.descripcion}</div>` : ""}
    <div class="tarjeta-acciones-fila">
      <button type="button" class="btn-tarjeta-entrar" id="tarjeta-vermas">Entrar a la tienda →</button>
      <a class="btn-burbuja-icono btn-burbuja-maps" href="${urlMaps}" target="_blank" title="Abrir en Google Maps" aria-label="Google Maps">${svgMaps}</a>
      <a class="btn-burbuja-icono btn-burbuja-wa" href="https://wa.me/52${t.whatsapp}?text=${msg}" target="_blank" title="WhatsApp" aria-label="WhatsApp">${svgWa}</a>
    </div>
  `;

  document.getElementById("tarjeta-cerrar-btn").onclick = cerrarTarjetaMapa;
  document.getElementById("tarjeta-vermas").onclick = () => {
    cerrarTarjetaMapa();
    abrirPerfilTienda(t);
  };
  tarjeta.classList.add("visible");
}

function cerrarTarjetaMapa() {
  document.getElementById("tarjeta-mapa").classList.remove("visible");
  negocioSeleccionadoEnMapa = null;
}

function mostrarTarjetaTianguis(tf) {
  const tarjeta = document.getElementById("tarjeta-mapa");
  const hoyISO = fechaHoyISO();
  const activoHoy = tf.dias.includes(new Date().getDay());
  const centro = obtenerCentroZona(tf);
  const urlMaps = `https://www.google.com/maps/dir/?api=1&destination=${centro.lat},${centro.lng}`;
  const svgMaps = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s-7-6.5-7-12a7 7 0 1 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>`;

  const presentes = obtenerTiendasFiltradas().filter(
    t => t.asistenciaTianguis?.tianguisId === tf.id && t.asistenciaTianguis?.fecha === hoyISO
  );

  const esVendedor = !!perfilUsuario?.roles?.vendedor;
  const miTienda = usuarioActual ? tiendas.find(t => t.id === usuarioActual.uid) : null;
  const yaEstoyAqui = miTienda?.asistenciaTianguis?.tianguisId === tf.id && miTienda?.asistenciaTianguis?.fecha === hoyISO;

  const listaHTML = presentes.length
    ? presentes.map(t => `
        <button type="button" class="btn-secundario item-asistente-tianguis" data-id="${t.id}"
          style="width:100%; text-align:left; margin-top:6px; display:flex; justify-content:space-between; align-items:center;">
          <span><strong>${t.nombre}</strong></span>
          <span style="font-size:12px;">Ver tienda →</span>
        </button>
      `).join("")
    : `<div class="nota-chica" style="margin-top:8px;">Aún ningún negocio ha marcado asistencia hoy aquí.</div>`;

  const btnAsistenciaHTML = esVendedor ? `
    <button type="button" id="btn-toggle-asistencia-tf" class="btn-tarjeta-entrar"
      style="width:100%; margin-top:10px; background:${yaEstoyAqui ? "#8A7560" : "var(--cta)"};">
      ${yaEstoyAqui ? "✕ Quitar mi asistencia de hoy" : "📍 Marcar que estoy en este tianguis hoy"}
    </button>
  ` : "";

  const iconoCat = tf.categoria === "mercado" ? "🧺" : tf.categoria === "zona_comercio" ? "🛍️" : "🎪";
  const labelCat = tf.categoria === "mercado" ? "Mercado Municipal" : tf.categoria === "zona_comercio" ? "Zona de Comercio Local" : "Tianguis";
  const infoExtra = tf.descripcion || "Espacio de comercio local en Mérida. Próximamente agregaremos historia, recomendaciones y rutas de transporte público.";
  const conteoCache = conteoTipsCache[tf.id];
  const textoBtnTips = conteoCache !== undefined  ? `💬 Recomendaciones (${conteoCache})`  : "💬 Recomendaciones de la comunidad";

  
 tarjeta.innerHTML = `
    <button class="tarjeta-cerrar" id="tarjeta-cerrar-btn" aria-label="Cerrar">✕</button>
    <div style="display:flex; align-items:center; gap:8px; padding-right:32px; flex-wrap:wrap;">
      <div class="tienda-nombre">${iconoCat} ${tf.nombre}</div>
      <span class="badge-estado ${activoHoy ? "badge-disponible" : "badge-temporada"}">
        ${activoHoy ? "🟢 Abierto hoy" : "⚪ Hoy no se instala"}
      </span>
    </div>
    <div class="nota-chica" style="font-weight:600; margin-top:2px;">${labelCat}</div>
    <div class="tienda-categoria" style="margin-top:4px;">📍 ${tf.lugar}</div>
    <div class="nota-chica" style="margin-top:4px;">🗓️ ${tf.diasTexto} · ⏰ ${tf.horario}</div>

    <div id="tianguis-info-extra" class="tarjeta-desc" style="display:none; margin-top:8px; padding-top:8px; border-top:1px solid var(--borde);">
      ${infoExtra}
    </div>

    <div class="tarjeta-acciones-fila" style="margin-top:10px;">
      <button type="button" class="btn-tarjeta-entrar" id="btn-mas-info-tf">ℹ️ Más información</button>
      <a class="btn-burbuja-icono btn-burbuja-maps" href="${urlMaps}" target="_blank" title="Cómo llegar en Google Maps" aria-label="Google Maps">${svgMaps}</a>
    </div>

    <button type="button" class="btn-secundario" id="btn-abrir-tips-tf" style="width:100%; margin-top:8px;">
      ${textoBtnTips}
    </button>

    <div style="font-weight:700; font-size:13px; margin-top:10px;">Negocios aquí hoy (${presentes.length}):</div>
    <div style="max-height:140px; overflow-y:auto;">${listaHTML}</div>
    ${btnAsistenciaHTML}
  `;
  
  document.getElementById("tarjeta-cerrar-btn").onclick = cerrarTarjetaMapa;

  document.getElementById("btn-mas-info-tf").onclick = () => {
    const box = document.getElementById("tianguis-info-extra");
    const visible = box.style.display === "block";
    box.style.display = visible ? "none" : "block";
    document.getElementById("btn-mas-info-tf").textContent = visible ? "ℹ️ Más información" : "▲ Ocultar información";
  };
  document.getElementById("btn-abrir-tips-tf").onclick = () => abrirModalZonaTips(tf);
  tarjeta.querySelectorAll(".item-asistente-tianguis").forEach(btn => {
    btn.onclick = () => {
      const t = presentes.find(x => x.id === btn.dataset.id);
      if (t) { cerrarTarjetaMapa(); abrirPerfilTienda(t); }
    };
  });

  const btnAsist = document.getElementById("btn-toggle-asistencia-tf");
  if (btnAsist && usuarioActual) {
    btnAsist.onclick = async () => {
      const nuevaAsistencia = yaEstoyAqui ? null : { tianguisId: tf.id, tianguisNombre: tf.nombre, fecha: hoyISO };
      await updateDoc(doc(db, "tiendas", usuarioActual.uid), { asistenciaTianguis: nuevaAsistencia });
      setTimeout(() => mostrarTarjetaTianguis(tf), 250);
    };
  }

  tarjeta.classList.add("visible");
}
// ============================================
// PERFIL PÚBLICO DE TIENDA (CUADRÍCULA MARKETPLACE + DETALLE ORIGINAL)
// ============================================
function abrirDetalleProducto(p, t = null) {
  productoDetalleActual = { p, t };
  const imgWrap = document.getElementById("detalle-prod-img-wrap");
  imgWrap.innerHTML = p.foto
    ? `<img src="${p.foto}" style="max-width:100%; max-height:60vh; object-fit:contain; border-radius:12px;" alt="${p.nombre}">`
    : "";
  document.getElementById("detalle-prod-nombre").textContent = p.nombre;
  document.getElementById("detalle-prod-precio").textContent = formatearPrecio(p.precio);
  document.getElementById("detalle-prod-estado").innerHTML = badgeEstadoHTML(p.estado);
  const btnPreg = document.getElementById("btn-preguntar-prod");
  if (btnPreg) btnPreg.style.display = t ? "block" : "none";
  document.getElementById("modal-producto-detalle").style.display = "flex";
}

document.getElementById("btn-preguntar-prod").onclick = () => {
  if (!productoDetalleActual?.t) return;
  const { p, t } = productoDetalleActual;
  document.getElementById("modal-producto-detalle").style.display = "none";
  abrirChatConTienda(t);
  setTimeout(() => {
    const chatInput = document.getElementById("chat-input-texto");
    if (chatInput && vistaActual === "chat") {
      const precioTxt = p.precio ? ` (${formatearPrecio(p.precio)})` : "";
      chatInput.value = `Hola ${t.nombre}, me interesa "${p.nombre}"${precioTxt}. ¿Lo tienes disponible?`;
      chatInput.focus();
    }
  }, 200);
};

document.getElementById("btn-cerrar-prod-detalle").onclick = () => document.getElementById("modal-producto-detalle").style.display = "none";

function renderCatalogoAgrupado(items, contenedor) {
  const grupos = {};
  items.forEach(i => { if (!grupos[i.nombre]) grupos[i.nombre] = []; grupos[i.nombre].push(i); });
  Object.entries(grupos).forEach(([nombre, variantes]) => {
    const card = document.createElement("div"); card.className = "prod-grupo-card";
    const modelos = [...new Set(variantes.map(v => v.modelo).filter(Boolean))];
    const cat = variantes[0].categoria || "";
    card.innerHTML = `
      ${cat ? `<div class="prod-grupo-cat">${cat}</div>` : ""}
      <div class="prod-grupo-nombre">${nombre}</div>
      <div class="prod-grupo-selects">
        ${modelos.length ? `<select class="campo sel-modelo">${modelos.map(m => `<option value="${m}">${m}</option>`).join("")}</select>` : ""}
        <select class="campo sel-variante" style="display:none;"></select>
      </div>
      <div class="prod-grupo-precio"><span class="precio-valor"></span><span class="stock-val"></span></div>
    `;
    const selMod = card.querySelector(".sel-modelo"), selVar = card.querySelector(".sel-variante");
    const precioEl = card.querySelector(".precio-valor"), stockEl = card.querySelector(".stock-val");

    const actualizarPrecio = () => {
      const mod = selMod ? selMod.value : "", varVal = selVar.style.display !== "none" ? selVar.value : "";
      const match = variantes.find(v => (v.modelo || "") === mod && (v.variante || "") === varVal) || variantes[0];
      precioEl.textContent = match.precio !== null ? `$${match.precio.toFixed(2)} MXN` : "Cotizar en chat";
      if (match.stock !== null && match.stock !== undefined) {
        stockEl.innerHTML = match.stock > 0 ? `<span class="badge-estado badge-disponible">Stock: ${match.stock}</span>` : `<span class="badge-estado badge-agotado">Agotado</span>`;
      } else { stockEl.innerHTML = ""; }
    };
    const actualizarVariantes = () => {
      const mod = selMod ? selMod.value : "";
      const vars = [...new Set(variantes.filter(v => (v.modelo || "") === mod).map(v => v.variante).filter(Boolean))];
      if (vars.length) { selVar.style.display = "block"; selVar.innerHTML = vars.map(v => `<option value="${v}">${v}</option>`).join(""); }
      else { selVar.style.display = "none"; }
      actualizarPrecio();
    };
    if (selMod) selMod.onchange = actualizarVariantes;
    selVar.onchange = actualizarPrecio;
    actualizarVariantes();
    contenedor.appendChild(card);
  });
}

function abrirPerfilTienda(t) {
  tiendaPerfilActual = t;
  document.getElementById("perfil-portada").style.backgroundImage = t.fotoPortada ? `url(${t.fotoPortada})` : "";
  const avatarEl = document.getElementById("perfil-avatar");
  if (t.fotoPerfil) { avatarEl.style.backgroundImage = `url(${t.fotoPerfil})`; avatarEl.textContent = ""; }
  else { avatarEl.style.backgroundImage = "none"; avatarEl.textContent = (t.nombre || "T").charAt(0).toUpperCase(); }

  const msg = encodeURIComponent(`Hola ${t.nombre}, te vi en Tianguis.`);
  const cuerpo = document.getElementById("perfil-cuerpo");

  let bloqueUbicacion = "";
  if (t.tipoUbicacion === "dias" && t.ubicacionesDias) {
    const hoyObj = t.ubicacionesDias[MAP_DIA_JS[new Date().getDay()]];
    bloqueUbicacion = hoyObj?.url
      ? `<div class="perfil-envio-box">📍 <strong>Hoy estamos en:</strong> ${hoyObj.nota || "Ubicación de hoy"} — <a href="${hoyObj.url}" target="_blank" style="color:var(--principal); font-weight:700;">Abrir en Maps →</a></div>`
      : `<div class="perfil-envio-box">🗓️ Hoy no hay ubicación registrada en su calendario semanal.</div>`;
  }

  // Solo mostrar historias si el negocio está en modo "diario" (fix del bug)
  const historiasActivas = t.tipoNegocio === "diario" ? (t.historias || []).filter(h => h.expiraEn > Date.now()) : [];
  const historiasHTML = historiasActivas.length ? `
    <div class="perfil-productos-titulo">✨ Lo de hoy (24h)</div>
    <div class="historias-grid">
      ${historiasActivas.map(h => `<div class="historia-card"><img src="${h.img}" alt="Historia">${h.nota ? `<div class="historia-nota">${h.nota}</div>` : ""}</div>`).join("")}
    </div>
  ` : "";

const envioPerfilHTML = t.costoEnvio === "cotizar"
  ? `<div class="perfil-envio-box">🛵 <strong>Envío (+40 km):</strong> Cotiza directamente con la tienda.</div>`
  : t.costoEnvio
    ? `<div class="perfil-envio-box">🛵 <strong>Envío estimado: $${t.costoEnvio} MXN</strong> (base $16, $7/km)</div>`
    : "";
  
  cuerpo.innerHTML = `
    <div class="perfil-nombre">${t.nombre}</div>
    <div class="perfil-ruta">${textoCategorias(t)}</div>
   <div class="perfil-fila-distancia">
      <div class="perfil-distancia">${textoDistancia(t.distanciaKm)}</div>
      <div class="perfil-acciones-icono">
        <button type="button" class="btn-add-lista" id="btn-guardar-en-lista">📚 + Lista</button>
        <button class="btn-favorito ${t.esFavorito ? "activo" : ""}" id="btn-favorito-perfil" aria-label="Favorito">
          <svg viewBox="0 0 24 24" stroke-width="2"><path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
        </button>
      </div>
    </div>
    ${envioPerfilHTML}
    ${bloqueUbicacion}
    <div class="perfil-descripcion">${t.descripcion || ""}</div>
    ${historiasHTML}
    <div id="perfil-catalogo-simple-wrap"></div>
    <div id="perfil-catalogo-sheets-wrap"></div>
    <button type="button" class="btn-cta-chat" id="btn-abrir-chat-tienda">💬 Cotizar / Pedir a domicilio</button>
    <a class="perfil-whatsapp" href="https://wa.me/52${t.whatsapp}?text=${msg}" target="_blank">Escribir por WhatsApp</a>
  `;

  // Render catálogo simple en cuadrícula responsiva (2 cols móvil, 3 tablet, 4 laptop)
  const simpleWrap = document.getElementById("perfil-catalogo-simple-wrap");
  if (t.catalogoSimple?.length) {
    simpleWrap.innerHTML = `<div class="perfil-productos-titulo">🛍️ Productos</div><div class="catalogo-grid" id="grid-productos-publico"></div>`;
    const grid = document.getElementById("grid-productos-publico");
    t.catalogoSimple.forEach(p => {
      const card = document.createElement("div"); card.className = "prod-card";
      card.innerHTML = `
  <div class="prod-card-img-box">${p.foto ? `<img src="${p.foto}" alt="${p.nombre}">` : "🛍️"}</div>
  <div class="prod-card-body">
    ${badgeEstadoHTML(p.estado)}
    <div class="prod-card-fila">
       <div class="prod-card-nombre">${p.nombre}</div>
      <div class="prod-card-precio">${formatearPrecio(p.precio)}</div>
    </div>
  </div>
`;
      card.onclick = () => abrirDetalleProducto(p);
      tiendaPerfilActual = t;
      grid.appendChild(card);
    });
  }

  // Render catálogo avanzado de Sheets solo si el negocio está en modo "catalogo"
  const sheetsWrap = document.getElementById("perfil-catalogo-sheets-wrap");
  if (t.tipoNegocio === "catalogo" && t.catalogoSheets?.length) {
    sheetsWrap.innerHTML = `<div class="perfil-productos-titulo">📦 Catálogo con variantes</div>`;
    renderCatalogoAgrupado(t.catalogoSheets, sheetsWrap);
  }

  document.getElementById("btn-favorito-perfil").onclick = () => alternarFavorito(t);
  document.getElementById("btn-guardar-en-lista").onclick = () => abrirModalGuardarEnLista(t);
  document.getElementById("btn-abrir-chat-tienda").onclick = () => abrirChatConTienda(t);
  mostrarVista("perfil", t.id);
  tiendaPerfilActual = t;
}

async function alternarFavorito(t) {
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  const ref = doc(db, "usuarios", usuarioActual.uid);
  const esFav = (perfilUsuario.favoritos || []).includes(t.id);
  await updateDoc(ref, { favoritos: esFav ? arrayRemove(t.id) : arrayUnion(t.id) });
  perfilUsuario.favoritos = esFav ? perfilUsuario.favoritos.filter(id => id !== t.id) : [...(perfilUsuario.favoritos || []), t.id];
  document.getElementById("btn-favorito-perfil").classList.toggle("activo", !esFav);
  actualizarContadorFavoritos();
}

// ============================================
// PANEL VENDEDOR (3 PESTAÑAS + ONBOARDING INICIAL)
// ============================================
const selCat1 = document.getElementById("input-categoria-1"), selSub1 = document.getElementById("input-subcategoria-1");
const selCat2 = document.getElementById("input-categoria-2"), selSub2 = document.getElementById("input-subcategoria-2");

[selCat1, selCat2].forEach((sel, idx) => {
  sel.innerHTML = idx === 1 ? `<option value="">(ninguna)</option>` : "";
  categorias.filter(c => c.nombre !== "Todas").forEach(c => { sel.innerHTML += `<option value="${c.nombre}">${c.emoji} ${c.nombre}</option>`; });
});
const actualizarSubs = (sC, sS) => {
  const subs = subcategoriasPorCategoria[sC.value] || [];
  sS.innerHTML = subs.length ? subs.map(s => `<option value="${s}">${s}</option>`).join("") : `<option value="">(ninguna)</option>`;
};
selCat1.onchange = () => actualizarSubs(selCat1, selSub1);
selCat2.onchange = () => actualizarSubs(selCat2, selSub2);
actualizarSubs(selCat1, selSub1); actualizarSubs(selCat2, selSub2);

document.getElementById("inputs-dias-semana").innerHTML = DIAS_SEMANA.map(d => `
  <div class="dia-fila">
    <label>${d.label}</label>
    <input type="text" class="campo" id="dia-nota-${d.key}" placeholder="Lugar (ej. Tianguis Caucel)">
    <input type="url" class="campo" id="dia-url-${d.key}" placeholder="Link de Google Maps">
  </div>
`).join("");

function cambiarTabVendedor(tab) {
  document.querySelectorAll(".v-tab").forEach(b => b.classList.toggle("activa", b.dataset.tab === tab));
  ["datos", "productos", "tipo"].forEach(k => document.getElementById(`tab-vendedor-${k}`).style.display = k === tab ? "block" : "none");
  if (tab === "datos" && tipoUbicacionActual === "fijo") setTimeout(inicializarMapaPicker, 100);
  sessionStorage.setItem("tianguis_vtab", tab);
}
document.querySelectorAll(".v-tab").forEach(b => b.onclick = () => cambiarTabVendedor(b.dataset.tab));

function cambiarTipoUbicacion(tipo) {
  tipoUbicacionActual = tipo;
  document.querySelectorAll("#selector-ubicacion .opcion-card-detallada").forEach(b => b.classList.toggle("activa", b.dataset.ubicacion === tipo));
  ["fijo", "dias", "hora"].forEach(k => document.getElementById(`panel-ubicacion-${k}`).style.display = k === tipo ? "block" : "none");
}
document.querySelectorAll("#selector-ubicacion .opcion-card-detallada").forEach(b => b.onclick = () => cambiarTipoUbicacion(b.dataset.ubicacion));

function cambiarTipoNegocio(tipo) {
  tipoNegocioActual = tipo;
  document.querySelectorAll("#selector-tipo-negocio .opcion-card-detallada").forEach(b => b.classList.toggle("activa", b.dataset.tipo === tipo));
  ["catalogo", "variable", "diario"].forEach(k => document.getElementById(`extra-modo-${k}`).style.display = k === tipo ? "block" : "none");
}
document.querySelectorAll("#selector-tipo-negocio .opcion-card-detallada").forEach(b => b.onclick = () => cambiarTipoNegocio(b.dataset.tipo));

async function abrirVistaVendedor() {
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  mostrarVista("vendedor");

  const snap = await getDoc(doc(db, "tiendas", usuarioActual.uid));
  if (snap.exists()) {
    esRegistroNuevo = false;
    const t = snap.data();
    document.getElementById("vendedor-titulo-principal").textContent = "Mi tienda en Tianguis";
    document.getElementById("vendedor-tabs").style.display = "flex";
    document.getElementById("btn-continuar-registro").style.display = "none";
    document.getElementById("btn-guardar-tienda").style.display = "block";

    document.getElementById("input-nombre-negocio").value = t.nombre || "";
    document.getElementById("input-whatsapp").value = t.whatsapp || "";
    document.getElementById("input-descripcion").value = t.descripcion || "";
    document.getElementById("input-sheets-url").value = t.sheetsUrl || "";
    document.getElementById("input-sheets-simple-url").value = t.sheetsSimpleUrl || "";
    selCat1.value = t.categorias?.[0] || categorias[1].nombre; actualizarSubs(selCat1, selSub1);
    selSub1.value = t.subcategorias?.[0] || "";
    selCat2.value = t.categorias?.[1] || ""; actualizarSubs(selCat2, selSub2);
    selSub2.value = t.subcategorias?.[1] || "";

    cambiarTipoUbicacion(t.tipoUbicacion || "fijo");
    cambiarTipoNegocio(t.tipoNegocio || "catalogo");

    DIAS_SEMANA.forEach(d => {
      document.getElementById(`dia-nota-${d.key}`).value = t.ubicacionesDias?.[d.key]?.nota || "";
      document.getElementById(`dia-url-${d.key}`).value = t.ubicacionesDias?.[d.key]?.url || "";
    });

    catalogoSimple = [...(t.catalogoSimple || [])];
    catalogoSheets = [...(t.catalogoSheets || [])];
    historiasVendedor = (t.historias || []).filter(h => h.expiraEn > Date.now());
    fotoPortadaBase64 = t.fotoPortada || null;
    fotoPerfilBase64 = t.fotoPerfil || null;
    pickerCoords = { lat: t.lat || LAT_DEFAULT, lng: t.lng || LNG_DEFAULT };

    cambiarTabVendedor("datos");
  } else {
    // Registro inicial: primero elige su tipo de tienda con explicaciones claras
    esRegistroNuevo = true;
    document.getElementById("vendedor-titulo-principal").textContent = "Configura tu emprendimiento";
    document.getElementById("vendedor-tabs").style.display = "none";
    document.getElementById("btn-continuar-registro").style.display = "block";
    document.getElementById("btn-guardar-tienda").style.display = "none";

    cambiarTipoUbicacion("fijo"); cambiarTipoNegocio("catalogo");
    catalogoSimple = []; catalogoSheets = []; historiasVendedor = [];
    fotoPortadaBase64 = null; fotoPerfilBase64 = null;
    pickerCoords = ubicacionUsuario ? { ...ubicacionUsuario } : { lat: LAT_DEFAULT, lng: LNG_DEFAULT };
    cambiarTabVendedor("tipo");
  }

  document.getElementById("portada-upload").style.backgroundImage = fotoPortadaBase64 ? `url(${fotoPortadaBase64})` : "";
  document.getElementById("avatar-upload").style.backgroundImage = fotoPerfilBase64 ? `url(${fotoPerfilBase64})` : "";
  dibujarCatalogoSimpleVendedor();
  dibujarHistoriasVendedor();
}

document.getElementById("btn-continuar-registro").onclick = () => {
  document.getElementById("vendedor-tabs").style.display = "flex";
  document.getElementById("btn-continuar-registro").style.display = "none";
  document.getElementById("btn-guardar-tienda").style.display = "block";
  cambiarTabVendedor("datos");
};

function inicializarMapaPicker() {
  if (!mapaPicker) {
    mapaPicker = new maplibregl.Map({ container: "mapa-picker", style: "https://tiles.openfreemap.org/styles/liberty", center: [pickerCoords.lng, pickerCoords.lat], zoom: 14 });
    marcadorPicker = new maplibregl.Marker({ draggable: true, color: "#C1440E" }).setLngLat([pickerCoords.lng, pickerCoords.lat]).addTo(mapaPicker);
    marcadorPicker.on("dragend", () => {
      const p = marcadorPicker.getLngLat(); pickerCoords = { lat: p.lat, lng: p.lng };
      document.getElementById("picker-coords-texto").textContent = `Pin: ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;
    });
  } else {
    mapaPicker.resize(); mapaPicker.setCenter([pickerCoords.lng, pickerCoords.lat]);
    marcadorPicker.setLngLat([pickerCoords.lng, pickerCoords.lat]);
  }
}

document.getElementById("btn-gps-tienda").onclick = () => {
  navigator.geolocation?.getCurrentPosition((pos) => {
    pickerCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    mapaPicker?.flyTo({ center: [pickerCoords.lng, pickerCoords.lat], zoom: 16 });
    marcadorPicker?.setLngLat([pickerCoords.lng, pickerCoords.lat]);
    document.getElementById("picker-coords-texto").textContent = `GPS listo: ${pickerCoords.lat.toFixed(5)}, ${pickerCoords.lng.toFixed(5)}`;
  }, () => alert("Activa tu GPS o mueve el pin manualmente."));
};

document.getElementById("btn-gps-hora").onclick = () => {
  navigator.geolocation?.getCurrentPosition((pos) => {
    pickerCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    document.getElementById("hora-coords-texto").textContent = `✓ Ubicación actualizada: ${pickerCoords.lat.toFixed(5)}, ${pickerCoords.lng.toFixed(5)}. Guarda cambios.`;
  }, () => alert("No pudimos obtener tu ubicación GPS."));
};

// Catálogo simple (foto en formato original + edición rápida de precio/estado)
document.getElementById("input-prod-foto").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  tempProdFotoBase64 = await comprimirImagenOriginal(f, 720, 0.72);
  document.getElementById("preview-prod-foto").src = tempProdFotoBase64;
  document.getElementById("preview-prod-foto-wrap").style.display = "block";
};

document.getElementById("btn-agregar-prod-simple").onclick = () => {
  const nombre = document.getElementById("input-prod-nombre").value.trim();
  const precio = document.getElementById("input-prod-precio").value.trim();
  const estado = document.getElementById("input-prod-estado").value;
  if (!nombre) return;
  catalogoSimple.unshift({ nombre, precio, estado, foto: tempProdFotoBase64 });
  document.getElementById("input-prod-nombre").value = "";
  document.getElementById("input-prod-precio").value = "";
  document.getElementById("input-prod-foto").value = "";
  tempProdFotoBase64 = null;
  document.getElementById("preview-prod-foto-wrap").style.display = "none";
  dibujarCatalogoSimpleVendedor();
};

function dibujarCatalogoSimpleVendedor() {
  const cont = document.getElementById("lista-catalogo-simple");
  cont.innerHTML = "";
  if (!catalogoSimple.length) {
    cont.innerHTML = `<div class="nota-chica">Aún no has agregado productos a tu catálogo.</div>`;
    return;
  }
  catalogoSimple.forEach((p, i) => {
    const row = document.createElement("div"); row.className = "prod-edit-row";
    row.innerHTML = `
      ${p.foto ? `<img src="${p.foto}" class="prod-edit-thumb">` : `<div class="prod-edit-thumb">🛍️</div>`}
      <div class="prod-edit-info">
        <div style="font-weight:600; font-size:13.5px;">${p.nombre}</div>
        <div class="prod-edit-controles">
          <input type="text" class="campo edit-precio" value="${p.precio || ""}" placeholder="Precio">
          <select class="campo edit-estado">
            <option value="disponible" ${p.estado === "disponible" ? "selected" : ""}>🟢 Disponible</option>
            <option value="agotado" ${p.estado === "agotado" ? "selected" : ""}>🔴 Agotado</option>
            <option value="temporada" ${p.estado === "temporada" ? "selected" : ""}>🟡 Temporada</option>
          </select>
        </div>
      </div>
      <button type="button" class="btn-borrar-item" aria-label="Eliminar">✕</button>
    `;
    row.querySelector(".edit-precio").oninput = (e) => { catalogoSimple[i].precio = e.target.value; };
    row.querySelector(".edit-estado").onchange = (e) => { catalogoSimple[i].estado = e.target.value; };
    row.querySelector(".btn-borrar-item").onclick = () => { catalogoSimple.splice(i, 1); dibujarCatalogoSimpleVendedor(); };
    cont.appendChild(row);
  });
}

document.getElementById("btn-sync-sheets").onclick = () => sincronizarSheetsAvanzado(document.getElementById("input-sheets-url").value.trim());
document.getElementById("btn-sync-sheets-simple").onclick = () => sincronizarSheetsSimple(document.getElementById("input-sheets-simple-url").value.trim());

function dibujarHistoriasVendedor() {
  const cont = document.getElementById("lista-historias-vendedor"); cont.innerHTML = "";
  historiasVendedor.forEach((h, i) => {
    const card = document.createElement("div"); card.className = "historia-card";
    card.innerHTML = `<button type="button" class="historia-borrar">✕</button><img src="${h.img}"><div class="historia-nota">${h.nota || ""}</div>`;
    card.querySelector("button").onclick = () => { historiasVendedor.splice(i, 1); dibujarHistoriasVendedor(); };
    cont.appendChild(card);
  });
}

document.getElementById("input-historia-foto").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  const b64 = await comprimirImagenOriginal(f, 600, 0.7);
  const nota = document.getElementById("input-historia-nota").value.trim();
  historiasVendedor.unshift({ img: b64, nota, expiraEn: Date.now() + 24 * 60 * 60 * 1000 });
  document.getElementById("input-historia-nota").value = "";
  dibujarHistoriasVendedor();
};

document.getElementById("btn-guardar-tienda").onclick = async () => {
  const nota = document.getElementById("guardado-nota-tienda");
  const nombre = document.getElementById("input-nombre-negocio").value.trim();
  const whatsapp = document.getElementById("input-whatsapp").value.replace(/\D/g, "");
  if (!nombre || !whatsapp) {
    cambiarTabVendedor("datos");
    nota.textContent = "Completa el nombre del negocio y tu WhatsApp."; nota.style.display = "block";
    return;
  }
  const desc = document.getElementById("input-descripcion").value.trim();
  if (contieneOfensa(nombre) || contieneOfensa(desc)) {
    cambiarTabVendedor("datos");
    nota.textContent = "El nombre o descripción contiene palabras no permitidas.";
    nota.style.display = "block";
    return;
  }
  const errWa = validarTelefonoMX(whatsapp);
  if (errWa) {
    cambiarTabVendedor("datos");
    nota.textContent = errWa;
    nota.style.display = "block";
    return;
  }

  const cats = [selCat1.value], subs = [selSub1.value];
  if (selCat2.value) { cats.push(selCat2.value); subs.push(selSub2.value); }

  const ubicacionesDias = {};
  DIAS_SEMANA.forEach(d => {
    ubicacionesDias[d.key] = {
      nota: document.getElementById(`dia-nota-${d.key}`).value.trim(),
      url: document.getElementById(`dia-url-${d.key}`).value.trim()
    };
  });

  await setDoc(doc(db, "tiendas", usuarioActual.uid), {
    duenoUid: usuarioActual.uid,
    nombre, categorias: cats, subcategorias: subs, whatsapp,
    descripcion: document.getElementById("input-descripcion").value.trim(),
    tipoUbicacion: tipoUbicacionActual,
    ubicacionesDias,
    lat: pickerCoords.lat, lng: pickerCoords.lng,
    tipoNegocio: tipoNegocioActual,
    catalogoSimple,
    sheetsUrl: document.getElementById("input-sheets-url").value.trim(),
    sheetsSimpleUrl: document.getElementById("input-sheets-simple-url").value.trim(),
    catalogoSheets: tipoNegocioActual === "catalogo" ? catalogoSheets : [],
    historias: tipoNegocioActual === "diario" ? historiasVendedor.filter(h => h.expiraEn > Date.now()) : [],
    fotoPortada: fotoPortadaBase64,
    fotoPerfil: fotoPerfilBase64,
    activa: true,
    actualizadoEn: serverTimestamp()
  });

  await updateDoc(doc(db, "usuarios", usuarioActual.uid), { "roles.vendedor": true });
  if (perfilUsuario) {
    perfilUsuario.roles = { ...(perfilUsuario.roles || {}), vendedor: true };
    const lblVendedor = document.getElementById("perfil-vendedor-label");
    if (lblVendedor) lblVendedor.textContent = "🏪 Mi tienda";
  }

  nota.textContent = "✓ ¡Cambios guardados en tu tienda!"; nota.style.display = "block";
  setTimeout(() => { nota.style.display = "none"; mostrarVista("principal"); }, 1400);
};

// ============================================
// RECORTE DE PORTADA (600x600) Y LOGO (300x300)
// ============================================
function abrirRecorte({ archivo, ancho, alto, circular, alCompletar }) {
  const modal = document.getElementById("modal-recorte"), visor = document.getElementById("recorte-visor");
  const img = document.getElementById("recorte-imagen"), zoomInput = document.getElementById("recorte-zoom");
  const anchoVisor = 280, altoVisor = anchoVisor * (alto / ancho);
  visor.style.width = `${anchoVisor}px`; visor.style.height = `${altoVisor}px`;
  visor.classList.toggle("recorte-circular", !!circular);

  const url = URL.createObjectURL(archivo);
  let escalaBase = 1, zoom = 1, offsetX = 0, offsetY = 0, arrastrando = false, inicioX = 0, inicioY = 0;

  const aplicar = () => { const e = escalaBase * zoom; img.style.width = `${img.naturalWidth * e}px`; img.style.height = `${img.naturalHeight * e}px`; img.style.transform = `translate(${offsetX}px, ${offsetY}px)`; };
  const limitar = () => { const e = escalaBase * zoom; offsetX = Math.min(0, Math.max(anchoVisor - img.naturalWidth * e, offsetX)); offsetY = Math.min(0, Math.max(altoVisor - img.naturalHeight * e, offsetY)); };

  img.onload = () => {
    escalaBase = Math.max(anchoVisor / img.naturalWidth, altoVisor / img.naturalHeight);
    zoom = 1; zoomInput.value = 100;
    offsetX = (anchoVisor - img.naturalWidth * escalaBase) / 2;
    offsetY = (altoVisor - img.naturalHeight * escalaBase) / 2;
    aplicar();
  };
  img.src = url;

  zoomInput.oninput = () => { zoom = zoomInput.value / 100; limitar(); aplicar(); };
  visor.onpointerdown = (e) => { arrastrando = true; inicioX = e.clientX - offsetX; inicioY = e.clientY - offsetY; };
  const mover = (e) => { if (!arrastrando) return; offsetX = e.clientX - inicioX; offsetY = e.clientY - inicioY; limitar(); aplicar(); };
  const soltar = () => { arrastrando = false; };
  window.addEventListener("pointermove", mover); window.addEventListener("pointerup", soltar);
  modal.style.display = "flex";

  const limpiar = () => { modal.style.display = "none"; URL.revokeObjectURL(url); window.removeEventListener("pointermove", mover); window.removeEventListener("pointerup", soltar); };
  document.getElementById("btn-recorte-cancelar").onclick = limpiar;
  document.getElementById("btn-recorte-confirmar").onclick = () => {
    const e = escalaBase * zoom, canvas = document.createElement("canvas");
    canvas.width = ancho; canvas.height = alto;
    canvas.getContext("2d").drawImage(img, -offsetX / e, -offsetY / e, anchoVisor / e, altoVisor / e, 0, 0, ancho, alto);
    alCompletar(canvas.toDataURL("image/jpeg", 0.72));
    limpiar();
  };
}

document.getElementById("input-portada").onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  abrirRecorte({ archivo: f, ancho: 600, alto: 600, circular: false, alCompletar: (b64) => { fotoPortadaBase64 = b64; document.getElementById("portada-upload").style.backgroundImage = `url(${b64})`; } });
};
document.getElementById("input-avatar").onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  abrirRecorte({ archivo: f, ancho: 300, alto: 300, circular: true, alCompletar: (b64) => { fotoPerfilBase64 = b64; document.getElementById("avatar-upload").style.backgroundImage = `url(${b64})`; } });
};

// ============================================
// NAVEGACIÓN INFERIOR, PERFIL Y BÚSQUEDA
// ============================================
const irAHomeMapa = () => {
  cerrarBusquedaSinRestaurar();
  soloFavoritos = false;
  mostrarVista("principal", null, { esRegreso: true });
  cambiarVistaListaMapa("mapa");
};

const inputBusqueda = document.getElementById("buscador-input");
inputBusqueda.value = "";

const cerrarBusquedaSinRestaurar = () => {
  vistaAntesDeBuscar = null;
  document.body.classList.remove("modo-busqueda");
  inputBusqueda.setAttribute("readonly", true);
  inputBusqueda.blur();
  inputBusqueda.value = "";
  textoBusqueda = "";
};

const abrirBusqueda = () => {
  if (!document.body.classList.contains("modo-busqueda")) {
    vistaAntesDeBuscar = {
      nombre: vistaActual,
      tienda: vistaActual === "perfil" ? tiendaPerfilActual : null,
      modoPrincipal: modoPrincipalActual
    };
  }
  if (vistaActual !== "principal") {
    mostrarVista("principal", null, { esRegreso: true });
  }
  document.body.classList.add("modo-busqueda");
  modoLista = "negocios";
  document.getElementById("lista-tiendas").style.display = "flex";
  document.getElementById("mapa-contenedor").style.display = "none";
  document.body.classList.remove("modo-mapa");
  cerrarTarjetaMapa();
  sincronizarControlesVista();
  dibujarTiendas();
  actualizarNavInferior("principal");

  inputBusqueda.removeAttribute("readonly");
  inputBusqueda.focus();
};

const cerrarBusqueda = () => {
  const prev = vistaAntesDeBuscar;
  cerrarBusquedaSinRestaurar();

  if (prev?.nombre === "perfil" && prev.tienda) {
    abrirPerfilTienda(prev.tienda, { esRegreso: true });
  } else if (prev?.nombre === "pedidos" || prev?.nombre === "cuenta" || prev?.nombre === "listas") {
    mostrarVista(prev.nombre, null, { esRegreso: true });
  } else {
    cambiarVistaListaMapa(prev?.modoPrincipal || modoPrincipalActual || "mapa");
  }
};

document.getElementById("btn-logo-home").onclick = irAHomeMapa;
document.getElementById("nav-btn-mapa").onclick = () => {
  cerrarBusquedaSinRestaurar();
  mostrarVista("principal", null, { esRegreso: true });
  cambiarVistaListaMapa("mapa");
};
document.getElementById("nav-btn-lista").onclick = () => {
  cerrarBusquedaSinRestaurar();
  mostrarVista("principal", null, { esRegreso: true });
  cambiarVistaListaMapa("lista");
};
document.getElementById("nav-btn-buscar").onclick = () => {
  if (document.body.classList.contains("modo-busqueda")) inputBusqueda.focus();
  else abrirBusqueda();
};
document.getElementById("nav-btn-mensajes").onclick = () => {
  cerrarBusquedaSinRestaurar();
  abrirListaPedidos();
};
document.getElementById("nav-btn-perfil").onclick = () => {
  cerrarBusquedaSinRestaurar();
  if (usuarioActual) mostrarSubVistaCuenta("hub");
  mostrarVista("cuenta");
};

// Acciones dentro del hub de Mi perfil
document.getElementById("perfil-btn-datos").onclick = () => mostrarSubVistaCuenta("datos");
document.getElementById("btn-volver-cuenta-hub").onclick = () => mostrarSubVistaCuenta("hub");

document.getElementById("perfil-btn-favoritos").onclick = () => {
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  salirDeListaActiva();
  soloFavoritos = true;
  modoLista = "negocios";
  mostrarVista("principal", null, { esRegreso: true });
  cambiarVistaListaMapa("lista");
};

document.getElementById("perfil-btn-listas").onclick = abrirVistaListas;

document.getElementById("perfil-btn-vendedor").onclick = () => {
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  if (perfilUsuario?.roles?.vendedor) abrirVistaVendedor();
  else document.getElementById("modal-quiero-vender").style.display = "flex";
};
document.getElementById("btn-cancelar-vender").onclick = () => document.getElementById("modal-quiero-vender").style.display = "none";
document.getElementById("btn-confirmar-vender").onclick = () => { document.getElementById("modal-quiero-vender").style.display = "none"; abrirVistaVendedor(); };

document.getElementById("perfil-btn-ayuda").onclick = () => {
  alert("Tarifa de envío Tianguis:\nBase $16 MXN, luego $7 MXN por kilómetro (+$1).\nBici: hasta 4 km · Moto: hasta 40 km.");
};

document.getElementById("btn-volver-perfil").onclick = () => {
  mostrarVista("principal", null, { esRegreso: true });
  cambiarVistaListaMapa(modoPrincipalActual);
};
document.getElementById("btn-volver-vendedor").onclick = () => {
  if (usuarioActual) mostrarSubVistaCuenta("hub");
  mostrarVista("cuenta", null, { esRegreso: true });
};
document.getElementById("btn-volver-cuenta").onclick = () => {
  mostrarVista("principal", null, { esRegreso: true });
  cambiarVistaListaMapa(modoPrincipalActual);
};

document.getElementById("btn-buscar").onclick = () => inputBusqueda.focus();
document.getElementById("btn-cerrar-busqueda").onclick = cerrarBusqueda;
inputBusqueda.oninput = (e) => { textoBusqueda = e.target.value; dibujarTiendas(); };

document.querySelectorAll("#selector-contenido-lista .tab-contenido-lista").forEach(btn => {
  btn.onclick = () => {
    soloFavoritos = false;
    modoLista = btn.dataset.modo;
    sincronizarControlesVista();
    dibujarTiendas();
  };
});

dibujarCategorias();
dibujarFiltrosZonas();
cambiarVistaListaMapa("mapa");

initChat({
  getUsuario: () => usuarioActual,
  getPerfil: () => perfilUsuario,
  mostrarVista
});
document.getElementById("menu-btn-pedidos").onclick = () => {
  cerrarMenu();
  abrirListaPedidos();
};

initEnviosTianguis({ getUsuario: () => usuarioActual, getPerfil: () => perfilUsuario });
document.getElementById("btn-ir-activar-envios").onclick = abrirModalActivarEnvios;

document.getElementById("btn-cambiar-pass").onclick = async () => {
  const nueva = document.getElementById("cuenta-nueva-pass").value;
  const nota = document.getElementById("cuenta-pass-nota");
  if (nueva.length < 6) { alert("La nueva contraseña debe tener mínimo 6 caracteres."); return; }
  try {
    await updatePassword(usuarioActual, nueva);
    document.getElementById("cuenta-nueva-pass").value = "";
    nota.textContent = "✓ Contraseña actualizada correctamente";
    nota.style.display = "block";
    setTimeout(() => nota.style.display = "none", 3000);
  } catch {
    alert("Por seguridad, cierra sesión, vuelve a entrar e intenta cambiarla de nuevo.");
  }
};

document.getElementById("menu-btn-repartidor").onclick = () => {
  cerrarMenu();
  window.location.href = "https://tianguis-envios.vercel.app/";
};

aplicarFiltrosEnVivo({
  soloLetrasIds: ["registro-usuario"],
  soloNumerosIds: ["registro-celular", "cuenta-input-celular", "input-whatsapp", "act-env-tel", "act-env-wa", "env-dest-tel"]
});

// ============================================
// DIRECCIÓN DE ENTREGA DEL USUARIO
// ============================================
let mapaDirEntrega = null;
let marcadorDirEntrega = null;
let coordsDirEntrega = { lat: LAT_DEFAULT, lng: LNG_DEFAULT };

document.getElementById("btn-abrir-editor-dir").onclick = () => {
  const box = document.getElementById("editor-dir-entrega");
  const abrir = box.style.display === "none";
  box.style.display = abrir ? "block" : "none";
  if (!abrir) return;

  const dir = perfilUsuario?.direccionEntrega;
  coordsDirEntrega = dir?.lat
    ? { lat: dir.lat, lng: dir.lng }
    : (ubicacionUsuario ? { ...ubicacionUsuario } : { lat: LAT_DEFAULT, lng: LNG_DEFAULT });
  document.getElementById("input-dir-referencia").value = dir?.referencia || "";

  setTimeout(() => {
    if (!mapaDirEntrega) {
      mapaDirEntrega = new maplibregl.Map({
        container: "mapa-dir-entrega",
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: [coordsDirEntrega.lng, coordsDirEntrega.lat],
        zoom: 15
      });
      marcadorDirEntrega = new maplibregl.Marker({ draggable: true, color: "#3D5A34" })
        .setLngLat([coordsDirEntrega.lng, coordsDirEntrega.lat])
        .addTo(mapaDirEntrega);
      marcadorDirEntrega.on("dragend", () => {
        const p = marcadorDirEntrega.getLngLat();
        coordsDirEntrega = { lat: p.lat, lng: p.lng };
      });
    } else {
      mapaDirEntrega.resize();
      mapaDirEntrega.setCenter([coordsDirEntrega.lng, coordsDirEntrega.lat]);
      marcadorDirEntrega.setLngLat([coordsDirEntrega.lng, coordsDirEntrega.lat]);
    }
  }, 80);
};

document.getElementById("btn-gps-dir-entrega").onclick = () => {
  navigator.geolocation?.getCurrentPosition((pos) => {
    coordsDirEntrega = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    mapaDirEntrega?.flyTo({ center: [coordsDirEntrega.lng, coordsDirEntrega.lat], zoom: 16 });
    marcadorDirEntrega?.setLngLat([coordsDirEntrega.lng, coordsDirEntrega.lat]);
  }, () => alert("Activa tu GPS o arrastra el pin manualmente."));
};

document.getElementById("btn-guardar-dir-entrega").onclick = async () => {
  if (!usuarioActual) return;
  const referencia = document.getElementById("input-dir-referencia").value.trim();
  const direccionEntrega = { lat: coordsDirEntrega.lat, lng: coordsDirEntrega.lng, referencia };
  await updateDoc(doc(db, "usuarios", usuarioActual.uid), { direccionEntrega });
  perfilUsuario.direccionEntrega = direccionEntrega;

  document.getElementById("cuenta-dir-resumen").textContent =
    `✓ Guardada: ${referencia || "Ubicación en mapa"} (${direccionEntrega.lat.toFixed(4)}, ${direccionEntrega.lng.toFixed(4)})`;
  const nota = document.getElementById("dir-guardada-nota");
  nota.textContent = "✓ Dirección guardada. Los envíos ahora se cotizan desde aquí.";
  nota.style.display = "block";
  dibujarTiendas();
  setTimeout(() => {
    nota.style.display = "none";
    document.getElementById("editor-dir-entrega").style.display = "none";
  }, 1800);
};

document.querySelectorAll(".btn-ver-pass").forEach(btn => {
  btn.onclick = () => {
    const input = document.getElementById(btn.dataset.target);
    if (!input) return;
    const mostrar = input.type === "password";
    input.type = mostrar ? "text" : "password";
    btn.textContent = mostrar ? "🙈" : "👁️";
  };
});

// ============================================
// RECOMENDACIONES DE LA COMUNIDAD POR ZONA
// ============================================
const ETIQUETAS_TIPS = {
  "Comida": "🍔 Comida",
  "Ropa y Paca": "👕 Ropa/Paca",
  "Acceso": "🚗 Acceso",
  "Tip": "💡 Tip"
};

function escaparHTML(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function tiempoRelativo(ms) {
  if (!ms) return "ahora";
  const diffMin = Math.floor((Date.now() - ms) / 60000);
  if (diffMin < 1) return "ahora";
  if (diffMin < 60) return `hace ${diffMin} min`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `hace ${diffHrs} h`;
  const diffDias = Math.floor(diffHrs / 24);
  if (diffDias === 1) return "ayer";
  if (diffDias < 30) return `hace ${diffDias} d`;
  return new Date(ms).toLocaleDateString("es-MX", { day: "numeric", month: "short" });
}

function mostrarFeedbackTips(msg, esError = false) {
  const el = document.getElementById("tips-feedback");
  if (!el) return;
  el.textContent = msg;
  el.style.color = esError ? "#B91C1C" : "var(--cta)";
  el.style.display = "block";
  setTimeout(() => { el.style.display = "none"; }, 3000);
}

function cerrarModalZonaTips() {
  document.getElementById("modal-zona-tips").style.display = "none";
  if (unsubTips) { unsubTips(); unsubTips = null; }
  zonaTipsActual = null;
}

function abrirModalZonaTips(tf) {
  zonaTipsActual = tf;
  tagTipSeleccionado = "";
  document.querySelectorAll("#tips-tag-selector .tip-tag-btn").forEach(b => b.classList.remove("activa"));
  document.getElementById("tips-input-texto").value = "";
  document.getElementById("tips-char-count").textContent = "0/240";
  document.getElementById("tips-feedback").style.display = "none";

  const iconoCat = tf.categoria === "mercado" ? "🧺" : tf.categoria === "zona_comercio" ? "🛍️" : "🎪";
  document.getElementById("tips-titulo").textContent = `${iconoCat} ${tf.nombre}`;
  document.getElementById("tips-subtitulo").textContent = "Cargando recomendaciones...";
  document.getElementById("tips-lista").innerHTML = `<div class="nota-chica" style="text-align:center; padding:18px 0;">Cargando...</div>`;

  const haySesion = !!usuarioActual;
  document.getElementById("tips-form-box").style.display = haySesion ? "block" : "none";
  document.getElementById("tips-invitado-box").style.display = haySesion ? "none" : "block";

  document.getElementById("modal-zona-tips").style.display = "flex";

  if (unsubTips) unsubTips();
  const qTips = query(
    collection(db, "zonas", tf.id, "recomendaciones"),
    orderBy("creadoEn", "desc"),
    limit(60)
  );

  unsubTips = onSnapshot(qTips, (snap) => {
    tipsActuales = snap.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        likedBy: Array.isArray(data.likedBy) ? data.likedBy : [],
        likesCount: typeof data.likesCount === "number" ? data.likesCount : (Array.isArray(data.likedBy) ? data.likedBy.length : 0),
        creadoMs: data.creadoEn?.toMillis ? data.creadoEn.toMillis() : Date.now()
      };
    });
    conteoTipsCache[tf.id] = tipsActuales.length;
    const btnCard = document.getElementById("btn-abrir-tips-tf");
    if (btnCard) btnCard.textContent = `💬 Recomendaciones (${tipsActuales.length})`;
    dibujarListaTips();
  }, (err) => {
    console.error("Error leyendo recomendaciones:", err);
    document.getElementById("tips-subtitulo").textContent = "No se pudieron cargar";
    document.getElementById("tips-lista").innerHTML =
      `<div class="nota-chica" style="text-align:center; padding:16px 0; color:#B91C1C;">Revisa las reglas de Firestore para la colección <code>zonas</code>.</div>`;
  });
}

function dibujarListaTips() {
  const cont = document.getElementById("tips-lista");
  const sub = document.getElementById("tips-subtitulo");
  const n = tipsActuales.length;
  sub.textContent = `${n} ${n === 1 ? "recomendación" : "recomendaciones"}`;

  if (!n) {
    cont.innerHTML = `<div class="nota-chica" style="text-align:center; padding:24px 10px;">Nadie ha dejado tips aquí todavía. ¡Sé el primero en recomendar qué vale la pena!</div>`;
    return;
  }

  const ordenados = [...tipsActuales].sort((a, b) => {
    if (ordenTipsActual === "recientes") return b.creadoMs - a.creadoMs;
    const score = (r) => {
      const ageHrs = Math.max(0, (Date.now() - r.creadoMs) / 3600000);
      return Math.max(0, r.likesCount) / Math.pow((ageHrs + 2) / 24 + 1, 0.35);
    };
    const diff = score(b) - score(a);
    return Math.abs(diff) > 0.001 ? diff : b.creadoMs - a.creadoMs;
  });

  cont.innerHTML = "";
  ordenados.forEach(rec => {
    const yaLike = usuarioActual && rec.likedBy.includes(usuarioActual.uid);
    const esMio = usuarioActual && rec.autorUid === usuarioActual.uid;
    const tagHTML = rec.tag && ETIQUETAS_TIPS[rec.tag]
      ? `<span class="tip-tag-badge">${ETIQUETAS_TIPS[rec.tag]}</span>`
      : "";

    const card = document.createElement("div");
    card.className = "tip-card";
    card.innerHTML = `
      <div class="tip-meta">
        <span class="tip-autor">@${escaparHTML(rec.autorNombre || "usuario")}</span>
        <span>· ${tiempoRelativo(rec.creadoMs)}</span>
        ${tagHTML}
      </div>
      <div class="tip-texto">${escaparHTML(rec.texto)}</div>
      <div class="tip-acciones">
        <button type="button" class="btn-tip-like ${yaLike ? "activo" : ""}">
          <span>${yaLike ? "♥" : "♡"}</span>
          <span>${Math.max(0, rec.likesCount)}</span>
        </button>
        ${esMio
          ? `<button type="button" class="btn-tip-secundario btn-tip-borrar">🗑️ Borrar</button>`
          : (usuarioActual ? `<button type="button" class="btn-tip-secundario btn-tip-reportar">⚑ Reportar</button>` : "")
        }
      </div>
    `;

    card.querySelector(".btn-tip-like").onclick = () => toggleLikeTip(rec);

    const btnBorrar = card.querySelector(".btn-tip-borrar");
    if (btnBorrar) {
      btnBorrar.onclick = async () => {
        if (!confirm("¿Eliminar tu recomendación?")) return;
        try {
          await deleteDoc(doc(db, "zonas", zonaTipsActual.id, "recomendaciones", rec.id));
        } catch {
          mostrarFeedbackTips("No se pudo eliminar la recomendación.", true);
        }
      };
    }

    const btnReportar = card.querySelector(".btn-tip-reportar");
    if (btnReportar) {
      btnReportar.onclick = async () => {
        btnReportar.disabled = true;
        try {
          await addDoc(collection(db, "reportes_recomendaciones"), {
            zonaId: zonaTipsActual.id,
            zonaNombre: zonaTipsActual.nombre,
            recId: rec.id,
            autorUid: rec.autorUid || "",
            reportadoPor: usuarioActual.uid,
            textoSnapshot: rec.texto || "",
            creadoEn: serverTimestamp()
          });
          btnReportar.textContent = "✓ Reportado";
        } catch {
          btnReportar.disabled = false;
          mostrarFeedbackTips("No se pudo enviar el reporte.", true);
        }
      };
    }

    cont.appendChild(card);
  });
}

async function toggleLikeTip(rec) {
  if (!usuarioActual) {
    cerrarModalZonaTips();
    mostrarVista("cuenta");
    return;
  }
  const ref = doc(db, "zonas", zonaTipsActual.id, "recomendaciones", rec.id);
  const yaLike = rec.likedBy.includes(usuarioActual.uid);
  try {
    await updateDoc(ref, {
      likedBy: yaLike ? arrayRemove(usuarioActual.uid) : arrayUnion(usuarioActual.uid),
      likesCount: increment(yaLike ? -1 : 1)
    });
  } catch {
    mostrarFeedbackTips("No se pudo actualizar tu corazón.", true);
  }
}

document.getElementById("btn-cerrar-tips").onclick = cerrarModalZonaTips;
document.getElementById("modal-zona-tips").onclick = (e) => {
  if (e.target.id === "modal-zona-tips") cerrarModalZonaTips();
};
document.getElementById("btn-tips-ir-login").onclick = () => {
  cerrarModalZonaTips();
  mostrarVista("cuenta");
};

document.querySelectorAll(".tips-sort-row .pill-sub").forEach(btn => {
  btn.onclick = () => {
    ordenTipsActual = btn.dataset.orden;
    document.querySelectorAll(".tips-sort-row .pill-sub").forEach(b => b.classList.toggle("activa", b === btn));
    dibujarListaTips();
  };
});

document.querySelectorAll("#tips-tag-selector .tip-tag-btn").forEach(btn => {
  btn.onclick = () => {
    const tag = btn.dataset.tag;
    tagTipSeleccionado = tagTipSeleccionado === tag ? "" : tag;
    document.querySelectorAll("#tips-tag-selector .tip-tag-btn").forEach(b => {
      b.classList.toggle("activa", b.dataset.tag === tagTipSeleccionado);
    });
  };
});

const tipsInputEl = document.getElementById("tips-input-texto");
tipsInputEl.oninput = () => {
  document.getElementById("tips-char-count").textContent = `${tipsInputEl.value.length}/240`;
};

document.getElementById("btn-publicar-tip").onclick = async () => {
  if (!usuarioActual || !zonaTipsActual) return;
  const texto = tipsInputEl.value.trim();
  if (texto.length < 4) {
    mostrarFeedbackTips("Escribe un tip un poco más descriptivo.", true);
    return;
  }
  if (contieneOfensa(texto)) {
    mostrarFeedbackTips("Tu texto contiene palabras no permitidas.", true);
    return;
  }

  const btn = document.getElementById("btn-publicar-tip");
  btn.disabled = true;
  try {
    await addDoc(collection(db, "zonas", zonaTipsActual.id, "recomendaciones"), {
      autorUid: usuarioActual.uid,
      autorNombre: perfilUsuario?.nombreUsuario || usuarioActual.email?.split("@")[0] || "usuario",
      texto,
      tag: tagTipSeleccionado || "",
      likesCount: 0,
      likedBy: [],
      creadoEn: serverTimestamp()
    });
    tipsInputEl.value = "";
    document.getElementById("tips-char-count").textContent = "0/240";
    tagTipSeleccionado = "";
    document.querySelectorAll("#tips-tag-selector .tip-tag-btn").forEach(b => b.classList.remove("activa"));
    mostrarFeedbackTips("✓ ¡Recomendación publicada!");
  } catch {
    mostrarFeedbackTips("No se pudo publicar. Revisa tu conexión o reglas de Firestore.", true);
  } finally {
    btn.disabled = false;
  }
};

// ============================================
// COLECCIONES / LISTAS PERSONALIZADAS
// ============================================
function mostrarAvisoListas(msg, esError = false) {
  const el = document.getElementById("listas-aviso");
  if (!el) return;
  el.textContent = msg;
  el.style.color = esError ? "#B91C1C" : "var(--cta)";
  el.style.display = "block";
  setTimeout(() => { el.style.display = "none"; }, 3000);
}

function mostrarFeedbackGuardarLista(msg, esError = false) {
  const el = document.getElementById("guardar-lista-feedback");
  if (!el) return;
  el.textContent = msg;
  el.style.color = esError ? "#B91C1C" : "var(--cta)";
  el.style.display = "block";
  setTimeout(() => { el.style.display = "none"; }, 2800);
}

function normalizarListaDoc(id, data) {
  const likedBy = Array.isArray(data.likedBy) ? data.likedBy : [];
  return {
    id,
    ...data,
    titulo: data.titulo || "Sin título",
    descripcion: data.descripcion || "",
    publica: data.publica !== false,
    tiendaIds: Array.isArray(data.tiendaIds) ? data.tiendaIds : [],
    likedBy,
    likesCount: typeof data.likesCount === "number" ? data.likesCount : likedBy.length,
    actualizadoMs: data.actualizadoEn?.toMillis ? data.actualizadoEn.toMillis() : (data.creadoEn?.toMillis ? data.creadoEn.toMillis() : 0)
  };
}

async function cargarMisListas() {
  if (!usuarioActual) { misListas = []; return []; }
  try {
    const q = query(collection(db, "listas"), where("ownerUid", "==", usuarioActual.uid));
    const snap = await getDocs(q);
    misListas = snap.docs
      .map(d => normalizarListaDoc(d.id, d.data()))
      .sort((a, b) => b.actualizadoMs - a.actualizadoMs);

    if (listaActiva) {
      const actual = misListas.find(l => l.id === listaActiva.id);
      if (actual) {
        listaActiva = actual;
        renderBannerListaActiva();
      }
    }
    if (document.getElementById("vista-listas").style.display === "block") dibujarMisListas();
    return misListas;
  } catch (err) {
    console.error("Error cargando listas:", err);
    return misListas;
  }
}

function renderBannerListaActiva() {
  const banner = document.getElementById("banner-lista-activa");
  if (!banner) return;
  const enMapa = document.getElementById("mapa-contenedor").style.display === "block";
  const mostrar = !!listaActiva && (enMapa || modoLista === "negocios");
  if (!mostrar) { banner.style.display = "none"; return; }

  const count = (listaActiva.tiendaIds || []).length;
  const yaLike = usuarioActual && (listaActiva.likedBy || []).includes(usuarioActual.uid);
  const btnLikeHTML = listaActiva.publica
    ? `<button type="button" id="btn-lista-like" class="btn-tip-like ${yaLike ? "activo" : ""}">
         <span>${yaLike ? "♥" : "♡"}</span><span>${Math.max(0, listaActiva.likesCount || 0)}</span>
       </button>`
    : "";

  banner.innerHTML = `
    <div class="banner-lista-top">
      <div style="min-width:0; flex:1;">
        <div class="banner-lista-titulo">📚 ${escaparHTML(listaActiva.titulo)}</div>
        <div class="nota-chica" style="margin-top:2px;">
          Por @${escaparHTML(listaActiva.ownerNombre || "usuario")} · ${count} ${count === 1 ? "negocio" : "negocios"}${listaActiva.publica ? "" : " · Privada"}
        </div>
        ${listaActiva.descripcion ? `<div class="lista-coleccion-desc">${escaparHTML(listaActiva.descripcion)}</div>` : ""}
      </div>
      <button type="button" id="btn-lista-salir" class="tarjeta-cerrar" style="position:static; flex-shrink:0;" aria-label="Salir de la lista">✕</button>
    </div>
    <div class="banner-lista-acciones">
      ${btnLikeHTML}
      ${listaActiva.publica ? `<button type="button" id="btn-lista-compartir" class="btn-secundario" style="margin-top:0; padding:6px 12px; font-size:12.5px;">📤 Compartir</button>` : ""}
    </div>
  `;
  banner.style.display = "block";

  document.getElementById("btn-lista-salir").onclick = salirDeListaActiva;
  const btnShare = document.getElementById("btn-lista-compartir");
  if (btnShare) btnShare.onclick = () => compartirLista(listaActiva);
  const btnLike = document.getElementById("btn-lista-like");
  if (btnLike) btnLike.onclick = () => toggleLikeLista(listaActiva);
}

function activarListaEnFeed(lista, actualizarUrl = true) {
  listaActiva = lista;
  soloFavoritos = false;
  categoriaActiva = "Todas";
  subcategoriaActiva = "Todas";
  modoLista = "negocios";

  if (actualizarUrl && lista.publica) {
    const url = new URL(window.location.href);
    url.searchParams.set("lista", lista.id);
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
  }

  dibujarCategorias();
  dibujarSubcategorias();
  mostrarVista("principal");
  cambiarVistaListaMapa("lista");
}

function salirDeListaActiva() {
  listaActiva = null;
  const url = new URL(window.location.href);
  if (url.searchParams.has("lista")) {
    url.searchParams.delete("lista");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
  }
  sincronizarControlesVista();
  dibujarTiendas();
}

async function cargarListaPorId(id) {
  try {
    const snap = await getDoc(doc(db, "listas", id));
    if (!snap.exists()) {
      alert("Esta lista ya no existe o el enlace es incorrecto.");
      return;
    }
    activarListaEnFeed(normalizarListaDoc(snap.id, snap.data()), false);
  } catch {
    if (!usuarioActual) {
      listaPendienteId = id;
    } else {
      alert("Esta lista es privada o no tienes permiso para verla.");
    }
  }
}

async function toggleLikeLista(lista) {
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  const yaLike = (lista.likedBy || []).includes(usuarioActual.uid);
  try {
    await updateDoc(doc(db, "listas", lista.id), {
      likedBy: yaLike ? arrayRemove(usuarioActual.uid) : arrayUnion(usuarioActual.uid),
      likesCount: increment(yaLike ? -1 : 1)
    });
    if (yaLike) {
      lista.likedBy = lista.likedBy.filter(uid => uid !== usuarioActual.uid);
      lista.likesCount = Math.max(0, (lista.likesCount || 0) - 1);
    } else {
      lista.likedBy = [...(lista.likedBy || []), usuarioActual.uid];
      lista.likesCount = (lista.likesCount || 0) + 1;
    }
    renderBannerListaActiva();
  } catch {
    alert("No se pudo actualizar tu corazón.");
  }
}

async function compartirLista(lista) {
  if (!lista.publica) {
    mostrarAvisoListas("Cambia esta lista a Pública en Editar para poder compartirla.", true);
    return;
  }
  const url = `${window.location.origin}${window.location.pathname}?lista=${encodeURIComponent(lista.id)}`;
  const text = `Mira mi lista "${lista.titulo}" en Tianguis Mérida 🛍️`;
  if (navigator.share) {
    try {
      await navigator.share({ title: lista.titulo, text, url });
      return;
    } catch (err) {
      if (err?.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    mostrarAvisoListas("✓ Enlace copiado para compartir.");
    if (document.getElementById("vista-listas").style.display !== "block") {
      alert("Enlace copiado. ¡Compártelo en WhatsApp o Instagram!");
    }
  } catch {
    prompt("Copia este enlace para compartir tu lista:", url);
  }
}

function abrirVistaListas() {
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  mostrarVista("listas");
  document.getElementById("listas-contenedor").innerHTML = `<div class="nota-chica" style="text-align:center; padding:18px 0;">Cargando tus listas...</div>`;
  cargarMisListas().then(dibujarMisListas);
}

function dibujarMisListas() {
  const cont = document.getElementById("listas-contenedor");
  cont.innerHTML = "";

  // Acceso rápido a Favoritos por defecto
  const totalFavs = perfilUsuario?.favoritos?.length || 0;
  const favCard = document.createElement("div");
  favCard.className = "lista-coleccion-card";
  favCard.innerHTML = `
    <div class="lista-coleccion-top">
      <div class="lista-coleccion-titulo">♥ Mis favoritos</div>
      <span class="lista-vis-badge lista-vis-privada">Predeterminada</span>
    </div>
    <div class="lista-coleccion-meta">${totalFavs} ${totalFavs === 1 ? "negocio guardado" : "negocios guardados"}</div>
    <div class="lista-coleccion-acciones">
      <button type="button" class="btn-secundario btn-ver-favs">Ver favoritos</button>
    </div>
  `;
  favCard.querySelector(".btn-ver-favs").onclick = () => {
    salirDeListaActiva();
    soloFavoritos = true;
    modoLista = "negocios";
    mostrarVista("principal");
    cambiarVistaListaMapa("lista");
  };
  cont.appendChild(favCard);

  if (!misListas.length) {
    const empty = document.createElement("div");
    empty.className = "sin-resultados";
    empty.style.padding = "24px 12px";
    empty.textContent = "Aún no tienes colecciones propias. Crea una con “+ Nueva” o guarda negocios desde su perfil.";
    cont.appendChild(empty);
    return;
  }

  misListas.forEach(lista => {
    const n = (lista.tiendaIds || []).length;
    const card = document.createElement("div");
    card.className = "lista-coleccion-card";
    card.innerHTML = `
      <div class="lista-coleccion-top">
        <div class="lista-coleccion-titulo">${escaparHTML(lista.titulo)}</div>
        <span class="lista-vis-badge ${lista.publica ? "lista-vis-publica" : "lista-vis-privada"}">
          ${lista.publica ? "Pública" : "Privada"}
        </span>
      </div>
      ${lista.descripcion ? `<div class="lista-coleccion-desc">${escaparHTML(lista.descripcion)}</div>` : ""}
      <div class="lista-coleccion-meta">
        ${n} ${n === 1 ? "negocio" : "negocios"}${lista.publica ? ` · ♥ ${Math.max(0, lista.likesCount || 0)}` : ""}
      </div>
      <div class="lista-coleccion-acciones">
        <button type="button" class="btn-secundario btn-ver-l">Ver</button>
        <button type="button" class="btn-secundario btn-share-l">Compartir</button>
        <button type="button" class="btn-secundario btn-edit-l">Editar</button>
      </div>
    `;
    card.querySelector(".btn-ver-l").onclick = () => activarListaEnFeed(lista, true);
    card.querySelector(".btn-share-l").onclick = () => compartirLista(lista);
    card.querySelector(".btn-edit-l").onclick = () => abrirModalEditarLista(lista);
    cont.appendChild(card);
  });
}

async function abrirModalGuardarEnLista(t) {
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  tiendaParaGuardarEnLista = t;
  document.getElementById("guardar-lista-tienda-nombre").textContent = t.nombre;
  document.getElementById("input-nueva-lista-rapida").value = "";
  document.getElementById("chk-nueva-lista-publica").checked = true;
  document.getElementById("guardar-lista-feedback").style.display = "none";
  document.getElementById("guardar-lista-opciones").innerHTML = `<div class="nota-chica" style="text-align:center; padding:14px 0;">Cargando listas...</div>`;
  document.getElementById("modal-guardar-en-lista").style.display = "flex";

  await cargarMisListas();
  dibujarOpcionesGuardarEnLista();
}

function dibujarOpcionesGuardarEnLista() {
  const cont = document.getElementById("guardar-lista-opciones");
  const t = tiendaParaGuardarEnLista;
  if (!t) return;
  cont.innerHTML = "";

  if (!misListas.length) {
    cont.innerHTML = `<div class="nota-chica" style="text-align:center; padding:14px 8px;">Todavía no creas listas. Escribe un nombre abajo para armar la primera.</div>`;
    return;
  }

  misListas.forEach(lista => {
    const incluida = (lista.tiendaIds || []).includes(t.id);
    const n = (lista.tiendaIds || []).length;
    const item = document.createElement("div");
    item.className = "guardar-lista-item" + (incluida ? " incluida" : "");
    item.innerHTML = `
      <div class="guardar-lista-item-info">
        <div style="font-weight:700; font-size:14px;">${escaparHTML(lista.titulo)}</div>
        <div class="nota-chica">${n} ${n === 1 ? "negocio" : "negocios"} · ${lista.publica ? "Pública" : "Privada"}</div>
      </div>
      <div class="guardar-lista-check">${incluida ? "✓" : "+"}</div>
    `;
    item.onclick = async () => {
      try {
        await updateDoc(doc(db, "listas", lista.id), {
          tiendaIds: incluida ? arrayRemove(t.id) : arrayUnion(t.id),
          actualizadoEn: serverTimestamp()
        });
        lista.tiendaIds = incluida
          ? lista.tiendaIds.filter(id => id !== t.id)
          : [...lista.tiendaIds, t.id];
        if (listaActiva && listaActiva.id === lista.id) {
          listaActiva = lista;
          renderBannerListaActiva();
          dibujarTiendas();
        }
        dibujarOpcionesGuardarEnLista();
        mostrarFeedbackGuardarLista(incluida ? `Quitado de "${lista.titulo}"` : `✓ Guardado en "${lista.titulo}"`);
      } catch {
        mostrarFeedbackGuardarLista("No se pudo actualizar la lista.", true);
      }
    };
    cont.appendChild(item);
  });
}

async function crearListaEnFirestore({ titulo, descripcion, publica, tiendaIdsIniciales = [] }) {
  const payload = {
    ownerUid: usuarioActual.uid,
    ownerNombre: perfilUsuario?.nombreUsuario || usuarioActual.email?.split("@")[0] || "usuario",
    titulo,
    descripcion,
    publica,
    tiendaIds: tiendaIdsIniciales,
    likesCount: 0,
    likedBy: [],
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp()
  };
  const ref = await addDoc(collection(db, "listas"), payload);
  const nueva = normalizarListaDoc(ref.id, { ...payload, actualizadoMs: Date.now() });
  misListas.unshift(nueva);
  return nueva;
}

document.getElementById("btn-crear-lista-rapida").onclick = async () => {
  if (!usuarioActual || !tiendaParaGuardarEnLista) return;
  const titulo = document.getElementById("input-nueva-lista-rapida").value.trim();
  const publica = document.getElementById("chk-nueva-lista-publica").checked;
  if (titulo.length < 2) {
    mostrarFeedbackGuardarLista("Escribe un nombre de al menos 2 caracteres.", true);
    return;
  }
  if (contieneOfensa(titulo)) {
    mostrarFeedbackGuardarLista("Ese nombre contiene palabras no permitidas.", true);
    return;
  }
  const btn = document.getElementById("btn-crear-lista-rapida");
  btn.disabled = true;
  try {
    const nueva = await crearListaEnFirestore({
      titulo,
      descripcion: "",
      publica,
      tiendaIdsIniciales: [tiendaParaGuardarEnLista.id]
    });
    document.getElementById("input-nueva-lista-rapida").value = "";
    dibujarOpcionesGuardarEnLista();
    mostrarFeedbackGuardarLista(`✓ Guardado en "${nueva.titulo}"`);
  } catch {
    mostrarFeedbackGuardarLista("No se pudo crear la lista. Revisa reglas de Firestore.", true);
  } finally {
    btn.disabled = false;
  }
};

function abrirModalEditarLista(lista = null) {
  listaEnEdicion = lista;
  const esEdicion = !!lista;
  document.getElementById("modal-editar-lista-titulo").textContent = esEdicion ? "Editar lista" : "Nueva lista";
  document.getElementById("edit-lista-titulo").value = esEdicion ? lista.titulo : "";
  document.getElementById("edit-lista-desc").value = esEdicion ? lista.descripcion : "";
  document.getElementById("chk-edit-lista-publica").checked = esEdicion ? lista.publica : true;
  document.getElementById("edit-lista-error").style.display = "none";
  document.getElementById("btn-eliminar-lista").style.display = esEdicion ? "block" : "none";

  const wrapTiendas = document.getElementById("edit-lista-tiendas-wrap");
  if (esEdicion && (lista.tiendaIds || []).length) {
    wrapTiendas.style.display = "block";
    renderTiendasEnModalEdicion();
  } else {
    wrapTiendas.style.display = "none";
  }

  document.getElementById("modal-editar-lista").style.display = "flex";
}

function renderTiendasEnModalEdicion() {
  const cont = document.getElementById("edit-lista-tiendas-lista");
  const ids = listaEnEdicion?.tiendaIds || [];
  cont.innerHTML = "";
  if (!ids.length) {
    document.getElementById("edit-lista-tiendas-wrap").style.display = "none";
    return;
  }
  ids.forEach(tid => {
    const t = tiendas.find(x => x.id === tid);
    const row = document.createElement("div");
    row.className = "edit-lista-tienda-row";
    row.innerHTML = `
      <span>${escaparHTML(t?.nombre || "Negocio")}</span>
      <button type="button" class="btn-borrar-item" aria-label="Quitar">✕</button>
    `;
    row.querySelector("button").onclick = async () => {
      try {
        await updateDoc(doc(db, "listas", listaEnEdicion.id), {
          tiendaIds: arrayRemove(tid),
          actualizadoEn: serverTimestamp()
        });
        listaEnEdicion.tiendaIds = listaEnEdicion.tiendaIds.filter(id => id !== tid);
        if (listaActiva && listaActiva.id === listaEnEdicion.id) {
          listaActiva = listaEnEdicion;
          renderBannerListaActiva();
          dibujarTiendas();
        }
        renderTiendasEnModalEdicion();
        dibujarMisListas();
      } catch {
        const errEl = document.getElementById("edit-lista-error");
        errEl.textContent = "No se pudo quitar el negocio.";
        errEl.style.display = "block";
      }
    };
    cont.appendChild(row);
  });
}

document.getElementById("btn-guardar-editar-lista").onclick = async () => {
  const errEl = document.getElementById("edit-lista-error");
  errEl.style.display = "none";
  const titulo = document.getElementById("edit-lista-titulo").value.trim();
  const descripcion = document.getElementById("edit-lista-desc").value.trim();
  const publica = document.getElementById("chk-edit-lista-publica").checked;

  if (titulo.length < 2) {
    errEl.textContent = "El nombre debe tener al menos 2 caracteres.";
    errEl.style.display = "block";
    return;
  }
  if (contieneOfensa(titulo) || contieneOfensa(descripcion)) {
    errEl.textContent = "El nombre o descripción contiene palabras no permitidas.";
    errEl.style.display = "block";
    return;
  }

  const btn = document.getElementById("btn-guardar-editar-lista");
  btn.disabled = true;
  try {
    if (listaEnEdicion) {
      await updateDoc(doc(db, "listas", listaEnEdicion.id), {
        titulo, descripcion, publica, actualizadoEn: serverTimestamp()
      });
      listaEnEdicion.titulo = titulo;
      listaEnEdicion.descripcion = descripcion;
      listaEnEdicion.publica = publica;
      if (listaActiva && listaActiva.id === listaEnEdicion.id) {
        listaActiva = listaEnEdicion;
        renderBannerListaActiva();
      }
      mostrarAvisoListas("✓ Lista actualizada.");
    } else {
      await crearListaEnFirestore({ titulo, descripcion, publica });
      mostrarAvisoListas("✓ Lista creada.");
    }
    document.getElementById("modal-editar-lista").style.display = "none";
    dibujarMisListas();
  } catch {
    errEl.textContent = "No se pudo guardar la lista. Revisa reglas de Firestore.";
    errEl.style.display = "block";
  } finally {
    btn.disabled = false;
  }
};

document.getElementById("btn-eliminar-lista").onclick = async () => {
  if (!listaEnEdicion) return;
  if (!confirm(`¿Eliminar la lista "${listaEnEdicion.titulo}"?`)) return;
  try {
    const id = listaEnEdicion.id;
    await deleteDoc(doc(db, "listas", id));
    misListas = misListas.filter(l => l.id !== id);
    if (listaActiva && listaActiva.id === id) salirDeListaActiva();
    document.getElementById("modal-editar-lista").style.display = "none";
    dibujarMisListas();
    mostrarAvisoListas("Lista eliminada.");
  } catch {
    const errEl = document.getElementById("edit-lista-error");
    errEl.textContent = "No se pudo eliminar la lista.";
    errEl.style.display = "block";
  }
};

document.getElementById("menu-btn-listas").onclick = () => { cerrarMenu(); abrirVistaListas(); };
document.getElementById("btn-volver-listas").onclick = () => mostrarVista("principal");
document.getElementById("btn-abrir-crear-lista").onclick = () => abrirModalEditarLista(null);
document.getElementById("btn-cerrar-guardar-lista").onclick = () => {
  document.getElementById("modal-guardar-en-lista").style.display = "none";
};
document.getElementById("modal-guardar-en-lista").onclick = (e) => {
  if (e.target.id === "modal-guardar-en-lista") e.target.style.display = "none";
};
document.getElementById("btn-cerrar-editar-lista").onclick = () => {
  document.getElementById("modal-editar-lista").style.display = "none";
};
document.getElementById("modal-editar-lista").onclick = (e) => {
  if (e.target.id === "modal-editar-lista") e.target.style.display = "none";
};

// Leer ?lista=ID si alguien abrió un enlace compartido
const paramListaURL = new URLSearchParams(window.location.search).get("lista");
if (paramListaURL) cargarListaPorId(paramListaURL);
