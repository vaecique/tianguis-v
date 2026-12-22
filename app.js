import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  collection, doc, getDoc, setDoc, updateDoc,
  onSnapshot, arrayUnion, arrayRemove, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// ============================================
// CONSTANTES
// ============================================
const LAT_DEFAULT = 21.00728;
const LNG_DEFAULT = -89.70592;
const DIAS_SEMANA = [
  { key: "lunes", label: "Lunes" },
  { key: "martes", label: "Martes" },
  { key: "miercoles", label: "Miércoles" },
  { key: "jueves", label: "Jueves" },
  { key: "viernes", label: "Viernes" },
  { key: "sabado", label: "Sábado" },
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

const categorias = [
  { nombre: "Todas", emoji: "" },
  { nombre: "Comida y Bebida", emoji: "🌮" },
  { nombre: "Abarrotes y Consumo Diario", emoji: "🛒" },
  { nombre: "Tecnología y Accesorios", emoji: "📱" },
  { nombre: "Moda y Textiles", emoji: "👗" },
  { nombre: "Artesanías y Arte", emoji: "🎨" },
  { nombre: "Ferretería y Hogar", emoji: "🔧" },
  { nombre: "Salud", emoji: "💊" },
  { nombre: "Belleza y Cuidado Personal", emoji: "💇" },
  { nombre: "Oficios y Reparaciones", emoji: "🛠️" },
  { nombre: "Servicios Generales", emoji: "📦" }
];

const subcategoriasPorCategoria = {
  "Comida y Bebida": ["Cocinas y Fondas", "Antojitos/Tacos", "Frutas y Verduras", "Panadería y Postres", "Cafeterías", "Comida Casera"],
  "Abarrotes y Consumo Diario": ["Abarrotes y Tienditas", "Agua Purificada", "Artículos de Limpieza"],
  "Tecnología y Accesorios": ["Accesorios de Celular", "Reparación de Equipos", "Gadgets y Audio"],
  "Moda y Textiles": ["Ropa de Segunda Mano (paca)", "Prendas Regionales", "Ropa Nueva", "Calzado", "Bolsos y Mochilas"],
  "Artesanías y Arte": ["Hecho a Mano", "Fotografía y Video", "Diseño"],
  "Ferretería y Hogar": ["Ferretería/Tlapalería", "Viveros y Plantas", "Material Eléctrico"],
  "Salud": ["Farmacias", "Veterinarias", "Consultorios"],
  "Belleza y Cuidado Personal": ["Salón de Belleza", "Barbería", "Spa y Uñas"],
  "Oficios y Reparaciones": ["Plomería", "Electricidad", "Mecánica Motriz", "Carpintería", "Limpieza"],
  "Servicios Generales": ["Mensajería y Paquetería", "Lavandería", "Profesionales"]
};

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

let mapa = null;
let marcadoresActuales = [];
let negocioSeleccionadoEnMapa = null;

// Estado del formulario de vendedor
let mapaPicker = null;
let marcadorPicker = null;
let pickerCoords = { lat: LAT_DEFAULT, lng: LNG_DEFAULT };
let tipoUbicacionActual = "fijo";
let tipoNegocioActual = "catalogo";
let productosManuales = [];
let productosVariable = [];
let catalogoSheets = []; // [{ codigo, categoria, nombre, modelo, variante, precio, stock }]
let historiasVendedor = []; // [{ img, nota, expiraEn }]
let fotoPortadaBase64 = null;
let fotoPerfilBase64 = null;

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
  return Math.max(19, Math.round(km * 6.666));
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

function emojiDeCategoria(nombre) {
  const c = categorias.find(x => x.nombre === nombre);
  return c ? c.emoji : "";
}

function textoCategorias(t) {
  const cats = t.categorias || [];
  const subs = t.subcategorias || [];
  if (!cats.length) return "Sin categoría";
  return cats.map((cat, i) => `${emojiDeCategoria(cat)} ${cat}${subs[i] ? " · " + subs[i] : ""}`).join(" / ");
}

function mostrarVista(nombre) {
  ["principal", "perfil", "vendedor", "cuenta"].forEach(v => {
    document.getElementById(`vista-${v}`).style.display = v === nombre ? "block" : "none";
  });
  const enModoMapa = nombre === "principal" && document.getElementById("mapa-contenedor").style.display === "block";
  document.body.classList.toggle("modo-mapa", enModoMapa);
  window.scrollTo(0, 0);
}

// ============================================
// PARSER CSV PARA GOOGLE SHEETS (ESTILO WOOCOMMERCE)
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

async function sincronizarGoogleSheets(url) {
  const estado = document.getElementById("sheets-estado");
  if (!url) { estado.textContent = "Pega primero el enlace CSV publicado de tu Google Sheet."; return; }
  estado.textContent = "⏳ Leyendo hoja de Google Sheets...";

  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error("No se pudo descargar el CSV");
    const csv = await resp.text();
    const filas = parseCSV(csv);
    if (filas.length < 2) throw new Error("La hoja está vacía.");

    const headers = filas[0].map(normalizarHeader);
    const idx = (claves) => headers.findIndex(h => claves.some(k => h.includes(k)));

    const iCod = idx(["codigo", "sku"]);
    const iCat = idx(["categoria"]);
    const iNom = idx(["nombre", "producto"]);
    const iMod = idx(["modelo"]);
    const iVar = idx(["variante", "color", "talla"]);
    const iPre = idx(["precio"]);
    const iStk = idx(["stock", "existencia", "cantidad", "inventario"]);

    if (iNom === -1) throw new Error("No encontré la columna 'Nombre de producto'.");

    const items = [];
    for (let r = 1; r < filas.length; r++) {
      const f = filas[r];
      const nombre = f[iNom] || "";
      if (!nombre) continue;
      const precio = iPre !== -1 ? parsePrecio(f[iPre]) : null;
      const modelo = iMod !== -1 ? (f[iMod] || "") : "";
      const variante = iVar !== -1 ? (f[iVar] || "") : "";
      const stockRaw = iStk !== -1 ? f[iStk] : "";
      const stock = stockRaw !== "" ? parseInt(stockRaw, 10) : null;

      // Saltamos filas "padre" sin precio ni modelo/variante (como IUKU0001 si solo es encabezado de grupo)
      if (precio === null && !modelo && !variante) continue;

      items.push({
        codigo: iCod !== -1 ? (f[iCod] || "") : "",
        categoria: iCat !== -1 ? (f[iCat] || "") : "",
        nombre,
        modelo,
        variante,
        precio,
        stock: isNaN(stock) ? null : stock
      });
    }

    catalogoSheets = items;
    estado.textContent = `✓ ${items.length} variantes sincronizadas correctamente. Recuerda guardar tu tienda.`;
  } catch (err) {
    console.error(err);
    estado.textContent = "✕ Error al leer el Sheet. Verifica que esté publicado en la web como CSV.";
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
  const btnMenuVendedor = document.getElementById("menu-btn-vendedor");

  if (user) {
    const snap = await getDoc(doc(db, "usuarios", user.uid));
    perfilUsuario = snap.exists() ? snap.data() : {
      nombreUsuario: user.email.split("@")[0],
      celular: "",
      favoritos: [],
      roles: { comprador: true, vendedor: false, repartidor: false }
    };
    document.getElementById("btn-mi-cuenta").textContent = `👤 ${perfilUsuario.nombreUsuario}`;
    document.getElementById("cuenta-invitado").style.display = "none";
    document.getElementById("cuenta-perfil").style.display = "block";
    document.getElementById("cuenta-nombre-usuario").textContent = `@${perfilUsuario.nombreUsuario}`;
    document.getElementById("cuenta-input-celular").value = perfilUsuario.celular || "";

    btnMenuVendedor.textContent = perfilUsuario.roles?.vendedor ? "🏪 Mi tienda" : "🚀 Quiero vender";
    document.getElementById("menu-btn-repartidor").style.display = perfilUsuario.roles?.repartidor ? "block" : "none";
    actualizarContadorFavoritos();
  } else {
    perfilUsuario = null;
    document.getElementById("btn-mi-cuenta").textContent = "👤 Mi perfil";
    document.getElementById("cuenta-invitado").style.display = "block";
    document.getElementById("cuenta-perfil").style.display = "none";
    btnMenuVendedor.textContent = "🚀 Quiero vender";
    document.getElementById("menu-btn-repartidor").style.display = "none";
    document.getElementById("menu-contador-favoritos").textContent = "";
  }
  dibujarTiendas();
});

