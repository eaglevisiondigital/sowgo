import { readFileSync } from 'node:fs';
import { retarget } from './redirects.mjs';

const [action, manifestPath, evidencePath] = process.argv.slice(2);
const actions = ['stage', 'assign', 'open', 'redirects'];
if (!manifestPath || !actions.includes(action)) {
  throw new Error('Usage: node tools/city-lifecycle/manage.mjs stage|assign|open|redirects <manifest.json> [visitor-evidence.json]');
}
const city = JSON.parse(readFileSync(manifestPath, 'utf8'));
for (const field of ['organization', 'code', 'slug', 'name', 'city', 'stateProvince', 'country', 'timezone', 'eventStart', 'eventEnd', 'registrationStart']) {
  if (typeof city[field] !== 'string' || !city[field].trim()) throw new Error('Missing city field ' + field);
}
const familyUrl = new URL('https://championlifefwb.com/outreach-register.html');
if (!/^[a-z0-9][a-z0-9-]{2,79}$/.test(city.slug)) throw new Error('Invalid public campaign slug.');
familyUrl.searchParams.set('campaign', city.slug);
if (city.familyUrl !== familyUrl.href || city.volunteerUrl === familyUrl.href) {
  throw new Error('The family registration URL must use the exact campaign slug on the native registration route.');
}
const goPath = city.goPath;
if (goPath !== undefined && (typeof goPath !== 'string' || !/^\/[a-z0-9-]+\/$/.test(goPath))) {
  throw new Error('The goPath must be a single local path with a trailing slash.');
}
if (action === 'redirects') {
  if (!evidencePath) throw new Error('Visitor acceptance evidence is required before generating redirects.');
  const evidence = JSON.parse(readFileSync(evidencePath, 'utf8'));
  if (evidence.familyUrl !== familyUrl.href || !evidence.accepted || !evidence.confirmation || !evidence.relationshipReference || evidence.accountsCreated !== 0) {
    throw new Error('Evidence must show confirmation and a campaign relationship with zero accounts created.');
  }
  process.stdout.write(retarget(readFileSync(new URL('../../public/_redirects', import.meta.url), 'utf8'), familyUrl.href, goPath));
} else {
  const file = new URL('./' + action + '.sql', import.meta.url);
  const input = "convert_from(decode('" + Buffer.from(JSON.stringify(city)).toString('hex') + "', 'hex'), 'UTF8')";
  process.stdout.write(readFileSync(file, 'utf8').replace('/* manifest */', input));
}
