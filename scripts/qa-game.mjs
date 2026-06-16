import { chromium } from 'playwright';
import fs from 'node:fs';

const APP_URL = process.env.QA_URL ?? 'http://127.0.0.1:5182';

fs.mkdirSync('qa', { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1536, height: 864 } });
const browserErrors = [];

page.on('pageerror', (error) => browserErrors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') browserErrors.push(message.text());
});

async function screenshot(name) {
  await page.screenshot({ path: `qa/${name}.png`, fullPage: true });
}

async function expectText(selector, expected, label) {
  const text = await page.locator(selector).innerText();
  if (!text.includes(expected)) {
    throw new Error(`${label}: expected "${expected}", received "${text}"`);
  }
  return text;
}

async function useAction() {
  await page.getByLabel('Use action').click({ noWaitAfter: true });
}

async function teleport(target) {
  await page.waitForFunction(() => Boolean(window.__HDB_PLAYGROUND_DEBUG__?.teleport));
  const result = await page.evaluate((nextTarget) => window.__HDB_PLAYGROUND_DEBUG__?.teleport(nextTarget), target);
  if (!result) {
    throw new Error(`Debug teleport failed for ${target}`);
  }
  await page.waitForTimeout(700);
}

async function waitForCollected(id) {
  await page.waitForFunction((questId) => {
    const state = window.__HDB_PLAYGROUND_DEBUG__?.getState?.();
    return Boolean(state?.collected?.includes(questId));
  }, id);
}

async function waitForFriendship(id) {
  await page.waitForFunction((questId) => {
    const state = window.__HDB_PLAYGROUND_DEBUG__?.getState?.();
    return Boolean(state?.friendship?.completed?.includes(questId));
  }, id);
}

await page.goto(APP_URL, { waitUntil: 'load' });
await page.waitForTimeout(2200);

if (await page.locator('canvas').count() !== 1) {
  throw new Error('Expected one Three.js canvas');
}

await expectText('.profile-card', 'Rae', 'Initial profile');
await expectText('.profile-card', 'STICKERS', 'Sticker progress');
await expectText('.quest-card', 'TODAY', 'Quest card');
await expectText('.build-bar', '2', 'Starter inventory');
await screenshot('01-third-person-start');

await page.getByLabel('MAP').click();
await page.waitForTimeout(180);
await expectText('.map-panel', 'Adventure Map', 'Map panel');
await expectText('.map-panel', 'Rope net unlocks Arch', 'Arch guide');
await expectText('.map-panel', 'Sheng Xiong', 'Sheng Xiong guide');
await expectText('.map-panel', 'Koufu', 'Koufu guide');
await expectText('.map-panel', 'Sparkle Tots', 'Sparkle Tots guide');
await expectText('.map-panel', 'Holland Village', 'Holland Village guide');
await expectText('.map-panel', 'gymnastics school', 'Gymnastics guide');
await expectText('.map-panel', 'moving bus', 'Moving bus guide');
await expectText('.map-panel', 'Great World', 'Great World guide');
await expectText('.map-panel', 'zoo', 'Zoo guide');
await screenshot('02-map-panel');
await page.getByLabel('Close map').click();
await page.waitForTimeout(120);

await page.locator('button[title="Climb the rope net to unlock Arch."]').click();
await page.waitForTimeout(120);
await expectText('.interaction-prompt', 'rope net', 'Locked Arch hint');

await page.keyboard.press('Tab');
await page.waitForTimeout(280);
await expectText('.profile-card', 'Zoe', 'Switch to Zoe');
await screenshot('03-switch-zoe');
await page.keyboard.press('Tab');
await page.waitForTimeout(280);
await expectText('.profile-card', 'Rae', 'Switch back to Rae');

await teleport('slide');
await expectText('.interaction-prompt', 'SLIDE', 'Slide prompt');
await useAction();
await waitForCollected('slide');
await page.waitForTimeout(900);
await screenshot('04-slide-quest');

await teleport('net');
await expectText('.interaction-prompt', 'NET', 'Rope net prompt');
await useAction();
await waitForCollected('net');
await page.waitForTimeout(900);
await screenshot('05-rope-net-quest');

await page.locator('button[title="Arch"]').click();
await page.waitForTimeout(160);
await expectText('.interaction-prompt', 'Arch selected', 'Arch selected after rope net');

await teleport('swing');
await expectText('.interaction-prompt', 'SWING', 'Swing prompt');
await useAction();
await page.waitForTimeout(750);
await expectText('.interaction-prompt', 'Pumping the swing', 'Swing pump status');
await useAction();
await page.waitForTimeout(220);
await screenshot('06-swing-activity');

await teleport('pad-garden');
await expectText('.interaction-prompt', 'BUILD', 'Build prompt');
await useAction();
await waitForCollected('builder');
await page.waitForTimeout(260);
await screenshot('07-snap-build-arch');

