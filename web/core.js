/* Shared logic for both sides. No screen drawing here, no AI model, no raw Tally data.
   The rule that keeps sharing honest: every lender function takes a PACKET, never FACTS.
   packet() is the only place a section can pass from the owner to the lender. */
var Core = (() => {
  const SECTIONS = ['sales', 'loan', 'profit', 'customers', 'dues', 'bank', 'suppliers'];
  // Yearly profit and customer sales both reveal total sales, so they can't go without it.
  const NEEDS = { profit: 'sales', customers: 'sales' };
  const NAMES = { sales: 'Monthly sales', loan: 'Existing loan', profit: 'Costs and profit', customers: 'Customers',
    dues: 'Money customers owe', bank: 'Bank balance', suppliers: 'Suppliers and bills to pay' };
  const TAX = 0.25, FLOOR = 1.25;

  const L = (n, d = 1) => (n < 0 ? '−' : '') + '₹' + (Math.abs(n) / 1e5).toFixed(d) + ' L';
  const pct = (n, d = 0) => (n * 100).toFixed(d) + '%';
  const x = n => n.toFixed(1) + '×';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const day = s => { const [y, m, d] = s.split('-'); return (d ? +d + ' ' : '') + MON[m - 1] + ' ' + y; };
  const mon = s => MON[s.split('-')[1] - 1];

  function toggle(shared, id, on) {
    const s = new Set(shared);
    if (on) { s.add(id); if (NEEDS[id]) s.add(NEEDS[id]); }
    else { s.delete(id); for (const k in NEEDS) if (NEEDS[k] === id) s.delete(k); }
    return SECTIONS.filter(k => s.has(k));
  }

  function packet(facts, shared, ownerNote) {
    const sections = {};
    for (const id of SECTIONS) if (shared.includes(id) && (!NEEDS[id] || shared.includes(NEEDS[id]))) sections[id] = JSON.parse(JSON.stringify(facts.sections[id]));
    const m = facts.meta;
    return { meta: { company: m.company, place: m.place, makes: m.makes, ask: m.ask, purpose: m.purpose, from: m.from, asOf: m.asOf },
      sections, missing: SECTIONS.filter(id => !sections[id]), ownerNote: sections.sales && ownerNote ? ownerNote : '' };
  }

  function emi(amount, ratePct, years) {
    const r = ratePct / 1200, n = years * 12;
    return r ? amount * r * (1 + r) ** n / ((1 + r) ** n - 1) : amount / n;
  }

  /* How many times the year's money covers the year's loan payments, old loan + new loan. */
  function cover(pk, t) {
    const { loan, profit, bank, customers, dues } = pk.sections;
    const monthly = emi(t.amount, t.rate, t.years);
    const out = { monthly, newYear: monthly * 12, ways: [], cases: [], missing: [] };
    if (!loan) { out.missing.push('loan'); return out; }
    out.debt = loan.next12 + out.newYear;
    const tax = profit ? TAX * (profit.ebitda - loan.interestPaid) : null;
    const cash = bank ? bank.close - bank.open + loan.paid12 : null;
    if (profit) {
      out.ways.push({ id: 'profit', name: 'Operating profit', money: profit.ebitda });
      out.ways.push({ id: 'profitTax', name: 'Operating profit, after 25% tax', money: profit.ebitda - tax });
    } else out.missing.push('profit');
    if (cash !== null) {
      out.ways.push({ id: 'cash', name: 'Cash that reached the bank', money: cash });
      if (profit) out.ways.push({ id: 'cashTax', name: 'Cash that reached the bank, after 25% tax', money: cash - tax });
    } else out.missing.push('bank');
    out.ways.forEach(w => { w.times = w.money / out.debt; });
    if (profit) {
      const drop = lost => (profit.ebitda - lost * profit.contribution) / out.debt;
      out.cases.push({ name: 'Last year repeats', times: profit.ebitda / out.debt });
      if (dues && dues.late) { const bad = dues.customers.filter(c => c.status === 'stopped');
        if (bad.length) out.cases.push({ name: bad.map(c => c.name).join(', ') + ' never pays its ' + L(bad.reduce((a, c) => a + c.owed, 0)), times: (profit.ebitda - bad.reduce((a, c) => a + c.owed, 0)) / out.debt }); }
      out.cases.push({ name: 'Sales stay 16% lower all year, like June–July', times: drop(pk.sections.sales.dipPct * profit.sales) });
      if (customers) {
        out.cases.push({ name: 'Loses ' + customers.list[0].name, times: drop(customers.list[0].sales) });
        out.cases.push({ name: 'Loses all top 3 customers', times: drop(customers.top3 * profit.sales) });
      }
    }
    return out;
  }

  /* What to ask before an offer. Built only from what was shared, most serious first. */
  function asks(pk) {
    const s = pk.sections, a = [];
    const add = (id, ask, why) => a.push({ id, ask, why });
    if (s.dues) { const c = s.dues.customers.find(c => c.status === 'stopped');
      if (c) add('stopped', `Why has ${c.name} stopped paying, and are you still supplying them?`, `Owes ${L(c.owed)}. No payment since ${day(c.lastPaid)}. ${c.lateBills} bills are older than it has ever taken to pay.`); }
    if (s.bank) {
      add('statement', 'Bank statements for the last 12 months', `The books show the account below zero on ${s.bank.daysBelowZero} days, down to ${L(s.bank.lowest)} on ${day(s.bank.lowestOn)}, but no overdraft is recorded.`);
      add('opening', `Who owed you, and whom you owed, on ${day(pk.meta.from)}`, `Customers and suppliers all start at zero, and the opening books are out by ${L(s.bank.openingGap)}. This could change the cash figures a lot.`);
    }
    if (s.loan) add('owner', 'Ownership papers and PAN', `The capital account is in the name of ${s.loan.capitalName}, not Mr. Kulkarni.`);
    if (s.profit) add('tax', 'Income tax returns and audited accounts for 2 years', 'The books show no income tax, no depreciation and no money taken out by the owner, so profit looks higher than it is.');
    add('machine', 'Machine quotation, with GST, your own contribution and the extra orders it will bring', 'Nothing about the machine is in the books.');
    if (s.bank) add('whyborrow', `Why borrow the full ${L(pk.meta.ask, 0)}?`, `The books show ${L(s.bank.close)} in the bank on ${day(pk.meta.asOf)}.`);
    if (s.sales) add('dip', 'Sales for the year before, month by month', `June and July were ${pct(s.sales.dipPct)} below the other months. One year of data can't show whether that happens every year.`);
    if (s.dues) { const c = s.dues.customers.find(c => c.status === 'skipped');
      if (c) add('skipped', `Is ${c.name} disputing bill ${c.open[0].no}?`, `${L(c.late)} is ${c.open[0].age} days old, but it has paid ${c.laterPaid} newer bills.`); }
    if (s.loan) add('sanction', `Loan papers from ${s.loan.lender}`, 'To check what is already pledged as security, and that payments were on time.');
    return a;
  }

  /* Conditions a lender could attach to a yes. Also built only from what was shared. */
  function conditions(pk) {
    const s = pk.sections, a = [{ id: 'cPledge', text: 'The new machine is pledged as security' }];
    if (s.dues) { const c = s.dues.customers.find(c => c.status === 'stopped');
      if (c) a.push({ id: 'cStopped', text: `A plan to recover ${L(c.owed)} from ${c.name}, and no new credit to it until it pays` }); }
    a.push({ id: 'cStatement', text: 'Bank statements and GST returns match the books' });
    if (s.loan) a.push({ id: 'cOwner', text: `Written proof of who owns the business (the books name ${s.loan.capitalName})` });
    a.push({ id: 'cMonthly', text: 'Monthly sales and customer dues shared through Horizon for the life of the loan' });
    return a;
  }

  /* Assistant. route() picks a question by keywords (a model's job in the full system);
     lenderAnswer() fills in the numbers from the packet (always code's job). */
  const ROUTES = [
    ['cover', /emi|cover|dscr|repay|instal|afford|carry|किस्त|हप्ता|कर्ज़? (ले|घे)|परवड|kist|hapta|loan le|afford|machine|मशीन/i],
    ['top3', /top ?3|top three|depend|concentrat/i],
    ['late', /late|overdue|owe[sd]? (me|us|them)|who owes|dues|receivab|debtor|ageing|call|collect|paying|पैस|वसूल|बाक़?ी|उधार|येणे|फ़?ोन|kisne|paisa|baki|udhaar/i],
    ['top3', /customers?|ग्राहक|grahak/i],
    ['dip', /june|july|dip|drop|fell|season|जून|जुल|gira|kami/i],
    ['ask', /ask|before|offer|document|condition|missing|gap|share|दिखा|दाखव|बताऊ|kya dikha/i],
    ['bank', /bank|cash|balance|overdraft|बैंक|बँक|नकद|रोख/i],
    ['stable', /stable|revenue|sales|turnover|growth|बिक्री|विक्री/i],
    ['debt', /debt|borrow|loan|already owe|कर्ज/i],
    ['profit', /profit|margin|ebitda|मुनाफ|नफा|kamai/i],
    ['suppliers', /supplier|vendor|purchase|payab|सप्लाय|पुरवठ/i],
  ];
  const route = q => (ROUTES.find(r => r[1].test(q)) || [null])[0];

  function lenderAnswer(id, pk, terms) {
    const s = pk.sections;
    const no = (...ids) => ({ text: `The owner has not shared: ${ids.map(i => NAMES[i].toLowerCase()).join(', ')}. I can't answer this without it.`, missing: ids });
    switch (id) {
      case 'stable': {
        if (!s.sales) return no('sales');
        const best = s.sales.months.reduce((a, m) => (m.sales > a.sales ? m : a));
        return { status: 'Mostly', tone: 'ok', figs: [['Sales in the year', L(s.sales.total)], ['June and July', '−' + pct(s.sales.dipPct)]],
          short: `${FULL[best.m.split('-')[1] - 1]} was the best month of the year. The last 3 months were ${pct(s.sales.last3 / s.sales.first3 - 1)} above the first 3.`, text: `Sales were ${L(s.sales.total)} for the year. June and July fell ${pct(s.sales.dipPct)} below the other months, then ${FULL[best.m.split('-')[1] - 1]} was the best month of the year. The last 3 months were ${pct(s.sales.last3 / s.sales.first3 - 1)} above the first 3.`,
          source: `${s.sales.bills} sales invoices, without GST (${L(s.sales.withGst)} with GST).` };
      }
      case 'dip':
        if (!s.sales) return no('sales');
        return { text: `June and July averaged ${L(s.sales.dipAvg)} against ${L(s.sales.otherAvg)} in the other months. All ${s.sales.customersDown} customers bought less. Prices did not change and the number of invoices stayed the same, so each order was smaller. The books do not say why.` + (pk.ownerNote ? ` The owner says: “${pk.ownerNote}”` : ' The owner has not added a reason.'),
          source: 'Sales invoices by month, customer and price.' };
      case 'debt': case 'cover': {
        if (!s.loan) return no('loan');
        const c = cover(pk, terms), low = c.ways.length ? Math.min(...c.ways.map(w => w.times)) : null, high = c.ways.length ? Math.max(...c.ways.map(w => w.times)) : null;
        const figs = [['Owes now', L(s.loan.owed)], ['New payment a month', L(c.monthly, 2)]].concat(low === null ? [] : [['Loan cover', low === high ? x(high) : `${low.toFixed(1)}–${x(high)}`]]);
        const head = `It owes ${L(s.loan.owed)} to ${s.loan.lender}, ending ${day(s.loan.ends)}. ${L(terms.amount, 0)} more adds ${L(c.monthly, 2)} a month.`;
        if (!c.ways.length) return { status: 'Can’t tell yet', tone: 'ask', figs, short: 'You need costs and profit, or the bank balance, to judge whether it can pay.', text: head + ' To judge whether it can pay, you need costs and profit, or the bank balance.', missing: ['profit', 'bank'], source: `${s.loan.payments} loan payments in the books.` };
        return { status: low >= FLOOR ? (s.bank ? 'Yes' : 'On profit, yes') : 'On profit, yes. On cash, tight', tone: low >= FLOOR && s.bank ? 'ok' : 'ask', figs,
          short: s.bank ? 'The low end is cash after an assumed 25% tax. It may be too harsh, because customer dues start from zero in these books.' : 'That is from profit only. The bank balance is not shared, so cash is untested.',
          text: `${head} Yearly loan payments would be ${L(c.debt)}. ` + (low === high ? `The money it makes covers that ${x(high)}.` : `Cover runs from ${x(low)} to ${x(high)}, depending on how you measure it.`) + (!s.bank ? ' That is from profit only: the bank balance is not shared, so cash is untested.' : ' The low end is cash after an assumed 25% tax. It may be too harsh, because customer dues start from zero in these books.'),
          missing: c.missing, source: `Existing loan ${L(s.loan.next12)} + new loan ${L(c.newYear)} over 12 months at ${terms.rate}% for ${terms.years} years.` };
      }
      case 'top3': {
        if (!s.customers) return no('customers');
        const t = s.customers.list.slice(0, 3);
        const lead = `Top 3 are ${pct(s.customers.top3)} of sales: ${t.map(c => `${c.name} (${pct(c.pct)})`).join(', ')}.`;
        if (!s.dues) return { status: 'Nearly half of sales', tone: 'ask', figs: [['Top 3 customers', pct(s.customers.top3)]], short: `${t.map(c => `${c.name} ${pct(c.pct)}`).join(', ')}. Whether they pay late is not shared.`, text: lead + ' Whether they pay late is not shared.', missing: ['dues'], source: 'Sales invoices by customer, without GST.' };
        const late = t.filter(c => s.dues.customers.find(d => d.name === c.name).late > 0), st = s.dues.customers.find(d => d.status === 'stopped');
        return { status: late.length ? 'Yes, and some pay late' : st ? 'Top 3 pay on time, but number ' + (s.customers.list.findIndex(c => c.name === st.name) + 1) + ' has stopped' : 'Nearly half. Top 3 pay on time', tone: st ? 'bad' : 'ok', figs: [['Top 3 customers', pct(s.customers.top3)], ['Late, all customers', L(s.dues.late)]],
          short: st ? `None of the top 3 is late, but ${st.name}, customer number ${s.customers.list.findIndex(c => c.name === st.name) + 1}, owes ${L(st.owed)} and has stopped paying.` : `${t.map(c => `${c.name} ${pct(c.pct)}`).join(', ')}.`, text: `${lead} ${late.length ? late.map(c => c.name).join(', ') + ' paying late.' : 'None of the three is paying late.'}` + (st ? ` But look past them: ${st.name} (customer number ${s.customers.list.findIndex(c => c.name === st.name) + 1}) owes ${L(st.owed)} and has paid nothing since ${day(st.lastPaid)}.` : ''), source: 'Sales invoices by customer, matched to receipts.' };
      }
      case 'late': {
        if (!s.dues) return no('dues');
        const bad = s.dues.customers.filter(c => c.late);
        return { text: `Customers owe ${L(s.dues.total)}. ${L(s.dues.late)} is later than that customer has ever paid: ${bad.map(c => `${c.name}, ${L(c.late)} late out of ${L(c.owed)}`).join('; ')}.`, source: `${s.dues.openBills} unpaid invoices. There are no payment terms in the books, so “late” means later than the customer’s own slowest payment.` };
      }
      case 'bank':
        if (!s.bank) return no('bank');
        return { text: `${L(s.bank.close)} on ${day(pk.meta.asOf)}, up from ${L(s.bank.open)} a year earlier. It was below zero on ${s.bank.daysBelowZero} days between ${day(s.bank.belowFrom)} and ${day(s.bank.belowTo)}, with no overdraft recorded. Check this against the bank’s own statements.`, source: 'Every payment and receipt through the bank ledger.' };
      case 'profit':
        if (!s.profit) return no('profit');
        return { text: `Operating profit was ${L(s.profit.ebitda)}, ${pct(s.profit.margin, 1)} of sales, before interest, tax and depreciation. No tax, depreciation or owner’s withdrawals are recorded, so real profit is lower.`, source: 'Sales, less material used and running costs.' };
      case 'suppliers':
        if (!s.suppliers) return no('suppliers');
        return { text: `Two suppliers provide ${pct(s.suppliers.top2)} of purchases. ${L(s.suppliers.owed)} is unpaid, none older than ${s.suppliers.oldestDays} days. It usually pays in about ${s.suppliers.usualDays} days. GST of ${L(s.suppliers.gstDue)} is also due.`, source: 'Purchase invoices, matched to payments.' };
      case 'ask': {
        const a = asks(pk);
        return { text: `Start with these: ${a.slice(0, 3).map((q, i) => `(${i + 1}) ${q.ask.replace(/\?$/, '')}`).join('; ')}.` + (pk.missing.length ? ` Also ask to see: ${pk.missing.map(i => NAMES[i].toLowerCase()).join(', ')}.` : ''), source: 'Gaps found in what was shared.' };
      }
      default:
        return { text: 'I can’t answer that from these books. I can answer questions about sales, loans, customers, late payments, bank balance, profit and suppliers.' };
    }
  }

  return { SECTIONS, NEEDS, NAMES, TAX, FLOOR, L, pct, x, day, mon, toggle, packet, emi, cover, asks, conditions, route, lenderAnswer };
})();
if (typeof module !== 'undefined') module.exports = Core;
