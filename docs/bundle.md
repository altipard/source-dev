# Was die App wiegt

Die Vision verspricht „wenige MB, läuft auf dem Raspberry Pi". Das PRD führt die
Bundle-Größe als Risiko mit Wahrscheinlichkeit *hoch*. Dieses Dokument hält fest,
was gemessen wurde und was davon noch zu holen ist.

## Vorher und nachher

| | vorher | nachher |
|---|---|---|
| Ausgeliefertes Paket | **23,2 MB** | **5,2 MB** |
| `main.mjs` | 3788 kB | 3744 kB |
| `ts.worker.js` | 6764 kB | entfällt |
| `css.worker.js` | 1052 kB | entfällt |
| `html.worker.js` | 724 kB | entfällt |
| `json.worker.js` | 424 kB | 424 kB |
| `editor.worker.js` | 296 kB | 296 kB |
| Sprach-Chunks | 88 Stück, 604 kB | 50 Stück, 368 kB |
| Source-Maps | ~18 MB | entfallen im Produktionsbau |

Beim Öffnen einer YAML-Datei gehen über die Leitung: 945 kB (`main.mjs`,
gzip) + 89 kB (Editor-Worker) + 24 kB (CSS) + 1 kB (YAML-Grammatik).

## Wo der Boden liegt

Gemessen, nicht geschätzt — drei Varianten gebaut:

| Variante | roh | gzip |
|---|---|---|
| Nur `editor.api` — kein Suchen, kein Falten, nichts | 2564 kB | 672 kB |
| Plus alle 74 Editor-Beiträge | 3728 kB | 974 kB |
| Plus 48 Sprachen (aktueller Stand) | 3744 kB | 980 kB |

Daraus folgt dreierlei:

1. **2,5 MB sind unvermeidbar.** Das ist Monacos Kern.
2. **Die 74 Beiträge kosten 1,16 MB — und sie *sind* das Produkt.** Suchen und
   Ersetzen mit Regex, Mehrfach-Cursor, Falten, Kommandopalette: genau das, was
   in der Vision steht. Hier zu schneiden hieße, den Grund zu entfernen, aus dem
   jemand die App installiert.
3. **Die 48 Sprachen kosten 16 kB** im Hauptbundle. Die Grammatiken liegen in
   Chunks und werden einzeln nachgeladen.

Am Hauptbundle ist also nichts mehr zu holen, ohne das Produkt zu beschneiden.
Wer weiter will, müsste die Beiträge angehen, die ohne Sprachserver ohnehin
nichts tun (`inlayHints`, `codelens`, `inlineCompletions`, `rename`,
`semanticTokens`). Geschätzt ein zweistelliger Prozentanteil der 1,16 MB, dafür
mit Bruchrisiko ohne Compilerfehler — nichts für ein MVP.

## Was entfernt wurde und was es kostet

### Die Sprachserver für TypeScript, CSS und HTML

`ts.worker.js` enthält den vollständigen TypeScript-Compiler. Zusammen 8,4 MB
für Vervollständigung und Typprüfung in Dateien, für die diese App nicht gebaut
ist — das PRD führt Sprachserver ausdrücklich unter *Out of scope*.

**Syntaxhervorhebung bleibt** für alle drei; sie kommt aus den
Sprachdefinitionen, nicht aus den Servern. Verloren geht Vervollständigung und
Fehlerprüfung in `.ts`, `.css` und `.html`.

JSON bleibt: 424 kB, und Konfigurationsdateien fehlerhaft zu speichern ist genau
das, wovor die App bewahren soll.

### 31 von 79 Sprachen

Entfernt wurde, was die Endungs-Registry gar nicht erreichen kann — `abap`,
`apex`, `pla`, `sophia` und so weiter. Sie zu bündeln hieße, Grammatiken
auszuliefern, auf die kein einziger Dateiname zeigt.

### Source-Maps im Produktionsbau

18 MB, die niemand im App Store braucht. `npm run watch` baut weiter mit Maps.

## Wie das stabil bleibt

`src/editor/monaco.ts` ist eine reduzierte Kopie von Monacos eigenem
Einstiegspunkt. So etwas verrottet still: ein Update fügt einen Beitrag hinzu,
niemand merkt es, und eine Funktion fehlt ohne Fehlermeldung.

`monaco.test.ts` vergleicht deshalb beide Dateien direkt und besteht auf:

- jeder Editor-Beitrag, den Monaco ausliefert, ist auch hier importiert
- jede Sprache, die die Registry erzeugen kann, ist gebündelt
- keine Sprache ist gebündelt, die die Registry nicht erreicht
- JSON ist der einzige Sprachserver

Die beiden ersten sind gegengeprüft: entfernt man `yaml` aus dem
Einstiegspunkt, schlägt der Test fehl; entfernt man `folding`, ebenso.

Der Alias `monaco-vs` in `vite.config.ts` zeigt direkt in Monacos `esm/vs`.
Nötig, weil die Exports-Map des Pakets an jeden Unterpfad `.js` anhängt und
damit die eigenen Stylesheets unerreichbar macht.
