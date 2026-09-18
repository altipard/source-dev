# Release

## Zweige

| Zweig | Rolle |
|---|---|
| Feature-Zweige | Arbeit an einer Sache, gehen nach `develop` |
| `develop` | Der Entwicklungsstand. Hier wird gearbeitet |
| `main` | Der Releasestand. Jeder Merge hierher kann ein Release auslösen |

Auf `main` wird nicht entwickelt. Die Pipeline hängt den Release nicht an
GitLabs Default-Branch, sondern an die Variable `RELEASE_BRANCH` in
`.gitlab-ci.yml` — der Default darf also auf `develop` stehen.

## Was die Pipeline tut

| Anlass | Ergebnis |
|---|---|
| Push auf irgendeinen Zweig außer `main` | Tests, Typprüfung, installierbares Paket und Quelltext-Archiv als Job-Artefakt (4 Wochen) |
| Merge auf `main`, wenn seit dem letzten Tag ein `feat:` oder `fix:` dazukam | zusätzlich Tag `vX.Y.Z`, Paket in der Package Registry, GitLab-Release mit Changelog |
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
öffentliches Repository verlangt die Lizenz **nicht** — Historie, Issues und
CI-Protokolle bleiben privat.

Sollen die Notizen in `docs/` nicht mitreisen, hält eine Zeile
`docs/ export-ignore` in `.gitattributes` sie zurück. Derzeit sind sie dabei,
damit die Verweise im README nicht ins Leere zeigen.

## Was für den App Store noch fehlt

Ein GitLab-Release ist damit möglich, und das Paket lässt sich auf einer
Instanz installieren. Für apps.nextcloud.com fehlen noch:

- **Die Signatur.** Der Store nimmt nur signierte Pakete. Dafür braucht es ein
  Zertifikat von Nextcloud (Antrag gegen `nextcloud/app-certificate-requests`),
  danach `occ integrity:sign-app` als Schritt im `package`-Job und
  `appinfo/signature.json` im Paket.
- **Eine öffentliche Download-URL.** Der Store holt das Tarball selbst ab; die
  Package Registry eines privaten Projekts ist für ihn nicht erreichbar. Weil
  `source-dev` privat bleibt, braucht es dafür einen anderen Ort — und dort
  muss das Quelltext-Archiv danebenliegen.
- **Einen Screenshot** samt `<screenshot>`-Eintrag. Das Element verlangt eine
  absolute HTTPS-URL, hängt also am selben Punkt wie die Download-URL.
- die Entscheidung aus `vision.md`, dass der Store zu 1.0 kommt

Erledigt sind `<bugs>` und `<repository>` in der `info.xml` (ohne `<bugs>`
validiert sie nicht gegen `info.xsd`), der AGPL-Text in `COPYING`, das
`README.md` und das App-Icon in `img/app.svg`.

## Signatur

Die Stufe `sign` liegt zwischen `package` und `release` und **existiert nur,
wenn zwei CI-Variablen gesetzt sind**. Fehlen sie, überspringt GitLab den Job,
und `upload` schreibt in sein Protokoll, dass ein unsigniertes Paket hochgeht.
Nichts bricht, es fehlt nur die Signatur.

### Das Zertifikat besorgen

Nextcloud stellt Zertifikate je App-ID aus. Der Ablauf:

```bash
openssl req -nodes -newkey rsa:4096 -keyout source.key -out source.csr \
  -subj "/CN=source"
```

Die `source.csr` kommt als Pull Request nach
`nextcloud/app-certificate-requests`; zurück kommt `source.crt`. Der private
Schlüssel verlässt dabei nie den eigenen Rechner.

### In GitLab hinterlegen

Beide Dateien werden base64-kodiert als **maskierte, geschützte** CI-Variablen
eingetragen (Settings → CI/CD → Variables):

| Variable | Inhalt |
|---|---|
| `APP_CERTIFICATE_B64` | `base64 -i source.crt` |
| `APP_PRIVATE_KEY_B64` | `base64 -i source.key` |

Base64 in einer Zeile, weil GitLab nur einzeilige Werte maskieren kann. Der
Job dekodiert sie unter `umask 077` nach `/tmp` und lässt sie dort.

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

Das signierte Tarball landet in `signed/`, `upload` bevorzugt es gegenüber dem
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
