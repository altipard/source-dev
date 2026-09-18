# Speichern ohne stumm zu überschreiben

Das MVP verspricht: bei zwischenzeitlicher Fremdänderung wird nicht überschrieben,
sondern ein Konflikt gezeigt. Dieses Dokument hält fest, woran das hängt.

## Der Mechanismus

WebDAV liefert zu jeder Datei ein **ETag**. Wir merken uns das ETag beim Öffnen
und schicken es beim Schreiben als `If-Match` mit. Passt es nicht mehr, antwortet
der Server mit **412** und schreibt nichts.

```
GET  /remote.php/dav/files/admin/x.yml     → 200, ETag: "abc"
PUT  … If-Match: "abc"                     → 204, ETag: "def"   (übernommen)
PUT  … If-Match: "abc"  (veraltet)         → 412, Datei unverändert
```

Der Server entscheidet, nicht der Client. Es gibt kein Zeitfenster, in dem zwei
Browser gleichzeitig „frei" sind.

## Drei Fallen, alle an der Instanz gemessen

### 1. Das ETag aus `GET` ist nicht das, was `If-Match` erwartet

Apaches `mod_deflate` hängt bei komprimierten Antworten ein Suffix an:

```
ETag: "fec804b345285a507b408732226e2f9c-gzip"
```

Unverändert zurückgeschickt ergibt das **412** — bei *jedem* Speichern. Der
Nutzer bekäme fortwährend Konflikte gemeldet, die es nicht gibt, und würde
folgerichtig aufhören, der Anzeige zu glauben. `normalizeVersion()` entfernt das
Suffix, ebenso das `W/` schwacher ETags, das `If-Match` nie trifft.

Gegenprobe an der laufenden Instanz:

| `If-Match` | Antwort |
|---|---|
| `"…-gzip"` wie gemeldet | 412 |
| `"…"` ohne Suffix | 204 |
| veraltet | 412, Inhalt unversehrt |

### 2. `PUT` braucht den CSRF-Token, `GET` nicht

Ohne den `requesttoken`-Header antwortet Nextcloud auf `PUT` mit **401** — nicht
mit 403, was die Fehlersuche kurz in die falsche Richtung schickt. Der Token
steht als `OC.requestToken` auf jeder angemeldeten Seite.

### 3. Die neue Version steht in der Antwort auf `PUT`

Das `ETag` der 204-Antwort ist die neue Version. Wer sie nicht übernimmt,
erzeugt beim zweiten Speichern einen Konflikt gegen sich selbst. Fehlt der
Header ausnahmsweise, holt der Adapter ihn per `HEAD` nach, statt ungeschützt
weiterzuschreiben.

## Größengrenzen

`assessSize()` kennt zwei Schwellen:

| ab | Verhalten |
|---|---|
| 2 MB | Öffnen, aber ohne Minimap |
| 10 MB | Nur lesen |

