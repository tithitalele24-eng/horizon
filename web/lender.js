/* Lender's screen. Pure: takes the shared packet and the lender's own working state, returns HTML.
   It is never given FACTS, so it cannot show, hint at or compute from anything the owner held back. */
var Lender = (() => {
  const C = typeof Core !== 'undefined' ? Core : require('./core.js');
  const { L, pct, x, day, mon } = C;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const PATHS = { next: 'M9 5l7 7-7 7', sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11', lock: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', check: 'M5 12.5l4.5 4.5L19 7.5', send: 'M4 12l16-8-6 16-3-7z',
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', gauge: 'M4 18a8 8 0 1 1 16 0M12 18l4-6', chart: 'M5 20V11M12 20V4M19 20v-6', dues: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3 2.700 3 5.500',
    bank: 'M12 4l8 4.500H4zM6 11v6M10 11v6M14 11v6M18 11v6M4 20h16', doc: 'M6 3h8l4 4v14H6zM9 12h6M9 16h6', list: 'M4 6h.01M4 12h.01M4 18h.01M9 6h11M9 12h11M9 18h11', pen: 'M4 20l1-5L16 4l4 4L9 19z', chat: 'M4 5h16v11H11l-5 4v-4H4z' };
  const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`;
  const src = (id, t) => `<details id="src-${id}" class="src"><summary>Where this comes from</summary><p>${esc(t)}</p></details>`;
  const card = (id, title, body, cls = '') => `<section id="sec-${id}" class="card ${cls}"><h2>${title}</h2>${body}</section>`;

  const QS = [['stable', 'Is revenue stable?'], ['cover', 'What does it owe, and can it carry ₹45 lakh more?'],
    ['top3', 'Does it depend on its top 3 customers? Do any pay late?'], ['ask', 'What should I ask before I make an offer?']];
  // Five screens, in the order a credit officer works. Each lists the shared sections it needs.
  const NAV = [['summary', 'Summary', 'home', []], ['loan', 'Loan', 'gauge', ['loan', 'profit', 'bank']], ['customers', 'Customers', 'people', ['dues', 'customers']],
    ['books', 'Books', 'chart', ['sales', 'bank', 'profit', 'suppliers']], ['decide', 'Ask and decide', 'pen', []]];
  const DETAIL = { stable: ['books', 'See sales by month'], cover: ['loan', 'See how it is worked out'], top3: ['customers', 'See all customers'], ask: ['decide', 'Choose what to ask'] };

  function reqBtn(v, ids) {
    if (ids[0] === 'all') { const left = v.held.filter(id => !v.reqs.some(r => r.id === id)); return left.length ? `<button class="soft" data-do="reqall">${ico('eye')}Ask to see the rest</button>` : ''; }
    return `<div class="btns">${ids.map(id => { const r = v.reqs.find(r => r.id === id);
      return r ? `<span class="tag">${r.status === 'later' ? 'Owner said not now' : 'Asked the owner'}: ${C.NAMES[id].toLowerCase()}</span>`
        : `<button class="soft" data-do="req" data-v="${id}">${ico('eye')}Ask to see ${C.NAMES[id].toLowerCase()}</button>`; }).join('')}</div>`;
  }
  const locked = (v, id, why) => `<div class="locked">${ico('lock')}<p><b>Not shared by the owner</b><br>${why}</p>${reqBtn(v, [id])}</div>`;

  // Small pictures inside the overview cards.
  function mini(id, pk) {
    const s = pk.sections;
    if (id === 'stable') { const max = Math.max(...s.sales.months.map(m => m.sales)); return `<div class="spark" aria-hidden="true">${s.sales.months.map(m => `<i class="${/-0[67]$/.test(m.m) ? 'hi' : ''}" style="height:${m.sales / max * 44}px"></i>`).join('')}</div>`; }
    if (id === 'top3') return `<div class="share" aria-hidden="true">${s.customers.list.map((c, i) => `<i class="${i < 3 ? 'hi' : ''}" style="flex:${c.pct}"></i>`).join('')}</div>`;
    return '';
  }

  function overview(pk, v) {
    return `<section id="sec-four" class="four">${QS.map(([id, q]) => { const a = C.lenderAnswer(id, pk, v.terms), none = a.missing && !a.source;
      const body = id === 'ask' ? `<ol>${C.asks(pk).slice(0, 3).map(q => `<li>${esc(q.ask)}</li>`).join('')}</ol>`
        : none ? `<p>${esc(a.text)}</p>${reqBtn(v, a.missing)}`
          : `<dl>${a.figs.map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}</dl>${mini(id, pk)}<p>${esc(a.short)}</p>${a.missing && a.missing.length ? reqBtn(v, a.missing) : ''}`;
      return `<article class="card"><h3>${q}</h3>${id === 'ask' ? '' : `<strong class="state ${none ? 'none' : a.tone}">${none ? 'Not shared' : a.status}</strong>`}${body}<button class="link" data-do="ltab" data-v="${DETAIL[id][0]}">${DETAIL[id][1]}${ico('next')}</button></article>`; }).join('')}</section>`;
  }

  function coverPanel(pk, v) {
    const c = C.cover(pk, v.terms), at = n => Math.max(0, Math.min(100, n / 6 * 100));
    const terms = `<div class="terms"><label>Loan, ₹ lakh<input id="l-amount" type="number" min="5" max="100" step="1" value="${v.terms.amount / 1e5}" data-in="lamount"></label>
      <label>Interest, % a year<input id="l-rate" type="number" min="5" max="30" step="0.5" value="${v.terms.rate}" data-in="lrate"></label>
      <label>Years<input id="l-years" type="number" min="1" max="10" step="1" value="${v.terms.years}" data-in="lyears"></label>
      <div class="pay"><span>New payment a month</span><b>₹${Math.round(c.monthly).toLocaleString('en-IN')}</b></div></div>
      <p class="note">${pk.sections.loan ? `Starts at the rate it pays now, ${pct(pk.sections.loan.rate, 1)}` : 'Starts at an assumed 12%'}. Change it to yours.</p>`;
    const body = c.ways.length ? `<div class="scale" role="img" aria-label="${c.ways.map(w => w.name + ' ' + x(w.times)).join(', ')}">
        ${c.ways.map(w => `<div class="way ${w.times < C.FLOOR ? 'low' : ''}"><span>${w.name}<small>${L(w.money)} a year</small></span><div class="track"><i style="width:${at(w.times)}%"></i><em style="left:${at(C.FLOOR)}%"></em></div><b>${x(w.times)}</b></div>`).join('')}</div>
        <p class="note">The marker is ${C.FLOOR}×, a common lender minimum; use your own policy. Old and new loan payments together: ${L(c.debt)} a year.</p>` : '';
    const miss = c.missing.length ? `<div class="locked">${ico('lock')}<p><b>${c.ways.length ? 'This is only part of the picture' : 'Can’t be worked out yet'}</b><br>Not shared: ${c.missing.map(i => C.NAMES[i].toLowerCase()).join(', ')}.</p>${reqBtn(v, c.missing)}</div>` : '';
    const cases = c.cases.length ? `<section class="card" id="sec-cases"><h2>What if things go wrong?</h2><table><tbody>${c.cases.map(k => `<tr class="${k.times < C.FLOOR ? 'bad' : ''}"><td>${esc(k.name)}</td><td class="n">${k.times < C.FLOOR ? `<span class="tag red">Below ${C.FLOOR}×</span> ` : ''}<b>${x(k.times)}</b></td></tr>`).join('')}</tbody></table>
      <p class="note">Operating profit cover, before tax. Assumes material, power and freight move with sales; wages, salaries, rent and repairs don’t.</p></section>` : '';
    return card('cover', 'How many times can it pay the loans?', terms + body + miss, 'cover') + cases;
  }

  function salesPanel(pk, v) {
    const s = pk.sections.sales;
    if (!s) return card('sales', 'Sales by month', locked(v, 'sales', 'You can’t judge whether revenue is stable without it.'));
    const max = Math.max(...s.months.map(m => m.sales));
    return card('sales', `Sales dipped ${pct(s.dipPct)} in June and July, then recovered`, `
      <div class="cols" id="lsales">${s.months.map(m => { const d = /-0[67]$/.test(m.m); return `<div tabindex="0" data-tip="${day(m.m)}: ${L(m.sales)}, ${m.bills} invoices"><b class="${d || m.sales === max ? '' : 'hide'}">${(m.sales / 1e5).toFixed(1)}</b><i class="${d ? 'hi' : ''}" style="height:${m.sales / max * 150}px"></i><span>${mon(m.m)}</span></div>`; }).join('')}</div>
      <p class="note">₹ lakh, without GST, Dec 2025 to Nov 2026</p>
      <p>All ${s.customersDown} customers bought less in those months. Prices and the number of invoices did not change.</p>
      ${pk.ownerNote ? `<blockquote><b>Owner’s explanation, not from the books</b><br>${esc(pk.ownerNote)}</blockquote>` : '<p class="note">The owner has not added a reason yet.</p>'}
      ${src('sales', `${s.bills} sales invoices, grouped by month. Total ${L(s.total)} without GST, ${L(s.withGst)} with GST.`)}`);
  }

  function duesPanel(pk, v) {
    const s = pk.sections.dues;
    if (!s) return card('dues', 'Money customers owe', locked(v, 'dues', 'You can’t see who pays late without it.'));
    const st = s.customers.find(c => c.status === 'stopped'), max = Math.max(...s.ageing.map(a => a[1]));
    return card('dues', st ? `${esc(st.name)} has stopped paying` : 'Money customers owe', `
      <p>Customers owe ${L(s.total)}. ${L(s.late)} of it is late, meaning later than that customer has ever paid before.</p>
      <div class="scroll"><table><thead><tr><th>Customer</th><th class="n">Owes</th><th class="n">Late</th><th class="n">Usually pays in</th><th class="n">Last paid</th></tr></thead>
      <tbody>${s.customers.filter(c => c.owed > 1).map(c => `<tr class="${c.late ? 'bad' : ''}"><td>${esc(c.name)}${c.status === 'stopped' ? ' <span class="tag red">Stopped paying</span>' : c.status === 'skipped' ? ' <span class="tag red">Skipped one bill</span>' : ''}</td><td class="n">${L(c.owed)}</td><td class="n">${c.late ? L(c.late) : '–'}</td><td class="n">${c.usualDays} days</td><td class="n">${day(c.lastPaid)}</td></tr>`).join('')}</tbody></table></div>
      <h3>Age of unpaid bills, days since invoice</h3>
      <div class="rows">${s.ageing.map(a => `<div><span>${a[0]}</span><div><i style="width:${a[1] / max * 100}%"></i></div><b>${L(a[1])}</b></div>`).join('')}</div>
      <details id="src-dues" class="src"><summary>Where this comes from: the late bills</summary><div class="scroll"><table><thead><tr><th>Bill</th><th>Customer</th><th>Date</th><th class="n">Days</th><th class="n">Amount</th></tr></thead><tbody>${s.customers.flatMap(c => c.open.filter(b => b.late).map(b => `<tr><td>${b.no}</td><td>${esc(c.name)}</td><td>${day(b.date)}</td><td class="n">${b.age}</td><td class="n">₹${Math.round(b.amt).toLocaleString('en-IN')}</td></tr>`)).join('')}</tbody></table></div></details>`);
  }

  function custPanel(pk, v) {
    const s = pk.sections.customers;
    if (!s) return card('customers', 'Customers', locked(v, 'customers', 'You can’t judge dependence on a few buyers without it.'), 'half');
    const max = s.list[0].pct;
    return card('customers', `Three customers bring in ${pct(s.top3)} of sales`, `
      <div class="rows names">${s.list.map((c, i) => `<div tabindex="0" data-tip="${esc(c.name)}: ${L(c.sales)}"><span>${esc(c.name)}</span><div><i class="${i < 3 ? 'hi' : ''}" style="width:${c.pct / max * 100}%"></i></div><b>${pct(c.pct)}</b></div>`).join('')}</div>
      ${src('cust', 'Sales invoices for the year, without GST, grouped by customer.')}`, 'half');
  }

  function bankPanel(pk, v) {
    const s = pk.sections.bank;
    if (!s) return card('bank', 'Bank balance', locked(v, 'bank', 'Without it, loan cover rests on profit alone.'), 'half');
    const max = Math.max(...s.months.map(m => m.low)), min = Math.min(0, ...s.months.map(m => m.low)), span = max - min, H = 190;
    return card('bank', `The account went below zero on ${s.daysBelowZero} days`, `
      <div class="cols pm" id="lbank">${s.months.map(m => { const up = Math.max(0, m.low) / span * H, dn = Math.max(0, -m.low) / span * H; return `<div tabindex="0" data-tip="${day(m.m)}: lowest ${L(m.low)}, month end ${L(m.end)}"><div style="height:${max / span * H + 20}px"><b class="${m.low === max ? '' : 'hide'}">${(m.low / 1e5).toFixed(1)}</b><i style="height:${up}px"></i></div><div style="height:${-min / span * H + 20}px"><i class="neg" style="height:${dn}px"></i><b class="${m.low === min ? '' : 'hide'}">${m.low < 0 ? '−' : ''}${Math.abs(m.low / 1e5).toFixed(1)}</b></div><span>${mon(m.m)}</span></div>`; }).join('')}</div>
      <p class="note">Lowest balance in each month, ₹ lakh. On ${day(pk.meta.asOf)} it held ${L(s.close)}.</p>
      <p>The books record no overdraft. Either there is one we can’t see, or opening balances are missing: the opening books are out by ${L(s.openingGap)}.</p>
      ${src('bank', 'Every payment and receipt through the Union Commerce Bank ledger, added up day by day.')}`, 'half');
  }

  const row = (a, b, c = '') => `<tr class="${c}"><td>${a}</td><td class="n">${b}</td></tr>`;
  function oldLoan(pk, v) {
    const loan = pk.sections.loan;
    return card('loan', 'Existing loan', loan ? `<p class="note">${loan.lender}</p><table><tbody>${row('Still owed', L(loan.owed))}${row('Next payment', '₹' + Math.round(loan.nextPayment).toLocaleString('en-IN'))}${row('Ends', day(loan.ends))}${row('Payments in 12 months', loan.payments)}${row('Name on capital account', esc(loan.capitalName))}</tbody></table>` : locked(v, 'loan', 'You can’t work out loan cover without it.'));
  }
  function profitPanel(pk, v) {
    const p = pk.sections.profit;
    return card('profit', 'Profit for the year', p ? `<table><tbody>${row('Sales', L(p.sales))}${row('Material used', L(-p.material))}${Object.entries(p.costs).map(([k, n]) => row(esc(k), L(-n))).join('')}${row(`Operating profit, ${pct(p.margin, 1)}`, L(p.ebitda), 'sum')}</tbody></table><p class="note">No income tax, depreciation or owner’s withdrawals are in the books.</p>` : locked(v, 'profit', 'Costs and profit are held back.'));
  }
  function supplierPanel(pk, v) {
    const s = pk.sections.suppliers;
    return card('suppliers', 'Suppliers and bills', s ? `<table><tbody>${row('Unpaid supplier bills', L(s.owed))}${row('Usually pays in', s.usualDays + ' days')}${row('Share of top 2 suppliers', pct(s.top2))}${row('GST to pay', L(s.gstDue))}</tbody></table>` : locked(v, 'suppliers', 'Unpaid bills reduce the cash it really has.'));
  }

  function askPanel(pk, v) {
    return card('asks', 'Ask for these before you make an offer', `<p class="note">Based only on what was shared, most serious first. The owner reads them in their own language.</p>
      <div>${C.asks(pk).map(q => { const r = v.reqs.find(r => r.id === q.id); return `<label class="tick"><input type="checkbox" id="ask-${q.id}" data-do="pick" data-v="${q.id}" ${r || v.picked.includes(q.id) ? 'checked' : ''} ${r ? 'disabled' : ''}><span><b>${esc(q.ask)}</b>${r ? ` <span class="tag">${{ new: 'Sent', done: 'Owner will send it', later: 'Owner said not now' }[r.status]}</span>` : ''}<small>${esc(q.why)}</small></span></label>`; }).join('')}</div>
      <button data-do="sendasks" ${v.picked.length ? '' : 'disabled'}>${ico('send')}Send ${v.picked.length || ''} to the owner</button>`);
  }

  function decidePanel(pk, v) {
    const d = v.decision, pick = v.choice;
    if (d) return card('decide', { offer: 'Offer sent, with conditions', no: 'Declined' }[d.kind], `<p>${d.kind === 'offer' ? `${L(d.terms.amount, 0)} at ${d.terms.rate}% for ${d.terms.years} years, with ${d.conds.length} condition${d.conds.length === 1 ? '' : 's'}.` : 'The owner has been told.'}</p><button class="soft" data-do="undo">Change decision</button>`, 'decide');
    return card('decide', 'Your decision', `<p class="note">Horizon lays out the numbers. The decision is yours.${pk.missing.length ? ` ${pk.missing.length} of ${C.SECTIONS.length} sections are still not shared.` : ''}</p>
      <div class="seg" role="group" aria-label="Decision">${[['offer', 'Yes, with conditions'], ['no', 'Decline']].map(([k, n]) => `<button aria-pressed="${pick === k}" data-do="choice" data-v="${k}">${n}</button>`).join('')}</div>
      ${pick === 'offer' ? `<div>${C.conditions(pk).map(c => `<label class="tick"><input type="checkbox" id="cond-${c.id}" data-do="cond" data-v="${c.id}" ${v.conds.includes(c.id) ? 'checked' : ''}><span>${esc(c.text)}</span></label>`).join('')}</div>` : ''}
      ${pick ? `<button data-do="decide">${pick === 'offer' ? `Send offer: ${L(v.terms.amount, 0)}, ${v.terms.rate}%, ${v.terms.years} years` : 'Tell the owner'}</button>` : ''}`, 'decide');
  }

  function chatPanel(pk, v) {
    return `<aside id="sec-chat"><h2>${ico('chat')}Ask Horizon</h2><p class="note">Answers only from what the owner shared.</p>
      <div class="chat" aria-live="polite">${v.chat.map(q => { const a = C.lenderAnswer(C.route(q), pk, v.terms); return `<p class="q">${esc(q)}</p><div class="a"><p>${esc(a.text)}</p>${a.source ? `<small>Source: ${esc(a.source)}</small>` : ''}${a.missing && a.missing.length ? reqBtn(v, a.missing) : ''}</div>`; }).join('')}</div>
      <div class="chips">${['Are any customers paying late?', 'Why did sales drop in June?', 'Is the bank balance real?'].filter(q => !v.chat.includes(q)).map(q => `<button data-do="lask" data-v="${q}">${q}</button>`).join('')}</div>
      <form data-form="lask"><input id="lq" placeholder="Ask about this business" aria-label="Your question" autocomplete="off"><button aria-label="Ask">${ico('send')}</button></form>
      <p class="note">Prototype: questions are matched by keywords, and code fills in every number. No AI model is called.</p></aside>`;
  }

  function render(pk, view) {
    const v = { ...view, held: pk.missing };
    const m = pk.meta, n = C.SECTIONS.length - pk.missing.length, waiting = v.reqs.some(r => r.status === 'new');
    const state = v.decision ? (v.decision.kind === 'offer' ? ['ok', 'Offer sent'] : ['bad', 'Declined']) : waiting ? ['ask', 'Waiting for owner'] : ['none', 'Under review'];
    const tab = NAV.some(n => n[0] === v.tab) ? v.tab : 'summary', at = NAV.findIndex(n => n[0] === tab), next = NAV[at + 1];
    const page = { summary: () => overview(pk, v), loan: () => coverPanel(pk, v) + oldLoan(pk, v), customers: () => duesPanel(pk, v) + custPanel(pk, v),
      books: () => salesPanel(pk, v) + `<div class="pair">${bankPanel(pk, v)}${profitPanel(pk, v)}</div>` + supplierPanel(pk, v), decide: () => askPanel(pk, v) + decidePanel(pk, v) }[tab]();
    return `<div class="lend"><nav class="side" aria-label="Loan review">${NAV.map(([id, name, i, need]) => `<button data-do="ltab" data-v="${id}" ${id === tab ? 'aria-current="page"' : ''}>${ico(i)}<span>${name}</span>${need.some(k => !pk.sections[k]) ? `<em title="Some of this is not shared">${ico('lock')}</em>` : ''}</button>`).join('')}</nav>
      <div class="work"><header><div class="who"><h1>${m.company}</h1><p>Wants ${L(m.ask, 0)} for ${m.purpose}. ${m.makes[0].toUpperCase() + m.makes.slice(1)}, ${m.place}.</p><p class="note">From its Tally books, ${day(m.from)} to ${day(m.asOf)}</p></div>
        <div class="shared"><span class="state ${state[0]}">${state[1]}</span><b>${n} of ${C.SECTIONS.length} sections shared</b><div class="pips" aria-hidden="true">${C.SECTIONS.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>${tab === 'summary' && pk.missing.length ? reqBtn(v, ['all']) : ''}</div></header>
      <main>${page}${next ? `<button class="nextup" data-do="ltab" data-v="${next[0]}">Next: ${next[1]}${ico('next')}</button>` : ''}</main></div>${chatPanel(pk, v)}</div>`;
  }
  return { render, esc, ico };
})();
if (typeof module !== 'undefined') module.exports = Lender;
