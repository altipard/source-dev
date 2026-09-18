#!/usr/bin/env bash
# Release version and notes, derived from the last tag and the Conventional
# Commits since it. See docs/release.md.
set -euo pipefail

SEMVER='^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$'
PRERELEASE='^[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*$'

die() {
	echo "version.sh: $*" >&2
	exit 1
}

# Fallback for the very first release, when no tag exists yet.
repo_version() {
	sed -n 's:.*<version>\(.*\)</version>.*:\1:p' appinfo/info.xml | head -n1
}

last_tag() {
	local tag
	while read -r tag; do
		if [[ ${tag#v} =~ $SEMVER ]]; then
			echo "$tag"
			return
		fi
	done < <(git tag --list 'v*' --sort=-version:refname)
}

# major > minor > patch > none; the highest one in the range wins.
bump_for() {
	local range="$1" bump=none sha subject body
	while read -r sha; do
		[ -n "$sha" ] || continue
		subject=$(git log -1 --format=%s "$sha")
		body=$(git log -1 --format=%b "$sha")
		if [[ $subject =~ ^[a-zA-Z]+(\([^\)]*\))?!: ]] || printf '%s\n' "$body" | grep -qE '^BREAKING[ -]CHANGE:'; then
			echo major
			return
		fi
		if [[ $subject =~ ^feat(\([^\)]*\))?: ]]; then
			bump=minor
		elif [[ $subject =~ ^(fix|perf)(\([^\)]*\))?: ]] && [ "$bump" != minor ]; then
			bump=patch
		fi
	done < <(git rev-list --no-merges "$range")
	echo "$bump"
}

# Below 1.0.0 a breaking change moves the minor, as semver allows and the
# ecosystem expects.
apply_bump() {
	local major minor patch
	IFS=. read -r major minor patch <<<"$1"
	case "$2" in
		major)
			if [ "$major" -eq 0 ]; then
				minor=$((minor + 1))
			else
				major=$((major + 1))
				minor=0
			fi
			patch=0
			;;
		minor)
			minor=$((minor + 1))
			patch=0
			;;
		patch) patch=$((patch + 1)) ;;
		*) die "unknown bump '$2'" ;;
	esac
	echo "$major.$minor.$patch"
}

notes_for() {
	local range="$1" breaking features fixes
	breaking=$(git log --no-merges --format='- %s (%h)' --extended-regexp --grep='^[a-zA-Z]+(\([^)]*\))?!:' "$range" || true)
	features=$(git log --no-merges --format='- %s (%h)' --extended-regexp --grep='^feat(\([^)]*\))?:' "$range" || true)
	fixes=$(git log --no-merges --format='- %s (%h)' --extended-regexp --grep='^(fix|perf)(\([^)]*\))?:' "$range" || true)
	[ -n "$breaking" ] && printf '### Breaking changes\n\n%s\n\n' "$breaking"
	[ -n "$features" ] && printf '### Features\n\n%s\n\n' "$features"
	[ -n "$fixes" ] && printf '### Fixes\n\n%s\n\n' "$fixes"
	return 0
}

command=${1:-}
[ -f appinfo/info.xml ] || die 'run me from the repository root'

tag=$(last_tag)
if [ -n "$tag" ]; then
	base=${tag#v}
	range="$tag..HEAD"
else
	# Without tags the fallback could compute a version below one already
	# released, and the tag would be created all the same.
	[ "${SOURCE_FIRST_RELEASE:-}" = 1 ] || die 'no vX.Y.Z tag found — run git fetch --tags, or set SOURCE_FIRST_RELEASE=1 for the very first release'
	base=$(repo_version)
	range=HEAD
fi
[[ $base =~ $SEMVER ]] || die "base version '$base' is not semver"

case "$command" in
	next)
		bump=$(bump_for "$range")
		if [ "$bump" = none ]; then
			version=$base
		else
			version=$(apply_bump "$base" "$bump")
		fi
		if [ -n "${SOURCE_PRERELEASE:-}" ]; then
			[[ ${SOURCE_PRERELEASE} =~ $PRERELEASE ]] || die "prerelease '$SOURCE_PRERELEASE' is not semver"
			echo "$version-$SOURCE_PRERELEASE"
		elif [ "$bump" = none ]; then
			echo none
		else
			echo "$version"
		fi
		;;
	notes) notes_for "$range" ;;
	base) echo "$base" ;;
	*) die 'usage: ci/version.sh next|notes|base' ;;
esac
