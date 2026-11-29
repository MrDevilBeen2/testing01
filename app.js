/* SMS API Demo Lab
 * The only fetch() below reads this site's own static JSON config.
 * Provider endpoints must remain mock:// in this browser-only demo.
 * No SMS provider requests, external proxy connections or live credentials.
 */
(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const form = $("#test-form"), phone = $("#phone"), provider = $("#provider");
  const message = $("#message"), batchCount = $("#batch-count");
  const sendButton = $("#send-btn"), loopButton = $("#loop-btn");
  const stopButton = $("#stop-btn"), clearButton = $("#clear-btn");
  const countEl = $("#count"), successEl = $("#success");
  const batchState = $("#batch-state"), proxyState = $("#proxy-state");
  const limitText = $("#limit-text"), configState = $("#config-state");
  const logList = $("#log-list"), logState = $("#log-state");

  let registry = null, eventCount = 0, successCount = 0;
  let batchTimer = null, batchRemaining = 0, relayCursor = 0;

  const validBdFormat = value => /^\+8801[3-9]\d{8}$/.test(value.trim());

  function updateMetrics() {
    const max = registry?.limits?.max_events_per_session ?? 0;
    countEl.textContent = String(eventCount);
    successEl.textContent = String(successCount);
    limitText.textContent = `Demo allowance: ${eventCount} / ${max} events this page session`;
    const blocked = !registry || eventCount >= max;
    sendButton.disabled = blocked || Boolean(batchTimer);
    loopButton.disabled = blocked || Boolean(batchTimer);
    batchState.textContent = batchTimer ? "Running" : "No";
  }

  function addLog(request, relay, outcome) {
    logList.querySelector(".empty")?.remove();
    const row = document.createElement("div");
    row.className = "log-row";
    const time = document.createElement("time");
    time.textContent = new Date().toLocaleTimeString();
    const details = document.createElement("div");
    details.className = "log-provider";
    const title = document.createElement("strong");
    title.textContent = request.provider.name;
    const sub = document.createElement("small");
    sub.textContent = `${request.destination} · ${relay.id} (${relay.display_ip}) · ${outcome}`;
    details.append(title, sub);
    const result = document.createElement("span");
    result.className = "result";
    result.textContent = outcome === "simulated accepted" ? "MOCK 202" : "MOCK 422";
    row.append(time, details, result);
    logList.prepend(row);
  }

  function validateRequest() {
    const destination = phone.value.trim();
    if (!validBdFormat(destination)) {
      phone.setCustomValidity("Enter a Bangladesh mobile number in +8801XXXXXXXXX format.");
      phone.reportValidity(); phone.setCustomValidity(""); return null;
    }
    if (!message.value.trim()) {
      message.setCustomValidity("Enter a sample message for the simulation.");
      message.reportValidity(); message.setCustomValidity(""); return null;
    }
    const selected = registry.providers.find(item =>
      item.id === provider.value && item.enabled && item.endpoint.startsWith("mock://"));
    if (!selected) {
      configState.textContent = "No enabled mock provider selected. Check Sms Api.json.";
      return null;
    }
    return { destination, provider: selected, sample: message.value.trim() };
  }

  function runMockAdapter(request) {
    if (eventCount >= registry.limits.max_events_per_session) return false;
    const relay = registry.proxy_profiles[relayCursor % registry.proxy_profiles.length];
    relayCursor += 1;
    eventCount += 1;
    const accepted = request.provider.response_profile === "success" ||
      (request.provider.response_profile === "mixed" && eventCount % 4 !== 0);
    if (accepted) successCount += 1;
    addLog(request, relay, accepted ? "simulated accepted" : "simulated rejection");
    proxyState.textContent = relay.id;
    logState.textContent = "LOCAL MOCK RESPONSE";
    updateMetrics();
    return true;
  }

  function stopBatch(status = "BATCH STOPPED") {
    if (batchTimer !== null) window.clearInterval(batchTimer);
    batchTimer = null; batchRemaining = 0; stopButton.disabled = true;
    logState.textContent = status; updateMetrics();
  }

  async function loadRegistry() {
    try {
      // Same-origin static configuration read; not an SMS/API request.
      const response = await fetch("./Sms%20Api.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.mode !== "local-simulation-only" || data.network_sms_enabled !== false)
        throw new Error("Unsupported configuration mode.");
      if (!Array.isArray(data.providers) || !data.providers.length ||
          !Array.isArray(data.proxy_profiles) || !data.proxy_profiles.length ||
          !Number.isInteger(data.limits?.max_events_per_session) ||
          !Number.isInteger(data.limits?.batch_max) ||
          !Number.isInteger(data.limits?.batch_interval_ms) ||
          data.limits.max_events_per_session < 1 ||
          data.limits.max_events_per_session > 25 ||
          data.limits.batch_max < 1 || data.limits.batch_max > 25 ||
          data.limits.batch_interval_ms < 500)
        throw new Error("Missing or unsafe provider registry / limits.");
      if (data.providers.some(p => p.enabled && !String(p.endpoint).startsWith("mock://")))
        throw new Error("Only mock:// provider endpoints are allowed in this frontend.");
      registry = data;
      provider.replaceChildren();
      data.providers.filter(p => p.enabled).forEach(item => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = `${item.name} · ${item.region}`;
        provider.append(option);
      });
      if (!provider.options.length) throw new Error("No enabled demo providers in JSON.");
      provider.disabled = false;
      batchCount.max = String(Math.min(25, data.limits.batch_max));
      configState.textContent = `Loaded ${provider.options.length} demo providers and ${data.proxy_profiles.length} simulated relay profiles from Sms Api.json.`;
      updateMetrics();
    } catch (error) {
      registry = null; provider.disabled = true;
      provider.replaceChildren(new Option("Demo config unavailable", ""));
      configState.textContent = `Configuration error: ${error.message}. Open via GitHub Pages or a local web server.`;
      logState.textContent = "CONFIG ERROR"; updateMetrics();
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (batchTimer || !registry) return;
    const request = validateRequest();
    if (request) runMockAdapter(request);
  });

  loopButton.addEventListener("click", () => {
    if (batchTimer || !registry) return;
    const request = validateRequest();
    if (!request) return;
    const requested = Number.parseInt(batchCount.value, 10);
    const maxBatch = Math.min(25, registry.limits.batch_max);
    if (!Number.isInteger(requested) || requested < 1 || requested > maxBatch) {
      batchCount.setCustomValidity(`Choose between 1 and ${maxBatch} demo events.`);
      batchCount.reportValidity(); batchCount.setCustomValidity(""); return;
    }
    batchRemaining = Math.min(requested, registry.limits.max_events_per_session - eventCount);
    if (batchRemaining <= 0) return;
    stopButton.disabled = false; logState.textContent = "BATCH RUNNING";
    runMockAdapter(request); batchRemaining -= 1;
    if (batchRemaining <= 0) { stopBatch("BATCH COMPLETE"); return; }
    batchTimer = window.setInterval(() => {
      if (batchRemaining <= 0 || eventCount >= registry.limits.max_events_per_session) {
        stopBatch("BATCH COMPLETE"); return;
      }
      runMockAdapter(request); batchRemaining -= 1;
      if (batchRemaining <= 0 || eventCount >= registry.limits.max_events_per_session)
        stopBatch("BATCH COMPLETE");
    }, registry.limits.batch_interval_ms);
    updateMetrics();
  });

  stopButton.addEventListener("click", () => stopBatch("BATCH STOPPED"));
  clearButton.addEventListener("click", () => {
    stopBatch("LOGS CLEARED"); logList.replaceChildren();
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Logs cleared. The page-session allowance is unchanged.";
    logList.append(empty);
  });
  stopButton.disabled = true;
  loadRegistry();
})();
