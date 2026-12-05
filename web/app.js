import {
  createEmpty,
  createExample,
  GROUPS,
  MAX_FILE_BYTES,
  parseCase,
  serializeCase,
} from "./model.js";
import { drawGrid } from "./diagram.js";
import { openEditor } from "./editor.js";
import { icon } from "./icons.js";

const $ = (selector) => document.querySelector(selector);
const main = $("#content");
const routes = {
  resumen: [
    "Vista general",
    "Diseño y documentación de la malla de puesta a tierra.",
  ],
  datos: [
    "Datos del caso",
    "Antecedentes del proyecto, unidades y procedencia de cada dato.",
  ],
  geometria: [
    "Geometría",
    "Explora las dimensiones y la disposición de los conductores.",
  ],
  verificaciones: [
    "Verificaciones",
    "Estado de los antecedentes y de las verificaciones eléctricas.",
  ],
  referencias: [
    "Referencias",
    "Documentación técnica y decisiones de alcance de MallaTierra.",
  ],
};
const groupIcons = {
  project: "folder",
  geometry: "grid",
  soil: "layers",
  fault: "bolt",
  conductor: "cable",
};
const fields = Object.values(GROUPS).flatMap((group) => group.fields);
const formatNumber = new Intl.NumberFormat("es-CL", {
  maximumSignificantDigits: 10,
});
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
const valueLabel = (val) =>
  val === null
    ? "Pendiente"
    : typeof val === "number"
      ? formatNumber.format(val)
      : val;
let current = createExample();
let dirty = false;
let view = "iso";
let zoom = 1;
let dimensions = true;
let rods = true;
let observer;
let pendingReplacement = null;
let toastTimer;
let currentRoute;

function note(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 6500);
}

function datum(key, unit = "") {
  const value = current.values[key];
  if (value === null) return "Pendiente";
  return escape(valueLabel(value)) + (unit ? " " + unit : "");
}

function projectName() {
  return current.values.name || "Proyecto sin nombre";
}

function redraw() {
  const canvas = $("#grid-canvas");
  if (canvas)
    drawGrid(canvas, {
      ...current.values,
      view,
      zoom,
      showDimensions: dimensions,
      showRods: rods,
    });
}

function drawingPanel() {
  const v = current.values;
  const defined = Number.isFinite(v.length) && Number.isFinite(v.width);
  const instruction = defined
    ? ""
    : '<div class="drawing-empty">Introduce el largo y el ancho en la ficha de geometría para ver el modelo.</div>';
  return (
    '<section class="panel drawing-panel"><div class="panel-head">' +
    icon("cube") +
    "<h2>Modelo de la malla</h2>" +
    '<label class="view-select"><select id="view-select" aria-label="Vista del modelo"><option value="iso" ' +
    (view === "iso" ? "selected" : "") +
    '>Isométrica</option><option value="plan" ' +
    (view === "plan" ? "selected" : "") +
    ">En planta</option></select>" +
    icon("chevron") +
    "</label></div>" +
    '<div class="drawing"><canvas id="grid-canvas" role="img" aria-label="' +
    escape(
      defined
        ? "Esquema de malla de " +
            valueLabel(v.length) +
            " por " +
            valueLabel(v.width) +
            " metros. Dimensiones y cantidades en la ficha de geometría."
        : "Malla sin dimensiones",
    ) +
    '"></canvas>' +
    instruction +
    '<div class="axes" data-view="' +
    view +
    '" aria-hidden="true"><svg viewBox="0 0 56 47"><g fill="none" stroke-width="1.35"><path class="axis-z" stroke="#69889a" d="M19 29V9"/><path class="axis-x" stroke="#ae7355" d="m19 29 23-8"/><path class="axis-y" stroke="#508367" d="m19 29 13 8"/></g><g font-size="8.5" font-family="monospace"><text class="axis-z" x="16" y="7" fill="#56778a">Z</text><text class="axis-x-label" x="44" y="21" fill="#9c6144">X</text><text class="axis-y-label" x="33" y="42" fill="#416b55">Y</text></g></svg></div></div>' +
    '<div class="drawing-bar"><div class="legend"><span><b class="swatch line-copper"></b>Conductor</span><span><b class="swatch rod-green"></b>Electrodo</span></div>' +
    '<div class="zoom-controls" role="group" aria-label="Escala del esquema"><button id="zoom-out" aria-label="Reducir zoom" title="Reducir zoom">' +
    icon("minus") +
    '</button><output id="zoom-label" aria-label="Zoom">' +
    Math.round(zoom * 100) +
    "%</output>" +
    '<button id="zoom-in" aria-label="Aumentar zoom" title="Aumentar zoom">' +
    icon("plus") +
    '</button><button id="fit" class="fit" aria-label="Ajustar a la vista" title="Ajustar a la vista">' +
    icon("fit") +
    "</button></div></div></section>"
  );
}

