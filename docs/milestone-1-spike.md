# Milestone 1 — Machbarkeits-Spike: Worker unter der Nextcloud-CSP

**Ergebnis: bestanden.** Monacos Worker laufen als echte Threads unter einer
unveränderten Nextcloud-CSP. `blob:` wird nicht gebraucht.

Durchgeführt am 2026-09-18 gegen Nextcloud **35.0.0** (`nextcloud:35.0.0-apache`),
Monaco **0.56.0**, Vite **8.3**. Reproduzierbar über `source-ops/nextcloud`.

Beleg: `docs/milestone-1-bestanden.png`

---

## Befund 1 — Ohne eigene CSP-Deklaration ist jeder Worker blockiert

Nextcloud sendet standardmäßig **keine `worker-src`-Direktive**. Nach CSP-3 fällt
`worker-src` dann auf `child-src` und weiter auf `script-src` zurück. `script-src`
enthält in Nextcloud aber ausschließlich einen Nonce:

```
script-src 'nonce-kwI7NNQgcK…'
```

Ein Nonce gilt nur für Script-*Elemente* und lässt sich nicht auf
`new Worker(url)` anwenden. Folge: **auch gleich-origin Worker aus dem
App-Verzeichnis sind blockiert**, nicht nur `blob:`-Worker.

Die App muss die Direktive daher selbst anfordern:

```php
$csp = new ContentSecurityPolicy();
$csp->addAllowedWorkerSrcDomain("'self'");
$response->setContentSecurityPolicy($csp);
```

`'self'` genügt. `blob:` wird bewusst **nicht** angefordert.

**Gemessene Gegenprobe** (Direktive auskommentiert):

```
CSP: worker-src blockierte …/json.worker.js
CSP: worker-src blockierte …/editor.worker.js
→ "Could not create web worker(s). Falling back to … main thread"
```

## Befund 2 — Die notifications-App verdeckt den Fehler (wichtig)

`apps/notifications/lib/Listener/CSPListener.php` registriert einen Listener auf
`AddContentSecurityPolicyEvent` und fügt `worker-src 'self'` der
**zusammengeführten Policy jeder Seite** hinzu — nicht nur der eigenen.

Da notifications mitgeliefert und standardmäßig aktiv ist, funktionieren Worker
auf einer Standardinstanz **auch ohne eigene Deklaration**. Das ist eine
unsichtbare Fremdabhängigkeit mit zwei Konsequenzen:

1. Ein Admin, der notifications deaktiviert, würde Source brechen.
2. Der Listener prüft `$user instanceof IUser` und greift damit **nicht auf
   öffentlichen Freigabe-Links**. Genau dort verlässt sich Source also auf
   nichts — und die Freigabe-Link-Unterstützung ist eine Anforderung aus dem PRD.

Die eigene Deklaration ist deshalb keine Redundanz, sondern Korrektheit.
Nachgewiesen: mit deaktivierter notifications-App und eigener Deklaration läuft
Source vollständig.

## Befund 3 — Das Bundle muss ein ES-Modul sein (Architekturzwang)

Monaco 0.56 hat **zwei getrennte Worker-Pfade**:

| Pfad | Verwendet von | Fragt `MonacoEnvironment`? |
|---|---|---|
| `internal/common/workers.js` → `getWorker()` | Sprach-Worker (json, css, html, ts) | **ja** |
| `WebWorkerDescriptor` → `_createWorker()` | `editorWorkerService` (Kern) | **nein** |

Der zweite Pfad leitet seine URL aus `import.meta.url` ab und startet den Worker
mit `type: "module"`. Im IIFE-Build ist `import.meta` leer — der Kern-Worker
startet nicht.

Daraus folgt eine harte Vorgabe: **Das Bundle wird als ES-Modul gebaut und als
ES-Modul eingebunden.** Nextclouds `Util::addScript()` erzeugt ein klassisches
Script-Tag und ist damit unbrauchbar. Stattdessen:

```php
// templates/index.php
emit_script_tag($mainScript, '', 'module');
```

`emit_script_tag()` setzt den CSP-Nonce selbst. Die URL kommt aus
`IURLGenerator::linkTo()` — `OCP\Util::linkTo()` existiert **nicht**.

## Befund 4 — Funktionale Tests erzeugen falsche Positive

Monaco fällt bei blockierten Workern **still auf den Hauptthread zurück** und
liefert dieselben Diagnosen. Ein Test der Art „erscheint eine JSON-Fehlermarkierung?"
besteht deshalb in **beiden** Fällen.

Der erste Durchlauf dieses Spikes ist genau daran gescheitert und meldete
„bestanden", obwohl kein einziger Worker lief; nur die Konsolenwarnung
verriet es.

**Konsequenz für alle künftigen Worker-Tests:** nicht das Ergebnis prüfen,
sondern die Worker-Erzeugung instrumentieren (`Worker`-Konstruktor umschließen)
und Monacos Fallback-Warnung abfangen. Siehe `src/main.ts`.

## Befund 5 — Bundle-Größe

Vollständiges Monaco: **3,9 MB roh / 998 kB gzip** für `main.js`, plus Worker.
Das PRD spricht von „wenigen MB". Für Milestone 2 muss der Sprachumfang
beschnitten werden (nur benötigte Sprachen importieren statt `monaco-editor`
als Ganzes).

## Befund 6 — Entwicklungsumgebung: Opcache

