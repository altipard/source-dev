# Freigabe-Links

Stand: **Source ist auf öffentlichen Freigabe-Links nicht verfügbar.** Nicht
kaputt, sondern nicht gebaut. Gemessen an der Referenz-Instanz mit einer
öffentlichen Freigabe auf `test.py`.

## Was tatsächlich passiert

Der Link zeigt Nextclouds eigenen Viewer: grauer Fließtext, keine Hervorhebung,
kein Bearbeiten. Source kommt nicht vor.

| Frage | Ergebnis |
|---|---|
| Lädt `js/files.mjs` auf der Freigabeseite? | nein, 0 Treffer im HTML |
| Erreicht ein Gast `/apps/source/?path=…`? | nein, **HTTP 401** |

## Warum

Zwei voneinander unabhängige Gründe:

1. **Das falsche Ereignis.** Unsere Datei-Aktionen hängen an
   `OCA\Files\Event\LoadAdditionalScriptsEvent`. Das feuert auf der Dateiliste
   einer angemeldeten Sitzung, nicht auf einer Freigabeseite. „Text" benutzt
   dort ein zweites Ereignis, `BeforeTemplateRenderedEvent` aus `files_sharing`,
   und lädt ein eigenes Bundle (`text-public`).
2. **Die Route verlangt eine Sitzung.** `PageController::index` trägt
   `#[NoAdminRequired]`, aber nicht `#[PublicPage]`. Ein Gast bekommt 401.

## Was Milestone 3 dafür braucht

- ein Listener auf `BeforeTemplateRenderedEvent` aus `files_sharing`
- eine öffentliche Route mit `#[PublicPage]`, die den Freigabe-Token statt eines
  Pfades entgegennimmt
- ein zweiter `FileStore` gegen `/public.php/dav/files/<token>` statt
  `/remote.php/dav/files/<uid>` — der Port aus `src/core/file-store.ts` ist
  genau dafür da, die Konflikterkennung über `If-Match` bleibt unverändert
- Schreibrechte prüfen: eine Freigabe kann nur lesend sein

## Zum CSP-Risiko aus Milestone 1

Befund 2 hielt fest, dass der globale CSP-Listener der notifications-App auf
Freigabe-Links nicht greift, weil dort kein `IUser` existiert — die Worker
wären also blockiert.

**Für den heutigen Stand ist das gegenstandslos**, weil unser Controller dort
gar nicht läuft. Es bleibt aber die Anforderung an die künftige öffentliche
Route: Sie muss `worker-src 'self'` selbst deklarieren, genau wie
`PageController` es tut. Wer dort auf den Listener einer anderen App hofft,
baut einen Editor, der auf Freigabe-Links stumm auf den Hauptthread zurückfällt.