function geometryPanel() {
  const v = current.values;
  const pair =
    v.nx === null || v.ny === null
      ? "Pendiente"
      : datum("nx") + " × " + datum("ny");
  const rows = [
    ["Largo", datum("length", "m")],
    ["Ancho", datum("width", "m")],
    ["Conductores X × Y", pair],
    ["Profundidad", datum("depth", "m")],
    ["Electrodos", datum("rodCount", "ud.")],
  ];
  return (
    '<section class="panel geometry-panel"><div class="geometry-head">' +
    icon("ruler") +
    '<h2>Ficha de geometría</h2></div><div class="geometry-body"><div class="geometry-badge">Malla rectangular</div><dl>' +
    rows
      .map(
        ([label, val]) =>
          "<div><dt>" + label + "</dt><dd>" + val + "</dd></div>",
      )
      .join("") +
    '</dl><button class="button edit-geometry" data-edit="geometry">' +
    icon("pencil") +
    "Editar geometría</button></div></section>"
  );
}

function diagramRow() {
  return (
    '<div class="hero-layout">' + drawingPanel() + geometryPanel() + "</div>"
  );
}

function overview() {
  const cards = [
    [
      "soil",
      "Modelo de suelo",
      "resistivity",
      "Ω·m",
      current.values.soilModel
        ? "Suelo " + escape(current.values.soilModel.toLowerCase())
        : "Modelo pendiente",
    ],
    [
      "fault",
      "Condición de falla",
      "faultCurrent",
      "kA",
      current.values.faultTime === null
        ? "Duración pendiente"
        : "Duración de " + datum("faultTime", "s"),
    ],
    ["conductor", "Conductor", "section", "mm²", datum("material")],
  ];
  return (
    diagramRow() +
    '<div class="section-heading"><h2>Parámetros del caso</h2><a class="text-btn" href="#datos">Ver todos</a></div><div class="metric-grid">' +
    cards
      .map(
        ([group, title, key, unit, caption]) =>
          '<button class="metric" data-edit="' +
          group +
          '" aria-label="Editar ' +
          title.toLowerCase() +
          '"><span class="metric-top"><span class="icon-tile ' +
          group +
          '">' +
          icon(groupIcons[group]) +
          '</span><span class="metric-name">' +
          title +
          '</span><span class="metric-pencil">' +
          icon("pencil") +
          "</span></span>" +
          '<span class="metric-value">' +
          (current.values[key] === null
            ? "—"
            : datum(key) + " <small>" + unit + "</small>") +
          '</span><span class="metric-caption">' +
          caption +
          "</span></button>",
      )
      .join("") +
    '</div><div class="notice">' +
    icon("info") +
    '<div><strong>Verificación eléctrica pendiente</strong><p>Esta etapa permite documentar los datos de entrada del proyecto.</p></div><a class="text-btn" href="#verificaciones">Ver estado</a></div>'
  );
}

