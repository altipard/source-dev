# Hell und Dunkel

Der Editor folgt der Instanz. Nicht ungefähr: seine Hintergrundfarbe ist
dieselbe wie Nextclouds `--color-main-background`, sonst säße ein helles
Rechteck mitten in einer dunklen Oberfläche.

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

## Was übernommen wird

Nur die beiden Flächenfarben plus die Zeilennummern. Die Syntaxfarben bleiben
Monacos eigene — Nextclouds Palette ist für Oberflächen gedacht, nicht für
Quelltext, und eine selbstgebaute Zuordnung wäre schlechter lesbar als die
erprobte.

Lässt sich eine Farbe nicht lesen, fällt der Editor auf `vs` beziehungsweise
`vs-dark` zurück. Monaco wirft bei einer fehlerhaften Farbe eine Ausnahme und
reißt die ganze Instanz mit; deshalb geht nichts Ungeprüftes an ihn.
