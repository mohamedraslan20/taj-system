/* سيستم تاج جروب — الواجهة */
(() => {
'use strict';
const C = window.TAJ_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const N = v => Number(v) || 0;
const money = n => N(n).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ج';
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const tm = t => t ? new Date(t).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' }) : '';
const weekStart = (d = today()) => { const x = new Date(d + 'T12:00:00Z'); const back = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - back); return x.toISOString().slice(0, 10); };
const MT = { cash: 'نقدية', insta: 'إنستاباي', bank: 'تحويل بنكي', post: 'البريد', wallet: 'محفظة موبايل' };
const KIND = { c: 'عميل', s: 'مورد', b: 'عميل + مورد' }, KINDC = { c: 'c-new', s: 'c-acc', b: 'c-done' };
const PRN = { inv: 'تجهيز الفواتير', coll: 'التحصيل', pay: 'الدفع', buy: 'الشراء', sell: 'البيع', mkt: 'حسابات السوق', stC: 'كشف حساب العملاء', stS: 'كشف حساب الموردين' };
const PG = [['الشغل', ['inv']], ['الفلوس', ['coll', 'pay']], ['البيع والشراء', ['buy', 'sell']], ['الحسابات', ['mkt', 'stC', 'stS']]];
const HRN = { adv: 'سلفة', ded: 'خصم', abs: 'غياب' };
const CROWN = '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M6 40 2 10l16 12L32 4l14 18 16-12-4 30z" fill="currentColor"/><rect x="6" y="40" width="52" height="6" rx="2" fill="currentColor" opacity=".75"/></svg>';

function toast(m, bad) { const t = $('#toast'); t.textContent = m; t.classList.toggle('bad', !!bad); t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), bad ? 4000 : 2400); }
const errMsg = e => { const m = (e && (e.message || e.error_description)) || String(e); if (/Invalid login/i.test(m)) return 'اسم الدخول أو الباسورد غلط'; if (/row-level security/i.test(m)) return 'مش مسموح بالعملية دي'; if (/Failed to fetch|NetworkError/i.test(m)) return 'مفيش نت، جرب تاني'; if (/already registered/i.test(m)) return 'اسم الدخول ده مستخدم قبل كده'; if (/duplicate key/i.test(m)) return 'الاسم ده موجود قبل كده'; if (/Password should be/i.test(m)) return 'الباسورد لازم 6 حروف على الأقل'; return m; };
const fail = e => { console.error(e); toast(errMsg(e), true); };
async function q(p) { const { data, error } = await p; if (error) throw error; return data; }
const avatar = (p, z = 38) => p && p.photo ? `<img class="av" src="${esc(p.photo)}" alt="" style="width:${z}px;height:${z}px">` : `<span class="av" style="width:${z}px;height:${z}px;font-size:${Math.round(z / 2.4)}px">${esc(((p && p.name) || '?')[0])}</span>`;

/* ---------- الاتصال ---------- */
if (!C.SUPABASE_URL || C.SUPABASE_URL.startsWith('PUT_')) { document.getElementById('app').innerHTML = '<div class="auth"><div class="card"><h2>البرنامج لسه مش متوصل بالسيرفر</h2><p class="meta">افتح ملف config.js وحط فيه بيانات مشروع Supabase.</p></div></div>'; $('#splash').remove(); return; }
const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const emailOf = u => `${String(u).trim().toLowerCase()}@${C.EMAIL_DOMAIN || 'tajgroup.app'}`;

let ME = null, PEOPLE = {}, PARTIES = [], page = null, sub = {}, drawer = false, rtTimer = null, renderTok = 0, badges = {};
const can = k => ME && ME.active && (ME.role === 'admin' || !!(ME.perm || {})[k]);
const isAdmin = () => ME && ME.role === 'admin';
const pname = id => (PEOPLE[id] && PEOPLE[id].name) || '—';

/* ---------- البداية ---------- */
const splash = $('#splash'); const hideSplash = () => { splash.classList.add('hide'); setTimeout(() => splash.remove(), 600); };
splash.onclick = hideSplash; setTimeout(hideSplash, 2200);
window.addEventListener('online', () => renderShell()); window.addEventListener('offline', () => renderShell());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

boot();
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return showLogin();
  try {
    const p = await q(sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle());
    if (!p) { await sb.auth.signOut(); return showLogin('الحساب ده مش متفعل، كلم الإدارة'); }
    if (!p.active) { await sb.auth.signOut(); return showLogin('الحساب ده متوقف، كلم الإدارة'); }
    ME = p;
    await loadRefs();
    startRealtime();
    page = page || (isAdmin() ? 'home' : firstPage());
    renderShell();
  } catch (e) { fail(e); showLogin(); }
}
async function loadRefs() {
  const [pp, pa] = await Promise.all([q(sb.from('people').select('*')), q(sb.from('parties').select('id,name,kind,phone').order('name'))]);
  PEOPLE = Object.fromEntries(pp.map(x => [x.id, x])); PARTIES = pa;
}
async function showLogin(msg) {
  let setup = false;
  try { const { data } = await sb.rpc('needs_setup'); setup = !!data; } catch (e) {}
  $('#app').innerHTML = `<div class="auth"><form class="card" id="fLogin">
   <div class="brand"><span class="crown">${CROWN}</span>تاج جروب للاستيراد والتوزيع</div>
   <h1 style="margin-top:10px">${setup ? 'أول تشغيل: اعمل حساب الإدارة' : 'تسجيل الدخول'}</h1>
   ${setup ? '<p class="meta">الحساب ده هيبقى أدمن بصلاحيات كاملة. بعده تعمل حسابات الباقيين من جوه البرنامج.</p><label for="lName">اسمك</label><input id="lName" required value="محمد حسن">' : ''}
   <label for="lUser">اسم الدخول</label><input id="lUser" required dir="ltr" autocomplete="username" autocapitalize="none">
   <label for="lPass">الباسورد</label><input id="lPass" type="password" required dir="ltr" autocomplete="${setup ? 'new-password' : 'current-password'}">
   <div class="err" id="lErr">${esc(msg || '')}</div>
   <button class="btn full" id="lBtn">${setup ? 'اعمل الحساب وادخل' : 'دخول'}</button>
   <p class="meta" style="text-align:center;margin-top:14px">المحاسب: محمد حسن <span dir="ltr">01070162012</span></p></form></div>`;
  $('#fLogin').onsubmit = async e => {
    e.preventDefault(); const b = $('#lBtn'); b.disabled = true; $('#lErr').textContent = '';
    const user = $('#lUser').value.trim().toLowerCase(), pass = $('#lPass').value;
    try {
      if (!/^[a-z0-9._-]{2,30}$/.test(user)) throw new Error('اسم الدخول بالإنجليزي من غير مسافات');
      if (setup) {
        const r = await sb.auth.signUp({ email: emailOf(user), password: pass });
        if (r.error) throw r.error;
        if (!r.data.session) { const s = await sb.auth.signInWithPassword({ email: emailOf(user), password: pass }); if (s.error) throw new Error('فعّل الدخول من غير تأكيد إيميل في إعدادات Supabase'); }
        await q(sb.rpc('claim_first_admin', { p_name: $('#lName').value.trim(), p_username: user }));
      } else {
        const r = await sb.auth.signInWithPassword({ email: emailOf(user), password: pass }); if (r.error) throw r.error;
      }
      boot();
    } catch (er) { $('#lErr').textContent = errMsg(er); b.disabled = false; }
  };
}
function firstPage() { return can('inv') ? 'w_new' : (can('coll') || can('pay')) ? 'w_cash' : can('buy') ? 'w_buy' : can('sell') ? 'w_sell' : can('mkt') ? 'mkt' : 'me'; }

/* ---------- القوايم ---------- */
function menu() {
  if (isAdmin()) return [
    ['الرئيسية', [['home', 'الرئيسية'], ['a_review', 'مراجعة الشراء والبيع', badges.review], ['a_inv', 'فواتير التجهيز'], ['a_journal', 'اليومية والدرج'], ['a_cash', 'فلوس المسؤولين', badges.closings]]],
    ['الحسابات', [['a_parties', 'العملاء والموردين'], ['mkt', 'حسابات السوق'], ['st_c', 'كشف حساب عميل'], ['st_s', 'كشف حساب مورد']]],
    ['الإدارة', [['a_pay', 'المرتبات والسلف'], ['a_users', 'العمال والصلاحيات'], ['a_log', 'سجل التعديلات'], ['me', 'حسابي']]]];
  const w = [];
  if (can('inv')) w.push(['w_new', 'فواتير جديدة', badges.newInv], ['w_mine', 'فواتيري']);
  if (can('coll') || can('pay')) w.push(['w_cash', 'الفلوس']);
  if (can('buy')) w.push(['w_buy', 'شراء']); if (can('sell')) w.push(['w_sell', 'بيع']);
  const a = []; if (can('mkt')) a.push(['mkt', 'حسابات السوق']); if (can('stC')) a.push(['st_c', 'كشف حساب عميل']); if (can('stS')) a.push(['st_s', 'كشف حساب مورد']);
  return [['الشغل', w], ...(a.length ? [['الحسابات', a]] : []), ['', [['me', 'حسابي الشخصي']]]];
}
function tabsList() {
  if (isAdmin()) return [['home', 'الرئيسية'], ['a_review', 'المراجعة', badges.review], ['a_journal', 'اليومية'], ['a_parties', 'التجار']];
  return menu().flatMap(g => g[1]).filter(t => t[0] !== 'me').slice(0, 4);
}
function renderShell() {
  const items = menu().flatMap(g => g[1]); if (!items.find(i => i[0] === page)) page = items[0][0];
  const nav = menu().map(([g, l]) => l.length ? `${g ? `<div class="grp">${g}</div>` : ''}${l.map(([k, t, b]) => `<button data-go="${k}" class="${k === page ? 'on' : ''}"><span>${t}</span>${b ? `<span class="badge">${b}</span>` : ''}</button>`).join('')}` : '').join('');
  const side = `<aside class="side"><div class="me">${avatar(ME)}<div><b>${esc(ME.name)}</b><div class="meta">${esc(ME.role === 'admin' ? (ME.title || 'الإدارة') + ' · صلاحيات كاملة' : ME.title || 'عامل')}</div></div></div>
   <nav class="nav">${nav}<button data-out><span>تسجيل الخروج</span></button></nav>
   <div class="sfoot"><span class="crown" style="width:22px">${CROWN}</span><br><b style="color:var(--acc)">تاج جروب للاستيراد والتوزيع</b><br>الإدارة: هادي فراج · إبراهيم ناجح<br>المحاسب: محمد حسن <span dir="ltr">01070162012</span></div></aside>`;
  $('#app').innerHTML = `${navigator.onLine ? '' : '<div class="offline">مفيش نت دلوقتي، الأرقام اللي قدامك ممكن تكون قديمة</div>'}
  <div class="shell">${side}
   <header class="head"><button class="x" id="menuB" aria-label="القائمة" style="font-size:24px;color:var(--ink)">☰</button>${avatar(ME)}<div><b>أهلاً ${esc(ME.name)}</b><div class="meta">${today()}</div></div></header>
   <main class="main" id="main"></main>
   <nav class="tabs">${tabsList().map(([k, t, b]) => `<button data-go="${k}" class="${k === page ? 'on' : ''}">${t}${b ? `<span class="badge">${b}</span>` : ''}</button>`).join('')}</nav>
   <div class="drawer ${drawer ? 'open' : ''}" id="drawer">${side}</div></div>`;
  $$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  $$('[data-out]').forEach(b => b.onclick = async () => { await sb.auth.signOut(); location.reload(); });
  const mb = $('#menuB'); if (mb) mb.onclick = () => { drawer = true; $('#drawer').classList.add('open'); };
  $('#drawer').onclick = e => { if (e.target.id === 'drawer') { drawer = false; $('#drawer').classList.remove('open'); } };
  renderPage();
}
function go(p, s = {}) { page = p; sub = s; drawer = false; renderShell(); window.scrollTo(0, 0); }

