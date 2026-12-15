# Party-Drehscheibe 🎡

Interaktives Glücksrad für Partyspiele: Das Rad lost aus, ob der Begriff **gelegt**, **pantomimisch dargestellt**, **erklärt** oder **gezeichnet** wird.

**Live:** https://arthurtschik.github.io/Drehscheibe/

## Funktionen

- Rad mit 8 Feldern, jede der 4 Kategorien zweimal gegenüberliegend
- Drehen per Klick aufs Rad, Mittelknopf, großen Knopf oder **Leertaste**
- Klick-Geräusch an jedem Pin, Akkord und Konfetti beim Ergebnis (Ton abschaltbar)
- Runden-Timer mit 45 / 60 / 90 Sekunden, Ticken in den letzten 5 Sekunden, Summer am Ende
- Geheimer Begriff: 500 Begriffe, großer Knopf „Begriff ziehen“ mit Walzen-Animation, Verdecken per 🙈, keine Wiederholung, bis alle dran waren
- Läuft auf Handy, Tablet, Laptop und Fernseher

## Technik

Reines HTML, CSS und JavaScript ohne Build-Schritt und ohne Bibliotheken.
Schriften (Fredoka, Inter) liegen lokal in `fonts/`, Töne werden im Browser erzeugt.
Die Seite lädt nichts von fremden Servern und speichert nichts auf dem Gerät.

| Datei | Inhalt |
|---|---|
| `index.html` | Aufbau der Seite |
| `css/style.css` | Aussehen (Farben, Layout, Animationen) |
| `js/app.js` | Rad, Töne, Konfetti, Begriffe, Timer |
| `js/begriffe.js` | Die 500 Zufalls-Begriffe, nach Themen gruppiert |
| `rechtliches.html` | Impressum und Datenschutzerklärung |
| `fonts/` | Schriftdateien und Lizenzen (SIL OFL 1.1) |
| `favicon.svg` | Symbol im Browser-Tab |
| `.nojekyll` | GitHub Pages liefert die Dateien unverändert aus |

## Lokal ansehen

```bash
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

## Veröffentlichen

GitHub Pages: Settings → Pages → „Deploy from a branch“, Branch `main`, Ordner `/ (root)`.
Jeder Push auf `main` geht nach etwa einer Minute live.