Eine Datei, die niemand öffnen kann, ist schlechter als eine, die man nicht
bearbeiten kann — deshalb Lesen statt Verweigern. Die Zahlen sind gesetzt, nicht
gemessen; sie gehören überprüft, sobald jemand Source auf einem Raspberry Pi
benutzt (Vision: „läuft auf dem Raspberry Pi").

## Der Konflikt als Diff

Ein 412 führt nicht zu einer Fehlermeldung, sondern zu einer Gegenüberstellung:
links, was auf dem Server steht, rechts die eigene Fassung. Die rechte Seite ist
bearbeitbar — damit ist der einfachste Fall, ein paar Zeilen von drüben zu
übernehmen, ohne weitere Mechanik abgedeckt.

Zwei Wege hinaus:

| | Was passiert |
|---|---|
| **Save my version** | Schreibt den Inhalt der rechten Seite gegen die Version, die den Konflikt ausgelöst hat |
| **Discard mine** | Übernimmt die Fassung des Servers, schreibt nichts |

**Die Falle bei „Discard mine":** Es genügt nicht, den Inhalt zu übernehmen —
die zugehörige Version muss mit. Wer nur den Text tauscht, speichert beim
nächsten Mal gegen ein veraltetes ETag und erzeugt einen Konflikt gegen sich
selbst. `adoptTheirs()` setzt deshalb beides, und ein Test hält das fest.

Zieht der Server zwischen Anzeige und Auflösung noch einmal weiter, endet auch
„Save my version" wieder im Konflikt — die Ansicht öffnet sich dann erneut mit
dem neueren Stand. Es gibt keinen Weg, der ungeprüft schreibt.


## Der Browser-Cache darf die Datei nie liefern

Der gefährlichste Fund des Projekts, und er lag hinter einer Aufgabe zur
Barrierefreiheit verborgen. Ein `fetch` ohne Vorgabe holte Inhalt **und** ETag
aus dem Browser-Cache:

```
fetch (Standard):    0 Bytes,  ETag "7e6964b7…"   ← veraltet
fetch no-store:    394 Bytes,  ETag "49b9d714…"   ← echt
```

Sichtbar wurde es als leerer Editor bei einer 19-Zeilen-Datei. Die Folge wäre
aber schlimmer gewesen als eine falsche Anzeige: Mit dem veralteten ETag hätte
der Abgleich aus dem nächsten Abschnitt Inhalt und Version für „unverändert"
gehalten und die echte Datei mit dem alten Stand überschrieben — genau der
Datenverlust, den diese App verhindern soll.

`read()` und die Versionsabfrage laufen deshalb mit `cache: no-store`. Eine
Datei kommt nie aus einem HTTP-Cache.

Aufgefallen ist er nur, weil die Datei zwischendurch von außen geändert wurde —
also genau in der Lage, für die die Konflikterkennung gebaut ist.

## Eine verschobene Version ist noch kein Konflikt

An der Instanz gemessen: **jede Metadaten-Änderung verschiebt das ETag**, ohne
die Datei anzufassen.

```
ETag ohne Sperre:  "6aacb8008ff55"
ETag mit Sperre:   "6aacb80138199"    ← Inhalt unverändert
```

Dasselbe gilt für Schlagworte, Kommentare und Favoriten. Ungeprüft gemeldet
hieße das: die Konfliktanzeige geht los, wo niemand den Inhalt berührt hat —
und eine Warnung, die zu oft falsch liegt, wird ignoriert. Dann ist auch die
richtige Warnung wertlos.

`EditorDocument` liest bei einem 412 deshalb nach. Ist der gespeicherte Inhalt
noch genau der, von dem wir ausgegangen sind, hat niemand etwas geändert, und
es wird **einmal** gegen die neue Version geschrieben. Unterscheidet er sich,
öffnet die Konfliktansicht. Ein zweites 412 ist jemand, der wirklich mit uns um
die Datei ringt, und wird gemeldet.

## Gesperrte Dateien

Hält jemand anderes eine Sperre, antwortet der Server mit **423**. Das ist ein
eigener Fall mit eigener Meldung — „Locked by another app or user" —, denn die
Abhilfe ist eine andere als beim Konflikt: warten, nicht vergleichen.

Aufgefallen ist er nebenbei: Das Öffnen einer Datei über einen Freigabe-Link
hinterlässt eine Sperre der Text-App. Die eigene Sperre blockiert das eigene
Schreiben allerdings nicht — ein `PUT` mit dem aktuellen ETag ging trotz Sperre
durch.

## Kein automatisches Speichern

„Text" speichert von selbst. Source nicht, und das ist eine Entscheidung, keine
Auslassung: eine halbfertige `docker-compose.yml` oder eine Nginx-Konfiguration
mit einem Tippfehler soll nicht in dem Moment auf dem Server liegen, in dem sie
getippt wird. Bei Prosa ist ein Zwischenstand harmlos, bei einer Konfiguration
kann er einen Dienst kosten.

Gespeichert wird deshalb nur ausdrücklich — über den Knopf oder Strg+S. Der
Knopf trägt die Tastenkombination als Titel, damit sie nebenbei gelernt wird
und der zweite Weg nicht geraten werden muss.

## Verlassen mit ungespeicherten Änderungen

Der Zurück-Knopf fragt und bietet drei Wege: speichern und gehen, verwerfen und
gehen, oder bleiben. Zusätzlich greift `beforeunload`, falls jemand den Tab
schließt statt den Knopf zu benutzen — außer beim Weg über unseren eigenen
Dialog, denn dort ist die Frage schon gestellt worden.

**Der Dialog ist selbst gebaut, nicht `window.confirm`.** Ein Browser-Dialog
blockiert die Seite vollständig, solange er offen ist, und die Seite ist hier
der Editor.
