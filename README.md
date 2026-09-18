<img src="img/app-color.svg" width="96" alt="">

# Source

Edit code and configuration files in Nextcloud, with the editing model you know
from VS Code: syntax highlighting, multiple cursors, regex search and replace,
a command palette.

Files are saved through WebDAV, so versions, activity and sharing keep working
as usual. A file changed by someone else in the meantime is never overwritten
silently — both versions are shown side by side, as a diff you can navigate
from the keyboard.

## Install

Unpack a release into the `apps` or `custom_apps` directory of your instance
and enable it:

```bash
tar -xzf source-<version>.tar.gz -C /path/to/nextcloud/custom_apps
sudo -u www-data php occ app:enable source
```

Requires Nextcloud 30 to 35.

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
