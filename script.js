import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://huqzzrixeptzklistmzx.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_5QFimn1GE4VASmqD1_cxog_w1F-wNNv";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const que = document.getElementById("que");
const distrito = document.getElementById("distrito");
const tarjetas = document.getElementById("tarjetas");
const conteo = document.getElementById("conteo");
const mensaje = document.getElementById("msgPostulacion");

const UBICACION_GPS = "Mi ubicación actual";

// Estado en memoria para calcular promedios sin repetir consultas de más
let cacheTecnicos = [];
let cacheResenas = [];

/* =========================================================
   Datos en Supabase
   ========================================================= */
async function leerTecnicos() {
  const { data, error } = await supabase
    .from("tecnicos")
    .select("id,nombre,oficio,distrito,experiencia,tarifa,telefono,correo,descripcion")
    .order("id", { ascending: false });

  if (error) {
    console.error("Error al leer técnicos:", error);
    return [];
  }
  cacheTecnicos = data || [];
  return cacheTecnicos;
}

async function insertarTecnico(nuevo) {
  const { error } = await supabase.from("tecnicos").insert([nuevo]);
  if (error) {
    console.error("Error al guardar técnico:", error);
    alert("No se pudo guardar la postulación en Supabase.");
    return false;
  }
  return true;
}

async function leerResenas() {
  const { data, error } = await supabase
    .from("resenas")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    console.error("Error al leer reseñas:", error);
    return [];
  }
  cacheResenas = data || [];
  return cacheResenas;
}

async function insertarResena(nueva) {
  const { error } = await supabase.from("resenas").insert([nueva]);
  if (error) {
    console.error("Error al guardar reseña:", error);
    alert("No se pudo guardar la reseña en Supabase.");
    return false;
  }
  return true;
}

// Quita tildes y mayúsculas para comparar ("Albañil" = "albanil")
const limpiar = (t) =>
  String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto; // textContent evita código malicioso
  return el;
}

// Carrusel de imágenes
const pista = document.querySelector(".pista");
const total = pista.children.length;
let actual = 0;
let reloj;

function mostrar(n) {
  actual = (n + total) % total;
  pista.style.transform = `translateX(-${actual * 100}%)`;
  clearInterval(reloj);
  reloj = setInterval(() => mostrar(actual + 1), 4000); // cambia cada 4 segundos
}

document.querySelector(".ant").onclick = () => mostrar(actual - 1);
document.querySelector(".sig").onclick = () => mostrar(actual + 1);
mostrar(0);

/* =========================================================
   Mostrar técnicos (con filtros opcionales)
   ========================================================= */
function promedioDe(nombre) {
  const rs = cacheResenas.filter((r) => r.tecnico === nombre);
  if (!rs.length) return null;
  return {
    prom: rs.reduce((s, r) => s + Number(r.estrellas), 0) / rs.length,
    n: rs.length,
  };
}

