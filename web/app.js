/* Holds the state, connects the two sides, redraws. */
{
  const KEY = 'horizon-prototype-v1';
  const SAMPLE = ['sales', 'loan', 'profit', 'customers'];
  const rate = FACTS.sections.loan.rate * 100;
  const fresh = () => ({ lang: 'hi', tab: 'home', ltab: 'summary', shared: SAMPLE.slice(), draft: SAMPLE.slice(), note: '', reason: null, reasonText: '',
    oterms: { amount: FACTS.meta.ask, rate, years: 5 }, lterms: { amount: FACTS.meta.ask, rate: null, years: 5 },
    reqs: [], ochat: [], lchat: ['Are any customers paying late?'], picked: [], choice: null, conds: ['cPledge', 'cStopped', 'cStatement', 'cOwner'], decision: null });
  let S = fresh();
  const load = raw => { try { const s = JSON.parse(raw); if (s && s.shared) S = { ...fresh(), ...s }; } catch (e) { /* keep the fresh start */ } };
  try { load(localStorage.getItem(KEY)); } catch (e) { /* storage blocked: works without it */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ } };

  const $ = id => document.getElementById(id), own = $('side-owner'), len = $('side-lender');
  const view = () => { const h = location.hash.slice(1); if (h === 'both' && innerWidth < 900) return 'owner'; return ['owner', 'lender', 'both'].includes(h) ? h : innerWidth >= 1100 ? 'both' : 'owner'; };

  // The one place the lender's screen gets data: the shared packet plus the lender's own working state.
  // Until the lender sets a rate: the old loan's rate if that loan is shared, otherwise a plain 12%.
  const terms = pk => ({ ...S.lterms, rate: S.lterms.rate || (pk.sections.loan ? pk.sections.loan.rate * 100 : 12) });
  const lenderHTML = () => { const pk = Core.packet(FACTS, S.shared, S.note); return Lender.render(pk,
    { tab: S.ltab, terms: terms(pk), reqs: S.reqs, picked: S.picked, chat: S.lchat, choice: S.choice, conds: S.conds, decision: S.decision }); };

  function draw(top) {
    const open = [...document.querySelectorAll('details[open]')].map(d => d.id), y = $('opage') ? $('opage').scrollTop : 0, f = document.activeElement && document.activeElement.id;
    own.innerHTML = Owner.render(S, FACTS);
    len.innerHTML = lenderHTML();
    const side = len.querySelector('.side'), cur = side && side.querySelector('[aria-current]'); if (cur) side.scrollLeft = cur.offsetLeft - 60;
    open.forEach(id => { if ($(id)) $(id).open = true; });
    $('opage').scrollTop = top ? 0 : y;
    if (f && $(f)) $(f).focus({ preventScroll: true });
    const v = view(); document.body.dataset.view = v;
    document.querySelectorAll('.views a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + v));
    save();
  }

  let timer;
  const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(timer); timer = setTimeout(() => { $('toast').hidden = true; }, 3000); };
  const flip = (a, v) => (a.includes(v) ? a.filter(i => i !== v) : a.concat(v));
  const addReq = id => { if (!S.reqs.some(r => r.id === id)) S.reqs.push({ id, status: 'new' }); };

  // Reads the answer aloud, only where the phone has a voice for the language. A Hindi voice can read Marathi script.
  const voiceFor = lang => { const vs = self.speechSynthesis ? speechSynthesis.getVoices() : []; for (const l of lang === 'mr' ? ['mr', 'hi'] : [lang === 'en' ? 'en-IN' : 'hi', lang]) { const v = vs.find(x => x.lang.replace('_', '-').startsWith(l)); if (v) return v; } return null; };
  Owner.voice = l => !!voiceFor(l);
  function speak(x) { const rupees = { hi: ' रुपये', mr: ' रुपये', en: ' rupees' }[S.lang], u = new SpeechSynthesisUtterance(x.replace(/₹([\d.,]+)( लाख| lakh)?/g, (_, n, k) => n + (k || '') + rupees)); u.voice = voiceFor(S.lang); u.lang = u.voice.lang; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); }

  const DO = {
    lang: v => { S.lang = v; }, tab: v => { S.tab = v; return true; },
    ltab: v => { S.ltab = v; scrollTo(0, 0); }, say: v => speak(v), all: () => { S.draft = Core.SECTIONS.slice(); },
    reqall: () => { Core.packet(FACTS, S.shared).missing.forEach(addReq); toast('Sent to the owner'); },
    draft: v => { S.draft = Core.toggle(S.draft, v, !S.draft.includes(v)); },
    send: () => { S.shared = S.draft.slice(); S.reqs = S.reqs.filter(r => !Core.SECTIONS.includes(r.id) || !S.shared.includes(r.id)); toast({ hi: 'बैंक को भेज दिया', mr: 'बँकेला पाठवले', en: 'Sent to the bank' }[S.lang]); },
    answer: v => { const [id, st] = v.split(':');
      if (Core.SECTIONS.includes(id) && st === 'done') { S.shared = Core.toggle(S.shared, id, true); S.draft = Core.toggle(S.draft, id, true); S.reqs = S.reqs.filter(r => !S.shared.includes(r.id)); }
      else S.reqs.find(r => r.id === id).status = st; },
    reason: v => { S.reason = v; },
    note: () => { S.note = S.reason === 'other' ? S.reasonText.trim() : Owner.REASON_EN[S.reason]; if (S.note && !S.shared.includes('sales')) { S.shared = Core.toggle(S.shared, 'sales', true); S.draft = Core.toggle(S.draft, 'sales', true); } },
    oterm: v => { const [k, n] = v.split(':'); S.oterms[k] = +n; }, oask: v => { S.ochat = S.ochat.filter(q => q !== v).concat(v); },
    copy: v => { navigator.clipboard.writeText(v).then(() => toast({ hi: 'कॉपी हो गया', mr: 'कॉपी झाले', en: 'Copied' }[S.lang]), () => toast('Could not copy. Select the text instead.')); },
    req: v => addReq(v), lask: v => { S.lchat = S.lchat.filter(q => q !== v).concat(v); },
    pick: v => { S.picked = flip(S.picked, v); }, sendasks: () => { S.picked.forEach(addReq); S.picked = []; toast('Sent to the owner'); },
    choice: v => { S.choice = v; }, cond: v => { S.conds = flip(S.conds, v); },
    decide: () => { const pk = Core.packet(FACTS, S.shared, ''), ok = Core.conditions(pk).map(c => c.id), t = terms(pk); S.decision = { kind: S.choice, terms: t, conds: S.conds.filter(c => ok.includes(c)) }; if (S.choice === 'offer') S.oterms = { ...t }; },
    undo: () => { S.decision = null; }, reset: () => { S = fresh(); toast('Demo reset'); return true; },
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
    draw(DO[b.dataset.do](b.dataset.v)); });
  document.addEventListener('submit', e => { e.preventDefault(); const i = e.target.querySelector('input'), q = i.value.trim(); if (q) { i.value = ''; DO[e.target.dataset.form](q); draw(); } });
  document.addEventListener('input', e => { if (e.target.dataset.in === 'reasonText') { S.reasonText = e.target.value; save(); } });
  document.addEventListener('change', e => { const k = { lamount: 'amount', lrate: 'rate', lyears: 'years' }[e.target.dataset.in]; if (!k) return;
    const i = e.target, n = Math.min(+i.max, Math.max(+i.min, +i.value || +i.min)); S.lterms[k] = k === 'amount' ? n * 1e5 : k === 'years' ? Math.round(n) : n; draw(); });
  if (self.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', () => draw());
  addEventListener('hashchange', () => draw(true));
  addEventListener('resize', () => { document.body.dataset.view = view(); });
  // Owner on one tab, lender on another, same browser: they stay in step.
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) { load(e.newValue); draw(); } });

  const tip = $('tip');
  const show = e => { const d = e.target.closest && e.target.closest('[data-tip]'); tip.hidden = !d; if (!d) return; tip.textContent = d.dataset.tip; const r = d.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(8, r.top - tip.offsetHeight - 6) + 'px'; };
  document.addEventListener('mouseover', show); document.addEventListener('focusin', show); document.addEventListener('scroll', () => { tip.hidden = true; }, true);

  if (self.claude && claude.hot && claude.hot.ready) { claude.hot.snapshot(() => S); claude.hot.ready(d => { if (d && d.shared) S = { ...fresh(), ...d }; draw(true); }); }
  draw(true);
}
