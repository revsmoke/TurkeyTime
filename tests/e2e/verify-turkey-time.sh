#!/usr/bin/env bash
set -euo pipefail

URL="${1:-http://127.0.0.1:3042}"
OUT_DIR="/Users/twoedge/Dev/TurkeyTime/docs/qa/screenshots"
mkdir -p "$OUT_DIR"

playwright-cli -s=tt-p1 close 2>/dev/null || true
playwright-cli -s=tt-p2 close 2>/dev/null || true

echo "=== 1. Opening Title Screen ($URL) ==="
playwright-cli -s=tt-p1 open "$URL"
playwright-cli -s=tt-p1 resize 1440 900
playwright-cli -s=tt-p1 eval "() => new Promise(r => setTimeout(r, 1000))"
playwright-cli -s=tt-p1 screenshot --filename="$OUT_DIR/01-title.png"
playwright-cli -s=tt-p1 eval "() => JSON.stringify(window.__TURKEY_TIME__)"

echo "=== 2. Checking How-to-Play Manual & Character Select ==="
playwright-cli -s=tt-p1 run-code "async page => {
  await page.locator('[data-testid=\"btn-how-to-play\"]').click();
  await page.waitForTimeout(250);
}"
playwright-cli -s=tt-p1 screenshot --filename="$OUT_DIR/01b-manual.png"
playwright-cli -s=tt-p1 run-code "async page => {
  await page.getByRole('button', { name: /CLOSE|GOT IT|BACK/i }).first().click();
  await page.waitForTimeout(200);
  await page.locator('[data-testid=\"btn-play-solo\"]').click();
  await page.waitForTimeout(350);
}"
playwright-cli -s=tt-p1 screenshot --filename="$OUT_DIR/02-char-select.png"

echo "=== 3. Launching Solo Act 3 Boss Preview / Act 1 Combat ==="
playwright-cli -s=tt-p1 run-code "async page => {
  await page.locator('[data-testid=\"btn-start-rebellion\"]').click();
  await page.waitForTimeout(2100);
  const canvas = page.locator('#game-canvas');
  const box = await canvas.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.52);
    await page.mouse.down();
  }
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(550);
  await page.keyboard.press('Space');
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(650);
  await page.keyboard.up('KeyD');
  await page.mouse.up();
}"
playwright-cli -s=tt-p1 screenshot --filename="$OUT_DIR/04-gameplay-combat.png"
playwright-cli -s=tt-p1 eval "() => JSON.stringify(window.__TURKEY_TIME__)"

echo "=== 4. Testing 2P Couch Co-Op (Unobstructed HUD Check) ==="
playwright-cli -s=tt-p1 run-code "async page => {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: /TITLE SCREEN|QUIT TO TITLE|BACK TO TITLE/i }).click();
  await page.waitForTimeout(300);
  await page.locator('[data-testid=\"btn-play-coop\"]').click();
  await page.waitForTimeout(300);
  await page.locator('[data-testid=\"btn-start-rebellion\"]').click();
  await page.waitForTimeout(2100);
  await page.keyboard.down('KeyD');
  await page.keyboard.down('ArrowLeft');
  await page.keyboard.down('Space');
  await page.keyboard.down('Enter');
  await page.waitForTimeout(600);
  await page.keyboard.up('KeyD');
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.up('Space');
  await page.keyboard.up('Enter');
}"
playwright-cli -s=tt-p1 screenshot --filename="$OUT_DIR/06-coop-gameplay.png"
playwright-cli -s=tt-p1 eval "() => JSON.stringify(window.__TURKEY_TIME__)"

echo "=== 5. Testing 2-Tab Online Multiplayer Over WebSockets ==="
playwright-cli -s=tt-p1 run-code "async page => {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: /TITLE SCREEN|QUIT TO TITLE|BACK TO TITLE/i }).click();
  await page.waitForTimeout(300);
  await page.locator('[data-testid=\"btn-play-online\"]').click();
  await page.waitForTimeout(500);
  await page.locator('[data-testid=\"btn-create-room\"]').click();
  await page.waitForTimeout(600);
}"
playwright-cli -s=tt-p1 screenshot --filename="$OUT_DIR/07-online-lobby-host.png"
ROOM_CODE=$(playwright-cli -s=tt-p1 eval "() => document.querySelector('[data-testid=\"room-code-badge\"]')?.textContent?.trim() || ''" | grep -oE '"[A-Z0-9]{4}"' | tr -d '"' | head -n 1)
echo "Host created room code: $ROOM_CODE"

playwright-cli -s=tt-p2 open "$URL"
playwright-cli -s=tt-p2 resize 1440 900
playwright-cli -s=tt-p2 run-code "async page => {
  await page.waitForTimeout(600);
  await page.locator('[data-testid=\"btn-play-online\"]').click();
  await page.waitForTimeout(500);
  await page.locator('[data-testid=\"input-lobby-name\"]').fill('TINA2');
  await page.locator('[data-testid=\"input-join-code\"]').fill('$ROOM_CODE');
  await page.locator('[data-testid=\"btn-join-room\"]').click();
  await page.waitForTimeout(650);
}"
playwright-cli -s=tt-p2 screenshot --filename="$OUT_DIR/08-online-lobby-guest.png"

playwright-cli -s=tt-p1 run-code "async page => {
  await page.locator('[data-testid=\"btn-launch-online\"]').click();
  await page.waitForTimeout(2100);
  await page.keyboard.down('KeyD');
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
}"
playwright-cli -s=tt-p2 eval "() => new Promise(r => setTimeout(r, 600))"
playwright-cli -s=tt-p1 screenshot --filename="$OUT_DIR/09-online-game-host.png"
playwright-cli -s=tt-p2 screenshot --filename="$OUT_DIR/10-online-game-guest.png"
playwright-cli -s=tt-p1 eval "() => JSON.stringify(window.__TURKEY_TIME__)"
playwright-cli -s=tt-p2 eval "() => JSON.stringify(window.__TURKEY_TIME__)"

echo "=== 6. Checking Console Errors on Both Sessions ==="
playwright-cli -s=tt-p1 console error
playwright-cli -s=tt-p2 console error

playwright-cli -s=tt-p1 close
playwright-cli -s=tt-p2 close
echo "=== E2E VERIFICATION COMPLETE ==="
