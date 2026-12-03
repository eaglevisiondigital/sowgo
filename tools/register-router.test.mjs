import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {cp, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import {previewRedirects, buildPreview} from './build-register-preview.mjs';
import {retarget} from './city-lifecycle/redirects.mjs';

const publicRoot = new URL('../public/', import.meta.url);
const text = readFileSync(new URL('_redirects', publicRoot), 'utf8');
const rules = text.split('\n').filter(line => line.trim() && !line.trim().startsWith('#')).map(line => line.trim().split(/\s+/));
const attendeeRoutes = ['/register', '/register/', '/registration', '/registration/'];
const resourceRoutes = ['/go', '/go/'];
const familyUrl = 'https://championlifefwb.com/outreach-register.html?campaign=minden-2026';
const routeRows = source => source.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#')).map(line => line.split(/\s+/));
assert.deepEqual(routeRows(retarget(text, familyUrl, '/minden/')), rules);
for (const from of attendeeRoutes) {
  const matches = rules.filter(rule => rule[0] === from);
  assert.equal(matches.length, 1);
  assert.deepEqual(matches[0], [from, familyUrl, '302!']);
}
for (const from of resourceRoutes) {
  const matches = rules.filter(rule => rule[0] === from);
  assert.equal(matches.length, 1);
  assert.deepEqual(matches[0], [from, '/minden/', '302!']);
}
assert.equal(rules.length, 6);
assert(!text.includes('301') && !text.includes('*'));
const svg = readFileSync(new URL('../collateral/register/sowgo-register-qr.svg', import.meta.url), 'utf8');
assert(svg.includes('<svg') && svg.includes('<path'));

const attendee = readFileSync(new URL('minden/attendee-info/index.html', publicRoot), 'utf8');
const landing = readFileSync(new URL('minden/index.html', publicRoot), 'utf8');
const resources = readFileSync(new URL('next-steps/index.html', publicRoot), 'utf8');
const context = {window: {}};
runInNewContext(readFileSync(new URL('site-data.js', publicRoot), 'utf8'), context);
const config = context.window.SOWGO_CONFIG;
const minden = config.events.find(event => event.id === 'minden-2026');
assert(attendee.includes(`datetime="${minden.start}"`));
assert(attendee.includes('Registration details to be confirmed'));
assert(attendee.includes('Attendee registration is not open on this page.'));
assert(attendee.includes(`href="${minden.signup}"`));
assert.equal(minden.signup, 'https://championlifefwb.com/minden-serve');
assert(attendee.includes('do not register you as an attendee'));
assert.equal(minden.page, '/minden/');
assert(landing.includes(minden.venue));
assert(landing.includes(`href="${familyUrl}"`));
assert(!landing.includes('href="/register"'));
const nextFamilyUrl = 'https://championlifefwb.com/outreach-register.html?campaign=synthetic-next-city';
const nextRules = routeRows(retarget(text, nextFamilyUrl));
assert(nextRules.filter(([from]) => attendeeRoutes.includes(from)).every(([, destination]) => destination === nextFamilyUrl));
assert.deepEqual(nextRules.filter(([from]) => resourceRoutes.includes(from)), rules.filter(([from]) => resourceRoutes.includes(from)));
assert(routeRows(retarget(text, nextFamilyUrl, '/next-steps/')).filter(([from]) => resourceRoutes.includes(from)).every(([, destination]) => destination === '/next-steps/'));
assert(landing.includes(`href="${familyUrl}"`) && !landing.includes(nextFamilyUrl));
assert(landing.includes(`href="${minden.signup}"`));
assert(landing.includes('Living Word Church of Minden'));
assert(resources.includes(`href="${config.discipleshipUrl}"`));
assert(resources.includes(`href="${config.prayerUrl}"`));
for (const page of [attendee, resources]) {
  assert(!/<(?:form|input|textarea|select|iframe|script)\b/i.test(page));
  assert(!/huntsville|outreach-register|registration-thank-you/i.test(page));
  assert(page.includes('href="/styles.css"') && page.includes('/assets/images/sowgo-logo.png'));
}

const preview = previewRedirects(text, 'deploy-preview');
assert.equal(previewRedirects(text, 'branch-deploy'), preview);
assert(!preview.includes(familyUrl));
for (const path of attendeeRoutes) assert(preview.includes(`${path}  /minden/attendee-info/  302!`));
for (const path of resourceRoutes) {
  const route = preview.split('\n').map(line => line.trim().split(/\s+/)).find(parts => parts[0] === path);
  assert.deepEqual(route, [path, '/minden/', '302!']);
}
for (const buildContext of ['production', 'dev', '', undefined]) assert.throws(() => previewRedirects(text, buildContext));
assert.throws(() => previewRedirects(text.replaceAll(familyUrl, 'https://example.org/register'), 'deploy-preview'));
assert.throws(() => previewRedirects(text.replaceAll('/minden/', 'https://championlifefwb.com/huntsville/'), 'deploy-preview'));
assert.throws(() => previewRedirects(text.replace(/^\/registration\/\s.*$/m, ''), 'deploy-preview'));
assert.throws(() => previewRedirects(text + '\n/register /minden/attendee-info/ 302!\n', 'deploy-preview'));

const fixture = await mkdtemp(resolve(tmpdir(), 'sowgo-router-preview-'));
try {
  await cp(publicRoot, resolve(fixture, 'public'), {recursive: true});
  const unsafeSourceFixture = 'window.CHAMPION_LIFE_SUPABASE = {previewSafetyFixture: true};\n';
  await writeFile(resolve(fixture, 'public/assets/js/supabase-config.js'), unsafeSourceFixture);
  const manifest = JSON.parse(readFileSync(new URL('../config/outreach/minden-2026.json', import.meta.url), 'utf8'));
  const manifestPath = resolve(fixture, 'manifest.json');
  const manage = fileURLToPath(new URL('./city-lifecycle/manage.mjs', import.meta.url));
  await writeFile(manifestPath, JSON.stringify(manifest));
  assert.equal(spawnSync(process.execPath, [manage, 'stage', manifestPath]).status, 0);
  for (const wrongLink of [nextFamilyUrl, 'https://example.org/outreach-register.html?campaign=minden-2026', familyUrl + '&campaign=other']) {
    await writeFile(manifestPath, JSON.stringify({...manifest, familyUrl: wrongLink}));
    const rejected = spawnSync(process.execPath, [manage, 'stage', manifestPath], {encoding: 'utf8'});
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /exact campaign slug/);
  }
  await buildPreview(fixture, 'deploy-preview');
  assert.equal(await readFile(resolve(fixture, 'preview-public/_redirects'), 'utf8'), preview);
  assert.match(await readFile(resolve(fixture, 'preview-public/assets/js/supabase-config.js'), 'utf8'), /window\.CHAMPION_LIFE_SUPABASE = null;/);
  assert.equal(await readFile(resolve(fixture, 'public/assets/js/supabase-config.js'), 'utf8'), unsafeSourceFixture);
  const previewLanding = await readFile(resolve(fixture, 'preview-public/minden/index.html'), 'utf8');
  assert.equal(previewLanding, landing.replace(`href="${familyUrl}"`, 'href="/minden/attendee-info/"'));
  assert(!previewLanding.includes(familyUrl));
  assert.equal(await readFile(resolve(fixture, 'public/minden/index.html'), 'utf8'), landing);
  for (const path of ['minden/event.css', 'minden/attendee-info/index.html', 'next-steps/index.html', 'register/index.html', 'registration-thank-you/index.html']) {
    assert.equal(await readFile(resolve(fixture, 'preview-public', path), 'utf8'), readFileSync(new URL(path, publicRoot), 'utf8'));
  }
} finally {
  await rm(fixture, {recursive: true, force: true});
}
assert.equal(readFileSync(new URL('_redirects', publicRoot), 'utf8'), text);
console.log('PASS six temporary production QR routes, split Minden family and city destinations, holding preregistration in preview, separate volunteer link, and preserved historical pages');