await teleport('star-slide');
await expectText('.interaction-prompt', 'COLLECT', 'Collectible prompt');
await useAction();
await page.waitForFunction(() => {
  const state = window.__HDB_PLAYGROUND_DEBUG__?.getState?.();
  return Number(state?.collectedStars?.length ?? 0) >= 1;
});
await page.waitForTimeout(240);
await screenshot('08-star-collectible');

await teleport('aunty-mei');
await expectText('.interaction-prompt', 'AUNTY MEI', 'Aunty Mei prompt');
await useAction();
await waitForFriendship('wave-aunty');
await page.waitForTimeout(260);
await screenshot('09-neighborhood-human-quest');

await teleport('momo');
await expectText('.interaction-prompt', 'MOMO', 'Momo pet prompt');
await useAction();
await waitForFriendship('pat-cat');
await page.waitForTimeout(260);
await screenshot('10-neighborhood-pet-quest');

await teleport('star-net');
await expectText('.interaction-prompt', 'COLLECT', 'Net star collectible prompt');
await useAction();
await page.waitForTimeout(260);
await page.locator('button[title="Arch"]').click();
await page.waitForTimeout(120);
await teleport('pad-community-arch');
await expectText('.interaction-prompt', 'GARDEN ARCH PAD', 'Garden Arch build prompt');
await useAction();
await waitForFriendship('arch-garden');
await page.waitForTimeout(320);
await screenshot('11-garden-arch-build-quest');

await teleport('pick-groceries');
await expectText('.interaction-prompt', 'SHOPPING LIST', 'Sheng Xiong shopping prompt');
await useAction();
await waitForFriendship('pick-groceries');
await page.waitForTimeout(260);
await teleport('pay-cashier');
await useAction();
await waitForFriendship('pay-cashier');
await page.waitForTimeout(320);
await screenshot('12-sheng-xiong-shopping');

await teleport('order-udon');
await expectText('.interaction-prompt', 'ORDER UDON', 'Udon prompt');
await useAction();
await waitForFriendship('order-udon');
await page.waitForTimeout(260);
await teleport('order-chicken-rice');
await useAction();
await waitForFriendship('order-chicken-rice');
await page.waitForTimeout(260);
await teleport('clear-tray');
await useAction();
await waitForFriendship('clear-tray');
await page.waitForTimeout(320);
await screenshot('13-koufu-food-quests');

await teleport('teacher-siti');
await expectText('.interaction-prompt', 'CHECK IN AT SCHOOL', 'Sparkle Tots check-in prompt');
await useAction();
await waitForFriendship('school-check-in');
await page.waitForTimeout(260);
await teleport('story-aunty');
await useAction();
await waitForFriendship('classroom-story');
await page.waitForTimeout(320);
await screenshot('14-sparkle-tots-school');

await teleport('village-guide');
await useAction();
await waitForFriendship('holland-sign');
await page.waitForTimeout(320);
await screenshot('15-holland-village');

await teleport('coach-min');
await useAction();
await waitForFriendship('gym-warmup');
await page.waitForTimeout(260);
await teleport('balanceBeam');
await useAction();
await waitForCollected('balanceBeam');
await page.waitForTimeout(650);
await teleport('tumbleMat');
await useAction();
await waitForCollected('tumbleMat');
await page.waitForTimeout(650);
await teleport('miniTrampoline');
await useAction();
await waitForCollected('miniTrampoline');
await page.waitForTimeout(650);
await screenshot('16-gymnastics-school');

await teleport('bus-captain');
await expectText('.interaction-prompt', 'BUS CAPTAIN', 'Bus Captain prompt');
await useAction();
await waitForFriendship('bus-safety');
await page.waitForTimeout(260);
await teleport('busRide');
await useAction();
await waitForCollected('busRide');
await page.waitForTimeout(900);
await screenshot('17-bus-stop-and-ride');
await page.waitForTimeout(3600);

await teleport('mall-guide');
await expectText('.interaction-prompt', 'TRAIN STATION', 'Great World station prompt');
await useAction();
await waitForFriendship('great-world-welcome');
await page.waitForTimeout(260);
await teleport('mallTrain');
await useAction();
await waitForCollected('mallTrain');
await page.waitForTimeout(900);
await screenshot('18-great-world-train');
await page.waitForTimeout(4300);

await teleport('zoo-ranger');
await expectText('.interaction-prompt', 'ZOO RANGER', 'Zoo Ranger prompt');
await useAction();
await waitForFriendship('meet-zoo-ranger');
await page.waitForTimeout(260);
await teleport('zoo-keeper');
await useAction();
await waitForFriendship('watch-panda');
await page.waitForTimeout(260);
await teleport('zooTrail');
await useAction();
await waitForCollected('zooTrail');
await page.waitForTimeout(3400);
await screenshot('19-zoo-quests');

