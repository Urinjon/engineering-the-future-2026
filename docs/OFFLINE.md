# Offline mode
- Open the platform once while online (served over http/https, not by double-clicking index.html). The service worker stores the app, fonts, content and code.
- Afterwards all exhibits, presentations, diagrams, the Smart City game, print layouts and the cached survey dashboard work without internet. An amber “Offline” badge appears.
- Survey answers given offline are kept on the device and sent automatically when the connection returns; the form says so.
- Video conferencing (Module 11) and external source links need internet.
- Tested automatically in `tests/e2e/run.mjs` (“works offline” check): the browser is switched offline and the home page, Smart City, timeline, museum and RescueBot are reopened, and a game is started.
- For a fully offline classroom without internet, run the server on a laptop and connect phones to the same Wi-Fi; use the laptop's network address (e.g. http://192.168.1.20:8080) for the QR code.
