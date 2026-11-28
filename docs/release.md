# Release

## Zweige

| Zweig | Rolle |
|---|---|
| Feature-Zweige | Arbeit an einer Sache, gehen nach `develop` |
| `develop` | Der Entwicklungsstand. Hier wird gearbeitet |
| `main` | Der Releasestand. Jeder Merge hierher kann ein Release auslösen |

Auf `main` wird nicht entwickelt. Die Pipeline hängt den Release nicht an
GitHubs Default-Branch, sondern an die Variable `RELEASE_BRANCH` in
`.github/workflows/ci.yml` — der Default darf also auf `develop` stehen.

## Was die Pipeline tut

| Anlass | Ergebnis |
|---|---|
| Push auf irgendeinen Zweig außer `main` | Tests, Typprüfung, installierbares Paket und Quelltext-Archiv als Workflow-Artefakt (4 Wochen) |
| Merge auf `main`, wenn seit dem letzten Tag ein `feat:` oder `fix:` dazukam | zusätzlich Tag `vX.Y.Z` und GitHub-Release mit Changelog, Paket und Quelltext-Archiv als Assets |
| Merge auf `main` ohne solche Commits | kein Release, Pipeline bleibt grün |

## Wie die Versionsnummer entsteht

Die Wahrheit über veröffentlichte Versionen sind die Git-Tags, nicht die
Dateien im Repo. `ci/version.sh` nimmt den höchsten Tag `vX.Y.Z` und liest die
Commits seither:

| Commit seit dem letzten Tag | Bump |
|---|---|
| `feat!:` oder `BREAKING CHANGE:` im Body | major — solange die Major 0 ist, stattdessen minor |
| `feat:` | minor |
| `fix:` oder `perf:` | patch |
| alles andere (`docs:`, `refactor:`, `chore:`, Merges) | keiner |

Der höchste Bump im Bereich gewinnt.

Fehlt jeder Tag, **rät das Skript nicht**, sondern bricht ab. Sonst könnte ein
Lauf ohne geholte Tags auf den Platzhalter im Repo zurückfallen und eine
Version unterhalb des letzten Releases vergeben — und der Tag entstünde
trotzdem. Für das allererste Release öffnet `SOURCE_FIRST_RELEASE=1` diesen
Weg bewusst; dann dient die Version in `appinfo/info.xml` als Ausgangspunkt.

Beim Bauen schreibt `ci/package.sh` die berechnete Version in die `info.xml`
**im Paket**. Die Nummern in `info.xml`, `package.json` und `package-lock.json`
stehen deshalb dauerhaft auf `0.0.0` — ein Platzhalter, den niemand für eine
veröffentlichte Version halten soll. Wer wissen will, was draußen ist, schaut
in die Tags.

Die Referenzinstanz zeigt entsprechend `0.0.0` an, weil sie direkt auf dem
Arbeitsverzeichnis läuft. Und weil Nextclouds Cache-Buster `?v=` aus dieser
Nummer entsteht, ändert er sich im Entwicklungsablauf nie — siehe den Hinweis
zum Browser-Cache in `CLAUDE.md`.

Zweig-Builds bekommen eine Vorabversion: `0.3.0-dev.42.g1a2b3c4` — nächste
Version, Pipeline-Nummer, Commit. Die sortiert nach semver unter `0.3.0` und ist
für jeden Build verschieden. Das ist praktisch, weil Nextcloud Assets über die
App-Version cacht (siehe `docs/milestone-1-spike.md`, Nachtrag): ein Testpaket
mit neuer Nummer erscheint auf der Instanz sofort.

## Ein Paket von Hand bauen

```bash
ci/version.sh next                        # welche Version käme als nächstes
SOURCE_PRERELEASE=dev.local ci/version.sh next
ci/package.sh 0.3.0-dev.local             # baut build/source-<version>.tar.gz
```

Das Tarball entpackt sich zu `source/` und gehört in das `apps`- oder
`custom_apps`-Verzeichnis der Instanz.

`ci/package.sh` bricht ab, wenn die Version kein semver ist, wenn `info.xml`
nicht genau ein `<version>`-Element hat, wenn Bundle, Template oder Stylesheet
im Paket fehlen oder wenn `src/` oder `node_modules/` hineingeraten sind.

## Das Quelltext-Archiv