async function mostrarTecnicos(filtroQue = "", filtroDistrito = "") {
  await leerResenas();
  const todos = await leerTecnicos();

  const q = limpiar(filtroQue);
  const d = limpiar(filtroDistrito);

  const lista = todos.filter(
    (t) =>
      (!q || limpiar(`${t.oficio} ${t.nombre} ${t.descripcion}`).includes(q)) &&
      (!d || limpiar(t.distrito).includes(d))
  );

  tarjetas.replaceChildren();

  if (lista.length === 0) {
    conteo.textContent =
      q || d
        ? "No encontramos técnicos con esa búsqueda."
        : "Aún no hay técnicos registrados. ¡Sé el primero en postular!";
    return;
  }

  conteo.textContent = `${lista.length} técnico(s) encontrado(s)`;

  lista.forEach((t) => {
    const tarjeta = crear("article", "tarjeta");

    const cabecera = crear("div", "tarjeta-cab");
    cabecera.append(crear("span", "avatar", t.nombre.charAt(0).toUpperCase()));
    const info = crear("div");
    info.append(crear("h3", "", t.nombre), crear("span", "etiqueta", t.oficio));
    cabecera.append(info);

    const exp = Number(t.experiencia);
    const anios = exp === 1 ? "año" : "años";
    const dato = crear(
      "p",
      "tarjeta-dato",
      `${t.distrito} · ${exp} ${anios} de experiencia`
    );

    const rt = promedioDe(t.nombre);
    const rating = crear(
      "p",
      "tarjeta-rating",
      rt ? `★ ${rt.prom.toFixed(1)} (${rt.n} reseña${rt.n > 1 ? "s" : ""})` : "Sin reseñas todavía"
    );

    const tarifa = t.tarifa
      ? crear("p", "tarjeta-dato", `Tarifa desde S/ ${t.tarifa}`)
      : null;

    const descripcion = crear("p", "tarjeta-desc", t.descripcion);

    const wsp = crear("a", "tarjeta-wsp", "Contactar por WhatsApp");
    wsp.href = "https://wa.me/51" + String(t.telefono).replace(/\D/g, "");
    wsp.target = "_blank";
    wsp.rel = "noopener noreferrer";

    const acciones = crear("div", "tarjeta-acciones");
    acciones.append(wsp);

    // Botón de Gmail (abre la ventana de redactar con el mensaje listo)
    if (t.correo) {
      const gmail = crear("a", "tarjeta-gmail", "Contactar por Gmail");
      const asunto = `Necesito un ${t.oficio} - ChambaSegura Perú`;
      const cuerpo = `Hola ${t.nombre}, vi tu perfil en ChambaSegura Perú y necesito tu servicio.`;
      gmail.href =
        "https://mail.google.com/mail/?view=cm&fs=1" +
        `&to=${encodeURIComponent(t.correo)}` +
        `&su=${encodeURIComponent(asunto)}` +
        `&body=${encodeURIComponent(cuerpo)}`;
      gmail.target = "_blank";
      gmail.rel = "noopener noreferrer";
      acciones.append(gmail);
    }

    tarjeta.append(cabecera, dato, ...(tarifa ? [tarifa] : []), rating, descripcion, acciones);
    tarjetas.append(tarjeta);
  });
}

// Solo números: borra cualquier letra o símbolo al escribir o pegar
document.querySelectorAll("[data-solo-numeros]").forEach((campo) => {
  campo.addEventListener("input", () => {
    campo.value = campo.value.replace(/\D/g, "");
  });
});

// Mayúsculas al escribir (sin mover el cursor)
document.querySelectorAll("[data-mayusculas]").forEach((campo) => {
  campo.addEventListener("input", () => {
    const inicio = campo.selectionStart;
    const fin = campo.selectionEnd;
    campo.value = campo.value.toUpperCase();
    campo.setSelectionRange(inicio, fin);
  });
});

/* =========================================================
   Postular (formulario de "Para técnico")
   ========================================================= */
const formulario = document.getElementById("formPostular");

formulario.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Si un campo tiene solo espacios, no deja pasar
  for (const nombreCampo of ["nombre", "distrito", "descripcion", "correo"]) {
    const campo = formulario.elements[nombreCampo];
    if (!campo.value.trim()) {
      campo.value = "";
      campo.setCustomValidity("Completa este campo.");
      campo.reportValidity();
      return;
    }
  }

  const datos = Object.fromEntries(new FormData(formulario));

  const nuevo = {
    nombre: datos.nombre.trim(),
    oficio: datos.oficio,
    distrito: datos.distrito.trim(),
    experiencia: Number(datos.experiencia) || 0,
    tarifa: datos.tarifa ? Number(datos.tarifa) : null,
    dni: datos.dni ? datos.dni.trim() : "",
    telefono: datos.telefono.trim(),
    correo: datos.correo.trim(),
    descripcion: datos.descripcion.trim(),
  };

  const ok = await insertarTecnico(nuevo);
  if (!ok) return;

  formulario.reset();
  mensaje.hidden = false;
  await mostrarTecnicos();
  await llenarTecnicos();
});

// Oculta el aviso de éxito cuando la persona vuelve a escribir
formulario.addEventListener("input", (e) => {
  e.target.setCustomValidity("");
  mensaje.hidden = true;
});

/* =========================================================
   Buscador y oficios (sección Servicios)
   ========================================================= */
// Clic en un oficio: lo pone en el buscador
document.getElementById("chips").addEventListener("click", (e) => {
  if (e.target.classList.contains("chip")) {
    que.value = e.target.textContent;
    que.focus();
  }
});

// Buscar: filtra los técnicos y baja a la lista
document.getElementById("buscador").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!que.value.trim()) {
    que.value = "";
    que.focus();
    return;
  }
  const zona = distrito.value === UBICACION_GPS ? "" : distrito.value;
  await mostrarTecnicos(que.value, zona);
  document.getElementById("tecnicos").scrollIntoView({ behavior: "smooth" });
});

