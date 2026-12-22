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
// CONSTANTES Y CATEGORÍAS
// ============================================
const LAT_DEFAULT = 21.00728;
const LNG_DEFAULT = -89.70592;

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
let usuarioActual = null;      // Firebase Auth user
let perfilUsuario = null;      // Doc de Firestore usuarios/{uid}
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
let productosVendedor = [];
let fotoPortadaBase64 = null;
let fotoPerfilBase64 = null;

// ============================================
// UTILIDADES: DISTANCIA Y TARIFA DE ENVÍO
// ============================================
function calcularDistanciaKm(lat1, lng1, lat2, lng2) {
  const rad = d => d * Math.PI / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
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

// ============================================
// NAVEGACIÓN ENTRE VISTAS
// ============================================
function mostrarVista(nombre) {
  ["principal", "perfil", "vendedor", "cuenta"].forEach(v => {
    document.getElementById(`vista-${v}`).style.display = v === nombre ? "block" : "none";
  });
  const enModoMapa = nombre === "principal" && document.getElementById("mapa-contenedor").style.display === "block";
  document.body.classList.toggle("modo-mapa", enModoMapa);
  window.scrollTo(0, 0);
}

// ============================================
// AUTENTICACIÓN Y PERFIL DE USUARIO
// ============================================
function usuarioAEmail(nombreUsuario) {
  const limpio = nombreUsuario.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
  return `${limpio}@tianguis.app`;
}

onAuthStateChanged(auth, async (user) => {
  usuarioActual = user;
  if (user) {
    const ref = doc(db, "usuarios", user.uid);
    const snap = await getDoc(ref);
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
    document.getElementById("cuenta-celular-texto").textContent = perfilUsuario.celular ? `WhatsApp: ${perfilUsuario.celular}` : "";
    document.getElementById("menu-btn-repartidor").style.display = perfilUsuario.roles?.repartidor ? "block" : "none";
    actualizarContadorFavoritos();
  } else {
    perfilUsuario = null;
    document.getElementById("btn-mi-cuenta").textContent = "👤 Mi cuenta";
    document.getElementById("cuenta-invitado").style.display = "block";
    document.getElementById("cuenta-perfil").style.display = "none";
    document.getElementById("menu-btn-repartidor").style.display = "none";
    document.getElementById("menu-contador-favoritos").textContent = "";
  }
  dibujarTiendas();
});

function actualizarContadorFavoritos() {
  const total = perfilUsuario?.favoritos?.length || 0;
  document.getElementById("menu-contador-favoritos").textContent = total > 0 ? total : "";
}

// Toggle Login / Registro
document.getElementById("btn-toggle-login").addEventListener("click", () => {
  document.getElementById("btn-toggle-login").classList.add("activo");
  document.getElementById("btn-toggle-registro").classList.remove("activo");
  document.getElementById("form-login").style.display = "block";
  document.getElementById("form-registro").style.display = "none";
});

document.getElementById("btn-toggle-registro").addEventListener("click", () => {
  document.getElementById("btn-toggle-registro").classList.add("activo");
  document.getElementById("btn-toggle-login").classList.remove("activo");
  document.getElementById("form-registro").style.display = "block";
  document.getElementById("form-login").style.display = "none";
});

// Login
document.getElementById("form-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("login-error");
  errorEl.style.display = "none";
  const usuario = document.getElementById("login-usuario").value.trim();
  const password = document.getElementById("login-password").value;
  try {
    await signInWithEmailAndPassword(auth, usuarioAEmail(usuario), password);
    mostrarVista("principal");
  } catch (err) {
    errorEl.textContent = "Usuario o contraseña incorrectos.";
    errorEl.style.display = "block";
  }
});

