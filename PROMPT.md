# Projektauftrag für Kurvenblick

## Ausgangspunkt

Baue einen [Grafana-Viewer für unterwegs](https://apps.apple.com/de/app/gridline-grafana-viewer/id6818279011) als statisches HTML-Projekt. Die vollständige Anwendung soll als Startseite unter GitHub Pages laufen.

## Ziel für die Umsetzung

Erstelle eine eigenständige deutschsprachige Oberfläche für Handy, Tablet und Desktop. Eine einzelne `index.html` muss ohne eigenen Server und ohne Installationsschritt laufen. Öffne beim ersten Start Beispieldaten, mit denen man alle Ansichten ausprobieren kann. Halte Beispieldaten, importierte Dateien und echte Server sichtbar auseinander.

- Unterstütze mehrere Grafana-Server, Ordner, Suche, Favoriten und die Navigation mit der Tastatur.
- Stelle Kennzahlen, Zeitreihen, Diagramme, Tabellen, Logs und Statusverläufe auf das verfügbare Display ein. Biete Detailansicht, Datentabelle, Abfrage und CSV-Export.
- Zeige aktive Alarme, aktualisiere bewusst und unterstütze ein Wanddisplay mit eigener Reihenfolge. Kennzeichne den letzten Abruf und Ausfälle.
- Lasse den Anwender Zeitfenster und Dashboard-Variablen auswählen. Lade nur freigegebene Server und keine externen Skripte oder Schriften.
- Gestalte Fehler so, dass man sie ohne Weitergabe eines Tokens eingrenzen kann.

## Erkenntnisse aus der Umsetzung

- Ein exportiertes Dashboard enthält häufig nur die Konfiguration. Gib ohne eingebettete Messwerte einen erklärenden Hinweis. Führe importierte Abfragen niemals automatisch aus.
- Grafana kann verschiedene Such- und Dashboard-Formate liefern. Prüfe beide mit einer lokalen HTTP-Gegenstelle. Stelle unbekannte Panels als Tabelle dar, soweit Messwerte vorhanden sind.
- Halte Tokens ausschließlich im Arbeitsspeicher, binde sie an den eingegebenen Server und folge mit ihnen keiner fremden Weiterleitung. Prüfe das mit zwei verschiedenen Zieladressen. Vermeide produktive Zugangsdaten auf einer geteilten Domain.
- Eine statische Seite benötigt bei fremder Origin die CORS-Freigabe des Servers. Erkläre das in der Verbindungsansicht. Ein Geheimnis gehört weder in einen Link noch in eine Fehlermeldung.
- Prüfe bei 320 bis 1440 Pixeln, dass Beschriftungen, Werte und Bedienelemente lesbar bleiben. Spiele die Kernabläufe in Chromium, Firefox und WebKit durch. Unterscheide dabei lokale Testdaten von produktiven Diensten.
- Probiere die fertige Datei mit der TestData-Datenquelle einer isolierten Grafana-Installation und einem echten Viewer-Konto aus. Prüfe Zeitreihe, Statistik, Rundanzeige und Tabelle. Blende anschließend die ältere Suche aus und belege, dass der zweite Weg über die Dashboard-API v1 dieselben Ansichten laden kann.

- Halte auch die Fassung der Testwerkzeuge im Lockfile fest. Vergleiche den SHA-256-Wert des eingebetteten Skripts vor dem Browserstart mit der Inhaltsrichtlinie. Prüfe an einer geänderten Kopie, dass eine Abweichung die Abnahme stoppt.

Die [Bedienung und die aktuellen Grenzen](README.md) und die [ausführbaren Prüfungen](test.cjs) gehören zur Abnahme.