function actualizarContadorFavoritos() {
  const total = perfilUsuario?.favoritos?.length || 0;
  document.getElementById("menu-contador-favoritos").textContent = total > 0 ? total : "";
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
  const errEl = document.getElementById("login-error");
  errEl.style.display = "none";
  try {
    await signInWithEmailAndPassword(auth, usuarioAEmail(document.getElementById("login-usuario").value), document.getElementById("login-password").value);
    mostrarVista("principal");
  } catch {
    errEl.textContent = "Usuario o contraseña incorrectos.";
    errEl.style.display = "block";
  }
};

document.getElementById("form-registro").onsubmit = async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("registro-error");
  errEl.style.display = "none";
  const u = document.getElementById("registro-usuario").value.trim();
  const cel = document.getElementById("registro-celular").value.trim();
  const pass = document.getElementById("registro-password").value;
  if (u.length < 3) { errEl.textContent = "Mínimo 3 caracteres en el usuario."; errEl.style.display = "block"; return; }
  if (pass.length < 6) { errEl.textContent = "La contraseña debe tener al menos 6 caracteres."; errEl.style.display = "block"; return; }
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
  nota.textContent = "✓ Perfil actualizado";
  nota.style.display = "block";
  setTimeout(() => nota.style.display = "none", 2500);
};

document.getElementById("btn-cerrar-sesion").onclick = async () => {
  await signOut(auth);
  mostrarVista("principal");
};

// ============================================
// TIENDAS EN TIEMPO REAL + LISTA + MAPA
// ============================================
onSnapshot(collection(db, "tiendas"), (snap) => {
  tiendas = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  dibujarTiendas();
});

