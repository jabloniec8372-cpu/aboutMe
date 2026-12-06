
document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("#job-form");
  if (!form) return;
  const steps = [...document.querySelectorAll(".form-section")];
  const bars = [...document.querySelectorAll(".step-tab")];
  let current = 0;

  function getClientSubmissionId(){
    const key = "werkcrew_current_submission_id";
    let value = sessionStorage.getItem(key);
    if (!value) {
      value = (crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : `web-${Date.now()}-${Math.random().toString(36).slice(2,12)}`;
      sessionStorage.setItem(key, value);
    }
    return value;
  }
  let lastEstimate = {low:null, high:null, partial:false, pending:[]};

  const serviceBox = document.querySelector("#service-options");
  const estimateBox = document.querySelector("#estimate-box");
  const estimateValue = document.querySelector("#estimate-value");
  const quantityArea = document.querySelector("#quantity-area");

  const GROUP_ORDER = [
    "Painting & Surfaces",
    "Plaster & Drywall",
    "Tiling & Waterproofing",
    "Sanitary & Bathroom",
    "Demolition & Support"
  ];

  function renderServices(){
    serviceBox.innerHTML = "";
    for (const group of GROUP_ORDER) {
      const items = window.WERKCREW_SERVICES.filter(s => s.group === group);
      const details = document.createElement("details");
      details.className = "service-group";
      if (group === "Painting & Surfaces") details.open = true;
      details.innerHTML = `<summary>${group}<span class="hint">${items.length} services</span></summary><div class="service-group-body"><div class="check-grid"></div></div>`;
      const grid = details.querySelector(".check-grid");

      items.forEach(s => {
        const label = document.createElement("label");
        label.className = "check-card";
        label.innerHTML = `
          <input type="checkbox" name="services" value="${s.sku}"
            data-price="${s.price}" data-unit="${s.unit}"
            data-exclusive-group="${s.exclusiveGroup || ""}">
          <span><strong>${s.name}</strong><br><span class="hint">from €${s.price}/${s.unit}</span></span>`;
        grid.appendChild(label);
      });
      serviceBox.appendChild(details);
    }
  }
  renderServices();

  function selectedServices(){
    return [...form.querySelectorAll("input[name='services']:checked")];
  }

  function enforceExclusive(changed){
    const group = changed.dataset.exclusiveGroup;
    if (!group || !changed.checked) return;
    form.querySelectorAll(`input[name='services'][data-exclusive-group="${group}"]`).forEach(cb => {
      if (cb !== changed) cb.checked = false;
    });
  }

  function renderQuantities(){
    const selected = selectedServices();
    quantityArea.innerHTML = "";
    selected.forEach(cb => {
      const service = window.WERKCREW_SERVICES.find(s => s.sku === cb.value);
      const div = document.createElement("div");
      div.className = "field";
      div.innerHTML = `
        <label>${service.name} — quantity if known</label>
        <input type="number" step="0.1" min="0" name="qty__${service.sku}"
          placeholder="${service.unit}" data-sku="${service.sku}">
        <div class="hint">Optional. Leave blank if you do not know yet.</div>`;
      quantityArea.appendChild(div);
    });
    updateEstimate();
  }

  function calcEstimate(){
    let total = 0;
    let entered = 0;
    const pending = [];
    for (const cb of selectedServices()) {
      const qty = form.querySelector(`[name="qty__${CSS.escape(cb.value)}"]`);
      if (qty && qty.value && Number(qty.value) > 0) {
        total += Number(qty.value) * Number(cb.dataset.price);
        entered++;
      } else {
        const s = window.WERKCREW_SERVICES.find(x => x.sku === cb.value);
        pending.push(s.name);
      }
    }
    if (!entered || total <= 0) return {low:null, high:null, partial:false, pending};
    const low = Math.round(total / 10) * 10;
    const high = Math.round(total * 1.18 / 10) * 10;
    return {low, high, partial: pending.length > 0, pending};
  }

  function updateEstimate(){
    lastEstimate = calcEstimate();
    if (lastEstimate.low == null) {
      estimateBox.style.display = "none";
      return;
    }
    estimateBox.style.display = "block";
    estimateValue.textContent = `€${lastEstimate.low.toLocaleString()}–€${lastEstimate.high.toLocaleString()}`;
    const label = estimateBox.querySelector(".small");
    label.textContent = lastEstimate.partial
      ? "Partial indicative range based only on services with entered quantities"
      : "Indicative starting range based on selected services and entered quantities";

    let warning = estimateBox.querySelector(".estimate-warning");
    if (!warning) {
      warning = document.createElement("div");
      warning.className = "estimate-warning";
      estimateBox.appendChild(warning);
    }
    warning.textContent = lastEstimate.partial
      ? `Not yet included: ${lastEstimate.pending.join(", ")}.`
      : "";
  }

  form.addEventListener("change", e => {
    if (e.target.name === "services") {
      enforceExclusive(e.target);
      renderQuantities();
    }
    if (e.target.name && e.target.name.startsWith("qty__")) updateEstimate();
  });
  form.addEventListener("input", e => {
    if (e.target.name && e.target.name.startsWith("qty__")) updateEstimate();
    if (e.target.classList && e.target.classList.contains("invalid")) {
      e.target.classList.remove("invalid");
      const host = e.target.closest(".field") || e.target.closest(".check-card") || e.target.parentElement;
      if (host) host.querySelectorAll(".field-error").forEach(el => el.remove());
    }
  });
  form.addEventListener("change", e => {
    if (e.target.classList && e.target.classList.contains("invalid")) {
      e.target.classList.remove("invalid");
      const host = e.target.closest(".field") || e.target.closest(".check-card") || e.target.parentElement;
      if (host) host.querySelectorAll(".field-error").forEach(el => el.remove());
    }
  });

  function showStep(idx, scrollToForm = true){
    current = Math.max(0, Math.min(idx, steps.length - 1));
    steps.forEach((s,i) => s.classList.toggle("active", i === current));
    bars.forEach((b,i) => {
      b.classList.toggle("active", i === current);
      b.classList.toggle("done", i < current);
    });
    if (current === steps.length - 1) renderReview();

    if (scrollToForm) {
      const formShell = document.querySelector(".form-shell");
      if (formShell) {
        setTimeout(() => {
          formShell.scrollIntoView({behavior:"smooth", block:"start"});
        }, 0);
      }
    }
  }

  function validateCurrent(){
    const required = steps[current].querySelectorAll("[required]");
    for (const el of required) {
      if (!el.checkValidity()) {
        el.reportValidity();
        return false;
      }
    }
    if (current === 1 && selectedServices().length === 0) {
      alert("Please select at least one service.");
      return false;
    }
    return true;
  }

  document.querySelectorAll("[data-next]").forEach(btn => btn.addEventListener("click", () => {
    showStep(current + 1);
  }));
  document.querySelectorAll("[data-prev]").forEach(btn => btn.addEventListener("click", () => showStep(current - 1)));

  document.querySelectorAll("[data-step-jump]").forEach(btn => {
    btn.addEventListener("click", () => {
      const target = Number(btn.dataset.stepJump);
      if (Number.isInteger(target)) showStep(target);
    });
  });

  function buildPayload(){
    const fd = new FormData(form);
    const services = selectedServices().map(cb => {
      const s = window.WERKCREW_SERVICES.find(x => x.sku === cb.value);
      const qty = form.querySelector(`[name="qty__${CSS.escape(cb.value)}"]`);
      return {
        sku: s.sku,
        name: s.name,
        quantity: qty && qty.value ? Number(qty.value) : null,
        unit: s.unit
      };
    });

    const cfg = window.WERKCREW_CONFIG || {};
    return {
      contract_version: cfg.intakeContractVersion || "website-intake-v1",
      client_submission_id: getClientSubmissionId(),
      intake_source: "WEBSITE",
      submitted_at_client: new Date().toISOString(),
      client: {
        full_name: fd.get("full_name"),
        phone: fd.get("phone"),
        email: fd.get("email") || null,
        preferred_contact_channel: fd.get("preferred_contact_channel")
      },
      job: {
        address: fd.get("address"),
        city: fd.get("city"),
        postal_code: fd.get("postal_code"),
        services,
        description: fd.get("description"),
        desired_start_date: fd.get("desired_start_date") || null,
        hard_deadline: fd.get("hard_deadline") || null,
        flexibility: fd.get("flexibility"),
        delivery_preference: fd.get("delivery_preference"),
        materials: fd.get("materials"),
        known_issues: fd.getAll("known_issues"),
        access_note: fd.get("access_note") || null,
        additional_notes: fd.get("additional_notes") || null
      },
      evidence: {
        photo_file_names: [...(form.querySelector("[name='photos']").files || [])].map(f => f.name),
        photo_count: [...(form.querySelector("[name='photos']").files || [])].length
      },
      indicative_estimate: lastEstimate.low == null ? null : {
        low_eur: lastEstimate.low,
        high_eur: lastEstimate.high,
        partial: lastEstimate.partial,
        pending_services: lastEstimate.pending
      },
      consent: fd.get("consent") === "on"
    };
  }

  function humanDate(v){
    if (!v) return "Not specified";
    const [y,m,d] = v.split("-");
    return `${d}.${m}.${y}`;
  }

  function prettyEnum(v){
    return String(v || "").replaceAll("_"," ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  }

  function renderReview(){
    lastEstimate = calcEstimate();
    const p = buildPayload();
    const photos = p.evidence.photo_file_names.length
      ? p.evidence.photo_file_names.map(esc).join(", ")
      : "No photos added";
    const issues = p.job.known_issues.length ? p.job.known_issues.map(prettyEnum).join(", ") : "None reported";
    const estimate = p.indicative_estimate
      ? `€${p.indicative_estimate.low_eur.toLocaleString()}–€${p.indicative_estimate.high_eur.toLocaleString()}${p.indicative_estimate.partial ? " (partial)" : ""}`
      : "Not calculated";

    document.querySelector("#review").innerHTML = `
      <div class="review-grid">
        <div class="card">
          <strong>Customer</strong>
          <p>${esc(p.client.full_name)}<br>${esc(p.client.phone)}<br>${esc(p.client.email || "No email")}</p>
          <div class="hint">Preferred contact: ${esc(prettyEnum(p.client.preferred_contact_channel))}</div>
        </div>
        <div class="card">
          <strong>Job location</strong>
          <p>${esc(p.job.address)}<br>${esc(p.job.postal_code)} ${esc(p.job.city)}</p>
        </div>

        <div class="card wide">
          <strong>Scope</strong>
          <ul class="review-list">
            ${p.job.services.map(s => `<li>${esc(s.name)}${s.quantity ? ` — ${s.quantity} ${esc(s.unit)}` : " — quantity not specified"}</li>`).join("")}
          </ul>
          <p>${esc(p.job.description)}</p>
        </div>

        <div class="card">
          <strong>Timing</strong>
          <p>Preferred start: ${esc(humanDate(p.job.desired_start_date))}<br>
          Hard deadline: ${esc(humanDate(p.job.hard_deadline))}<br>
          Flexibility: ${esc(prettyEnum(p.job.flexibility))}<br>
          Delivery: ${esc(prettyEnum(p.job.delivery_preference))}</p>
        </div>

        <div class="card">
          <strong>Materials & indicative price</strong>
          <p>Materials: ${esc(prettyEnum(p.job.materials))}<br>
          Estimate: <strong>${esc(estimate)}</strong></p>
          ${p.indicative_estimate && p.indicative_estimate.partial ? `<div class="hint">Some selected services are not included because no quantity was entered.</div>` : ""}
        </div>

        <div class="card wide">
          <strong>Site notes & evidence</strong>
          <p>Known issues: ${esc(issues)}<br>
          Access note: ${esc(p.job.access_note || "None")}<br>
          Photos: ${photos}</p>
          ${p.job.additional_notes ? `<p><strong>Additional notes:</strong><br>${esc(p.job.additional_notes)}</p>` : ""}
        </div>
      </div>`;
  }

  function esc(v){
    return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[c]));
  }

  function clearValidationErrors(){
    form.querySelectorAll(".field-error").forEach(el => el.remove());
    form.querySelectorAll(".invalid").forEach(el => el.classList.remove("invalid"));
    const banner = form.querySelector(".validation-banner");
    if (banner) banner.classList.remove("show");
  }

  function englishErrorFor(el){
    if (!el) return "Please complete this required field.";
    if (el.type === "checkbox") return "Please tick this box to continue.";
    if (el.type === "email" && el.value && !el.validity.valid) return "Please enter a valid email address.";
    if (el.name === "full_name") return "Please enter your full name.";
    if (el.name === "phone") return "Please enter your phone number.";
    if (el.name === "address") return "Please enter the job address.";
    if (el.name === "postal_code") return "Please enter the postal code.";
    if (el.name === "city") return "Please enter the city.";
    if (el.name === "description") return "Please describe the job.";
    if (el.name === "preferred_contact_channel") return "Please choose your preferred contact method.";
    return "Please complete this required field.";
  }

  function showEnglishError(el, message){
    if (!el) return;
    el.classList.add("invalid");
    const host = el.closest(".field") || el.closest(".check-card") || el.parentElement;
    if (host) {
      const error = document.createElement("div");
      error.className = "field-error";
      error.textContent = message;
      host.appendChild(error);
    }
    el.scrollIntoView({behavior:"smooth", block:"center"});
    if (typeof el.focus === "function") setTimeout(() => el.focus(), 250);
  }

  function findFirstInvalidStep(){
    // Required HTML fields.
    for (let i = 0; i < steps.length; i++) {
      const required = steps[i].querySelectorAll("[required]");
      for (const el of required) {
        if (!el.checkValidity()) return {step:i, el};
      }
    }
    // Business requirement: at least one service.
    if (selectedServices().length === 0) {
      return {step:1, el:null, message:"Please select at least one service."};
    }
    return null;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    clearValidationErrors();
    const invalid = findFirstInvalidStep();
    if (invalid) {
      showStep(invalid.step);
      setTimeout(() => {
        if (invalid.el) {
          showEnglishError(invalid.el, englishErrorFor(invalid.el));
        } else if (invalid.message) {
          alert(invalid.message);
        }
      }, 250);
      return;
    }

    lastEstimate = calcEstimate();
    const cfg = window.WERKCREW_CONFIG || {};
    const payload = buildPayload();
    const requestId = `WEB-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${Math.random().toString(36).slice(2,8).toUpperCase()}`;

    try {
      if (cfg.intakeMode === "live" && cfg.intakeApiUrl) {
        const data = new FormData(form);
        data.append("payload_json", JSON.stringify(payload));
        const response = await fetch(cfg.intakeApiUrl, {method:"POST", body:data});
        if (!response.ok) throw new Error(`Intake API returned ${response.status}`);
        const result = await response.json().catch(() => ({}));
        showSuccess(result.job_request_id || requestId, payload);
      } else {
        localStorage.setItem(`werkcrew_demo_${requestId}`, JSON.stringify(payload));
        showSuccess(requestId, payload, true);
      }
    } catch (err) {
      alert("The request could not be submitted. Please try again or contact Klarwerk directly.");
      console.error(err);
    }
  });

  function showSuccess(id, payload, demo=false){
    form.style.display = "none";
    const success = document.querySelector("#success");
    success.classList.add("show");
    document.querySelector("#request-id").textContent = id;
    sessionStorage.removeItem("werkcrew_current_submission_id");
    if (demo) document.querySelector("#demo-note").style.display = "block";
    if (new URLSearchParams(location.search).get("debug") === "1") {
      const dbg = document.querySelector("#debug-payload");
      dbg.style.display = "block";
      dbg.textContent = JSON.stringify(payload, null, 2);
    }
  }

  showStep(0, false);
});
