import { GROUPS, ORIGINS, validateField } from "./model.js";

function element(tag, className, label) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (label !== undefined) node.textContent = label;
  return node;
}

function option(value, label = value) {
  const item = element("option", "", label);
  item.value = value;
  return item;
}

function inputValue(field, input) {
  const raw = input.value.trim();
  if (!raw) return null;
  if (field.type !== "number") return raw;
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(raw))
    return NaN;
  return Number(raw.replace(",", "."));
}

function createField(field, currentCase) {
  const row = element("div", "mt-editor-row");
  const cell = element("div", "mt-editor-cell");
  const label = element("label", "mt-editor-label", field.label);
  const id = "mt-field-" + field.key;
  label.htmlFor = id;
  const control = element("div", "mt-editor-control");
  let input;

  if (field.type === "select") {
    input = element("select", "mt-editor-input");
    input.append(
      option("", "Sin definir"),
      ...field.options.map((value) => option(value)),
    );
  } else {
    input = element("input", "mt-editor-input");
    input.type = "text";
    input.autocomplete = "off";
    if (field.type === "number") {
      input.inputMode = field.integer ? "numeric" : "decimal";
      input.spellcheck = false;
    }
  }
  input.id = id;
  input.value = currentCase.values[field.key] ?? "";
  control.append(input);
  if (field.unit) {
    const unit = element("span", "mt-editor-unit", field.unit);
    unit.id = id + "-unit";
    input.setAttribute("aria-describedby", unit.id);
    control.append(unit);
  }
  const error = element("span", "mt-editor-error");
  error.id = id + "-error";
  error.hidden = true;
  cell.append(label, control, error);
  row.append(cell);

  let origin = null;
  if (field.key !== "name") {
    const originCell = element("div", "mt-editor-cell");
    const originLabel = element(
      "label",
      "mt-editor-label mt-editor-origin-label",
      "Procedencia",
    );
    origin = element("select", "mt-editor-input mt-editor-origin");
    origin.id = id + "-origen";
    originLabel.htmlFor = origin.id;
    origin.setAttribute(
      "aria-label",
      "Procedencia de " + field.label.toLocaleLowerCase("es-CL"),
    );
    origin.append(
      option("", "Sin registrar"),
      ...ORIGINS.map((value) => option(value)),
    );
    origin.value = currentCase.origins[field.key] ?? "";
    origin.disabled = input.value.trim() === "";
    originCell.append(originLabel, origin);
    row.append(originCell);
  } else {
    row.classList.add("mt-editor-row-wide");
  }

  function showError(message) {
    error.textContent = message;
    error.hidden = !message;
    input.setAttribute("aria-invalid", String(Boolean(message)));
    const ids = [field.unit && id + "-unit", message && error.id].filter(
      Boolean,
    );
    if (ids.length) input.setAttribute("aria-describedby", ids.join(" "));
    else input.removeAttribute("aria-describedby");
  }

  input.addEventListener("input", () => {
    showError("");
    if (origin) origin.disabled = input.value.trim() === "";
  });

  return { row, field, input, origin, showError };
}

export function openEditor(groupId, currentCase, onSave) {
  const group = GROUPS[groupId];
  const dialog = document.getElementById("editor");
  if (!group || !dialog || dialog.open) return;

  const form = element("form", "mt-editor-form");
  form.noValidate = true;
  const header = element("div", "mt-editor-header");
  const heading = element("h2", "mt-editor-title", group.title);
  heading.id = "mt-editor-title";
  const close = element("button", "mt-editor-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Cerrar editor");
  close.addEventListener("click", () => dialog.close());
  header.append(heading, close);

  const body = element("div", "mt-editor-body");
  const hint = element(
    "p",
    "mt-editor-help",
    "Puedes dejar campos pendientes y completarlos después.",
  );
  const entries = group.fields.map((field) => createField(field, currentCase));
  body.append(hint, ...entries.map((entry) => entry.row));

  const footer = element("div", "mt-editor-footer");
  const cancel = element("button", "mt-editor-cancel", "Cancelar");
  cancel.type = "button";
  cancel.addEventListener("click", () => dialog.close());
  const save = element("button", "mt-editor-save", "Guardar cambios");
  save.type = "submit";
  footer.append(cancel, save);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const updated = {
      ...currentCase,
      values: { ...currentCase.values },
      origins: { ...currentCase.origins },
    };
    let firstInvalid;
    for (const { field, input, origin, showError } of entries) {
      const value = inputValue(field, input);
      const message = Number.isNaN(value)
        ? "Ingresa un número sin separadores de miles."
        : validateField(field, value);
      showError(message);
      if (message) {
        firstInvalid ??= input;
        continue;
      }
      updated.values[field.key] = value;
      if (value === null) updated.origins[field.key] = "";
      else if (origin) updated.origins[field.key] = origin.value;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    dialog.close();
    onSave(updated);
  });

  form.append(header, body, footer);
  dialog.setAttribute("aria-labelledby", heading.id);
  dialog.replaceChildren(form);
  dialog.showModal();
  entries[0]?.input.focus({ preventScroll: true });
}