if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(
    (pos) => { ubicacionUsuario = { lat: pos.coords.latitude, lng: pos.coords.longitude }; dibujarTiendas(); },
    () => {}, { timeout: 6000 }
  );
}

function dibujarCategorias() {
  const cont = document.getElementById("categorias");
  cont.innerHTML = "";
  categorias.forEach(cat => {
    const pill = document.createElement("div");
    pill.className = "pill" + (cat.nombre === categoriaActiva ? " activa" : "");
    pill.textContent = cat.emoji ? `${cat.emoji} ${cat.nombre}` : cat.nombre;
    pill.onclick = () => {
      soloFavoritos = false; categoriaActiva = cat.nombre; subcategoriaActiva = "Todas";
      dibujarCategorias(); dibujarSubcategorias(); dibujarTiendas();
    };
    cont.appendChild(pill);
  });
}

function dibujarSubcategorias() {
  const cont = document.getElementById("subcategorias");
  cont.innerHTML = "";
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

function obtenerTiendasFiltradas() {
  const favs = new Set(perfilUsuario?.favoritos || []);
  const q = textoBusqueda.trim().toLowerCase();

  return tiendas
    .map(t => {
      const coords = obtenerCoordsActivasTienda(t);
      const km = (ubicacionUsuario && coords)
        ? calcularDistanciaKm(ubicacionUsuario.lat, ubicacionUsuario.lng, coords.lat, coords.lng)
        : null;
      return { ...t, coordsActivas: coords, distanciaKm: km, costoEnvio: calcularTarifaEnvio(km), esFavorito: favs.has(t.id) };
    })
    .filter(t => !soloFavoritos || t.esFavorito)
    .filter(t => categoriaActiva === "Todas" || (t.categorias || []).includes(categoriaActiva))
    .filter(t => subcategoriaActiva === "Todas" || (t.subcategorias || []).includes(subcategoriaActiva))
    .filter(t => {
      if (!q) return true;
      const enNom = (t.nombre || "").toLowerCase().includes(q);
      const enDesc = (t.descripcion || "").toLowerCase().includes(q);
      const enProd = (t.productos || []).some(p => p.toLowerCase().includes(q));
      const enSheets = (t.catalogoSheets || []).some(i => `${i.nombre} ${i.modelo} ${i.variante}`.toLowerCase().includes(q));
      return enNom || enDesc || enProd || enSheets;
    })
    .sort((a, b) => {
      if (a.distanciaKm === null) return 1;
      if (b.distanciaKm === null) return -1;
      return a.distanciaKm - b.distanciaKm;
    });
}

function dibujarTiendas() {
  const cont = document.getElementById("lista-tiendas");
  const lista = obtenerTiendasFiltradas();
  cont.innerHTML = "";

  if (!lista.length) {
    cont.innerHTML = `<div class="sin-resultados">${soloFavoritos ? "Aún no tienes tiendas en favoritos." : "No encontramos tiendas con ese filtro."}</div>`;
  } else {
    const ahora = Date.now();
    lista.forEach(t => {
      const card = document.createElement("div");
      card.className = "tienda-card";
      const envioTxt = t.costoEnvio ? `Envío est. $${t.costoEnvio}` : "";
      const historiasActivas = (t.historias || []).filter(h => h.expiraEn > ahora).length;
      let badge = "";
      if (t.tipoUbicacion === "dias") badge = "🗓️ Ubicación por días";
      else if (t.tipoUbicacion === "hora") badge = "🚐 Negocio móvil";
      if (historiasActivas > 0) badge += ` · ✨ ${historiasActivas} historia(s) hoy`;

      card.innerHTML = `
        <div class="tienda-encabezado">
          <div>
            <div class="tienda-nombre">${t.nombre}</div>
            <div class="tienda-categoria">${textoCategorias(t)}</div>
            ${badge ? `<div class="tienda-badge">${badge}</div>` : ""}
          </div>
          <div>
            <div class="tienda-distancia">${textoDistancia(t.distanciaKm)}</div>
            <div class="tienda-envio-chip">${envioTxt}</div>
          </div>
        </div>
      `;
      card.onclick = () => abrirPerfilTienda(t);
      cont.appendChild(card);
    });
  }
  if (mapa) dibujarMarcadoresMapa();
}

// ============================================
// MAPA PRINCIPAL
// ============================================
function cambiarVistaListaMapa(nombre) {
  document.getElementById("btn-vista-lista").classList.toggle("activo", nombre === "lista");
  document.getElementById("btn-vista-mapa").classList.toggle("activo", nombre === "mapa");
  document.getElementById("lista-tiendas").style.display = nombre === "lista" ? "flex" : "none";
  document.getElementById("mapa-contenedor").style.display = nombre === "mapa" ? "block" : "none";
  document.body.classList.toggle("modo-mapa", nombre === "mapa");
  if (nombre === "lista") cerrarTarjetaMapa();
  if (nombre === "mapa") {
    if (!mapa) inicializarMapa();
    else mapa.resize();
    dibujarMarcadoresMapa();
  }
}

function inicializarMapa() {
  const lngs = ZONA_CAUCEL_COORDS.map(c => c[0]), lats = ZONA_CAUCEL_COORDS.map(c => c[1]);
  mapa = new maplibregl.Map({
    container: "mapa-contenedor",
    style: "https://tiles.openfreemap.org/styles/liberty",
    bounds: [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
    fitBoundsOptions: { padding: 30 }
  });
  mapa.on("load", () => {
    mapa.addSource("zona-caucel", { type: "geojson", data: { type: "Feature", geometry: { type: "Polygon", coordinates: [ZONA_CAUCEL_COORDS] } } });
    mapa.addLayer({ id: "zona-relleno", type: "fill", source: "zona-caucel", paint: { "fill-color": "#C1440E", "fill-opacity": 0.06 } });
    mapa.addLayer({ id: "zona-borde", type: "line", source: "zona-caucel", paint: { "line-color": "#C1440E", "line-width": 2, "line-dasharray": [2, 2] } });
    dibujarMarcadoresMapa();
  });
  mapa.on("click", cerrarTarjetaMapa);
}

function dibujarMarcadoresMapa() {
  if (!mapa) return;
  marcadoresActuales.forEach(m => m.remove());
  marcadoresActuales = [];
  obtenerTiendasFiltradas().forEach(t => {
    if (!t.coordsActivas) return;
    const el = document.createElement("div");
    el.className = "marcador-tianguis";
    const m = new maplibregl.Marker({ element: el }).setLngLat([t.coordsActivas.lng, t.coordsActivas.lat]).addTo(mapa);
    el.onclick = (e) => {
      e.stopPropagation();
      if (negocioSeleccionadoEnMapa?.id === t.id) abrirPerfilTienda(t);
      else { negocioSeleccionadoEnMapa = t; mostrarTarjetaMapa(t); }
    };
    marcadoresActuales.push(m);
  });
  if (ubicacionUsuario) {
    const elU = document.createElement("div");
    elU.className = "marcador-usuario";
    marcadoresActuales.push(new maplibregl.Marker({ element: elU }).setLngLat([ubicacionUsuario.lng, ubicacionUsuario.lat]).addTo(mapa));
  }
}

function mostrarTarjetaMapa(t) {
  const tarjeta = document.getElementById("tarjeta-mapa");
  const msg = encodeURIComponent(`Hola ${t.nombre}, te vi en Tianguis.`);
  const urlMaps = t.coordsActivas ? `https://www.google.com/maps/dir/?api=1&destination=${t.coordsActivas.lat},${t.coordsActivas.lng}` : "#";
  tarjeta.innerHTML = `
    <button class="tarjeta-cerrar" id="tarjeta-cerrar-btn">✕</button>
    <div class="tienda-nombre">${t.nombre}</div>
    <div class="tienda-categoria">${textoCategorias(t)}</div>
    <div class="perfil-distancia" style="margin-top:4px;">${textoDistancia(t.distanciaKm)} ${t.costoEnvio ? `· Envío est. $${t.costoEnvio}` : ""}</div>
    <div class="tarjeta-mapa-botones">
      <a class="btn-tarjeta-whatsapp" href="https://wa.me/52${t.whatsapp}?text=${msg}" target="_blank">WhatsApp</a>
      <a class="btn-tarjeta-ir" href="${urlMaps}" target="_blank">Cómo llegar</a>
    </div>
    <div class="tarjeta-mapa-vermas" id="tarjeta-vermas">Ver tienda completa →</div>
  `;
  document.getElementById("tarjeta-cerrar-btn").onclick = cerrarTarjetaMapa;
  document.getElementById("tarjeta-vermas").onclick = () => abrirPerfilTienda(t);
  tarjeta.classList.add("visible");
}

function cerrarTarjetaMapa() {
  document.getElementById("tarjeta-mapa").classList.remove("visible");
  negocioSeleccionadoEnMapa = null;
}

// ============================================
// PERFIL PÚBLICO DE TIENDA (CON SHEETS, HISTORIAS 24H Y 7 DÍAS)
// ============================================
function renderCatalogoAgrupado(items, contenedor) {
  const grupos = {};
  items.forEach(i => {
    if (!grupos[i.nombre]) grupos[i.nombre] = [];
    grupos[i.nombre].push(i);
  });

  Object.entries(grupos).forEach(([nombre, variantes]) => {
    const card = document.createElement("div");
    card.className = "prod-grupo-card";
    const modelos = [...new Set(variantes.map(v => v.modelo).filter(Boolean))];
    const cat = variantes[0].categoria || "";

    card.innerHTML = `
      ${cat ? `<div class="prod-grupo-cat">${cat}</div>` : ""}
      <div class="prod-grupo-nombre">${nombre}</div>
      <div class="prod-grupo-selects">
        ${modelos.length ? `<select class="campo sel-modelo">${modelos.map(m => `<option value="${m}">${m}</option>`).join("")}</select>` : ""}
        <select class="campo sel-variante" style="display:none;"></select>
      </div>
      <div class="prod-grupo-precio">
        <span class="precio-valor"></span>
        <span class="prod-stock-badge"></span>
      </div>
    `;

    const selMod = card.querySelector(".sel-modelo");
    const selVar = card.querySelector(".sel-variante");
    const precioEl = card.querySelector(".precio-valor");
    const stockEl = card.querySelector(".prod-stock-badge");

    const actualizarPrecio = () => {
      const mod = selMod ? selMod.value : "";
      const varVal = selVar.style.display !== "none" ? selVar.value : "";
      const match = variantes.find(v => (v.modelo || "") === mod && (v.variante || "") === varVal) || variantes[0];
      precioEl.textContent = match.precio !== null ? `$${match.precio.toFixed(2)} MXN` : "Cotizar en chat";
      if (match.stock !== null && match.stock !== undefined) {
        stockEl.textContent = match.stock > 0 ? `Disponible (${match.stock})` : "Agotado";
        stockEl.classList.toggle("agotado", match.stock <= 0);
      } else { stockEl.textContent = ""; }
    };

    const actualizarVariantes = () => {
      const mod = selMod ? selMod.value : "";
      const vars = [...new Set(variantes.filter(v => (v.modelo || "") === mod).map(v => v.variante).filter(Boolean))];
      if (vars.length) {
        selVar.style.display = "block";
        selVar.innerHTML = vars.map(v => `<option value="${v}">${v}</option>`).join("");
      } else {
        selVar.style.display = "none";
      }
      actualizarPrecio();
    };

    if (selMod) selMod.onchange = actualizarVariantes;
    selVar.onchange = actualizarPrecio;
    actualizarVariantes();
    contenedor.appendChild(card);
  });
}

function abrirPerfilTienda(t) {
  document.getElementById("perfil-portada").style.backgroundImage = t.fotoPortada ? `url(${t.fotoPortada})` : "";
  const avatarEl = document.getElementById("perfil-avatar");
  if (t.fotoPerfil) { avatarEl.style.backgroundImage = `url(${t.fotoPerfil})`; avatarEl.textContent = ""; }
  else { avatarEl.style.backgroundImage = "none"; avatarEl.textContent = (t.nombre || "T").charAt(0).toUpperCase(); }

  const msg = encodeURIComponent(`Hola ${t.nombre}, te vi en Tianguis.`);
  const cuerpo = document.getElementById("perfil-cuerpo");

  // Ubicación del día (si es por días)
  let bloqueUbicacion = "";
  if (t.tipoUbicacion === "dias" && t.ubicacionesDias) {
    const hoyKey = MAP_DIA_JS[new Date().getDay()];
    const hoyObj = t.ubicacionesDias[hoyKey];
    if (hoyObj?.url) {
      bloqueUbicacion = `<div class="perfil-envio-box">📍 <strong>Hoy estamos en:</strong> ${hoyObj.nota || "Ubicación de hoy"} — <a href="${hoyObj.url}" target="_blank" style="color:var(--principal); font-weight:700;">Abrir en Maps →</a></div>`;
    } else {
      bloqueUbicacion = `<div class="perfil-envio-box">🗓️ Hoy no hay ubicación registrada en su calendario semanal.</div>`;
    }
  }

  // Historias activas (24h)
  const ahora = Date.now();
  const historiasActivas = (t.historias || []).filter(h => h.expiraEn > ahora);
  const historiasHTML = historiasActivas.length ? `
    <div class="perfil-productos-titulo">✨ Lo de hoy (dura 24h)</div>
    <div class="historias-grid">
      ${historiasActivas.map(h => `
        <div class="historia-card">
          <img src="${h.img}" alt="Lo de hoy">
          ${h.nota ? `<div class="historia-nota">${h.nota}</div>` : ""}
        </div>
      `).join("")}
    </div>
  ` : "";

  cuerpo.innerHTML = `
    <div class="perfil-nombre">${t.nombre}</div>
    <div class="perfil-ruta">${textoCategorias(t)}</div>
    <div class="perfil-fila-distancia">
      <div class="perfil-distancia">${textoDistancia(t.distanciaKm)}</div>
      <button class="btn-favorito ${t.esFavorito ? "activo" : ""}" id="btn-favorito-perfil">
        <svg viewBox="0 0 24 24" stroke-width="2"><path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
      </button>
    </div>
    ${t.costoEnvio ? `<div class="perfil-envio-box">🛵 <strong>Envío estimado: $${t.costoEnvio} MXN</strong> ($6.67/km, mín. $19)</div>` : ""}
    ${bloqueUbicacion}
    <div class="perfil-descripcion">${t.descripcion || ""}</div>
    ${t.productoEstrella ? `<div class="perfil-estrella"><span>Producto estrella</span>${t.productoEstrella}</div>` : ""}
    ${historiasHTML}
    <div id="perfil-catalogo-contenedor"></div>
    <button type="button" class="btn-cta-chat" id="btn-abrir-chat-tienda">💬 Cotizar / Pedir a domicilio</button>
    <a class="perfil-whatsapp" href="https://wa.me/52${t.whatsapp}?text=${msg}" target="_blank">Escribir por WhatsApp</a>
  `;

  const catCont = document.getElementById("perfil-catalogo-contenedor");
  if (t.catalogoSheets?.length) {
    catCont.innerHTML = `<div class="perfil-productos-titulo">📦 Catálogo en línea</div>`;
    renderCatalogoAgrupado(t.catalogoSheets, catCont);
  }
  if (t.productos?.length) {
    catCont.innerHTML += `<div class="perfil-productos-titulo">${t.tipoNegocio === "variable" ? "🥑 Productos de referencia (precio al día)" : "Productos"}</div>` +
      t.productos.map(p => `<div class="prod-grupo-card" style="padding:10px 14px;">${p}</div>`).join("");
  }

  document.getElementById("btn-favorito-perfil").onclick = () => alternarFavorito(t);
  document.getElementById("btn-abrir-chat-tienda").onclick = () => alert("Listo para el Bloque 2: aquí se abrirá el chat en tiempo real con la tienda para armar tu ticket y pedir repartidor.");
  mostrarVista("perfil");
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
// FORMULARIO VENDEDOR (MI TIENDA)
// ============================================
const selCat1 = document.getElementById("input-categoria-1");
const selSub1 = document.getElementById("input-subcategoria-1");
const selCat2 = document.getElementById("input-categoria-2");
const selSub2 = document.getElementById("input-subcategoria-2");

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

// Generar 7 filas para días de la semana
document.getElementById("inputs-dias-semana").innerHTML = DIAS_SEMANA.map(d => `
  <div class="dia-fila">
    <label>${d.label}</label>
    <input type="text" class="campo" id="dia-nota-${d.key}" placeholder="Lugar (ej. Tianguis Caucel)">
    <input type="url" class="campo" id="dia-url-${d.key}" placeholder="Link de Google Maps">
  </div>
`).join("");

function cambiarTipoUbicacion(tipo) {
  tipoUbicacionActual = tipo;
  document.querySelectorAll("#selector-ubicacion .opcion-card").forEach(b => b.classList.toggle("activa", b.dataset.ubicacion === tipo));
  ["fijo", "dias", "hora"].forEach(k => document.getElementById(`panel-ubicacion-${k}`).style.display = k === tipo ? "block" : "none");
  if (tipo === "fijo") setTimeout(inicializarMapaPicker, 100);
}
document.querySelectorAll("#selector-ubicacion .opcion-card").forEach(b => b.onclick = () => cambiarTipoUbicacion(b.dataset.ubicacion));

function cambiarTipoNegocio(tipo) {
  tipoNegocioActual = tipo;
  document.querySelectorAll("#selector-tipo-negocio .opcion-card").forEach(b => b.classList.toggle("activa", b.dataset.tipo === tipo));
  ["catalogo", "variable", "diario"].forEach(k => document.getElementById(`panel-tipo-${k}`).style.display = k === tipo ? "block" : "none");
}
document.querySelectorAll("#selector-tipo-negocio .opcion-card").forEach(b => b.onclick = () => cambiarTipoNegocio(b.dataset.tipo));

async function abrirVistaVendedor() {
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  mostrarVista("vendedor");

  const snap = await getDoc(doc(db, "tiendas", usuarioActual.uid));
  if (snap.exists()) {
    const t = snap.data();
    document.getElementById("input-nombre-negocio").value = t.nombre || "";
    document.getElementById("input-whatsapp").value = t.whatsapp || "";
    document.getElementById("input-descripcion").value = t.descripcion || "";
    document.getElementById("input-estrella").value = t.productoEstrella || "";
    document.getElementById("input-sheets-url").value = t.sheetsUrl || "";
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

    productosManuales = t.tipoNegocio === "catalogo" ? [...(t.productos || [])] : [];
    productosVariable = t.tipoNegocio === "variable" ? [...(t.productos || [])] : [];
    catalogoSheets = [...(t.catalogoSheets || [])];
    historiasVendedor = (t.historias || []).filter(h => h.expiraEn > Date.now());
    fotoPortadaBase64 = t.fotoPortada || null;
    fotoPerfilBase64 = t.fotoPerfil || null;
    pickerCoords = { lat: t.lat || LAT_DEFAULT, lng: t.lng || LNG_DEFAULT };
  } else {
    cambiarTipoUbicacion("fijo"); cambiarTipoNegocio("catalogo");
    productosManuales = []; productosVariable = []; catalogoSheets = []; historiasVendedor = [];
    fotoPortadaBase64 = null; fotoPerfilBase64 = null;
    pickerCoords = ubicacionUsuario ? { ...ubicacionUsuario } : { lat: LAT_DEFAULT, lng: LNG_DEFAULT };
  }

  document.getElementById("portada-upload").style.backgroundImage = fotoPortadaBase64 ? `url(${fotoPortadaBase64})` : "";
  document.getElementById("avatar-upload").style.backgroundImage = fotoPerfilBase64 ? `url(${fotoPerfilBase64})` : "";
  dibujarListasVendedor();
  dibujarHistoriasVendedor();
  if (tipoUbicacionActual === "fijo") inicializarMapaPicker();
}

function inicializarMapaPicker() {
  if (!mapaPicker) {
    mapaPicker = new maplibregl.Map({
      container: "mapa-picker", style: "https://tiles.openfreemap.org/styles/liberty",
      center: [pickerCoords.lng, pickerCoords.lat], zoom: 14
    });
    marcadorPicker = new maplibregl.Marker({ draggable: true, color: "#C1440E" })
      .setLngLat([pickerCoords.lng, pickerCoords.lat]).addTo(mapaPicker);
    marcadorPicker.on("dragend", () => {
      const p = marcadorPicker.getLngLat();
      pickerCoords = { lat: p.lat, lng: p.lng };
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
    document.getElementById("hora-coords-texto").textContent = `✓ Ubicación actualizada: ${pickerCoords.lat.toFixed(5)}, ${pickerCoords.lng.toFixed(5)}. Dale a Guardar mi tienda.`;
  }, () => alert("No pudimos obtener tu ubicación GPS."));
};

document.getElementById("btn-sync-sheets").onclick = () => sincronizarGoogleSheets(document.getElementById("input-sheets-url").value.trim());

function dibujarListasVendedor() {
  const render = (arr, id) => {
    const c = document.getElementById(id); c.innerHTML = "";
    arr.forEach((p, i) => {
      const div = document.createElement("div"); div.className = "producto-vendedor-item";
      div.innerHTML = `<span>${p}</span><button type="button">✕</button>`;
      div.querySelector("button").onclick = () => { arr.splice(i, 1); dibujarListasVendedor(); };
      c.appendChild(div);
    });
  };
  render(productosManuales, "lista-productos-vendedor");
  render(productosVariable, "lista-productos-variable");
}

document.getElementById("btn-agregar-producto").onclick = () => {
  const n = document.getElementById("input-producto-nombre").value.trim();
  const p = document.getElementById("input-producto-precio").value.trim();
  if (!n) return;
  productosManuales.push(p ? `${n} (${p})` : n);
  document.getElementById("input-producto-nombre").value = ""; document.getElementById("input-producto-precio").value = "";
  dibujarListasVendedor();
};

document.getElementById("btn-agregar-var").onclick = () => {
  const n = document.getElementById("input-var-nombre").value.trim();
  if (!n) return;
  productosVariable.push(n);
  document.getElementById("input-var-nombre").value = "";
  dibujarListasVendedor();
};

function dibujarHistoriasVendedor() {
  const cont = document.getElementById("lista-historias-vendedor");
  cont.innerHTML = "";
  historiasVendedor.forEach((h, i) => {
    const card = document.createElement("div"); card.className = "historia-card";
    card.innerHTML = `<button type="button" class="historia-borrar">✕</button><img src="${h.img}"><div class="historia-nota">${h.nota || ""}</div>`;
    card.querySelector("button").onclick = () => { historiasVendedor.splice(i, 1); dibujarHistoriasVendedor(); };
    cont.appendChild(card);
  });
}

document.getElementById("input-historia-foto").onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  abrirRecorte({
    archivo: f, ancho: 500, alto: 500, circular: false,
    alCompletar: (b64) => {
      const nota = document.getElementById("input-historia-nota").value.trim();
      historiasVendedor.unshift({ img: b64, nota, expiraEn: Date.now() + 24 * 60 * 60 * 1000 });
      document.getElementById("input-historia-nota").value = "";
      dibujarHistoriasVendedor();
    }
  });
};

document.getElementById("btn-guardar-tienda").onclick = async () => {
  const nota = document.getElementById("guardado-nota-tienda");
  const nombre = document.getElementById("input-nombre-negocio").value.trim();
  const whatsapp = document.getElementById("input-whatsapp").value.replace(/\D/g, "");
  if (!nombre || !whatsapp) { nota.textContent = "Completa nombre del negocio y WhatsApp."; nota.style.display = "block"; return; }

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
    productoEstrella: document.getElementById("input-estrella").value.trim(),
    tipoUbicacion: tipoUbicacionActual,
    ubicacionesDias,
    lat: pickerCoords.lat, lng: pickerCoords.lng,
    tipoNegocio: tipoNegocioActual,
    sheetsUrl: document.getElementById("input-sheets-url").value.trim(),
    catalogoSheets: tipoNegocioActual === "catalogo" ? catalogoSheets : [],
    productos: tipoNegocioActual === "variable" ? productosVariable : productosManuales,
    historias: historiasVendedor.filter(h => h.expiraEn > Date.now()),
    fotoPortada: fotoPortadaBase64,
    fotoPerfil: fotoPerfilBase64,
    activa: true,
    actualizadoEn: serverTimestamp()
  });

  await updateDoc(doc(db, "usuarios", usuarioActual.uid), { "roles.vendedor": true });
  if (perfilUsuario) {
    perfilUsuario.roles = { ...(perfilUsuario.roles || {}), vendedor: true };
    document.getElementById("menu-btn-vendedor").textContent = "🏪 Mi tienda";
  }

  nota.textContent = "✓ ¡Tu tienda se guardó correctamente!";
  nota.style.display = "block";
  setTimeout(() => { nota.style.display = "none"; mostrarVista("principal"); }, 1500);
};

// ============================================
// RECORTE DE IMÁGENES (PORTADA CUADRADA 600x600)
// ============================================
function abrirRecorte({ archivo, ancho, alto, circular, alCompletar }) {
  const modal = document.getElementById("modal-recorte");
  const visor = document.getElementById("recorte-visor");
  const img = document.getElementById("recorte-imagen");
  const zoomInput = document.getElementById("recorte-zoom");

  const anchoVisor = 280, altoVisor = anchoVisor * (alto / ancho);
  visor.style.width = `${anchoVisor}px`; visor.style.height = `${altoVisor}px`;
  visor.classList.toggle("recorte-circular", !!circular);

  const url = URL.createObjectURL(archivo);
  let escalaBase = 1, zoom = 1, offsetX = 0, offsetY = 0, arrastrando = false, inicioX = 0, inicioY = 0;

  const aplicar = () => {
    const e = escalaBase * zoom;
    img.style.width = `${img.naturalWidth * e}px`; img.style.height = `${img.naturalHeight * e}px`;
    img.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
  };
  const limitar = () => {
    const e = escalaBase * zoom;
    offsetX = Math.min(0, Math.max(anchoVisor - img.naturalWidth * e, offsetX));
    offsetY = Math.min(0, Math.max(altoVisor - img.naturalHeight * e, offsetY));
  };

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

  const limpiar = () => {
    modal.style.display = "none"; URL.revokeObjectURL(url);
    window.removeEventListener("pointermove", mover); window.removeEventListener("pointerup", soltar);
  };
  document.getElementById("btn-recorte-cancelar").onclick = limpiar;
  document.getElementById("btn-recorte-confirmar").onclick = () => {
    const e = escalaBase * zoom;
    const canvas = document.createElement("canvas");
    canvas.width = ancho; canvas.height = alto;
    canvas.getContext("2d").drawImage(img, -offsetX / e, -offsetY / e, anchoVisor / e, altoVisor / e, 0, 0, ancho, alto);
    alCompletar(canvas.toDataURL("image/jpeg", 0.72));
    limpiar();
  };
}

document.getElementById("input-portada").onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  abrirRecorte({
    archivo: f, ancho: 600, alto: 600, circular: false,
    alCompletar: (b64) => { fotoPortadaBase64 = b64; document.getElementById("portada-upload").style.backgroundImage = `url(${b64})`; }
  });
};