Jedes Release bringt zwei Archive: `source-<version>.tar.gz` zum Installieren
und `source-<version>-src.tar.gz` zum Nachbauen. Das zweite entsteht aus
`git archive HEAD`, enthält also genau die versionierten Dateien des
Release-Commits — kein `js/`, kein `node_modules/`, keine Historie.

Der Grund ist die AGPL: Wer das Paket bekommt, hat Anspruch auf den Quelltext
dazu, und zwar „an derselben Stelle". Das Archiv daneben erfüllt das. Ein
öffentliches Repository verlangt die Lizenz **nicht**; dass `source-dev`
öffentlich ist, hat einen anderen Grund — der App Store holt Paket und
Screenshot ohne Anmeldung ab.

Sollen die Notizen in `docs/` nicht mitreisen, hält eine Zeile
`docs/ export-ignore` in `.gitattributes` sie zurück. Derzeit sind sie dabei,
damit die Verweise im README nicht ins Leere zeigen.

## App Store

Source steht seit 0.6.2 (2026-11-26) unter
<https://apps.nextcloud.com/apps/source>. Der Store kam bewusst vor 1.0: Das
Go/No-Go zu Stufe 2 lebt von echter Resonanz, und die gibt es ohne
Store-Eintrag nicht. 1.0 bleibt der Meilenstein für vollständige Doku und den
Migrationshinweis.

Alles, was die Store-Seite zeigt — Beschreibung, Kategorien, Screenshot, Link
zur Nutzer-Doku —, liest der Store aus der `info.xml` des **hochgeladenen
Pakets**. Eine Änderung daran erscheint erst mit dem nächsten Release.

### Ein Release hochladen

Noch von Hand, nach jedem Release der Pipeline:

```bash
v=0.7.0
curl -fLO "https://github.com/altipard/source-dev/releases/download/v$v/source-$v.tar.gz"
openssl dgst -sha512 -sign ~/.nextcloud/certificates/source.key "source-$v.tar.gz" | openssl base64
```

Dann unter <https://apps.nextcloud.com/developer/apps/releases/new> die
Download-URL von oben und die Signatur eintragen (der Workflow schreibt die
URL auch ins Protokoll des `release`-Jobs), *Nightly* nicht anhaken.

Diese Signatur ist nicht `appinfo/signature.json`. Sie gilt dem Tarball als
Ganzem und belegt dem Store, dass der Upload vom Inhaber des Zertifikats kommt.
`signature.json` gilt den einzelnen Dateien und wird von jeder Instanz geprüft.

Einmalig vorher, beim ersten Release: die App-ID registrieren unter
<https://apps.nextcloud.com/developer/apps/new>, mit `source.crt` und der
signierten App-ID
(`echo -n source | openssl dgst -sha512 -sign source.key | openssl base64`).

### Was danach passiert

Beobachtet beim Upload von 0.6.2 und 0.7.0:

| Wo | Wann sichtbar |
|---|---|
| Store-Seite | sofort |
| `api/v1/apps.json` | nach Minuten — die Liste liegt hinter einem CDN (`max-age=14400`), und dessen Knoten antworten eine Weile unterschiedlich |
| Instanzen | erst wenn ihr Cache `appdata_<instanceid>/appstore/apps.json` erneuert ist; bis dahin meldet `occ app:install` „not found on the appstore" |
| Screenshot | nach rund fünf Minuten. Der Store liefert Bilder über seinen Proxy `usercontent.apps.nextcloud.com` aus; vorher antwortet der mit „File not found" |

Wer eine Instanz nicht warten lassen will: die Cache-Datei löschen und
`occ app:install source` wiederholen, bis das CDN mitspielt.

### Der Screenshot

`screenshots/editor.jpg`, bewusst nicht unter `img/`: `ci/package.sh` packt
`img/` vollständig ins Paket, und das Bild hat in einer Installation nichts zu
suchen. Die URL in der `info.xml` zeigt auf `main`. Aufgenommen mit englischer
Oberfläche, weil der Store international gelesen wird.

### Offen

- **Upload automatisieren.** Der Store bietet laut seiner Doku eine REST-API
  für Releases mit Token aus dem Store-Konto; ein Job nach `release` könnte den
  Handgriff oben übernehmen. Nicht ausprobiert.

## Signatur

