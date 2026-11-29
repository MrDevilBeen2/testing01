/* LearnEthicalHack — local-only SMS API demo simulator.
 * No fetch(), XHR, sockets, provider SDKs, or real SMS API calls.
 * Batch mode is intentionally capped to prevent unbounded automation.
 */
(() => {
  "use strict";
  const MAX_EVENTS_PER_PAGE = 25;
  const BATCH_INTERVAL_MS = 700;
  let eventCount = 0;
  let successCount = 0;
  let batchTimer = null;
  let batchRemaining = 0;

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
  const limitText = document.querySelector("#limit-text");
  const logList = document.querySelector("#log-list");
  const logState = document.querySelector("#log-state");

  const validBdFormat = value => /^\\+8801[3-9]\\d{8}$/.test(value.trim());

  function updateMetrics() {
    countEl.textContent = String(eventCount);
    successEl.textContent = String(successCount);
    limitText.textContent = `Demo allowance: ${eventCount} / ${MAX_EVENTS_PER_PAGE} events this page session`;
    const atLimit = eventCount >= MAX_EVENTS_PER_PAGE;
    sendButton.disabled = atLimit || Boolean(batchTimer);
    loopButton.disabled = atLimit || Boolean(batchTimer);
    batchState.textContent = batchTimer ? "Running" : "No";
    if (atLimit) logState.textContent = "SESSION LIMIT";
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
    return { destination, providerName: provider.value, sample: message.value.trim() };
  }

  function runMockEvent(request) {
    if (eventCount >= MAX_EVENTS_PER_PAGE) return false;
    eventCount += 1;
    successCount += 1;
    addLog(request.destination, request.providerName, request.sample);
    logState.textContent = "LOCAL MOCK RESPONSE";
    updateMetrics();
    return true;
  }

  function stopBatch(messageText = "Batch stopped.") {
    if (batchTimer) window.clearInterval(batchTimer);
    batchTimer = null;
    batchRemaining = 0;
    stopButton.disabled = true;
    logState.textContent = messageText;
    updateMetrics();
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (batchTimer) return;
    const request = validateRequest();
    if (!request) return;
    runMockEvent(request);
  });

  loopButton.addEventListener("click", () => {
    if (batchTimer || eventCount >= MAX_EVENTS_PER_PAGE) return;
    const request = validateRequest();
    if (!request) return;
    const requested = Number.parseInt(batchCount.value, 10);
    if (!Number.isInteger(requested) || requested < 1 || requested > 25) {
      batchCount.setCustomValidity("Choose between 1 and 25 demo events.");
      batchCount.reportValidity();
      batchCount.setCustomValidity("");
      return;
    }
    batchRemaining = Math.min(requested, MAX_EVENTS_PER_PAGE - eventCount);
    stopButton.disabled = false;
    logState.textContent = "BATCH RUNNING";
    runMockEvent(request);
    batchRemaining -= 1;
    if (batchRemaining <= 0) {
      stopBatch("BATCH COMPLETE");
      return;
    }
    batchTimer = window.setInterval(() => {
      if (batchRemaining <= 0 || eventCount >= MAX_EVENTS_PER_PAGE) {
        stopBatch("BATCH COMPLETE");
        return;
      }
      runMockEvent(request);
      batchRemaining -= 1;
      if (batchRemaining <= 0 || eventCount >= MAX_EVENTS_PER_PAGE) {
        stopBatch("BATCH COMPLETE");
      }
    }, BATCH_INTERVAL_MS);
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

  updateMetrics();
})();