document.getElementById("input-avatar").onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  abrirRecorte({
    archivo: f, ancho: 300, alto: 300, circular: true,
    alCompletar: (b64) => { fotoPerfilBase64 = b64; document.getElementById("avatar-upload").style.backgroundImage = `url(${b64})`; }
  });
};

// ============================================
// MENÚ Y NAVEGACIÓN
// ============================================
const cerrarMenu = () => {
  document.getElementById("menu-lateral").classList.remove("abierto");
  document.getElementById("menu-overlay").classList.remove("abierto");
};
document.getElementById("btn-menu-hamburguesa").onclick = () => {
  document.getElementById("menu-lateral").classList.add("abierto");
  document.getElementById("menu-overlay").classList.add("abierto");
};
document.getElementById("btn-cerrar-menu").onclick = cerrarMenu;
document.getElementById("menu-overlay").onclick = cerrarMenu;

document.getElementById("btn-mi-cuenta").onclick = () => mostrarVista("cuenta");
document.getElementById("menu-btn-cuenta").onclick = () => { cerrarMenu(); mostrarVista("cuenta"); };

// Botón dinámico: Quiero vender (con modal alerta) vs Mi tienda
document.getElementById("menu-btn-vendedor").onclick = () => {
  cerrarMenu();
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  if (perfilUsuario?.roles?.vendedor) {
    abrirVistaVendedor();
  } else {
    document.getElementById("modal-quiero-vender").style.display = "flex";
  }
};
document.getElementById("btn-cancelar-vender").onclick = () => document.getElementById("modal-quiero-vender").style.display = "none";
document.getElementById("btn-confirmar-vender").onclick = () => {
  document.getElementById("modal-quiero-vender").style.display = "none";
  abrirVistaVendedor();
};