async function renderPage() {
  const el = $('#main'); const tok = ++renderTok; const P = PAGES[page];
  if (!el.dataset.page || el.dataset.page !== page) el.innerHTML = '<div class="loading">ثانية واحدة…</div>';
  el.dataset.page = page;
  try { const html = await P.load(); if (tok !== renderTok) return; const keep = captureFocus(el); el.innerHTML = html; P.bind && P.bind(el); restoreFocus(el, keep); }
  catch (e) { if (tok === renderTok) { el.innerHTML = `<div class="empty">حصلت مشكلة: ${esc(errMsg(e))}<br><button class="btn sm ghost" id="retry" style="margin-top:10px">جرب تاني</button></div>`; $('#retry').onclick = renderPage; } }
  refreshBadges();
}
function captureFocus(el) { const a = document.activeElement; if (!a || !el.contains(a) || !a.id) return null; return { id: a.id, v: a.value, s: a.selectionStart }; }
function restoreFocus(el, k) { if (!k) return; const n = el.querySelector('#' + CSS.escape(k.id)); if (n) { n.focus(); try { if (k.s != null) n.setSelectionRange(k.s, k.s); } catch (e) {} } }
async function refreshBadges() {
  try {
    const old = JSON.stringify(badges);
    if (isAdmin()) {
      const [r, c] = await Promise.all([sb.from('trade_docs').select('id', { count: 'exact', head: true }).eq('status', 'wait'), sb.from('closings').select('worker_id', { count: 'exact', head: true }).eq('day', today()).eq('ok', false)]);
      badges = { review: r.count || 0, closings: c.count || 0 };
    } else if (can('inv')) { const r = await sb.from('invoices').select('id', { count: 'exact', head: true }).eq('status', 'new'); badges = { newInv: r.count || 0 }; }
    if (JSON.stringify(badges) !== old) { $$('.nav,.tabs').forEach(() => {}); const keep = page; const navs = $$('[data-go]'); navs.forEach(b => { const it = menu().flatMap(g => g[1]).concat(tabsList()).find(i => i[0] === b.dataset.go); if (!it) return; let bd = b.querySelector('.badge'); if (it[2]) { if (!bd) { bd = document.createElement('span'); bd.className = 'badge'; b.appendChild(bd); } bd.textContent = it[2]; } else if (bd) bd.remove(); }); page = keep; }
  } catch (e) {}
}
function startRealtime() {
  const ch = sb.channel('taj');
  ['invoices', 'invoice_items', 'cash_tx', 'closings', 'trade_docs', 'ledger', 'manual_journal', 'drawer_days', 'hr', 'parties', 'profiles', 'audit_log', 'worker_openings']
    .forEach(t => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, onChange));
  ch.subscribe();
}
function onChange(ev) {
  if (ev.table === 'profiles' && ev.new && ev.new.id === ME.id) { clearTimeout(rtTimer); rtTimer = setTimeout(boot, 300); return; }
  if (ev.table === 'parties' || ev.table === 'profiles') loadRefs().catch(() => {});
  const a = document.activeElement; const typing = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.closest('form');
  clearTimeout(rtTimer); rtTimer = setTimeout(() => { if (typing && document.activeElement === a) { refreshBadges(); return; } renderPage(); }, 400);
}
async function act(fn, ok) { try { await fn(); if (ok) toast(ok); await renderPage(); } catch (e) { fail(e); } }
const partyOpts = (L = PARTIES) => L.map(p => `<option value="${esc(p.name)}">`).join('');
const partyByName = n => PARTIES.find(p => p.name === String(n || '').trim());

/* =================== صفحات العامل =================== */
const PAGES = {};
const invCard = (i, items, extra = '') => { const d = items.filter(x => x.done).length, p = items.length ? Math.round(d / items.length * 100) : 0; const st = { new: ['c-new', 'جديدة'], acc: ['c-acc', 'بتتجهز'], done: ['c-done', 'خلصت'] }[i.status];
  return `<div class="card"><div class="row wrap"><h3>فاتورة #${i.no}</h3><span class="chip ${st[0]}">${st[1]}</span><span class="meta" style="margin-inline-start:auto">${tm(i.created_at)}</span></div>
  <div class="meta">${esc(i.trader)} · ${items.length} صنف${i.to_worker ? ' · مبعوتة لـ ' + esc(pname(i.to_worker)) : ''}</div>
  ${i.accepted_by ? `<div class="meta">المسؤول: <b style="color:var(--ink)">${esc(pname(i.accepted_by))}</b> · مخلص ${p}%</div><div class="prog ${p === 100 ? 'full' : ''}"><i style="width:${p}%"></i></div>` : ''}${extra}</div>`; };
async function invWithItems(qr) { const inv = await q(qr); if (!inv.length) return []; const it = await q(sb.from('invoice_items').select('*').in('invoice_id', inv.map(i => i.id)).order('pos')); return inv.map(i => ({ i, items: it.filter(x => x.invoice_id === i.id) })); }

PAGES.w_new = {
  async load() { const L = await invWithItems(sb.from('invoices').select('*').eq('status', 'new').order('created_at'));
    return `<h2>فواتير جديدة</h2>${L.map(({ i, items }) => invCard(i, items, `<div style="margin:8px 0">${items.map(x => `<div class="meta">• ${esc(x.name)} — ${esc(x.qty)}</div>`).join('')}</div><button class="btn full" data-acc="${i.id}">قبول الفاتورة وأنا هجهزها</button>`)).join('') || '<div class="empty">مفيش فواتير جديدة دلوقتي 👌</div>'}`; },
  bind(el) { $$('[data-acc]', el).forEach(b => b.onclick = () => act(async () => { b.disabled = true; await q(sb.rpc('accept_invoice', { p_id: +b.dataset.acc })); page = 'w_mine'; renderShell(); }, 'الفاتورة بقت مسؤوليتك')); }
};
PAGES.w_mine = {
  async load() { const L = await invWithItems(sb.from('invoices').select('*').eq('accepted_by', ME.id).or(`status.eq.acc,day.eq.${today()}`).order('created_at', { ascending: false }));
    return `<h2>فواتيري</h2>${L.map(({ i, items }) => { const p = items.length ? items.filter(x => x.done).length / items.length : 0;
      return invCard(i, items, `${items.map(x => `<label class="item ${x.done ? 'done' : ''}"><input type="checkbox" data-it="${x.id}" ${x.done ? 'checked' : ''} ${i.status !== 'acc' ? 'disabled' : ''}><span class="nm">${esc(x.name)}</span><em class="meta">${esc(x.qty)}</em></label>`).join('')}
       ${i.status === 'acc' ? `<button class="btn alt full" style="margin-top:8px" data-fin="${i.id}" ${p < 1 ? 'disabled' : ''}>${p < 1 ? 'علّم على كل الأصناف الأول' : 'تم التجهيز ✓'}</button>` : ''}`); }).join('') || '<div class="empty">مفيش فواتير معاك</div>'}`; },
  bind(el) { $$('[data-it]', el).forEach(c => c.onchange = () => act(() => q(sb.rpc('toggle_item', { p_item: +c.dataset.it, p_done: c.checked })))); $$('[data-fin]', el).forEach(b => b.onclick = () => act(() => q(sb.rpc('finish_invoice', { p_id: +b.dataset.fin })), 'الفاتورة خلصت 👏')); }
};

