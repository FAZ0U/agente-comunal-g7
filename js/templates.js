/*
 * Agente Comunal - Plantillas y prompts base.
 * Sin dependencias. Funciona en navegador y en Node (para pruebas).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.AGENTE_TEMPLATES = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var ORG = "Junta de Acción Comunal Llanadas Centro";
  var MUNI = "Chaguaní, Cundinamarca";

  var TEMPLATES = [
    {
      id: "acta",
      name: "Acta de reunión",
      agentName: "Agente de Actas",
      icon: "📝",
      priority: "Esencial",
      essential: true,
      cta: "Crear acta",
      description:
        "Convierte las notas de una reunión en un borrador de acta ordenado, con decisiones y compromisos separados.",
      intro:
        "Pega tus notas y completa solo lo que sepas. Lo que falte quedará como pendiente para que la IA no lo invente.",
      contentField: "notas",
      requiredNote:
        "Las notas de la reunión son lo único obligatorio. Los demás campos pueden quedar pendientes.",
      fields: [
        {
          id: "tipoReunion",
          label: "Tipo de reunión",
          type: "select",
          options: [
            "Reunión ordinaria",
            "Reunión extraordinaria",
            "Asamblea general",
            "Otro"
          ],
          help: "Si no estás seguro, déjalo vacío: quedará como pendiente."
        },
        { id: "fecha", label: "Fecha", type: "date" },
        { id: "hora", label: "Hora", type: "time" },
        {
          id: "lugar",
          label: "Lugar",
          type: "text",
          placeholder: "Ej.: Salón comunal de Llanadas Centro",
          help: "No incluyas direcciones particulares."
        },
        {
          id: "ordenDia",
          label: "Orden del día",
          type: "textarea",
          rows: 4,
          placeholder: "1. Verificación del quórum\n2. ...",
          help: "Cópialo de la convocatoria si la tienes."
        },
        {
          id: "quorum",
          label: "Asistentes y quórum (según registro)",
          type: "text",
          full: true,
          placeholder: "Ej.: 12 de 18 afiliados según el registro",
          help: "Sin nombres, cédulas ni firmas. La IA no calcula el quórum."
        },
        {
          id: "notas",
          label: "Notas de la reunión",
          type: "textarea",
          rows: 12,
          required: true,
          placeholder:
            "Pega aquí tus notas: temas tratados, propuestas, acuerdos y compromisos. Marca lo que no esté confirmado.",
          help:
            "Incluye solo hechos, propuestas y acuerdos. No hace falta redactar bien."
        }
      ],
      task:
        "Con las notas que te entrego, prepara un borrador de acta para la " +
        ORG +
        " (" +
        MUNI +
        ").\n\n" +
        "Antes de redactar, revisa si dispones de: tipo de reunión, fecha, hora, lugar, orden del día, desarrollo, decisiones y compromisos. Si falta información necesaria, pregúntame antes de redactar o deja el campo como [PENDIENTE DE CONFIRMAR].\n\n" +
        "No supongas que una propuesta fue aprobada. No inventes ni infieras nombres, número de asistentes, quórum, votaciones, responsables ni fechas. No calcules el quórum: solo puedes describirlo si las notas lo indican.\n\n" +
        "Omite nombres propios y datos personales cuando no sean indispensables; usa cargos (presidencia, secretaría, tesorería, vocalía) si es posible. No incluyas cédulas, teléfonos, correos, direcciones particulares ni firmas.\n\n" +
        "Diferencia con claridad entre hechos, propuestas y decisiones aprobadas. Si una propuesta no fue aprobada, no la presentes como acuerdo.",
      outputFormat:
        "Entrega el acta en texto plano, con estas secciones y títulos:\n" +
        "1. Identificación (junta, tipo de reunión, fecha, hora y lugar, solo si fueron suministrados)\n" +
        "2. Asistentes y quórum (solo datos autorizados; si no constan, deja [PENDIENTE DE CONFIRMAR])\n" +
        "3. Orden del día\n" +
        "4. Desarrollo (resumen fiel de los temas, sin inventar intervenciones)\n" +
        "5. Decisiones (solo las expresamente indicadas)\n" +
        "6. Compromisos (actividad, responsable y fecha solo si constan)\n" +
        "7. Cierre y aprobación (campos para completar según el procedimiento de la Junta)",
      verification: [
        "La fecha, la hora y el lugar coinciden con la convocatoria o el registro de la reunión.",
        "El quórum y los asistentes se verificaron con el registro; no fueron inventados por la IA.",
        "El orden del día coincide con la convocatoria y con lo efectivamente tratado.",
        "Las decisiones están respaldadas por las notas; las propuestas no se presentan como aprobadas.",
        "Cada compromiso tiene actividad, responsable y fecha solo si constan en las notas.",
        "Se revisó que no hubiera datos personales innecesarios (cédulas, teléfonos, correos, firmas o domicilios).",
        "El documento conserva la etiqueta «Hecho con IA» y la nota de revisión."
      ],
      demo: {
        complete: {
          tipoReunion: "Reunión ordinaria",
          fecha: "2026-11-26",
          hora: "18:00",
          lugar: "Salón comunal de Llanadas Centro",
          ordenDia:
            "1. Verificación del quórum\n2. Mantenimiento de la vía principal\n3. Jornada de limpieza\n4. Varios",
          quorum: "12 de 18 afiliados según el registro",
          notas:
            "Caso de demostración con datos ficticios.\n" +
            "La reunión ordinaria se realizó con 12 de 18 afiliados según el registro.\n" +
            "La presidencia presentó el diagnóstico de la vía principal: huecos en el tramo entre la escuela y la cancha.\n" +
            "La presidencia propuso solicitar a la Alcaldía apoyo con materiales.\n" +
            "Se aprobó por unanimidad gestionar la solicitud y realizar una jornada el sábado 5 de diciembre de 2026 a las 7:00 a. m.\n" +
            "La secretaría quedó encargada de redactar la solicitud. La tesorería revisará los aportes disponibles antes del 2 de diciembre de 2026.\n" +
            "Se propuso crear un comité de mantenimiento, pero no se tomó ninguna decisión.\n" +
            "No se trataron otros temas."
        },
        incomplete: {
          tipoReunion: "",
          fecha: "",
          hora: "",
          lugar: "",
          ordenDia: "",
          quorum: "",
          notas:
            "Caso de demostración con datos ficticios.\n" +
            "Se conversó sobre el arreglo del camino y la necesidad de organizar una jornada.\n" +
            "Una persona propuso pedir materiales al municipio.\n" +
            "Quedó pendiente definir quién hace la solicitud y para cuándo.\n" +
            "También se mencionó la limpieza del canal, pero no se acordó nada."
        }
      }
    },
    {
      id: "oficio",
      name: "Oficio",
      agentName: "Agente de Oficios",
      icon: "✉️",
      priority: "Complementaria",
      essential: false,
      cta: "Redactar oficio",
      description:
        "Prepara una comunicación institucional con destinatario, asunto, antecedentes y solicitud concreta.",
      intro:
        "Completa lo que conozcas. Si falta un dato, la IA deberá preguntarlo o marcarlo como pendiente.",
      contentField: "proposito",
      requiredNote:
        "El destinatario y el propósito son necesarios para orientar el oficio. Lo demás puede quedar pendiente.",
      fields: [
        { id: "fecha", label: "Fecha", type: "date" },
        {
          id: "destinatario",
          label: "Entidad o cargo destinatario",
          type: "text",
          required: true,
          placeholder: "Ej.: Alcaldía Municipal de Chaguaní"
        },
        {
          id: "asunto",
          label: "Asunto",
          type: "text",
          placeholder: "Ej.: Solicitud de apoyo para mantenimiento vial"
        },
        {
          id: "proposito",
          label: "Propósito del oficio",
          type: "textarea",
          rows: 5,
          required: true,
          placeholder:
            "Explica en una o dos frases qué se necesita y para qué."
        },
        {
          id: "antecedentes",
          label: "Antecedentes verificables",
          type: "textarea",
          rows: 4,
          placeholder: "Hechos o gestiones previas que consten en documentos."
        },
        {
          id: "solicitud",
          label: "Solicitud concreta",
          type: "textarea",
          rows: 4,
          placeholder: "Qué se solicita exactamente."
        },
        {
          id: "anexos",
          label: "Anexos",
          type: "text",
          placeholder: "Ej.: copia del acta, registro fotográfico"
        },
        {
          id: "cargoFirma",
          label: "Cargo de quien suscribe",
          type: "text",
          placeholder: "Ej.: Presidencia de la JAC"
        }
      ],
      task:
        "Redacta un borrador de oficio institucional para la " +
        ORG +
        " (" +
        MUNI +
        ").\n\n" +
        "Antes de redactar, verifica si dispones de: entidad destinataria, asunto, propósito, antecedentes verificables, solicitud concreta, anexos y cargo de quien suscribe. Si falta información, pregúntame o usa [PENDIENTE DE CONFIRMAR].\n\n" +
        "No inventes datos ni cites normas si no te las he proporcionado. Si hace falta un fundamento jurídico, indícalo como punto a revisar en la fuente oficial; no lo redactes como si estuviera verificado.\n\n" +
        "El oficio debe ser claro, respetuoso y concreto. No prometas resultados ni atribuyas compromisos que no consten en la información suministrada.",
      outputFormat:
        "Entrega el oficio en texto plano, con estos bloques:\n" +
        "1. Lugar y fecha\n" +
        "2. Destinatario\n" +
        "3. Asunto\n" +
        "4. Saludo\n" +
        "5. Antecedentes o contexto\n" +
        "6. Solicitud concreta\n" +
        "7. Anexos\n" +
        "8. Cierre y bloque de firma (cargo, sin firmas ni datos personales)",
      verification: [
        "El destinatario y el asunto corresponden a la comunicación prevista.",
        "Los antecedentes constan en documentos o registros verificables.",
        "La solicitud es concreta y no promete resultados que la Junta no haya aprobado.",
        "Las normas citadas, si existen, fueron verificadas en fuente oficial.",
        "Se revisó que no hubiera datos personales innecesarios.",
        "El documento conserva la etiqueta «Hecho con IA» y la nota de revisión."
      ]
    },
    {
      id: "convocatoria",
      name: "Convocatoria",
      agentName: "Agente de Convocatorias",
      icon: "📣",
      priority: "Complementaria",
      essential: false,
      cta: "Preparar convocatoria",
      description:
        "Organiza fecha, hora, lugar y orden del día para convocar a una reunión o asamblea.",
      intro:
        "La fecha, la hora, el lugar y el orden del día son la base. Si falta uno, quedará como pendiente.",
      contentField: "ordenDia",
      requiredNote:
        "Fecha, hora, lugar y orden del día son necesarios para una convocatoria completa.",
      fields: [
        {
          id: "tipoReunion",
          label: "Tipo de reunión",
          type: "select",
          options: [
            "Reunión ordinaria",
            "Reunión extraordinaria",
            "Asamblea general",
            "Otro"
          ]
        },
        { id: "fecha", label: "Fecha", type: "date", required: true },
        { id: "hora", label: "Hora", type: "time", required: true },
        {
          id: "lugar",
          label: "Lugar",
          type: "text",
          required: true,
          placeholder: "Ej.: Salón comunal de Llanadas Centro"
        },
        {
          id: "dirigidaA",
          label: "A quiénes se convoca",
          type: "text",
          placeholder: "Ej.: Afiliados de la JAC Llanadas Centro"
        },
        {
          id: "ordenDia",
          label: "Orden del día",
          type: "textarea",
          rows: 6,
          required: true,
          placeholder: "1. Verificación del quórum\n2. ..."
        },
        {
          id: "observaciones",
          label: "Indicaciones adicionales",
          type: "textarea",
          rows: 3,
          placeholder: "Ej.: llevar documento de identidad para el registro de asistencia."
        }
      ],
      task:
        "Redacta una convocatoria para la " +
        ORG +
        " (" +
        MUNI +
        ").\n\n" +
        "Antes de redactar, verifica si dispones de: tipo de reunión, fecha, hora, lugar, a quiénes se convoca y orden del día. Si falta información, pregúntame o usa [PENDIENTE DE CONFIRMAR].\n\n" +
        "No inventes la fecha, el lugar ni el orden del día. No cites normas ni plazos legales si no fueron suministrados y verificados; si son necesarios, señálalos como punto a revisar en la fuente oficial. Indica con claridad que la convocatoria debe ser revisada y difundida por la Junta conforme a sus procedimientos.",
      outputFormat:
        "Entrega la convocatoria en texto plano, con estos bloques:\n" +
        "1. Encabezado institucional\n" +
        "2. Destinatarios\n" +
        "3. Tipo de reunión\n" +
        "4. Fecha, hora y lugar\n" +
        "5. Orden del día\n" +
        "6. Indicaciones adicionales\n" +
        "7. Cierre y bloque de firma (cargo, sin firmas ni datos personales)",
      verification: [
        "La fecha, la hora y el lugar se confirmaron con la Junta y la convocatoria.",
        "El orden del día corresponde a lo que se va a tratar.",
        "Los destinatarios son los correctos según los estatutos o el procedimiento de la Junta.",
        "No se citan normas o plazos sin verificar en fuente oficial.",
        "Se revisó que no hubiera datos personales innecesarios.",
        "El documento conserva la etiqueta «Hecho con IA» y la nota de revisión."
      ]
    },
    {
      id: "informe",
      name: "Informe",
      agentName: "Agente de Informes",
      icon: "📊",
      priority: "Complementaria",
      essential: false,
      cta: "Redactar informe",
      description:
        "Estructura un informe de gestión con periodo, actividades, resultados y soportes.",
      intro:
        "Describe actividades y resultados reales. Si un dato no está verificado, la IA debe marcarlo como pendiente.",
      contentField: "actividades",
      requiredNote:
        "El periodo y las actividades son la base del informe. Los resultados pueden quedar pendientes si no están verificados.",
      fields: [
        {
          id: "periodo",
          label: "Periodo que cubre el informe",
          type: "text",
          required: true,
          placeholder: "Ej.: enero a junio de 2026"
        },
        {
          id: "actividades",
          label: "Actividades realizadas",
          type: "textarea",
          rows: 8,
          required: true,
          placeholder:
            "Enumera las actividades realizadas, con fechas si constan."
        },
        {
          id: "resultados",
          label: "Resultados reportados",
          type: "textarea",
          rows: 5,
          placeholder:
            "Solo resultados con soporte. Si no hay cifras verificadas, déjalo vacío."
        },
        {
          id: "dificultades",
          label: "Dificultades",
          type: "textarea",
          rows: 4
        },
        {
          id: "soportes",
          label: "Soportes disponibles",
          type: "text",
          placeholder: "Ej.: actas, facturas, registros fotográficos"
        },
        {
          id: "observaciones",
          label: "Recomendaciones u observaciones",
          type: "textarea",
          rows: 4
        }
      ],
      task:
        "Redacta un borrador de informe de gestión para la " +
        ORG +
        " (" +
        MUNI +
        ").\n\n" +
        "Antes de redactar, verifica si dispones de: periodo, actividades realizadas, resultados, dificultades, soportes y recomendaciones. Si falta información, pregúntame o usa [PENDIENTE DE CONFIRMAR].\n\n" +
        "No inventes cifras, resultados, beneficiarios ni fechas. Si un dato requiere soporte, indica que debe verificarse con el documento correspondiente. Diferencia claramente entre actividades realizadas, resultados reportados y propuestas.",
      outputFormat:
        "Entrega el informe en texto plano, con estas secciones:\n" +
        "1. Título y periodo\n" +
        "2. Introducción breve\n" +
        "3. Actividades realizadas\n" +
        "4. Resultados reportados (solo con soporte)\n" +
        "5. Dificultades\n" +
        "6. Conclusiones y recomendaciones\n" +
        "7. Anexos y bloque de firma (cargo, sin firmas ni datos personales)",
      verification: [
        "El periodo y las actividades corresponden a registros de la Junta.",
        "Las cifras y resultados tienen soporte verificable.",
        "Se distinguen actividades realizadas, resultados reportados y propuestas.",
        "Los anexos mencionados existen y están disponibles.",
        "Se revisó que no hubiera datos personales innecesarios.",
        "El documento conserva la etiqueta «Hecho con IA» y la nota de revisión."
      ]
    },
    {
      id: "derecho",
      name: "Derecho de petición",
      agentName: "Agente de Derechos de Petición",
      icon: "📄",
      priority: "Complementaria",
      essential: false,
      cta: "Redactar derecho de petición",
      description:
        "Prepara hechos y petición concreta para radicar ante una entidad. Requiere revisión jurídica.",
      intro:
        "La herramienta no presta asesoría jurídica. Verifica los fundamentos y la competencia de la entidad antes de radicar.",
      contentField: null,
      requiredNote:
        "El destinatario, los hechos y la petición concreta son necesarios. Los fundamentos jurídicos deben verificarse aparte.",
      fields: [
        {
          id: "destinatario",
          label: "Entidad destinataria",
          type: "text",
          required: true,
          placeholder: "Ej.: Alcaldía Municipal de Chaguaní"
        },
        {
          id: "asunto",
          label: "Asunto",
          type: "text",
          placeholder: "Ej.: Solicitud de información sobre el presupuesto participativo"
        },
        {
          id: "hechos",
          label: "Hechos",
          type: "textarea",
          rows: 7,
          required: true,
          placeholder:
            "Relata hechos concretos y verificables, en orden. No incluyas datos personales de terceros."
        },
        {
          id: "peticion",
          label: "Petición concreta",
          type: "textarea",
          rows: 5,
          required: true,
          placeholder: "Qué solicitas exactamente y en qué formato."
        },
        {
          id: "fundamento",
          label: "Fundamento normativo (solo si está verificado)",
          type: "textarea",
          rows: 3,
          placeholder:
            "Norma, artículo y enlace consultado. Si no está verificado, déjalo vacío."
        },
        {
          id: "anexos",
          label: "Anexos",
          type: "text",
          placeholder: "Ej.: documentos que sustentan los hechos"
        },
        {
          id: "fecha",
          label: "Fecha",
          type: "date"
        }
      ],
      task:
        "Redacta un borrador de derecho de petición para la " +
        ORG +
        " (" +
        MUNI +
        ").\n\n" +
        "Antes de redactar, verifica si dispones de: entidad destinataria, asunto, hechos, petición concreta, fundamentos y anexos. Si falta información, pregúntame o usa [PENDIENTE DE CONFIRMAR].\n\n" +
        "No inventes hechos, normas, plazos ni antecedentes. Si se requiere fundamento jurídico, indícalo como punto a verificar en una fuente oficial. La herramienta no presta asesoría jurídica. No incluyas datos personales innecesarios.",
      outputFormat:
        "Entrega el derecho de petición en texto plano, con estos bloques:\n" +
        "1. Destinatario\n" +
        "2. Asunto\n" +
        "3. Hechos\n" +
        "4. Petición concreta\n" +
        "5. Fundamentos (solo si fueron suministrados y verificados)\n" +
        "6. Anexos\n" +
        "7. Notificación y bloque de firma (cargo, sin firmas ni datos personales)",
      verification: [
        "La entidad destinataria es competente para atender la petición.",
        "Los hechos son concretos y constan en documentos o registros.",
        "La petición es clara sobre qué se solicita y en qué formato.",
        "Los fundamentos normativos fueron verificados en fuente oficial, con fecha y enlace.",
        "Se revisó que no hubiera datos personales innecesarios.",
        "El documento conserva la etiqueta «Hecho con IA» y la nota de revisión."
      ]
    }
  ];

  return {
    ORG: ORG,
    MUNI: MUNI,
    TEMPLATES: TEMPLATES
  };
});
