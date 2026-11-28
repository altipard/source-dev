<img src="img/app-color.svg" width="96" alt="">

# Source

Edit code and configuration files in Nextcloud, with the editing model you know
from VS Code: syntax highlighting, multiple cursors, regex search and replace,
a command palette.

Files are saved through WebDAV, so versions, activity and sharing keep working
as usual. A file changed by someone else in the meantime is never overwritten
silently — both versions are shown side by side, as a diff you can navigate
from the keyboard.

![A docker-compose.yml open in Source inside Nextcloud](screenshots/editor.jpg)

## Install

Source is in the [Nextcloud App Store](https://apps.nextcloud.com/apps/source).
As an admin, open *Apps*, search for “Source” and click *Download and enable*,
or run:

```bash
sudo -u www-data php occ app:install source
```

Requires Nextcloud 30 to 35.

Without App Store access, unpack a release from
[GitHub](https://github.com/altipard/source-dev/releases) into the
`apps` or `custom_apps` directory of your instance and enable it:

```bash
tar -xzf source-<version>.tar.gz -C /path/to/nextcloud/custom_apps
sudo -u www-data php occ app:enable source
```

## Use

### Opening a file

Click a code or configuration file in Files and it opens in Source. That
covers the common formats — `.yml`, `.json`, `.xml`, `.sh`, `.py`, `.php`,
`.js`, `.ts`, `.css`, `.conf`, `.ini`, `.toml`, `.sql`, `.go`, `.rs` and many
more — and files without an extension such as `Dockerfile`, `Makefile` or
`.env`.

Markdown, plain text, CSV, HTML and SVG keep opening in the app that handled
them before. For those, and for any other text file, choose **Edit in Source**
from the file's *Actions* menu.

The editor follows the light or dark theme of your Nextcloud. To use a
colour theme from VS Code instead — One Dark Pro, Dracula, Monokai, Nord,
Solarized Dark, Tokyo Night, One Light, Quiet Light or Tokyo Night Light —
click the gear next to **Save**, or open **Personal settings > Source**. The
choice is stored with your account.

The bar at the bottom shows, as in VS Code, where the cursor is and how much is
selected, the indentation, the line endings and the language.

### Saving

Press <kbd>Ctrl</kbd>+<kbd>S</kbd> (<kbd>⌘</kbd>+<kbd>S</kbd> on macOS) or
click **Save**. The label next to the button tells you whether everything is
saved. Every save is a normal Nextcloud version: you can restore an earlier
one from the *Versions* tab in Files, and the change shows up in *Activity*.

Leaving with unsaved changes asks first.

### When someone else changed the file

If the file was changed by someone else since you opened it, Source does not
overwrite it. It shows both versions side by side as a diff instead. Step
through the differences with <kbd>F7</kbd> and <kbd>Shift</kbd>+<kbd>F7</kbd>,
then choose **Save my version** or **Discard mine**.

### Keyboard

| Key | Action |
|---|---|
| <kbd>F1</kbd> | Command palette: every command with its shortcut |
| <kbd>Ctrl</kbd>+<kbd>S</kbd> | Save |
| <kbd>Ctrl</kbd>+<kbd>F</kbd> / <kbd>Ctrl</kbd>+<kbd>H</kbd> | Find / find and replace, with regular expressions (replace is <kbd>⌥</kbd>+<kbd>⌘</kbd>+<kbd>F</kbd> on macOS) |
| <kbd>Alt</kbd>+click | Add a cursor |
| <kbd>Ctrl</kbd>+<kbd>D</kbd> | Select the next occurrence |
| <kbd>F7</kbd> / <kbd>Shift</kbd>+<kbd>F7</kbd> | Next / previous difference in a conflict |
| <kbd>Ctrl</kbd>+<kbd>M</kbd> | Toggle whether <kbd>Tab</kbd> indents or moves focus |

On macOS use <kbd>⌘</kbd> instead of <kbd>Ctrl</kbd>, and <kbd>⌥</kbd>
instead of <kbd>Alt</kbd>.

### Not yet supported

- Public share links: guests get Nextcloud's own read-only viewer.
- Comparing against older versions outside a conflict, a Markdown preview,
  fonts and a Vim mode are planned.

## Develop

```bash
npm ci
npm run build      # bundle into js/ and css/
npm test           # Vitest
npm run typecheck
```

`ci/package.sh <version>` builds the installable tarball the pipeline ships.
How versions and releases work is described in [docs/release.md](docs/release.md).

The notes in `docs/` are written in German; code, comments and user-visible
strings are English.

## Licence

AGPL-3.0-or-later. The full text is in [COPYING](COPYING).
