/* SMS API Demo Lab
 * Reads the local Sms Api.json registry and runs mock adapters only.
 * The JSON file is configuration data, never executable code.
 * No SMS provider calls, proxy connections, XHR, sockets or live credentials.
 */
(() => {
  "use strict";
  const form = document.querySelector("#test-form");
  const phone = document.querySelector("#phone");
  const provider = document.querySelector("#provider");
  const message = document.querySelector("#message");
  const batchCount = document.querySelector("#batch-count");
  const sendButton = document.querySelector("#send-btn");
  const loopButton = document.querySelector("#loop-btn");
  const stopButton = document.querySelector("#stop-btn");
  const clearButton = document.querySelector("#clear-btn");
  const countEl = document.querySelector("#count");
  const successEl = document.querySelector("#success");
  const batchState = document.querySelector("#batch-state");
  const proxyState = document.querySelector("#proxy-state");
  const limitText = document.querySelector("#limit-text");
  const configState = document.querySelector("#config-state");
  const logList = document.querySelector("#log-list");
  const logState = document.querySelector("#log-state");

  let registry = null;
  let eventCount = 0;
  let successCount = 0;
  let batchTimer = null;
  let batchRemaining = 0;
  let relayCursor = 0;

  const validBdFormat = value => /^\\+8801[3-9]\\d{8}$/.test(value.trim());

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
    const empty = logList.querySelector(".empty");
    if (empty) empty.remove();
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
    result.textContent = "MOCK 200";
    row.append(time, details, result);
    logList.prepend(row);
  }

  function validateRequest() {
    const destination = phone.value.trim();
    if (!validBdFormat(destination)) {
      phone.setCustomValidity("Enter a Bangladesh mobile number in +8801XXXXXXXXX format.");
      phone.reportValidity();
      phone.setCustomValidity("");
      return null;
    }
    if (!message.value.trim()) {
      message.setCustomValidity("Enter a sample message for the simulation.");
      message.reportValidity();
      message.setCustomValidity("");
      return null;
    }
    const selected = registry.providers.find(item => item.id === provider.value && item.enabled && item.endpoint.startsWith("mock://"));
    if (!selected) {
      configState.textContent = "No enabled mock provider selected. Check Sms Api.json.";
      return null;
    }
    return { destination, provider: selected, sample: message.value.trim() };
  }

  function runMockAdapter(request) {
    const max = registry.limits.max_events_per_session;
    if (eventCount >= max) return false;
    const relays = registry.proxy_profiles;
    const relay = relays[relayCursor % relays.length];
    relayCursor += 1;
    eventCount += 1;
    // Deterministic local response profile; no outbound network request is made.
    const isMockSuccess = request.provider.response_profile === "success" ||
      (request.provider.response_profile === "mixed" && eventCount % 4 !== 0);
    if (isMockSuccess) successCount += 1;
    const outcome = isMockSuccess ? "simulated accepted" : "simulated provider rejection";
    addLog(request, relay, outcome);
    proxyState.textContent = relay.id;
    logState.textContent = "LOCAL MOCK RESPONSE";
    updateMetrics();
    return true;
  }

  function stopBatch(status = "BATCH STOPPED") {
    if (batchTimer) window.clearInterval(batchTimer);
    batchTimer = null;
    batchRemaining = 0;
    stopButton.disabled = true;
    logState.textContent = status;
    updateMetrics();
  }

  async function loadRegistry() {
    try {
      const response = await fetch("./Sms%20Api.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.mode !== "local-simulation-only" || data.network_sms_enabled !== false) {
        throw new Error("Unsafe or unsupported configuration mode.");
      }
      if (!Array.isArray(data.providers) || !data.providers.length ||
          !Array.isArray(data.proxy_profiles) || !data.proxy_profiles.length ||
          !Number.isInteger(data.limits?.max_events_per_session) ||
          !Number.isInteger(data.limits?.batch_max) ||
          !Number.isInteger(data.limits?.batch_interval_ms)) {
        throw new Error("Missing providers, simulated relays or safety limits.");
      }
      if (data.providers.some(p => p.enabled && !String(p.endpoint).startsWith("mock://"))) {
        throw new Error("Only mock:// provider endpoints are permitted in this frontend.");
      }
      registry = data;
      provider.replaceChildren();
      data.providers.filter(p => p.enabled).forEach(item => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = `${item.name} · ${item.region}`;
        provider.append(option);
      });
      provider.disabled = provider.options.length === 0;
      if (!provider.options.length) throw new Error("No enabled demo providers in JSON.");
      batchCount.max = String(Math.min(25, data.limits.batch_max));
      configState.textContent = `Loaded ${provider.options.length} demo providers and ${data.proxy_profiles.length} simulated relay profiles from Sms Api.json.`;
      updateMetrics();
    } catch (error) {
      registry = null;
      provider.replaceChildren(new Option("Demo config unavailable", ""));
      configState.textContent = `Configuration error: ${error.message}. Run this site through GitHub Pages or a local web server.`;
      logState.textContent = "CONFIG ERROR";
      updateMetrics();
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
      batchCount.reportValidity();
      batchCount.setCustomValidity("");
      return;
    }
    batchRemaining = Math.min(requested, registry.limits.max_events_per_session - eventCount);
    if (batchRemaining <= 0) return;
    stopButton.disabled = false;
    logState.textContent = "BATCH RUNNING";
    runMockAdapter(request);
    batchRemaining -= 1;
    if (batchRemaining <= 0) {
      stopBatch("BATCH COMPLETE");
      return;
    }
    batchTimer = window.setInterval(() => {
      if (batchRemaining <= 0 || eventCount >= registry.limits.max_events_per_session) {
        stopBatch("BATCH COMPLETE");
        return;
      }
      runMockAdapter(request);
      batchRemaining -= 1;
      if (batchRemaining <= 0 || eventCount >= registry.limits.max_events_per_session) {
        stopBatch("BATCH COMPLETE");
      }
    }, registry.limits.batch_interval_ms);
    updateMetrics();
  });

  stopButton.addEventListener("click", () => stopBatch("BATCH STOPPED"));
  clearButton.addEventListener("click", () => {
    stopBatch("LOGS CLEARED");
    logList.replaceChildren();
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Logs cleared. The page-session allowance is unchanged.";
    logList.append(empty);
  });

  loadRegistry();
})();
