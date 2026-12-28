#!/bin/sh
# Lay out a release, push it to gh-pages, wait until it is live and check every file. Run from the repo root after committing: sh build/release.sh
set -e
node build/publish.mjs
if find out -name "*.mp3" | grep .; then echo 'Music in the release: stopping. It needs the owner to say yes first.'; exit 1; fi
export GIT_INDEX_FILE="$(pwd -W)/.git/pub.idx"; rm -f "$GIT_INDEX_FILE"
git --work-tree=out add -A -f . ; T=$(git write-tree); unset GIT_INDEX_FILE; rm -f .git/pub.idx
C=$(printf 'Release %s\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\n' "$(cat out/version.txt)" | git commit-tree $T -p gh-pages); git branch -f gh-pages $C; git push origin main gh-pages
V=$(cat out/version.txt); U=https://pjpjasontoo.github.io/cozy-cabin
for i in $(seq 1 40); do L=$(curl -s "$U/version.txt?x=$i$RANDOM"); [ "$L" = "$V" ] && break; sleep 8; done; echo "live $L, wanted $V"
cd out; for f in $(find . -type f ! -name .nojekyll); do a=$(curl -s "$U/${f#./}?x=$RANDOM" | md5sum | cut -c1-32); b=$(md5sum < "$f" | cut -c1-32); [ "$a" = "$b" ] || echo "DIFFERENT $f"; done; echo checked