let txType = 'in', txM = 'cash';
PAGES.w_cash = {
  async load() {
    const d = today(); if (!can(txType === 'out' ? 'pay' : 'coll')) txType = can('coll') ? 'in' : 'out';
    const [L, op, cl] = await Promise.all([q(sb.from('cash_tx').select('*').eq('worker_id', ME.id).eq('day', d).order('created_at')), q(sb.from('worker_openings').select('amount').eq('worker_id', ME.id).eq('day', d).maybeSingle()), q(sb.from('closings').select('*').eq('worker_id', ME.id).eq('day', d).maybeSingle())]);
    const sum = (t, m) => L.filter(x => x.type === t && (!m || x.method === m)).reduce((a, x) => a + N(x.amount), 0);
    const bal = N(op && op.amount) + sum('in', 'cash') - sum('out', 'cash');
    return `<h2>الفلوس · ${d}</h2><div class="tiles"><div class="tile t-in"><span>تحصيل</span><b>${money(sum('in'))}</b></div><div class="tile t-out"><span>دفع</span><b>${money(sum('out'))}</b></div><div class="tile t-bal"><span>معاه نقدية</span><b>${money(bal)}</b></div></div>
    ${cl ? '' : `<form class="card" id="fT">
      <div class="seg">${can('coll') ? `<button type="button" class="btn sm ${txType === 'in' ? '' : 'ghost'}" data-ty="in">تحصيل من تاجر</button>` : ''}${can('pay') ? `<button type="button" class="btn sm ${txType === 'out' ? '' : 'ghost'}" data-ty="out">دفع لتاجر</button>` : ''}</div>
      <label>الطريقة</label><div class="chips">${Object.entries(MT).map(([k, v]) => `<button type="button" class="${txM === k ? 'on' : ''}" data-m="${k}">${v}</button>`).join('')}</div>
      <label for="tt">التاجر</label><input id="tt" list="plist" autocomplete="off" placeholder="اختار من القايمة" required><datalist id="plist">${partyOpts()}</datalist><div id="tBal" class="tbal hidden"></div>
      <label for="ta">المبلغ</label><input id="ta" type="number" min="0.01" step="any" inputmode="decimal" required>
      <label for="tn">ملاحظة (اختياري)</label><input id="tn" placeholder="رقم فاتورة مثلاً">
      <button class="btn full" style="margin-top:10px" id="tSave">سجّل ${txType === 'in' ? 'التحصيل' : 'الدفع'}</button></form>`}
    <div class="card"><h3>حركات النهارده</h3>${L.map(t => `<div class="item"><span><b>${esc(t.trader)}</b><div class="meta">${tm(t.created_at)} · ${MT[t.method]} ${esc(t.note)}</div></span><em class="${t.type}">${t.type === 'in' ? '+' : '−'}${money(t.amount)}</em></div>`).join('') || '<div class="empty">مفيش حركات</div>'}</div>
    <div class="card"><h3>تقفيل اليومية</h3>${cl ? `<p class="meta">قفلت الساعة ${tm(cl.created_at)} وكتبت إن معاك ${money(cl.declared)}. ${cl.ok ? '<b class="in">الإدارة اعتمدتها ✓</b>' : 'مستني اعتماد الإدارة'}</p>` :
      `<label for="dc">اكتب النقدية اللي معاك في إيدك دلوقتي</label><input id="dc" type="number" step="any" inputmode="decimal"><button class="btn full" id="doClose" style="margin-top:10px">قفل اليومية</button><p class="meta">بعد القفل مش هتقدر تسجل حركات النهارده.</p>`}</div>`;
  },
  bind(el) {
    $$('[data-ty]', el).forEach(b => b.onclick = () => { txType = b.dataset.ty; renderPage(); });
    $$('[data-m]', el).forEach(b => b.onclick = () => { txM = b.dataset.m; $$('[data-m]', el).forEach(x => x.classList.toggle('on', x === b)); });
    const tt = $('#tt', el); if (tt) { let h; tt.oninput = () => { clearTimeout(h); h = setTimeout(async () => { const p = partyByName(tt.value), box = $('#tBal', el); if (!tt.value.trim()) return box.classList.add('hidden'); box.classList.remove('hidden');
      if (!p) return box.textContent = 'تاجر مش في القايمة. هيتسجل بالاسم، والإدارة تربطه بحسابه.';
      try { const [a] = await q(sb.rpc('party_balances', { p_id: p.id })); box.innerHTML = `${a.kind !== 's' ? `<div>كعميل: <b>${balTxt(a.cb, 'c')}</b></div>` : ''}${a.kind !== 'c' ? `<div>كمورد: <b>${balTxt(a.sb, 's')}</b></div>` : ''}${a.kind === 'b' ? `<div>الصافي: <b>${netTxt(a.net)}</b></div>` : ''}`; } catch (e) { box.textContent = ''; } }, 250); }; }
    const f = $('#fT', el); if (f) f.onsubmit = e => { e.preventDefault(); const p = partyByName(tt.value), amt = N($('#ta', el).value); if (!(amt > 0)) return toast('اكتب المبلغ', true);
      $('#tSave', el).disabled = true; act(() => q(sb.from('cash_tx').insert({ worker_id: ME.id, type: txType, method: txM, party_id: p ? p.id : null, trader: tt.value.trim(), amount: amt, note: $('#tn', el).value.trim() })), (txType === 'in' ? 'التحصيل' : 'الدفع') + ' اتسجل ✓'); };
    const dc = $('#doClose', el); if (dc) dc.onclick = () => { const v = $('#dc', el).value; if (v === '') return toast('اكتب المبلغ الأول', true); act(() => q(sb.from('closings').insert({ worker_id: ME.id, declared: N(v) })), 'اليومية اتقفلت واتبعتت للإدارة'); };
  }
};
const balTxt = (v, side) => N(v) === 0 ? 'خالص' : (N(v) > 0) === (side === 'c') ? `عليه ${money(Math.abs(v))}` : `ليه ${money(Math.abs(v))}`;
const netTxt = n => N(n) > 0 ? `عليه ${money(n)}` : N(n) < 0 ? `ليه ${money(-n)}` : 'خالص';

const drafts = { buy: { trader: '', items: [{}] }, sell: { trader: '', items: [{}] } };
const cartT = r => N(r.per_carton) * N(r.unit_price), lineT = r => N(r.cartons) * cartT(r);
function tradePage(dir) { return {
  async load() {
    const D = drafts[dir], SL = dir === 'sell';
    const docs = await q(sb.from('trade_docs').select('*').eq('by_worker', ME.id).eq('dir', dir).order('created_at', { ascending: false }).limit(30));
    const tot = docs.length ? await q(sb.from('trade_totals').select('*').in('id', docs.map(d => d.id))) : [];
    const T = id => (tot.find(t => t.id === id) || {}).total;
    const st = { wait: ['c-new', 'مستنية مراجعة'], ok: ['c-done', 'اتقبلت'], no: ['c-bad', 'اترفضت'] };
    return `<form class="card" id="fB" novalidate><h2>${SL ? 'فاتورة بيع جديدة' : 'فاتورة مشتريات جديدة'}</h2>
     <label for="bt">${SL ? 'بعت لمين؟' : 'اشتريت من مين؟'}</label><input id="bt" value="${esc(D.trader)}" list="plist" autocomplete="off" placeholder="اختار من القايمة"><datalist id="plist">${partyOpts()}</datalist>
     ${D.items.map((r, k) => `<div class="brow"><div class="row"><b style="font-size:14px">صنف ${k + 1}</b>${D.items.length > 1 ? `<button type="button" class="x" data-del="${k}" style="margin-inline-start:auto" aria-label="حذف">×</button>` : ''}</div>
      <input id="bn${k}" data-k="${k}" data-f="name" value="${esc(r.name || '')}" placeholder="اسم الصنف" aria-label="اسم الصنف">
      <div class="tri" style="margin-top:6px"><label>عدد الكراتين<input id="bc${k}" data-k="${k}" data-f="cartons" type="number" min="0" step="any" inputmode="decimal" value="${esc(r.cartons || '')}"></label>
       <label>عبوة في الكرتونة<input id="bp${k}" data-k="${k}" data-f="per_carton" type="number" min="0" step="any" inputmode="decimal" value="${esc(r.per_carton || '')}"></label>
       <label>سعر العبوة<input id="bu${k}" data-k="${k}" data-f="unit_price" type="number" min="0" step="any" inputmode="decimal" value="${esc(r.unit_price || '')}"></label></div>
      <div class="meta" style="margin-top:4px">سعر الكرتونة: <b id="ct${k}">${money(cartT(r))}</b> · الإجمالي: <b id="lt${k}">${money(lineT(r))}</b></div></div>`).join('')}
     <button type="button" class="btn ghost sm full" id="bAdd" style="margin-top:8px">+ صنف</button>
     <div class="grand"><span>إجمالي الفاتورة</span><b id="gt">${money(D.items.reduce((a, r) => a + lineT(r), 0))}</b></div>
     <div class="err" id="bErr"></div><button class="btn full" id="bSend">ابعت الفاتورة للمراجعة</button></form>
     <div class="card"><h3>${SL ? 'مبيعاتي' : 'مشترياتي'}</h3>${docs.map(d => `<div class="item"><span><b>#${d.no} · ${esc(d.trader)}</b><div class="meta">${d.day} · ${money(T(d.id))}${d.status === 'no' && d.reason ? ' · سبب الرفض: ' + esc(d.reason) : ''}</div></span><em><span class="chip ${st[d.status][0]}">${st[d.status][1]}</span></em></div>`).join('') || '<div class="empty">مفيش فواتير</div>'}</div>`;
  },
  bind(el) {
    const D = drafts[dir]; const upd = () => { D.items.forEach((r, k) => { const a = $('#ct' + k, el), b = $('#lt' + k, el); if (a) a.textContent = money(cartT(r)); if (b) b.textContent = money(lineT(r)); }); $('#gt', el).textContent = money(D.items.reduce((a, r) => a + lineT(r), 0)); };
    $('#bt', el).oninput = e => { D.trader = e.target.value; e.target.classList.remove('bad'); };
    $$('[data-f]', el).forEach(i => i.oninput = () => { D.items[i.dataset.k][i.dataset.f] = i.value; i.classList.remove('bad'); upd(); });
    $$('[data-del]', el).forEach(b => b.onclick = () => { D.items.splice(+b.dataset.del, 1); renderPage(); });
    $('#bAdd', el).onclick = () => { D.items.push({}); renderPage(); };
    $('#fB', el).onsubmit = e => { e.preventDefault(); let miss = 0; if (!D.trader.trim()) { $('#bt', el).classList.add('bad'); miss++; }
      $$('[data-f]', el).forEach(i => { const v = i.value.trim(); if (!v || (i.dataset.f !== 'name' && !(N(v) > 0))) { i.classList.add('bad'); miss++; } });
      if (miss) { $('#bErr', el).textContent = `الفاتورة متبعتتش: فيه ${miss} خانة ناقصة أو غلط (بالأحمر).`; return; }
      $('#bSend', el).disabled = true; const p = partyByName(D.trader);
      act(async () => { const no = await q(sb.rpc('submit_trade', { p_dir: dir, p_party: p ? p.id : null, p_trader: D.trader.trim(), p_items: D.items.map(r => ({ name: r.name.trim(), cartons: N(r.cartons), per_carton: N(r.per_carton), unit_price: N(r.unit_price) })) })); drafts[dir] = { trader: '', items: [{}] }; }, 'الفاتورة اتبعتت للإدارة تراجعها'); };
  } }; }
PAGES.w_buy = tradePage('buy'); PAGES.w_sell = tradePage('sell');

PAGES.mkt = {
  async load() { const A = await q(sb.rpc('party_balances')); const owe = A.filter(a => N(a.net) > 0).sort((a, b) => b.net - a.net), due = A.filter(a => N(a.net) < 0).sort((a, b) => a.net - b.net);
    const sum = L => L.reduce((a, x) => a + Math.abs(N(x.net)), 0);
    const list = (L, c) => L.map(x => `<div class="item click" data-p="${x.id}" data-k="${x.kind}"><span><b>${esc(x.name)}</b><div class="meta">${KIND[x.kind]}</div></span><em class="${c}" style="font-weight:700">${money(Math.abs(x.net))}</em></div>`).join('') || '<div class="empty">مفيش</div>';
    return `<h2>حسابات السوق</h2><div class="tiles"><div class="tile t-in"><span>لينا عند السوق</span><b>${money(sum(owe))}</b></div><div class="tile t-out"><span>علينا للسوق</span><b>${money(sum(due))}</b></div></div>
     <div class="card"><h3 class="in">عليهم فلوس لينا (${owe.length})</h3>${list(owe, 'in')}</div><div class="card"><h3 class="out">ليهم فلوس عندنا (${due.length})</h3>${list(due, 'out')}</div>
     <p class="meta">ده الصافي لكل تاجر بعد حساب العميل والمورد. دوس على أي اسم يفتح كشف حسابه.</p>`; },
  bind(el) { $$('[data-p]', el).forEach(r => r.onclick = () => { const s = r.dataset.k === 's' ? 's' : 'c'; const pg = s === 's' ? 'st_s' : 'st_c'; if (!can(s === 's' ? 'stS' : 'stC')) return toast('مش معاك صلاحية كشف الحساب', true); go(pg, { pid: +r.dataset.p }); }); }
};

