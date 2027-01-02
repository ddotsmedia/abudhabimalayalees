#!/usr/bin/env bash
# READ-ONLY. Run as root (or a member of group "adm") on the Docker host:
#   sudo bash /opt/ADM/exposure-review.sh      (copy this file there, or: sudo bash -s < scripts/exposure-review.sh)
# Counts requests for private-document paths that were publicly reachable under /uploads/. Prints counts and dates only —
# no IP addresses, no file names.
set -u
cd /var/log/nginx || exit 1
TMP=$(mktemp); trap 'rm -f "$TMP" "$TMP.s"' EXIT
{ zcat -f access.log.*.gz 2>/dev/null; cat access.log.1 access.log 2>/dev/null; } > "$TMP"
echo "log lines: $(wc -l < "$TMP")"
awk '{print $4}' "$TMP" | sed 's/\[//;s/:.*//' | awk -F/ '{print $3"-"$2"-"$1}' | sort -u | sed -n '1p;$p' | paste -sd' ' | sed 's/^/log date range: /'
grep -E '"(GET|HEAD) /uploads/(owner-id-documents|business-documents|verification|vault)/' "$TMP" > "$TMP.s"
echo "requests to sensitive paths: $(wc -l < "$TMP.s")"
echo "by day and status (count day status):"; awk '{split($4,a,":"); print substr(a[1],2), $9}' "$TMP.s" | sort | uniq -c
echo "distinct client IPs (count only): $(awk '{print $1}' "$TMP.s" | sort -u | wc -l)"
echo "successful (200/206) requests: $(awk '$9==200||$9==206' "$TMP.s" | wc -l)"
echo "files on disk per sensitive folder:"; for d in owner-id-documents business-documents verification vault; do printf '  %s: ' "$d"; ls /opt/ADM/uploads/$d 2>/dev/null | wc -l; done
