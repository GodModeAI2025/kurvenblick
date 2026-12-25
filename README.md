# Kurvenblick

Ein eigenständiger statischer Viewer für Grafana-Dashboards. Die gesamte Anwendung steckt in `index.html`. Keine Anmeldung bei einem weiteren Dienst, keine Installation und keine externen Skripte oder Schriften.

[Kurvenblick öffnen](https://godmodeai2025.github.io/kurvenblick/)

## Einstieg

- Öffne die HTML-Datei per Doppelklick oder über einen statischen Webserver. Vier lokale Dashboards mit erzeugten Daten stehen sofort bereit.
- Mit dem Plus fügst du eine eigene Grafana-Adresse und bei Bedarf einen Service-Account-Token mit möglichst kleinen Leserechten hinzu. Gib niemals einen Token für einen anderen Server ein. Verwende für produktive Daten eine eigene, vertrauenswürdige Domain.
- Mit „Server & Dateien“ öffnest du lokale Grafana-Exporte. Ein Dashboard-JSON beschreibt meist die Ansicht. Zum Offline-Lesen echter Messwerte braucht es eingebettete Snapshot-Daten. Kurvenblick führt Abfragen aus importierten Dateien nicht aus.
- Suche mit `/` nach Titel, Ordner oder Tag. `F` merkt sich ein Dashboard, `R` aktualisiert und `W` startet das Wanddisplay. Im Wanddisplay wechseln die Pfeiltasten den Eintrag. Escape beendet die Präsentation.
- Öffne einen Paneltitel für die große Ansicht, die Datentabelle mit Filter, die Abfrage und das JSON. CSV exportiert alle geladenen Zeilen einer Messreihe. Zeitreihen lassen sich mit der Maus oder den Pfeiltasten untersuchen.

## Darstellung

Kurvenblick zeigt Zeitreihen, Statistiken, Rund- und Balkenanzeigen, Balken- und Kreisdiagramme, Tabellen, Logs, Histogramme, einfache Heatmaps und Zustandsverläufe. Texte bleiben Klartext. Zeilen sind aufklappbar, einzelne Panels können über Variablen wiederholt werden. Es gibt eine helle und eine dunkle Darstellung.

Zeiträume, Aktualisierung und Variablen gelten je Dashboard im offenen Tab. Die lokale Wiedergabeliste kann mehrere Server enthalten. Der Browser versucht, das Display während der Präsentation wach zu halten. Lange Ansichten scrollen automatisch. Spielzeiten, Wiedergabereihenfolge und Favoriten bleiben lokal gespeichert. Nach einem Neustart zuerst die betreffenden Server verbinden.

## Direkter Zugriff

Der Browser spricht mit der angegebenen Grafana-Adresse. Externe Server brauchen HTTPS. HTTP ist für `localhost` und `127.0.0.1` vorgesehen. Am einfachsten liegt die Seite unter derselben Origin wie Grafana. Für eine andere Origin muss der zuständige Server den Zugriff dieser konkreten Origin über CORS für GET, POST, OPTIONS und die Header `Authorization` und `Content-Type` erlauben. Eine direkt geöffnete Datei kann die Origin `null` haben. Nimm in diesem Fall einen lokalen Webserver. Gib keine pauschale Freigabe für fremde Webseiten.

- Der Token bleibt im Arbeitsspeicher des Tabs. Kurvenblick setzt ihn nur als Bearer-Header am eingegebenen Server ein. Er wird beim Neuladen verworfen. Favoriten und Wiedergabelisten enthalten Serveradressen, Kennungen und die selbst vergebenen Listennamen. In „Server & Dateien“ kannst du sie löschen.
- Die Anwendung liest die [Dashboard-Suche](https://grafana.com/docs/grafana/latest/developer-resources/api-reference/http-api/folder_dashboard_search/), Dashboard-Definitionen und Bibliothekspanels. Wenn die ältere Suche fehlt, versucht sie die [Dashboard-API v1](https://grafana.com/docs/grafana/latest/developer-resources/api-reference/http-api/dashboard/). Die Abfrage der Messwerte erfolgt über [POST /api/ds/query](https://grafana.com/docs/grafana/latest/developer-resources/api-reference/http-api/data_source/). Kurvenblick ändert keine Dashboards oder Alarmregeln. Verwende auch für die Datenquellen selbst nur Konten mit Leserechten.
- Der optionale Alarmabruf liest die Prometheus-kompatible Regelschnittstelle, bei aktivierter Überwachung alle 30 Sekunden, solange der Server angezeigt wird. Der Browser kann Hintergrundtabs anhalten. Die Liste zeigt ausgelöste Regeln zuerst und kennzeichnet verknüpfte Panels.
- Zeitvariablen, benutzerdefinierte Auswahlen, Mehrfachwerte und einfache `label_values`-Abfragen für Prometheus werden unterstützt. Für andere Abfragevariablen verwendet Kurvenblick die gespeicherten Werte, sofern vorhanden. SQL-Abfragen mit Variablen werden ausgelassen.

## Grenzen

Der Viewer bildet gängige Grafana-Funktionen ab. Spezielle Plugin-Oberflächen, komplexe Transformationen, Frontend-Datenquellen, individuelle Expressions, einzelne Layouts und Feldoptionen können abweichen. Unbekannte Paneltypen werden nach Möglichkeit als Tabelle gezeigt. Der Viewer lädt höchstens 200 sichtbare Panels, 40 Wiederholungen, 40 Kurven je Diagramm und 50.000 Zeilen je Datenrahmen. Große Antworten werden begrenzt. Es gibt keine iCloud-Synchronisation, nativen Widgets oder Systemalarme.

## Prüfung

Nur zum Testen brauchst du Node.js ab 24 und Google Chrome. Die fertige Seite lässt sich direkt öffnen. Im Projektordner auf macOS oder Linux kannst du die Browserprüfungen so starten.

```sh
npm ci --ignore-scripts
npx playwright install firefox webkit
npm test
BROWSER=firefox npm test
BROWSER=webkit npm test
```

`test.cjs` prüft zuerst den Skript-Hash in der Inhaltsrichtlinie. Der Test verwendet lokale HTTP-Server, synthetische Grafana-Antworten und einen absichtlich ungültigen Test-Token. Eine produktive Installation ist kein Teil des Tests.

Eine zweite Prüfung startet einen lokalen Grafana-Server aus einem frisch entpackten [Grafana-Archiv](https://grafana.com/grafana/download?edition=oss). Sie benötigt zusätzlich die Firefox- und WebKit-Browser von Playwright. Im Projektordner auf macOS oder Linux ausführen.

```sh
GRAFANA_HOME=/pfad/zum/entpackten/grafana npm run test:grafana
```

Der Test erzeugt eine getrennte Datenbank, ein Viewer-Konto mit kurzlebigem Token und ein Dashboard mit künstlichen Messwerten. Er lauscht nur auf der lokalen Adresse, beendet den Testserver und entfernt seine Daten. Mit `SHOTS=/pfad/zu/bildern` schreibt er zusätzlich Bilder und das Prüfergebnis. Die [Architektur und die Grenzen der beiden Prüfungen](docs/ARCHITEKTUR.md) beschreiben den Ablauf.

Bei Änderungen am Skript muss dessen SHA-256-Wert im Meta-Tag für die Content Security Policy ebenfalls aktualisiert werden.
