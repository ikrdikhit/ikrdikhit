#!/usr/bin/env bash
# Run from the profile repository root. A successful first run changes only
# the managed banner and gallery links on main. Later updates stay on the art branch.
set -euo pipefail
branch=profile-skyline
artifacts=(README.md midnight.svg skyline.svg sunrise.svg sunset.svg)
old=''
cache=$(mktemp "${RUNNER_TEMP:-$PWD}/.skyline-cache.XXXXXXXXXX")
trap 'rm -f -- "$cache"' EXIT
if git ls-remote --exit-code --heads origin "refs/heads/$branch" >/dev/null; then
  git fetch --depth=1 origin "refs/heads/$branch"
  old=$(git rev-parse FETCH_HEAD)
  files=$(git ls-tree --name-only "$old")
  # Accept the earlier single-file clock as well as the current gallery.
  if [[ "$files" != skyline.svg && "$files" != "$(printf '%s\n' "${artifacts[@]}")" ]]; then
    echo "Refusing to replace an unrelated branch." >&2
    exit 1
  fi
  git show "$old:skyline.svg" > "$cache"
else
  result=$?
  [[ "$result" == 2 ]] || exit "$result"
fi

SKYLINE_CACHE="$cache" node art/skyline.mjs
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
tree=$(
  for f in "${artifacts[@]}"; do
    blob=$(git hash-object -w "art/$f")
    printf '100644 blob %s\t%s\n' "$blob" "$f"
  done | git mktree
)
if [[ -z "$old" || "$tree" != "$(git rev-parse "$old^{tree}")" ]]; then
  parent=()
  if [[ -n "$old" ]]; then parent=(-p "$old"); fi
  commit=$(git commit-tree "$tree" "${parent[@]}" -m 'Refresh the skyline and the gallery')
  git push origin "$commit:refs/heads/$branch"
fi

# The snapshots stay usable if the first publish is interrupted.
sed -i \
  -e 's|src="\./art/skyline\.svg"|src="https://raw.githubusercontent.com/ikrdikhit/ikrdikhit/profile-skyline/skyline.svg"|g' \
  -e 's|href="\./art/README\.md"|href="https://github.com/ikrdikhit/ikrdikhit/blob/profile-skyline/README.md"|g' \
  -e 's|href="\./art/README\.md#how-to-read-the-city"|href="https://github.com/ikrdikhit/ikrdikhit/blob/profile-skyline/README.md#how-to-read-the-city"|g' README.md
if ! git diff --quiet -- README.md; then
  git add -- README.md
  git commit -m 'Connect the profile to the skyline clock and gallery' -- README.md
  git push origin HEAD:refs/heads/main
fi
