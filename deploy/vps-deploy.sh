#!/usr/bin/env bash
set -euo pipefail

# Hostinger VPS Production Build & Restart Script
# Run from /var/www/reneoo after pulling latest code and configuring .env files.

APP_DIR="${APP_DIR:-/var/www/reneoo}"
cd "$APP_DIR"

echo "==> Installing & building Backend..."
cd "$APP_DIR/backend"
npm ci
npm run build
npx drizzle-kit push --force || true

echo "==> Installing & building Admin Console (/admin)..."
cd "$APP_DIR/admin"
npm ci
VITE_API_URL=/api VITE_BASE_PATH=/admin/ VITE_STORE_URL=/ npm run build

echo "==> Installing & building Primary Next.js Storefront..."
cd "$APP_DIR"
npm ci
npm run build

echo "==> Installing & building Secondary SEO Storefront..."
cd "$APP_DIR/storefront-seo"
npm ci
npm run build

echo "==> Restarting PM2 processes..."
cd "$APP_DIR"
pm2 startOrRestart ecosystem.config.js --update-env
pm2 save

echo "==> Reloading Nginx..."
sudo nginx -t && sudo systemctl reload nginx

echo "==> Production deployment complete!"