// Registro
document.getElementById("form-registro").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("registro-error");
  errorEl.style.display = "none";
  const usuario = document.getElementById("registro-usuario").value.trim();
  const celular = document.getElementById("registro-celular").value.trim();
  const password = document.getElementById("registro-password").value;

  if (usuario.length < 3) {
    errorEl.textContent = "El nombre de usuario debe tener al menos 3 caracteres.";
    errorEl.style.display = "block";
    return;
  }
  if (password.length < 6) {
    errorEl.textContent = "La contraseña debe tener al menos 6 caracteres.";
    errorEl.style.display = "block";
    return;
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, usuarioAEmail(usuario), password);
    await setDoc(doc(db, "usuarios", cred.user.uid), {
      nombreUsuario: usuario,
      celular,
      favoritos: [],
      roles: { comprador: true, vendedor: false, repartidor: false },
      creadoEn: serverTimestamp()
    });
    mostrarVista("principal");
  } catch (err) {
    errorEl.textContent = err.code === "auth/email-already-in-use"
      ? "Ese nombre de usuario ya existe."
      : "No se pudo crear la cuenta. Revisa tus datos.";
    errorEl.style.display = "block";
  }
});

document.getElementById("btn-cerrar-sesion").addEventListener("click", async () => {
  await signOut(auth);
  mostrarVista("principal");
});

// ============================================
// ESCUCHA EN TIEMPO REAL DE TIENDAS (FIRESTORE)
// ============================================
onSnapshot(collection(db, "tiendas"), (snapshot) => {
  tiendas = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  dibujarTiendas();
});

// Obtener GPS del usuario
if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      ubicacionUsuario = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      dibujarTiendas();
    },
    () => {},
    { timeout: 6000 }
  );
}

// ============================================
// FILTROS, LISTA Y MAPA PRINCIPAL
// ============================================
function dibujarCategorias() {
  const cont = document.getElementById("categorias");
  cont.innerHTML = "";
  categorias.forEach(cat => {
    const pill = document.createElement("div");
    pill.className = "pill" + (cat.nombre === categoriaActiva ? " activa" : "");
    pill.textContent = cat.emoji ? `${cat.emoji} ${cat.nombre}` : cat.nombre;
    pill.addEventListener("click", () => {
      soloFavoritos = false;
      categoriaActiva = cat.nombre;
      subcategoriaActiva = "Todas";
      dibujarCategorias();
      dibujarSubcategorias();
      dibujarTiendas();
    });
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
    pill.addEventListener("click", () => {
      subcategoriaActiva = sub;
      dibujarSubcategorias();
      dibujarTiendas();
    });
    cont.appendChild(pill);
  });
}

