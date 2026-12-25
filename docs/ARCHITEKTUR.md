# Kurvenblick im Browser

## Dateiaufbau

Die gesamte Anwendung steht lesbar in einer einzigen `index.html`. Sie verwendet die Browserfunktionen für Netzwerk, SVG, Dateien, Vollbild und die Bildschirmsperre. Es gibt keine nachgeladenen Programme oder Bibliotheken. Die Inhaltsrichtlinie enthält die Prüfsumme des Skripts. Für eine Veröffentlichung reicht ein statischer Webserver.

## Verbindung und Daten

Die eingegebene Basisadresse bestimmt, an welchen Server die App den Leseschlüssel schickt. `serverBase` prüft die Adresse, `segment` einzelne Kennungen. `request` ergänzt die festen API-Pfade und setzt den Schlüssel im Authorization-Header. Der Browser schickt keine Cookies mit und folgt keiner Umleitung. Der Token bleibt im aktuellen Tab und verschwindet beim Neuladen. Für eine andere Origin muss der Grafana-Betreiber die verwendete Adresse über CORS zulassen.

`discover` beginnt mit der [klassischen Suche](https://grafana.com/docs/grafana/latest/developer-resources/api-reference/http-api/folder_dashboard_search/). Meldet der Server 404 oder 410, verwendet Kurvenblick die [Dashboard-API v1](https://grafana.com/docs/grafana/latest/developer-resources/api-reference/http-api/dashboard/). Eine Ablehnung wegen fehlender Rechte bleibt sichtbar. `loadBoard` lädt die Definitionen, `classic` vereinheitlicht die unterstützten Formate. `panelData` bezieht Werte vom eingetragenen Server, aus einem Snapshot oder aus den Beispieldaten. Ein Dateiimport allein startet keine Abfrage. Text bleibt Text, auch wenn ein Dashboard HTML enthält.

`refreshPanels` bricht offene Abfragen beim Wechsel ab und prüft das aktive Dashboard vor dem Zeichnen. Eine defekte Messreihe kann ihren eigenen Fehler anzeigen, während andere Panels weiterlaufen. Die Originalansicht bleibt bei einer Serververbindung erreichbar.

## Nachweise

Playwright 1.66.1 ist ausschließlich für die Tests vorgesehen. Die genaue Fassung und die Prüfsummen stehen in `package-lock.json`. Die HTML-Datei braucht keinen Bauschritt. Deshalb vergleicht der Browsertest den SHA-256-Wert des eingebetteten Skripts vor dem Start mit der Inhaltsrichtlinie der Seite.

- `test.cjs` steuert die fertige Datei und eine Website mit nachgestellten Gegenstellen. Das deckt kleine Displays, Fehlerfälle, Adresswechsel, Zeitfilter, CSV, Favoriten, Listen, Alarme und Dateiimport ab.
- `test-grafana.cjs` startet ein kurzlebiges lokales Grafana. Die Testeinrichtung erzeugt die Daten. Kurvenblick erhält ausschließlich den Token eines Viewer-Kontos. Nur die HTML-Datei liefert der Test direkt unter derselben Origin aus. Beim zweiten Durchgang bekommt die klassische Suche eine 404-Antwort. Die übrigen Antworten stammen jeweils vom laufenden Grafana.
- Am 25. Dezember 2026 liefen beide Wege mit Grafana OSS 13.4.1 in Chrome, Firefox und WebKit. Jede der vier Ansichten erhielt 450 erzeugte Werte. Geprüft wurden Zeitreihe, Statistik, Rundanzeige und Tabelle mit der eingebauten [TestData-Datenquelle](https://grafana.com/docs/grafana/latest/datasources/testdata/).

Ob eine Organisation CORS erlaubt, welche Quellen und Plugins sie verwendet und welche Panels ihr Viewer-Konto lesen darf, bleibt installationsabhängig. Dieser Versuch verwendet keine produktiven Messwerte.