/* ---------- كشف الحساب ---------- */
const SIDE = { c: { t: 'كشف حساب عميل', g: 'بضاعة اخدها', m: 'فلوس دفعها', b: 'عليه لينا' }, s: { t: 'كشف حساب مورد', g: 'بضاعة اخدناها', m: 'فلوس دفعناها', b: 'ليه عندنا' } };
async function statement(pid, side) {
  const [[a], rows] = await Promise.all([q(sb.rpc('party_balances', { p_id: pid })), q(sb.rpc('party_statement', { p_id: pid, p_side: side }))]);
  let bal = N(side === 'c' ? a.open_c : a.open_s); const R = [{ day: '—', descr: 'رصيد أول المدة (قبل البرنامج)', goods: 0, money: 0, bal, open: true }];
  rows.forEach(r => { bal += N(r.goods) - N(r.money); R.push({ ...r, bal }); });
  return { a, R, g: R.reduce((x, r) => x + N(r.goods), 0), m: R.reduce((x, r) => x + N(r.money), 0), bal };
}
function stmtHTML(S, side) { const T = SIDE[side];
  return `<div class="card"><div class="brand" style="font-size:13px">تاج جروب للاستيراد والتوزيع</div><div class="row wrap"><h3>${T.t}: ${esc(S.a.name)}</h3><span class="meta" style="margin-inline-start:auto">${today()}</span></div>
  <div class="scroll" style="margin-top:8px"><table class="stack"><thead><tr><th>التاريخ</th><th>البيان</th><th class="n">${T.g}</th><th class="n">${T.m}</th><th class="n">الرصيد</th></tr></thead><tbody>
  ${S.R.map(r => `<tr class="${r.open ? 'carry' : ''}"><td>${esc(r.day)}</td><td>${esc(r.descr)}${r.src ? ` <span class="meta">· ${esc(r.src)}</span>` : ''}</td><td class="n">${N(r.goods) ? money(r.goods) : ''}</td><td class="n in">${N(r.money) ? money(r.money) : ''}</td><td class="n"><b>${money(r.bal)}</b></td></tr>`).join('')}
  <tr><td colspan="2"><b>الإجمالي</b></td><td class="n"><b>${money(S.g)}</b></td><td class="n"><b>${money(S.m)}</b></td><td class="n"><b>${money(S.bal)}</b></td></tr></tbody></table></div>
  <div class="grand"><span>${T.b}</span><b>${balTxt(S.bal, side)}</b></div>
  ${S.a.kind === 'b' ? `<p class="meta">ملحوظة: ${esc(S.a.name)} عميل ومورد في نفس الوقت. الصافي بعد الحسابين: <b style="color:var(--ink)">${netTxt(S.a.net)}</b></p>` : ''}
  <button class="btn alt full" style="margin-top:10px" data-pdf="${side}">⬇️ نزّل الكشف PDF</button></div>`; }
