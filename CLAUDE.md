# Arbeitsregeln für Claude – Party-Drehscheibe

- Die Seite läuft über **GitHub Pages** aus `main` (Root). Was auf `main` landet, ist nach ca. 1 Minute live.
- **Keine externen Quellen:** keine CDNs, kein Google Fonts, keine Tracker. Schriften liegen in `fonts/`,
  die Content-Security-Policy in `index.html` erlaubt nur `'self'`. Inline-Skripte und `onclick` gehen deshalb nicht –
  Ereignisse in `js/app.js` mit `addEventListener` anbinden.
- **Nichts auf dem Gerät speichern** (kein Local Storage, keine Cookies). Wenn sich das ändert, muss
  `rechtliches.html` (Datenschutz, Abschnitt 3) mit angepasst werden.
- Bei einer neuen Version die Versionsnummer in der Fußzeile von `index.html` erhöhen.
- Vor dem Push im Browser testen (Playwright): Drehen, Leertaste, Timer, Zufalls-Begriff, Handy- und Desktopbreite,
  keine Konsolenfehler, keine Anfragen an fremde Server.
- **Vault pflegen:** Nach jeder veröffentlichten Änderung die drei Notizen im Repo `Claude-vault` unter
  `Apps/Anderes/Drehscheibe/` aktualisieren (`Übersicht.md`, `Entscheidungen.md`, `Verlauf.md`).
