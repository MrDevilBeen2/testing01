/* Local-only SMS failure simulator. The only network read is this site's static JSON config. */
(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const form = $("#test-form"), phone = $("#phone"), countInput = $("#batch-count");
  const start = $("#start-btn"), attemptedEl = $("#attempted"), failedEl = $("#failed");
  const logs = $("#log-list"), state = $("#config-state");
  let registry = null, attempted = 0, failed = 0, running = false;

  const validNumber = value => /^\+8801[3-9]\d{8}$/.test(value.trim());

  function addFailure(providerName, number, index) {
    logs.querySelector(".empty")?.remove();
    const item = document.createElement("div");
    item.className = "failure-entry";
    const top = document.createElement("strong");
    top.textContent = `#${index} · ${providerName}`;
    const detail = document.createElement("span");
    detail.textContent = `${number} — SMS পাঠানো ব্যর্থ (Demo API)`;
    const time = document.createElement("small");
    time.textContent = new Date().toLocaleTimeString();
    item.append(top, detail, time);
    logs.prepend(item);
  }

  async function loadConfig() {
    try {
      const response = await fetch("./Sms%20Api.json", {cache:"no-store"});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.mode !== "local-simulation-only" || data.network_sms_enabled !== false ||
          !Array.isArray(data.providers) || !data.providers.length ||
          data.providers.some(p => !p.enabled || !String(p.endpoint).startsWith("mock://"))) {
        throw new Error("Invalid demo API configuration.");
      }
      registry = data;
      start.disabled = false;
      state.textContent = `${data.providers.length}টি Demo API লোড হয়েছে। সব attempt কেবল local simulation।`;
    } catch (error) {
      state.textContent = `Demo API list লোড হয়নি: ${error.message}`;
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (running || !registry) return;
    const number = phone.value.trim();
    if (!validNumber(number)) {
      phone.setCustomValidity("সঠিক বাংলাদেশি নম্বর দিন: +8801XXXXXXXXX");
      phone.reportValidity(); phone.setCustomValidity(""); return;
    }
    const total = Number.parseInt(countInput.value, 10);
    if (!Number.isInteger(total) || total < 1 || total > Math.min(25, registry.limits.batch_max)) {
      countInput.setCustomValidity("১ থেকে ২৫-এর মধ্যে সংখ্যা দিন।");
      countInput.reportValidity(); countInput.setCustomValidity(""); return;
    }

    running = true; start.disabled = true; attempted = 0; failed = 0;
    attemptedEl.textContent = "0"; failedEl.textContent = "0";
    logs.replaceChildren();
    for (let i = 0; i < total; i++) {
      // Deterministic mock failure; no provider endpoint is contacted.
      const provider = registry.providers[i % registry.providers.length];
      attempted++; failed++;
      attemptedEl.textContent = String(attempted);
      failedEl.textContent = String(failed);
      addFailure(provider.name, number, attempted);
      await new Promise(resolve => window.setTimeout(resolve, registry.limits.batch_interval_ms));
    }
    running = false; start.disabled = false;
    state.textContent = `সম্পন্ন: ${attempted}টি demo attempt, ${failed}টি ব্যর্থ। বাস্তবে কোনো SMS পাঠানো হয়নি।`;
  });

  loadConfig();
})();