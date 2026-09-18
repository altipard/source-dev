# Die Endung-zu-Sprache-Registry

`src/core/language-registry.ts` beantwortet eine einzige Frage: welche
Monaco-Sprache gehört zu einem Dateipfad?

## Warum eine eigene Registry

Nextclouds MIME-Erkennung ist für Code unzuverlässig. Der Vorgänger
`files_texteditor` scheitert nachweislich genau daran — er bindet eine fest
einkompilierte Liste von 11 MIME-Typen ein, weshalb die Issues „Open any file
regardless of extension" und „LaTeX extensions do not open" seit Jahren offen
sind. Siehe PRD, Abschnitt Evidence.

Wir entscheiden deshalb über die **Dateiendung**, nie über den MIME-Typ.

## Auflösungsreihenfolge

1. **Vollständiger Dateiname** — `Dockerfile`, `docker-compose.yml`, `.env`.
   Steht vorn, damit ein Name seine eigene Endung schlagen kann:
   `docker-compose.yml` ist YAML, aber die Entscheidung fällt über den Namen,
   nicht über `.yml`. Für Punktdateien ist es ohnehin der einzige Weg.
2. **Endung** — alles nach dem letzten Punkt, klein geschrieben. Ein Punkt an
   Position 0 zählt nicht als Trenner, sonst wäre `.env` eine Datei mit der
   Endung `env`.
3. **`plaintext`** — der Rückfall. Eine unbekannte Endung ist kein Fehler; der
   Editor öffnet die Datei trotzdem, nur ohne Hervorhebung.

## Zwei Ebenen, nicht eine

Diese Registry beantwortet „**welche Sprache**", nicht „**welche Datei
beansprucht Source für sich**". Die zweite Frage ist die kuratierte Liste der
Standard-Aktionen und entsteht in Slice 4. Eine Registrierung als Standard-Aktion
nimmt einer anderen App den Klick weg und ist damit ein Eingriff in die Instanz.

## Die Sprach-IDs müssen echt sein

Monaco beantwortet eine unbekannte Sprach-ID mit Klartext — ohne Fehler, ohne
Warnung. Ein Tippfehler kostet also stumm die Syntaxhervorhebung.
`language-registry.monaco.test.ts` vergleicht deshalb jede ID gegen die
Verzeichnisse, die Monaco tatsächlich ausliefert.

Aus demselben Grund fehlen Zuordnungen, die man erwarten würde:

| Was | Warum nicht |
|---|---|
| `Makefile` | Monaco liefert keine Makefile-Grammatik. `ini` oder `shell` würden falsch hervorheben — schlechter als Klartext |
| `.toml` → `toml` | Existiert nicht. Wir bilden auf `ini` ab: nicht korrekt, aber für `key = value` nah genug |

Slice 5 beschneidet den Sprachumfang. Der Test oben schlägt fehl, sobald dabei
eine Sprache verschwindet, auf die die Registry noch zeigt.