Die Stufe `sign` liegt zwischen `package` und `release` und **signiert nur, wenn
zwei Repository-Secrets gesetzt sind**. Fehlen sie, endet der Job ohne
Signatur, und `release` schreibt in sein Protokoll, dass ein unsigniertes Paket
hochgeht. Nichts bricht, es fehlt nur die Signatur. Bis 0.7.0 lief das in
GitLab (`source-editor/source-dev`), seit dem Umzug nach
`altipard/source-dev` in GitHub Actions.

### Das Zertifikat besorgen

Nextcloud stellt Zertifikate je App-ID aus. Der Ablauf:

```bash
openssl req -nodes -newkey rsa:4096 -keyout source.key -out source.csr \
  -subj "/CN=source"
```

Die `source.csr` kommt als Pull Request nach
`nextcloud/app-certificate-requests`; zurück kommt `source.crt`. Der private
Schlüssel verlässt dabei nie den eigenen Rechner.

### In GitHub hinterlegen

Beide Dateien werden base64-kodiert als Repository-Secrets eingetragen
(Settings → Secrets and variables → Actions):

| Variable | Inhalt |
|---|---|
| `APP_CERTIFICATE_B64` | `base64 -i source.crt` |
| `APP_PRIVATE_KEY_B64` | `base64 -i source.key` |

Base64 in einer Zeile, damit kein Zeilenumbruch beim Kopieren verloren geht.
Oder direkt: `base64 -i source.key | gh secret set APP_PRIVATE_KEY_B64`. Der
Job dekodiert sie nach `/tmp`, setzt `chmod 600` und übergibt sie an
`www-data`, unter dem `occ` läuft. Ein pauschales `umask 077` ginge nicht: Es
sperrte `www-data` auch aus der Nextcloud aus, die der Job dafür installiert.

### Was der Job tut

`occ integrity:sign-app` braucht eine laufende Nextcloud, nicht nur openssl —
deshalb installiert der Job im Image `nextcloud:35-apache` eine
SQLite-Instanz, signiert das entpackte Paket und schreibt
`appinfo/signature.json` hinein.

Danach prüft er die eigene Arbeit: das signierte Verzeichnis wandert nach
`custom_apps`, die App wird aktiviert, und erst dann läuft
`occ integrity:check-app source`. Es zählt nicht, dass wir signiert haben,
sondern dass ein Server die Signatur annimmt.

Drei Verhaltensweisen von `integrity:check-app`, gemessen in Nextcloud 35,
die das Gate so aussehen lassen, wie es aussieht:

| Lage | Exit | Ausgabe |
|---|---|---|
| App nicht aktiviert | 0 | `App signature not found, skipping` — die Prüfung findet gar nicht statt |
| Signatur ungültig | 1 | `Certificate is not valid.` |
| keine Signatur im Paket | 0 | `App signature not found, skipping` |

Der Job scheitert deshalb bei Exit ungleich 0 **und** bei jeder Ausgabe, die
nach übersprungener Prüfung klingt. Ein stiller Erfolg ist die einzige Lage,
die durchgeht.

Das signierte Tarball landet in `signed/`, `release` bevorzugt es gegenüber dem
unsignierten aus `build/`, und das Release trägt den Vermerk, dass es signiert
ist.

## Warum in `package-lock.json` ein Eintrag von Hand steht

`npm ci` besteht darauf, dass jede in `package.json` erreichbare Abhängigkeit
in der Lockdatei ein Paket hat — auch jede optionale Plattform-Binärdatei.
rolldown (über Vite) deklariert unter anderem
`@rolldown/binding-openharmony-arm64`. Den `os`-Wert `openharmony` kennt npm
nicht, also lässt es das Paket beim Schreiben der Lockdatei weg, verlangt es
beim Lesen aber trotzdem. Ergebnis: `npm install` lokal grün, `npm ci` in der
CI rot.

Weder ein erneutes `npm install` noch `--os=openharmony --cpu=arm64` tragen es
nach. Der Eintrag ist deshalb von Hand ergänzt, mit Version, Tarball-URL und
Integrity aus der Registry — genau so, wie npm ihn schriebe, wenn es die
Plattform kennen würde. Einmal vorhanden, bleibt er bei `npm install` erhalten.

Fällt `npm ci` künftig mit `Missing: … from lock file` aus, ist es dieselbe
Sache mit einer anderen Plattform.