for (const starId of ['star-school', 'star-village', 'star-gym', 'star-bus-stop', 'star-great-world', 'star-zoo']) {
  await teleport(starId);
  await useAction();
  await page.waitForFunction((id) => {
    const state = window.__HDB_PLAYGROUND_DEBUG__?.getState?.();
    return Boolean(state?.collectedStars?.includes(id));
  }, starId);
  await page.waitForTimeout(180);
}
await screenshot('20-new-area-collectibles');

const neighborhoodState = await page.evaluate(() => window.__HDB_PLAYGROUND_DEBUG__?.getNeighborhood?.());
const petPositions = neighborhoodState?.actors ?? {};
for (const [petId, pose] of Object.entries(petPositions)) {
  if (!['momo', 'biscuit'].includes(petId)) continue;
  for (const forbidden of [
    { id: 'slide', x: 0.55, z: 1.22, min: 3.0 },
    { id: 'swing', x: -6.6, z: 1.05, min: 2.4 },
    { id: 'net', x: 7.3, z: -2.85, min: 3.0 },
    { id: 'ladder', x: -1.25, z: 3.2, min: 2.5 },
    { id: 'sheng-xiong', x: 15.1, z: 12.35, min: 5.0 },
    { id: 'koufu', x: 15.95, z: 19.05, min: 5.0 },
    { id: 'sparkle-tots', x: 2.8, z: 33.2, min: 7.0 },
    { id: 'holland-village', x: 18.9, z: 35.4, min: 7.0 },
    { id: 'gymnastics-school', x: 26.5, z: 40.8, min: 7.0 },
    { id: 'bus-stop', x: 31.2, z: 22.8, min: 7.0 },
    { id: 'great-world', x: 48.1, z: 30.2, min: 9.0 },
    { id: 'zoo', x: 58.2, z: 46.8, min: 12.0 },
  ]) {
    const distance = Math.hypot(Number(pose.x) - forbidden.x, Number(pose.z) - forbidden.z);
    if (distance < forbidden.min) {
      throw new Error(`${petId} entered ${forbidden.id} no-go zone: ${distance}`);
    }
  }
}

await page.getByLabel('Open parent settings').click();
await page.waitForTimeout(160);
await expectText('.settings-panel', 'Parent Settings', 'Parent settings');
const firstBinding = page.locator('.binding-row').first();
await firstBinding.click();
await page.keyboard.press('KeyW');
await page.waitForTimeout(120);
const firstBindingText = await firstBinding.innerText();
if (!firstBindingText.includes('W')) {
  throw new Error(`Remapped movement key: expected W, received "${firstBindingText}"`);
}
await screenshot('21-parent-remap');
await page.getByText('Reset controls').click();
await page.getByText('Done').click();

const finalState = await page.evaluate(() => window.__HDB_PLAYGROUND_DEBUG__?.getState?.());
const characterState = await page.evaluate(() => window.__HDB_PLAYGROUND_DEBUG__?.getCharacters?.());

if (finalState?.placedBuilds?.['pad-garden']?.pieceId !== 'arch') {
  throw new Error(`Expected Arch on pad-garden, received ${JSON.stringify(finalState?.placedBuilds?.['pad-garden'])}`);
}

if (browserErrors.length > 0) {
  throw new Error(`Browser console errors:\n${browserErrors.join('\n')}`);
}

console.log(JSON.stringify({
  title: await page.title(),
  appUrl: APP_URL,
  activeCharacterId: finalState?.activeCharacterId,
  collected: finalState?.collected,
  stars: finalState?.collectedStars?.length,
  placedBuilds: Object.keys(finalState?.placedBuilds ?? {}),
  characters: characterState,
  screenshots: [
    'qa/01-third-person-start.png',
    'qa/02-map-panel.png',
    'qa/03-switch-zoe.png',
    'qa/04-slide-quest.png',
    'qa/05-rope-net-quest.png',
    'qa/06-swing-activity.png',
    'qa/07-snap-build-arch.png',
    'qa/08-star-collectible.png',
    'qa/09-neighborhood-human-quest.png',
    'qa/10-neighborhood-pet-quest.png',
    'qa/11-garden-arch-build-quest.png',
    'qa/12-sheng-xiong-shopping.png',
    'qa/13-koufu-food-quests.png',
    'qa/14-sparkle-tots-school.png',
    'qa/15-holland-village.png',
    'qa/16-gymnastics-school.png',
    'qa/17-bus-stop-and-ride.png',
    'qa/18-great-world-train.png',
    'qa/19-zoo-quests.png',
    'qa/20-new-area-collectibles.png',
    'qa/21-parent-remap.png',
  ],
}, null, 2));

await browser.close();