function dataPage() {
  return (
    '<div class="details-grid">' +
    Object.entries(GROUPS)
      .map(
        ([group, definition]) =>
          '<section class="details-card"><div class="detail-title"><span>' +
          icon(groupIcons[group]) +
          "<h2>" +
          definition.title +
          '</h2></span><button class="icon-btn" data-edit="' +
          group +
          '" aria-label="Editar ' +
          definition.title.toLowerCase() +
          '">' +
          icon("pencil") +
          "</button></div>" +
          definition.fields
            .map((field) => {
              const value = current.values[field.key];
              const origin =
                current.origins[field.key] ||
                (field.key === "name" ? "" : "Procedencia pendiente");
              return (
                '<div class="detail-row"><span>' +
                field.label +
                "</span><span>" +
                datum(
                  field.key,
                  value !== null && value !== "Otra" ? field.unit : "",
                ) +
                (value !== null && origin
                  ? "<small>" + escape(origin) + "</small>"
                  : "") +
                "</span></div>"
              );
            })
            .join("") +
          "</section>",
      )
      .join("") +
    "</div>"
  );
}

function geometryPage() {
  return (
    diagramRow() +
    '<div class="panel controls-panel"><label><input id="show-dimensions" type="checkbox" ' +
    (dimensions ? "checked" : "") +
    '>Mostrar cotas</label><label><input id="show-rods" type="checkbox" ' +
    (rods ? "checked" : "") +
    ">Mostrar electrodos</label></div>" +
    '<div class="notice">' +
    icon("info") +
    "<div><strong>Esquema de disposición</strong><p>El espesor del corte, la posición perimetral de los electrodos y su longitud son ilustrativos. Las medidas ingresadas se conservan en la ficha.</p></div></div>"
  );
}

function checksPage() {
  const v = current.values;
  const outside =
    v.soilModel === "Estratificado" ||
    v.frequency === "Otra" ||
    (!!v.installation && v.installation !== "Subestación exterior de CA");
  const technical = fields.filter((field) => field.required);
  const missing = technical.filter((field) => v[field.key] === null);
  const untraced = technical.filter(
    (field) => v[field.key] !== null && !current.origins[field.key],
  );
  const message = outside
    ? "El caso incluye un suelo, frecuencia o instalación fuera del alcance inicial."
    : "El alcance inicial considera subestaciones exteriores de CA a 50/60 Hz, mallas regulares y suelo uniforme justificado.";
  const checks = [
    [
      "Resistencia de puesta a tierra",
      "Resistencia de la malla respecto de tierra remota.",
    ],
    [
      "Elevación de potencial de tierra",
      "Potencial de la malla durante la falla.",
    ],
    [
      "Tensiones de paso y contacto",
      "Comparación con los límites aplicables al caso.",
    ],
    [
      "Capacidad térmica del conductor",
      "Comportamiento del conductor durante la falla.",
    ],
  ];
  return (
    '<div class="notice scope">' +
    icon("info") +
    "<div><strong>" +
    (outside ? "Fuera del alcance inicial" : "Alcance del prototipo") +
    "</strong><p>" +
    message +
    "</p></div></div>" +
    '<div class="section-heading"><h2>Antecedentes de entrada</h2><a href="#datos" class="text-btn">Revisar datos</a></div><div class="panel details-card">' +
    "<strong>" +
    (technical.length - missing.length) +
    " de " +
    technical.length +
    ' campos técnicos ingresados</strong><p class="detail-intro">' +
    (missing.length
      ? "Faltan " + missing.map((f) => f.label.toLowerCase()).join(", ") + ". "
      : "") +
    (untraced.length
      ? "Procedencia pendiente en " +
        untraced.map((f) => f.label.toLowerCase()).join(", ") +
        ". "
      : "") +
    (missing.length || untraced.length
      ? "Puedes completar los antecedentes en Datos del caso."
      : "Los campos técnicos tienen una procedencia registrada. La revisión de las fuentes corresponde al proyectista.") +
    "</p></div>" +
    '<div class="section-heading"><h2>Verificaciones eléctricas</h2></div><div class="panel"><table class="check-table"><thead><tr><th>Verificación</th><th>Estado</th><th>Objeto de revisión</th></tr></thead><tbody>' +
    checks
      .map(
        ([name, desc]) =>
          "<tr><td>" +
          name +
          '</td><td><span class="status-badge">' +
          (outside ? "Fuera de alcance" : "No evaluable") +
          "</span></td><td>" +
          desc +
          "</td></tr>",
      )
      .join("") +
    '</tbody></table></div><p class="detail-intro">El motor eléctrico está pendiente de implementación y validación independiente.</p>'
  );
}

