/* Lender's screen. Pure: takes the shared packet and the lender's own working state, returns HTML.
   It is never given FACTS, so it cannot show, hint at or compute from anything the owner held back. */
var Lender = (() => {
  const C = typeof Core !== 'undefined' ? Core : require('./core.js');
  const { L, pct, x, day, mon } = C;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const src = (id, t) => `<details id="src-${id}"><summary>Where this comes from</summary><p>${esc(t)}</p></details>`;

  const QS = [['stable', 'Is revenue stable?'], ['cover', 'How much does it already owe, and can it carry ₹45 lakh more?'],
    ['top3', 'How dependent is it on its top 3 customers? Are any paying late?'], ['ask', 'What should I ask the owner for before I make an offer?']];

  function reqBtn(v, ids) {
    return ids.map(id => { const r = v.reqs.find(r => r.id === id);
      return r ? `<span class="tag">${r.status === 'later' ? 'Owner said not now' : 'Asked the owner'}: ${C.NAMES[id].toLowerCase()}</span>`
        : `<button class="small" data-do="req" data-v="${id}">Ask to see ${C.NAMES[id].toLowerCase()}</button>`; }).join(' ');
  }
  const locked = (v, id, why) => `<div class="locked"><p><b>Not shared by the owner.</b> ${why}</p>${reqBtn(v, [id])}</div>`;

  function coverPanel(pk, v) {
    const c = C.cover(pk, v.terms), top = 6;
    const at = n => Math.max(0, Math.min(100, n / top * 100));
    const terms = `<div class="terms"><label>Loan, ₹ lakh <input id="l-amount" type="number" min="5" max="100" step="1" value="${v.terms.amount / 1e5}" data-in="lamount"></label>
      <label>Interest, % a year <input id="l-rate" type="number" min="5" max="30" step="0.5" value="${v.terms.rate}" data-in="lrate"></label>
      <label>Years <input id="l-years" type="number" min="1" max="10" step="1" value="${v.terms.years}" data-in="lyears"></label>
      <p>New payment <b>₹${Math.round(c.monthly).toLocaleString('en-IN')}</b> a month. ${pk.sections.loan ? `Starts at the rate it pays now, ${pct(pk.sections.loan.rate, 1)}` : 'Starts at an assumed 12%'}; change it to yours.</p></div>`;
    const body = c.ways.length ? `<div class="scale" role="img" aria-label="${c.ways.map(w => w.name + ' ' + x(w.times)).join(', ')}">
        ${c.ways.map(w => `<div class="way"><span>${w.name}<small>${L(w.money)} a year</small></span><div class="track"><i style="width:${at(w.times)}%"></i><em style="left:${at(C.FLOOR)}%"></em></div><b>${x(w.times)}</b></div>`).join('')}
        <p class="foot">The line marks ${C.FLOOR}×, a common lender minimum; use your own policy. Yearly payments, old and new loans: ${L(c.debt)}.</p></div>` : '';
    const miss = c.missing.length ? `<div class="locked"><p><b>${c.ways.length ? 'This is only part of the picture.' : 'Can’t be worked out yet.'}</b> Not shared: ${c.missing.map(i => C.NAMES[i].toLowerCase()).join(', ')}.</p>${reqBtn(v, c.missing)}</div>` : '';
    const cases = c.cases.length ? `<h3>What if things go wrong?</h3><p class="note">Operating profit cover, before tax. Assumes material, power and freight move with sales; wages, salaries, rent and repairs don’t.</p>
      <table><tbody>${c.cases.map(k => `<tr class="${k.times < C.FLOOR ? 'bad' : ''}"><td>${esc(k.name)}</td><td class="n">${x(k.times)}${k.times < C.FLOOR ? ' <span class="tag red">below ' + C.FLOOR + '×</span>' : ''}</td></tr>`).join('')}</tbody></table>` : '';
    return `<section class="cover"><h2>How many times can it pay the loans?</h2>${terms}${body}${miss}${cases}</section>`;
  }

  function salesPanel(pk, v) {
    const s = pk.sections.sales;
    if (!s) return `<section><h2>Sales by month</h2>${locked(v, 'sales', 'You can’t judge whether revenue is stable without it.')}</section>`;
    const max = Math.max(...s.months.map(m => m.sales));
    return `<section><h2>Sales dipped ${pct(s.dipPct)} in June and July, then recovered</h2>
      <div class="cols" id="lsales">${s.months.map(m => { const d = /-0[67]$/.test(m.m); return `<div tabindex="0" data-tip="${day(m.m)}: ${L(m.sales)}, ${m.bills} invoices"><b class="${d || m.sales === max ? '' : 'hide'}">${(m.sales / 1e5).toFixed(1)}</b><i class="${d ? 'hi' : ''}" style="height:${m.sales / max * 130}px"></i><span>${mon(m.m)}</span></div>`; }).join('')}</div>
      <p class="note">₹ lakh, without GST. Dec 2025 to Nov 2026.</p>
      <p>All ${s.customersDown} customers bought less in those months. Prices and the number of invoices did not change.</p>
      ${pk.ownerNote ? `<blockquote><b>Owner’s explanation, not from the books</b><br>${esc(pk.ownerNote)}</blockquote>` : '<p class="note">The owner has not added a reason yet.</p>'}
      ${src('sales', `${s.bills} sales invoices, grouped by month. Total ${L(s.total)} without GST.`)}</section>`;
  }

  function duesPanel(pk, v) {
    const s = pk.sections.dues;
    if (!s) return `<section><h2>Money customers owe</h2>${locked(v, 'dues', 'You can’t see who pays late without it.')}</section>`;
    const st = s.customers.find(c => c.status === 'stopped'), max = Math.max(...s.ageing.map(a => a[1]));
    return `<section><h2>${st ? `${esc(st.name)} has stopped paying` : 'Money customers owe'}</h2>
      <p>Customers owe ${L(s.total)}. ${L(s.late)} of it is late, meaning later than that customer has ever paid before.</p>
      <div class="scroll"><table><thead><tr><th>Customer</th><th class="n">Owes</th><th class="n">Late</th><th class="n">Usually pays in</th><th>Last paid</th></tr></thead>
      <tbody>${s.customers.filter(c => c.owed > 1).map(c => `<tr class="${c.late ? 'bad' : ''}"><td>${esc(c.name)}${c.status === 'stopped' ? ' <span class="tag red">stopped paying</span>' : c.status === 'skipped' ? ' <span class="tag red">skipped one bill</span>' : ''}</td><td class="n">${L(c.owed)}</td><td class="n">${c.late ? L(c.late) : '–'}</td><td class="n">${c.usualDays} days</td><td>${day(c.lastPaid)}</td></tr>`).join('')}</tbody></table></div>
      <h3>Age of unpaid bills, days since invoice</h3>
      <div class="rows">${s.ageing.map(a => `<div><span>${a[0]}</span><div><i style="width:${a[1] / max * 100}%"></i></div><b>${L(a[1])}</b></div>`).join('')}</div>
      <details id="src-dues"><summary>Where this comes from: the late bills</summary><div class="scroll"><table><thead><tr><th>Bill</th><th>Customer</th><th>Date</th><th class="n">Days</th><th class="n">Amount</th></tr></thead><tbody>${s.customers.flatMap(c => c.open.filter(b => b.late).map(b => `<tr><td>${b.no}</td><td>${esc(c.name)}</td><td>${day(b.date)}</td><td class="n">${b.age}</td><td class="n">₹${Math.round(b.amt).toLocaleString('en-IN')}</td></tr>`)).join('')}</tbody></table></div></details></section>`;
  }

  function custPanel(pk, v) {
    const s = pk.sections.customers;
    if (!s) return `<section><h2>Customers</h2>${locked(v, 'customers', 'You can’t judge dependence on a few buyers without it.')}</section>`;
    const max = s.list[0].pct;
    return `<section><h2>Three customers bring in ${pct(s.top3)} of sales</h2>
      <div class="rows wide">${s.list.map((c, i) => `<div tabindex="0" data-tip="${esc(c.name)}: ${L(c.sales)}"><span>${esc(c.name)}</span><div><i class="${i < 3 ? 'hi' : ''}" style="width:${c.pct / max * 100}%"></i></div><b>${pct(c.pct)}</b></div>`).join('')}</div>
      ${src('cust', 'Sales invoices for the year, without GST, grouped by customer.')}</section>`;
  }

  function bankPanel(pk, v) {
    const s = pk.sections.bank;
    if (!s) return `<section><h2>Bank balance</h2>${locked(v, 'bank', 'Without it, loan cover rests on profit alone.')}</section>`;
    const max = Math.max(...s.months.map(m => m.low)), min = Math.min(0, ...s.months.map(m => m.low)), span = max - min;
    return `<section><h2>The account went below zero on ${s.daysBelowZero} days</h2>
      <div class="cols pm" id="lbank">${s.months.map(m => { const up = Math.max(0, m.low) / span * 150, dn = Math.max(0, -m.low) / span * 150; return `<div tabindex="0" data-tip="${day(m.m)}: lowest ${L(m.low)}, month end ${L(m.end)}"><div style="height:${max / span * 150 + 18}px"><b class="${m.low === max ? '' : 'hide'}">${(m.low / 1e5).toFixed(1)}</b><i style="height:${up}px"></i></div><div style="height:${-min / span * 150 + 18}px"><i class="neg" style="height:${dn}px"></i><b class="${m.low === min ? '' : 'hide'}">${m.low < 0 ? '−' : ''}${Math.abs(m.low / 1e5).toFixed(1)}</b></div><span>${mon(m.m)}</span></div>`; }).join('')}</div>
      <p class="note">Lowest balance in each month, ₹ lakh. Balance on ${day(pk.meta.asOf)}: ${L(s.close)}.</p>
      <p>The books record no overdraft. Either there is one we can’t see, or opening balances are missing: the opening books are out by ${L(s.openingGap)}.</p>
      ${src('bank', 'Every payment and receipt through the Union Commerce Bank ledger, added up day by day.')}</section>`;
  }

  function moreFacts(pk, v) {
    const { loan, profit, suppliers } = pk.sections;
    const row = (a, b) => `<tr><td>${a}</td><td class="n">${b}</td></tr>`;
    return `<section><h2>Loan, profit and suppliers</h2>
      ${loan ? `<h3>Existing loan, ${loan.lender}</h3><table><tbody>${row('Still owed', L(loan.owed))}${row('Next payment', '₹' + Math.round(loan.nextPayment).toLocaleString('en-IN'))}${row('Ends', day(loan.ends))}${row('Payments recorded in 12 months', loan.payments)}${row('Name on the capital account', esc(loan.capitalName))}</tbody></table>` : locked(v, 'loan', 'You can’t work out loan cover without the existing loan.')}
      ${profit ? `<h3>Profit for the year</h3><table><tbody>${row('Sales', L(profit.sales))}${row('Material used', L(-profit.material))}${Object.entries(profit.costs).map(([k, n]) => row(esc(k), L(-n))).join('')}${row(`<b>Operating profit, ${pct(profit.margin, 1)}</b>`, `<b>${L(profit.ebitda)}</b>`)}</tbody></table><p class="note">No income tax, depreciation or owner’s withdrawals are in the books.</p>` : locked(v, 'profit', 'Costs and profit are held back.')}
      ${suppliers ? `<h3>Suppliers</h3><table><tbody>${row('Unpaid supplier bills', L(suppliers.owed))}${row('Usually pays in', suppliers.usualDays + ' days')}${row('Share of top 2 suppliers', pct(suppliers.top2))}${row('GST to pay', L(suppliers.gstDue))}</tbody></table>` : locked(v, 'suppliers', 'Unpaid bills reduce the cash it really has.')}</section>`;
  }

  function askPanel(pk, v) {
    const a = C.asks(pk);
    return `<section class="asks"><h2>Ask for these before you make an offer</h2><p class="note">Based only on what was shared. Tick, then send. The owner reads them in their own language.</p>
      ${a.map(q => { const r = v.reqs.find(r => r.id === q.id); return `<label class="tick"><input type="checkbox" id="ask-${q.id}" data-do="pick" data-v="${q.id}" ${r || v.picked.includes(q.id) ? 'checked' : ''} ${r ? 'disabled' : ''}><span><b>${esc(q.ask)}</b>${r ? ` <span class="tag">${{ new: 'Sent', done: 'Owner will send it', later: 'Owner said not now' }[r.status]}</span>` : ''}<br>${esc(q.why)}</span></label>`; }).join('')}
      <button data-do="sendasks" ${v.picked.length ? '' : 'disabled'}>Send ${v.picked.length || ''} to the owner</button></section>`;
  }

  function decidePanel(pk, v) {
    const d = v.decision, pick = v.choice;
    if (d) return `<section class="decide"><h2>${{ offer: 'Offer sent, with conditions', no: 'Declined' }[d.kind]}</h2><p>${d.kind === 'offer' ? `${L(d.terms.amount, 0)} at ${d.terms.rate}% for ${d.terms.years} years, ${d.conds.length} condition${d.conds.length === 1 ? '' : 's'}.` : 'The owner has been told.'}</p><button class="small" data-do="undo">Change decision</button></section>`;
    return `<section class="decide"><h2>Your decision</h2><p class="note">Horizon lays out the numbers. The decision is yours.${pk.missing.length ? ` ${pk.missing.length} of ${C.SECTIONS.length} sections are still not shared.` : ''}</p>
      <div class="seg" role="group" aria-label="Decision">${[['offer', 'Yes, with conditions'], ['no', 'Decline']].map(([k, n]) => `<button aria-pressed="${pick === k}" data-do="choice" data-v="${k}">${n}</button>`).join('')}</div>
      ${pick === 'offer' ? C.conditions(pk).map(c => `<label class="tick"><input type="checkbox" id="cond-${c.id}" data-do="cond" data-v="${c.id}" ${v.conds.includes(c.id) ? 'checked' : ''}><span>${esc(c.text)}</span></label>`).join('') : ''}
      ${pick ? `<button data-do="decide">${pick === 'offer' ? `Send offer: ${L(v.terms.amount, 0)}, ${v.terms.rate}%, ${v.terms.years} years` : 'Tell the owner'}</button>` : ''}</section>`;
  }

  function chatPanel(pk, v) {
    return `<aside><h2>Ask Horizon</h2><p class="note">It answers only from what the owner shared, and says when something is not shared.</p>
      <div class="chat" aria-live="polite">${v.chat.map(q => { const a = C.lenderAnswer(C.route(q), pk, v.terms); return `<p class="q">${esc(q)}</p><div class="a"><p>${esc(a.text)}</p>${a.source ? `<small>Source: ${esc(a.source)}</small>` : ''}${a.missing && a.missing.length ? `<div>${reqBtn(v, a.missing)}</div>` : ''}</div>`; }).join('')}</div>
      <div class="chips">${['Are any customers paying late?', 'Why did sales drop in June?', 'Is the bank balance real?'].filter(q => !v.chat.includes(q)).map(q => `<button class="small" data-do="lask" data-v="${q}">${q}</button>`).join('')}</div>
      <form data-form="lask"><input id="lq" placeholder="Ask about this business" aria-label="Your question" autocomplete="off"><button>Ask</button></form>
      <p class="note">Prototype: questions are matched by keywords, and code fills in every number. No AI model is called.</p></aside>`;
  }

  function render(pk, v) {
    const m = pk.meta;
    return `<header><div><h1>${m.company}</h1><p>Wants ${L(m.ask, 0)} for ${m.purpose}. Makes ${m.makes} in ${m.place}. Figures from its Tally books, ${day(m.from)} to ${day(m.asOf)}.</p></div>
        <div class="shared"><b>${C.SECTIONS.length - pk.missing.length} of ${C.SECTIONS.length}</b> sections shared${pk.missing.length ? `<br>Held back: ${pk.missing.map(i => C.NAMES[i].toLowerCase()).join(', ')}` : ''}</div></header>
      <div class="lgrid"><main>
        <section class="four">${QS.map(([id, q]) => { const a = C.lenderAnswer(id, pk, v.terms); return `<article><h3>${q}</h3><div>${a.status ? `<strong>${a.status}</strong>` : a.missing && !a.source ? '<strong>Not shared</strong>' : ''}<p>${esc(a.text)}</p>${a.missing && a.missing.length ? reqBtn(v, a.missing) : ''}</div></article>`; }).join('')}</section>
        ${coverPanel(pk, v)}${salesPanel(pk, v)}${duesPanel(pk, v)}${custPanel(pk, v)}${bankPanel(pk, v)}${moreFacts(pk, v)}${askPanel(pk, v)}${decidePanel(pk, v)}
      </main>${chatPanel(pk, v)}</div>`;
  }
  return { render, esc };
})();
if (typeof module !== 'undefined') module.exports = Lender;
