# LearnEthicalHack — SMS Security Lab

A browser-based educational simulation for learning SMS provider concepts, delivery-event logging, and abuse-prevention UI.

## Important safety boundary

This repository is a **mock-only simulator**. It does not send SMS or OTP messages and does not contact any external SMS provider. It has no real provider credentials, endpoints, SDKs, or API integration hooks. It is not an SMS bomber.

The demo enforces a maximum of five local events per page session. These events are generated entirely in the browser.

## Run locally

Open `index.html` in a modern browser. No build tools, package installation, backend, or API keys are required.

## Files

- `index.html` — accessible dashboard and test console
- `style.css` — responsive dark UI
- `app.js` — local-only event simulator and session cap

## Learning topics

- Bangladesh mobile-number format validation
- Provider abstraction concepts (mock-only)
- Event logging and delivery-state presentation
- Rate limiting and abuse-prevention UX
- Safe testing without sending real messages

## Real-world integration

Real SMS delivery is intentionally not implemented in this project. For legitimate application development, use a provider's official documentation, explicit recipient consent, verified sender setup, and strict per-user/per-number rate limits. Do not adapt this project to automate OTP requests against unrelated websites or to flood phone numbers.

## License

MIT