function referencesPage() {
  const base =
    "https://github.com/Prowess6117/c-oSPT/blob/29981bdf4ce6b1816e444f9bedab1769907f45f4/";
  const docs = [
    [
      "Alcance inicial",
      "Condiciones de estudio para una malla regular de subestación exterior de CA sobre suelo uniforme justificado.",
      "docs/ETAPA0_ALCANCE_INICIAL.md",
      "Consultar alcance",
    ],
    [
      "Estudio normativo",
      "Estudio documental de IEEE Std 80-2013 con Cor 1-2015, IEEE Std 81-2012 y referencias chilenas RIC y RPTD.",
      "docs/estudios/ESTUDIO_NORMATIVO_IEEE80_IEEE81_RIC06_RPTD06.md",
      "Consultar estudio",
    ],
    [
      "Matriz de trazabilidad",
      "Referencias, hipótesis de aplicación y pruebas pendientes para los procedimientos estudiados.",
      "docs/estudios/ETAPA1_MATRIZ_Y_CRITERIOS_DE_CIERRE.md",
      "Consultar matriz",
    ],
    [
      "Privacidad de los casos",
      "Los datos se mantienen en la memoria de esta pestaña. Exporta una copia JSON para conservarlos al salir. El archivo se guarda sin cifrar.",
      "docs/POLITICA_DATOS.md",
      "Consultar política de datos",
    ],
    [
      "Licencia beta",
      "Condiciones de autorización personal, educativa y comercial del proyecto c-oSPT.",
      "LICENSE.md",
      "Consultar licencia",
    ],
  ];
  return (
    '<div class="ref-grid">' +
    docs
      .map(
        ([title, desc, path, link]) =>
          '<section class="ref-card"><h2>' +
          title +
          "</h2><p>" +
          desc +
          '</p><a href="' +
          base +
          path +
          '" target="_blank" rel="noreferrer">' +
          link +
          "</a></section>",
      )
      .join("") +
    "</div>"
  );
}

function updateZoom(step) {
  if (step !== undefined)
    zoom = step === 0 ? 1 : Math.max(0.5, Math.min(2, zoom + step));
  $("#zoom-label").textContent = Math.round(zoom * 100) + "%";
  $("#zoom-out").disabled = zoom <= 0.5;
  $("#zoom-in").disabled = zoom >= 2;
  redraw();
}

function attachDrawing() {
  if (!$("#grid-canvas")) return;
  $("#view-select").onchange = (event) => {
    view = event.target.value;
    $(".axes").dataset.view = view;
    redraw();
  };
  $("#zoom-out").onclick = () => updateZoom(-0.25);
  $("#zoom-in").onclick = () => updateZoom(0.25);
  $("#fit").onclick = () => updateZoom(0);
  updateZoom();
  if ($("#show-dimensions")) {
    $("#show-dimensions").onchange = (e) => {
      dimensions = e.target.checked;
      redraw();
    };
    $("#show-rods").onchange = (e) => {
      rods = e.target.checked;
      redraw();
    };
  }
  observer = new ResizeObserver(redraw);
  observer.observe($(".drawing"));
}

function edit(group) {
  openEditor(group, current, (updated) => {
    current = updated;
    dirty = true;
    render();
    note("Cambios aplicados al caso.");
  });
}

function closeSidebar() {
  $("#sidebar").classList.remove("open");
  $("#scrim").hidden = true;
  $("#menu-button").setAttribute("aria-expanded", "false");
}
function closeProjectMenu() {
  $("#project-menu").hidden = true;
  $("#project-toggle").setAttribute("aria-expanded", "false");
}

