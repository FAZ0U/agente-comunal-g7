/*
 * Agente Comunal - Lógica central.
 * Sin dependencias. Funciona en navegador (window.AgenteCore) y en Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.AgenteCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var LABEL_NOTE =
    "Hecho con IA. Este documento es un borrador preparado con apoyo de inteligencia artificial. " +
    "Debe ser revisado, completado y aprobado por las personas competentes de la Junta antes de su uso oficial.";

  var DISCLAIMER =
    "Este documento es un borrador preparado con apoyo de inteligencia artificial. " +
    "Debe ser revisado, completado y aprobado por las personas competentes de la Junta antes de su uso oficial.";

  var MASTER_PROMPT =
    "Actúa como asistente de gestión documental para una Junta de Acción Comunal de Colombia. " +
    "Ayuda a elaborar borradores de actas, oficios, convocatorias e informes. Responde en español claro. " +
    "Antes de redactar, identifica el tipo de documento y pregunta por la información indispensable que falte. " +
    "No inventes fechas, asistentes, quórum, votaciones, hechos, decisiones, responsables, normas ni cifras. " +
    "Distingue hechos suministrados, propuestas y campos pendientes. Usa la plantilla indicada por el usuario. " +
    "Mantén lenguaje institucional y neutral. No pidas datos personales innecesarios. " +
    "Entrega un borrador editable y una lista de verificación para revisión humana. " +
    "Incluye la etiqueta «Hecho con IA». Nunca afirmes que un documento está aprobado, firmado, certificado o radicado sin evidencia.";

  var PERSONAL_DATA_PATTERNS = [
    {
      type: "correo electrónico",
      plural: "correos electrónicos",
      re: /[\w.+-]+@[\w-]+\.[\w.-]+/g
    },
    {
      type: "teléfono",
      plural: "teléfonos",
      re: /(?:\+?57[\s.-]?)?\b(?:3\d{2}[\s.-]?\d{3}[\s.-]?\d{4}|60[1-8][\s.-]?\d{3}[\s.-]?\d{4})\b/g
    },
    {
      type: "número largo (posible cédula, cuenta o cifra)",
      plural: "números largos (posibles cédulas, cuentas o cifras)",
      re: /\b(?:\d{1,3}(?:\.\d{3}){1,3}|\d{6,10})\b/g
    }
  ];

  function formatDate(value) {
    var raw = String(value || "").trim();
    var parts = raw.split("-");
    if (parts.length !== 3) return raw;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(d.getTime())) return raw;
    return d.toLocaleDateString("es-CO", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function formatTime(value) {
    var raw = String(value || "").trim();
    var m = /^(\d{1,2}):(\d{2})/.exec(raw);
    if (!m) return raw;
    var h = Number(m[1]);
    var minutes = m[2];
    var suffix = h >= 12 ? "p. m." : "a. m.";
    var hh = h % 12 || 12;
    return hh + ":" + minutes + " " + suffix;
  }

  function displayValue(field, value) {
    if (!field) return String(value || "").trim();
    if (field.type === "date") return formatDate(value);
    if (field.type === "time") return formatTime(value);
    return String(value || "").trim();
  }

  function getMissingFields(template, values) {
    if (!template || !Array.isArray(template.fields)) return [];
    var safe = values || {};
    return template.fields
      .filter(function (field) {
        if (field.askIfMissing === false) return false;
        return !String(safe[field.id] || "").trim();
      })
      .map(function (field) {
        return field.label;
      });
  }

  function buildPrompt(template, values) {
    if (!template || !Array.isArray(template.fields)) {
      throw new TypeError("Plantilla inválida");
    }
    var safe = values || {};
    var dataLines = [];
    var missing = [];
    var content = null;

    template.fields.forEach(function (field) {
      var raw = String(safe[field.id] || "").trim();
      var isContent = template.contentField === field.id;

      if (raw) {
        if (isContent) {
          content = { field: field, value: displayValue(field, raw) };
        } else {
          dataLines.push("- " + field.label + ": " + displayValue(field, raw));
        }
      } else if (field.askIfMissing !== false) {
        missing.push(field.label);
      }
    });

    var parts = [];
    parts.push(MASTER_PROMPT);
    parts.push(template.task);
    parts.push("== Datos suministrados ==\n" + (dataLines.length ? dataLines.join("\n") : "No se suministraron otros datos."));

    if (content) {
      parts.push("== " + content.field.label + " ==\n" + content.value);
    }

    parts.push(
      "== Campos sin dato ==\n" +
        (missing.length ? missing.map(function (label) { return "- " + label; }).join("\n") : "Ninguno declarado en la aplicación.") +
        "\n\n" +
        "Si algún campo sin dato es indispensable, pregúntame por él antes de redactar. " +
        "Si no lo es, déjalo como [PENDIENTE DE CONFIRMAR]. No lo inventes."
    );

    parts.push("== Formato de salida ==\n" + template.outputFormat);

    parts.push(
      "Al final incluye:\n" +
        "1. «Datos que debe verificar la Junta», con una lista concreta.\n" +
        "2. La etiqueta «Hecho con IA» y esta nota: «" + LABEL_NOTE + "»."
    );

    parts.push(
      "No incluyas datos personales innecesarios (cédulas, teléfonos, correos, direcciones particulares, firmas o datos bancarios). " +
        "Si la información suministrada los contiene, omítelos o usa cargos."
    );

    return parts.join("\n\n").trim() + "\n";
  }

  function detectPersonalData(text) {
    var raw = String(text || "");
    if (!raw) return [];
    var found = new Map();

    PERSONAL_DATA_PATTERNS.forEach(function (pattern) {
      var matches = raw.match(pattern.re) || [];
      matches.forEach(function (match) {
        var key = match.trim();
        if (key && !found.has(key)) {
          found.set(key, { type: pattern.type, plural: pattern.plural });
        }
      });
    });

    var counts = new Map();
    found.forEach(function (info) {
      var current = counts.get(info.type);
      if (current) {
        current.count += 1;
      } else {
        counts.set(info.type, { type: info.type, plural: info.plural, count: 1 });
      }
    });

    return Array.from(counts.values());
  }

  function findPending(text) {
    var raw = String(text || "");
    var re = /(\[[^\]\n]*PENDIENTE[^\]\n]*\]|\bPENDIENTE DE CONFIRMAR\b)/gi;
    var result = [];
    var match;
    while ((match = re.exec(raw)) !== null) {
      result.push(match[1].trim());
    }
    return result;
  }

  function ensureAiLabel(text) {
    var clean = String(text || "").trim();
    if (!clean) return LABEL_NOTE;

    var hasLabel = /hecho con ia/i.test(clean);
    var hasDisclaimer = /borrador preparado con apoyo de inteligencia artificial/i.test(clean);

    if (hasLabel && hasDisclaimer) return clean;
    if (hasLabel) return clean + "\n\n" + DISCLAIMER;
    if (hasDisclaimer) return "Hecho con IA.\n\n" + clean;
    return clean + "\n\n" + LABEL_NOTE;
  }

  function buildExportText(text) {
    return ensureAiLabel(text).trim() + "\n";
  }

  function slugify(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function todayISO() {
    var d = new Date();
    var month = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + month + "-" + day;
  }

  function buildFilename(template, values) {
    var base = template && template.id ? template.id : "documento";
    var safe = values || {};
    var date = /^\d{4}-\d{2}-\d{2}$/.test(String(safe.fecha || "")) ? safe.fecha : todayISO();
    return slugify(base + "-" + date) + "-borrador.txt";
  }

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, function (char) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[char];
    });
  }

  return {
    LABEL_NOTE: LABEL_NOTE,
    MASTER_PROMPT: MASTER_PROMPT,
    buildPrompt: buildPrompt,
    getMissingFields: getMissingFields,
    detectPersonalData: detectPersonalData,
    findPending: findPending,
    ensureAiLabel: ensureAiLabel,
    buildExportText: buildExportText,
    buildFilename: buildFilename,
    formatDate: formatDate,
    formatTime: formatTime,
    displayValue: displayValue,
    slugify: slugify,
    escapeHtml: escapeHtml
  };
});
