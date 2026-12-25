/* Owner's phone screens. Plain words, ₹ and lakh, in Hindi, Marathi or English.
   The owner sees all of their own books, so this file reads the full facts. */
var Owner = (() => {
  const C = Core, esc = Lender.esc, ico = Lender.ico;
  let S, F, lang;
  const t = (en, hi, mr) => ({ en, hi, mr })[lang];
  const MONTHS = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    hi: ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सितं', 'अक्टू', 'नवं', 'दिसं'],
    mr: ['जाने', 'फेब्रु', 'मार्च', 'एप्रि', 'मे', 'जून', 'जुलै', 'ऑग', 'सप्टें', 'ऑक्टो', 'नोव्हें', 'डिसें'] };
  const lakh = (n, d = 1) => (n < 0 ? '−' : '') + '₹' + (Math.abs(n) / 1e5).toFixed(d).replace(/\.0$/, '') + ' ' + t('lakh', 'लाख', 'लाख');
  const day = s => { const [y, m, d] = s.split('-'); return (d ? +d + ' ' : '') + MONTHS[lang][m - 1] + ' ' + y; };
  const short = n => n.replace(/ (Pvt Ltd|LLP|Equipment|Fabrication|Engineering Works|India|Components)\b/g, '');
  const face = (n, bad) => `<span class="face ${bad ? 'bad' : ''}" aria-hidden="true">${n.split(' ').slice(0, 2).map(w => w[0]).join('')}</span>`;
  const src = (id, x) => `<details id="osrc-${id}" class="src"><summary>${t('Where is this from?', 'यह कहाँ से आया?', 'हे कुठून आले?')}</summary><p>${x}</p></details>`;

  const NAME = () => ({ sales: t('Monthly sales', 'हर महीने की बिक्री', 'दर महिन्याची विक्री'), loan: t('Your existing loan', 'आपका पुराना कर्ज़', 'तुमचे जुने कर्ज'),
    profit: t('Costs and profit', 'खर्च और मुनाफ़ा', 'खर्च आणि नफा'), customers: t('Your customers', 'आपके ग्राहक', 'तुमचे ग्राहक'),
    dues: t('Who owes you money', 'किससे पैसे लेने हैं', 'कोणाकडून पैसे येणे आहेत'), bank: t('Bank balance', 'बैंक में पैसा', 'बँकेतील पैसे'),
    suppliers: t('Suppliers and bills to pay', 'सप्लायर और देने वाले बिल', 'पुरवठादार आणि द्यायची बिले') });

  /* What each section says about the owner: the good part and what the bank will ask. */
  const SAYS = () => {
    const { sales, loan, profit, customers, dues, bank, suppliers } = F.sections, sun = dues.customers[0];
    return {
      sales: [t('Sales are steady. October was your best month.', 'बिक्री टिकी हुई है। अक्टूबर सबसे अच्छा महीना था।', 'विक्री स्थिर आहे. ऑक्टोबर सर्वात चांगला महिना होता.'),
        t(`June and July were ${C.pct(sales.dipPct)} lower.`, `जून और जुलाई में बिक्री ${C.pct(sales.dipPct)} कम थी।`, `जून आणि जुलैमध्ये विक्री ${C.pct(sales.dipPct)} कमी होती.`)],
      loan: [t(`${loan.payments} payments made this year. Only ${lakh(loan.owed)} left.`, `इस साल ${loan.payments} किस्तें भरीं। अब सिर्फ़ ${lakh(loan.owed)} बाकी है।`, `या वर्षी ${loan.payments} हप्ते भरले. आता फक्त ${lakh(loan.owed)} बाकी.`),
        t(`Your books name the owner as ${loan.capitalName}. Keep papers ready.`, `आपकी किताबों में मालिक का नाम ${loan.capitalName} है। कागज़ तैयार रखें।`, `तुमच्या हिशोबात मालकाचे नाव ${loan.capitalName} आहे. कागदपत्रे तयार ठेवा.`)],
      profit: [t(`About ₹${Math.round(profit.margin * 100)} of every ₹100 of sales is left after running costs.`, `हर ₹100 की बिक्री में से खर्च के बाद करीब ₹${Math.round(profit.margin * 100)} बचते हैं।`, `दर ₹100 विक्रीतून खर्चानंतर सुमारे ₹${Math.round(profit.margin * 100)} उरतात.`),
        t('Income tax and money you take home are not in the books.', 'इनकम टैक्स और घर ले जाया पैसा किताबों में नहीं है।', 'इन्कम टॅक्स आणि घरी नेलेले पैसे हिशोबात नाहीत.')],
      customers: [t(`You have ${customers.list.length} regular customers.`, `आपके ${customers.list.length} पक्के ग्राहक हैं।`, `तुमचे ${customers.list.length} नियमित ग्राहक आहेत.`),
        t('Almost half your sales come from 3 customers.', 'करीब आधी बिक्री सिर्फ़ 3 ग्राहकों से आती है।', 'जवळपास निम्मी विक्री फक्त 3 ग्राहकांकडून येते.')],
      dues: [t('Most customers pay on their usual time.', 'ज़्यादातर ग्राहक अपने समय पर पैसे देते हैं।', 'बहुतेक ग्राहक नेहमीच्या वेळेत पैसे देतात.'),
        t(`${short(sun.name)} owes ${lakh(sun.owed)} and has stopped paying.`, `${short(sun.name)} पर ${lakh(sun.owed)} बाकी है और उसने पैसे देना बंद कर दिया है।`, `${short(sun.name)} कडे ${lakh(sun.owed)} बाकी आहेत आणि त्यांनी पैसे देणे थांबवले आहे.`)],
      bank: [t(`${lakh(bank.close)} in the bank on 30 November.`, `30 नवंबर को बैंक में ${lakh(bank.close)} थे।`, `30 नोव्हेंबरला बँकेत ${lakh(bank.close)} होते.`),
        t(`From January to March it went below zero on ${bank.daysBelowZero} days.`, `जनवरी से मार्च के बीच ${bank.daysBelowZero} दिन खाता शून्य से नीचे था।`, `जानेवारी ते मार्चमध्ये ${bank.daysBelowZero} दिवस खाते शून्याखाली होते.`)],
      suppliers: [t(`You pay suppliers on time, in about ${suppliers.usualDays} days.`, `आप सप्लायर को करीब ${suppliers.usualDays} दिन में पैसे देते हैं।`, `तुम्ही पुरवठादारांना सुमारे ${suppliers.usualDays} दिवसांत पैसे देता.`),
        t('Most of your material comes from 2 suppliers.', 'आपका ज़्यादातर माल 2 सप्लायर से आता है।', 'तुमचा बहुतेक माल 2 पुरवठादारांकडून येतो.')],
    };
  };

  const ASKS = () => ({
    stopped: t('Why did Sunrise Agro stop paying? Are you still sending them goods?', 'Sunrise Agro ने पैसे देना क्यों बंद किया? क्या आप अब भी माल भेज रहे हैं?', 'Sunrise Agro ने पैसे देणे का थांबवले? तुम्ही अजून माल पाठवता का?'),
    statement: t('Bank statements for the last 12 months', 'पिछले 12 महीने का बैंक स्टेटमेंट', 'मागील 12 महिन्यांचे बँक स्टेटमेंट'),
    opening: t('Who owed you, and whom you owed, on 1 December 2025', '1 दिसंबर 2025 को किससे लेना था और किसे देना था', '1 डिसेंबर 2025 रोजी कोणाकडून येणे होते आणि कोणाला देणे होते'),
    owner: t('Ownership papers and PAN', 'मालिकी के कागज़ और PAN', 'मालकीची कागदपत्रे आणि PAN'),
    tax: t('Income tax returns and audited accounts, 2 years', '2 साल के इनकम टैक्स रिटर्न और ऑडिट किए हुए खाते', '2 वर्षांचे इन्कम टॅक्स रिटर्न आणि ऑडिट केलेले हिशोब'),
    machine: t('The price quotation for the new machine', 'नई मशीन का कोटेशन', 'नवीन मशीनचे कोटेशन'),
    whyborrow: t('Why do you need the full ₹45 lakh, when there is money in the bank?', 'बैंक में पैसा है, फिर पूरे ₹45 लाख क्यों चाहिए?', 'बँकेत पैसे आहेत, मग पूर्ण ₹45 लाख का हवेत?'),
    dip: t('Monthly sales for the year before', 'उससे पहले वाले साल की हर महीने की बिक्री', 'त्याआधीच्या वर्षाची दर महिन्याची विक्री'),
    skipped: t('Is there a problem with one Bharat Rail bill?', 'क्या Bharat Rail के एक बिल में कोई झगड़ा है?', 'Bharat Rail च्या एका बिलाबाबत काही वाद आहे का?'),
    sanction: t('Papers of your Sahyadri Bank loan', 'सह्याद्री बैंक के कर्ज़ के कागज़', 'सह्याद्री बँकेच्या कर्जाची कागदपत्रे') });
  const CONDS = () => ({
    cPledge: t('The new machine is security for the loan', 'नई मशीन कर्ज़ की गारंटी रहेगी', 'नवीन मशीन कर्जासाठी तारण राहील'),
    cStopped: t('Recover the Sunrise Agro money, and give it no new credit until it pays', 'Sunrise Agro से पैसे वसूल करें, और पैसे मिलने तक नया उधार न दें', 'Sunrise Agro कडून पैसे वसूल करा, आणि पैसे मिळेपर्यंत नवीन उधार देऊ नका'),
    cStatement: t('Bank statements and GST returns match your books', 'बैंक स्टेटमेंट और GST रिटर्न आपकी किताबों से मिलें', 'बँक स्टेटमेंट आणि GST रिटर्न तुमच्या हिशोबाशी जुळावेत'),
    cOwner: t('Proof of who owns the business', 'कारोबार का मालिक कौन है, इसका सबूत', 'व्यवसायाचा मालक कोण आहे याचा पुरावा'),
    cMonthly: t('Show monthly sales and dues to the bank', 'हर महीने की बिक्री और बाकी पैसे बैंक को दिखाएँ', 'दर महिन्याची विक्री आणि येणे बँकेला दाखवा') });

  const REASONS = () => ({ orders: t('Customers ordered less', 'ग्राहकों ने कम माल मँगाया', 'ग्राहकांनी कमी माल मागवला'), machine: t('A machine was down', 'मशीन बंद थी', 'मशीन बंद होती'),
    power: t('Power cuts', 'बिजली की दिक्कत थी', 'विजेची अडचण होती'), workers: t('Not enough workers', 'मज़दूर कम थे', 'कामगार कमी होते'), other: t('Something else', 'कुछ और', 'दुसरे काही') });
  const REASON_EN = { orders: 'Customers ordered less in June and July.', machine: 'A machine was down in June and July.', power: 'We had power cuts in June and July.', workers: 'We were short of workers in June and July.' };

  function requests() {
    const open = S.reqs.filter(r => r.status === 'new');
    let h = '';
    if (S.decision) { const d = S.decision;
      h += `<section class="news"><h2>${d.kind === 'offer' ? t('The bank said yes, with conditions', 'बैंक ने हाँ कहा है, कुछ शर्तों के साथ', 'बँकेने होकार दिला आहे, काही अटींसह') : t('The bank said no this time', 'बैंक ने इस बार मना किया है', 'बँकेने यावेळी नकार दिला आहे')}</h2>` +
        (d.kind === 'offer' ? `<p>${lakh(d.terms.amount)}, ${d.terms.rate}%, ${d.terms.years} ${t('years', 'साल', 'वर्षे')}. ${t('Monthly payment', 'हर महीने की किस्त', 'दर महिन्याचा हप्ता')}: <b>₹${Math.round(C.emi(d.terms.amount, d.terms.rate, d.terms.years)).toLocaleString('en-IN')}</b></p><ul>${d.conds.map(c => `<li>${CONDS()[c]}</li>`).join('')}</ul>`
          : `<p>${t('Ask Ms. Iyer for the reason before you apply again.', 'दोबारा माँगने से पहले Ms. Iyer से वजह पूछें।', 'पुन्हा अर्ज करण्याआधी Ms. Iyer यांना कारण विचारा.')}</p>`) + '</section>'; }
    if (open.length) h += `<section class="news"><h2>${t('Ms. Iyer from the bank is asking', 'बैंक से Ms. Iyer पूछ रही हैं', 'बँकेतून Ms. Iyer विचारत आहेत')}</h2>${open.map(r => { const sec = C.SECTIONS.includes(r.id);
      return `<article><b>${sec ? t('Wants to see: ', 'देखना चाहती हैं: ', 'पाहायचे आहे: ') + NAME()[r.id] : ASKS()[r.id]}</b>${sec ? `<p>${t('It will show: ', 'इससे दिखेगा: ', 'यातून दिसेल: ')}${SAYS()[r.id].join(' ')}</p>` : ''}
        <div class="two"><button data-do="answer" data-v="${r.id}:done">${sec ? t('Show it', 'दिखाएँ', 'दाखवा') : t('I will send it', 'मैं भेजूँगा', 'मी पाठवतो')}</button><button class="soft" data-do="answer" data-v="${r.id}:later">${t('Not now', 'अभी नहीं', 'आत्ता नाही')}</button></div></article>`; }).join('')}</section>`;
    return h;
  }

  function script(c) {
    return c.status === 'stopped'
      ? t(`Hello, this is Kulkarni from Shree Ganesh Polymers. ${lakh(c.owed)} is due from you, and we have received nothing since 1 September. The oldest bill is from ${day(c.open[0].date)}. Which date can you pay the ${c.lateBills} oldest bills, ${lakh(c.late)}?`,
        `नमस्ते, मैं श्री गणेश पॉलिमर्स से कुलकर्णी बोल रहा हूँ। आपकी तरफ़ ${lakh(c.owed)} बाकी हैं, और 1 सितंबर के बाद कोई पैसा नहीं आया। सबसे पुराना बिल ${day(c.open[0].date)} का है। ${c.lateBills} सबसे पुराने बिल, यानी ${lakh(c.late)}, आप किस तारीख तक देंगे?`,
        `नमस्कार, मी श्री गणेश पॉलिमर्समधून कुलकर्णी बोलतोय. तुमच्याकडे ${lakh(c.owed)} बाकी आहेत, आणि 1 सप्टेंबरनंतर काही पैसे आले नाहीत. सर्वात जुने बिल ${day(c.open[0].date)} चे आहे. ${c.lateBills} सर्वात जुनी बिले, म्हणजे ${lakh(c.late)}, तुम्ही कोणत्या तारखेपर्यंत द्याल?`)
      : t(`Hello, this is Kulkarni from Shree Ganesh Polymers. Your bill ${c.open[0].no} for ${lakh(c.late)} is not paid, though you have paid later bills. Is there a problem with that bill?`,
        `नमस्ते, मैं श्री गणेश पॉलिमर्स से कुलकर्णी बोल रहा हूँ। आपका बिल ${c.open[0].no}, ${lakh(c.late)} का, बाकी है, जबकि बाद के बिल आपने भर दिए हैं। क्या उस बिल में कोई दिक्कत है?`,
        `नमस्कार, मी श्री गणेश पॉलिमर्समधून कुलकर्णी बोलतोय. तुमचे बिल ${c.open[0].no}, ${lakh(c.late)} चे, बाकी आहे, पण नंतरची बिले तुम्ही भरली आहेत. त्या बिलात काही अडचण आहे का?`);
  }
  const scriptBox = c => `<details class="script" id="say-${c.status}"><summary>${t('What should I say?', 'क्या बोलूँ?', 'काय बोलू?')}</summary><p>${script(c)}</p><button class="soft" data-do="copy" data-v="${esc(script(c))}">${t('Copy message', 'मैसेज कॉपी करें', 'मेसेज कॉपी करा')}</button></details>`;

  const go = v => `data-do="tab" data-v="${v}"`;
  const say = x => (Owner.voice(lang) ? `<button class="listen" data-do="say" data-v="${esc(x)}">${ico('sound')}${t('Listen', 'सुनें', 'ऐका')}</button>` : '');
  const back = () => `<button class="back" ${go('home')}>‹ ${t('Back', 'वापस', 'मागे')}</button>`;
  const more = (id, name, body) => `<details class="more" id="more-${id}"><summary>${name}</summary><div>${body}</div></details>`;

  /* One thing to do, then the owner's four questions, each with its answer already showing. */
  function home() {
    const { dues: d } = F.sections, a = d.customers[0], f = loanFacts(S.oterms), n = d.customers.filter(c => c.owed > 1).length;
    const line = t(`No money since 1 September. ${a.lateBills} bills are very late.`, `1 सितंबर के बाद कोई पैसा नहीं आया। ${a.lateBills} बिल बहुत पुराने हो गए हैं।`, `1 सप्टेंबरनंतर पैसे आले नाहीत. ${a.lateBills} बिले खूप जुनी झाली आहेत.`);
    const q = [['money', 'people', t('Who owes me money?', 'किससे पैसे लेने हैं?', 'कोणाकडून पैसे येणे आहेत?'), t(`${lakh(d.total)} from ${n} customers`, `${n} ग्राहकों से ${lakh(d.total)}`, `${n} ग्राहकांकडून ${lakh(d.total)}`)],
      ['loan', 'gauge', t('Can I afford the machine loan?', 'क्या मैं मशीन का कर्ज़ ले सकता हूँ?', 'मला मशीनचे कर्ज परवडेल का?'), t(`₹${Math.round(f.emi).toLocaleString('en-IN')} a month`, `₹${Math.round(f.emi).toLocaleString('en-IN')} महीना`, `₹${Math.round(f.emi).toLocaleString('en-IN')} महिना`)],
      ['june', 'chart', t('Why did sales drop in June and July?', 'जून और जुलाई में बिक्री क्यों घटी?', 'जून आणि जुलैमध्ये विक्री का कमी झाली?'), S.note ? t('Your answer is with the bank', 'आपका जवाब बैंक को भेज दिया', 'तुमचे उत्तर बँकेला पाठवले') : (p => t(`${p}% lower, from every customer`, `${p}% कम, हर ग्राहक से`, `${p}% कमी, प्रत्येक ग्राहकाकडून`))(Math.round(F.sections.sales.dipPct * 100))],
      ['share', 'bank', t('What should I show the bank?', 'बैंक को क्या दिखाऊँ?', 'बँकेला काय दाखवू?'), t(`The bank sees ${S.shared.length} of 7`, `बैंक 7 में से ${S.shared.length} देख रहा है`, `बँक 7 पैकी ${S.shared.length} पाहत आहे`)]];
    return `${requests()}<div class="hero"><p>${t('Do this today: call', 'आज यह करें: फ़ोन लगाएँ', 'आज हे करा: फोन करा')}</p><h1>${short(a.name)}</h1><div class="big">${lakh(a.owed)}</div><p>${line}</p>${scriptBox(a)}${say(`${short(a.name)}, ${lakh(a.owed)}. ${line}`)}</div>
      <h2 class="asktitle">${t('What do you want to know?', 'आप क्या जानना चाहते हैं?', 'तुम्हाला काय जाणून घ्यायचे आहे?')}</h2>
      <div class="qs">${q.map(([k, i, x, y]) => `<button ${go(k)}><span class="face">${ico(i)}</span><span><b>${x}</b><small>${y}</small></span>${ico('next')}</button>`).join('')}</div>
      <button class="soft full" ${go('ask')}>${ico('chat')}${t('Ask something else', 'कुछ और पूछें', 'दुसरे काही विचारा')}</button>`;
  }

  function money() {
    const d = F.sections.dues, [a, b] = d.customers, ok = d.customers.filter(c => !c.late && c.owed > 1);
    return `<section><small>${t('Customers owe you', 'ग्राहकों से लेना है', 'ग्राहकांकडून येणे')}</small><h1 class="sumup">${lakh(d.total)}</h1>
        <div class="split" aria-hidden="true"><i class="red" style="flex:${d.late}"></i><i style="flex:${d.total - d.late}"></i></div>
        <div class="splitkey"><span><b>${lakh(d.late)}</b> ${t('late', 'देर से', 'उशिरा')}</span><span><b>${lakh(d.total - d.late)}</b> ${t('on time', 'समय पर', 'वेळेवर')}</span></div></section>
      <section><div class="person">${face(a.name, true)}<div><small>${t('Call first', 'सबसे पहले फ़ोन करें', 'सर्वात आधी फोन करा')}</small><h2>${short(a.name)}</h2></div><b>${lakh(a.owed)}</b></div>
        <p>${t(`No money since 1 September. ${lakh(a.late)} is very late.`, `1 सितंबर के बाद कोई पैसा नहीं आया। ${lakh(a.late)} बहुत देर से है।`, `1 सप्टेंबरनंतर पैसे आले नाहीत. ${lakh(a.late)} ला खूप उशीर झाला आहे.`)}</p>${scriptBox(a)}</section>
      <section><div class="person">${face(b.name, true)}<div><small>${t('Call second', 'दूसरा फ़ोन', 'दुसरा फोन')}</small><h2>${short(b.name)}</h2></div><b>${lakh(b.late)}</b></div>
        <p>${t(`One bill is ${b.open[0].age} days old, but they paid ${b.laterPaid} newer bills. Ask what is wrong with it.`, `एक बिल ${b.open[0].age} दिन पुराना है, पर बाद के ${b.laterPaid} बिल भर दिए। पूछें कि उसमें क्या दिक्कत है।`, `एक बिल ${b.open[0].age} दिवस जुने आहे, पण नंतरची ${b.laterPaid} बिले भरली. त्यात काय अडचण आहे ते विचारा.`)}</p>${scriptBox(b)}</section>
      ${more('ontime', t(`${ok.length} others pay on time`, `बाकी ${ok.length} समय पर देते हैं`, `बाकी ${ok.length} वेळेवर देतात`), `<div class="owe">${ok.map(c => `<div class="person">${face(c.name)}<div><b>${short(c.name)}</b><small>${t(`Pays in about ${c.usualDays} days`, `करीब ${c.usualDays} दिन में देते हैं`, `सुमारे ${c.usualDays} दिवसांत देतात`)}</small></div><b>${lakh(c.owed)}</b></div>`).join('')}</div><p class="note">${t('Leave these for now.', 'इन्हें अभी फ़ोन करने की ज़रूरत नहीं।', 'यांना आत्ता फोन करायची गरज नाही.')}</p>`)}
      ${src('dues', t('Unpaid sales bills in your Tally, up to 30 November 2026. “Late” means later than that customer has ever paid you before.', 'आपके Tally में बाकी बिल, 30 नवंबर 2026 तक। “देर” यानी उस ग्राहक ने पहले कभी इतनी देर नहीं की।', 'तुमच्या Tally मधील बाकी बिले, 30 नोव्हेंबर 2026 पर्यंत. “उशीर” म्हणजे त्या ग्राहकाने आधी कधीच इतका उशीर केला नव्हता.'))}`;
  }

  function loanFacts(T) {
    const { bank, loan, profit, suppliers } = F.sections, m = C.emi(T.amount, T.rate, T.years);
    return { emi: m, left: (bank.close - bank.open) / 12, tax: C.TAX * (profit.ebitda - loan.interestPaid) / 12, free: bank.close - suppliers.owed - suppliers.gstDue };
  }

  function replay(m) {
    const ms = F.sections.bank.months, a = ms.map(x => x.end), b = a.map((v, i) => v - m * (i + 1)), hi = Math.max(...a), lo = Math.min(0, ...b), W = 300, H = 130;
    const X = i => i / 11 * W, Y = v => (hi - v) / (hi - lo) * H, path = p => p.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('');
    return `<div class="line"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${t('Bank balance last year, with and without the new payment', 'पिछले साल बैंक में पैसा, नई किस्त के साथ और बिना', 'मागील वर्षी बँकेतील पैसे, नवीन हप्त्यासह आणि त्याशिवाय')}"><path class="zero" d="M0 ${Y(0)}H${W}"/><path class="l1" d="${path(a)}"/><path class="l2" d="${path(b)}"/></svg>
      <span style="top:${Y(a[11]) / H * 100}%">${lakh(a[11])}<small>${t('as it was', 'जैसा था', 'जसे होते')}</small></span><span class="s2" style="top:${Y(b[11]) / H * 100}%">${lakh(b[11])}<small>${t('with new payment', 'नई किस्त के साथ', 'नवीन हप्त्यासह')}</small></span></div>
      <div class="axis"><span>${MONTHS[lang][11]}</span><span>${MONTHS[lang][2]}</span><span>${MONTHS[lang][6]}</span><span>${MONTHS[lang][10]}</span></div>`;
  }

  function loan() {
    const T = S.oterms, f = loanFacts(T), l = F.sections.loan, chip = (k, v, n) => `<button aria-pressed="${T[k] === v}" data-do="oterm" data-v="${k}:${v}">${n}</button>`;
    const after = f.left - f.emi, eaten = after <= f.tax;
const v = after <= 0 ? t('This is too tight for you.', 'यह आपके लिए भारी पड़ेगा।', 'हे तुम्हाला जड जाईल.') : eaten ? t('Maybe. First sort out two things.', 'शायद। पहले दो बातें पक्की करें।', 'कदाचित. आधी दोन गोष्टी पक्क्या करा.') : t('It looks possible. First sort out two things.', 'हो सकता है। पहले दो बातें पक्की करें।', 'जमू शकते. आधी दोन गोष्टी पक्क्या करा.');
    return `<div class="hero"><h1>${v}</h1><p>${t('New payment every month', 'हर महीने की नई किस्त (EMI)', 'दर महिन्याचा नवीन हप्ता (EMI)')}</p><div class="big">₹${Math.round(f.emi).toLocaleString('en-IN')}</div>${say(`${v} ₹${Math.round(f.emi)}`)}</div>
      <section><ol><li>${t('Get the money back from Sunrise Agro.', 'Sunrise Agro से अपने पैसे वापस लें।', 'Sunrise Agro कडून तुमचे पैसे परत घ्या.')}</li><li>${t(`Ask your CA about income tax. It is not in your books, and could take up to ${lakh(f.tax)} a month.`, `अपने CA से इनकम टैक्स पूछें। वह किताबों में नहीं है, और हर महीने ${lakh(f.tax)} तक लग सकता है।`, `तुमच्या CA ला इन्कम टॅक्स विचारा. तो हिशोबात नाही, आणि दरमहा ${lakh(f.tax)} पर्यंत लागू शकतो.`)}${eaten ? ' ' + t('That could use up everything left after the new payment.', 'नई किस्त के बाद जो बचेगा, वह सब इसमें जा सकता है।', 'नवीन हप्त्यानंतर जे उरेल, ते सर्व यात जाऊ शकते.') : ''}</li></ol></section>
      <section><h2>${t('Try a different loan', 'कर्ज़ बदलकर देखें', 'कर्ज बदलून पहा')}</h2>
        <div class="seg" role="group" aria-label="${t('Amount', 'रकम', 'रक्कम')}">${[30, 45].map(n => chip('amount', n * 1e5, `₹${n} ${t('lakh', 'लाख', 'लाख')}`)).join('')}</div>
        <div class="seg" role="group" aria-label="${t('Years', 'साल', 'वर्षे')}">${[3, 5, 7].map(n => chip('years', n, `${n} ${t('years', 'साल', 'वर्षे')}`)).join('')}</div><p class="note">${t(`At ${T.rate}% interest, the same as your old loan. The bank may give a different rate.`, `ब्याज ${T.rate}% माना है, जितना आपके पुराने कर्ज़ पर है। बैंक का ब्याज अलग हो सकता है।`, `व्याज ${T.rate}% धरले आहे, जुन्या कर्जाइतके. बँकेचे व्याज वेगळे असू शकते.`)}</p></section>
      ${more('month', t('What will be left each month?', 'हर महीने कितना बचेगा?', 'दरमहा किती उरेल?'), `<table><tbody><tr><td>${t('Added to your bank last year, after the old loan', 'पिछले साल बैंक में बचा, पुरानी किस्त के बाद', 'मागील वर्षी बँकेत उरले, जुन्या हप्त्यानंतर')}</td><td>${lakh(f.left)}</td></tr><tr><td>${t('New payment', 'नई किस्त', 'नवीन हप्ता')}</td><td>−${lakh(f.emi)}</td></tr><tr class="sum"><td>${t('Left, before income tax', 'बचेगा, इनकम टैक्स से पहले', 'उरेल, इन्कम टॅक्सआधी')}</td><td>${lakh(after)}</td></tr></tbody></table>
        <p>${t(`Until ${day(l.ends)} you will pay both loans: about ${lakh(l.nextPayment + f.emi)} a month at first. After that, only the new one.`, `${day(l.ends)} तक दोनों किस्तें चलेंगी: शुरू में करीब ${lakh(l.nextPayment + f.emi)} महीना। उसके बाद सिर्फ़ नई किस्त।`, `${day(l.ends)} पर्यंत दोन्ही हप्ते चालतील: सुरुवातीला सुमारे ${lakh(l.nextPayment + f.emi)} महिना. त्यानंतर फक्त नवीन हप्ता.`)}</p>`)}
      ${more('last', t('If you had this loan last year', 'अगर यह कर्ज़ पिछले साल होता', 'हे कर्ज मागील वर्षी असते तर'), `${replay(f.emi)}
        <p>${t('January to March was already tight. The new machine’s extra earnings are not counted here.', 'जनवरी से मार्च पहले से ही तंग था। नई मशीन की कमाई इसमें नहीं जोड़ी है।', 'जानेवारी ते मार्च आधीच तंगी होती. नवीन मशीनची कमाई यात धरलेली नाही.')}</p>
        ${src('loan', t('Month-end balance of your bank account in Tally, less the new payment each month.', 'Tally में आपके बैंक खाते का महीने के आखिर का पैसा, हर महीने नई किस्त घटाकर।', 'Tally मधील तुमच्या बँक खात्याची महिनाअखेरची रक्कम, दरमहा नवीन हप्ता वजा करून.'))}`)}
      ${more('small', t('Do you need the full amount?', 'क्या पूरा कर्ज़ चाहिए?', 'पूर्ण कर्ज हवे का?'), `<p>${t(`You had ${lakh(F.sections.bank.close)} in the bank. After supplier bills and GST, about ${lakh(f.free)} is yours to use. A smaller loan means a smaller payment.`, `आपके बैंक में ${lakh(F.sections.bank.close)} थे। सप्लायर के बिल और GST देने के बाद करीब ${lakh(f.free)} आपके हैं। छोटा कर्ज़, छोटी किस्त।`, `तुमच्या बँकेत ${lakh(F.sections.bank.close)} होते. पुरवठादारांची बिले आणि GST दिल्यावर सुमारे ${lakh(f.free)} तुमचे आहेत. लहान कर्ज, लहान हप्ता.`)}</p>`)}`;
  }

  function june() {
    const s = F.sections.sales, max = Math.max(...s.months.map(m => m.sales));
    return `${back()}<section><h1>${t('Why did sales drop in June and July?', 'जून और जुलाई में बिक्री क्यों घटी?', 'जून आणि जुलैमध्ये विक्री का कमी झाली?')}</h1>
        <div class="cols">${s.months.map(m => { const d = /-0[67]$/.test(m.m); return `<div tabindex="0" data-tip="${day(m.m)}: ${lakh(m.sales)}"><b class="${d || m.sales === max ? '' : 'hide'}">${(m.sales / 1e5).toFixed(1)}</b><i class="${d ? 'hi' : ''}" style="height:${m.sales / max * 100}px"></i><span>${MONTHS[lang][m.m.slice(5) - 1].slice(0, lang === 'en' ? 1 : 9)}</span></div>`; }).join('')}</div><p class="note">${t('Sales in ₹ lakh', 'बिक्री, ₹ लाख में', 'विक्री, ₹ लाखांत')}</p></section>
      <section><h2>${t('What your books show', 'आपकी किताबें क्या बताती हैं', 'तुमचा हिशोब काय सांगतो')}</h2><ul><li>${t(`Sales were ${C.pct(s.dipPct)} lower in these two months.`, `इन दो महीनों में बिक्री ${C.pct(s.dipPct)} कम थी।`, `या दोन महिन्यांत विक्री ${C.pct(s.dipPct)} कमी होती.`)}</li><li>${t(`All ${s.customersDown} customers bought less. Nobody left.`, `सभी ${s.customersDown} ग्राहकों ने कम माल लिया। कोई छोड़कर नहीं गया।`, `सर्व ${s.customersDown} ग्राहकांनी कमी माल घेतला. कोणीही सोडून गेले नाही.`)}</li><li>${t('You did not cut your prices.', 'आपने दाम नहीं घटाए।', 'तुम्ही किंमत कमी केली नाही.')}</li><li>${t('October was your best month.', 'अक्टूबर सबसे अच्छा महीना रहा।', 'ऑक्टोबर सर्वात चांगला महिना ठरला.')}</li></ul></section>
      <section><h2>${t('Only you know the reason. What happened?', 'वजह सिर्फ़ आप जानते हैं। क्या हुआ था?', 'कारण फक्त तुम्हाला माहीत आहे. काय झाले होते?')}</h2>
        <div class="chips">${Object.entries(REASONS()).map(([k, n]) => `<button aria-pressed="${S.reason === k}" data-do="reason" data-v="${k}">${n}</button>`).join('')}</div>
        ${S.reason === 'other' ? `<textarea id="reasonText" rows="3" data-in="reasonText" placeholder="${t('Write it in your own words', 'अपने शब्दों में लिखें', 'तुमच्या शब्दांत लिहा')}">${esc(S.reasonText)}</textarea>` : ''}
        ${S.reason ? `<button data-do="note">${S.note ? t('Update what the bank reads', 'बैंक को नया जवाब भेजें', 'बँकेला नवीन उत्तर पाठवा') : t('Send this answer to the bank', 'यह जवाब बैंक को भेजें', 'हे उत्तर बँकेला पाठवा')}</button>` : ''}
        ${S.note ? `<p class="note">${t('Sent. The bank sees it as your words, next to the numbers above.', 'भेज दिया। बैंक को यह आपके शब्दों में दिखेगा, ऊपर के आँकड़ों के साथ।', 'पाठवले. बँकेला हे तुमच्या शब्दांत दिसेल, वरील आकड्यांसोबत.')}</p>` : ''}</section>`;
  }

  /* Grouped by what it says about him. One line each; the question the bank will ask is one tap away. */
  function share() {
    const says = SAYS(), names = NAME(), all = S.draft.length === 7, diff = C.SECTIONS.filter(id => S.draft.includes(id) !== S.shared.includes(id));
    const row = (id, main, other) => `<article><div><b id="n-${id}">${names[id]}</b><button role="switch" aria-checked="${S.draft.includes(id)}" aria-labelledby="n-${id}" data-do="draft" data-v="${id}"><i></i></button></div><p>${says[id][main]}</p>
      <details id="why-${id}"><summary>${other ? t('What will they ask?', 'वे क्या पूछेंगे?', 'ते काय विचारतील?') : t('What is good here?', 'इसमें अच्छा क्या है?', 'यात चांगले काय आहे?')}</summary><p>${says[id][other]}</p></details></article>`;
    return `<section><h1>${t('You choose what the bank sees', 'बैंक क्या देखे, यह आप तय करें', 'बँकेने काय पाहावे हे तुम्ही ठरवा')}</h1></section>${requests()}
      <section class="switches"><h2 class="gh good">${t('This helps you', 'यह आपके काम आएगा', 'हे तुमच्या फायद्याचे')}</h2>${['sales', 'loan', 'profit', 'suppliers'].map(id => row(id, 0, 1)).join('')}</section>
      <section class="switches"><h2 class="gh warn">${t('Be ready to explain this', 'इस पर जवाब तैयार रखें', 'यावर उत्तर तयार ठेवा')}</h2>${['dues', 'bank', 'customers'].map(id => row(id, 1, 0)).join('')}</section>
      <button class="soft full" data-do="all" ${all ? 'disabled' : ''}>${ico('eye')}${all ? t('Everything is on', 'सब कुछ चालू है', 'सर्व काही चालू आहे') : t('Show everything', 'सब कुछ दिखाएँ', 'सर्व काही दाखवा')}</button>
      <p class="note">${t('If you hide something, the bank knows it is hidden, but not what it says. Costs and Customers always go with Monthly sales.', 'कुछ छिपाएँगे तो बैंक को पता चलेगा कि छिपा है, पर उसमें क्या है यह नहीं। खर्च और ग्राहक, बिक्री के साथ ही जाते हैं।', 'काही लपवले तर ते लपवले आहे हे बँकेला कळेल, पण त्यात काय आहे ते नाही. खर्च आणि ग्राहक नेहमी विक्रीसोबतच जातात.')}</p>
      <div class="send"><button data-do="send" ${diff.length ? '' : 'disabled'}>${diff.length ? t(`Send to bank: ${S.draft.length} of 7`, `बैंक को भेजें: 7 में से ${S.draft.length}`, `बँकेला पाठवा: 7 पैकी ${S.draft.length}`) : t(`The bank sees ${S.shared.length} of 7`, `बैंक 7 में से ${S.shared.length} देख रहा है`, `बँक 7 पैकी ${S.shared.length} पाहत आहे`)}</button></div>`;
  }

  function answer(id) {
    const s = F.sections, says = SAYS(), a = s.dues.customers[0], b = s.dues.customers[1], f = loanFacts(S.oterms);
    const to = (tab, n) => ({ tab, n });
    switch (id) {
      case 'late': return [t(`Customers owe you ${lakh(s.dues.total)}. Call ${short(a.name)} first: ${lakh(a.owed)}, nothing since 1 September. Then ${short(b.name)}, about one bill of ${lakh(b.late)}. ${short(s.customers.list[0].name)} owes the most, but always pays in about ${s.dues.customers.find(c => c.name === s.customers.list[0].name).usualDays} days, so don’t worry.`,
        `आपको कुल ${lakh(s.dues.total)} लेने हैं। पहले ${short(a.name)} को फ़ोन करें: ${lakh(a.owed)}, 1 सितंबर के बाद कुछ नहीं आया। फिर ${short(b.name)} को, ${lakh(b.late)} के एक बिल के लिए। ${short(s.customers.list[0].name)} पर सबसे ज़्यादा बाकी है, पर वे करीब ${s.dues.customers.find(c => c.name === s.customers.list[0].name).usualDays} दिन में दे देते हैं, चिंता न करें।`,
        `तुम्हाला एकूण ${lakh(s.dues.total)} येणे आहे. आधी ${short(a.name)} ला फोन करा: ${lakh(a.owed)}, 1 सप्टेंबरनंतर काही आले नाही. मग ${short(b.name)} ला, ${lakh(b.late)} च्या एका बिलासाठी. ${short(s.customers.list[0].name)} कडे सर्वात जास्त बाकी आहे, पण ते सुमारे ${s.dues.customers.find(c => c.name === s.customers.list[0].name).usualDays} दिवसांत देतात, काळजी नको.`), to('money', t('See everyone', 'सबकी सूची देखें', 'सर्वांची यादी पहा'))];
      case 'cover': case 'debt': return [t(`The new payment is about ${lakh(f.emi, 2)} a month. Last year about ${lakh(f.left)} a month was left in your bank, so ${lakh(f.left - f.emi)} would remain, before income tax. That tax could take up to ${lakh(f.tax)} a month, so ask your CA first.`,
        `नई किस्त करीब ${lakh(f.emi, 2)} महीना होगी। पिछले साल हर महीने करीब ${lakh(f.left)} बैंक में बचे, तो ${lakh(f.left - f.emi)} बचेंगे, इनकम टैक्स से पहले। टैक्स हर महीने ${lakh(f.tax)} तक लग सकता है, इसलिए पहले CA से पूछ लें।`,
        `नवीन हप्ता सुमारे ${lakh(f.emi, 2)} महिना असेल. मागील वर्षी दरमहा सुमारे ${lakh(f.left)} बँकेत उरले, म्हणजे ${lakh(f.left - f.emi)} उरतील, इन्कम टॅक्सआधी. टॅक्स दरमहा ${lakh(f.tax)} पर्यंत लागू शकतो, म्हणून आधी CA ला विचारा.`), to('loan', t('See the loan', 'कर्ज़ देखें', 'कर्ज पहा'))];
      case 'dip': case 'stable': return [t(`Sales were ${C.pct(s.sales.dipPct)} lower in June and July. All ${s.sales.customersDown} customers bought less, prices stayed the same, and nobody left. The books don’t say why. Tell us the reason and it will be added for the bank.`,
        `जून और जुलाई में बिक्री ${C.pct(s.sales.dipPct)} कम थी। सभी ${s.sales.customersDown} ग्राहकों ने कम माल लिया, दाम वही रहे, और कोई छोड़कर नहीं गया। वजह किताबों में नहीं है। आप वजह बताइए, वह बैंक के जवाब में जुड़ जाएगी।`,
        `जून आणि जुलैमध्ये विक्री ${C.pct(s.sales.dipPct)} कमी होती. सर्व ${s.sales.customersDown} ग्राहकांनी कमी माल घेतला, किंमत तीच होती, आणि कोणी सोडून गेले नाही. कारण हिशोबात नाही. तुम्ही कारण सांगा, ते बँकेच्या उत्तरात जोडले जाईल.`), to('june', t('Add the reason', 'वजह बताएँ', 'कारण सांगा'))];
      case 'ask': return [t('Show everything if you can explain it. Sales, your loan and supplier payments speak well for you. Be ready for questions on Sunrise Agro, the January–March bank balance, and the owner’s name.',
        'अगर आप समझा सकते हैं, तो सब कुछ दिखाएँ। बिक्री, पुराना कर्ज़ और सप्लायर को भुगतान आपके पक्ष में हैं। Sunrise Agro, जनवरी–मार्च के बैंक बैलेंस और मालिक के नाम पर सवाल आएँगे, तैयार रहें।',
        'समजावून सांगता येत असेल तर सगळे दाखवा. विक्री, जुने कर्ज आणि पुरवठादारांचे पैसे तुमच्या बाजूने आहेत. Sunrise Agro, जानेवारी–मार्चचा बँक बॅलन्स आणि मालकाचे नाव यावर प्रश्न येतील, तयार राहा.'), to('share', t('Choose what to show', 'क्या दिखाना है, चुनें', 'काय दाखवायचे ते निवडा'))];
      case 'bank': return [says.bank.join(' ')];
      case 'profit': return [says.profit.join(' ')];
      case 'top3': return [says.customers.join(' ')];
      case 'suppliers': return [says.suppliers.join(' ')];
      default: return [t('I can’t find that in your books. Ask me about money owed, the loan, sales, or what to show the bank.', 'यह आपकी किताबों में नहीं मिला। बाकी पैसे, कर्ज़, बिक्री या बैंक को क्या दिखाना है, यह पूछें।', 'हे तुमच्या हिशोबात सापडले नाही. येणे पैसे, कर्ज, विक्री किंवा बँकेला काय दाखवायचे ते विचारा.')];
    }
  }

  function ask() {
    const qs = [t('Who should I call first?', 'पैसे के लिए पहले किसे फ़ोन करूँ?', 'पैशांसाठी आधी कोणाला फोन करू?'), t('Can I afford the machine loan?', 'क्या मैं मशीन का कर्ज़ ले सकता हूँ?', 'मला मशीनचे कर्ज परवडेल का?'), t('Why did sales drop in June?', 'जून में बिक्री क्यों घटी?', 'जूनमध्ये विक्री का कमी झाली?'), t('What should I show the bank?', 'बैंक को क्या दिखाऊँ?', 'बँकेला काय दाखवू?')];
    return `${back()}<section><h1>${t('Ask about your business', 'अपने कारोबार के बारे में पूछें', 'तुमच्या व्यवसायाबद्दल विचारा')}</h1>
      <div class="chat" aria-live="polite">${S.ochat.map(q => { const [x, g] = answer(C.route(q)); return `<p class="q">${esc(q)}</p><div class="a"><p>${x}</p><small>${t('From your Tally, up to 30 Nov 2026', 'आपके Tally से, 30 नवं 2026 तक', 'तुमच्या Tally मधून, 30 नोव्हें 2026 पर्यंत')}</small>${g ? `<button class="soft" data-do="tab" data-v="${g.tab}">${g.n}</button>` : ''}</div>`; }).join('')}</div>
      <div class="chips">${qs.filter(q => !S.ochat.includes(q)).map(q => `<button data-do="oask" data-v="${q}">${q}</button>`).join('')}</div>
      <form data-form="oask"><input id="oq" placeholder="${t('Type your question', 'अपना सवाल लिखें', 'तुमचा प्रश्न लिहा')}" aria-label="${t('Your question', 'आपका सवाल', 'तुमचा प्रश्न')}" autocomplete="off"><button aria-label="${t('Ask', 'पूछें', 'विचारा')}">${ico('send')}</button></form></section>`;
  }

  const ICON = { home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', money: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z', loan: 'M4 7h16v11H4zM4 11h16M12 15.5h4', ask: 'M4 5h16v11H11l-5 4v-4H4z', share: 'M12 4l8 4H4zM6 10v7M10 10v7M14 10v7M18 10v7M4 19h16' };
  function render(state, facts) {
    S = state; F = facts; lang = S.lang;
    const n = S.reqs.filter(r => r.status === 'new').length + (S.decision ? 1 : 0), page = ({ home, money, loan, june, share, ask }[S.tab] || home)();
    return `<div class="top"><p><b>${t('Hello, Mr. Kulkarni', 'नमस्ते, कुलकर्णी जी', 'नमस्कार, कुलकर्णी जी')}</b><small>${t('Shree Ganesh Polymers', 'श्री गणेश पॉलिमर्स', 'श्री गणेश पॉलिमर्स')}</small></p><div role="group" aria-label="Language">${[['hi', 'हिंदी'], ['mr', 'मराठी'], ['en', 'Eng']].map(([k, w]) => `<button aria-pressed="${lang === k}" data-do="lang" data-v="${k}">${w}</button>`).join('')}</div></div>
      <div class="page" id="opage" lang="${lang}">${page}</div>
      <nav aria-label="Owner">${[['home', t('Home', 'होम', 'होम')], ['money', t('Money due', 'लेना है', 'येणे')], ['loan', t('Loan', 'कर्ज़', 'कर्ज')], ['share', t('Bank', 'बैंक', 'बँक')]].map(([k, w]) => `<button data-do="tab" data-v="${k}" ${S.tab === k || (k === 'home' && ['june', 'ask'].includes(S.tab)) ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg>${w}${k === 'home' && n ? `<em>${n}</em>` : ''}</button>`).join('')}</nav>`;
  }
  return { render, REASON_EN, voice: () => false };
})();
