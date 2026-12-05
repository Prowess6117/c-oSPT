import test from "node:test";
import assert from "node:assert/strict";
import {
  createEmpty,
  createExample,
  GROUPS,
  MAX_FILE_BYTES,
  parseCase,
  serializeCase,
  validateField,
} from "../web/model.js";

test("crear un caso deja en blanco todas las entradas y procedencias", () => {
  const data = createEmpty();
  assert.equal(data.example, false);
  assert.ok(Object.values(data.values).every((value) => value === null));
  assert.ok(Object.values(data.origins).every((origin) => origin === ""));
  assert.deepEqual(parseCase(serializeCase(data)), data);
});

test("la muestra se identifica por caso y por dato, y es independiente de cada edición", () => {
  const a = createExample();
  const b = createExample();
  assert.equal(a.example, true);
  assert.ok(
    Object.values(a.origins).every((value) => value === "Ejemplo sintético"),
  );
  assert.deepEqual(a, parseCase(serializeCase(a)));
  a.values.length = 1;
  assert.equal(b.values.length, 60);
});

test("un borrador conserva cero, los decimales, las procedencias y los datos pendientes", () => {
  const data = createEmpty();
  Object.assign(data.values, { rodCount: 0, depth: 0.425, section: 35 });
  Object.assign(data.origins, {
    depth: "Medido",
    rodCount: "Criterio del proyectista",
  });
  assert.deepEqual(data, parseCase(serializeCase(data)));
});

test("se validan tipos, procedencias, listas, cantidades y dimensiones", () => {
  const edits = [
    (data) => {
      data.values.length = "60";
    },
    (data) => {
      data.values.width = 0;
    },
    (data) => {
      data.values.nx = 1.5;
    },
    (data) => {
      data.values.ny = 1001;
    },
    (data) => {
      data.values.rodCount = -1;
    },
    (data) => {
      data.values.faultTime = false;
    },
    (data) => {
      data.origins.depth = "valor tradicional";
    },
    (data) => {
      data.values.material = {};
    },
    (data) => {
      data.values.frequency = 50;
    },
    (data) => {
      data.values.name = ["Prueba"];
    },
    (data) => {
      data.values.soilModel = "desconocido";
    },
    (data) => {
      data.values.depth = null;
    },
  ];
  for (const edit of edits) {
    const data = createExample();
    edit(data);
    assert.throws(() => parseCase(JSON.stringify(data)));
  }
  const length = GROUPS.geometry.fields.find((field) => field.key === "length");
  for (const value of [NaN, Infinity, -Infinity])
    assert.ok(validateField(length, value));
  assert.equal(validateField(length, null), "");
});

test("rechaza formatos ajenos, versiones futuras, claves inesperadas y archivos sobredimensionados", () => {
  for (const text of [
    "x",
    "null",
    "[]",
    "{}",
    '"texto"',
    " ".repeat(MAX_FILE_BYTES + 1),
    "é".repeat(MAX_FILE_BYTES / 2 + 1),
  ]) {
    assert.throws(() => parseCase(text));
  }
  for (const edit of [
    (data) => {
      data.version = 2;
    },
    (data) => {
      data.example = "sí";
    },
    (data) => {
      delete data.values.resistivity;
    },
    (data) => {
      data.extra = true;
    },
    (data) => {
      data.values.constructor = "otro";
    },
    (data) => {
      data.origins = [];
    },
  ]) {
    const data = createEmpty();
    edit(data);
    assert.throws(() => parseCase(JSON.stringify(data)));
  }
});
