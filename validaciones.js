// Lista base de palabras bloqueadas (puedes agregar más cuando quieras)
const PALABRAS_PROHIBIDAS = [
  "puto", "puta", "pendejo", "pendeja", "verga", "chinga", "chingar", "chingada",
  "cabron", "culero", "culera", "maricon", "joto", "mierda", "pito", "panocha",
  "zorra", "perra", "estupido", "idiota", "imbecil", "naco", "bastardo",
  "mamada", "coger", "cojer", "pinche", "huevon", "nalga", "cuca", "pene", "vagina"
];

function normalizarTexto(str) {
  return (str || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/4/g, "a").replace(/3/g, "e").replace(/1/g, "i").replace(/0/g, "o").replace(/5/g, "s");
}

export function contieneOfensa(texto) {
  const limpio = normalizarTexto(texto);
  return PALABRAS_PROHIBIDAS.some(p => limpio.includes(p));
}

// Solo letras (con acentos y ñ). Permite espacios si es nombre de persona/tienda.
export function validarNombreSoloLetras(texto, permitirEspacios = false) {
  const t = (texto || "").trim();
  if (t.length < 3) return "Debe tener al menos 3 letras.";
  const regex = permitirEspacios ? /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/ : /^[a-zA-ZáéíóúÁÉÍÓÚñÑ]+$/;
  if (!regex.test(t)) {
    return permitirEspacios
      ? "Solo se permiten letras (sin números ni símbolos)."
      : "Solo se permiten letras (sin espacios, números ni símbolos).";
  }
  if (contieneOfensa(t)) return "Ese nombre contiene palabras no permitidas.";
  return null; // válido
}

// Solo números (10 dígitos)
export function validarTelefonoMX(texto) {
  const limpio = (texto || "").trim();
  if (!/^\d{10}$/.test(limpio)) return "El teléfono debe tener exactamente 10 números (sin letras ni espacios).";
  return null;
}

// Bloquea caracteres inválidos en tiempo real mientras escriben
export function aplicarFiltrosEnVivo({ soloLetrasIds = [], soloNumerosIds = [] }) {
  soloLetrasIds.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", () => {
      el.value = el.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, "");
    });
  });

  soloNumerosIds.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.setAttribute("inputmode", "numeric");
    el.setAttribute("maxlength", "10");
    el.addEventListener("input", () => {
      el.value = el.value.replace(/\D/g, "").slice(0, 10);
    });
  });
}
