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
| Push auf irgendeinen Zweig außer `main` | Tests, Typprüfung, installierbares Paket als Job-Artefakt (4 Wochen) |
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

Der höchste Bump im Bereich gewinnt. Gibt es noch keinen Tag, dient die Version
in `appinfo/info.xml` als Ausgangspunkt — das ist der einzige Fall, in dem sie
zählt.

Beim Bauen schreibt `ci/package.sh` die berechnete Version in die `info.xml`
**im Paket**. Die Versionsnummern in `info.xml` und `package.json` im Repo
wandern nicht mit; sie sind Entwicklungsplatzhalter. Wer im Repo wissen will,
was veröffentlicht ist, schaut in die Tags.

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

## Was für den App Store noch fehlt

Ein GitLab-Release ist damit möglich, und das Paket lässt sich auf einer
Instanz installieren. Für apps.nextcloud.com fehlen noch:

- **Die Signatur.** Der Store nimmt nur signierte Pakete. Dafür braucht es ein
  Zertifikat von Nextcloud (Antrag gegen `nextcloud/app-certificate-requests`),
  danach `occ integrity:sign-app` als Schritt im `package`-Job und
  `appinfo/signature.json` im Paket.
- **Eine öffentliche Download-URL.** Der Store holt das Tarball selbst ab; die
  Package Registry eines privaten Projekts ist für ihn nicht erreichbar.
- **Einen Screenshot** samt `<screenshot>`-Eintrag. Das Element verlangt eine
  absolute HTTPS-URL, hängt also am selben Punkt wie die Download-URL.
- die Entscheidung aus `vision.md`, dass der Store zu 1.0 kommt

Erledigt sind `<bugs>` und `<repository>` in der `info.xml` (ohne `<bugs>`
validiert sie nicht gegen `info.xsd`), der AGPL-Text in `COPYING`, das
`README.md` und das App-Icon in `img/app.svg`.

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
