# SMS provider integration notes

The current GitHub Pages app is intentionally a **demo-only frontend**. It loads `Sms Api.json`, validates the Bangladesh number format, runs local mock-provider responses, rotates clearly fictional relay labels for each demo event, and enforces the JSON-defined batch/session caps. It does not contact SMS gateways.

## What stays the same when a real, authorized provider is selected

Keep the browser UI and provider-independent request model. A future server-side integration should expose a same-origin backend contract such as:

```http
POST /api/sms/send
Content-Type: application/json
Authorization: Bearer <application-session-token>

{
  "to": "+8801XXXXXXXXX",
  "message": "Your requested notification",
  "consentReference": "verified-consent-record-id",
  "idempotencyKey": "unique-request-id"
}
```

The backend should return a normalized response, independent of the vendor:

```json
{
  "requestId": "server-generated-id",
  "status": "accepted",
  "providerMessageId": "vendor-message-id"
}
```

## Provider adapter contract

Implement a vendor-specific server module with these operations:

- `send({ to, message, idempotencyKey })` — call the vendor using its documented authentication and request schema.
- `getStatus(providerMessageId)` — normalize delivery states such as `queued`, `sent`, `delivered`, `failed`.
- `verifyWebhook(headers, rawBody)` — verify the vendor's webhook signature before accepting delivery updates.

Different SMS vendors use different authentication, payload fields, sender-ID rules, error formats and delivery callbacks. Therefore a real integration cannot safely or honestly be promised by pasting only a URL and API key; the chosen vendor's API documentation is required to implement its adapter correctly.

## Required production safeguards

1. Keep vendor API keys and signing secrets in backend environment variables or a secrets manager. Never put them in `Sms Api.json`, browser JavaScript, or a public GitHub repository.
2. Require verified recipient consent and enforce opt-out/suppression checks before sending.
3. Apply per-account and per-recipient rate limits, a bounded queue, idempotency, request timeouts and audited error handling.
4. Validate destination numbers and message length against the selected provider's rules.
5. Verify delivery webhook signatures and do not treat an accepted API response as proof of delivery.
6. Use the provider's documented network integration. Do not rotate proxies or source IPs to evade provider controls or rate limits.

## Current demo configuration

`Sms Api.json` must remain in `local-simulation-only` mode with `network_sms_enabled: false`. The relay IPs in it are reserved documentation/example addresses and are display-only; they do not represent actual proxies or change the server's network route.

GitHub Pages is static hosting, so a real provider integration will also require a separately deployed backend. The demo remains functional without that backend.
