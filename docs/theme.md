# Hell und Dunkel

In der Voreinstellung „Like Nextcloud“ folgt der Editor der Instanz. Nicht
ungefähr: seine Hintergrundfarbe ist dieselbe wie Nextclouds
`--color-main-background`, sonst säße ein helles Rechteck mitten in einer
dunklen Oberfläche. Wer bewusst ein anderes Theme wählt, bekommt genau dieses
Rechteck — das ist dann gewollt. Die wählbaren Themes stehen unten.

## Woran erkannt wird, ob es dunkel ist

**Nicht am Theme-Namen.** Die naheliegende Quelle wäre `data-themes` auf dem
`<body>`. Sie taugt nicht: bei der Voreinstellung steht dort `default`, und das
heißt „richte dich nach dem Betriebssystem". An der Referenz-Instanz gemessen:

```
data-themes: "default"     →  --color-main-background: #171717   (dunkel)
data-themes: "light"       →  --color-main-background: #ffffff
```

Der Name sagt also nichts darüber aus, was tatsächlich auf dem Schirm steht.
Entschieden wird deshalb über die **Hintergrundfarbe selbst**. Das trägt
zusätzlich für angepasste Themes und eigenes Branding, die es hier gar nicht
gibt und in fremden Instanzen sehr wohl.

## Der Schwellenwert

Nicht die halbe Helligkeit, sondern die Frage: liest sich schwarze oder weiße
Schrift auf diesem Grund besser? Beide Kontrastverhältnisse sind gleich bei

```
(L + 0.05)² = 0.0525   →   L ≈ 0.1791
```

Darunter dunkles Thema, darüber helles. Der Unterschied ist nicht akademisch:
mittleres Grau (`#808080`) hat eine relative Leuchtdichte von 0,216 — nach
halber Helligkeit wäre es „dunkel", trägt aber schwarze Schrift besser.

Die Leuchtdichte ist die relative Luminanz nach WCAG, also mit
Gamma-Korrektur und der Gewichtung 0,2126 / 0,7152 / 0,0722.

## Umschalten zur Laufzeit

Zwei Wege müssen beobachtet werden, weil Nextcloud beide benutzt:

1. Die Instanz tauscht die Variablen am Dokument — ein `MutationObserver` auf
   `class`, `data-themes` und `style`.
2. Das Betriebssystem wechselt, während `default` eingestellt ist — dabei
   ändert sich am Dokument **nichts**, nur `prefers-color-scheme`.

Nachgemessen: Hintergrund von `rgb(23,23,23)` auf `rgb(255,255,255)` ohne
Neuladen.

## Was übernommen wird (Voreinstellung)

Nur die beiden Flächenfarben plus die Zeilennummern. Die Syntaxfarben bleiben
Monacos eigene — Nextclouds Palette ist für Oberflächen gedacht, nicht für
Quelltext, und eine selbstgebaute Zuordnung wäre schlechter lesbar als die
erprobte.

Lässt sich eine Farbe nicht lesen, fällt der Editor auf `vs` beziehungsweise
`vs-dark` zurück. Monaco wirft bei einer fehlerhaften Farbe eine Ausnahme und
reißt die ganze Instanz mit; deshalb geht nichts Ungeprüftes an ihn.

## Wählbare Themes

Neun Themes aus VS Code, alle unter MIT: One Dark Pro, Dracula, Monokai, Nord,
Solarized Dark, Tokyo Night, One Light, Quiet Light, Tokyo Night Light. Die
Lizenztexte stehen in `THIRD-PARTY-NOTICES.md` und liegen im Paket; jeder
Eintrag in `src/core/editor-themes.ts` verlinkt die Quelldatei auf einen festen
Commit.

### Warum die Farben umgerechnet werden müssen

VS-Code-Themes färben **TextMate-Scopes** (`entity.name.tag.yaml`,
`support.type.property-name.json`). Monacos Tokenizer vergeben eigene, gröbere
Namen (`type.yaml`, `string.key.json`). Ein Theme lässt sich deshalb nicht
einfach laden. Der Weg in zwei Schritten:

1. **Aus der Quelldatei vierzehn Rollen lesen** — Kommentar, Schlüsselwort,
   String, Zahl, Konstante, Typ, Tag, Attribut, JSON-Schlüssel und so weiter.
   Je Rolle wird ein typischer Scope so aufgelöst, wie VS Code es tut: die
   längste passende Präfix-Regel gewinnt. Die Werte sind übernommen, nicht
   nachempfunden.
2. **Rollen auf Monaco-Token legen** (`TOKENS` in `src/editor/monaco-theme.ts`).
   Zwei Zeilen darin sind nicht offensichtlich:
   - YAML-Schlüssel heißen bei Monaco `type`, in VS Code sind sie ein Tag.
     `type.yaml` bekommt deshalb die Tag-Farbe — sonst sähe jede
     `docker-compose.yml` anders aus als in VS Code.
   - `true`, `false` und `null` sind in JSON und YAML bei Monaco `keyword`, in
     VS Code Konstanten.

`inherit: false`: Sonst füllt Monaco jede Rolle, die ein Theme nicht setzt, mit
den Farben von `vs-dark` — gewählt für einen anderen Hintergrund. Ohne Erbe
fällt alles Ungesetzte auf die normale Textfarbe des Themes.

Ob ein Theme hell oder dunkel ist, entscheidet wieder die Hintergrundfarbe
(oben), nicht die Angabe der Quelle: Tokyo Night Light erklärt sich dort als
`dark`.

Im Browser geprüft an YAML, JSON, PHP und Shell sowie in der Konfliktansicht
unter Tokyo Night: Monacos Farben für eingefügte und entfernte Zeilen bleiben
dort lesbar.

### Kontrast

Ein Test verlangt für jedes Theme mindestens **4,5 : 1** zwischen Text und
Hintergrund (WCAG AA). **Solarized Light fehlt deshalb**: sein Text erreicht
4,1 : 1.

Für Syntaxfarben gibt es diese Grenze nicht. Kommentare liegen bei fast allen
Themes darunter (Nord 2,4, Quiet Light 2,1, One Dark Pro 3,7). Würde man das
verlangen, bliebe keins der bekannten Themes übrig; wer eines wählt, will genau
dieses Aussehen. Die zugänglichste Wahl bleibt die Voreinstellung mit Monacos
eigener Palette.

### Wo die Wahl gespeichert wird

Je Nutzer in Nextcloud (`IConfig::setUserValue`, App `source`, Schlüssel
`theme`), damit sie auf jedem Gerät gilt. `IConfig` ist ab Nextcloud 33
zugunsten von `IUserConfig` als veraltet markiert. Das gibt es aber erst ab
Nextcloud 32 (`@since 32.0.0`), und unterstützt wird ab 30. Nachgesehen in
Nextcloud 35: die alte Methode ist noch da.

Die Seite bekommt den Wert als Initial State mit, statt ihn nachzuladen —
sonst erschiene erst das Standard-Theme und dann das gewählte.

Der Server prüft nur die **Form** der ID (`^[a-z0-9-]{1,40}$`), nicht ob es
das Theme gibt. Die Liste lebt an einer Stelle, im Frontend; eine gespeicherte
ID, die es nicht mehr gibt, fällt dort auf „Like Nextcloud“ zurück. Geprüft
mit `occ user:setting admin source theme gone`.
