// Los casos incompletos se pueden guardar. La ausencia de un dato se conserva como null.
export const ORIGINS = [
  "Medido",
  "Informado por tercero",
  "Interpretado",
  "Calculado",
  "Criterio del proyectista",
  "Ejemplo sintético",
];

export const GROUPS = {
  project: {
    title: "Datos del proyecto",
    fields: [
      {
        key: "name",
        label: "Nombre del proyecto",
        type: "text",
        maxLength: 120,
      },
      {
        key: "installation",
        label: "Tipo de instalación",
        type: "select",
        options: [
          "Subestación exterior de CA",
          "Subestación interior de CA",
          "Otra instalación",
        ],
        required: true,
      },
      {
        key: "frequency",
        label: "Frecuencia",
        unit: "Hz",
        type: "select",
        options: ["50", "60", "Otra"],
        required: true,
      },
    ],
  },
  geometry: {
    title: "Geometría de la malla",
    fields: [
      {
        key: "length",
        label: "Largo",
        unit: "m",
        type: "number",
        min: 0,
        exclusiveMin: true,
        required: true,
      },
      {
        key: "width",
        label: "Ancho",
        unit: "m",
        type: "number",
        min: 0,
        exclusiveMin: true,
        required: true,
      },
      {
        key: "nx",
        label: "Conductores en el eje X",
        unit: "ud.",
        type: "number",
        min: 2,
        integer: true,
        max: 1000,
        required: true,
      },
      {
        key: "ny",
        label: "Conductores en el eje Y",
        unit: "ud.",
        type: "number",
        min: 2,
        integer: true,
        max: 1000,
        required: true,
      },
      {
        key: "depth",
        label: "Profundidad de enterramiento",
        unit: "m",
        type: "number",
        min: 0,
        exclusiveMin: true,
        required: true,
      },
      {
        key: "rodCount",
        label: "Varillas verticales",
        unit: "ud.",
        type: "number",
        min: 0,
        max: 1000,
        integer: true,
        required: true,
      },
    ],
  },
  soil: {
    title: "Modelo de suelo",
    fields: [
      {
        key: "soilModel",
        label: "Modelo de suelo",
        type: "select",
        options: ["Uniforme", "Estratificado", "Sin determinar"],
        required: true,
      },
      {
        key: "resistivity",
        label: "Resistividad del suelo",
        unit: "Ω·m",
        type: "number",
        min: 0,
        exclusiveMin: true,
        required: true,
      },
    ],
  },
  fault: {
    title: "Condiciones de falla",
    fields: [
      {
        key: "faultCurrent",
        label: "Corriente de falla",
        unit: "kA",
        type: "number",
        min: 0,
        exclusiveMin: true,
        required: true,
      },
      {
        key: "faultTime",
        label: "Duración de la falla",
        unit: "s",
        type: "number",
        min: 0,
        exclusiveMin: true,
        required: true,
      },
    ],
  },
  conductor: {
    title: "Conductor",
    fields: [
      {
        key: "material",
        label: "Material",
        type: "select",
        options: [
          "Cobre desnudo",
          "Cobre estañado",
          "Acero cobreado",
          "Acero galvanizado",
          "Otro",
        ],
        required: true,
      },
      {
        key: "section",
        label: "Sección del conductor",
        unit: "mm²",
        type: "number",
        min: 0,
        exclusiveMin: true,
        required: true,
      },
    ],
  },
};

const FIELDS = Object.values(GROUPS).flatMap((group) => group.fields);
const FIELD_KEYS = FIELDS.map((field) => field.key);
const TOP_LEVEL_KEYS = ["version", "example", "values", "origins"];
export const MAX_FILE_BYTES = 128 * 1024;

export function createEmpty() {
  return {
    version: 1,
    example: false,
    values: Object.fromEntries(FIELD_KEYS.map((key) => [key, null])),
    origins: Object.fromEntries(FIELD_KEYS.map((key) => [key, ""])),
  };
}

export function createExample() {
  return {
    version: 1,
    example: true,
    values: {
      name: "Subestación Norte",
      installation: "Subestación exterior de CA",
      frequency: "50",
      length: 60,
      width: 40,
      nx: 7,
      ny: 5,
      depth: 0.6,
      rodCount: 4,
      soilModel: "Uniforme",
      resistivity: 100,
      faultCurrent: 10,
      faultTime: 0.5,
      material: "Cobre desnudo",
      section: 70,
    },
    origins: Object.fromEntries(
      FIELD_KEYS.map((key) => [key, "Ejemplo sintético"]),
    ),
  };
}

export function validateField(field, value) {
  if (value === null) return "";
  if (field.type === "number") {
    if (!Number.isFinite(value)) return "Introduce un número finito.";
    if (field.integer && !Number.isSafeInteger(value))
      return "Introduce un número entero.";
    if (field.exclusiveMin && value <= field.min)
      return "El valor debe ser mayor que " + field.min + ".";
    if (value < field.min) return "El valor mínimo es " + field.min + ".";
    if (value > field.max)
      return "El prototipo admite hasta " + field.max + ".";
    return "";
  }
  if (field.type === "select")
    return field.options.includes(value)
      ? ""
      : "Selecciona una opción de la lista.";
  if (typeof value !== "string" || !value.trim())
    return "Introduce un texto o deja el campo vacío.";
  if (value.length > field.maxLength)
    return "Usa hasta " + field.maxLength + " caracteres.";
  if (/[\u0000-\u001f\u007f]/u.test(value))
    return "El texto contiene caracteres de control.";
  return "";
}

function hasExactKeys(object, keys) {
  return (
    object !== null &&
    typeof object === "object" &&
    !Array.isArray(object) &&
    Object.keys(object).length === keys.length &&
    keys.every((key) => Object.hasOwn(object, key))
  );
}

function validateCase(data) {
  if (!hasExactKeys(data, TOP_LEVEL_KEYS))
    throw new Error(
      "El archivo no tiene la estructura de un caso MallaTierra.",
    );
  if (data.version !== 1)
    throw new Error(
      "La versión del archivo no es compatible con este prototipo.",
    );
  if (typeof data.example !== "boolean")
    throw new Error("El indicador de caso sintético no es válido.");
  if (
    !hasExactKeys(data.values, FIELD_KEYS) ||
    !hasExactKeys(data.origins, FIELD_KEYS)
  ) {
    throw new Error(
      "El catálogo de datos o procedencias del archivo es incorrecto.",
    );
  }
  for (const field of FIELDS) {
    const value = data.values[field.key];
    const error = validateField(field, value);
    if (error) throw new Error(field.label + ". " + error);
    const origin = data.origins[field.key];
    if (origin !== "" && !ORIGINS.includes(origin))
      throw new Error("Procedencia desconocida en " + field.label + ".");
    if (value === null && origin !== "")
      throw new Error("Hay una procedencia sin valor en " + field.label + ".");
  }
  return data;
}

export function serializeCase(data) {
  return JSON.stringify(validateCase(data), null, 2) + "\n";
}

export function parseCase(text) {
  if (typeof text !== "string") throw new Error("Selecciona un archivo JSON.");
  if (
    text.length > MAX_FILE_BYTES ||
    new TextEncoder().encode(text).length > MAX_FILE_BYTES
  ) {
    throw new Error("El archivo supera el límite de 128 KiB.");
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("El archivo contiene JSON no válido.");
  }
  return validateCase(data);
}