document.getElementById("menu-btn-favoritos").onclick = () => {
  cerrarMenu();
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  soloFavoritos = true; mostrarVista("principal"); cambiarVistaListaMapa("lista"); dibujarTiendas();
};
document.getElementById("menu-btn-ayuda").onclick = () => {
  cerrarMenu();
  alert("Tarifa de envío Tianguis:\n$6.67 MXN por kilómetro (mínimo $19 MXN).\nEl envío se paga directo al repartidor o incluido por la tienda.");
};

document.getElementById("btn-volver-perfil").onclick = () => mostrarVista("principal");
document.getElementById("btn-volver-vendedor").onclick = () => mostrarVista("principal");
document.getElementById("btn-volver-cuenta").onclick = () => mostrarVista("principal");
document.getElementById("btn-vista-lista").onclick = () => cambiarVistaListaMapa("lista");
document.getElementById("btn-vista-mapa").onclick = () => cambiarVistaListaMapa("mapa");

const inputBusqueda = document.getElementById("buscador-input");
document.getElementById("btn-buscar").onclick = () => {
  const abierto = inputBusqueda.classList.toggle("abierto");
  if (abierto) inputBusqueda.focus();
  else { inputBusqueda.value = ""; textoBusqueda = ""; dibujarTiendas(); }
};
inputBusqueda.oninput = (e) => { textoBusqueda = e.target.value; dibujarTiendas(); };

dibujarCategorias();