function stPage(side) { return {
  async load() { const L = PARTIES.filter(p => side === 'c' ? p.kind !== 's' : p.kind !== 'c'); if (!L.find(p => p.id === sub.pid)) sub.pid = L[0] && L[0].id;
    if (!sub.pid) return `<h2>${SIDE[side].t}</h2><div class="empty">مفيش أسماء</div>`;
    const S = await statement(sub.pid, side); this._S = S;
    return `<h2>${SIDE[side].t}</h2><label for="stSel">اختار ${side === 'c' ? 'العميل' : 'المورد'}</label><select id="stSel">${L.map(p => `<option value="${p.id}" ${p.id === sub.pid ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select><div style="height:10px"></div>${stmtHTML(S, side)}`; },
  bind(el) { $('#stSel', el) && ($('#stSel', el).onchange = e => { sub.pid = +e.target.value; renderPage(); }); const b = $('[data-pdf]', el); if (b) b.onclick = () => makePDF(this._S, side); } }; }
PAGES.st_c = stPage('c'); PAGES.st_s = stPage('s');

async function makePDF(S, side) {
  if (!window.jspdf) return toast('مكتبة الـ PDF لسه بتحمّل، جرب كمان ثانية', true);
  const T = SIDE[side], Wd = 1240, Hd = 1754, M = 80, RH = 50, F = '"Segoe UI", Tahoma, Arial, sans-serif';
  const cols = [{ w: 150 }, { w: 0 }, { w: 180 }, { w: 180 }, { w: 200 }]; cols[1].w = Wd - 2 * M - cols.reduce((a, c) => a + c.w, 0);
  const per = Math.floor((Hd - 360 - 330) / RH), pages = []; for (let i = 0; i < S.R.length; i += per) pages.push(S.R.slice(i, i + per));
  const pdf = new jspdf.jsPDF({ unit: 'pt', format: 'a4' });
  pages.forEach((rows, pi) => { const c = document.createElement('canvas'); c.width = Wd; c.height = Hd; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, Wd, Hd); x.direction = 'rtl'; x.textBaseline = 'middle';
    const txt = (t, xr, y, sz, wt, col, al) => { x.font = `${wt || 400} ${sz}px ${F}`; x.fillStyle = col || '#16181b'; x.textAlign = al || 'right'; x.fillText(t, xr, y); };
    x.fillStyle = '#c9772e'; x.fillRect(0, 0, Wd, 18);
    txt('تاج جروب للاستيراد والتوزيع', Wd - M, 72, 30, 800, '#c9772e'); txt('التاريخ: ' + today() + (pages.length > 1 ? `  ·  صفحة ${pi + 1} من ${pages.length}` : ''), M, 72, 20, 400, '#6b6f76', 'left');
    x.fillStyle = '#e4e0d8'; x.fillRect(M, 100, Wd - 2 * M, 2); txt(T.t, Wd - M, 160, 44, 800); txt(S.a.name, Wd - M, 225, 32, 700, '#0f6e6e');
    let y = 290; x.fillStyle = '#16181b'; x.fillRect(M, y, Wd - 2 * M, RH); let xr = Wd - M;
    ['التاريخ', 'البيان', T.g, T.m, 'الرصيد'].forEach((h, i) => { txt(h, xr - 12, y + RH / 2, 21, 700, '#fff'); xr -= cols[i].w; }); y += RH;
    rows.forEach((r, ri) => { if (r.open || ri % 2) { x.fillStyle = r.open ? '#fbf3ea' : '#f6f4f0'; x.fillRect(M, y, Wd - 2 * M, RH); }
      let xr = Wd - M; [String(r.day), r.descr + (r.src ? ' · ' + r.src : ''), N(r.goods) ? money(r.goods) : '', N(r.money) ? money(r.money) : '', money(r.bal)].forEach((t, i) => { x.font = `${i === 4 ? 700 : 400} 20px ${F}`; while (t && x.measureText(t).width > cols[i].w - 24) t = t.slice(0, -2) + '…'; txt(t, xr - 12, y + RH / 2, 20, i === 4 ? 700 : 400, i === 3 ? '#1f7a3d' : '#16181b'); xr -= cols[i].w; });
      x.strokeStyle = '#e4e0d8'; x.beginPath(); x.moveTo(M, y + RH); x.lineTo(Wd - M, y + RH); x.stroke(); y += RH; });
    if (pi === pages.length - 1) { y += 10; x.fillStyle = '#f6f4f0'; x.fillRect(M, y, Wd - 2 * M, RH); let xr = Wd - M; ['', 'الإجمالي', money(S.g), money(S.m), money(S.bal)].forEach((t, i) => { txt(t, xr - 12, y + RH / 2, 21, 800); xr -= cols[i].w; });
      y += RH + 30; x.fillStyle = '#16181b'; x.fillRect(M, y, Wd - 2 * M, 90); txt(T.b, Wd - M - 24, y + 45, 28, 700, '#fff'); txt(balTxt(S.bal, side), M + 24, y + 45, 36, 800, '#fff', 'left');
      if (S.a.kind === 'b') txt('الصافي بعد حساب العميل والمورد: ' + netTxt(S.a.net), Wd - M, y + 140, 22, 600, '#0f6e6e');
      txt('لو فيه أي اختلاف في الأرقام برجاء التواصل مع الحسابات.', Wd - M, Hd - 190, 18, 400, '#6b6f76'); }
    x.fillStyle = '#16181b'; x.fillRect(0, Hd - 150, Wd, 150); txt('تاج جروب للاستيراد والتوزيع', Wd - M, Hd - 112, 24, 800, '#c9772e');
    txt('الإدارة: هادي فراج 01090919115   ·   إبراهيم ناجح 01003771726', Wd - M, Hd - 72, 19, 400, '#f6f4f0'); txt('المحاسب: محمد حسن 01070162012', Wd - M, Hd - 36, 19, 400, '#f6f4f0'); txt('© جميع الحقوق محفوظة', M, Hd - 36, 16, 400, '#9aa0a8', 'left');
    if (pi) pdf.addPage(); pdf.addImage(c.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, 595.28, 841.89); });
  const name = `${T.t} - ${S.a.name} - ${today()}.pdf`, blob = pdf.output('blob');
  try { const file = new File([blob], name, { type: 'application/pdf' }); if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast('الكشف اتنزل ✓');
}

/* ---------- حسابي ---------- */
PAGES.me = {
  async load() { const ws = weekStart(); const H = await q(sb.from('hr').select('*').eq('worker_id', ME.id).eq('week', ws).order('created_at'));
    const sal = N(ME.salary), daily = sal / 6, s = t => H.filter(h => h.type === t).reduce((a, h) => a + N(h.val), 0), absAmt = s('abs') * daily, net = sal - absAmt - s('adv') - s('ded');
    return `<div class="card" style="text-align:center">${avatar(ME, 96)}<h2 style="margin:8px 0 0">${esc(ME.name)}</h2><div class="meta" dir="ltr">@${esc(ME.username)}</div>
     <label class="btn ghost sm" style="display:inline-flex;margin-top:8px;color:var(--ink)">غيّر الصورة<input type="file" accept="image/*" id="ph" hidden></label></div>
     ${N(ME.salary) || ME.role === 'worker' ? `<div class="card"><h3>حسابي الأسبوع ده</h3><div class="meta">من ${ws} · الحد إجازة</div><table style="margin-top:8px"><tbody>
      <tr><td>المرتب الأسبوعي</td><td class="n">${money(sal)}</td></tr><tr><td>اليومية (÷ 6 أيام)</td><td class="n">${money(daily)}</td></tr>
      <tr><td>غياب ${s('abs')} يوم</td><td class="n out">${absAmt ? '−' + money(absAmt) : money(0)}</td></tr><tr><td>سلف</td><td class="n out">${s('adv') ? '−' + money(s('adv')) : money(0)}</td></tr><tr><td>خصومات</td><td class="n out">${s('ded') ? '−' + money(s('ded')) : money(0)}</td></tr></tbody></table>
      <div class="grand"><span>ليك مستحقات</span><b>${money(net)}</b></div>
      ${H.length ? `<div style="margin-top:10px">${H.map(h => `<div class="item"><span>${HRN[h.type]}<div class="meta">${h.day} ${esc(h.note)}</div></span><em class="out">${h.type === 'abs' ? h.val + ' يوم' : '−' + money(h.val)}</em></div>`).join('')}</div>` : ''}</div>` : ''}
     <form class="card" id="fPw"><h3>تغيير الباسورد</h3><label for="np">الباسورد الجديد</label><input id="np" type="password" dir="ltr" minlength="6" autocomplete="new-password"><button class="btn sm" style="margin-top:10px">غيّر</button></form>`; },
  bind(el) {
    $('#ph', el).onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'), z = 160, m = Math.min(img.width, img.height); c.width = c.height = z; c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, z, z); const d = c.toDataURL('image/jpeg', .8);
      act(async () => { await q(sb.rpc('set_my_photo', { p_photo: d })); ME.photo = d; renderShell(); }, 'الصورة اتغيرت'); }; img.src = r.result; }; r.readAsDataURL(f); };
    $('#fPw', el).onsubmit = async e => { e.preventDefault(); const v = $('#np', el).value; if (v.length < 6) return toast('الباسورد لازم 6 حروف على الأقل', true); const { error } = await sb.auth.updateUser({ password: v }); error ? fail(error) : (toast('الباسورد اتغير ✓'), $('#np', el).value = ''); };
  }
};

/* =================== صفحات الإدارة =================== */
async function journalData(d) {
  const [tx, lg, mj, hr, dd] = await Promise.all([
    q(sb.from('cash_tx').select('*').eq('day', d)), q(sb.from('ledger').select('*').eq('day', d).in('t', ['coll', 'pay'])),
    q(sb.from('manual_journal').select('*').eq('day', d)), q(sb.from('hr').select('*').eq('day', d).eq('type', 'adv')), q(sb.from('drawer_days').select('*').eq('day', d).maybeSingle())]);
  let D = dd; if (!D) { const prev = await q(sb.from('drawer_days').select('*').lt('day', d).eq('closed', true).order('day', { ascending: false }).limit(1)); D = { day: d, carry: prev[0] ? N(prev[0].counted) : 0, closed: false, virgin: true }; }
  const pn = id => (PARTIES.find(p => p.id === id) || {}).name || '—';
  const R = [
    ...tx.map(t => ({ dir: t.type, m: t.method, amt: N(t.amount), at: t.created_at, desc: `${t.type === 'in' ? 'تحصيل من' : 'دفع لـ'} ${t.trader} · ${pname(t.worker_id)}${t.method === 'cash' ? '' : ' · على حساب ' + pname(t.worker_id)}${t.note ? ' · ' + t.note : ''}` })),
    ...lg.map(l => ({ dir: l.t === 'coll' ? 'in' : 'out', m: l.method, amt: N(l.amount), at: l.created_at, desc: `${l.t === 'coll' ? 'تحصيل من' : 'دفع لـ'} ${pn(l.party_id)} · الإدارة${l.note ? ' · ' + l.note : ''}` })),
    ...hr.map(h => ({ dir: 'out', m: 'cash', amt: N(h.val), at: h.created_at, desc: `سلفة لـ ${pname(h.worker_id)}${h.note ? ' · ' + h.note : ''}` })),
    ...mj.map(x => ({ dir: x.dir, m: x.method, amt: N(x.amount), at: x.created_at, desc: x.descr, mid: x.id }))].sort((a, b) => String(a.at).localeCompare(String(b.at)));
  return { R, D };
}
PAGES.home = {
  async load() { const d = today();
    const [{ R, D }, A, rv, cl] = await Promise.all([journalData(d), q(sb.rpc('party_balances')), sb.from('trade_docs').select('id', { count: 'exact', head: true }).eq('status', 'wait'), sb.from('closings').select('worker_id', { count: 'exact', head: true }).eq('day', d).eq('ok', false)]);
    const ci = R.filter(r => r.m === 'cash' && r.dir === 'in').reduce((a, r) => a + r.amt, 0), co = R.filter(r => r.m === 'cash' && r.dir === 'out').reduce((a, r) => a + r.amt, 0);
    const owe = A.filter(a => N(a.net) > 0).reduce((s, a) => s + N(a.net), 0), due = -A.filter(a => N(a.net) < 0).reduce((s, a) => s + N(a.net), 0);
    const qa = (k, t, n) => `<button class="qa" data-go="${k}"><span>${t}</span>${n ? `<span class="badge">${n}</span>` : ''}</button>`;
    return `<h2>أهلاً ${esc(ME.name)}</h2><div class="tiles"><div class="tile t-bal"><span>المفروض في الدرج</span><b>${money(N(D.carry) + ci - co)}</b></div><div class="tile"><span>مستنية مراجعتك</span><b>${(rv.count || 0) + (cl.count || 0)}</b></div>
     <div class="tile t-in"><span>لينا عند السوق</span><b>${money(owe)}</b></div><div class="tile t-out"><span>علينا للسوق</span><b>${money(due)}</b></div></div>
     ${qa('a_review', 'مراجعة الشراء والبيع', rv.count)}${qa('a_cash', 'تقفيلات المسؤولين', cl.count)}${qa('a_inv', 'فواتير التجهيز')}${qa('a_journal', 'اليومية والدرج')}${qa('a_parties', 'العملاء والموردين')}${qa('a_pay', 'المرتبات والسلف')}${qa('a_users', 'العمال والصلاحيات')}${qa('a_log', 'سجل التعديلات')}`; },
  bind(el) { $$('[data-go]', el).forEach(b => b.onclick = () => go(b.dataset.go)); }
};

let invDraft = { trader: '', to: '', items: [{ name: '', qty: '' }] };
PAGES.a_inv = {
  async load() { const L = await invWithItems(sb.from('invoices').select('*').or(`status.neq.done,day.eq.${today()}`).order('created_at', { ascending: false }).limit(60));
    const W = Object.values(PEOPLE).filter(p => p.active && p.role === 'worker');
    return `<div class="grid2"><form class="card" id="fI"><h2>فاتورة تجهيز جديدة</h2>
     <label for="it">اسم التاجر</label><input id="it" list="plist" value="${esc(invDraft.trader)}" required autocomplete="off"><datalist id="plist">${partyOpts()}</datalist>
     <label>الأصناف</label>${invDraft.items.map((r, k) => `<div class="row" style="margin-bottom:6px"><input id="in${k}" data-k="${k}" data-f="name" value="${esc(r.name)}" placeholder="الصنف"><input id="iq${k}" data-k="${k}" data-f="qty" value="${esc(r.qty)}" placeholder="الكمية" style="max-width:120px">${invDraft.items.length > 1 ? `<button type="button" class="x" data-del="${k}" aria-label="حذف">×</button>` : ''}</div>`).join('')}
     <button type="button" class="btn ghost sm" id="iAdd">+ صنف</button>
     <label for="ito">ابعتها لـ</label><select id="ito"><option value="">كل اللي معاهم صلاحية التجهيز</option>${W.map(w => `<option value="${w.id}" ${invDraft.to === w.id ? 'selected' : ''}>${esc(w.name)} بس</option>`).join('')}</select>
     <button class="btn full" style="margin-top:12px" id="iSend">ارفع الفاتورة للعمال</button></form>
     <div><h2>الفواتير المفتوحة والنهارده</h2>${L.map(({ i, items }) => invCard(i, items, `<button class="btn ghost sm" data-delinv="${i.id}" style="margin-top:8px">مسح</button>`)).join('') || '<div class="empty">مفيش فواتير</div>'}</div></div>`; },
  bind(el) {
    $('#it', el).oninput = e => invDraft.trader = e.target.value; $('#ito', el).onchange = e => invDraft.to = e.target.value;
    $$('[data-f]', el).forEach(i => i.oninput = () => invDraft.items[i.dataset.k][i.dataset.f] = i.value);
    $$('[data-del]', el).forEach(b => b.onclick = () => { invDraft.items.splice(+b.dataset.del, 1); renderPage(); });
    $('#iAdd', el).onclick = () => { invDraft.items.push({ name: '', qty: '' }); renderPage(); };
    $$('[data-delinv]', el).forEach(b => b.onclick = () => { if (b.dataset.sure) act(() => q(sb.from('invoices').delete().eq('id', +b.dataset.delinv)), 'اتمسحت'); else { b.dataset.sure = 1; b.textContent = 'متأكد؟ دوس تاني'; b.classList.add('bad'); } });
    $('#fI', el).onsubmit = e => { e.preventDefault(); const items = invDraft.items.filter(r => r.name.trim()); if (!invDraft.trader.trim() || !items.length) return toast('اكتب التاجر وصنف واحد على الأقل', true);
      $('#iSend', el).disabled = true;
      act(async () => { const [inv] = await q(sb.from('invoices').insert({ trader: invDraft.trader.trim(), to_worker: invDraft.to || null }).select()); await q(sb.from('invoice_items').insert(items.map((r, k) => ({ invoice_id: inv.id, pos: k, name: r.name.trim(), qty: r.qty.trim() })))); invDraft = { trader: '', to: '', items: [{ name: '', qty: '' }] }; }, 'الفاتورة اتبعتت للعمال 📲'); };
  }
};

PAGES.a_review = {
  async load() { const docs = await q(sb.from('trade_docs').select('*').or(`status.eq.wait,day.gte.${weekStart()}`).order('created_at', { ascending: false }).limit(80));
    const ids = docs.map(d => d.id); const [items, tot] = ids.length ? await Promise.all([q(sb.from('trade_items').select('*').in('doc_id', ids)), q(sb.from('trade_totals').select('*').in('id', ids))]) : [[], []];
    const ord = { wait: 0, no: 1, ok: 2 }; docs.sort((a, b) => ord[a.status] - ord[b.status]); const st = { wait: ['c-new', 'مستنية مراجعة'], ok: ['c-done', 'اتقبلت'], no: ['c-bad', 'اترفضت'] };
    return `<h2>مراجعة الشراء والبيع</h2><p class="meta">المقبول بيتسجل في حساب التاجر لوحده. لو التاجر مش مربوط بحساب، اربطه قبل ما تقبل.</p>
    ${docs.map(d => { const I = items.filter(i => i.doc_id === d.id); return `<div class="card" style="${d.status === 'wait' ? 'border-color:var(--acc)' : ''}">
     <div class="row wrap"><span class="chip ${d.dir === 'sell' ? 'c-acc' : 'c-new'}">${d.dir === 'sell' ? 'بيع' : 'شراء'}</span><h3>${esc(pname(d.by_worker))} ${d.dir === 'sell' ? 'باع لـ' : 'اشترى من'} ${esc(d.trader)}</h3><span class="chip ${st[d.status][0]}">${st[d.status][1]}</span></div>
     <div class="meta">#${d.no} · ${d.day} ${tm(d.created_at)}${d.party_id ? '' : ' · <b class="out">مش مربوط بحساب تاجر</b>'}</div>
     <div class="scroll" style="margin-top:8px"><table><thead><tr><th>الصنف</th><th class="n">الكراتين</th><th class="n">عبوة/كرتونة</th><th class="n">سعر العبوة</th><th class="n">سعر الكرتونة</th><th class="n">الإجمالي</th></tr></thead><tbody>
     ${I.map(r => `<tr><td>${esc(r.name)}</td><td class="n">${N(r.cartons)}</td><td class="n">${N(r.per_carton)}</td><td class="n">${money(r.unit_price)}</td><td class="n">${money(cartT(r))}</td><td class="n"><b>${money(lineT(r))}</b></td></tr>`).join('')}
     <tr><td colspan="5"><b>الإجمالي</b></td><td class="n"><b>${money((tot.find(t => t.id === d.id) || {}).total)}</b></td></tr></tbody></table></div>
     ${d.status === 'wait' ? `<div class="row wrap" style="margin-top:10px">${d.party_id ? '' : `<select id="lp${d.id}" style="flex:1 1 180px"><option value="">اربطه بحساب…</option>${PARTIES.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>`}
       <input id="rr${d.id}" placeholder="سبب الرفض (لو هترفض)" style="flex:2 1 200px"><button class="btn alt" data-ok="${d.id}">قبول ✓</button><button class="btn ghost" data-no="${d.id}">رفض</button></div>`
      : `<div class="meta" style="margin-top:6px">${d.status === 'ok' ? 'اتقبلت' : 'اترفضت'} بواسطة ${esc(pname(d.reviewed_by))} ${tm(d.reviewed_at)}${d.reason ? ' · السبب: ' + esc(d.reason) : ''}</div>`}</div>`; }).join('') || '<div class="empty">مفيش فواتير</div>'}`; },
  bind(el) {
    $$('[data-ok]', el).forEach(b => b.onclick = () => { const id = +b.dataset.ok, lp = $('#lp' + id, el); const upd = { status: 'ok', reviewed_by: ME.id, reviewed_at: new Date().toISOString() }; if (lp) { if (!lp.value) return toast('اربط الفاتورة بحساب التاجر الأول', true); upd.party_id = +lp.value; }
      act(() => q(sb.from('trade_docs').update(upd).eq('id', id)), 'اتقبلت ✓'); });
    $$('[data-no]', el).forEach(b => b.onclick = () => { const id = +b.dataset.no; act(() => q(sb.from('trade_docs').update({ status: 'no', reason: $('#rr' + id, el).value.trim(), reviewed_by: ME.id, reviewed_at: new Date().toISOString() }).eq('id', id)), 'اترفضت ووصلت للعامل'); });
  }
};

let jTab = 'gen';
PAGES.a_journal = {
  async load() { const d = sub.day || today(); const { R, D } = await journalData(d); this._D = D;
    const cash = R.filter(r => r.m === 'cash'), ci = cash.filter(r => r.dir === 'in').reduce((a, r) => a + r.amt, 0), co = cash.filter(r => r.dir === 'out').reduce((a, r) => a + r.amt, 0), expect = N(D.carry) + ci - co; this._expect = expect;
    const col = (L, dir, carry) => { const tot = L.reduce((a, r) => a + r.amt, 0) + (carry ? N(D.carry) : 0);
      return `<div class="jcol"><div class="jh ${dir === 'in' ? 'ji' : 'jo'}">${dir === 'in' ? 'الداخل' : 'الخارج'}</div><div class="scroll"><table class="stack"><tbody>
      ${carry ? `<tr class="carry"><td>أول اليوم</td><td><b>المرحّل من اليومية السابقة</b></td><td class="n">${D.closed ? money(D.carry) : `<input id="carry" type="number" step="any" value="${N(D.carry)}" style="max-width:140px;min-height:36px">`}</td></tr>` : ''}
      ${L.map(r => `<tr><td class="meta">${tm(r.at)}</td><td>${esc(r.desc)} <span class="mchip">${MT[r.m]}</span>${r.mid ? ` <button class="x" data-mdel="${r.mid}" aria-label="حذف" style="width:26px;height:26px;font-size:16px">×</button>` : ''}</td><td class="n ${dir}">${money(r.amt)}</td></tr>`).join('')}
      ${!L.length && !carry ? '<tr><td class="empty">مفيش</td></tr>' : ''}</tbody></table></div><div class="jt"><span>الإجمالي</span><b>${money(tot)}</b></div></div>`; };
    const form = `<form class="card" id="fM"><h3>إضافة حركة بإيدك ${jTab === 'drawer' ? '(من الدرج)' : ''}</h3><div class="row wrap" style="margin-top:8px">
      <select id="md" style="flex:1 1 100px"><option value="in">داخل</option><option value="out">خارج</option></select>
      ${jTab === 'drawer' ? '' : `<select id="mm" style="flex:1 1 130px">${Object.entries(MT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>`}
      <input id="mx" placeholder="البيان (مثلاً: مصاريف نقل)" style="flex:3 1 200px"><input id="ma" type="number" step="any" placeholder="المبلغ" style="flex:1 1 110px"><button class="btn sm">سجّل</button></div></form>`;
    return `<div class="row wrap" style="margin-bottom:10px"><h2 style="margin:0">اليومية</h2><input type="date" id="jd" value="${d}" style="max-width:170px">
      <div class="seg" style="margin-inline-start:auto"><button class="btn sm ${jTab === 'gen' ? '' : 'ghost'}" data-j="gen">اليومية العامة</button><button class="btn sm ${jTab === 'drawer' ? '' : 'ghost'}" data-j="drawer">يومية الدرج (نقدية)</button></div></div>
    ${jTab === 'gen' ? `<p class="meta">كل حركات التحصيل والدفع والسلف بتتسجل هنا لوحدها، بكل طرق الدفع.</p>${form}<div class="jgrid">${col(R.filter(r => r.dir === 'in'), 'in')}${col(R.filter(r => r.dir === 'out'), 'out')}</div>
      <div class="card" style="margin-top:12px"><h3>ملخص حسب طريقة الدفع</h3><table><thead><tr><th>الطريقة</th><th class="n">داخل</th><th class="n">خارج</th><th class="n">الصافي</th></tr></thead><tbody>
      ${Object.entries(MT).map(([k, v]) => { const i = R.filter(r => r.m === k && r.dir === 'in').reduce((a, r) => a + r.amt, 0), o = R.filter(r => r.m === k && r.dir === 'out').reduce((a, r) => a + r.amt, 0); return i || o ? `<tr><td>${v}</td><td class="n in">${money(i)}</td><td class="n out">${money(o)}</td><td class="n"><b>${money(i - o)}</b></td></tr>` : ''; }).join('')}</tbody></table></div>`
    : `<p class="meta">النقدية بس. أول سطر هو المرحّل من اليومية اللي قبلها، وبعده كل حركة نقدية بتتجمع لوحدها.</p>${D.closed ? '' : form}<div class="jgrid">${col(cash.filter(r => r.dir === 'in'), 'in', true)}${col(cash.filter(r => r.dir === 'out'), 'out')}</div>
      <div class="tiles" style="margin-top:12px"><div class="tile t-in"><span>المرحّل + الداخل</span><b>${money(N(D.carry) + ci)}</b></div><div class="tile t-out"><span>الخارج</span><b>${money(co)}</b></div><div class="tile t-bal"><span>المفروض في الدرج</span><b>${money(expect)}</b></div></div>
      <div class="card"><h3>عدّ الدرج آخر اليوم</h3>${D.closed ? `<p class="meta">اتقفلت ${tm(D.closed_at)} بواسطة ${esc(pname(D.closed_by))} · عدّيت ${money(D.counted)} · ${N(D.counted) - expect === 0 ? '<b class="in">مظبوط ✓</b>' : `<b class="out">${N(D.counted) > expect ? 'زيادة' : 'عجز'} ${money(Math.abs(N(D.counted) - expect))}</b>`}<br>هيترحّل للي بعده: <b>${money(D.counted)}</b></p><button class="btn ghost sm" id="reopen">افتح اليومية تاني</button>`
        : `<div class="row wrap"><input type="number" step="any" id="cnt" placeholder="عدّيت كام في الدرج؟" style="flex:1 1 180px"><button class="btn" id="closeD">قفل اليومية ورحّل الرصيد</button></div><div class="meta" id="cntDiff" style="margin-top:6px"></div>`}</div>`}`; },
  bind(el) { const d = sub.day || today(), D = this._D, expect = this._expect;
    $('#jd', el).onchange = e => { sub.day = e.target.value; renderPage(); };
    $$('[data-j]', el).forEach(b => b.onclick = () => { jTab = b.dataset.j; renderPage(); });
    $$('[data-mdel]', el).forEach(b => b.onclick = () => act(() => q(sb.from('manual_journal').delete().eq('id', +b.dataset.mdel)), 'اتمسحت'));
    const f = $('#fM', el); if (f) f.onsubmit = e => { e.preventDefault(); const a = N($('#ma', el).value), x = $('#mx', el).value.trim(); if (!x || !(a > 0)) return toast('اكتب البيان والمبلغ', true);
      act(() => q(sb.from('manual_journal').insert({ dir: $('#md', el).value, method: jTab === 'drawer' ? 'cash' : $('#mm', el).value, descr: x, amount: a, day: d })), 'اتسجلت في اليومية'); };
    const c = $('#carry', el); if (c) c.onchange = () => act(() => q(sb.from('drawer_days').upsert({ day: d, carry: N(c.value), closed: false })));
    const n = $('#cnt', el); if (n) n.oninput = () => { const df = N(n.value) - expect; $('#cntDiff', el).innerHTML = n.value === '' ? '' : df === 0 ? '<b class="in">مظبوط ✓</b>' : `<b class="out">${df > 0 ? 'زيادة' : 'عجز'} ${money(Math.abs(df))}</b>`; };
    const cl = $('#closeD', el); if (cl) cl.onclick = () => { if (n.value === '') return toast('اكتب اللي عدّيته الأول', true); act(() => q(sb.from('drawer_days').upsert({ day: d, carry: N(D.carry), closed: true, counted: N(n.value), closed_at: new Date().toISOString(), closed_by: ME.id })), 'اليومية اتقفلت والرصيد اترحّل'); };
    const ro = $('#reopen', el); if (ro) ro.onclick = () => act(() => q(sb.from('drawer_days').update({ closed: false }).eq('day', d)));
  }
};

PAGES.a_cash = {
  async load() { const d = today(); const C = await q(sb.from('profiles').select('*').eq('role', 'worker').eq('active', true).order('name'));
    const W = C.filter(w => w.perm && (w.perm.coll || w.perm.pay));
    const [tx, op, cl] = await Promise.all([q(sb.from('cash_tx').select('*').eq('day', d).order('created_at')), q(sb.from('worker_openings').select('*').eq('day', d)), q(sb.from('closings').select('*').eq('day', d))]);
    return `<h2>فلوس المسؤولين · ${d}</h2><p class="meta">معاه نقدية = رصيد أول اليوم + التحصيل النقدي − الدفع النقدي. البنك والبريد وإنستاباي مش في إيده.</p>
    ${W.map(w => { const L = tx.filter(t => t.worker_id === w.id), o = N((op.find(x => x.worker_id === w.id) || {}).amount), c = cl.find(x => x.worker_id === w.id);
      const s = (t, m) => L.filter(x => x.type === t && (!m || x.method === m)).reduce((a, x) => a + N(x.amount), 0), bal = o + s('in', 'cash') - s('out', 'cash');
      return `<div class="card"><div class="row wrap">${avatar(w)}<h3>${esc(w.name)}</h3><span class="meta" style="margin-inline-start:auto">رصيد أول اليوم</span><input type="number" step="any" data-open="${w.id}" value="${o}" style="max-width:130px"></div>
       <div class="tiles"><div class="tile t-in"><span>تحصيل</span><b>${money(s('in'))}</b></div><div class="tile t-out"><span>دفع</span><b>${money(s('out'))}</b></div><div class="tile t-bal"><span>معاه نقدية</span><b>${money(bal)}</b></div></div>
       ${L.length ? `<div class="scroll"><table class="stack"><thead><tr><th>الوقت</th><th>النوع</th><th>التاجر</th><th>الطريقة</th><th class="n">المبلغ</th><th></th></tr></thead><tbody>${L.map(t => `<tr><td>${tm(t.created_at)}</td><td class="${t.type}">${t.type === 'in' ? 'تحصيل' : 'دفع'}</td><td>${esc(t.trader)}${t.party_id ? '' : ' <span class="chip c-bad">مش مربوط</span>'}${t.note ? `<div class="meta">${esc(t.note)}</div>` : ''}</td><td>${MT[t.method]}</td><td class="n ${t.type}">${money(t.amount)}</td><td><button class="x" data-txdel="${t.id}" aria-label="حذف">×</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">مفيش حركات النهارده</div>'}
       <div class="tbal">${c ? `قفل ${tm(c.created_at)}: قال معاه <b>${money(c.declared)}</b> · المفروض <b>${money(bal)}</b> · ${N(c.declared) - bal === 0 ? '<b class="in">مظبوط ✓</b>' : `<b class="out">${N(c.declared) > bal ? 'زيادة' : 'عجز'} ${money(Math.abs(N(c.declared) - bal))}</b>`} ${c.ok ? '· <b class="in">اتعتمد</b>' : `<button class="btn alt sm" data-ok="${w.id}">اعتمد</button> <button class="btn ghost sm" data-undo="${w.id}">رجّعها يعدّل</button>`}` : 'لسه ما قفلش اليومية'}</div></div>`; }).join('') || '<div class="empty">مفيش عامل معاه صلاحية التحصيل أو الدفع</div>'}`; },
  bind(el) { const d = today();
    $$('[data-open]', el).forEach(i => i.onchange = () => act(() => q(sb.from('worker_openings').upsert({ worker_id: i.dataset.open, day: d, amount: N(i.value) }))));
    $$('[data-ok]', el).forEach(b => b.onclick = () => act(() => q(sb.from('closings').update({ ok: true, approved_by: ME.id, approved_at: new Date().toISOString() }).eq('worker_id', b.dataset.ok).eq('day', d)), 'اتعتمدت'));
    $$('[data-undo]', el).forEach(b => b.onclick = () => act(() => q(sb.from('closings').delete().eq('worker_id', b.dataset.undo).eq('day', d)), 'رجعت للعامل يقدر يعدّل'));
    $$('[data-txdel]', el).forEach(b => b.onclick = () => { if (b.dataset.sure) act(() => q(sb.from('cash_tx').delete().eq('id', +b.dataset.txdel)), 'اتمسحت'); else { b.dataset.sure = 1; b.textContent = '؟'; b.style.color = 'var(--bad)'; toast('دوس تاني للتأكيد'); } });
  }
};

let pFil = 'all', pQ = '';
PAGES.a_parties = {
  async load() {
    if (sub.pid) { const p = PARTIES.find(x => x.id === sub.pid); if (!p) { sub = {}; return this.load(); }
      const [full, lg] = await Promise.all([q(sb.from('parties').select('*').eq('id', p.id).single()), q(sb.from('ledger').select('*').eq('party_id', p.id).order('created_at', { ascending: false }))]);
      const SC = full.kind !== 's' ? await statement(p.id, 'c') : null, SS = full.kind !== 'c' ? await statement(p.id, 's') : null; this._S = { c: SC, s: SS }; const a = (SC || SS).a;
      const TY = { sale: 'بعناله بضاعة', coll: 'حصّلنا منه فلوس', buy: 'اشترينا منه بضاعة', pay: 'دفعناله فلوس' };
      const types = Object.entries(TY).filter(([k]) => full.kind === 'b' || (full.kind === 'c' ? ['sale', 'coll'] : ['buy', 'pay']).includes(k));
      return `<button class="btn ghost sm" id="back">→ رجوع للقايمة</button>
       <div class="row wrap" style="margin:12px 0"><h2 style="margin:0">${esc(full.name)}</h2><span class="chip ${KINDC[full.kind]}">${KIND[full.kind]}</span>${full.phone ? `<span class="meta" dir="ltr">${esc(full.phone)}</span>` : ''}</div>
       <div class="grand" style="background:${N(a.net) > 0 ? 'var(--ok)' : N(a.net) < 0 ? 'var(--bad)' : 'var(--ink)'}"><span>${full.kind === 'b' ? `الصافي (${money(a.cb)} − ${money(a.sb)})` : 'الرصيد'}</span><b>${netTxt(a.net)}</b></div>
       <form class="card" id="fE" style="margin-top:12px"><h3>بيانات التاجر</h3><div class="row wrap" style="margin-top:6px">
        <label style="flex:2 1 180px;margin:0">الاسم<input id="eN" value="${esc(full.name)}"></label><label style="flex:1 1 140px;margin:0">التليفون<input id="eP" value="${esc(full.phone)}" dir="ltr"></label>
        <label style="flex:1 1 160px;margin:0">النوع<select id="eK">${Object.entries(KIND).map(([k, v]) => `<option value="${k}" ${full.kind === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
        <div class="row wrap" style="margin-top:6px"><label style="flex:1 1 180px;margin:0">رصيد أول المدة: عليه لينا كعميل<input id="eC" type="number" step="any" value="${N(full.open_c)}"></label><label style="flex:1 1 180px;margin:0">رصيد أول المدة: ليه عندنا كمورد<input id="eS" type="number" step="any" value="${N(full.open_s)}"></label></div>
        <button class="btn sm" style="margin-top:10px">حفظ</button></form>
       <form class="card" id="fL"><h3>تسجيل حركة</h3><div class="row wrap" style="margin-top:8px"><select id="lt" style="flex:1 1 170px">${types.map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <select id="lm" style="flex:1 1 120px">${Object.entries(MT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input id="la" type="number" step="any" placeholder="المبلغ" style="flex:1 1 110px"><input id="ln" placeholder="البيان (رقم فاتورة مثلاً)" style="flex:2 1 160px"><button class="btn sm">سجّل</button></div>
        <p class="meta">التحصيل والدفع من هنا بيدخلوا اليومية كمان بالطريقة اللي تختارها.</p></form>
       ${SC ? stmtHTML(SC, 'c') : ''}${SS ? stmtHTML(SS, 's') : ''}
       <div class="card"><h3>حركات الإدارة على الحساب</h3>${lg.map(l => `<div class="item"><span>${TY[l.t]} · ${MT[l.method]}<div class="meta">${l.day} ${esc(l.note)}</div></span><em>${money(l.amount)}</em><button class="x" data-ldel="${l.id}" aria-label="حذف">×</button></div>`).join('') || '<div class="empty">مفيش</div>'}</div>`; }
    const A = await q(sb.rpc('party_balances')); const L = A.filter(p => (pFil === 'all' || (pFil === 'c' ? p.kind !== 's' : p.kind !== 'c')) && p.name.includes(pQ.trim()));
    return `<div class="row wrap" style="margin-bottom:10px"><h2 style="margin:0">العملاء والموردين</h2><div class="seg" style="margin-inline-start:auto">${[['c', 'العملاء'], ['s', 'الموردين'], ['all', 'الكل']].map(([k, v]) => `<button class="btn sm ${pFil === k ? '' : 'ghost'}" data-pf="${k}">${v}</button>`).join('')}</div></div>
     <input id="pq" value="${esc(pQ)}" placeholder="🔍 دوّر على اسم" style="margin-bottom:10px">
     <div class="card scroll"><table class="stack"><thead><tr><th>الاسم</th><th>النوع</th><th class="n">كعميل (عليه)</th><th class="n">كمورد (ليه)</th><th class="n">الصافي</th></tr></thead><tbody>
     ${L.map(p => `<tr class="click" data-pid="${p.id}"><td><b>${esc(p.name)}</b></td><td><span class="chip ${KINDC[p.kind]}">${KIND[p.kind]}</span></td><td class="n">${p.kind === 's' ? '—' : money(p.cb)}</td><td class="n">${p.kind === 'c' ? '—' : money(p.sb)}</td><td class="n ${N(p.net) > 0 ? 'in' : N(p.net) < 0 ? 'out' : ''}">${netTxt(p.net)}</td></tr>`).join('') || '<tr><td class="empty" colspan="5">مفيش أسماء</td></tr>'}</tbody></table></div>
     <form class="card" id="fP"><h3>إضافة عميل أو مورد</h3><div class="row wrap" style="margin-top:8px"><input id="pn" placeholder="الاسم" style="flex:2 1 180px"><input id="pph" placeholder="التليفون" dir="ltr" style="flex:1 1 130px">
      <select id="pk" style="flex:1 1 150px">${Object.entries(KIND).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input id="po" type="number" step="any" placeholder="رصيد أول المدة" style="flex:1 1 140px"><button class="btn sm">ضيف</button></div>
      <p class="meta">رصيد أول المدة: للعميل "عليه لينا"، وللمورد "ليه عندنا". لو التاجر الاتنين، عدّل الرصيدين من صفحته.</p></form>`; },
  bind(el) {
    if (sub.pid) { const id = sub.pid;
      $('#back', el).onclick = () => go('a_parties');
      $('#fE', el).onsubmit = e => { e.preventDefault(); act(async () => { await q(sb.from('parties').update({ name: $('#eN', el).value.trim(), phone: $('#eP', el).value.trim(), kind: $('#eK', el).value, open_c: N($('#eC', el).value), open_s: N($('#eS', el).value) }).eq('id', id)); await loadRefs(); }, 'اتحفظ ✓'); };
      $('#fL', el).onsubmit = e => { e.preventDefault(); const v = N($('#la', el).value); if (!(v > 0)) return toast('اكتب المبلغ', true); act(() => q(sb.from('ledger').insert({ party_id: id, t: $('#lt', el).value, method: $('#lm', el).value, amount: v, note: $('#ln', el).value.trim() })), 'الحركة اتسجلت'); };
      $$('[data-ldel]', el).forEach(b => b.onclick = () => { if (b.dataset.sure) act(() => q(sb.from('ledger').delete().eq('id', +b.dataset.ldel)), 'اتمسحت'); else { b.dataset.sure = 1; b.textContent = '؟'; b.style.color = 'var(--bad)'; toast('دوس تاني للتأكيد'); } });
      $$('[data-pdf]', el).forEach(b => b.onclick = () => makePDF(this._S[b.dataset.pdf], b.dataset.pdf)); return; }
    $$('[data-pf]', el).forEach(b => b.onclick = () => { pFil = b.dataset.pf; renderPage(); });
    let h; $('#pq', el).oninput = e => { pQ = e.target.value; clearTimeout(h); h = setTimeout(renderPage, 250); };
    $$('[data-pid]', el).forEach(r => r.onclick = () => go('a_parties', { pid: +r.dataset.pid }));
    $('#fP', el).onsubmit = e => { e.preventDefault(); const n = $('#pn', el).value.trim(); if (!n) return toast('اكتب الاسم', true); const k = $('#pk', el).value, o = N($('#po', el).value);
      act(async () => { const [p] = await q(sb.from('parties').insert({ name: n, phone: $('#pph', el).value.trim(), kind: k, open_c: k === 's' ? 0 : o, open_s: k === 's' ? o : 0 }).select()); await loadRefs(); sub = { pid: p.id }; }, 'اتضاف ✓'); };
  }
};

PAGES.a_pay = {
  async load() { const ws = sub.week || weekStart(); const [W, H] = await Promise.all([q(sb.from('profiles').select('*').eq('active', true).order('role').order('name')), q(sb.from('hr').select('*').eq('week', ws).order('created_at'))]);
    return `<div class="row wrap" style="margin-bottom:6px"><h2 style="margin:0">المرتبات والسلف</h2><span class="meta">أسبوع ${ws}</span></div><p class="meta">الأسبوع 6 أيام شغل والحد إجازة. اليومية = المرتب ÷ 6. السلفة بتتخصم من مستحقات العامل ومن الدرج كمان.</p>
    ${W.map(w => { const L = H.filter(h => h.worker_id === w.id), s = t => L.filter(h => h.type === t).reduce((a, h) => a + N(h.val), 0), sal = N(w.salary), daily = sal / 6, absA = s('abs') * daily, net = sal - absA - s('adv') - s('ded');
      return `<div class="card"><div class="row wrap">${avatar(w)}<h3>${esc(w.name)}</h3>${w.role === 'admin' ? `<span class="chip c-done">${esc(w.title || 'الإدارة')}</span>` : ''}<span class="meta" style="margin-inline-start:auto">المرتب الأسبوعي</span><input type="number" step="any" data-sal="${w.id}" value="${sal}" style="max-width:120px"></div>
       <div class="tiles"><div class="tile"><span>اليومية</span><b>${money(daily)}</b></div><div class="tile t-out"><span>غياب ${s('abs')} يوم</span><b>${money(absA)}</b></div><div class="tile t-out"><span>سلف + خصومات</span><b>${money(s('adv') + s('ded'))}</b></div><div class="tile t-bal"><span>مستحقاته</span><b>${money(net)}</b></div></div>
       <div class="row wrap"><select data-ht="${w.id}" style="flex:1 1 100px"><option value="adv">سلفة</option><option value="ded">خصم</option><option value="abs">غياب</option></select><input data-hv="${w.id}" type="number" step="any" placeholder="المبلغ / عدد الأيام" style="flex:1 1 120px"><input data-hn="${w.id}" placeholder="ملاحظة" style="flex:2 1 140px"><button class="btn sm" data-hadd="${w.id}">سجّل</button></div>
       ${L.length ? `<table style="margin-top:8px"><tbody>${L.map(h => `<tr><td>${h.day}</td><td class="out">${HRN[h.type]}</td><td>${esc(h.note)}</td><td class="n out">${h.type === 'abs' ? h.val + ' يوم' : money(h.val)}</td><td><button class="x" data-hdel="${h.id}" aria-label="حذف">×</button></td></tr>`).join('')}</tbody></table>` : ''}</div>`; }).join('') || '<div class="empty">مفيش حسابات</div>'}`; },
  bind(el) {
    $$('[data-sal]', el).forEach(i => i.onchange = () => act(() => q(sb.from('profiles').update({ salary: N(i.value) }).eq('id', i.dataset.sal)), 'المرتب اتحفظ'));
    $$('[data-hadd]', el).forEach(b => b.onclick = () => { const id = b.dataset.hadd, v = N($(`[data-hv="${id}"]`, el).value), t = $(`[data-ht="${id}"]`, el).value; if (!(v > 0)) return toast('اكتب المبلغ أو عدد الأيام', true);
      act(() => q(sb.from('hr').insert({ worker_id: id, type: t, val: v, note: $(`[data-hn="${id}"]`, el).value.trim() })), t === 'adv' ? 'السلفة اتسجلت واتخصمت من الدرج' : 'اتسجل'); });
    $$('[data-hdel]', el).forEach(b => b.onclick = () => act(() => q(sb.from('hr').delete().eq('id', +b.dataset.hdel)), 'اتمسح'));
  }
};

PAGES.a_users = {
  async load() { const U = await q(sb.from('profiles').select('*').order('role').order('name'));
    const chips = (u, k) => `<label class="pchip ${u && u.perm && u.perm[k] ? 'on' : ''}"><input type="checkbox" ${u ? `data-pu="${u.id}"` : 'data-nk'} data-k="${k}" ${u && u.perm && u.perm[k] ? 'checked' : ''}>${PRN[k]}</label>`;
    const groups = u => PG.map(([g, ks]) => `<div style="margin-top:6px"><span class="meta">${g}</span><div class="chips">${ks.map(k => chips(u, k)).join('')}</div></div>`).join('');
    return `<div class="grid2"><form class="card" id="fW"><h2>حساب جديد</h2>
      <label for="wn">الاسم</label><input id="wn" required><label for="wu">اسم الدخول (إنجليزي)</label><input id="wu" required dir="ltr" autocapitalize="none" placeholder="youssef">
      <label for="wp">الباسورد (6 حروف على الأقل)</label><input id="wp" type="text" required dir="ltr" minlength="6" autocomplete="off">
      <label for="wr">النوع</label><select id="wr"><option value="worker">عامل</option><option value="admin">إدارة (صلاحيات كاملة)</option></select>
      <label for="wt">الوظيفة (اختياري)</label><input id="wt" placeholder="مثلاً: مسؤول تحصيل">
      <div id="wPerms"><label>الصلاحيات</label>${groups(null)}</div>
      <div class="err" id="wErr"></div><button class="btn full" id="wSave">اعمل الحساب</button>
      <p class="meta">ادّي العامل اسم الدخول والباسورد، ويقدر يغير الباسورد من "حسابي".</p></form>
     <div>${U.map(u => `<div class="card" style="${u.active ? '' : 'opacity:.6'}"><div class="row wrap">${avatar(u)}<div><h3>${esc(u.name)}</h3><div class="meta" dir="ltr" style="text-align:end">@${esc(u.username)}</div></div>
       <span class="chip ${u.role === 'admin' ? 'c-done' : 'c-new'}" style="margin-inline-start:auto">${u.role === 'admin' ? 'إدارة · كل الصلاحيات' : esc(u.title || 'عامل')}</span></div>
       ${u.role === 'worker' ? groups(u) : ''}
       ${u.id !== ME.id ? `<div class="row wrap" style="margin-top:8px"><button class="btn ghost sm" data-act="${u.id}" data-v="${u.active ? 0 : 1}">${u.active ? 'وقّف الحساب' : 'فعّل الحساب'}</button></div>` : ''}</div>`).join('')}</div></div>`; },
  bind(el) {
    $$('[data-pu]', el).forEach(c => c.onchange = async () => { const id = c.dataset.pu; c.parentElement.classList.toggle('on', c.checked);
      act(async () => { const u = await q(sb.from('profiles').select('perm').eq('id', id).single()); const perm = { ...(u.perm || {}), [c.dataset.k]: c.checked }; await q(sb.from('profiles').update({ perm }).eq('id', id)); }, `${c.checked ? 'اتفتحت' : 'اتقفلت'} صلاحية "${PRN[c.dataset.k]}"`); });
    $$('[data-nk]', el).forEach(c => c.onchange = () => c.parentElement.classList.toggle('on', c.checked));
    $('#wr', el).onchange = e => $('#wPerms', el).classList.toggle('hidden', e.target.value === 'admin');
    $$('[data-act]', el).forEach(b => b.onclick = () => act(() => q(sb.from('profiles').update({ active: b.dataset.v === '1' }).eq('id', b.dataset.act)), 'اتحفظ'));
    $('#fW', el).onsubmit = async e => { e.preventDefault(); const btn = $('#wSave', el), er = $('#wErr', el); er.textContent = '';
      const name = $('#wn', el).value.trim(), user = $('#wu', el).value.trim().toLowerCase(), pass = $('#wp', el).value, role = $('#wr', el).value;
      if (!/^[a-z0-9._-]{2,30}$/.test(user)) return er.textContent = 'اسم الدخول بالإنجليزي من غير مسافات';
      if (pass.length < 6) return er.textContent = 'الباسورد لازم 6 حروف على الأقل';
      const perm = {}; $$('[data-nk]', el).forEach(c => perm[c.dataset.k] = c.checked); btn.disabled = true;
      try { const tmp = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'taj-tmp' } });
        const r = await tmp.auth.signUp({ email: emailOf(user), password: pass }); if (r.error) throw r.error; if (!r.data.user) throw new Error('معرفتش أعمل الحساب');
        await q(sb.from('profiles').insert({ id: r.data.user.id, name, username: user, role, title: $('#wt', el).value.trim() || (role === 'admin' ? 'الإدارة' : ''), perm: role === 'admin' ? {} : perm }));
        await loadRefs(); toast(`الحساب اتعمل ✓ اسم الدخول: ${user}`); renderPage();
      } catch (x) { er.textContent = errMsg(x); btn.disabled = false; } };
  }
};

let logF = '';
PAGES.a_log = {
  async load() { let qr = sb.from('audit_log').select('*').order('id', { ascending: false }).limit(200); if (logF) qr = qr.eq('by_user', logF); const L = await q(qr);
    const admins = Object.values(PEOPLE).filter(p => p.role === 'admin');
    return `<div class="row wrap" style="margin-bottom:10px"><h2 style="margin:0">سجل التعديلات</h2><div class="seg" style="margin-inline-start:auto"><button class="btn sm ${logF ? 'ghost' : ''}" data-lf="">الكل</button>${admins.map(a => `<button class="btn sm ${logF === a.id ? '' : 'ghost'}" data-lf="${a.id}">${esc(a.name)}</button>`).join('')}</div></div>
     <p class="meta">أي تعديل من الإدارة بيتسجل هنا لوحده باسمه والساعة، ومحدش يقدر يمسحه.</p>
     <div class="card">${L.map(l => `<div class="item">${avatar(PEOPLE[l.by_user] || { name: l.by_name }, 32)}<span><b>${esc(l.by_name)}</b> ${esc(l.msg)}<div class="meta">${new Date(l.at).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' })}</div></span></div>`).join('') || '<div class="empty">مفيش تعديلات لسه</div>'}</div>`; },
  bind(el) { $$('[data-lf]', el).forEach(b => b.onclick = () => { logF = b.dataset.lf; renderPage(); }); }
};
})();