// Botón de ubicación (GPS): convierte las coordenadas a distrito
document.getElementById("gps").addEventListener("click", () => {
  if (!navigator.geolocation) {
    alert("Tu navegador no permite usar la ubicación.");
    return;
  }
  distrito.value = "Buscando ubicación...";
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      distrito.value = UBICACION_GPS;
      try {
        const { latitude, longitude } = pos.coords;
        const r = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&zoom=14&lat=${latitude}&lon=${longitude}`
        );
        const a = (await r.json()).address || {};
        distrito.value = a.suburb || a.city_district || a.town || a.city || UBICACION_GPS;
      } catch {
        /* si falla, queda "Mi ubicación actual" */
      }
    },
    () => {
      distrito.value = "";
      alert("No pudimos obtener tu ubicación.");
    }
  );
});


/* =========================================================
   Reseñas
   ========================================================= */
const formResena = document.getElementById("formResena");
const selectTecnico = document.getElementById("tecnicoResena");
const listaResenas = document.getElementById("listaResenas");
const resumenResenas = document.getElementById("resumenResenas");
const msgResena = document.getElementById("msgResena");


const estrellasTexto = (n) => "★".repeat(n) + "☆".repeat(5 - n);

// Llena la lista de técnicos con los que se han registrado
async function llenarTecnicos() {
  const actual = selectTecnico.value;
  const tecnicos = await leerTecnicos();

  selectTecnico.replaceChildren(
    new Option(tecnicos.length ? "Elige un técnico" : "Aún no hay técnicos registrados", "")
  );
  tecnicos.forEach((t) => {
    selectTecnico.append(new Option(`${t.nombre} · ${t.oficio}`, t.nombre));
  });

  if ([...selectTecnico.options].some((o) => o.value === actual)) {
    selectTecnico.value = actual;
  }
}

// Muestra el promedio y la lista de reseñas
async function mostrarResenas() {
  const lista = await leerResenas();
  listaResenas.replaceChildren();

  if (lista.length === 0) {
    resumenResenas.textContent = "Aún no hay reseñas. ¡Sé el primero en opinar!";
    return;
  }

  const promedio =
    lista.reduce((suma, r) => suma + Number(r.estrellas), 0) / lista.length;
  resumenResenas.textContent = `${promedio.toFixed(1)} de 5 · ${lista.length} reseña(s)`;

  lista.forEach((r) => {
    const tarjeta = crear("article", "resena");

    const cabecera = crear("div", "resena-cab");
    const estrellas = crear("span", "resena-estrellas", estrellasTexto(Number(r.estrellas)));
    estrellas.setAttribute("aria-label", `${r.estrellas} de 5 estrellas`);
    cabecera.append(estrellas, crear("span", "resena-fecha", r.fecha));

    tarjeta.append(
      cabecera,
      crear("p", "resena-texto", r.comentario),
      crear("p", "resena-autor", `${r.autor} sobre ${r.tecnico}`)
    );
    listaResenas.append(tarjeta);
  });
}

formResena.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Si un campo tiene solo espacios, no deja pasar
  for (const nombreCampo of ["autor", "comentario"]) {
    const campo = formResena.elements[nombreCampo];
    if (!campo.value.trim()) {
      campo.value = "";
      campo.setCustomValidity("Completa este campo.");
      campo.reportValidity();
      return;
    }
  }

  const datos = Object.fromEntries(new FormData(formResena));

  const nueva = {
    autor: datos.autor.trim(),
    tecnico: datos.tecnico,
    estrellas: Number(datos.estrellas),
    comentario: datos.comentario.trim(),
    fecha: new Date().toLocaleDateString("es-PE"),
  };

  const ok = await insertarResena(nueva);
  if (!ok) return;

  formResena.reset();
  msgResena.hidden = false;
  await mostrarResenas();
  await mostrarTecnicos();
});

// Quita avisos al volver a escribir
formResena.addEventListener("input", (e) => {
  e.target.setCustomValidity("");
  msgResena.hidden = true;
});

// Actualiza la lista de técnicos cada vez que se abre el selector
selectTecnico.addEventListener("focus", llenarTecnicos);

await llenarTecnicos();
await mostrarResenas();
await mostrarTecnicos();
