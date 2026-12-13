#!/bin/bash
out=$1; cols=$2; w=$3; h=$4; bg=$5; shift 5; n=$#; rows=$(( (n+cols-1)/cols )); rm -rf tmpf; mkdir tmpf; i=0
for f in "$@"; do ffmpeg -v error -y -f lavfi -i "color=${bg}:s=${w}x${h}" -i "$f" -filter_complex "[1]scale=${w}:${h}:force_original_aspect_ratio=decrease[a];[0][a]overlay=(W-w)/2:H-h" -frames:v 1 $(printf tmpf/%03d.png $i); i=$((i+1)); done
ffmpeg -v error -y -i tmpf/%03d.png -vf "tile=${cols}x${rows}:padding=6" -frames:v 1 "$out"
