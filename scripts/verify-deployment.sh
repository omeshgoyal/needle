#!/usr/bin/env bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DIR"

echo "=== Needle Deployment Verification Script ==="
echo "Working directory: $DIR"

# 1. Run workflow test suite
echo ""
echo "-> Step 1: Running Workflow automated test suite..."
npm run test:workflow

# 2. Run deployment verification script
echo ""
echo "-> Step 2: Running Deployment and Resource verification..."
npm run verify:deployment

echo ""
echo "=== All deployment verifications passed successfully! ==="
