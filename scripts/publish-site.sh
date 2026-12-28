#!/usr/bin/env bash
set -euo pipefail

export AWS_PAGER=""
export AWS_REGION=us-east-1
export AWS_DEFAULT_REGION=us-east-1

test -f out/index.html
test -f out/data/biblical-places.geojson
test -f out/maplibre/maplibre-gl-worker.mjs
test -d out/_expo/static/js/web
test -f out/manifest.webmanifest
test -f out/data/cliopatria/index.json
test -f out/scripture/translations.json

read -r bucket distribution < <(aws cloudformation describe-stacks \
  --stack-name TheStoryProduction \
  --query "Stacks[0].Outputs[?OutputKey=='SiteBucketName' || OutputKey=='DistributionId'] | [[?OutputKey=='SiteBucketName'].OutputValue | [0], [?OutputKey=='DistributionId'].OutputValue | [0]]" \
  --output text)
if [[ -z "$bucket" || "$bucket" == None || -z "$distribution" || "$distribution" == None ]]; then
  echo "Missing production stack outputs" >&2
  exit 1
fi

# Publish new chunks before any page can reference them. Keep old chunks for open tabs.
aws s3 sync out/_expo/static/ "s3://$bucket/_expo/static/" \
  --cache-control 'public,max-age=31536000,immutable' --only-show-errors
mutable_cache='public,max-age=0,s-maxage=86400,must-revalidate'
aws s3 cp out/ "s3://$bucket/" --recursive --exclude '_expo/static/*' --exclude '*.html' --exclude '*.geojson' \
  --cache-control "$mutable_cache" --only-show-errors
# CloudFront can compress application/json. Its allowlist omits application/geo+json.
aws s3 cp out/ "s3://$bucket/" --recursive --exclude '*' --include '*.geojson' \
  --content-type application/json --cache-control "$mutable_cache" --only-show-errors
aws s3 cp out/ "s3://$bucket/" --recursive --exclude '*' --include '*.html' \
  --cache-control "$mutable_cache" --only-show-errors

invalidation=$(aws cloudfront create-invalidation --distribution-id "$distribution" \
  --paths '/*' --query Invalidation.Id --output text)
aws cloudfront wait invalidation-completed --distribution-id "$distribution" --id "$invalidation"
