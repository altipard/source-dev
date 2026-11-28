# Oberfläche

Source soll sich nicht „gut" anfühlen, sondern **wie Nextcloud**. Dieses
Dokument hält fest, was daran überprüfbar ist.

## Die Regeln kommen aus der Instanz, nicht aus dem Gedächtnis

Nextcloud hat [Design-Richtlinien](https://docs.nextcloud.com/server/latest/developer_manual/design/index.html).
Die maßgeblichen Werte stehen aber als CSS-Variablen in der laufenden Instanz —
dort wurden sie abgelesen:

| Variable | Wert | gilt für |
|---|---|---|
| `--default-clickable-area` | 34px | Mindesthöhe jedes Knopfes |
| `--default-font-size` | 15px | Fließtext und Knöpfe |
| `--font-size-small` | 13px | Nebensächliches |
| `--default-grid-baseline` | 4px | Abstände nur in Vielfachen |
| `--border-radius-element` | 8px | Knöpfe |
| `--border-radius-container` | 12px | Dialoge |

Gegenprobe an Nextclouds eigenem Knopf: `min-height: 34px`, `font-size: 15px`,
`border-radius: 8px`. Die Zahlen im Stylesheet sind deshalb keine, sondern
`calc(var(--default-grid-baseline) * n)`.

**Eine Falle:** `--color-warning` ist `#3D3010` — eine *Hintergrund*farbe. Die
Textfarbe heißt `--color-warning-text`. Wer der Dokumentation folgt statt zu
messen, baut hier einen Kontrastfehler ein.

Für eine Leiste *innerhalb* einer App gibt die Layout-Richtlinie nichts vor; sie
beschreibt nur zwei übliche Muster. Unsere Leiste verstößt also gegen keine
Regel, es gibt keine.

## Warum kein `@nextcloud/vue`

Gemessen, nicht geschätzt: Vue 3 mit `NcButton` und `NcDialog` kostet 270 kB roh
/ **94 kB gzip**, plus 20 kB CSS — rund +10 % auf ein Bundle von 945 kB.

Der Nutzen wäre vor allem ein barrierefreier Dialog gewesen. Den gibt es
billiger: **das native `<dialog>` mit `showModal()`** bringt Fokusfalle, inerten
Hintergrund, Escape-Behandlung und Fokus-Rückgabe vom Browser mit, für null
Bytes. Damit bleibt als Nutzen nur Styling, und das sind zehn Zeilen CSS mit den
Variablen oben.

Die Entscheidung gilt für die jetzige Oberfläche. Kommt Stufe 2 mit Explorer,
Tabs und Einstellungen, ist sie neu zu rechnen.

## Barrierefreiheit

Geprüft gegen WCAG 2.2. Was daraufhin geändert wurde:

| Befund | Abhilfe |
|---|---|
| Zustandswechsel wurden Screenreadern nie gemeldet (SC 4.1.3) | `role="status"` auf der Anzeige; zusätzlich ein `role="alert"`-Bereich, der nur bei Konflikt und Fehlschlag spricht — „Saved" darf nicht unterbrechen, ein verweigertes Speichern schon |
| Dialog hatte keine Fokusfalle, obwohl `aria-modal="true"` das behauptete | natives `<dialog>` + `showModal()` |
| Fokus kehrte nach dem Schließen nirgendwohin zurück | erledigt der Browser beim nativen Dialog |
| Konfliktansicht nahm den Fokus nicht mit, während der Editor verschwand | `conflictElement.focus()` beim Öffnen |
| Der Diff ist reine Farbe — vor einer unumkehrbaren Entscheidung | Textzeile darüber: „2 lines added, 1 line removed." |
| Scheiterte das Laden, gab es keinen bedienbaren Ausweg | Zurück-Knopf wird **vor** dem Laden sichtbar |
| Warnfarbe mit festem Rückfallwert konnte Kontrast verfehlen | Rückfall ist jetzt `--color-main-text`, nie ein fester Wert |
| Voreingestellter Fokus lag auf „Save and leave" | `autofocus` auf „Cancel" — der ungefährlichen Wahl |
| `role="dialog"` bei einer Warnung | `role="alertdialog"` |

### Bewusst nicht geändert

- **Der Speichern-Knopf bleibt `disabled`, wenn nichts offen ist.** Ein
  deaktivierter Knopf ist nicht mit der Tastatur erreichbar und erklärt sich
  nicht. Die Alternative — ein aktiver Knopf, der nichts tut — ist schlechter,
  und die Zustandsanzeige daneben sagt „Saved". Nextcloud macht es ebenso.
- **Strg+S ist zweimal gebunden**, einmal in Monaco und einmal am Fenster. Der
  doppelte Aufruf ist unschädlich: `EditorDocument.save()` gibt bei laufendem
  Schreibvorgang dieselbe Zusage zurück, und ein Test hält das fest.

## Zwei Fallen des nativen `<dialog>` in Nextcloud

Beide sind erst beim Benutzen aufgefallen, nicht beim Messen.

### Nextcloud zeichnet auch den geschlossenen Dialog

Der Server liefert einen alten HTML5-Reset aus:

```css
article, aside, dialog, figure, footer, header, hgroup, nav, section { display: block }
```

Die Zeile stammt aus einer Zeit, in der `<dialog>` keine eigene Bedeutung
hatte. **Autoren-CSS schlägt das Browser-Stylesheet**, unabhängig von
Spezifität — also gewinnt sie gegen `dialog:not([open]) { display: none }`.
Folge: die Knöpfe liegen dauerhaft im Seitenfluss über dem Editor, und ein
Klick ruft `close()` auf einem nicht offenen Dialog, also nichts. Abhilfe ist
eine Zeile:

```css
#source-ask:not([open]) { display: none; }
```

### Escape wird auf der Seite abgefangen

Gemessen: beim Ankommen am `window` ist `defaultPrevented === true`. Irgendetwas
auf der Nextcloud-Seite unterdrückt die Standardaktion und damit die
Schließanforderung des Browsers. Der Dialog behandelt Escape deshalb selbst.

Ein früherer Kontrollversuch — ein unberührtes `<dialog>` in derselben Seite —
schien zu zeigen, dass es am Testwerkzeug liegt. Er war wertlos: der
Probe-Dialog lag in derselben Seite mit demselben Abfänger.

Auch die Fokus-Rückgabe ist ausgeschrieben statt dem Browser überlassen: er gibt
den Fokus an das zurück, was ihn vorher hatte, und das ist der Editor, wenn der
Dialog per Klick geöffnet wurde.

### Und er klebt oben links

Derselbe Reset setzt `margin: 0`. Ein modaler Dialog wird aber über
`margin: auto` zentriert; ohne das sitzt er an der linken oberen Ecke. Erst beim
Einstellungsdialog aufgefallen, betraf aber den Dialog beim Verlassen genauso.
Beide haben jetzt `margin: auto`.

## Tab im Editor (SC 2.1.2)

Gemessen: Tab fügt im Editor Einrückung ein und bewegt den Fokus **nicht**.
Monacos eigener Umschalter war über `Ctrl+M` nicht erreichbar — ohne Abhilfe
wäre der Editor eine Tastaturfalle.

Deshalb bindet die App die Umschaltung selbst:

```ts
editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyM, () => {
	editor.trigger('source', 'editor.action.toggleTabFocusMode', null)
})
```

Und sagt es: eine unsichtbare Zeile vor dem Editor nennt die Tastenkombination
der Plattform. Nachgewiesen — nach ⌘M verlässt Tab den Editor, ohne Einrückung
einzufügen.

Freigabe-Links: siehe [share-links.md](share-links.md).


## Den Unterschied hören statt sehen

Die Textzeile („3 lines added, 3 lines removed.") sagt den Umfang, nicht den
Inhalt. Monaco bringt dafür eine eigene Ansicht mit, die den Unterschied linear
ausgibt — Sprungmarke, Zeilennummern beider Seiten, hinzugefügt und entfernt
untereinander statt nebeneinander:

```
1/1: @@ -2,18 +2,4 @@
 1  #!/usr/bin/env python3
 3  # my note
```

Erreichbar mit **F7** und **Shift+F7**. Eine unsichtbare Zeile neben der
Zusammenfassung sagt das an.

**Gebunden wird auf dem Panel, nicht auf dem Editor.** `addCommand` wirkt nur,
solange der Diff-Editor den Fokus hat — und beim Öffnen liegt der auf dem
Abschnitt, damit die Konfliktmeldung angesagt wird. Dieselbe Lehre wie bei
Escape und der Tab-Umschaltung: Monacos eigene Tastenbindungen erreichen diese
Seite nicht zuverlässig; gebunden wird auf der Ebene, die die App kontrolliert.

## Wo Tastenkombinationen stehen

Drei Ebenen wurden geprüft. Nur zwei taugen.

### Nextclouds vorgesehener Ort zeigt nichts an

`IFileAction` kennt ein Feld `hotkey`, und die Typdefinition sagt, die
Beschreibung erscheine „next to the hotkey in the shortcuts overview". Die
Files-App füllt es auch — `Delete`, `S`, `F2`, `D`, `t`.

An der Instanz gemessen: **im Kontextmenü steht keine einzige Taste**, nicht
einmal `F2` neben „Umbenennen". Eine globale Übersicht existiert nicht;
`KeyboardShortcutsSettings` gibt es nur innerhalb der photos-App als deren
eigene Komponente. Das Feld ist funktionsfähig und zukunftssicher, als
Auffindungsort heute aber wertlos.

### Monaco hat zwei, und man muss die richtige API wählen

```ts
editor.addCommand(keybinding, handler)              // erscheint nirgends
editor.addAction({ id, label, keybindings, … })     // Palette und Kontextmenü
```

Nur eine Aktion trägt ein `label`, und nur ein Label taucht in der
Kommandopalette (F1) und im Rechtsklick-Menü auf, mit der Taste daneben. Alle
Tastenkombinationen der App sind deshalb Aktionen, nicht Kommandos. Monaco
weist im Kontextmenü selbst auf `Command Palette F1` hin.

Zwei Bindungen laufen zusätzlich auf DOM-Ebene, weil Monacos Aktionen nur
greifen, solange sein Editor den Fokus hat: Strg+S am Fenster und F7 am
Konflikt-Panel. Beide prüfen vorher, ob der Editor den Fokus hat, damit nichts
doppelt auslöst.

### Die App selbst nennt die Taste dort, wo ihre Funktion sitzt

| Taste | Wo sie steht |
|---|---|
| ⌘S / Strg+S | als Titel am Speichern-Knopf |
| F7, Shift+F7 | sichtbar neben der Diff-Zusammenfassung — erscheint nur im Konfliktfall |
| ⌘M / Strg+M | unsichtbar für Screenreader vor dem Editor, sichtbar über F1 |

Die Tab-Umschaltung bleibt bewusst unsichtbar: Sie betrifft nur
Tastaturnutzer, und eine Dauerzeile in der Leiste wäre für alle anderen
Störung. Über die Palette und das Kontextmenü ist sie auffindbar.

### Offen

- Nichts aus dem Barrierefreiheits-Durchgang.

## Die Statusleiste

Unter dem Editor, wie in VS Code: Position und Auswahl, Einrückung, Kodierung,
Zeilenende, Sprache. Die Formulierungen sind die von VS Code (`Ln 12, Col 5`,
`Spaces: 2`, `3 selections (10 characters selected)`), damit die Leiste sich
liest, wie man sie kennt.

**Warum selbst gebaut.** Monaco hat keine Statusleiste; in VS Code gehört sie
zur Workbench, nicht zum Editor. Ein Paket für den eigenständigen Monaco gibt
es nicht. Die echte Leiste brächte `@codingame/monaco-vscode-api` mit — und
damit VS Codes Unterbau. Das ist eine Frage für Stufe 2 (siehe `vision.md`,
offene Fragen), nicht für eine Zeile Text. Die Daten liefert Monaco; die Leiste
zeigt sie nur.

**Keine Live-Region.** Die Leiste ist ein `<footer>` mit `aria-label`, aber
weder `role="status"` noch `aria-live`. Der Cursor bewegt sich bei jedem
Tastendruck; jede Position anzusagen hieße, den Screenreader zu ertränken.
Abfragen lässt sich die Position damit derzeit nicht: Monacos „Gehe zu Zeile"
(Strg+G) nennt in 0.56 nur den Bereich („from 1 to 30"), nicht die aktuelle
Zeile — gemessen an der Referenz-Instanz.

**Im Konfliktfall verschwindet sie** mit dem Editor. Sie beschreibt den Editor,
und der ist dann verdeckt.

**Unter 600 px** fallen Kodierung und Zeilenende weg. Gemessen bei 420 px
Breite: Position, Einrückung und Sprache passen in eine Zeile, alle fünf nicht.

`UTF-8` steht fest im Template. Das ist keine Behauptung über die Datei,
sondern über das Lesen: `webdav-file-store.ts` dekodiert mit
`response.text()`, also immer als UTF-8.

### Offen

- Klickbare Einträge: Sprache wählen, Einrückung umstellen, Zeilenende
  umwandeln.
- Ein Platz links für den Vim-Modus, falls er kommt.
- Eine Aktion „Position ansagen" in der Palette, die den Inhalt der Leiste
  einmalig über `#source-announce` vorliest.

## Einstellungen

Ein Zahnrad rechts in der Leiste öffnet einen Dialog mit einer einzigen
Auswahl: dem Farbthema (siehe [theme.md](theme.md)). Er ist auch über die
Befehlspalette erreichbar, als „Preferences: Color Theme“ — VS Codes Name, aber
ohne sein Kürzel <kbd>Strg</kbd>+<kbd>K</kbd> <kbd>Strg</kbd>+<kbd>T</kbd>:
Strg+T bzw. ⌘T behält der Browser für einen neuen Tab, die Seite bekommt die
Taste nie.

- **Natives `<dialog>` und natives `<select>`**, mit denselben beiden
  Nextcloud-Fallen wie oben. Ein Select bringt Tastaturbedienung und Ansage
  mit; die Rechnung gegen `@nextcloud/vue` ändert sich dadurch nicht.
- **Kein Speichern-Knopf.** Die Wahl gilt sofort, denn ein Theme beurteilt man
  durch Ansehen. Gespeichert wird 400 ms nach der letzten Änderung: mit den
  Pfeiltasten durch die Liste zu gehen löst je Schritt eine Änderung aus, und
  nur die letzte zählt. Ein Primärknopf weniger auf dem Schirm.
- **Scheitert das Speichern**, bleibt das Theme für diese Sitzung und eine
  Zeile im Dialog sagt es (`role="status"`). Sie bleibt stehen, bis die
  nächste Wahl gelingt, denn gespeichert wird verzögert — der Dialog kann
  schon zu sein, wenn die Antwort kommt. Nicht über `#source-announce`:
  ein nicht gespeichertes Theme ist kein Grund, jemanden zu unterbrechen.
- **Das Icon** ist Nextclouds eigenes (`--icon-settings-dark`). Nextcloud
  liefert es dunkel und kehrt es im dunklen Theme mit
  `filter: var(--background-invert-if-dark)` um. Der Filter sitzt auf einem
  `::before`, weil er auf dem Knopf selbst auch dessen Hintergrund umkehren
  würde.
- **Fokus** geht beim Öffnen in die Auswahl und beim Schließen zurück zu dem,
  was ihn vorher hatte: Zahnrad oder Editor.

### Zweiter Ort: Persönliche Einstellungen > Source

Wer eine Einstellung sucht, sucht sie dort, wo Nextcloud alle hat — auch ohne
eine Datei offen zu haben. Deshalb steht dieselbe Auswahl zusätzlich als
eigene Sektion in den persönlichen Einstellungen (`lib/Settings/Personal.php`,
`PersonalSection.php`, Einstieg `src/settings.ts`). Beide Orte schreiben
denselben Wert über `PUT /settings/theme`.

- **Das Zahnrad bleibt beim Dialog** und springt nicht auf die
  Einstellungsseite. Ein Theme beurteilt man am eigenen Code, und ein
  Seitenwechsel würde den Editor samt ungespeicherter Änderungen verlassen.
- **Eine kleine Vorschau** ersetzt auf der Einstellungsseite den fehlenden
  Editor: eine Zeile Code in den Farben des gewählten Themes. Bei „Like
  Nextcloud“ entfällt sie, das Ergebnis ist ja die Seite selbst.
- Die Gruppierung der Auswahl (`themeGroups()`) teilen sich beide Orte.

Im Browser geprüft: Wahl übersteht ein Neuladen, ein Wechsel des
Nextcloud-Themes lässt ein gewähltes Theme stehen, Escape schließt, ungültige
ID und unbekannter Schlüssel ergeben 400, ohne CSRF-Token 412.

### Offen

- Schrift, Schriftgröße, Zeilenhöhe, Ligaturen.
- Vim-Modus.
- Die Statusleiste behält Nextclouds Farben, auch unter einem gewählten Theme.

## Das App-Icon

Nextcloud bettet `img/app.svg` **wörtlich in die Seite ein** und färbt es nicht
um. In der Apps-Liste steht das Icon zwischen den Glyphen der mitgelieferten
Apps, die der Textfarbe folgen.

Gemessen in Nextcloud 35, Apps-Liste:

| Icon | helles Thema | dunkles Thema |
|---|---|---|
| schwarze Kontur (`stroke="#000"`) | sichtbar | schwarz auf schwarz, praktisch unsichtbar |
| farbige Kachel | sichtbar, fällt als Farbfleck auf | sichtbar |
| `stroke="currentColor"` | schwarz wie die Nachbarn | weiß wie die Nachbarn |

Deshalb zeichnet das Icon mit `currentColor`. Die farbige Fassung liegt als
`img/app-color.svg` daneben und steht im README.

Nebenbefund: `/apps/theming/icon/<app>` liefert für diese App das
Nextcloud-Logo statt des App-Icons — auch dann, wenn man das Icon der
Files-App hineinlegt. Die Theming-Pipeline greift hier also gar nicht, das
liegt an der App, nicht am SVG.
