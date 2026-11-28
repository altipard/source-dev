#!/usr/bin/env bash
# Build the installable app package for a given version. See docs/release.md.
set -euo pipefail

SEMVER='^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$'

die() {
	echo "package.sh: $*" >&2
	exit 1
}

version=${1:-}
[ -n "$version" ] || die 'usage: ci/package.sh <version>'
[[ $version =~ $SEMVER ]] || die "'$version' is not semver"
[ -f appinfo/info.xml ] || die 'run me from the repository root'

out=build
app=$out/source
rm -rf "$out"
mkdir -p "$app"

npm run build

for path in appinfo img lib templates js css; do
	[ -e "$path" ] || die "missing $path — did the build run?"
	cp -R "$path" "$app/"
done

# The AGPL wants its text in the package, the App Store wants the readme, and
# the MIT licences of the editor themes want their notices.
for file in COPYING README.md THIRD-PARTY-NOTICES.md; do
	[ -f "$file" ] || die "missing $file"
	cp "$file" "$app/"
done

for extra in CHANGELOG.md; do
	if [ -f "$extra" ]; then
		cp "$extra" "$app/"
	fi
done

info=$app/appinfo/info.xml
[ "$(grep -c '<version>' "$info")" -eq 1 ] || die 'expected exactly one <version> in info.xml'
sed -i.bak "s:<version>[^<]*</version>:<version>$version</version>:" "$info"
rm -f "$info.bak"
grep -q "<version>$version</version>" "$info" || die 'version was not written to info.xml'

tarball=source-$version.tar.gz
tar -czf "$out/$tarball" -C "$out" source

# The package is what users install: a missing bundle or a stray source tree
# would only surface on their instance.
contents=$(tar -tzf "$out/$tarball")
for required in source/appinfo/info.xml source/js/main.mjs source/js/files.mjs source/js/settings.mjs source/css/settings.css source/templates/index.php source/templates/settings-personal.php source/img/app.svg source/COPYING source/THIRD-PARTY-NOTICES.md; do
	printf '%s\n' "$contents" | grep -qx "$required" || die "package is missing $required"
done
printf '%s\n' "$contents" | grep -qE '^source/css/.+\.css$' || die 'package has no stylesheet'
if printf '%s\n' "$contents" | grep -qE '^source/(src|node_modules|\.git)/'; then
	die 'package contains development files'
fi

# The AGPL wants the source belonging to this package. It travels next to the
# package, which is not the same thing as a public repository.
git rev-parse --git-dir >/dev/null 2>&1 || die 'not a git repository — cannot build the source archive'
sources=source-$version-src.tar.gz
git archive --format=tar.gz --prefix="source-$version/" -o "$out/$sources" HEAD

source_contents=$(tar -tzf "$out/$sources")
for required in "source-$version/src/main.ts" "source-$version/package.json" "source-$version/COPYING"; do
	printf '%s\n' "$source_contents" | grep -qx "$required" || die "source archive is missing $required"
done

checksum() {
	if command -v sha256sum >/dev/null 2>&1; then
		sha256sum "$1" >"$1.sha256"
	else
		shasum -a 256 "$1" >"$1.sha256"
	fi
}

(
	cd "$out"
	checksum "$tarball"
	checksum "$sources"
)

echo "package.sh: $out/$tarball ($(du -h "$out/$tarball" | cut -f1))"
echo "package.sh: $out/$sources ($(du -h "$out/$sources" | cut -f1))"
