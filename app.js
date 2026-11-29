/* LearnEthicalHack — local-only SMS simulation.
 * No fetch(), XHR, sockets, provider SDKs, or real SMS API calls.
 * Real SMS delivery is intentionally not implemented in this project.
 */
(() => {
  "use strict";
  const MAX_EVENTS_PER_PAGE = 5;
  let eventCount = 0;
  let successCount = 0;

  const form = document.querySelector("#test-form");
  const phone = document.querySelector("#phone");
  const provider = document.querySelector("#provider");
  const message = document.querySelector("#message");
  const sendButton = document.querySelector("#send-btn");
  const clearButton = document.querySelector("#clear-btn");
  const countEl = document.querySelector("#count");
  const successEl = document.querySelector("#success");
  const limitText = document.querySelector("#limit-text");
  const logList = document.querySelector("#log-list");
  const logState = document.querySelector("#log-state");

  const validBdFormat = value => /^\+8801[3-9]\d{8}$/.test(value.trim());

  function updateMetrics() {
    countEl.textContent = String(eventCount);
    successEl.textContent = String(successCount);
    limitText.textContent = `Demo allowance: ${eventCount} / ${MAX_EVENTS_PER_PAGE} events this page session`;
    sendButton.disabled = eventCount >= MAX_EVENTS_PER_PAGE;
    if (eventCount >= MAX_EVENTS_PER_PAGE) logState.textContent = "SESSION LIMIT";
  }

  function addLog(destination, providerName, sample) {
    const empty = logList.querySelector(".empty");
    if (empty) empty.remove();
    const row = document.createElement("div");
    row.className = "log-row";
    const time = document.createElement("time");
    time.textContent = new Date().toLocaleTimeString();
    const details = document.createElement("div");
    details.className = "log-provider";
    const title = document.createElement("strong");
    title.textContent = providerName;
    const sub = document.createElement("small");
    sub.textContent = `${destination} · ${sample.slice(0, 42)}`;
    details.append(title, sub);
    const result = document.createElement("span");
    result.className = "result";
    result.textContent = "SIMULATED";
    row.append(time, details, result);
    logList.prepend(row);
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (eventCount >= MAX_EVENTS_PER_PAGE) return;
    const destination = phone.value.trim();
    if (!validBdFormat(destination)) {
      phone.setCustomValidity("Enter a Bangladesh mobile number in +8801XXXXXXXXX format.");
      phone.reportValidity();
      phone.setCustomValidity("");
      return;
    }
    if (!message.value.trim()) {
      message.setCustomValidity("Enter a sample message for the simulation.");
      message.reportValidity();
      message.setCustomValidity("");
      return;
    }

    // This is a local mock event, not a network request or an SMS.
    eventCount += 1;
    successCount += 1;
    addLog(destination, provider.value, message.value.trim());
    logState.textContent = "LOCAL DEMO";
    updateMetrics();
  });

  clearButton.addEventListener("click", () => {
    logList.replaceChildren();
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Logs cleared. The page-session demo allowance is unchanged.";
    logList.append(empty);
    logState.textContent = "CLEARED";
  });

  updateMetrics();
})();