function obtenerTiendasFiltradas() {
  const favs = new Set(perfilUsuario?.favoritos || []);
  const q = textoBusqueda.trim().toLowerCase();

  return tiendas
    .map(t => {
      const km = (ubicacionUsuario && t.lat && t.lng)
        ? calcularDistanciaKm(ubicacionUsuario.lat, ubicacionUsuario.lng, t.lat, t.lng)
        : null;
      return { ...t, distanciaKm: km, costoEnvio: calcularTarifaEnvio(km), esFavorito: favs.has(t.id) };
    })
    .filter(t => !soloFavoritos || t.esFavorito)
    .filter(t => categoriaActiva === "Todas" || (t.categorias || []).includes(categoriaActiva))
    .filter(t => subcategoriaActiva === "Todas" || (t.subcategorias || []).includes(subcategoriaActiva))
    .filter(t => {
      if (!q) return true;
      const enNombre = (t.nombre || "").toLowerCase().includes(q);
      const enDesc = (t.descripcion || "").toLowerCase().includes(q);
      const enProd = (t.productos || []).some(p => p.toLowerCase().includes(q));
      return enNombre || enDesc || enProd;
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
    cont.innerHTML = `<div class="sin-resultados">${soloFavoritos ? "Aún no tienes tiendas en favoritos." : "No encontramos tiendas con ese filtro. ¡Sé el primero en registrar la tuya!"}</div>`;
  } else {
    lista.forEach(t => {
      const card = document.createElement("div");
      card.className = "tienda-card";
      const envioTxt = t.costoEnvio ? `Envío est. $${t.costoEnvio}` : "";
      const chips = (t.productos || []).slice(0, 4).map(p => `<div class="producto-chip">${p}</div>`).join("");
      card.innerHTML = `
        <div class="tienda-encabezado">
          <div>
            <div class="tienda-nombre">${t.nombre}</div>
            <div class="tienda-categoria">${textoCategorias(t)}</div>
          </div>
          <div>
            <div class="tienda-distancia">${textoDistancia(t.distanciaKm)}</div>
            <div class="tienda-envio-chip">${envioTxt}</div>
          </div>
        </div>
        ${chips ? `<div class="productos-mini">${chips}</div>` : ""}
      `;
      card.addEventListener("click", () => abrirPerfilTienda(t));
      cont.appendChild(card);
    });
  }
  if (mapa) dibujarMarcadoresMapa();
}

// ============================================
// MAPA PRINCIPAL (MAPLIBRE)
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
  const lngs = ZONA_CAUCEL_COORDS.map(c => c[0]);
  const lats = ZONA_CAUCEL_COORDS.map(c => c[1]);
  mapa = new maplibregl.Map({
    container: "mapa-contenedor",
    style: "https://tiles.openfreemap.org/styles/liberty",
    bounds: [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
    fitBoundsOptions: { padding: 30 }
  });

  mapa.on("load", () => {
    mapa.addSource("zona-caucel", {
      type: "geojson",
      data: { type: "Feature", geometry: { type: "Polygon", coordinates: [ZONA_CAUCEL_COORDS] } }
    });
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
    if (!t.lat || !t.lng) return;
    const el = document.createElement("div");
    el.className = "marcador-tianguis";
    const m = new maplibregl.Marker({ element: el }).setLngLat([t.lng, t.lat]).addTo(mapa);
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      if (negocioSeleccionadoEnMapa?.id === t.id) abrirPerfilTienda(t);
      else { negocioSeleccionadoEnMapa = t; mostrarTarjetaMapa(t); }
    });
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
  const urlMaps = `https://www.google.com/maps/dir/?api=1&destination=${t.lat},${t.lng}`;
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
// PERFIL DE TIENDA Y FAVORITOS
// ============================================
function abrirPerfilTienda(t) {
  const portadaEl = document.getElementById("perfil-portada");
  portadaEl.style.backgroundImage = t.fotoPortada ? `url(${t.fotoPortada})` : "";

  const avatarEl = document.getElementById("perfil-avatar");
  if (t.fotoPerfil) {
    avatarEl.style.backgroundImage = `url(${t.fotoPerfil})`;
    avatarEl.textContent = "";
  } else {
    avatarEl.style.backgroundImage = "none";
    avatarEl.textContent = (t.nombre || "T").charAt(0).toUpperCase();
  }

  const msg = encodeURIComponent(`Hola ${t.nombre}, te vi en Tianguis y me interesa cotizar un pedido.`);
  const productosHTML = (t.productos && t.productos.length)
    ? `<div class="perfil-productos-titulo">Catálogo de referencia</div>` + t.productos.map(p => `<div class="perfil-producto-item">${p}</div>`).join("")
    : `<div class="nota-chica" style="margin-top:16px;">Esta tienda cotiza precios al día directo por chat.</div>`;

  document.getElementById("perfil-cuerpo").innerHTML = `
    <div class="perfil-nombre">${t.nombre}</div>
    <div class="perfil-ruta">${textoCategorias(t)}</div>
    <div class="perfil-fila-distancia">
      <div class="perfil-distancia">${textoDistancia(t.distanciaKm)}</div>
      <button class="btn-favorito ${t.esFavorito ? "activo" : ""}" id="btn-favorito-perfil" aria-label="Favorito">
        <svg viewBox="0 0 24 24" stroke-width="2"><path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
      </button>
    </div>
    ${t.costoEnvio ? `<div class="perfil-envio-box">🛵 <strong>Envío estimado a tu ubicación: $${t.costoEnvio} MXN</strong> (tarifa $6.67/km, mín. $19)</div>` : ""}
    <div class="perfil-descripcion">${t.descripcion || ""}</div>
    ${t.productoEstrella ? `<div class="perfil-estrella"><span>Producto estrella</span>${t.productoEstrella}</div>` : ""}
    ${productosHTML}
    <button type="button" class="btn-cta-chat" id="btn-abrir-chat-tienda">💬 Cotizar / Pedir a domicilio</button>
    <a class="perfil-whatsapp" href="https://wa.me/52${t.whatsapp}?text=${msg}" target="_blank">Escribir por WhatsApp</a>
  `;

  document.getElementById("btn-favorito-perfil").onclick = () => alternarFavorito(t);
  document.getElementById("btn-abrir-chat-tienda").onclick = () => {
    alert("En el Bloque 2 aquí se abrirá el chat en tiempo real con la tienda para armar tu ticket y pedir repartidor.");
  };
  mostrarVista("perfil");
}

async function alternarFavorito(t) {
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  const ref = doc(db, "usuarios", usuarioActual.uid);
  const esFav = (perfilUsuario.favoritos || []).includes(t.id);
  await updateDoc(ref, { favoritos: esFav ? arrayRemove(t.id) : arrayUnion(t.id) });
  if (esFav) perfilUsuario.favoritos = perfilUsuario.favoritos.filter(id => id !== t.id);
  else perfilUsuario.favoritos = [...(perfilUsuario.favoritos || []), t.id];
  document.getElementById("btn-favorito-perfil").classList.toggle("activo", !esFav);
  actualizarContadorFavoritos();
}

// ============================================
// FORMULARIO VENDEDOR + SELECTOR DE UBICACIÓN
// ============================================
const selCat1 = document.getElementById("input-categoria-1");
const selSub1 = document.getElementById("input-subcategoria-1");
const selCat2 = document.getElementById("input-categoria-2");
const selSub2 = document.getElementById("input-subcategoria-2");

function poblarSelects() {
  [selCat1, selCat2].forEach((sel, idx) => {
    sel.innerHTML = idx === 1 ? `<option value="">(ninguna)</option>` : "";
    categorias.filter(c => c.nombre !== "Todas").forEach(c => {
      sel.innerHTML += `<option value="${c.nombre}">${c.emoji} ${c.nombre}</option>`;
    });
  });
  actualizarSubs(selCat1, selSub1);
  actualizarSubs(selCat2, selSub2);
}

function actualizarSubs(selC, selS) {
  const subs = subcategoriasPorCategoria[selC.value] || [];
  selS.innerHTML = subs.length ? subs.map(s => `<option value="${s}">${s}</option>`).join("") : `<option value="">(ninguna)</option>`;
}

selCat1.onchange = () => actualizarSubs(selCat1, selSub1);
selCat2.onchange = () => actualizarSubs(selCat2, selSub2);
poblarSelects();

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
    selCat1.value = t.categorias?.[0] || categorias[1].nombre;
    actualizarSubs(selCat1, selSub1);
    selSub1.value = t.subcategorias?.[0] || "";
    selCat2.value = t.categorias?.[1] || "";
    actualizarSubs(selCat2, selSub2);
    selSub2.value = t.subcategorias?.[1] || "";
    productosVendedor = [...(t.productos || [])];
    fotoPortadaBase64 = t.fotoPortada || null;
    fotoPerfilBase64 = t.fotoPerfil || null;
    pickerCoords = { lat: t.lat || LAT_DEFAULT, lng: t.lng || LNG_DEFAULT };
  } else {
    productosVendedor = [];
    fotoPortadaBase64 = null;
    fotoPerfilBase64 = null;
    pickerCoords = ubicacionUsuario ? { ...ubicacionUsuario } : { lat: LAT_DEFAULT, lng: LNG_DEFAULT };
  }

  document.getElementById("portada-upload").style.backgroundImage = fotoPortadaBase64 ? `url(${fotoPortadaBase64})` : "";
  document.getElementById("avatar-upload").style.backgroundImage = fotoPerfilBase64 ? `url(${fotoPerfilBase64})` : "";
  dibujarProductosVendedor();
  inicializarMapaPicker();
}

