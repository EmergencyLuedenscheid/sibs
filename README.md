# Sibs

Sibs is a bilingual (German/English) AI workspace. The first version contains the web interface and interaction shell.

## Current status

- [x] Responsive chat-style interface
- [x] German / English language toggle
- [x] Chat and image-generation modes in the UI
- [x] New-chat interaction
- [ ] Custom text model runtime
- [ ] Custom image model runtime
- [ ] Secure founder authentication
- [ ] Online deployment

**Important:** The current frontend does not generate AI answers yet. It deliberately shows a setup message instead of pretending that a model is connected.

## Project principles

- No commercial AI API is called by the frontend.
- Model inference must run on infrastructure we control or explicitly choose.
- Never put model secrets, database service keys, or private credentials in browser code or Git.
- Access control must be enforced by a server, not by hiding buttons in JavaScript.

## Hosting notes

GitHub stores the source code; it does not run GPU models. A static web host can serve this interface, but text and image models need a separate runtime with suitable compute. Free hosting plans have limits and do not provide guaranteed, unlimited GPU inference. We will choose the runtime before wiring the model into the app.

## Run the interface locally

Open `index.html` in a browser. The UI can be tested without an AI backend.

## Planned structure

- `index.html`, `style.css`, `app.js`: browser interface
- `backend/`: server API and model integration (to be added after choosing hosting)
