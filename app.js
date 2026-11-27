/*
 * Agente Comunal - Aplicación.
 * Flujo asistido: la app construye el prompt, el usuario lo usa en una IA externa
 * y pega la respuesta para revisarla y exportarla.
 */
(function () {
  "use strict";

  var templatesData = window.AGENTE_TEMPLATES;
  var Core = window.AgenteCore;

  if (!templatesData || !Core) {
    return;
  }

  var TEMPLATES = templatesData.TEMPLATES;

  var state = {
    template: null,
    values: {},
    prompt: "",
    response: "",
    output: "",
    isDemo: false,
    saved: true,
    privacySignature: "",
    currentView: "home",
    api: null,
    server: null,
    settings: {
      provider: "",
      model: "",
      baseUrl: "",
      hasKey: false,
      previousProvider: ""
    },
    agentPhase: "idle",
    forceManualPrompt: false,
    aiLoading: false,
    aiAnalysis: null,
    aiAppliedCount: 0,
    aiSummary: "",
    aiChecklist: [],
    aiPending: [],
    aiGenerated: false,
    chat: {
      messages: [],
      started: false,
      loading: false,
      error: "",
      requestToken: 0
    }
  };

  var els = {};
  var toastTimer = null;

  function $(id) {
    return document.getElementById(id);
  }

  function qsa(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function init() {
    els.templateGrid = $("template-grid");
    els.views = {
      home: $("view-home"),
      compose: $("view-compose"),
      prompt: $("view-prompt"),
      review: $("view-review")
    };
    els.steps = $("global-steps");
    els.form = $("doc-form");
    els.formFields = $("form-fields");
    els.formError = $("form-error");
    els.btnGenerate = $("btn-generate");
    els.btnManualMode = $("btn-manual-mode");
    els.btnClear = $("btn-clear");
    els.aiAnalysis = $("ai-analysis");
    els.aiProgress = $("ai-progress");
    els.aiProgressText = $("ai-progress-text");
    els.reviewBack = $("review-back");
    els.aiReviewSummary = $("ai-review-summary");
    els.aiEditPanel = $("ai-edit-panel");
    els.aiEditForm = $("ai-edit-form");
    els.aiEditInstruction = $("ai-edit-instruction");
    els.aiEditStatus = $("ai-edit-status");
    els.btnAiEdit = $("btn-ai-edit");
    els.signatureDocType = $("signature-doc-type");
    els.signatureDocDate = $("signature-doc-date");
    els.pitchText = $("pitch-text");
    els.privacyWarning = $("privacy-warning");
    els.privacyWarningText = $("privacy-warning-text");
    els.privacyAck = $("privacy-ack");
    els.demoBox = $("demo-box");
    els.demoBanner = $("demo-banner");
    els.composeTitle = $("compose-title");
    els.composeTag = $("compose-tag");
    els.composeIntro = $("compose-intro");
    els.requiredNote = $("required-note");
    els.promptLead = $("prompt-lead");
    els.promptHeading = $("prompt-heading");
    els.promptTag = $("prompt-tag");
    els.promptHelp = $("prompt-help");
    els.btnCopyPrompt = $("btn-copy-prompt");
    els.agentTitle = $("agent-title");
    els.modeTag = $("mode-tag");
    els.manualDetails = $("manual-details");
    els.manualSummary = $("manual-summary");
    els.chatPanel = $("chat-panel");
    els.chatAgentName = $("chat-agent-name");
    els.chatProvider = $("chat-provider");
    els.chatTranscript = $("chat-transcript");
    els.chatStatus = $("chat-status");
    els.chatStart = $("chat-start");
    els.chatForm = $("chat-form");
    els.chatInput = $("chat-input");
    els.chatError = $("chat-error");
    els.chatErrorText = $("chat-error-text");
    els.btnChatStart = $("btn-chat-start");
    els.btnChatSend = $("btn-chat-send");
    els.btnChatRetry = $("btn-chat-retry");
    els.btnChatReset = $("btn-chat-reset");
    els.promptOutput = $("prompt-output");
    els.missingBox = $("missing-box");
    els.missingList = $("missing-list");
    els.aiResponse = $("ai-response");
    els.responseError = $("response-error");
    els.responsePrivacy = $("response-privacy");
    els.docBody = $("doc-body");
    els.pendingSummary = $("pending-summary");
    els.reviewPrivacy = $("review-privacy");
    els.checklist = $("checklist");
    els.checklistProgress = $("checklist-progress");
    els.helpDialog = $("help-dialog");
    els.masterPrompt = $("master-prompt");
    els.settingsDialog = $("settings-dialog");
    els.settingsForm = $("settings-form");
    els.settingsUnavailable = $("settings-unavailable");
    els.settingsLocalOnly = $("settings-local-only");
    els.settingsStaticHelp = $("settings-static-help");
    els.settingsProvider = $("settings-provider");
    els.settingsModel = $("settings-model");
    els.settingsModelHelp = $("settings-model-help");
    els.settingsBaseUrl = $("settings-base-url");
    els.settingsBaseOptional = $("settings-base-optional");
    els.settingsBaseHelp = $("settings-base-help");
    els.settingsApiKey = $("settings-api-key");
    els.settingsKeyHelp = $("settings-key-help");
    els.settingsStatus = $("settings-status");
    els.btnSettingsSave = $("btn-settings-save");
    els.btnSettingsTest = $("btn-settings-test");
    els.btnSettingsDisconnect = $("btn-settings-disconnect");
    els.manualApiHint = $("manual-api-hint");
    els.btnSettingsInline = $("btn-settings-inline");
    els.toast = $("toast");

    renderTemplateGrid();
    els.masterPrompt.textContent = Core.MASTER_PROMPT;

    bindEvents();
    applyApiBodyState();
    detectApi();
    showView("home");
  }

  function bindEvents() {
    $("hero-create").addEventListener("click", function () {
      startTemplate("acta");
    });

    $("hero-demo").addEventListener("click", runDemo);
    $("hero-guide").addEventListener("click", openHelp);

    $("brand-home").addEventListener("click", function (event) {
      event.preventDefault();
      goHome();
    });

    els.templateGrid.addEventListener("click", function (event) {
      var button = event.target.closest("[data-start]");
      if (!button) return;
      startTemplate(button.getAttribute("data-start"));
    });

    $("btn-help").addEventListener("click", openHelp);

    $("btn-help-close").addEventListener("click", closeHelp);

    $("btn-help-demo").addEventListener("click", function () {
      closeHelp();
      runDemo();
    });

    $("btn-help-settings").addEventListener("click", function () {
      closeHelp();
      openSettings();
    });

    $("btn-copy-pitch").addEventListener("click", function () {
      copyText(
        els.pitchText.textContent.trim(),
        "Explicación copiada. Puedes usarla en tu presentación."
      );
    });

    els.helpDialog.addEventListener("click", function (event) {
      if (event.target === els.helpDialog) closeHelp();
    });

    $("btn-settings").addEventListener("click", openSettings);
    $("btn-settings-close").addEventListener("click", closeSettings);
    els.btnSettingsInline.addEventListener("click", openSettings);

    els.settingsDialog.addEventListener("click", function (event) {
      if (event.target === els.settingsDialog) closeSettings();
    });

    els.settingsDialog.addEventListener("close", function () {
      els.settingsApiKey.value = "";
    });

    els.settingsForm.addEventListener("submit", saveSettings);
    els.settingsProvider.addEventListener("change", function () {
      onSettingsProviderChange(true);
    });
    els.btnSettingsTest.addEventListener("click", testSettingsConnection);
    els.btnSettingsDisconnect.addEventListener("click", disconnectSettings);

    document.addEventListener("click", function (event) {
      var back = event.target.closest("[data-back]");
      if (back) {
        var target = back.getAttribute("data-back");
        if (target === "home") {
          goHome();
        } else if (target === "compose") {
          showView("compose");
        } else if (target === "prompt") {
          showView("prompt");
        }
        return;
      }

      var demo = event.target.closest("[data-demo]");
      if (demo) {
        loadDemo(demo.getAttribute("data-demo"));
      }
    });

    els.form.addEventListener("submit", function (event) {
      event.preventDefault();
      handleComposeSubmit();
    });

    els.btnManualMode.addEventListener("click", function () {
      if (state.aiLoading) return;
      generatePrompt();
    });

    els.formFields.addEventListener("input", onFieldInput);
    els.formFields.addEventListener("change", onFieldInput);

    $("btn-clear").addEventListener("click", clearForm);

    els.privacyAck.addEventListener("change", function () {
      clearFormError();
    });

    $("btn-copy-prompt").addEventListener("click", function () {
      copyText(els.promptOutput.value, "Prompt copiado. Pégalo en tu asistente de IA.");
    });

    els.aiResponse.addEventListener("input", function () {
      state.response = els.aiResponse.value;
      clearResponseError();
      updateResponsePrivacy();
    });

    $("btn-review").addEventListener("click", toReview);

    els.aiEditForm.addEventListener("submit", function (event) {
      event.preventDefault();
      applyAIEdit();
    });

    $("btn-chat-start").addEventListener("click", startChat);
    $("btn-chat-retry").addEventListener("click", function () {
      sendChatRequest();
    });
    $("btn-chat-reset").addEventListener("click", function () {
      resetChat(false);
    });

    $("chat-form").addEventListener("submit", submitChat);

    els.chatInput.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        if (typeof els.chatForm.requestSubmit === "function") {
          els.chatForm.requestSubmit();
        } else {
          els.chatForm.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        }
      }
    });

    els.chatTranscript.addEventListener("click", function (event) {
      var button = event.target.closest("[data-chat-use]");
      if (!button) return;
      useChatDraft(Number(button.getAttribute("data-chat-use")));
    });

    $("btn-highlight").addEventListener("click", refreshHighlight);
    $("btn-copy-doc").addEventListener("click", copyDocument);
    $("btn-download").addEventListener("click", downloadDocument);
    $("btn-print").addEventListener("click", function () {
      window.print();
    });

    $("btn-new").addEventListener("click", function () {
      if (!confirmDiscard()) return;
      goHome();
    });

    els.checklist.addEventListener("change", function (event) {
      var input = event.target.closest('input[type="checkbox"]');
      if (!input) return;
      var item = input.closest(".check-item");
      if (item) item.classList.toggle("checked", input.checked);
      updateChecklistProgress();
    });

    els.docBody.addEventListener("input", function () {
      state.saved = false;
      scheduleReviewMeta();
    });

    window.addEventListener("beforeunload", function (event) {
      var text = els.docBody.innerText.trim();
      if (state.output && !state.saved && text) {
        event.preventDefault();
        event.returnValue = "";
      }
    });
  }

  /* ---------------- Inicio y navegación ---------------- */

  function renderTemplateGrid() {
    els.templateGrid.innerHTML = "";

    TEMPLATES.forEach(function (template) {
      var card = document.createElement("article");
      card.className = "template-card" + (template.essential ? " is-essential" : "");

      var top = document.createElement("div");
      top.className = "card-top";

      var icon = document.createElement("span");
      icon.className = "card-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = template.icon;

      var tag = document.createElement("span");
      tag.className = "tag" + (template.essential ? "" : " tag-neutral");
      tag.textContent = template.priority;

      top.appendChild(icon);
      top.appendChild(tag);

      var title = document.createElement("h3");
      title.textContent = template.name;

      var description = document.createElement("p");
      description.textContent = template.description;

      var button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn-secondary btn-sm";
      button.setAttribute("data-start", template.id);
      button.textContent = template.cta + " →";

      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(description);
      card.appendChild(button);
      els.templateGrid.appendChild(card);
    });
  }

  function startTemplate(id) {
    var template = TEMPLATES.filter(function (item) {
      return item.id === id;
    })[0];

    if (!template) return false;
    if (!confirmDiscard()) return false;

    resetDraft();
    state.template = template;
    state.saved = true;

    renderForm(template);
    showView("compose");
    showStep(1);
    return true;
  }

  function runDemo() {
    if (!startTemplate("acta")) return;

    loadDemo("complete");

    if (state.api) {
      window.setTimeout(function () {
        prepareWithAI();
      }, 250);
    }
  }

  function goHome() {
    if (!confirmDiscard()) return;
    resetDraft();
    showView("home");
  }

  function showView(name) {
    Object.keys(els.views).forEach(function (key) {
      els.views[key].classList.toggle("hidden", key !== name);
    });

    state.currentView = name;
    document.body.setAttribute("data-view", name);

    if (name === "home") {
      els.steps.classList.add("hidden");
    } else {
      els.steps.classList.remove("hidden");
      showStep(name === "compose" ? 1 : name === "prompt" ? 2 : 3);
    }

    if (name === "prompt") {
      applyPromptMode();
    } else if (name === "compose") {
      updateComposeCopy();
      updateComposeAction();
    }

    window.scrollTo(0, 0);

    var heading = els.views[name].querySelector("h1");
    if (heading) {
      window.requestAnimationFrame(function () {
        heading.focus({ preventScroll: true });
      });
    }
  }

  function showStep(step) {
    qsa("li", els.steps).forEach(function (item, index) {
      var number = index + 1;
      item.classList.toggle("active", number === step);
      item.classList.toggle("done", number < step);
    });
  }

  function resetDraft() {
    state.template = null;
    state.values = {};
    state.prompt = "";
    state.response = "";
    state.output = "";
    state.isDemo = false;
    state.saved = true;
    state.privacySignature = "";

    els.formFields.innerHTML = "";
    els.formError.classList.add("hidden");
    els.formError.textContent = "";
    els.privacyWarning.classList.add("hidden");
    els.privacyAck.checked = false;
    els.demoBanner.classList.add("hidden");
    els.demoBanner.textContent = "";
    els.promptOutput.value = "";
    els.missingBox.classList.add("hidden");
    els.missingList.textContent = "";
    els.aiResponse.value = "";
    els.responseError.classList.add("hidden");
    els.responseError.textContent = "";
    els.responsePrivacy.classList.add("hidden");
    els.responsePrivacy.textContent = "";
    els.docBody.textContent = "";
    els.pendingSummary.classList.add("hidden");
    els.pendingSummary.innerHTML = "";
    els.reviewPrivacy.classList.add("hidden");
    els.reviewPrivacy.textContent = "";
    els.checklist.innerHTML = "";
    els.checklistProgress.textContent = "0 de 0";

    state.agentPhase = "idle";
    state.forceManualPrompt = false;
    state.aiLoading = false;
    state.aiAnalysis = null;
    state.aiAppliedCount = 0;
    state.aiGenerated = false;
    state.aiSummary = "";
    state.aiChecklist = [];
    state.aiPending = [];
    els.aiAnalysis.classList.add("hidden");
    els.aiAnalysis.textContent = "";
    els.aiProgress.classList.add("hidden");
    els.aiReviewSummary.classList.add("hidden");
    els.aiReviewSummary.textContent = "";
    els.aiEditPanel.classList.add("hidden");
    els.aiEditInstruction.value = "";
    els.aiEditStatus.className = "settings-status";
    els.aiEditStatus.textContent = "";

    resetChat(true);
  }

  function confirmDiscard() {
    if (!state.output || state.saved) return true;
    return window.confirm("Tienes un borrador sin descargar. ¿Quieres salir y perderlo?");
  }

  /* ---------------- Formulario ---------------- */

  function renderForm(template) {
    els.composeTitle.textContent = template.name;
    els.composeTag.textContent = template.priority;
    els.composeTag.className = "tag" + (template.essential ? "" : " tag-neutral");

    els.demoBox.classList.toggle("hidden", template.id !== "acta");
    els.demoBanner.classList.add("hidden");
    els.formFields.innerHTML = "";
    els.aiAnalysis.classList.add("hidden");
    els.aiAnalysis.textContent = "";
    els.aiProgress.classList.add("hidden");
    state.aiLoading = false;
    state.agentPhase = "idle";
    state.aiAnalysis = null;
    state.aiGenerated = false;
    state.aiSummary = "";
    state.aiChecklist = [];
    state.aiPending = [];

    updateComposeCopy();

    var fragment = document.createDocumentFragment();
    var contentField = null;

    if (template.contentField) {
      contentField = template.fields.find(function (field) {
        return field.id === template.contentField;
      });
    }

    if (state.api && contentField) {
      fragment.appendChild(createFieldWrapper(template, contentField));

      var details = document.createElement("details");
      details.className = "form-details";
      details.id = "form-details";

      var summary = document.createElement("summary");
      summary.textContent = "Datos del documento (la IA los completa)";
      details.appendChild(summary);

      var inner = document.createElement("div");
      inner.className = "form-grid-inner";

      template.fields.forEach(function (field) {
        if (field.id === contentField.id) return;
        inner.appendChild(createFieldWrapper(template, field));
      });

      details.appendChild(inner);
      fragment.appendChild(details);
    } else {
      template.fields.forEach(function (field) {
        fragment.appendChild(createFieldWrapper(template, field));
      });
    }

    els.formFields.appendChild(fragment);
    updateComposeAction();
  }

  function createFieldWrapper(template, field) {
    var wrapper = document.createElement("div");
    wrapper.className = "field" + (field.type === "textarea" || field.full ? " full" : "");
    wrapper.setAttribute("data-field-wrap", field.id);

    var label = document.createElement("label");
    label.htmlFor = fieldId(template, field);
    label.textContent = field.label;

    if (field.required) {
      var req = document.createElement("span");
      req.className = "req";
      req.setAttribute("aria-hidden", "true");
      req.textContent = "*";
      label.appendChild(req);
    }

    var input = createFieldInput(template, field);
    wrapper.appendChild(label);
    wrapper.appendChild(input);

    if (field.help) {
      var help = document.createElement("p");
      help.className = "help";
      help.id = fieldId(template, field) + "-help";
      help.textContent = field.help;
      input.setAttribute("aria-describedby", help.id);
      wrapper.appendChild(help);
    }

    return wrapper;
  }

  function updateComposeCopy() {
    if (!state.template) return;

    if (state.api) {
      els.composeIntro.textContent =
        state.template.id === "acta"
          ? "Pega tus notas. La IA completará los datos y redactará el acta; tú revisas."
          : "Completa lo que tengas. La IA extraerá datos y redactará el borrador; tú revisas.";
      els.requiredNote.textContent =
        state.template.id === "acta"
          ? "Solo las notas son obligatorias. La IA completará el resto; lo que no sepa quedará pendiente."
          : "Completa los campos indispensables. La IA puede completar el resto y marcar pendientes.";
    } else {
      els.composeIntro.textContent = state.template.intro;
      els.requiredNote.textContent = state.template.requiredNote;
    }
  }

  function updateComposeAction() {
    if (!els.btnGenerate) return;

    if (!state.api) {
      els.btnGenerate.textContent = "Generar prompt para IA →";
      els.btnGenerate.disabled = false;
      els.btnManualMode.classList.add("hidden");
      els.btnManualMode.disabled = false;
      els.btnClear.disabled = false;
      return;
    }

    els.btnManualMode.classList.remove("hidden");

    if (state.aiLoading) {
      els.btnGenerate.disabled = true;
      els.btnGenerate.textContent =
        state.agentPhase === "drafting" ? "Redactando borrador…" : "Analizando notas…";
      els.btnManualMode.disabled = true;
      els.btnClear.disabled = true;
      return;
    }

    els.btnGenerate.disabled = false;
    els.btnManualMode.disabled = false;
    els.btnClear.disabled = false;
    els.btnGenerate.textContent =
      state.agentPhase === "analyzed"
        ? "Generar borrador con IA →"
        : "Preparar borrador con IA →";
  }

  function fieldId(template, field) {
    return "field-" + template.id + "-" + field.id;
  }

  function createFieldInput(template, field) {
    var input;
    var id = fieldId(template, field);

    if (field.type === "textarea") {
      input = document.createElement("textarea");
      input.rows = field.rows || 4;
      input.spellcheck = true;
      input.value = state.values[field.id] || "";
    } else if (field.type === "select") {
      input = document.createElement("select");
      var placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Selecciona…";
      input.appendChild(placeholder);

      field.options.forEach(function (option) {
        var item = document.createElement("option");
        item.value = option;
        item.textContent = option;
        input.appendChild(item);
      });
      input.value = state.values[field.id] || "";
    } else {
      input = document.createElement("input");
      input.type = field.type || "text";
      input.value = state.values[field.id] || "";
      input.autocomplete = "off";
    }

    input.id = id;
    input.name = field.id;
    input.setAttribute("data-field", field.id);
    input.placeholder = field.placeholder || "";
    input.required = Boolean(field.required);

    if (field.required) {
      input.setAttribute("aria-required", "true");
    }

    return input;
  }

  function onFieldInput(event) {
    var input = event.target.closest("[data-field]");
    if (!input) return;

    var fieldId = input.getAttribute("data-field");
    state.values[fieldId] = input.value;

    var wrapper = input.closest(".field");
    if (wrapper) {
      wrapper.classList.remove("has-error");
      wrapper.classList.remove("ai-missing");
    }

    if (
      state.template &&
      fieldId === state.template.contentField &&
      state.agentPhase === "analyzed"
    ) {
      state.agentPhase = "idle";
      clearAIAnalysis();
      updateComposeAction();
    }

    clearFormError();
    updatePrivacyWarning();
  }

  function updatePrivacyWarning() {
    var text = Object.keys(state.values)
      .map(function (key) {
        return state.values[key];
      })
      .join("\n");

    var findings = Core.detectPersonalData(text);

    if (!findings.length) {
      els.privacyWarning.classList.add("hidden");
      els.privacyWarningText.textContent = "";
      els.privacyAck.checked = false;
      state.privacySignature = "";
      return;
    }

    var signature = findings
      .map(function (item) {
        return item.type + ":" + item.count;
      })
      .join("|");

    if (signature !== state.privacySignature) {
      els.privacyAck.checked = false;
      state.privacySignature = signature;
    }

    var channel = state.api
      ? "Si usas la IA conectada, el texto se enviará al proveedor configurado; si copias el prompt, se pegará en una IA externa."
      : "Esta página no envía nada, pero el prompt se pegará en una IA externa.";

    els.privacyWarningText.textContent =
      "Encontramos " +
      describeFindings(findings) +
      ". " +
      channel +
      " Retira o anonimiza esos datos antes de continuar.";
    els.privacyWarning.classList.remove("hidden");
  }

  function describeFindings(findings) {
    return findings
      .map(function (item) {
        var label = item.count === 1 ? item.type : item.plural;
        return item.count + " " + label;
      })
      .join(", ");
  }

  function clearForm() {
    var hasData = Object.keys(state.values).some(function (key) {
      return String(state.values[key] || "").trim();
    });

    if (hasData && !window.confirm("¿Limpiar todos los datos del formulario?")) {
      return;
    }

    state.values = {};
    state.isDemo = false;
    state.prompt = "";
    state.response = "";
    state.output = "";
    state.saved = true;
    state.privacySignature = "";

    qsa("[data-field]", els.formFields).forEach(function (input) {
      input.value = "";
      var wrapper = input.closest(".field");
      if (wrapper) wrapper.classList.remove("has-error");
    });

    els.demoBanner.classList.add("hidden");
    els.demoBanner.textContent = "";
    els.privacyWarning.classList.add("hidden");
    els.privacyAck.checked = false;
    els.formError.classList.add("hidden");
    els.promptOutput.value = "";
    els.aiResponse.value = "";
    clearResponseError();
    els.responsePrivacy.classList.add("hidden");
    els.missingBox.classList.add("hidden");
    clearAIAnalysis();
    hideAIProgress();
    state.agentPhase = "idle";
    state.aiLoading = false;
    state.aiGenerated = false;
    state.aiSummary = "";
    state.aiChecklist = [];
    state.aiPending = [];
    updateComposeAction();
    resetChat(true);

    var first = els.formFields.querySelector("[data-field]");
    if (first) first.focus();
    toast("Formulario limpio.");
  }

  function loadDemo(kind) {
    if (!state.template || !state.template.demo || !state.template.demo[kind]) {
      return;
    }

    state.values = Object.assign({}, state.template.demo[kind]);
    state.isDemo = true;
    state.saved = false;
    state.privacySignature = "";
    state.agentPhase = "idle";
    state.aiLoading = false;
    state.aiGenerated = false;
    state.aiSummary = "";
    state.aiChecklist = [];
    state.aiPending = [];
    clearAIAnalysis();
    hideAIProgress();
    updateComposeAction();

    qsa("[data-field]", els.formFields).forEach(function (input) {
      input.value = state.values[input.getAttribute("data-field")] || "";
      var wrapper = input.closest(".field");
      if (wrapper) wrapper.classList.remove("has-error");
    });

    els.formError.classList.add("hidden");
    els.privacyWarning.classList.add("hidden");
    els.privacyAck.checked = false;
    updatePrivacyWarning();

    els.demoBanner.innerHTML = "";
    var strong = document.createElement("strong");
    strong.textContent =
      kind === "complete"
        ? "Caso de demostración T1 · Datos ficticios · Notas completas"
        : "Caso de demostración T2 · Datos ficticios · Datos incompletos";
    var detail = document.createElement("span");
    detail.textContent =
      kind === "complete"
        ? "La IA debería producir un acta ordenada y fiel a las notas, sin agregar hechos."
        : "Faltan fecha, lugar, orden del día y responsables. La IA debería preguntar o marcar [PENDIENTE DE CONFIRMAR].";
    var tip = document.createElement("span");
    tip.textContent = "Para usar datos reales, limpia el formulario o empieza un documento nuevo.";
    els.demoBanner.appendChild(strong);
    els.demoBanner.appendChild(detail);
    els.demoBanner.appendChild(tip);
    els.demoBanner.classList.remove("hidden");

    var notes = els.formFields.querySelector('[data-field="notas"]');
    if (notes) {
      notes.focus();
      notes.scrollIntoView({ block: "center", behavior: "smooth" });
    }

    toast("Caso ficticio cargado. No uses datos reales en la demostración.");
  }

  /* ---------------- Flujo con IA ---------------- */

  function validateFormInputs() {
    clearFormError();
    qsa(".field.has-error", els.formFields).forEach(function (field) {
      field.classList.remove("has-error");
    });

    var template = state.template;
    if (!template) return false;

    var missingRequired = template.fields.filter(function (field) {
      return field.required && !String(state.values[field.id] || "").trim();
    });

    if (missingRequired.length) {
      missingRequired.forEach(function (field) {
        var input = els.formFields.querySelector('[data-field="' + field.id + '"]');
        var wrapper = input ? input.closest(".field") : null;
        if (wrapper) wrapper.classList.add("has-error");
      });
      showFormError(
        "Completa los campos obligatorios: " +
          missingRequired
            .map(function (field) {
              return field.label;
            })
            .join(", ") +
          "."
      );
      var firstInput = els.formFields.querySelector('.field.has-error [data-field]');
      if (firstInput) firstInput.focus();
      return false;
    }

    var findings = Core.detectPersonalData(
      Object.keys(state.values)
        .map(function (key) {
          return state.values[key];
        })
        .join("\n")
    );

    if (findings.length && !els.privacyAck.checked) {
      showFormError("Revisa la advertencia de datos personales y marca la casilla para continuar.");
      els.privacyWarning.scrollIntoView({ block: "center", behavior: "smooth" });
      els.privacyAck.focus();
      return false;
    }

    return true;
  }

  function handleComposeSubmit() {
    if (state.aiLoading) return;

    if (state.api) {
      if (state.agentPhase === "analyzed") generateDraftWithAI();
      else prepareWithAI();
    } else {
      generatePrompt();
    }
  }

  function getNotesValue(template) {
    if (!template || !template.contentField) return "";
    return String(state.values[template.contentField] || "").trim();
  }

  function parseAIResponse(response) {
    return response
      .json()
      .catch(function () {
        return {};
      })
      .then(function (data) {
        if (!response.ok) {
          throw new Error(data.error || "No se pudo completar la acción de IA.");
        }
        return data;
      });
  }

  function showAIProgress(message) {
    els.aiProgressText.textContent = message;
    els.aiProgress.classList.remove("hidden");
  }

  function hideAIProgress() {
    els.aiProgress.classList.add("hidden");
  }

  function clearAIAnalysis() {
    state.aiAnalysis = null;
    state.aiAppliedCount = 0;
    els.aiAnalysis.classList.add("hidden");
    els.aiAnalysis.textContent = "";
    qsa(".field.ai-missing", els.formFields).forEach(function (field) {
      field.classList.remove("ai-missing");
    });
  }

  function applyAIFields(data, template) {
    var missing = new Set(Array.isArray(data.missing) ? data.missing : []);
    (data.questions || []).forEach(function (question) {
      if (question && question.id) missing.add(question.id);
    });

    var applied = 0;

    template.fields.forEach(function (field) {
      if (field.id === template.contentField) return;

      var current = String(state.values[field.id] || "").trim();
      if (
        !current &&
        data.fields &&
        data.fields[field.id] !== undefined &&
        String(data.fields[field.id] || "").trim()
      ) {
        state.values[field.id] = data.fields[field.id];
        var input = els.formFields.querySelector('[data-field="' + field.id + '"]');
        if (input) input.value = data.fields[field.id];
        applied += 1;
      }

      var wrapper = els.formFields.querySelector('[data-field-wrap="' + field.id + '"]');
      if (wrapper && missing.has(field.id) && !String(state.values[field.id] || "").trim()) {
        wrapper.classList.add("ai-missing");
      }
    });

    state.aiAppliedCount = applied;

    var details = $("form-details");
    if (details && missing.size) details.open = true;
  }

  function showAIAnalysis(data, template) {
    els.aiAnalysis.textContent = "";

    var strong = document.createElement("strong");
    strong.textContent = state.aiAppliedCount
      ? "La IA completó " + state.aiAppliedCount + (state.aiAppliedCount === 1 ? " dato." : " datos.")
      : "La IA revisó tus notas.";
    els.aiAnalysis.appendChild(strong);

    if (data.summary) {
      var summary = document.createElement("p");
      summary.textContent = data.summary;
      els.aiAnalysis.appendChild(summary);
    }

    var missingFields = (data.missing || [])
      .map(function (id) {
        var field = template.fields.find(function (item) {
          return item.id === id;
        });
        if (!field || String(state.values[field.id] || "").trim()) return "";
        return field.label;
      })
      .filter(Boolean);

    if (missingFields.length) {
      var missing = document.createElement("p");
      missing.textContent =
        "Faltan datos por confirmar: " +
        missingFields.join(", ") +
        ". Puedes completarlos abajo o generar el borrador y quedarán pendientes.";
      els.aiAnalysis.appendChild(missing);
    } else {
      var complete = document.createElement("p");
      complete.textContent = "La IA tiene los datos necesarios. Prepárate para revisar el borrador.";
      els.aiAnalysis.appendChild(complete);
    }

    if (data.warnings && data.warnings.length) {
      var warning = document.createElement("p");
      warning.textContent = "Avisos: " + data.warnings.join(" ");
      els.aiAnalysis.appendChild(warning);
    }

    els.aiAnalysis.classList.remove("hidden");
    els.aiAnalysis.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  function prepareWithAI() {
    if (!state.api || !state.template || state.aiLoading) return;
    if (!validateFormInputs()) return;

    var template = state.template;
    var notes = getNotesValue(template);

    state.forceManualPrompt = false;
    state.aiLoading = true;
    state.agentPhase = "analyzing";
    updateComposeAction();
    clearAIAnalysis();
    showAIProgress("La IA está leyendo tus notas y completando los datos…");
    clearFormError();

    fetch("/api/agent/analyze", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        templateId: template.id,
        notes: notes,
        values: state.values
      })
    })
      .then(parseAIResponse)
      .then(function (data) {
        if (!state.template || state.template.id !== template.id) return;

        state.aiAnalysis = data;
        applyAIFields(data, template);
        showAIAnalysis(data, template);
        state.agentPhase = "analyzed";
        state.aiLoading = false;
        updateComposeAction();

        var pendingQuestions = (data.questions || []).filter(function (question) {
          return question && !String(state.values[question.id] || "").trim();
        });
        var pendingMissing = (data.missing || []).filter(function (id) {
          return !String(state.values[id] || "").trim();
        });

        if (!pendingQuestions.length && !pendingMissing.length) {
          generateDraftWithAI();
        } else {
          hideAIProgress();
          toast("La IA completó los datos que encontró. Revisa los que faltan o genera el borrador.");
        }
      })
      .catch(function (error) {
        state.aiLoading = false;
        state.agentPhase = "idle";
        updateComposeAction();
        hideAIProgress();
        showFormError(error.message || "No se pudo analizar las notas.");
      });
  }

  function generateDraftWithAI() {
    if (!state.api || !state.template || state.aiLoading) return;
    if (!validateFormInputs()) {
      state.agentPhase = "analyzed";
      updateComposeAction();
      return;
    }

    var template = state.template;
    var notes = getNotesValue(template);

    state.forceManualPrompt = false;
    state.aiLoading = true;
    state.agentPhase = "drafting";
    updateComposeAction();
    showAIProgress("La IA está redactando el borrador…");
    clearFormError();

    fetch("/api/agent/draft", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        templateId: template.id,
        notes: notes,
        values: state.values
      })
    })
      .then(parseAIResponse)
      .then(function (data) {
        if (!state.template || state.template.id !== template.id) return;

        state.aiGenerated = true;
        state.aiSummary = data.summary || "";
        state.aiChecklist = Array.isArray(data.checklist) ? data.checklist : [];
        state.aiPending = Array.isArray(data.pending) ? data.pending : [];
        state.agentPhase = "analyzed";
        state.aiLoading = false;
        updateComposeAction();
        hideAIProgress();

        els.aiResponse.value = data.document;
        els.aiResponse.dispatchEvent(new Event("input", { bubbles: true }));
        toReview();

        els.reviewBack.setAttribute("data-back", "compose");
        els.reviewBack.textContent = "← Volver a los datos";
        toast("Borrador generado con IA. Revísalo antes de usarlo.");
      })
      .catch(function (error) {
        state.aiLoading = false;
        state.agentPhase = state.aiAnalysis ? "analyzed" : "idle";
        updateComposeAction();
        hideAIProgress();
        showFormError(error.message || "No se pudo generar el borrador.");
      });
  }

  /* ---------------- Generar prompt manual ---------------- */

  function generatePrompt() {
    if (!validateFormInputs()) return;

    var template = state.template;
    if (!template) return;

    clearAIAnalysis();
    hideAIProgress();
    state.agentPhase = "idle";
    state.forceManualPrompt = true;
    state.aiLoading = false;
    state.aiGenerated = false;
    state.aiSummary = "";
    state.aiChecklist = [];
    state.aiPending = [];
    updateComposeAction();

    var prompt = Core.buildPrompt(template, state.values);
    if (state.isDemo) {
      prompt =
        "Contexto: este es un caso de demostración con datos ficticios. No debe presentarse como un acta o documento real.\n\n" +
        prompt;
    }

    state.prompt = prompt;
    state.response = "";
    state.output = "";
    state.saved = false;

    els.promptOutput.value = prompt;
    els.aiResponse.value = "";
    els.responsePrivacy.classList.add("hidden");
    clearResponseError();
    renderMissingFields(template);
    resetChat(true);
    showView("prompt");
  }

  function renderMissingFields(template) {
    var missing = Core.getMissingFields(template, state.values);

    if (!missing.length) {
      els.missingBox.classList.add("hidden");
      els.missingList.textContent = "";
      return;
    }

    els.missingList.textContent =
      missing.join(", ") +
      ". La IA deberá preguntarlos o marcarlos como [PENDIENTE DE CONFIRMAR].";
    els.missingBox.classList.remove("hidden");
  }

  function showFormError(message) {
    els.formError.textContent = message;
    els.formError.classList.remove("hidden");
  }

  function clearFormError() {
    els.formError.classList.add("hidden");
    els.formError.textContent = "";
  }

  function updateResponsePrivacy() {
    var findings = Core.detectPersonalData(state.response || "");

    if (!findings.length) {
      els.responsePrivacy.classList.add("hidden");
      els.responsePrivacy.textContent = "";
      return;
    }

    els.responsePrivacy.textContent =
      "La respuesta contiene posibles datos personales (" +
      describeFindings(findings) +
      "). Revísalos y anonimízalos antes de descargar la evidencia.";
    els.responsePrivacy.classList.remove("hidden");
  }

  /* ---------------- Modo API y chat ---------------- */

  function detectApi() {
    if (!window.fetch || window.location.protocol === "file:") {
      state.server = null;
      state.api = null;
      applyApiBodyState();
      return;
    }

    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller
      ? window.setTimeout(function () {
          controller.abort();
        }, 4000)
      : null;

    fetch("/api/health", {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: controller ? controller.signal : undefined
    })
      .then(function (response) {
        return response.ok ? response.json() : null;
      })
      .then(function (info) {
        state.server = info && info.ok !== false ? info : null;
        state.api = info && info.configured ? info : null;
        applyApiBodyState();
        syncApiUi();
      })
      .catch(function () {
        if (state.server) return;
        state.api = null;
        applyApiBodyState();
        syncApiUi();
      })
      .finally(function () {
        if (timer) window.clearTimeout(timer);
      });
  }

  function refreshApiState() {
    if (!window.fetch || window.location.protocol === "file:") {
      state.server = null;
      state.api = null;
      applyApiBodyState();
      return Promise.resolve(null);
    }

    return fetch("/api/health", {
      cache: "no-store",
      headers: { accept: "application/json" }
    })
      .then(function (response) {
        return response.ok ? response.json() : null;
      })
      .then(function (info) {
        state.server = info && info.ok !== false ? info : null;
        state.api = info && info.configured ? info : null;
        applyApiBodyState();
        syncApiUi();
        return info;
      })
      .catch(function () {
        state.server = null;
        state.api = null;
        applyApiBodyState();
        syncApiUi();
        return null;
      });
  }

  function applyApiBodyState() {
    document.body.setAttribute("data-api", state.api ? "on" : "off");
  }

  function syncApiUi() {
    if (state.currentView === "prompt") {
      applyPromptMode();
    } else if (state.currentView === "compose" && state.template) {
      renderForm(state.template);
    } else if (state.currentView === "review") {
      els.aiEditPanel.classList.toggle("hidden", !state.api);
    }
  }

  function applyPromptMode() {
    if (!state.template) return;

    var apiConnected = Boolean(state.api);
    var api = apiConnected && !state.forceManualPrompt;
    var agentName = state.template.agentName || "Agente IA";
    var hasDraft = Boolean(els.aiResponse.value.trim());

    document.body.setAttribute("data-api", api ? "on" : "off");

    els.promptLead.textContent = api
      ? "Revisa el prompt y conversa con el agente. Si falta información, te preguntará aquí mismo."
      : "Copia el prompt en tu asistente de IA. Cuando tengas la respuesta, pégala abajo para revisarla en Agente Comunal.";
    els.promptHeading.textContent = api ? "1. Revisa el prompt" : "1. Copia el prompt";
    els.promptTag.textContent = api
      ? "Clave protegida"
      : apiConnected
        ? "Modo manual"
        : "Sin claves API";
    els.promptTag.className = "tag " + (api ? "tag-connected" : "tag-neutral");
    els.btnCopyPrompt.className = "btn " + (api ? "btn-secondary" : "btn-primary");
    els.promptHelp.textContent = api
      ? "El agente recibirá este prompt. Puedes revisarlo aquí antes de iniciar la conversación."
      : "Pega el prompt en tu asistente. Si hace preguntas, respóndelas con los datos que tengas. Si no los tienes, pídele que los marque como pendientes.";

    els.agentTitle.textContent = api ? "2. Conversa con el agente" : "2. Pega la respuesta";
    els.modeTag.textContent = api ? "IA configurada" : "Modo copiar/pegar";
    els.modeTag.className = "tag " + (api ? "tag-connected" : "tag-neutral");

    els.chatPanel.classList.toggle("hidden", !api);
    els.chatAgentName.textContent = agentName;
    els.chatProvider.textContent = api
      ? providerLabel(api.provider) + (api.model ? " · " + api.model : "")
      : "";

    if (api) {
      els.manualDetails.open = hasDraft;
      els.manualSummary.textContent = hasDraft
        ? "Respuesta lista · edítala antes de revisar"
        : "Prefiero pegar la respuesta de una IA externa";
    } else {
      els.manualDetails.open = true;
      els.manualSummary.textContent = "Respuesta de la IA";
    }

    els.manualApiHint.classList.toggle(
      "hidden",
      !(state.server && state.server.settingsEnabled && !state.api)
    );

    renderChat();
  }

  function providerLabel(provider) {
    var labels = {
      openai: "OpenAI",
      anthropic: "Anthropic",
      gemini: "Gemini",
      venice: "Venice AI",
      deepseek: "DeepSeek",
      compatible: "API compatible"
    };
    var key = String(provider || "").toLowerCase();
    return labels[key] || (provider ? String(provider) : "IA");
  }

  function resetChat(force) {
    if (!els.chatTranscript) return;

    if (!force && (state.chat.started || state.chat.loading)) {
      if (!window.confirm("¿Reiniciar la conversación con el agente?")) return;
    }

    var token = (state.chat.requestToken || 0) + 1;
    state.chat = {
      messages: [],
      started: false,
      loading: false,
      error: "",
      requestToken: token
    };

    els.chatInput.value = "";
    els.chatError.classList.add("hidden");
    els.chatErrorText.textContent = "";
    renderChat();

    if (state.api) {
      var hasDraft = Boolean(els.aiResponse.value.trim());
      els.manualDetails.open = hasDraft;
      els.manualSummary.textContent = hasDraft
        ? "Respuesta lista · edítala antes de revisar"
        : "Prefiero pegar la respuesta de una IA externa";
    } else {
      els.manualDetails.open = true;
      els.manualSummary.textContent = "Respuesta de la IA";
    }
  }

  function renderChat() {
    if (!els.chatTranscript) return;

    els.chatTranscript.innerHTML = "";

    state.chat.messages.forEach(function (message, index) {
      var wrapper = document.createElement("div");
      wrapper.className = "chat-message " + message.role;

      var role = document.createElement("span");
      role.className = "chat-role";
      role.textContent = message.role === "user"
        ? "Tú"
        : (state.template && state.template.agentName ? state.template.agentName : "Agente IA");
      wrapper.appendChild(role);

      var bubble = document.createElement("div");
      bubble.className = "chat-bubble";

      if (message.role === "user" && index === 0) {
        var details = document.createElement("details");
        var summary = document.createElement("summary");
        summary.textContent = "Prompt enviado al agente";
        var pre = document.createElement("pre");
        pre.textContent = message.content;
        details.appendChild(summary);
        details.appendChild(pre);
        bubble.appendChild(details);
      } else {
        bubble.textContent = message.content;
      }

      wrapper.appendChild(bubble);

      if (message.role === "assistant") {
        var use = document.createElement("button");
        use.type = "button";
        use.className = "chat-use";
        use.setAttribute("data-chat-use", String(index));
        use.textContent = "Usar como borrador";
        wrapper.appendChild(use);
      }

      els.chatTranscript.appendChild(wrapper);
    });

    if (state.chat.loading) {
      var typing = document.createElement("p");
      typing.className = "chat-typing";
      typing.textContent = "El agente está escribiendo…";
      els.chatTranscript.appendChild(typing);
    }

    if (state.chat.error) {
      els.chatErrorText.textContent = state.chat.error;
      els.chatError.classList.remove("hidden");
    } else {
      els.chatError.classList.add("hidden");
      els.chatErrorText.textContent = "";
    }

    els.chatStart.classList.toggle("hidden", state.chat.started);
    els.chatForm.classList.toggle("hidden", !state.chat.started);
    els.btnChatSend.disabled = state.chat.loading;
    els.chatInput.disabled = state.chat.loading;
    els.btnChatReset.disabled = state.chat.loading;

    els.chatStatus.textContent = state.chat.loading
      ? "La IA está escribiendo."
      : state.chat.error
        ? "Error al generar la respuesta."
        : state.chat.messages.length
          ? "Conversación actualizada."
          : "";

    if (state.chat.messages.length) {
      els.chatTranscript.scrollTop = els.chatTranscript.scrollHeight;
    }
  }

  function startChat() {
    if (!state.api || !state.prompt || state.chat.loading || state.chat.started) return;

    state.chat.started = true;
    state.chat.messages = [{ role: "user", content: state.prompt }];
    state.chat.error = "";
    renderChat();
    sendChatRequest();
  }

  function sendChatRequest() {
    if (!state.api || state.chat.loading || !state.chat.messages.length) return;

    var chat = state.chat;
    var token = chat.requestToken;

    state.chat.loading = true;
    state.chat.error = "";
    renderChat();

    fetch("/api/generate", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json"
      },
      body: JSON.stringify({ messages: chat.messages })
    })
      .then(function (response) {
        return response
          .json()
          .catch(function () {
            return null;
          })
          .then(function (data) {
            if (!response.ok) {
              throw new Error((data && data.error) || "No se pudo generar la respuesta.");
            }
            return data;
          });
      })
      .then(function (data) {
        if (state.chat !== chat || chat.requestToken !== token) return;

        var text = data && typeof data.text === "string" ? data.text.trim() : "";
        if (!text) throw new Error("La IA devolvió una respuesta vacía.");

        chat.messages.push({ role: "assistant", content: text });

        if (data.provider || data.model) {
          els.chatProvider.textContent =
            providerLabel(data.provider || state.api.provider) +
            (data.model ? " · " + data.model : "");
        }
      })
      .catch(function (error) {
        if (state.chat !== chat || chat.requestToken !== token) return;
        chat.error =
          error && error.message && error.message !== "Failed to fetch"
            ? error.message
            : "No se pudo conectar con el servidor de IA.";
      })
      .finally(function () {
        if (state.chat !== chat || chat.requestToken !== token) return;
        chat.loading = false;
        renderChat();
        if (!chat.error) els.chatInput.focus();
      });
  }

  function submitChat(event) {
    event.preventDefault();
    if (!state.api || state.chat.loading) return;

    var text = els.chatInput.value.trim();
    if (!text) return;

    if (!state.chat.started) {
      startChat();
      return;
    }

    state.chat.messages.push({ role: "user", content: text });
    els.chatInput.value = "";
    state.chat.error = "";
    renderChat();
    sendChatRequest();
  }

  function useChatDraft(index) {
    var message = state.chat.messages[index];
    if (!message || message.role !== "assistant") return;

    els.aiResponse.value = message.content;
    els.aiResponse.dispatchEvent(new Event("input", { bubbles: true }));
    els.manualDetails.open = true;
    els.manualSummary.textContent = "Borrador recibido · edítalo antes de revisar";
    els.manualDetails.scrollIntoView({ block: "start", behavior: "smooth" });
    els.aiResponse.focus();
    toast("Borrador cargado. Revísalo y pulsa «Revisar borrador».");
  }

  /* ---------------- Panel de ajustes ---------------- */

  var SETTINGS_DEFAULTS = {
    venice: "deepseek-v4-1-flash-1017",
    deepseek: "deepseek-chat",
    openai: "gpt-4o-mini",
    anthropic: "claude-sonnet-4-20250514",
    gemini: "gemini-2.5-flash",
    compatible: ""
  };

  var SETTINGS_MODEL_HELP = {
    venice: "Recomendado: deepseek-v4-1-flash-1017. Alternativa económica: deepseek-v3.2.",
    deepseek: "Ejemplo: deepseek-chat. Consulta los modelos vigentes en DeepSeek.",
    openai: "Ejemplo: gpt-4o-mini. Usa un modelo disponible en tu cuenta.",
    anthropic: "Ejemplo: claude-sonnet-4-20250514. Usa un modelo disponible en tu cuenta.",
    gemini: "Ejemplo: gemini-2.5-flash. Usa un modelo disponible en tu cuenta.",
    compatible: "Escribe el nombre exacto del modelo de tu proveedor."
  };

  var SETTINGS_BASE_PLACEHOLDER = {
    venice: "https://api.venice.ai/api/v1 (por defecto)",
    deepseek: "https://api.deepseek.com/v1 (por defecto)",
    openai: "https://api.openai.com/v1 (por defecto)",
    anthropic: "https://api.anthropic.com (por defecto)",
    gemini: "https://generativelanguage.googleapis.com/v1beta (por defecto)",
    compatible: "https://api.ejemplo.com/v1"
  };

  function openSettings() {
    if (!els.settingsDialog) return;

    els.settingsApiKey.value = "";
    els.settingsUnavailable.classList.add("hidden");
    els.settingsLocalOnly.classList.add("hidden");
    els.settingsStaticHelp.classList.add("hidden");
    setSettingsStatus("Cargando configuración…", "");

    if (typeof els.settingsDialog.showModal === "function") {
      if (!els.settingsDialog.open) els.settingsDialog.showModal();
    } else {
      els.settingsDialog.setAttribute("open", "");
    }

    if (state.server && state.server.settingsEnabled !== false) {
      loadSettings();
      return;
    }

    if (state.server && state.server.settingsEnabled === false) {
      showSettingsLocalOnly();
      return;
    }

    refreshApiState().then(function (info) {
      if (info && info.ok && info.settingsEnabled !== false) {
        loadSettings();
      } else if (info && info.settingsEnabled === false) {
        showSettingsLocalOnly();
      } else {
        showSettingsUnavailable();
      }
    });
  }

  function loadSettings() {
    if (!state.server || !state.server.settingsToken) {
      showSettingsUnavailable();
      return;
    }

    setSettingsBusy(true);
    setSettingsStatus("Cargando configuración…", "");

    fetch("/api/settings", {
      cache: "no-store",
      headers: {
        accept: "application/json",
        "x-settings-token": state.server.settingsToken
      }
    })
      .then(function (response) {
        return response
          .json()
          .catch(function () {
            return {};
          })
          .then(function (data) {
            if (!response.ok) {
              throw new Error(data.error || "No se pudo cargar la configuración.");
            }
            return data;
          });
      })
      .then(function (data) {
        state.server = Object.assign({}, state.server, {
          configured: data.configured,
          provider: data.provider,
          model: data.model,
          baseUrl: data.baseUrl,
          hasKey: data.hasKey,
          keyHint: data.keyHint,
          message: data.message
        });
        state.api = data.configured ? state.server : null;
        applyApiBodyState();
        fillSettingsForm(data);
        setSettingsBusy(false);
        syncApiUi();
      })
      .catch(function (error) {
        setSettingsBusy(false);
        handleSettingsError(error);
      });
  }

  function fillSettingsForm(data) {
    var provider =
      data.provider && Object.prototype.hasOwnProperty.call(SETTINGS_DEFAULTS, data.provider)
        ? data.provider
        : "venice";

    state.settings.provider = data.provider || "";
    state.settings.model = data.model || "";
    state.settings.baseUrl = data.baseUrl || "";
    state.settings.hasKey = Boolean(data.hasKey);
    state.settings.previousProvider = provider;

    els.settingsProvider.value = provider;
    els.settingsModel.value = data.model || SETTINGS_DEFAULTS[provider] || "";
    els.settingsBaseUrl.value = data.baseUrl || "";
    els.settingsApiKey.value = "";
    els.settingsApiKey.placeholder = data.hasKey
      ? "Clave guardada (" + data.keyHint + ") · déjala vacía para conservarla"
      : "Pega tu clave de API";

    els.settingsKeyHelp.textContent = data.hasKey
      ? "Hay una clave guardada (" + data.keyHint + "). Escribe otra solo si quieres reemplazarla."
      : "No hay clave guardada. La app está en modo copiar/pegar.";

    els.btnSettingsDisconnect.disabled = !data.hasKey;

    els.settingsForm.classList.remove("hidden");
    els.settingsUnavailable.classList.add("hidden");
    els.settingsLocalOnly.classList.add("hidden");
    els.settingsStaticHelp.classList.add("hidden");

    updateSettingsProviderUi();
    setSettingsStatus(
      data.configured
        ? "Configuración guardada: " +
            providerLabel(data.provider) +
            (data.model ? " · " + data.model : "") +
            ". Usa «Probar conexión» para verificar."
        : "Sin clave de API: la app usará el modo copiar/pegar.",
      data.configured ? "ok" : ""
    );
  }

  function onSettingsProviderChange(updateModel) {
    var provider = els.settingsProvider.value;
    var defaults = Object.keys(SETTINGS_DEFAULTS).map(function (key) {
      return SETTINGS_DEFAULTS[key];
    });
    var currentModel = els.settingsModel.value.trim();

    if (updateModel) {
      if (!currentModel || defaults.indexOf(currentModel) !== -1) {
        els.settingsModel.value = SETTINGS_DEFAULTS[provider] || "";
      }
      els.settingsBaseUrl.value = "";
      if (provider !== state.settings.provider && state.settings.hasKey) {
        els.settingsKeyHelp.textContent =
          "Cambiaste de proveedor. Escribe la clave del nuevo proveedor.";
      }
      setSettingsStatus("Cambios sin guardar. Pulsa «Guardar ajustes».", "");
    }

    updateSettingsProviderUi();
  }

  function updateSettingsProviderUi() {
    var provider = els.settingsProvider.value;
    var required = provider === "compatible";

    els.settingsModel.placeholder = SETTINGS_DEFAULTS[provider] || "nombre-del-modelo";
    els.settingsModelHelp.textContent = SETTINGS_MODEL_HELP[provider] || "";
    els.settingsBaseUrl.placeholder = SETTINGS_BASE_PLACEHOLDER[provider] || "";
    els.settingsBaseOptional.textContent = required ? "(obligatoria)" : "(opcional)";
    els.settingsBaseHelp.textContent = required
      ? "Obligatoria para el proveedor compatible. Incluye /v1 si la API lo requiere."
      : "Déjala vacía para usar la URL oficial del proveedor. Si usas un proxy, escribe la URL completa.";
  }

  function setSettingsStatus(message, type) {
    els.settingsStatus.textContent = message || "";
    els.settingsStatus.className = "settings-status" + (type ? " " + type : "");
  }

  function setSettingsBusy(busy) {
    qsa("input, select, button", els.settingsForm).forEach(function (element) {
      element.disabled = busy;
    });

    if (!busy) {
      els.btnSettingsDisconnect.disabled = !state.settings.hasKey;
    }
  }

  function saveSettings(event) {
    event.preventDefault();

    if (!state.server || !state.server.settingsToken) {
      showSettingsUnavailable();
      return;
    }

    var provider = els.settingsProvider.value;
    var model = els.settingsModel.value.trim();
    var baseUrl = els.settingsBaseUrl.value.trim();
    var apiKey = els.settingsApiKey.value.trim();
    var previousProvider = state.settings.provider;
    var previousModel = state.settings.model;

    if (!model) {
      setSettingsStatus("Escribe el modelo.", "error");
      els.settingsModel.focus();
      return;
    }

    if (provider === "compatible" && !baseUrl) {
      setSettingsStatus("La URL base es obligatoria para el proveedor compatible.", "error");
      els.settingsBaseUrl.focus();
      return;
    }

    if (!state.settings.hasKey && !apiKey) {
      setSettingsStatus("Escribe la clave de API.", "error");
      els.settingsApiKey.focus();
      return;
    }

    if (state.settings.hasKey && provider !== state.settings.provider && !apiKey) {
      setSettingsStatus(
        "Al cambiar de proveedor, escribe la clave del nuevo proveedor.",
        "error"
      );
      els.settingsApiKey.focus();
      return;
    }

    setSettingsBusy(true);
    setSettingsStatus("Guardando ajustes…", "");

    fetch("/api/settings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        "x-settings-token": state.server.settingsToken
      },
      body: JSON.stringify({
        provider: provider,
        model: model,
        baseUrl: baseUrl,
        apiKey: apiKey
      })
    })
      .then(function (response) {
        return response
          .json()
          .catch(function () {
            return {};
          })
          .then(function (data) {
            if (!response.ok) {
              throw new Error(data.error || "No se pudieron guardar los ajustes.");
            }
            return data;
          });
      })
      .then(function (data) {
        state.server = Object.assign({}, state.server, {
          configured: data.configured,
          provider: data.provider,
          model: data.model,
          baseUrl: data.baseUrl,
          hasKey: data.hasKey,
          keyHint: data.keyHint,
          message: data.message
        });
        state.api = data.configured ? state.server : null;
        applyApiBodyState();
        fillSettingsForm(data);

        if (data.provider !== previousProvider || data.model !== previousModel) {
          resetChat(true);
        }

        syncApiUi();
        setSettingsBusy(false);
        setSettingsStatus(
          data.configured
            ? "Ajustes guardados. Prueba la conexión para verificar la clave."
            : "Ajustes guardados. La app usará el modo copiar/pegar.",
          data.configured ? "ok" : ""
        );
        toast(
          data.configured
            ? "Ajustes guardados. Prueba la conexión."
            : "Ajustes guardados. Modo copiar/pegar."
        );
      })
      .catch(function (error) {
        setSettingsBusy(false);
        handleSettingsError(error);
      });
  }

  function testSettingsConnection() {
    if (!state.server || !state.server.settingsToken) {
      showSettingsUnavailable();
      return;
    }

    if (!state.settings.hasKey) {
      setSettingsStatus("Guarda una clave antes de probar la conexión.", "");
      return;
    }

    if (els.settingsApiKey.value.trim()) {
      setSettingsStatus("Guarda la nueva clave antes de probar la conexión.", "");
      return;
    }

    if (
      els.settingsProvider.value !== state.settings.provider ||
      els.settingsModel.value.trim() !== state.settings.model ||
      els.settingsBaseUrl.value.trim() !== state.settings.baseUrl
    ) {
      setSettingsStatus("Guarda los cambios antes de probar la conexión.", "");
      return;
    }

    setSettingsBusy(true);
    setSettingsStatus("Probando conexión…", "");

    fetch("/api/settings/test", {
      method: "POST",
      headers: {
        accept: "application/json",
        "x-settings-token": state.server.settingsToken
      }
    })
      .then(function (response) {
        return response
          .json()
          .catch(function () {
            return {};
          })
          .then(function (data) {
            if (!response.ok) {
              throw new Error(data.error || "No se pudo probar la conexión.");
            }
            return data;
          });
      })
      .then(function (data) {
        setSettingsBusy(false);
        setSettingsStatus(
          "Conexión correcta: " +
            providerLabel(data.provider) +
            (data.model ? " · " + data.model : "") +
            ".",
          "ok"
        );
      })
      .catch(function (error) {
        setSettingsBusy(false);
        handleSettingsError(error);
      });
  }

  function disconnectSettings() {
    if (!state.settings.hasKey) return;
    if (!window.confirm("¿Quitar la clave guardada? La app volverá al modo copiar/pegar.")) {
      return;
    }
    if (!state.server || !state.server.settingsToken) {
      showSettingsUnavailable();
      return;
    }

    var provider = state.settings.provider;
    var model = state.settings.model;
    var baseUrl = state.settings.baseUrl;

    if (!provider || !model) {
      setSettingsStatus("No se pudo identificar la configuración guardada.", "error");
      return;
    }

    setSettingsBusy(true);
    setSettingsStatus("Quitando clave…", "");

    fetch("/api/settings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        "x-settings-token": state.server.settingsToken
      },
      body: JSON.stringify({
        provider: provider,
        model: model,
        baseUrl: baseUrl,
        clearKey: true
      })
    })
      .then(function (response) {
        return response
          .json()
          .catch(function () {
            return {};
          })
          .then(function (data) {
            if (!response.ok) {
              throw new Error(data.error || "No se pudo quitar la clave.");
            }
            return data;
          });
      })
      .then(function (data) {
        state.server = Object.assign({}, state.server, {
          configured: false,
          provider: data.provider,
          model: data.model,
          baseUrl: data.baseUrl,
          hasKey: false,
          keyHint: "",
          message: data.message
        });
        state.api = null;
        applyApiBodyState();
        fillSettingsForm(data);
        resetChat(true);
        syncApiUi();
        setSettingsBusy(false);
        setSettingsStatus("Clave eliminada. La app usará el modo copiar/pegar.", "");
        toast("Clave eliminada. Modo copiar/pegar.");
      })
      .catch(function (error) {
        setSettingsBusy(false);
        handleSettingsError(error);
      });
  }

  function closeSettings() {
    els.settingsApiKey.value = "";
    if (typeof els.settingsDialog.close === "function" && els.settingsDialog.open) {
      els.settingsDialog.close();
    } else {
      els.settingsDialog.removeAttribute("open");
    }
  }

  function showSettingsUnavailable() {
    els.settingsForm.classList.add("hidden");
    els.settingsUnavailable.classList.remove("hidden");
    els.settingsLocalOnly.classList.add("hidden");
    els.settingsStaticHelp.classList.remove("hidden");
    setSettingsBusy(false);
  }

  function showSettingsLocalOnly() {
    els.settingsForm.classList.add("hidden");
    els.settingsUnavailable.classList.add("hidden");
    els.settingsLocalOnly.classList.remove("hidden");
    els.settingsStaticHelp.classList.remove("hidden");
    setSettingsBusy(false);
  }

  function handleSettingsError(error) {
    var message = error && error.message ? error.message : "No se pudo completar la operación.";

    if (/Failed to fetch|NetworkError|Load failed/i.test(message)) {
      state.server = null;
      state.api = null;
      applyApiBodyState();
      showSettingsUnavailable();
      return;
    }

    setSettingsStatus(message, "error");
  }

  /* ---------------- Revisión ---------------- */

  function toReview() {
    var response = els.aiResponse.value.trim();

    if (response.length < 20) {
      els.responseError.textContent = "Pega la respuesta completa de la IA (al menos un párrafo).";
      els.responseError.classList.remove("hidden");
      els.aiResponse.focus();
      return;
    }

    clearResponseError();
    state.response = response;

    var text = response;
    if (state.isDemo && !/datos ficticios/i.test(text)) {
      text = "CASO DE DEMOSTRACIÓN CON DATOS FICTICIOS\n\n" + text;
    }

    state.output = Core.ensureAiLabel(text);
    state.saved = false;

    els.reviewBack.setAttribute("data-back", state.aiGenerated ? "compose" : "prompt");
    els.reviewBack.textContent = state.aiGenerated ? "← Volver a los datos" : "← Volver al prompt";

    els.signatureDocType.textContent = state.template ? state.template.name : "Documento";
    els.signatureDocDate.textContent =
      state.values && state.values.fecha ? Core.formatDate(state.values.fecha) : "____";

    els.aiEditPanel.classList.toggle("hidden", !state.api);
    els.aiEditInstruction.value = "";
    els.aiEditStatus.className = "settings-status";
    els.aiEditStatus.textContent = "";
    showReviewAISummary();

    renderDoc(state.output);
    renderChecklist(state.aiChecklist);
    updateReviewMeta();
    showView("review");
  }

  function showReviewAISummary() {
    if (!state.aiGenerated) {
      els.aiReviewSummary.classList.add("hidden");
      els.aiReviewSummary.textContent = "";
      return;
    }

    var parts = [];
    if (state.aiSummary) parts.push(state.aiSummary);
    if (state.aiPending.length) {
      parts.push("Pendientes: " + state.aiPending.join(", ") + ".");
    }

    els.aiReviewSummary.textContent =
      "La IA preparó este borrador." + (parts.length ? " " + parts.join(" ") : "");
    els.aiReviewSummary.classList.remove("hidden");
  }

  function clearResponseError() {
    els.responseError.classList.add("hidden");
    els.responseError.textContent = "";
  }

  function renderDoc(text) {
    els.docBody.innerHTML = highlightPending(text);
  }

  function highlightPending(text) {
    var escaped = Core.escapeHtml(text);
    return escaped.replace(
      /(\[[^\]\n]*PENDIENTE[^\]\n]*\]|\bPENDIENTE DE CONFIRMAR\b)/gi,
      function (match) {
        return '<mark class="pending">' + match + "</mark>";
      }
    );
  }

  function renderChecklist(aiItems) {
    els.checklist.innerHTML = "";

    var template = state.template;
    var baseItems = template && Array.isArray(template.verification) ? template.verification : [];
    var extraItems = Array.isArray(aiItems) ? aiItems : state.aiChecklist || [];
    var items = [];
    var seen = new Set();

    baseItems.concat(extraItems).forEach(function (text) {
      var value = String(text || "").trim();
      var key = value.toLowerCase();
      if (!value || seen.has(key)) return;
      seen.add(key);
      items.push(value);
    });

    var fragment = document.createDocumentFragment();

    items.forEach(function (text) {
      var label = document.createElement("label");
      label.className = "check-item";

      var input = document.createElement("input");
      input.type = "checkbox";

      var span = document.createElement("span");
      span.textContent = text;

      label.appendChild(input);
      label.appendChild(span);
      fragment.appendChild(label);
    });

    els.checklist.appendChild(fragment);
    updateChecklistProgress();
  }

  function updateChecklistProgress() {
    var boxes = qsa('input[type="checkbox"]', els.checklist);
    var done = boxes.filter(function (box) {
      return box.checked;
    }).length;

    els.checklistProgress.textContent = done + " de " + boxes.length;

    if (boxes.length > 0 && done === boxes.length) {
      toast("Lista completa. Recuerda que la aprobación se realiza fuera de la herramienta.");
    }
  }

  var reviewMetaTimer = null;

  function scheduleReviewMeta() {
    if (reviewMetaTimer) window.clearTimeout(reviewMetaTimer);
    reviewMetaTimer = window.setTimeout(updateReviewMeta, 350);
  }

  function updateReviewMeta() {
    var text = els.docBody.innerText.trim();
    var pending = Core.findPending(text);

    els.pendingSummary.innerHTML = "";

    if (!pending.length) {
      els.pendingSummary.className = "pending-summary is-clear";
      els.pendingSummary.textContent =
        "No se detectan campos [PENDIENTE] en el texto. Verifica igualmente cada dato con los registros de la Junta.";
    } else {
      els.pendingSummary.className = "pending-summary";

      var strong = document.createElement("strong");
      strong.textContent =
        pending.length + (pending.length === 1 ? " marca pendiente:" : " marcas pendientes:");
      els.pendingSummary.appendChild(strong);

      var unique = [];
      var seen = new Set();
      pending.forEach(function (token) {
        var key = token.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          unique.push(token);
        }
      });

      unique.slice(0, 8).forEach(function (token) {
        var chip = document.createElement("span");
        chip.className = "pending-chip";
        chip.textContent = token;
        els.pendingSummary.appendChild(chip);
      });

      if (unique.length > 8) {
        var more = document.createElement("span");
        more.className = "pending-chip";
        more.textContent = "+" + (unique.length - 8) + " más";
        els.pendingSummary.appendChild(more);
      }
    }

    var findings = Core.detectPersonalData(text);
    if (findings.length) {
      els.reviewPrivacy.textContent =
        "El borrador contiene posibles datos personales (" +
        describeFindings(findings) +
        "). Antes de compartir la evidencia, retíralos o anonimízalos.";
      els.reviewPrivacy.classList.remove("hidden");
    } else {
      els.reviewPrivacy.classList.add("hidden");
      els.reviewPrivacy.textContent = "";
    }
  }

  function setAIEditStatus(message, type) {
    els.aiEditStatus.textContent = message || "";
    els.aiEditStatus.className = "settings-status" + (type ? " " + type : "");
  }

  function applyAIEdit() {
    if (!state.api || !state.template) {
      setAIEditStatus("La IA conectada no está disponible.", "error");
      return;
    }

    var instruction = els.aiEditInstruction.value.trim();
    var document = els.docBody.innerText.trim();

    if (!instruction) {
      setAIEditStatus("Escribe el cambio que quieres aplicar.", "error");
      els.aiEditInstruction.focus();
      return;
    }

    if (document.length < 20) {
      setAIEditStatus("El documento es demasiado corto para ajustarlo.", "error");
      return;
    }

    els.btnAiEdit.disabled = true;
    els.btnAiEdit.textContent = "Aplicando…";
    setAIEditStatus("La IA está ajustando el documento…", "");

    fetch("/api/agent/edit", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        templateId: state.template.id,
        document: document,
        instruction: instruction
      })
    })
      .then(parseAIResponse)
      .then(function (data) {
        var updated = Core.ensureAiLabel(data.document);
        if (state.isDemo && !/datos ficticios/i.test(updated)) {
          updated = "CASO DE DEMOSTRACIÓN CON DATOS FICTICIOS\n\n" + updated;
        }

        state.output = updated;
        state.saved = false;

        renderDoc(state.output);
        els.aiEditInstruction.value = "";
        els.btnAiEdit.disabled = false;
        els.btnAiEdit.textContent = "Aplicar cambio";

        var changes = Array.isArray(data.changes) ? data.changes : [];
        setAIEditStatus(
          "Cambio aplicado." + (changes.length ? " " + changes.join(" ") : ""),
          "ok"
        );

        state.aiPending = [];
        showReviewAISummary();
        renderChecklist(state.aiChecklist);
        updateReviewMeta();
        toast("Cambio aplicado con IA. Vuelve a revisar el documento.");
      })
      .catch(function (error) {
        els.btnAiEdit.disabled = false;
        els.btnAiEdit.textContent = "Aplicar cambio";
        setAIEditStatus(error.message || "No se pudo aplicar el cambio.", "error");
      });
  }

  function refreshHighlight() {
    var text = els.docBody.innerText.trim();
    if (!text) return;
    renderDoc(text);
    updateReviewMeta();
    toast("Resaltado actualizado.");
  }

  /* ---------------- Exportar ---------------- */

  function copyDocument() {
    var text = Core.buildExportText(els.docBody.innerText);
    copyText(text, "Borrador copiado con la etiqueta «Hecho con IA».");
  }

  function downloadDocument() {
    var text = Core.buildExportText(els.docBody.innerText);
    var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");

    link.href = url;
    link.download = Core.buildFilename(state.template, state.values);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);

    state.saved = true;
    toast("Documento descargado como borrador.");
  }

  function copyText(text, successMessage) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () {
          toast(successMessage);
        },
        function () {
          fallbackCopy(text, successMessage);
        }
      );
      return;
    }

    fallbackCopy(text, successMessage);
  }

  function fallbackCopy(text, successMessage) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    document.body.appendChild(area);
    area.select();

    var copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }

    area.remove();
    toast(copied ? successMessage : "No se pudo copiar. Selecciona el texto y usa Ctrl+C.");
  }

  function toast(message) {
    if (toastTimer) window.clearTimeout(toastTimer);
    els.toast.textContent = message;
    els.toast.classList.add("show");
    toastTimer = window.setTimeout(function () {
      els.toast.classList.remove("show");
    }, 3200);
  }

  function openHelp() {
    if (!els.helpDialog) return;

    if (typeof els.helpDialog.showModal === "function") {
      if (!els.helpDialog.open) els.helpDialog.showModal();
    } else {
      els.helpDialog.setAttribute("open", "");
    }
  }

  function closeHelp() {
    if (typeof els.helpDialog.close === "function") {
      els.helpDialog.close();
    } else {
      els.helpDialog.removeAttribute("open");
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