function inicializarMapaPicker() {
  if (!mapaPicker) {
    mapaPicker = new maplibregl.Map({
      container: "mapa-picker",
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [pickerCoords.lng, pickerCoords.lat],
      zoom: 14
    });
    marcadorPicker = new maplibregl.Marker({ draggable: true, color: "#C1440E" })
      .setLngLat([pickerCoords.lng, pickerCoords.lat])
      .addTo(mapaPicker);

    marcadorPicker.on("dragend", () => {
      const pos = marcadorPicker.getLngLat();
      pickerCoords = { lat: pos.lat, lng: pos.lng };
      document.getElementById("picker-coords-texto").textContent = `Ubicación marcada: ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`;
    });
  } else {
    mapaPicker.resize();
    mapaPicker.setCenter([pickerCoords.lng, pickerCoords.lat]);
    marcadorPicker.setLngLat([pickerCoords.lng, pickerCoords.lat]);
  }
}

document.getElementById("btn-gps-tienda").onclick = () => {
  if (!navigator.geolocation) return alert("Tu navegador no soporta GPS.");
  navigator.geolocation.getCurrentPosition((pos) => {
    pickerCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    mapaPicker.flyTo({ center: [pickerCoords.lng, pickerCoords.lat], zoom: 16 });
    marcadorPicker.setLngLat([pickerCoords.lng, pickerCoords.lat]);
    document.getElementById("picker-coords-texto").textContent = `Ubicación GPS lista: ${pickerCoords.lat.toFixed(5)}, ${pickerCoords.lng.toFixed(5)}`;
  }, () => alert("No pudimos obtener tu ubicación. Mueve el pin manualmente."));
};

