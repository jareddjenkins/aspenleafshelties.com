#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
url=${1:-https://aspenleafshelties.com/our-shelties/}
device=${2:-mobile}
if [ "$#" -gt 2 ]; then echo "Usage: $0 [url] [mobile|desktop]" >&2; exit 1; fi
case "$device" in
  mobile|desktop) ;;
  *) echo "Choose mobile or desktop" >&2; exit 1 ;;
esac
case "$url" in
  https://*|http://*) ;;
  *) echo "Expected an HTTP or HTTPS URL" >&2; exit 1 ;;
esac

mkdir -p reports/lighthouse
if [ "${LIGHTHOUSE_LOCAL:-0}" != 1 ]; then
  runtime=${CONTAINER_RUNTIME:-}
  if [ -z "$runtime" ]; then
    if command -v podman >/dev/null; then runtime=podman; else runtime=docker; fi
  fi
  exec "$runtime" run --rm -v "$PWD/scripts:/workspace/scripts:ro" \
    -v "$PWD/reports/lighthouse:/workspace/reports/lighthouse" \
    -w /workspace -e LIGHTHOUSE_CHROME_FLAGS=--no-sandbox -e LIGHTHOUSE_LOCAL=1 -e CHROME_PATH=/usr/bin/chromium \
    docker.io/library/node:22-bookworm sh -ec '
      apt-get update >/dev/null
      DEBIAN_FRONTEND=noninteractive apt-get install -y chromium >/dev/null
      exec sh scripts/run-lighthouse.sh "$@"
    ' sh "$url" "$device"
fi

slug=$(printf '%s' "${url%%\?*}" | tr '/:' '-' | tr -s '-' | tr -cd '[:alnum:]-' | cut -c1-120)
base="reports/lighthouse/$(date -u +%Y%m%dT%H%M%SZ)-$device-$slug"
set --
if [ "$device" = desktop ]; then set -- --preset=desktop; fi
npx --yes lighthouse@13.0.3 "$url" "$@" --quiet \
  --chrome-flags="--headless=new --disable-dev-shm-usage ${LIGHTHOUSE_CHROME_FLAGS:-}" \
  --only-categories=performance,seo,best-practices,accessibility \
  --output=json --output=html --output-path="$base"
node - "$base" <<'JS'
const base = process.argv[2];
const report = JSON.parse(require('fs').readFileSync(base + '.report.json', 'utf8'));
console.log(report.finalDisplayedUrl, report.configSettings.formFactor, report.fetchTime);
for (const warning of report.runWarnings ?? []) console.warn(warning);
const routeError = report.audits['errors-in-console']?.details?.items?.some(
  item => /NG04002/.test(item.description)
);
const path = url => new URL(url).pathname.replace(/\/+$/, '');
if (routeError || path(report.requestedUrl) !== path(report.finalDisplayedUrl)) {
  console.error('Route failed or changed. Inspect the report screenshot before using these results.', base + '.report.html');
  process.exit(1);
}
for (const category of Object.values(report.categories)) {
  console.log(category.title, category.score == null ? 'n/a' : Math.round(category.score * 100));
}
for (const key of ['first-contentful-paint','largest-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index']) {
  const audit = report.audits[key];
  console.log(audit.title, audit.displayValue ?? 'n/a');
}
console.log(base + '.report.html', base + '.report.json');
if (report.runtimeError || report.categories.performance.score == null) process.exitCode = 1;
JS
