// node --test tests/core.test.js
const test = require('node:test'), assert = require('node:assert/strict');
const FACTS = require('../web/facts.js'), Core = require('../web/core.js'), Lender = require('../web/lender.js');
const TERMS = { amount: 45e5, rate: 11.5, years: 5 };
const QS = ['stable', 'dip', 'cover', 'top3', 'late', 'bank', 'profit', 'suppliers', 'ask', null];
const TABS = ['summary', 'loan', 'customers', 'books', 'decide'];
const view = { terms: TERMS, reqs: [], picked: [], chat: ['who pays late?', 'bank balance?', 'suppliers?', 'profit?', 'top 3?', 'what is missing?'], choice: 'offer', conds: [], decision: null };

test('EMI and loan cover match hand calculation', () => {
  assert.equal(Math.round(Core.emi(45e5, 11.5, 5)), 98967);
  const c = Core.cover(Core.packet(FACTS, Core.SECTIONS), TERMS);
  assert.deepEqual(c.ways.map(w => w.times.toFixed(1)), ['4.9', '3.7', '2.2', '1.0']);
});

// The strongest test of the sharing rule: scramble everything the owner did NOT share.
// If one character of the lender's screen or answers changes, something leaked.
test('nothing unshared can influence the lender side, in all 128 combinations', () => {
  const scramble = v => typeof v === 'number' ? v * 3.7 + 11 : typeof v === 'string' ? 'LEAK' + v : Array.isArray(v) ? v.map(scramble) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scramble(x)])) : v;
  const seen = (facts, shared) => { const pk = Core.packet(facts, shared, 'my reason'); return JSON.stringify([pk, QS.map(q => Core.lenderAnswer(q, pk, TERMS)), Core.asks(pk), Core.conditions(pk), TABS.map(tab => Lender.render(pk, { ...view, tab }))]); };
  for (let n = 0; n < 128; n++) {
    const wanted = Core.SECTIONS.filter((_, i) => n >> i & 1);
    const got = Object.keys(Core.packet(FACTS, wanted).sections);
    const other = { meta: FACTS.meta, sections: Object.fromEntries(Object.entries(FACTS.sections).map(([k, v]) => [k, got.includes(k) ? v : scramble(v)])) };
    assert.equal(seen(other, wanted), seen(FACTS, wanted), 'leak when sharing ' + wanted);
  }
});

test('sections that reveal total sales cannot be shared without it', () => {
  assert.deepEqual(Core.toggle([], 'profit', true), ['sales', 'profit']);
  assert.deepEqual(Core.toggle(['sales', 'profit', 'customers', 'bank'], 'sales', false), ['bank']);
});

test('the brief’s questions reach the right answer', () => {
  for (const [q, id] of [['Who owes me money, and who should I call first?', 'late'], ['Can I afford a ₹45 lakh machine loan? What would the monthly payment do to my cash?', 'cover'],
    ['The bank is asking why sales dropped in June and July. What do I tell them?', 'dip'], ['What should I share with the lender, and what does it say about me?', 'ask'],
    ['Is revenue stable?', 'stable'], ['How much does it already owe, and can it carry ₹45 lakh more?', 'cover'], ['How dependent is it on its top 3 customers? Are any of them paying late?', 'top3'],
    ['What should I ask the owner for before I make an offer?', 'ask'], ['Is the bank balance real?', 'bank'], ['पैसे के लिए पहले किसे फ़ोन करूँ?', 'late'], ['क्या मैं मशीन का कर्ज़ ले सकता हूँ?', 'cover'],
    ['जून में बिक्री क्यों घटी?', 'dip'], ['बैंक को क्या दिखाऊँ?', 'ask'], ['पैशांसाठी आधी कोणाला फोन करू?', 'late'], ['मला मशीनचे कर्ज परवडेल का?', 'cover'], ['जूनमध्ये विक्री का कमी झाली?', 'dip'], ['बँकेला काय दाखवू?', 'ask'], ['What is the weather?', null]])
    assert.equal(Core.route(q), id, q);
});
