# Welche Dateien Source beansprucht

Zwei getrennte Fragen, wie im PRD festgelegt:

- **Öffnen können** — alles Textartige. Das kostet niemanden etwas.
- **Standard-Aktion werden** — nur eine kuratierte Liste. Eine Registrierung
  nimmt einer anderen App den Klick weg und ist damit ein Eingriff in die
  Instanz, kein Feature.

## Die Messung

27 Probedateien in die Referenz-Instanz gelegt und gefragt, was heute passiert.
Nextcloud 35.0.0, Auslieferungszustand.

**„Text" beansprucht 26 MIME-Typen** über den Viewer:

```
.conf  .css  .csv  .js  .json  .md  .php  .pl  .py  .sh  .txt  .xml  .yaml  .yml
```

**Zwölf Probedateien erkennt Nextcloud gar nicht** — `application/octet-stream`:

```
.env  Dockerfile  Makefile  .go  .ini  .log  .properties  .rb  .rs  .sql  .ts  .toml
```

Das sind Binärdateien für die Instanz. Kein Viewer bietet sie an, kein Editor
öffnet sie. Es ist genau die Liste, die ein Admin oder Homelab-Betreiber am
häufigsten anfasst — das Problem aus dem PRD, unmittelbar sichtbar.

Nebenbei belegt die Messung die Entscheidung „Endung statt MIME": `.ini` und
`.sql` sind für Nextcloud Binärdateien, `.conf` dagegen `text/plain`. Auf diese
Erkennung lässt sich nichts aufbauen.

## Die Liste

| Gruppe | Warum |
|---|---|
| **Unbestritten** — `.ini .toml .sql .ts .go .rs .rb .properties .log .tf .kt .swift .c .cpp .cs .java .lua …` | Niemand öffnet sie heute. Übernehmen kostet keine andere App etwas |
| **Bewusst übernommen** — `.yml .yaml .json .xml .sh .py .php .pl .css .js .conf` | „Text" öffnet sie als Fließtext. Genau dafür gibt es diese App |
| **Dateinamen ohne Endung** — `Dockerfile`, `Makefile`, `.env`, `.bashrc`, `compose.yml` … | Über die Endung nicht erreichbar, in der Zielgruppe alltäglich |
| **Bewusst nicht** — `.md .txt .csv .html .svg` | Siehe unten |

### Was ausgelassen bleibt

- **`.md`** — Produktentscheidung aus dem PRD. „Text" bietet darauf
  Echtzeit-Kollaboration, die Source per Nicht-Ziel nicht ersetzt. Ein Wechsel
  wäre eine Regression für bestehende Nutzer.
- **`.txt`** — der häufigste Textdateityp einer Instanz. Ihn zu übernehmen wäre
  der aggressivste mögliche Eingriff bei geringstem Gewinn.
- **`.csv`** — eine Tabelle, kein Quelltext.
- **`.html`, `.svg`** — eine Vorschau ist hier oft nützlicher als ein Editor.

Alle vier bleiben über den Kontextmenü-Eintrag **„Edit in Source"** erreichbar.
Das ist der Sinn der Trennung: niemandem etwas wegnehmen und trotzdem
verfügbar sein.

## Umsetzung

Zwei Aktionen, weil `default` eine Eigenschaft der Aktion ist und nicht der
Datei:

| Aktion | `default` | `enabled` |
|---|---|---|
| `source-edit` | `DefaultType.DEFAULT` | `claimsByDefault(pfad)` |
| `source-open` | — | textartig, aber nicht beansprucht |

Das Skript hängt an `LoadAdditionalScriptsEvent` und ist ein **eigenes Bundle**
(`js/files.mjs`, 44 kB) ohne Monaco. Es läuft auf jeder Dateiliste; der Editor
hat dort nichts verloren.

Die API hat sich in Nextcloud 35 geändert: `enabled(context)` bekommt ein
Objekt `{ nodes, view, folder, contents }`, nicht mehr `(nodes, view)`. Das
globale Register heißt `_nc_files_scope.v4_0.fileActions`; das frühere
`_nc_fileactions` gibt es nicht mehr. Deshalb `@nextcloud/files` in Version 4 —
eine ältere schriebe in einen Bereich, den niemand liest.