function dibujarProductosVendedor() {
  const cont = document.getElementById("lista-productos-vendedor");
  cont.innerHTML = "";
  productosVendedor.forEach((p, idx) => {
    const item = document.createElement("div");
    item.className = "producto-vendedor-item";
    item.innerHTML = `<span>${p}</span><button type="button">✕</button>`;
    item.querySelector("button").onclick = () => { productosVendedor.splice(idx, 1); dibujarProductosVendedor(); };
    cont.appendChild(item);
  });
}

document.getElementById("btn-agregar-producto").onclick = () => {
  const nom = document.getElementById("input-producto-nombre").value.trim();
  const pre = document.getElementById("input-producto-precio").value.trim();
  if (!nom) return;
  productosVendedor.push(pre ? `${nom} (${pre})` : nom);
  document.getElementById("input-producto-nombre").value = "";
  document.getElementById("input-producto-precio").value = "";
  dibujarProductosVendedor();
};

document.getElementById("btn-guardar-tienda").onclick = async () => {
  const nota = document.getElementById("guardado-nota-tienda");
  const nombre = document.getElementById("input-nombre-negocio").value.trim();
  const whatsapp = document.getElementById("input-whatsapp").value.replace(/\D/g, "");
  if (!nombre || !whatsapp) {
    nota.textContent = "Completa al menos el nombre del negocio y tu WhatsApp.";
    nota.style.display = "block";
    return;
  }

  const cats = [selCat1.value];
  const subs = [selSub1.value];
  if (selCat2.value) { cats.push(selCat2.value); subs.push(selSub2.value); }

  await setDoc(doc(db, "tiendas", usuarioActual.uid), {
    duenoUid: usuarioActual.uid,
    nombre,
    categorias: cats,
    subcategorias: subs,
    whatsapp,
    descripcion: document.getElementById("input-descripcion").value.trim(),
    productoEstrella: document.getElementById("input-estrella").value.trim(),
    productos: productosVendedor,
    lat: pickerCoords.lat,
    lng: pickerCoords.lng,
    fotoPortada: fotoPortadaBase64,
    fotoPerfil: fotoPerfilBase64,
    activa: true,
    actualizadoEn: serverTimestamp()
  });

  await updateDoc(doc(db, "usuarios", usuarioActual.uid), { "roles.vendedor": true });
  nota.textContent = "✓ ¡Tu tienda ya está en línea en Tianguis!";
  nota.style.display = "block";
  setTimeout(() => { nota.style.display = "none"; mostrarVista("principal"); }, 1500);
};