function render() {
  observer?.disconnect();
  const hash = location.hash.slice(1);
  const page = Object.hasOwn(routes, hash) ? hash : "resumen";
  const changingPage = currentRoute !== undefined && currentRoute !== page;
  currentRoute = page;
  const [title, desc] = routes[page];
  document.title = title + " · MallaTierra";
  $("#project-name").textContent = projectName();
  document.querySelectorAll("[data-page]").forEach((a) => {
    if (a.dataset.page === page) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const badge = current.example
    ? '<span class="badge">' + icon("flask") + "Ejemplo sintético</span>"
    : "";
  main.innerHTML =
    '<div class="page-heading"><div><h1>' +
    title +
    "</h1><p>" +
    desc +
    "</p></div>" +
    badge +
    "</div>" +
    {
      resumen: overview,
      datos: dataPage,
      geometria: geometryPage,
      verificaciones: checksPage,
      referencias: referencesPage,
    }[page]();
  attachDrawing();
  if (changingPage) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function replaceCase(newCase, text, editFirst = false) {
  function apply() {
    current = newCase;
    dirty = false;
    zoom = 1;
    view = "iso";
    dimensions = true;
    rods = true;
    location.hash = "resumen";
    render();
    note(text);
    if (editFirst) edit("project");
  }
  if (dirty) {
    pendingReplacement = apply;
    $("#confirm-dialog").showModal();
  } else apply();
}
$("#replace-case").onclick = () => {
  const action = pendingReplacement;
  pendingReplacement = null;
  $("#confirm-dialog").close();
  action?.();
};
$("#keep-case").onclick = () => $("#confirm-dialog").close();
$("#confirm-dialog").addEventListener("close", () => {
  pendingReplacement = null;
});
main.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-edit]");
  if (trigger) edit(trigger.dataset.edit);
});
document.querySelectorAll("i[data-icon]").forEach((el) => {
  el.innerHTML = icon(el.dataset.icon);
});
$("#menu-button").onclick = () => {
  const opened = $("#sidebar").classList.toggle("open");
  $("#scrim").hidden = !opened;
  $("#menu-button").setAttribute("aria-expanded", String(opened));
};
$("#scrim").onclick = closeSidebar;
$("#sidebar").addEventListener("click", (e) => {
  if (e.target.closest("a")) closeSidebar();
});
$("#project-toggle").onclick = () => {
  const menu = $("#project-menu");
  menu.hidden = !menu.hidden;
  $("#project-toggle").setAttribute("aria-expanded", String(!menu.hidden));
};
$("#project-menu").addEventListener("click", (e) => {
  const action = e.target.closest("[data-action]")?.dataset.action;
  closeProjectMenu();
  if (action === "project") edit("project");
  if (action === "new") replaceCase(createEmpty(), "Caso vacío creado.", true);
  if (action === "sample")
    replaceCase(createExample(), "Ejemplo sintético abierto.");
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".project-switch")) closeProjectMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!$("#project-menu").hidden) {
      closeProjectMenu();
      $("#project-toggle").focus();
    }
    if ($("#sidebar").classList.contains("open")) {
      closeSidebar();
      $("#menu-button").focus();
    }
  }
});
$("#export").onclick = () => {
  try {
    const url = URL.createObjectURL(
      new Blob([serializeCase(current)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "mallatierra-caso.json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    dirty = false;
    note("Archivo JSON preparado para la descarga.");
  } catch (error) {
    note(error.message);
  }
};
$("#import").onclick = () => $("#import-file").click();
$("#import-file").onchange = async (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > MAX_FILE_BYTES)
      throw new Error("El archivo supera el límite de 128 KiB.");
    const loaded = parseCase(await file.text());
    replaceCase(loaded, "Caso importado desde el archivo local.");
  } catch (error) {
    note(error.message);
  }
};
window.addEventListener("hashchange", () => {
  closeSidebar();
  closeProjectMenu();
  render();
});
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
render();