Das offizielle Image setzt `opcache.revalidate_freq=60`. PHP-Änderungen wirken
dadurch bis zu 60 Sekunden lang nicht — ein Fehlerbild, das leicht als
Anwendungsfehler missgedeutet wird. Behoben in
`source-ops/nextcloud/php/zz-source-dev.ini`.

## Befund 7 — `linkTo()` liefert keinen Cache-Buster

`Util::addScript()` hängt automatisch `?v=<hash>` an und invalidiert damit den
Browser-Cache bei jedem App-Update. `IURLGenerator::linkTo()`, das wegen Befund 3
an seine Stelle tritt, tut das **nicht**.

Folge: Nach einem Update laden Browser weiterhin das alte Bundle. Im Spike ist
das aufgetreten und sah zunächst nach einem Build-Fehler aus.

Milestone 2 braucht daher einen eigenen Cache-Buster im Template, gespeist aus
der App-Version in `info.xml`.

---

## Offene Punkte für Milestone 2

- Layout: die Seite nutzt Nextclouds App-Container noch nicht (kosmetisch).
- Sprachumfang beschneiden, siehe Befund 5.
- Verhalten auf öffentlichen Freigabe-Links noch nicht gemessen (Befund 2).
- Cache-Buster für das Modul-Script (Befund 7).

---

## Nachtrag aus Slice 0 (Milestone 2)

Drei Punkte dieses Berichts haben sich beim Bau des Gerüsts als falsch oder zu
eng erwiesen. Der Bericht bleibt stehen, wie er war; hier steht, was gilt.

### Befund 3 war zu eng: `Util::addScript()` ist doch der richtige Weg

Der Zwang zum ES-Modul stimmt. Die Schlussfolgerung, das schließe
`Util::addScript()` aus, stimmt nicht — ausgeschlossen war nur der falsche
Dateiname. `lib/private/Template/functions.php` entscheidet über die Endung:

```php
$type = str_ends_with($fileName, '.mjs') ? 'module' : '';
```

Und `JSResourceLocator` sucht bei `addScript('source', 'main')` zuerst
`main.mjs`, dann `main.js`. Das Bundle heißt deshalb `main.mjs`, und der
handgeschriebene `emit_script_tag`-Aufruf im Template ist entfallen.

### Befund 7 erledigt sich für Produktion — nicht fürs Entwickeln

`addScript` hängt einen Cache-Buster an (`?v=2e517fd5-0`) und baut zusätzlich
eine Import-Map. Das Problem aus Befund 7 — gar kein Buster — ist damit weg.

Der Buster ist allerdings ein Hash der **App-Version**, nicht der Datei
(`lib/private/TemplateLayout.php`):

```php
$hash = substr(md5($appVersion), 0, 8);
```

Für Nutzer ist das genau richtig: die URL ändert sich, wenn die App aktualisiert
wird. Beim Entwickeln ändert ein Rebuild sie nie. Dazu markiert Nextclouds
`.htaccess` jedes Asset mit `?v=` als `immutable` — der Browser fragt also nicht
einmal nach.

**Beim Entwickeln hilft nur ein harter Reload.** Drei Versuche, das an der
Instanz zu umgehen, sind gescheitert; sie stehen hier, damit sie niemand
wiederholt:

| Versuch | Warum er nicht trägt |
|---|---|
| `debug => true` in der Instanz-Konfiguration | Lässt den `?v=`-Parameter weg. Wirkte genau einmal — weil sich dadurch die URL änderte. Danach greift `max-age=15778463` auf der neuen URL |
| `<Location>` mit `Header always set Cache-Control` | Ersetzt den Header aus der `.htaccess` nicht, sondern tritt daneben. Gegen `immutable` in der zweiten Zeile kommt er nicht an |
| Tiefere `.htaccess` ins App-Verzeichnis gemountet | Greift nicht, und Docker legt das fehlende Mount-Ziel als leere Datei im App-Repo an |
| `<Directory>`-Block für das App-Verzeichnis | Verliert ebenfalls gegen die `.htaccess`, obwohl `AllowOverride All` gilt |
| `occ config:app:set source installed_version` | Falscher Hebel. `AppManager::getAppVersion()` liest `$appInfo['version']` aus `info.xml`, nicht die App-Konfiguration |

Der einzige Wert, der den Cache-Buster ändert, ist `<version>` in `info.xml`.
Ihn bei jedem Build hochzuzählen hieße, bei jedem Build eine versionierte Datei
zu ändern.

**Die Lösung gehört an den Arbeitsplatz, nicht an die Instanz:** in den
Chrome-DevTools unter *Network* das Häkchen „Disable cache", DevTools beim
Entwickeln offen lassen. Umgeht den Cache vollständig, auch `immutable`.

Für Nutzer ist hier nichts kaputt: bei einer neuen App-Version ändert sich die
URL wie vorgesehen. Das Problem existiert nur in einem Ablauf, in dem sich die
Dateien ändern, ohne dass die Version es tut.

### Neu: das Stylesheet wurde nie geladen

Vite legt Monacos CSS als eigene Datei ab und bindet sie nicht ein. Der Spike
lief 158 kB Monaco-CSS unbenutzt daneben her — sichtbar nur daran, dass das
Bundle keinerlei Style-Injektion enthält:

```
$ grep -c "createElement('style')" js/main.mjs
0
```

Der Editor war also nie vollständig gestylt; es fiel nicht auf, weil Monaco auch
ohne sein Stylesheet etwas anzeigt. Der Build schreibt jetzt nach `js/` **und**
`css/`, und der Controller lädt beides über `addScript`/`addStyle`.
