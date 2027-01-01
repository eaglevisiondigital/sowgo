// Standalone DOM only. Do not submit the family or volunteer form.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { JSDOM } = require('jsdom');
const read = path => readFileSync(resolve(__dirname, '../public', path), 'utf8');
for (const status of ['open', 'closed']) {
  const page = new JSDOM(read('index.html'), { url: 'https://preview.example/', runScripts: 'outside-only' });
  const w = page.window;
  try {
    w.Date = class extends Date { constructor() { super('2027-01-01T14:00:00Z'); } };
    w.matchMedia = () => ({ matches: false, addEventListener() {} });
    w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    w.eval(read('site-data.js'));
    const event = w.SOWGO_CONFIG.events.find(event => event.id === 'minden-2026');
    event.status = status;
    w.eval(read('site.js'));
    const d = w.document;
    d.querySelector('[data-open-schedule]').click();
    for (const selector of ['[data-event-id="minden-2026"]', '#schedule-minden-2026']) {
      const row = d.querySelector(selector);
      assert(row.textContent.includes('DEC 19, 2026'));
      assert.equal(!!row.querySelector('a[href="/minden/"]'), status === 'open');
      assert.equal(row.textContent.includes('Registration Closed'), status === 'closed');
    }
    assert(d.querySelector('#schedule-bessemer-2026').textContent.includes('Registration Closed'));
  } finally {
    w.close();
  }
}
console.log('PASS Minden registration by status on card and schedule, including owner closure and other past events');