// ============================================
// RECORTE DE IMÁGENES (BASE64 LIGERO)
// ============================================
function abrirRecorte({ archivo, ancho, alto, circular, alCompletar }) {
  const modal = document.getElementById("modal-recorte");
  const visor = document.getElementById("recorte-visor");
  const img = document.getElementById("recorte-imagen");
  const zoomInput = document.getElementById("recorte-zoom");

  const anchoVisor = Math.min(320, ancho);
  const altoVisor = anchoVisor * (alto / ancho);
  visor.style.width = `${anchoVisor}px`;
  visor.style.height = `${altoVisor}px`;
  visor.classList.toggle("recorte-circular", !!circular);

  const url = URL.createObjectURL(archivo);
  let escalaBase = 1, zoom = 1, offsetX = 0, offsetY = 0, arrastrando = false, inicioX = 0, inicioY = 0;

  const aplicar = () => {
    const e = escalaBase * zoom;
    img.style.width = `${img.naturalWidth * e}px`;
    img.style.height = `${img.naturalHeight * e}px`;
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
  window.addEventListener("pointermove", mover);
  window.addEventListener("pointerup", soltar);
  modal.style.display = "flex";

  const limpiar = () => {
    modal.style.display = "none";
    URL.revokeObjectURL(url);
    window.removeEventListener("pointermove", mover);
    window.removeEventListener("pointerup", soltar);
  };

  document.getElementById("btn-recorte-cancelar").onclick = limpiar;
  document.getElementById("btn-recorte-confirmar").onclick = () => {
    const e = escalaBase * zoom;
    const canvas = document.createElement("canvas");
    canvas.width = ancho; canvas.height = alto;
    canvas.getContext("2d").drawImage(img, -offsetX / e, -offsetY / e, anchoVisor / e, altoVisor / e, 0, 0, ancho, alto);
    alCompletar(canvas.toDataURL("image/jpeg", 0.75));
    limpiar();
  };
}

document.getElementById("input-portada").onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  abrirRecorte({
    archivo: f, ancho: 720, alto: 150, circular: false,
    alCompletar: (b64) => { fotoPortadaBase64 = b64; document.getElementById("portada-upload").style.backgroundImage = `url(${b64})`; }
  });
};

document.getElementById("input-avatar").onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  abrirRecorte({
    archivo: f, ancho: 300, alto: 300, circular: true,
    alCompletar: (b64) => { fotoPerfilBase64 = b64; document.getElementById("avatar-upload").style.backgroundImage = `url(${b64})`; }
  });
};

// ============================================
// EVENTOS DE INTERFAZ Y MENÚ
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
document.getElementById("menu-btn-vendedor").onclick = () => { cerrarMenu(); abrirVistaVendedor(); };
document.getElementById("btn-ir-a-vendedor").onclick = abrirVistaVendedor;
document.getElementById("menu-btn-favoritos").onclick = () => {
  cerrarMenu();
  if (!usuarioActual) { mostrarVista("cuenta"); return; }
  soloFavoritos = true;
  mostrarVista("principal");
  cambiarVistaListaMapa("lista");
  dibujarTiendas();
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
