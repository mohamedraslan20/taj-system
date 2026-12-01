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
const DIRN = { buy: 'فاتورة شراء', sell: 'فاتورة بيع', rbuy: 'مرتجع شراء', rsell: 'مرتجع بيع' }, DIRC = { buy: 'c-new', sell: 'c-acc', rbuy: 'c-bad', rsell: 'c-bad' };
const EXPT = ['نقل وشحن', 'إيجار', 'كهربا ومية ونت', 'أكل وبوفيه', 'صيانة', 'نثريات', 'مصاريف تانية'];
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
const WK = { cash: 'نقدية', wallet: 'محفظة موبايل', insta: 'إنستاباي', bank: 'بنك', post: 'البريد' };
const PRESETS = [['نقدية', 'cash'], ['فودافون كاش', 'wallet'], ['إنستاباي', 'insta'], ['بنك مصر', 'bank'], ['البنك الأهلي', 'bank'], ['البريد', 'post']];
const MV = { wd: 'مسحوبات شخصية', ho: 'تسليم نقدية للمحاسب', adj: 'تعديل رصيد من الإدارة', repay: 'سداد مديونية' };
const cairoDay = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const daysWorked = ws => { const t = today(); if (ws < weekStart(t)) return 6; const diff = Math.round((new Date(t + 'T12:00:00Z') - new Date(ws + 'T12:00:00Z')) / 864e5); return Math.max(0, Math.min(6, diff + 1)); };
function payCalc(sal, H, ws) { const daily = N(sal) / 6, days = daysWorked(ws), s = t => H.filter(h => h.type === t).reduce((a, h) => a + N(h.val), 0), earned = daily * days, absA = s('abs') * daily;
  return { daily, days, earned, abs: s('abs'), absA, adv: s('adv'), ded: s('ded'), net: earned - absA - s('adv') - s('ded') }; }
const walletBal = id => q(sb.rpc('wallet_balances', { p_owner: id }));
const THEME_KEY = 'taj-theme';
function getTheme() { try { return localStorage.getItem(THEME_KEY) || 'auto'; } catch (e) { return 'auto'; } }
function applyTheme(v) { const r = document.documentElement; if (v === 'light' || v === 'dark') r.dataset.theme = v; else delete r.dataset.theme; }
applyTheme(getTheme());
function saveBlob(blob, name) {
  try { const file = new File([blob], name, { type: blob.type }); if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) return navigator.share({ files: [file], title: name }).catch(() => {}); } catch (e) {}
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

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
function firstPage() { return can('sell') ? 'w_sell' : can('buy') ? 'w_buy' : can('inv') ? 'w_new' : (can('coll') || can('pay')) ? 'w_cash' : can('mkt') ? 'mkt' : 'me'; }

/* ---------- القوايم ---------- */
function menu() {
  if (isAdmin()) return [
    ['', [['home', 'الرئيسية'], ['w_buy', '🛒 الشراء'], ['w_sell', '💵 البيع']]],
    ['📦 الشغل', [['a_review', 'مراجعة الشراء والبيع', badges.review], ['a_inv', 'فواتير التجهيز'], ['a_stock', 'المخزن']]],
    ['💰 الفلوس', [['a_journal', 'اليومية والدرج'], ['a_cash', 'فلوس المسؤولين', badges.closings], ['a_profit', 'الربحية'], ['a_export', 'تصدير Excel']]],
    ['🤝 التجار', [['a_parties', 'العملاء والموردين'], ['mkt', 'حسابات السوق'], ['st', 'كشوف الحساب']]],
    ['👷 العمال', [['a_users', 'العمال والصلاحيات'], ['a_pay', 'المرتبات والسلف']]],
    ['⚙️ حسابي', [['wallet', 'محفظتي'], ['me', 'حسابي'], ['settings', 'الإعدادات'], ['a_log', 'سجل التعديلات']]]];
  const top = []; if (can('buy')) top.push(['w_buy', '🛒 الشراء']); if (can('sell')) top.push(['w_sell', '💵 البيع']);
  const w = []; if (can('inv')) w.push(['w_new', 'فواتير جديدة', badges.newInv], ['w_mine', 'فواتيري']);
  const m = []; if (can('coll') || can('pay')) m.push(['w_cash', 'التحصيل والدفع']); m.push(['wallet', 'المحفظة']);
  const t = []; if (can('mkt')) t.push(['mkt', 'حسابات السوق']); if (can('stC') || can('stS')) t.push(['st', 'كشوف الحساب']);
  return [['', top], ['📦 الشغل', w], ['💰 الفلوس', m], ['🤝 التجار', t], ['⚙️ حسابي', [['me', 'حسابي الشخصي'], ['settings', 'الإعدادات']]]];
}
const OPEN_KEY = 'taj-menu';
function openGroups() { try { return JSON.parse(localStorage.getItem(OPEN_KEY) || '{}'); } catch (e) { return {}; } }
function tabsList() {
  if (isAdmin()) return [['home', 'الرئيسية'], ['w_sell', 'البيع'], ['a_review', 'المراجعة', badges.review], ['a_parties', 'التجار']];
  return menu().flatMap(g => g[1]).filter(t => t[0] !== 'me' && t[0] !== 'settings').slice(0, 4).map(([k, t, b]) => [k, t.replace(/^[^\u0600-\u06FF]+/, ''), b]);
}
function renderShell() {
  const items = menu().flatMap(g => g[1]); if (!items.find(i => i[0] === page)) page = items[0][0];
  const OG = openGroups(), btn = ([k, t, b]) => `<button data-go="${k}" class="${k === page ? 'on' : ''}"><span>${t}</span>${b ? `<span class="badge">${b}</span>` : ''}</button>`;
  const nav = menu().map(([g, l]) => { if (!l.length) return ''; if (!g) return l.map(btn).join('');
    const open = OG[g] || l.some(i => i[0] === page), nb = l.reduce((a, i) => a + (N(i[2]) || 0), 0);
    return `<div class="mgrp ${open ? 'open' : ''}"><button class="ghd" data-grp="${esc(g)}" aria-expanded="${open}"><span>${g}</span><span class="row" style="gap:6px">${!open && nb ? `<span class="badge">${nb}</span>` : ''}<i class="car">‹</i></span></button><div class="gbody">${l.map(btn).join('')}</div></div>`; }).join('');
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
  $$('[data-grp]').forEach(b => b.onclick = () => { const g = b.dataset.grp, OG = openGroups(), box = b.parentElement, now = !box.classList.contains('open'); OG[g] = now; try { localStorage.setItem(OPEN_KEY, JSON.stringify(OG)); } catch (e) {} $$('[data-grp]').filter(x => x.dataset.grp === g).forEach(x => { x.parentElement.classList.toggle('open', now); x.setAttribute('aria-expanded', now); }); });
  $$('[data-out]').forEach(b => b.onclick = async () => { await sb.auth.signOut(); location.reload(); });
  const mb = $('#menuB'); if (mb) mb.onclick = () => { drawer = true; $('#drawer').classList.add('open'); };
  $('#drawer').onclick = e => { if (e.target.id === 'drawer') { drawer = false; $('#drawer').classList.remove('open'); } };
  renderPage();
}
function go(p, s = {}) { if (p === 'st_c' || p === 'st_s') p = 'st'; page = p; sub = s; drawer = false; renderShell(); window.scrollTo(0, 0); }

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
      const [r, c, h] = await Promise.all([sb.from('trade_docs').select('id', { count: 'exact', head: true }).eq('status', 'wait'), sb.from('closings').select('worker_id', { count: 'exact', head: true }).eq('day', today()).eq('ok', false), sb.from('wallet_moves').select('id', { count: 'exact', head: true }).eq('type', 'ho').eq('status', 'wait')]);
      badges = { review: r.count || 0, closings: (c.count || 0) + (h.count || 0) };
    } else if (can('inv')) { const r = await sb.from('invoices').select('id', { count: 'exact', head: true }).eq('status', 'new'); badges = { newInv: r.count || 0 }; }
    if (JSON.stringify(badges) !== old) { $$('.nav,.tabs').forEach(() => {}); const keep = page; const navs = $$('[data-go]'); navs.forEach(b => { const it = menu().flatMap(g => g[1]).concat(tabsList()).find(i => i[0] === b.dataset.go); if (!it) return; let bd = b.querySelector('.badge'); if (it[2]) { if (!bd) { bd = document.createElement('span'); bd.className = 'badge'; b.appendChild(bd); } bd.textContent = it[2]; } else if (bd) bd.remove(); }); page = keep; }
  } catch (e) {}
}
function startRealtime() {
  const ch = sb.channel('taj');
  ['invoices', 'invoice_items', 'cash_tx', 'closings', 'trade_docs', 'ledger', 'manual_journal', 'drawer_days', 'hr', 'parties', 'profiles', 'audit_log', 'worker_openings', 'wallets', 'wallet_moves', 'items']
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

let txType = 'in', txW = null;
PAGES.w_cash = {
  async load() {
    const d = today(); if (!can(txType === 'out' ? 'pay' : 'coll')) txType = can('coll') ? 'in' : 'out';
    const [L, W, cl] = await Promise.all([q(sb.from('cash_tx').select('*').eq('worker_id', ME.id).eq('day', d).order('created_at')), walletBal(ME.id), q(sb.from('closings').select('*').eq('worker_id', ME.id).eq('day', d).maybeSingle())]);
    const AW = W.filter(w => w.active); if (!AW.find(w => w.id === txW)) txW = (AW.find(w => w.kind === 'cash') || AW[0] || {}).id; this._W = W;
    const wn = id => (W.find(w => w.id === id) || {}).name || '—', cash = W.filter(w => w.kind === 'cash');
    const cashBal = cash.reduce((a, w) => a + N(w.balance), 0), pend = cash.reduce((a, w) => a + N(w.pending), 0); this._cash = cashBal - pend;
    const sum = t => L.filter(x => x.type === t).reduce((a, x) => a + N(x.amount), 0);
    const canClose = Math.abs(cashBal) < 0.005 && pend === 0;
    return `<h2>الفلوس · ${d}</h2><div class="tiles"><div class="tile t-in"><span>تحصيل النهارده</span><b>${money(sum('in'))}</b></div><div class="tile t-out"><span>دفع النهارده</span><b>${money(sum('out'))}</b></div><div class="tile t-bal"><span>معاك نقدية</span><b>${money(cashBal)}</b></div></div>
    ${cl ? '' : `<form class="card" id="fT">
      <div class="seg">${can('coll') ? `<button type="button" class="btn sm ${txType === 'in' ? '' : 'ghost'}" data-ty="in">تحصيل من تاجر</button>` : ''}${can('pay') ? `<button type="button" class="btn sm ${txType === 'out' ? '' : 'ghost'}" data-ty="out">دفع لتاجر</button>` : ''}</div>
      <label>${txType === 'in' ? 'الفلوس دخلت أنهي حساب؟' : 'دفعت من أنهي حساب؟'}</label><div class="chips">${AW.map(w => `<button type="button" class="${txW === w.id ? 'on' : ''}" data-w="${w.id}">${esc(w.name)} · ${money(w.balance)}</button>`).join('') || '<span class="meta">مفيش حسابات، كلم الإدارة</span>'}</div>
      <label for="tt">التاجر</label><input id="tt" list="plist" autocomplete="off" placeholder="اختار من القايمة" required><datalist id="plist">${partyOpts()}</datalist><div id="tBal" class="tbal hidden"></div>
      <label for="ta">المبلغ</label><input id="ta" type="number" min="0.01" step="any" inputmode="decimal" required>
      <label for="tn">ملاحظة (اختياري)</label><input id="tn" placeholder="رقم فاتورة مثلاً">
      <button class="btn full" style="margin-top:10px" id="tSave">سجّل ${txType === 'in' ? 'التحصيل' : 'الدفع'}</button></form>`}
    <div class="card"><h3>حركات النهارده</h3>${L.map(t => `<div class="item"><span><b>${esc(t.trader)}</b><div class="meta">${tm(t.created_at)} · ${esc(wn(t.wallet_id))} ${esc(t.note)}</div></span><em class="${t.type}">${t.type === 'in' ? '+' : '−'}${money(t.amount)}</em></div>`).join('') || '<div class="empty">مفيش حركات</div>'}</div>
    <div class="card"><h3>تقفيل اليومية</h3>${cl ? `<p class="meta">قفلت الساعة ${tm(cl.created_at)}. ${cl.ok ? '<b class="in">الإدارة راجعت الحسابات ✓</b>' : 'مستني مراجعة الإدارة'}</p>` :
      `<p>النقدية اللي معاك: <b>${money(cashBal)}</b>${pend ? ` · منها <b>${money(pend)}</b> مستنية قبول المحاسب` : ''}</p>
       ${cashBal - pend > 0 ? `<div class="row wrap"><input id="hoA" type="number" step="any" inputmode="decimal" value="${+(cashBal - pend).toFixed(2)}" style="flex:1 1 140px" aria-label="مبلغ التسليم"><button class="btn alt" id="hoB" type="button">سلّم النقدية للمحاسب</button></div>` : ''}
       <button class="btn full" id="doClose" style="margin-top:10px" ${canClose ? '' : 'disabled'}>قفل اليومية</button>
       <p class="meta">${canClose ? 'النقدية صفر، تقدر تقفل.' : cashBal < 0 ? 'رصيد النقدية بالسالب، راجع حركاتك أو كلم المحاسب.' : 'لازم تسلّم النقدية كلها أو تدفعها لتاجر، والمحاسب يقبل التسليم، قبل التقفيل. المحافظ والبنوك فلوسها بتفضل معاك.'}</p>`}</div>`;
  },
  bind(el) {
    $$('[data-ty]', el).forEach(b => b.onclick = () => { txType = b.dataset.ty; renderPage(); });
    $$('[data-w]', el).forEach(b => b.onclick = () => { txW = +b.dataset.w; $$('[data-w]', el).forEach(x => x.classList.toggle('on', x === b)); });
    const tt = $('#tt', el); if (tt) { let h; tt.oninput = () => { clearTimeout(h); h = setTimeout(async () => { const p = partyByName(tt.value), box = $('#tBal', el); if (!tt.value.trim()) return box.classList.add('hidden'); box.classList.remove('hidden');
      if (!p) return box.textContent = 'تاجر مش في القايمة. هيتسجل بالاسم، والإدارة تربطه بحسابه.';
      try { const [a] = await q(sb.rpc('party_balances', { p_id: p.id })); box.innerHTML = `${a.kind !== 's' ? `<div>كعميل: <b>${balTxt(a.cb, 'c')}</b></div>` : ''}${a.kind !== 'c' ? `<div>كمورد: <b>${balTxt(a.sb, 's')}</b></div>` : ''}${a.kind === 'b' ? `<div>الصافي: <b>${netTxt(a.net)}</b></div>` : ''}`; } catch (e) { box.textContent = ''; } }, 250); }; }
    const f = $('#fT', el); if (f) f.onsubmit = e => { e.preventDefault(); const p = partyByName(tt.value), amt = N($('#ta', el).value), w = (this._W || []).find(x => x.id === txW);
      if (!w) return toast('اختار الحساب', true); if (!(amt > 0)) return toast('اكتب المبلغ', true);
      const warn = txType === 'out' && amt > N(w.balance) ? ` · خد بالك: رصيد ${w.name} هيبقى بالسالب` : '';
      $('#tSave', el).disabled = true; act(() => q(sb.from('cash_tx').insert({ worker_id: ME.id, type: txType, method: w.kind, wallet_id: w.id, party_id: p ? p.id : null, trader: tt.value.trim(), amount: amt, note: $('#tn', el).value.trim() })), (txType === 'in' ? 'التحصيل' : 'الدفع') + ' اتسجل ✓' + warn); };
    const hb = $('#hoB', el); if (hb) hb.onclick = () => { const v = N($('#hoA', el).value); if (!(v > 0)) return toast('اكتب المبلغ', true); if (v > this._cash + 0.005) return toast('المبلغ أكبر من النقدية اللي معاك', true); hb.disabled = true;
      act(() => q(sb.rpc('cash_handover', { p_amount: v, p_note: '' })), 'التسليم اتبعت، مستني المحاسب يقبله'); };
    const dc = $('#doClose', el); if (dc) dc.onclick = () => { dc.disabled = true; act(() => q(sb.rpc('close_day')), 'اليومية اتقفلت واتبعتت للإدارة'); };
  }
};
const balTxt = (v, side) => N(v) === 0 ? 'خالص' : (N(v) > 0) === (side === 'c') ? `عليه ${money(Math.abs(v))}` : `ليه ${money(Math.abs(v))}`;
const netTxt = n => N(n) > 0 ? `عليه ${money(n)}` : N(n) < 0 ? `ليه ${money(-n)}` : 'خالص';

let ITEMS = [];
const loadItems = async () => { ITEMS = await q(sb.rpc('items_list')); return ITEMS; };
const itemById = id => ITEMS.find(i => i.id === +id);
const blankD = () => ({ trader: '', items: [{}] });
const drafts = { buy: blankD(), sell: blankD() }, rdrafts = { buy: { from: 'inv', no: '', doc: null, qty: {}, ...blankD() }, sell: { from: 'inv', no: '', doc: null, qty: {}, ...blankD() } }, tMode = { buy: 'new', sell: 'new' };
const cartT = r => N(r.per_carton) * N(r.unit_price), lineT = r => N(r.cartons) * cartT(r);
const STT = { wait: ['c-new', 'مستنية مراجعة'], ok: ['c-done', 'اتقبلت'], no: ['c-bad', 'اترفضت'] };
function lineRow(r, k, kind, many, onlyAvail) {
  const it = kind === 'pick' ? itemById(r.item_id) : null; if (it) r.per_carton = it.per_carton;
  const L = onlyAvail ? ITEMS.filter(i => N(i.available) > 0 || i.id === +r.item_id) : ITEMS;
  const head = kind === 'buy'
    ? `<input id="bn${k}" data-k="${k}" data-f="name" value="${esc(r.name || '')}" placeholder="اسم الصنف" list="ilist" autocomplete="off" aria-label="اسم الصنف">`
    : `<select id="bi${k}" data-k="${k}" data-f="item_id" aria-label="الصنف"><option value="">اختار الصنف من المخزن…</option>${L.map(i => `<option value="${i.id}" ${i.id === +r.item_id ? 'selected' : ''}>${esc(i.name)} · ${N(i.per_carton)} عبوة${onlyAvail ? ` · متاح ${N(i.available)} كرتونة` : ''}</option>`).join('')}</select>`;
  return `<div class="brow"><div class="row"><b style="font-size:14px">صنف ${k + 1}</b>${many ? `<button type="button" class="x" data-del="${k}" style="margin-inline-start:auto" aria-label="حذف">×</button>` : ''}</div>${head}
   <div class="tri" style="margin-top:6px"><label>عدد الكراتين<input id="bc${k}" data-k="${k}" data-f="cartons" type="number" min="0" step="any" inputmode="decimal" value="${esc(r.cartons || '')}"></label>
    ${kind === 'buy' ? `<label>عبوة في الكرتونة<input id="bp${k}" data-k="${k}" data-f="per_carton" type="number" min="0" step="any" inputmode="decimal" value="${esc(r.per_carton || '')}"></label>` : `<label>عبوة في الكرتونة<input value="${it ? N(it.per_carton) : ''}" disabled></label>`}
    <label>سعر العبوة<input id="bu${k}" data-k="${k}" data-f="unit_price" type="number" min="0" step="any" inputmode="decimal" value="${esc(r.unit_price || '')}"></label></div>
   <div class="meta" style="margin-top:4px">سعر الكرتونة: <b id="ct${k}">${money(cartT(r))}</b> · الإجمالي: <b id="lt${k}">${money(lineT(r))}</b></div><div class="warn" id="lw${k}"></div></div>`;
}
function tradePage(dir) { const rdir = 'r' + dir, SL = dir === 'sell'; return {
  async load() {
    const [, docs] = await Promise.all([loadItems(), q(sb.from('trade_docs').select('*').eq('by_worker', ME.id).in('dir', [dir, rdir]).order('created_at', { ascending: false }).limit(40))]);
    const tot = docs.length ? await q(sb.from('trade_totals').select('*').in('id', docs.map(d => d.id))) : []; const T = id => (tot.find(t => t.id === id) || {}).total;
    const mode = tMode[dir], D = drafts[dir], R = rdrafts[dir];
    let body;
    if (mode === 'new') body = `<label for="bt">${SL ? 'بعت لمين؟' : 'اشتريت من مين؟'}</label><input id="bt" value="${esc(D.trader)}" list="plist" autocomplete="off" placeholder="اختار من القايمة">
      ${!SL ? `<datalist id="ilist">${[...new Set(ITEMS.map(i => i.name))].map(n => `<option value="${esc(n)}">`).join('')}</datalist>` : ''}
      ${SL && !ITEMS.some(i => N(i.available) > 0) ? '<div class="tbal">المخزن فاضي. البيع بيبقى من البضاعة اللي اتشرت واتقبلت بس.</div>' : ''}
      ${D.items.map((r, k) => lineRow(r, k, SL ? 'pick' : 'buy', D.items.length > 1, SL)).join('')}
      <button type="button" class="btn ghost sm full" id="bAdd" style="margin-top:8px">+ صنف</button>
      <div class="grand"><span>إجمالي الفاتورة</span><b id="gt">${money(D.items.reduce((a, r) => a + lineT(r), 0))}</b></div>`;
    else {
      const fromInv = R.from === 'inv';
      body = `<div class="seg" style="margin-bottom:6px"><button type="button" class="btn sm ${fromInv ? '' : 'ghost'}" data-rf="inv">من فاتورة</button><button type="button" class="btn sm ${fromInv ? 'ghost' : ''}" data-rf="free">من غير فاتورة</button></div>`;
      if (fromInv) { const d = R.doc;
        body += `<label for="rno">رقم ${SL ? 'فاتورة البيع' : 'فاتورة الشراء'}</label><div class="row"><input id="rno" type="number" inputmode="numeric" value="${esc(R.no)}" placeholder="مثلاً 503" style="flex:1"><button type="button" class="btn sm" id="rget">هات الفاتورة</button></div>
        ${d ? `<div class="tbal" style="margin-top:8px"><b>#${d.no} · ${esc(d.trader)}</b> · ${d.day}</div><div class="scroll"><table><thead><tr><th>الصنف</th><th class="n">عبوة</th><th class="n">سعر العبوة</th><th class="n">${SL ? 'اتباع' : 'اتشرى'}</th><th class="n">يتبقى</th><th>هيرجع كام كرتونة</th></tr></thead><tbody>
          ${d.lines.map(l => `<tr><td>${esc(l.name)}</td><td class="n">${N(l.per_carton)}</td><td class="n">${money(l.unit_price)}</td><td class="n">${N(l.cartons)}</td><td class="n">${N(l.left_cartons)}</td><td><input type="number" min="0" step="any" inputmode="decimal" data-rq="${l.line_id}" value="${esc(R.qty[l.line_id] || '')}" ${N(l.left_cartons) > 0 ? '' : 'disabled'} style="max-width:110px;min-height:36px"></td></tr>`).join('')}</tbody></table></div>
          <div class="grand"><span>إجمالي المرتجع</span><b id="gt">${money(d.lines.reduce((a, l) => a + N(R.qty[l.line_id]) * N(l.per_carton) * N(l.unit_price), 0))}</b></div>` : '<p class="meta">اكتب رقم الفاتورة اللي البضاعة اتباعت أو اتشرت بيها، والأصناف هتظهر بأسعارها.</p>'}`;
      } else body += `<label for="bt">${SL ? 'العميل اللي رجّع' : 'المورد اللي هنرجّعله'}</label><input id="bt" value="${esc(R.trader)}" list="plist" autocomplete="off" placeholder="اختار من القايمة">
        ${R.items.map((r, k) => lineRow(r, k, 'pick', R.items.length > 1, !SL)).join('')}
        <button type="button" class="btn ghost sm full" id="bAdd" style="margin-top:8px">+ صنف</button>
        <div class="grand"><span>إجمالي المرتجع</span><b id="gt">${money(R.items.reduce((a, r) => a + lineT(r), 0))}</b></div>`;
    }
    return `<h2>${SL ? '💵 البيع' : '🛒 الشراء'}</h2><form class="card" id="fB" novalidate><div class="seg" style="margin-bottom:10px"><button type="button" class="btn sm ${mode === 'new' ? '' : 'ghost'}" data-tm="new">${SL ? 'فاتورة بيع جديدة' : 'فاتورة شراء جديدة'}</button><button type="button" class="btn sm ${mode === 'ret' ? '' : 'ghost'}" data-tm="ret">${SL ? 'مرتجع من عميل' : 'مرتجع لمورد'}</button></div>
     <datalist id="plist">${partyOpts()}</datalist>${body}
     <div class="err" id="bErr"></div><button class="btn full" id="bSend">${mode === 'new' ? 'ابعت الفاتورة للمراجعة' : 'ابعت المرتجع للمراجعة'}</button></form>
     <div class="card"><h3>${SL ? 'مبيعاتي ومرتجعاتها' : 'مشترياتي ومرتجعاتها'}</h3>${docs.map(d => `<div class="item"><span><b>${d.dir === rdir ? '↩︎ ' : ''}#${d.no} · ${esc(d.trader)}</b><div class="meta">${DIRN[d.dir]} · ${d.day} · ${money(T(d.id))}${d.status === 'no' && d.reason ? ' · سبب الرفض: ' + esc(d.reason) : ''}</div></span><em><span class="chip ${STT[d.status][0]}">${STT[d.status][1]}</span></em><button class="btn ghost sm" data-dpdf="${d.id}" aria-label="PDF">PDF</button></div>`).join('') || '<div class="empty">مفيش فواتير</div>'}</div>`;
  },
  bind(el) {
    const mode = tMode[dir], R = rdrafts[dir], D = mode === 'new' ? drafts[dir] : R, lines = D.items;
    $$('[data-tm]', el).forEach(b => b.onclick = () => { tMode[dir] = b.dataset.tm; renderPage(); });
    $$('[data-rf]', el).forEach(b => b.onclick = () => { R.from = b.dataset.rf; renderPage(); });
    $$('[data-dpdf]', el).forEach(b => b.onclick = () => docPDF(+b.dataset.dpdf));
    const upd = () => { lines.forEach((r, k) => { const a = $('#ct' + k, el), b = $('#lt' + k, el); if (a) a.textContent = money(cartT(r)); if (b) b.textContent = money(lineT(r)); }); const g = $('#gt', el); if (g && !(mode === 'ret' && R.from === 'inv')) g.textContent = money(lines.reduce((a, r) => a + lineT(r), 0)); };
    const warn = {}; const chk = k => { const r = lines[k], w = $('#lw' + k, el); if (!w) return; const it = itemById(r.item_id); let m = '';
      if (it && (SL ? mode === 'new' : mode === 'ret') && N(r.cartons) > N(it.available)) m = `المتاح ${N(it.available)} كرتونة بس`;
      w.textContent = m; if (!(SL && mode === 'new' && it && N(r.unit_price) > 0)) return;
      clearTimeout(warn[k]); warn[k] = setTimeout(async () => { try { const lo = await q(sb.rpc('below_cost', { p_item: it.id, p_price: N(r.unit_price) })); if (lo) w.textContent = (m ? m + ' · ' : '') + '⚠️ السعر ده أقل من سعر الشراء، هتبيع بخسارة'; } catch (e) {} }, 350); };
    const bt = $('#bt', el); if (bt) bt.oninput = e => { D.trader = e.target.value; e.target.classList.remove('bad'); };
    $$('[data-f]', el).forEach(i => { const ev = i.tagName === 'SELECT' ? 'onchange' : 'oninput'; i[ev] = () => { const k = +i.dataset.k, r = lines[k]; r[i.dataset.f] = i.value; i.classList.remove('bad');
      if (i.dataset.f === 'item_id') return renderPage();
      if (i.dataset.f === 'name' && !SL) { const same = ITEMS.filter(x => x.name === i.value.trim()); const p = $('#bp' + k, el); if (same.length === 1 && p && !p.value) { p.value = N(same[0].per_carton); r.per_carton = p.value; } }
      upd(); chk(k); }; });
    lines.forEach((r, k) => r.item_id && chk(k));
    $$('[data-del]', el).forEach(b => b.onclick = () => { lines.splice(+b.dataset.del, 1); renderPage(); });
    const ad = $('#bAdd', el); if (ad) ad.onclick = () => { lines.push({}); renderPage(); };
    const rg = $('#rget', el); if (rg) { const rn = $('#rno', el); rn.oninput = () => R.no = rn.value; rn.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); rg.click(); } };
      rg.onclick = async () => { if (!N(R.no)) return toast('اكتب رقم الفاتورة', true); try { const L = await q(sb.rpc('doc_for_return', { p_no: N(R.no), p_dir: dir }));
        if (!L.length) { R.doc = null; toast(`مفيش ${SL ? 'فاتورة بيع' : 'فاتورة شراء'} مقبولة بالرقم ده`, true); return renderPage(); }
        R.doc = { id: L[0].doc_id, no: L[0].no, trader: L[0].trader, day: L[0].day, lines: L }; R.qty = {}; renderPage(); } catch (e) { fail(e); } }; }
    $$('[data-rq]', el).forEach(i => i.oninput = () => { R.qty[i.dataset.rq] = i.value; i.classList.remove('bad'); const g = $('#gt', el); if (g && R.doc) g.textContent = money(R.doc.lines.reduce((a, l) => a + N(R.qty[l.line_id]) * N(l.per_carton) * N(l.unit_price), 0)); });
    $('#fB', el).onsubmit = e => { e.preventDefault(); const er = $('#bErr', el); let miss = 0, p_dir = mode === 'new' ? dir : rdir, p_ref = null, items, trader = '';
      if (mode === 'ret' && R.from === 'inv') {
        if (!R.doc) return er.textContent = 'هات الفاتورة الأول';
        items = R.doc.lines.filter(l => N(R.qty[l.line_id]) > 0).map(l => ({ ref_item: l.line_id, cartons: N(R.qty[l.line_id]) }));
        R.doc.lines.forEach(l => { if (N(R.qty[l.line_id]) > N(l.left_cartons)) { $(`[data-rq="${l.line_id}"]`, el).classList.add('bad'); miss++; } });
        if (!items.length) return er.textContent = 'اكتب عدد الكراتين اللي رجعت قدام صنف واحد على الأقل';
        p_ref = R.doc.id; trader = R.doc.trader;
      } else {
        trader = D.trader.trim(); if (!trader) { $('#bt', el).classList.add('bad'); miss++; }
        $$('[data-f]', el).forEach(i => { const v = String(i.value).trim(); if (!v || (!['name', 'item_id'].includes(i.dataset.f) && !(N(v) > 0))) { i.classList.add('bad'); miss++; } });
        items = lines.map(r => p_dir === 'buy' ? { name: String(r.name || '').trim(), per_carton: N(r.per_carton), cartons: N(r.cartons), unit_price: N(r.unit_price) } : { item_id: +r.item_id, cartons: N(r.cartons), unit_price: N(r.unit_price) });
      }
      if (miss) return er.textContent = `متبعتتش: فيه ${miss} خانة ناقصة أو غلط (بالأحمر).`;
      er.textContent = ''; $('#bSend', el).disabled = true; const p = partyByName(trader);
      act(async () => { const no = await q(sb.rpc('submit_trade', { p_dir, p_party: p ? p.id : null, p_trader: trader, p_items: items, p_ref }));
        if (mode === 'new') drafts[dir] = blankD(); else rdrafts[dir] = { from: R.from, no: '', doc: null, qty: {}, ...blankD() }; toast(`${DIRN[p_dir]} #${no} اتبعتت للإدارة تراجعها`); })
        .then(() => { const b = $('#bSend'); if (b) b.disabled = false; });
    };
  } }; }
PAGES.w_buy = tradePage('buy'); PAGES.w_sell = tradePage('sell');

PAGES.mkt = {
  async load() { const A = await q(sb.rpc('party_balances')); const owe = A.filter(a => N(a.net) > 0).sort((a, b) => b.net - a.net), due = A.filter(a => N(a.net) < 0).sort((a, b) => a.net - b.net);
    const sum = L => L.reduce((a, x) => a + Math.abs(N(x.net)), 0);
    const list = (L, c) => L.map(x => `<div class="item click" data-p="${x.id}" data-k="${x.kind}"><span><b>${esc(x.name)}</b><div class="meta">${KIND[x.kind]}</div></span><em class="${c}" style="font-weight:700">${money(Math.abs(x.net))}</em></div>`).join('') || '<div class="empty">مفيش</div>';
    return `<h2>حسابات السوق</h2><div class="tiles"><div class="tile t-in"><span>لينا عند السوق</span><b>${money(sum(owe))}</b></div><div class="tile t-out"><span>علينا للسوق</span><b>${money(sum(due))}</b></div></div>
     <div class="card"><h3 class="in">عليهم فلوس لينا (${owe.length})</h3>${list(owe, 'in')}</div><div class="card"><h3 class="out">ليهم فلوس عندنا (${due.length})</h3>${list(due, 'out')}</div>
     <p class="meta">ده الصافي لكل تاجر بعد حساب العميل والمورد. دوس على أي اسم يفتح كشف حسابه.</p>`; },
  bind(el) { $$('[data-p]', el).forEach(r => r.onclick = () => { if (!(can('stC') || can('stS'))) return toast('مش معاك صلاحية كشف الحساب', true); go('st', { pid: +r.dataset.p }); }); }
};

/* ---------- كشف الحساب ---------- */
const stOpt = { mode: 'short', range: 'month', from: '', to: '' };
const balWord = n => N(n) > 0.004 ? `${money(n)} عليه` : N(n) < -0.004 ? `${money(-n)} ليه` : 'خالص';
const finalWord = n => N(n) > 0.004 ? `${money(n)} عليه لينا` : N(n) < -0.004 ? `${money(-n)} ليه عندنا` : 'خالص، مفيش فلوس';
function stRange() { const t = today(), m = t.slice(0, 8) + '01'; if (stOpt.range === 'all') return ['', t]; if (stOpt.range === 'month') return [m, t]; return [stOpt.from || m, stOpt.to || t]; }
async function statement(pid) {
  const [[a], rows, its] = await Promise.all([q(sb.rpc('party_balances', { p_id: pid })), q(sb.rpc('party_ledger', { p_id: pid })), q(sb.rpc('party_doc_items', { p_id: pid }))]);
  const [f, t] = stRange(); let bal = N(a.open_c) - N(a.open_s);
  const inR = rows.filter(r => (!f || r.day >= f) && r.day <= t);
  rows.filter(r => f && r.day < f).forEach(r => bal += N(r.dr) - N(r.cr));
  const R = [{ day: f || '—', descr: f ? `رصيد سابق قبل ${f}` : 'رصيد أول المدة (قبل البرنامج)', dr: 0, cr: 0, bal, open: true }];
  inR.forEach(r => { bal += N(r.dr) - N(r.cr); R.push({ ...r, bal, items: r.doc_id ? its.filter(i => i.doc_id === r.doc_id) : [] }); });
  return { a, R, f, t, dr: inR.reduce((x, r) => x + N(r.dr), 0), cr: inR.reduce((x, r) => x + N(r.cr), 0), bal, full: stOpt.mode === 'full' };
}
const itemTxt = i => `${i.name} · ${N(i.cartons)} كرتونة × ${N(i.per_carton)} عبوة × ${money(i.unit_price)} = ${money(N(i.cartons) * N(i.per_carton) * N(i.unit_price))}`;
function stFlat(S) { const out = [];
  S.R.forEach(r => { if (S.full && r.items && r.items.length) {
      out.push({ k: 'dochd', day: r.day, descr: r.descr, src: r.src });
      r.items.forEach(i => out.push({ k: 'sub', descr: itemTxt(i) }));
      out.push({ k: 'doctot', descr: 'إجمالي ' + r.descr.split(' · ')[0], dr: r.dr, cr: r.cr, bal: r.bal });
    } else out.push({ k: r.open ? 'carry' : '', day: r.day, descr: r.descr, src: r.src, dr: r.dr, cr: r.cr, bal: r.bal }); });
  return out; }
function stmtHTML(S) { const F = stFlat(S);
  return `<div class="card"><div class="brand" style="font-size:13px">تاج جروب للاستيراد والتوزيع</div><div class="row wrap"><h3>كشف حساب: ${esc(S.a.name)}</h3><span class="meta" style="margin-inline-start:auto">${S.f ? `من ${S.f} لحد ${S.t}` : `لحد ${S.t}`}</span></div>
  <div class="scroll" style="margin-top:8px"><table class="stack"><thead><tr><th>التاريخ</th><th>البيان</th><th class="n">عليه</th><th class="n">ليه</th><th class="n">الرصيد</th></tr></thead><tbody>
  ${F.map(r => `<tr class="${r.k}"><td>${esc(r.day || '')}</td><td>${esc(r.descr)}${r.src ? ` <span class="meta">· ${esc(r.src)}</span>` : ''}</td><td class="n">${N(r.dr) ? money(r.dr) : ''}</td><td class="n in">${N(r.cr) ? money(r.cr) : ''}</td><td class="n">${r.bal != null ? `<b>${balWord(r.bal)}</b>` : ''}</td></tr>`).join('')}
  <tr><td colspan="2"><b>إجمالي الفترة</b></td><td class="n"><b>${money(S.dr)}</b></td><td class="n"><b>${money(S.cr)}</b></td><td></td></tr></tbody></table></div>
  <div class="grand" style="background:${S.bal > 0.004 ? 'var(--ok)' : S.bal < -0.004 ? 'var(--bad)' : 'var(--ink)'}"><span>الرصيد النهائي</span><b>${finalWord(S.bal)}</b></div>
  <p class="meta">"عليه" يعني فلوس على التاجر لينا (بضاعة خدها، أو فلوس دفعناهاله). "ليه" يعني فلوس ليه عندنا (بضاعة اشتريناها منه، أو فلوس حصّلناها منه، أو مرتجع).</p>
  <button class="btn alt full" style="margin-top:10px" data-stpdf>⬇️ نزّل الكشف PDF</button></div>`; }
function stOptsHTML() { const m = today().slice(0, 8) + '01';
  return `<div class="card"><div class="row wrap" style="gap:8px"><div class="seg">${[['short', 'مختصر'], ['full', 'تفصيلي بالأصناف']].map(([k, v]) => `<button class="btn sm ${stOpt.mode === k ? '' : 'ghost'}" data-sm="${k}">${v}</button>`).join('')}</div>
   <div class="seg">${[['month', 'من أول الشهر'], ['all', 'من الأول'], ['custom', 'مدة أحددها']].map(([k, v]) => `<button class="btn sm ${stOpt.range === k ? '' : 'ghost'}" data-sr="${k}">${v}</button>`).join('')}</div></div>
   ${stOpt.range === 'custom' ? `<div class="row wrap" style="margin-top:8px"><label style="flex:1 1 140px;margin:0">من<input type="date" id="sfrom" value="${stOpt.from || m}"></label><label style="flex:1 1 140px;margin:0">لحد<input type="date" id="sto" value="${stOpt.to || today()}"></label></div>` : ''}</div>`; }
function bindStOpts(el, S) {
  $$('[data-sm]', el).forEach(b => b.onclick = () => { stOpt.mode = b.dataset.sm; renderPage(); });
  $$('[data-sr]', el).forEach(b => b.onclick = () => { stOpt.range = b.dataset.sr; renderPage(); });
  const f = $('#sfrom', el), t = $('#sto', el); if (f) f.onchange = () => { stOpt.from = f.value; renderPage(); }; if (t) t.onchange = () => { stOpt.to = t.value; renderPage(); };
  const p = $('[data-stpdf]', el); if (p) p.onclick = () => stmtPDF(S);
}
PAGES.st = {
  async load() { const L = PARTIES.filter(p => isAdmin() || can('mkt') || (can('stC') && p.kind !== 's') || (can('stS') && p.kind !== 'c')); if (!L.find(p => p.id === sub.pid)) sub.pid = L[0] && L[0].id;
    if (!sub.pid) return `<h2>كشوف الحساب</h2><div class="empty">مفيش أسماء</div>`;
    const S = await statement(sub.pid); this._S = S;
    return `<h2>كشوف الحساب</h2><label for="stSel">اختار التاجر</label><select id="stSel">${L.map(p => `<option value="${p.id}" ${p.id === sub.pid ? 'selected' : ''}>${esc(p.name)} (${KIND[p.kind]})</option>`).join('')}</select><div style="height:10px"></div>${stOptsHTML()}${stmtHTML(S)}`; },
  bind(el) { const i = $('#stSel', el); if (i) i.onchange = () => { sub.pid = +i.value; renderPage(); }; bindStOpts(el, this._S); } };

/* ---------- الـ PDF ---------- */
async function pdfPages({ title, name, info, cols, rows, endBox, endNote, file }) {
  if (!window.jspdf) return toast('مكتبة الـ PDF لسه بتحمّل، جرب كمان ثانية', true);
  const Wd = 1240, Hd = 1754, M = 80, RH = 48, F = '"Segoe UI", Tahoma, Arial, sans-serif', TOP = 330, BOT = Hd - 170;
  const C = cols.map(c => ({ ...c })), flex = Wd - 2 * M - C.reduce((a, c) => a + (c.w || 0), 0); C.forEach(c => { if (!c.w) c.w = flex; });
  const per = Math.floor((BOT - TOP - RH) / RH), pages = []; for (let i = 0; i < rows.length; i += per) pages.push(rows.slice(i, i + per)); if (!pages.length) pages.push([]);
  if (endBox && TOP + RH + pages[pages.length - 1].length * RH + 230 > BOT) pages.push([]);
  const pdf = new jspdf.jsPDF({ unit: 'pt', format: 'a4' });
  pages.forEach((P, pi) => { const c = document.createElement('canvas'); c.width = Wd; c.height = Hd; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, Wd, Hd); x.direction = 'rtl'; x.textBaseline = 'middle';
    const txt = (t, xr, y, sz, wt, col, al) => { x.font = `${wt || 400} ${sz}px ${F}`; x.fillStyle = col || '#16181b'; x.textAlign = al || 'right'; x.fillText(t, xr, y); };
    const fit = (t, w, sz, wt) => { t = String(t ?? ''); x.font = `${wt} ${sz}px ${F}`; while (t && x.measureText(t).width > w - 24) t = t.slice(0, -2) + '…'; return t; };
    x.fillStyle = '#c9772e'; x.fillRect(0, 0, Wd, 18);
    txt('تاج جروب للاستيراد والتوزيع', Wd - M, 72, 30, 800, '#c9772e'); txt('اتطبع: ' + today() + (pages.length > 1 ? `  ·  صفحة ${pi + 1} من ${pages.length}` : ''), M, 72, 20, 400, '#6b6f76', 'left');
    x.fillStyle = '#e4e0d8'; x.fillRect(M, 100, Wd - 2 * M, 2); txt(title, Wd - M, 158, 42, 800); txt(name, Wd - M, 218, 32, 700, '#0f6e6e'); if (info) txt(fit(info, Wd - 2 * M, 20, 400), Wd - M, 268, 20, 400, '#6b6f76');
    let y = TOP; if (P.length || pi === 0) { x.fillStyle = '#16181b'; x.fillRect(M, y, Wd - 2 * M, RH); let xr = Wd - M; C.forEach(cl => { txt(cl.h, xr - 12, y + RH / 2, 20, 700, '#fff'); xr -= cl.w; }); y += RH; }
    P.forEach((r, ri) => { const k = r.k || '', bg = { carry: '#fbf3ea', doctot: '#f1ede6', total: '#ece8e0', dochd: '#f8f6f2' }[k] || (ri % 2 ? '#fbfaf7' : '');
      if (bg) { x.fillStyle = bg; x.fillRect(M, y, Wd - 2 * M, RH); }
      let xr = Wd - M, skip = 0; r.cells.forEach((t, i) => { if (skip) { skip--; xr -= C[i].w; return; } const sz = k === 'sub' ? 18 : 20, wt = ['total', 'doctot', 'dochd'].includes(k) ? 700 : (C[i].b ? 700 : 400), pad = k === 'sub' && i === 1 ? 26 : 0;
        const w = r.span && i === 1 ? C.slice(1, 1 + r.span).reduce((a, c) => a + c.w, 0) : C[i].w; if (r.span && i === 1) skip = r.span - 1;
        txt(fit(t, w - pad, sz, wt), xr - 12 - pad, y + RH / 2, sz, wt, k === 'sub' ? '#55595f' : (C[i].col ? C[i].col(r, t) : '#16181b')); xr -= C[i].w; });
      x.strokeStyle = '#e4e0d8'; x.beginPath(); x.moveTo(M, y + RH); x.lineTo(Wd - M, y + RH); x.stroke(); y += RH; });
    if (pi === pages.length - 1 && endBox) { y += 30; x.fillStyle = endBox.bg || '#16181b'; x.fillRect(M, y, Wd - 2 * M, 96); txt(endBox.label, Wd - M - 24, y + 48, 28, 700, '#fff'); txt(endBox.value, M + 24, y + 48, 36, 800, '#fff', 'left');
      if (endNote) txt(fit(endNote, Wd - 2 * M, 20, 600), Wd - M, y + 140, 20, 600, '#0f6e6e');
      txt('لو فيه أي اختلاف في الأرقام برجاء التواصل مع الحسابات.', Wd - M, BOT - 24, 18, 400, '#6b6f76'); }
    x.fillStyle = '#16181b'; x.fillRect(0, Hd - 150, Wd, 150); txt('تاج جروب للاستيراد والتوزيع', Wd - M, Hd - 112, 24, 800, '#c9772e');
    txt('الإدارة: هادي فراج 01090919115   ·   إبراهيم ناجح 01003771726', Wd - M, Hd - 72, 19, 400, '#f6f4f0'); txt('المحاسب: محمد حسن 01070162012', Wd - M, Hd - 36, 19, 400, '#f6f4f0'); txt('© جميع الحقوق محفوظة', M, Hd - 36, 16, 400, '#9aa0a8', 'left');
    if (pi) pdf.addPage(); pdf.addImage(c.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, 595.28, 841.89); });
  await saveBlob(pdf.output('blob'), file); toast('الملف اتنزل ✓');
}
function stmtPDF(S) {
  const rows = stFlat(S).map(r => ({ k: r.k, span: r.k === 'sub' ? 3 : 0, cells: [r.day || '', r.descr + (r.src ? ' · ' + r.src : ''), N(r.dr) ? money(r.dr) : '', N(r.cr) ? money(r.cr) : '', r.bal != null ? balWord(r.bal) : ''] }));
  rows.push({ k: 'total', cells: ['', 'إجمالي الفترة', money(S.dr), money(S.cr), ''] });
  return pdfPages({ title: 'كشف حساب' + (S.full ? ' تفصيلي' : ''), name: S.a.name, info: (S.f ? `من ${S.f} لحد ${S.t}` : `لحد ${S.t}`) + (S.a.phone ? `  ·  ${S.a.phone}` : ''),
    cols: [{ h: 'التاريخ', w: 150 }, { h: 'البيان', w: 0 }, { h: 'عليه', w: 165 }, { h: 'ليه', w: 165, col: () => '#1f7a3d' }, { h: 'الرصيد', w: 205, b: true }], rows,
    endBox: { label: 'الرصيد النهائي', value: finalWord(S.bal), bg: S.bal > 0.004 ? '#1f7a3d' : S.bal < -0.004 ? '#a3302b' : '#16181b' }, file: `كشف حساب - ${S.a.name} - ${today()}.pdf` });
}
async function docPDF(id) { try {
  const [d] = await q(sb.from('trade_docs').select('*').eq('id', id)); if (!d) return toast('الفاتورة مش موجودة', true);
  const L = await q(sb.rpc('doc_items', { p_doc: id })); let refNo = '';
  if (d.ref_doc) { const r = await q(sb.from('trade_docs').select('no').eq('id', d.ref_doc)); refNo = r[0] ? r[0].no : ''; }
  const lt = i => N(i.cartons) * N(i.per_carton) * N(i.unit_price), tot = L.reduce((a, i) => a + lt(i), 0), ret = d.dir[0] === 'r';
  const rows = L.map(i => ({ cells: [i.name, N(i.cartons), N(i.per_carton), money(i.unit_price), money(N(i.per_carton) * N(i.unit_price)), money(lt(i))] }));
  rows.push({ k: 'total', cells: ['الإجمالي', L.reduce((a, i) => a + N(i.cartons), 0) + ' كرتونة', '', '', '', money(tot)] });
  await pdfPages({ title: `${DIRN[d.dir]} #${d.no}`, name: d.trader, info: [`التاريخ: ${d.day}`, refNo ? `من فاتورة #${refNo}` : '', `بواسطة: ${pname(d.by_worker)}`, d.status === 'wait' ? 'لسه مستنية مراجعة الإدارة' : d.status === 'no' ? 'اترفضت' : ''].filter(Boolean).join('  ·  '),
    cols: [{ h: 'الصنف', w: 0 }, { h: 'الكراتين', w: 140 }, { h: 'عبوة/كرتونة', w: 150 }, { h: 'سعر العبوة', w: 160 }, { h: 'سعر الكرتونة', w: 170 }, { h: 'الإجمالي', w: 190, b: true }], rows,
    endBox: { label: ret ? 'إجمالي المرتجع' : 'إجمالي الفاتورة', value: money(tot) }, file: `${DIRN[d.dir]} ${d.no} - ${d.trader}.pdf` });
} catch (e) { fail(e); } }

/* ---------- حسابي ---------- */
PAGES.me = {
  async load() { const ws = weekStart(); const [H, debt] = await Promise.all([q(sb.from('hr').select('*').eq('worker_id', ME.id).eq('week', ws).order('created_at')), q(sb.rpc('worker_debt', { p_owner: ME.id }))]);
    const P = payCalc(ME.salary, H, ws);
    return `<div class="card" style="text-align:center">${avatar(ME, 96)}<h2 style="margin:8px 0 0">${esc(ME.name)}</h2><div class="meta" dir="ltr">@${esc(ME.username)}</div>
     <label class="btn ghost sm" style="display:inline-flex;margin-top:8px;color:var(--ink)">غيّر الصورة<input type="file" accept="image/*" id="ph" hidden></label></div>
     ${N(ME.salary) || ME.role === 'worker' ? `<div class="card"><h3>حسابي الأسبوع ده</h3><div class="meta">من ${ws} · الحد إجازة</div><table style="margin-top:8px"><tbody>
      <tr><td>المرتب الأسبوعي</td><td class="n">${money(ME.salary)}</td></tr><tr><td>اليومية (÷ 6 أيام)</td><td class="n">${money(P.daily)}</td></tr>
      <tr><td>اشتغلت ${P.days} من 6 أيام</td><td class="n">${money(P.earned)}</td></tr>
      <tr><td>غياب ${P.abs} يوم</td><td class="n out">${P.absA ? '−' + money(P.absA) : money(0)}</td></tr><tr><td>سلف</td><td class="n out">${P.adv ? '−' + money(P.adv) : money(0)}</td></tr><tr><td>خصومات</td><td class="n out">${P.ded ? '−' + money(P.ded) : money(0)}</td></tr></tbody></table>
      <div class="grand"><span>ليك مستحقات لحد النهارده</span><b>${money(P.net)}</b></div>
      ${H.length ? `<div style="margin-top:10px">${H.map(h => `<div class="item"><span>${HRN[h.type]}<div class="meta">${h.day} ${esc(h.note)}</div></span><em class="out">${h.type === 'abs' ? h.val + ' يوم' : '−' + money(h.val)}</em></div>`).join('')}</div>` : ''}</div>` : ''}
     <div class="card click" data-go="wallet"><div class="row"><h3>المديونية</h3><b class="${N(debt) > 0 ? 'out' : ''}" style="margin-inline-start:auto">${N(debt) > 0 ? 'عليك ' + money(debt) : 'مفيش مديونية'}</b></div><div class="meta">المسحوبات الشخصية بتتسجل مديونية ومش بتتخصم من المرتب. التفاصيل في المحفظة ←</div></div>`; },
  bind(el) {
    $$('[data-go]', el).forEach(b => b.onclick = () => go(b.dataset.go));
    $('#ph', el).onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'), z = 160, m = Math.min(img.width, img.height); c.width = c.height = z; c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, z, z); const d = c.toDataURL('image/jpeg', .8);
      act(async () => { await q(sb.rpc('set_my_photo', { p_photo: d })); ME.photo = d; renderShell(); }, 'الصورة اتغيرت'); }; img.src = r.result; }; r.readAsDataURL(f); };
  }
};

/* ---------- المحفظة ---------- */
let wF = 0;
PAGES.wallet = {
  async load() { const d = today(), ws = weekStart();
    const [W, tx, mv, debt, cl] = await Promise.all([walletBal(ME.id), q(sb.from('cash_tx').select('*').eq('worker_id', ME.id).order('created_at', { ascending: false }).limit(100)), q(sb.from('wallet_moves').select('*').eq('owner', ME.id).order('created_at', { ascending: false }).limit(100)), q(sb.rpc('worker_debt', { p_owner: ME.id })), q(sb.from('closings').select('worker_id').eq('worker_id', ME.id).eq('day', d).maybeSingle())]);
    this._W = W; const AW = W.filter(w => w.active), wn = id => (W.find(w => w.id === id) || {}).name || '—';
    const R = [...tx.map(t => ({ at: t.created_at, day: t.day, w: t.wallet_id, s: t.type === 'in' ? 1 : -1, amt: N(t.amount), label: (t.type === 'in' ? 'تحصيل من ' : 'دفع لـ ') + t.trader, note: t.note })),
      ...mv.filter(m => m.type !== 'repay').map(m => ({ at: m.created_at, day: m.day, w: m.wallet_id, s: m.type === 'adj' ? Math.sign(N(m.amount)) : -1, amt: Math.abs(N(m.amount)), label: MV[m.type] + (m.type === 'ho' ? (m.status === 'wait' ? ' (مستني القبول)' : m.status === 'no' ? ' (اترفض)' : ' ✓') : ''), note: m.note, off: m.type === 'ho' && m.status !== 'ok' }))]
      .sort((a, b) => String(b.at).localeCompare(String(a.at)));
    const RF = R.filter(r => !wF || r.w === wF), io = (from, s) => R.filter(r => !r.off && r.day >= from && r.s === s && (!wF || r.w === wF)).reduce((a, r) => a + r.amt, 0);
    const total = AW.reduce((a, w) => a + N(w.balance), 0), D = mv.filter(m => m.type === 'wd' || m.type === 'repay');
    return `<h2>المحفظة</h2><div class="tiles">${AW.map(w => `<div class="tile click ${wF === w.id ? 't-bal' : ''}" data-wf="${w.id}"><span>${esc(w.name)}</span><b>${money(w.balance)}</b>${N(w.pending) ? `<span>منها ${money(w.pending)} مستنية قبول</span>` : ''}</div>`).join('')}
      <div class="tile click ${wF ? '' : 't-bal'}" data-wf="0"><span>الإجمالي (كل الحسابات)</span><b>${money(total)}</b></div></div>
     <div class="tiles"><div class="tile t-in"><span>داخل النهارده</span><b>${money(io(d, 1))}</b></div><div class="tile t-out"><span>خارج النهارده</span><b>${money(io(d, -1))}</b></div><div class="tile t-in"><span>داخل الأسبوع</span><b>${money(io(ws, 1))}</b></div><div class="tile t-out"><span>خارج الأسبوع</span><b>${money(io(ws, -1))}</b></div></div>
     ${cl ? '<p class="meta">اليومية اتقفلت النهارده، مفيش حركات جديدة لحد بكرة.</p>' : `<form class="card" id="fWd"><h3>مسحوبات شخصية</h3><p class="meta">بتتسجل مديونية عليك ومش بتتخصم من المرتب.</p><div class="row wrap">
      <select id="wdW" style="flex:1 1 150px" aria-label="الحساب">${AW.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select><input id="wdA" type="number" step="any" inputmode="decimal" placeholder="المبلغ" style="flex:1 1 110px"><input id="wdN" placeholder="ملاحظة" style="flex:2 1 150px"><button class="btn sm">سجّل</button></div></form>`}
     <div class="card"><div class="row wrap"><h3>الحركات</h3><span class="meta" style="margin-inline-start:auto">${wF ? esc(wn(wF)) : 'كل الحسابات'}</span></div>
      ${RF.map(r => `<div class="item" style="${r.off ? 'opacity:.55' : ''}"><span><b>${esc(r.label)}</b><div class="meta">${r.day} ${tm(r.at)} · ${esc(wn(r.w))}${r.note ? ' · ' + esc(r.note) : ''}</div></span><em class="${r.s > 0 ? 'in' : 'out'}">${r.s > 0 ? '+' : '−'}${money(r.amt)}</em></div>`).join('') || '<div class="empty">مفيش حركات</div>'}</div>
     <div class="card"><div class="row"><h3>المديونية</h3><b class="${N(debt) > 0 ? 'out' : ''}" style="margin-inline-start:auto">${N(debt) > 0 ? 'عليك ' + money(debt) : 'مفيش'}</b></div>
      ${D.map(m => `<div class="item"><span>${MV[m.type]}<div class="meta">${m.day} ${esc(m.note)}</div></span><em class="${m.type === 'repay' ? 'in' : 'out'}">${m.type === 'repay' ? '−' : '+'}${money(m.amount)}</em></div>`).join('') || '<div class="meta">مفيش مسحوبات</div>'}
      <p class="meta">السداد بيتسجل من الإدارة بس.</p></div>`; },
  bind(el) {
    $$('[data-wf]', el).forEach(t => t.onclick = () => { wF = +t.dataset.wf; renderPage(); });
    const f = $('#fWd', el); if (f) f.onsubmit = e => { e.preventDefault(); const v = N($('#wdA', el).value); if (!(v > 0)) return toast('اكتب المبلغ', true);
      act(() => q(sb.rpc('wallet_withdraw', { p_wallet: +$('#wdW', el).value, p_amount: v, p_note: $('#wdN', el).value.trim() })), 'المسحوبات اتسجلت على المديونية'); };
  }
};

/* ---------- الإعدادات ---------- */
PAGES.settings = {
  async load() { const v = getTheme();
    return `<h2>الإعدادات</h2><div class="card"><h3>شكل البرنامج</h3><div class="chips" style="margin-top:8px">${[['auto', 'تلقائي حسب الجهاز'], ['light', '☀️ نهاري'], ['dark', '🌙 ليلي']].map(([k, t]) => `<button data-th="${k}" class="${v === k ? 'on' : ''}">${t}</button>`).join('')}</div><p class="meta">الاختيار بيتحفظ على الجهاز ده بس.</p></div>
     ${isAdmin() ? `<div class="card"><h3>تصدير البيانات</h3><p class="meta">طلّع أي قسم من البرنامج في ملف Excel.</p><button class="btn alt" data-go="a_export">📊 تصدير Excel</button></div>` : ''}
     <form class="card" id="fPw"><h3>تغيير الباسورد</h3><label for="np">الباسورد الجديد</label><input id="np" type="password" dir="ltr" minlength="6" autocomplete="new-password"><button class="btn sm" style="margin-top:10px">غيّر</button></form>`; },
  bind(el) {
    $$('[data-th]', el).forEach(b => b.onclick = () => { try { localStorage.setItem(THEME_KEY, b.dataset.th); } catch (e) {} applyTheme(b.dataset.th); $$('[data-th]', el).forEach(x => x.classList.toggle('on', x === b)); });
    $$('[data-go]', el).forEach(b => b.onclick = () => go(b.dataset.go));
    $('#fPw', el).onsubmit = async e => { e.preventDefault(); const v = $('#np', el).value; if (v.length < 6) return toast('الباسورد لازم 6 حروف على الأقل', true); const { error } = await sb.auth.updateUser({ password: v }); error ? fail(error) : (toast('الباسورد اتغير ✓'), $('#np', el).value = ''); };
  }
};

/* =================== صفحات الإدارة =================== */
async function journalRows(f, t) {
  const [tx, lg, mj, hr, mv, ho] = await Promise.all([
    q(sb.from('cash_tx').select('*').gte('day', f).lte('day', t)), q(sb.from('ledger').select('*').gte('day', f).lte('day', t).in('t', ['coll', 'pay'])),
    q(sb.from('manual_journal').select('*').gte('day', f).lte('day', t)), q(sb.from('hr').select('*').gte('day', f).lte('day', t).eq('type', 'adv')),
    q(sb.from('wallet_moves').select('*').gte('day', f).lte('day', t).in('type', ['wd', 'repay'])),
    q(sb.from('wallet_moves').select('*').eq('type', 'ho').eq('status', 'ok').gte('reviewed_at', addDays(f, -1)).lte('reviewed_at', addDays(t, 2)))]);
  const pn = id => (PARTIES.find(p => p.id === id) || {}).name || '—';
  return [
    ...tx.map(x => ({ day: x.day, dir: x.type, m: x.method, amt: N(x.amount), at: x.created_at, gen: true, drw: false, desc: `${x.type === 'in' ? 'تحصيل من' : 'دفع لـ'} ${x.trader} · ${pname(x.worker_id)}${x.method === 'cash' ? '' : ' · على حساب ' + pname(x.worker_id)}${x.note ? ' · ' + x.note : ''}` })),
    ...lg.map(l => ({ day: l.day, dir: l.t === 'coll' ? 'in' : 'out', m: l.method, amt: N(l.amount), at: l.created_at, gen: true, drw: l.method === 'cash', desc: `${l.t === 'coll' ? 'تحصيل من' : 'دفع لـ'} ${pn(l.party_id)} · الإدارة${l.note ? ' · ' + l.note : ''}` })),
    ...hr.map(h => ({ day: h.day, dir: 'out', m: 'cash', amt: N(h.val), at: h.created_at, gen: true, drw: true, desc: `سلفة لـ ${pname(h.worker_id)}${h.note ? ' · ' + h.note : ''}` })),
    ...mj.map(x => ({ day: x.day, dir: x.dir, m: x.method, amt: N(x.amount), at: x.created_at, gen: true, drw: x.method === 'cash', desc: x.descr + (x.exp ? ' · مصروف: ' + x.exp : ''), mid: x.id, exp: x.exp })),
    ...mv.map(x => ({ day: x.day, dir: x.type === 'repay' ? 'in' : 'out', m: x.method, amt: N(x.amount), at: x.created_at, gen: true, drw: x.type === 'repay' && x.method === 'cash', desc: `${MV[x.type]} · ${pname(x.owner)}${x.note ? ' · ' + x.note : ''}` })),
    ...ho.map(x => ({ day: cairoDay(x.reviewed_at), dir: 'in', m: 'cash', amt: N(x.amount), at: x.reviewed_at, gen: false, drw: true, desc: `تسليم نقدية من ${pname(x.owner)}` })).filter(r => r.day >= f && r.day <= t)
  ].sort((a, b) => String(a.at).localeCompare(String(b.at)));
}
async function drawerDay(d) {
  const dd = await q(sb.from('drawer_days').select('*').eq('day', d).maybeSingle());
  if (dd) return dd; const prev = await q(sb.from('drawer_days').select('*').lt('day', d).eq('closed', true).order('day', { ascending: false }).limit(1));
  return { day: d, carry: prev[0] ? N(prev[0].counted) : 0, closed: false, virgin: true };
}
async function journalData(d) { const [R, D] = await Promise.all([journalRows(d, d), drawerDay(d)]); return { R, D }; }
PAGES.home = {
  async load() { const d = today();
    const [{ R, D }, A, rv, cl] = await Promise.all([journalData(d), q(sb.rpc('party_balances')), sb.from('trade_docs').select('id', { count: 'exact', head: true }).eq('status', 'wait'), sb.from('closings').select('worker_id', { count: 'exact', head: true }).eq('day', d).eq('ok', false)]);
    const ho = await sb.from('wallet_moves').select('id', { count: 'exact', head: true }).eq('type', 'ho').eq('status', 'wait'); cl.count = (cl.count || 0) + (ho.count || 0);
    const ci = R.filter(r => r.drw && r.dir === 'in').reduce((a, r) => a + r.amt, 0), co = R.filter(r => r.drw && r.dir === 'out').reduce((a, r) => a + r.amt, 0);
    const owe = A.filter(a => N(a.net) > 0).reduce((s, a) => s + N(a.net), 0), due = -A.filter(a => N(a.net) < 0).reduce((s, a) => s + N(a.net), 0);
    const qa = (k, t, n) => `<button class="qa" data-go="${k}"><span>${t}</span>${n ? `<span class="badge">${n}</span>` : ''}</button>`;
    return `<h2>أهلاً ${esc(ME.name)}</h2><div class="tiles"><div class="tile t-bal"><span>المفروض في الدرج</span><b>${money(N(D.carry) + ci - co)}</b></div><div class="tile"><span>مستنية مراجعتك</span><b>${(rv.count || 0) + (cl.count || 0)}</b></div>
     <div class="tile t-in"><span>لينا عند السوق</span><b>${money(owe)}</b></div><div class="tile t-out"><span>علينا للسوق</span><b>${money(due)}</b></div></div>
     ${qa('a_review', 'مراجعة الشراء والبيع', rv.count)}${qa('a_cash', 'تسليمات وتقفيلات المسؤولين', cl.count)}${qa('a_inv', 'فواتير التجهيز')}${qa('a_stock', 'المخزن')}${qa('a_profit', 'الربحية')}${qa('st', 'كشوف الحساب')}${qa('a_journal', 'اليومية والدرج')}${qa('a_parties', 'العملاء والموردين')}${qa('a_pay', 'المرتبات والسلف')}${qa('a_users', 'العمال والصلاحيات')}${qa('a_log', 'سجل التعديلات')}`; },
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
    const ids = docs.map(d => d.id); const [items, tot] = ids.length ? await Promise.all([q(sb.from('trade_items').select('*').in('doc_id', ids).order('id')), q(sb.from('trade_totals').select('*').in('id', ids))]) : [[], []];
    const iids = [...new Set(items.map(i => i.item_id).filter(Boolean))], STK = iids.length ? await q(sb.from('items').select('*').in('id', iids)) : [];
    const refIds = [...new Set(docs.map(d => d.ref_doc).filter(Boolean))], REF = refIds.length ? await q(sb.from('trade_docs').select('id,no').in('id', refIds)) : [];
    const ord = { wait: 0, no: 1, ok: 2 }; docs.sort((a, b) => ord[a.status] - ord[b.status]);
    const verb = { sell: 'باع لـ', buy: 'اشترى من', rsell: 'رجّع بضاعة من', rbuy: 'رجّع بضاعة لـ' };
    return `<h2>مراجعة الشراء والبيع</h2><p class="meta">لما تقبل: الفاتورة تتسجل في حساب التاجر، والمخزن يزيد أو يقل لوحده. فاتورة البيع اللي مستنية بتحجز كراتينها من المخزن.</p>
    ${docs.map(d => { const I = items.filter(i => i.doc_id === d.id), wait = d.status === 'wait', out = d.dir === 'sell' || d.dir === 'rbuy', ref = REF.find(r => r.id === d.ref_doc);
      const rowsH = I.map(r => { const it = STK.find(x => x.id === r.item_id), cost = wait ? N(it && it.avg_cost) : N(r.cost), loss = d.dir === 'sell' && cost > 0 && N(r.unit_price) < cost, short = wait && out && it && N(it.stock) < N(r.cartons);
        return `<tr><td>${esc(r.name)}${loss ? ' <span class="chip c-bad">بخسارة</span>' : ''}${short ? ` <span class="chip c-bad">المخزن فيه ${N(it.stock)} بس</span>` : ''}</td><td class="n">${N(r.cartons)}</td><td class="n">${N(r.per_carton)}</td><td class="n">${money(r.unit_price)}</td><td class="n">${money(cartT(r))}</td><td class="n"><b>${money(lineT(r))}</b></td>${d.dir === 'sell' ? `<td class="n ${loss ? 'out' : 'in'}">${cost ? money((N(r.unit_price) - cost) * N(r.cartons) * N(r.per_carton)) : '—'}</td>` : ''}</tr>`; }).join('');
      return `<div class="card" style="${wait ? 'border-color:var(--acc)' : ''}">
     <div class="row wrap"><span class="chip ${DIRC[d.dir]}">${DIRN[d.dir]}</span><h3>${esc(pname(d.by_worker))} ${verb[d.dir]} ${esc(d.trader)}</h3><span class="chip ${STT[d.status][0]}">${STT[d.status][1]}</span><button class="btn ghost sm" data-dpdf="${d.id}" style="margin-inline-start:auto">PDF</button></div>
     <div class="meta">#${d.no} · ${d.day} ${tm(d.created_at)}${ref ? ` · من فاتورة #${ref.no}` : ''}${d.party_id ? '' : ' · <b class="out">مش مربوط بحساب تاجر</b>'}</div>
     <div class="scroll" style="margin-top:8px"><table><thead><tr><th>الصنف</th><th class="n">الكراتين</th><th class="n">عبوة/كرتونة</th><th class="n">سعر العبوة</th><th class="n">سعر الكرتونة</th><th class="n">الإجمالي</th>${d.dir === 'sell' ? '<th class="n">الربح</th>' : ''}</tr></thead><tbody>
     ${rowsH}<tr><td colspan="5"><b>الإجمالي</b></td><td class="n"><b>${money((tot.find(t => t.id === d.id) || {}).total)}</b></td>${d.dir === 'sell' ? '<td></td>' : ''}</tr></tbody></table></div>
     ${wait ? `<div class="row wrap" style="margin-top:10px">${d.party_id ? '' : `<select id="lp${d.id}" style="flex:1 1 180px"><option value="">اربطه بحساب…</option>${PARTIES.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>`}
       <input id="rr${d.id}" placeholder="سبب الرفض (لو هترفض)" style="flex:2 1 200px"><button class="btn alt" data-ok="${d.id}">قبول ✓</button><button class="btn ghost" data-no="${d.id}">رفض</button></div>`
      : `<div class="meta" style="margin-top:6px">${d.status === 'ok' ? 'اتقبلت' : 'اترفضت'} بواسطة ${esc(pname(d.reviewed_by))} ${tm(d.reviewed_at)}${d.reason ? ' · السبب: ' + esc(d.reason) : ''}</div>`}</div>`; }).join('') || '<div class="empty">مفيش فواتير</div>'}`; },
  bind(el) {
    $$('[data-dpdf]', el).forEach(b => b.onclick = () => docPDF(+b.dataset.dpdf));
    $$('[data-ok]', el).forEach(b => b.onclick = () => { const id = +b.dataset.ok, lp = $('#lp' + id, el); const upd = { status: 'ok', reviewed_by: ME.id, reviewed_at: new Date().toISOString() }; if (lp) { if (!lp.value) return toast('اربط الفاتورة بحساب التاجر الأول', true); upd.party_id = +lp.value; }
      act(() => q(sb.from('trade_docs').update(upd).eq('id', id)), 'اتقبلت ✓ والمخزن اتحدّث'); });
    $$('[data-no]', el).forEach(b => b.onclick = () => { const id = +b.dataset.no; act(() => q(sb.from('trade_docs').update({ status: 'no', reason: $('#rr' + id, el).value.trim(), reviewed_by: ME.id, reviewed_at: new Date().toISOString() }).eq('id', id)), 'اترفضت ووصلت للعامل'); });
  }
};

let jTab = 'gen';
PAGES.a_journal = {
  async load() { const d = sub.day || today(); const { R, D } = await journalData(d); this._D = D;
    const cash = R.filter(r => r.drw), ci = cash.filter(r => r.dir === 'in').reduce((a, r) => a + r.amt, 0), co = cash.filter(r => r.dir === 'out').reduce((a, r) => a + r.amt, 0), expect = N(D.carry) + ci - co; this._expect = expect;
    const col = (L, dir, carry) => { const tot = L.reduce((a, r) => a + r.amt, 0) + (carry ? N(D.carry) : 0);
      return `<div class="jcol"><div class="jh ${dir === 'in' ? 'ji' : 'jo'}">${dir === 'in' ? 'الداخل' : 'الخارج'}</div><div class="scroll"><table class="stack"><tbody>
      ${carry ? `<tr class="carry"><td>أول اليوم</td><td><b>المرحّل من اليومية السابقة</b></td><td class="n">${D.closed ? money(D.carry) : `<input id="carry" type="number" step="any" value="${N(D.carry)}" style="max-width:140px;min-height:36px">`}</td></tr>` : ''}
      ${L.map(r => `<tr><td class="meta">${tm(r.at)}</td><td>${esc(r.desc)} <span class="mchip">${MT[r.m]}</span>${r.mid ? ` <button class="x" data-mdel="${r.mid}" aria-label="حذف" style="width:26px;height:26px;font-size:16px">×</button>` : ''}</td><td class="n ${dir}">${money(r.amt)}</td></tr>`).join('')}
      ${!L.length && !carry ? '<tr><td class="empty">مفيش</td></tr>' : ''}</tbody></table></div><div class="jt"><span>الإجمالي</span><b>${money(tot)}</b></div></div>`; };
    const form = `<form class="card" id="fM"><h3>إضافة حركة بإيدك ${jTab === 'drawer' ? '(من الدرج)' : ''}</h3><div class="row wrap" style="margin-top:8px">
      <select id="md" style="flex:1 1 100px"><option value="in">داخل</option><option value="out">خارج</option></select>
      ${jTab === 'drawer' ? '' : `<select id="mm" style="flex:1 1 130px">${Object.entries(MT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>`}
      <select id="mexp" style="flex:1 1 150px" aria-label="نوع المصروف"><option value="">مش مصروف</option>${EXPT.map(e => `<option>${e}</option>`).join('')}</select><input id="mx" placeholder="البيان (مثلاً: نقل بضاعة لأسيوط)" style="flex:3 1 200px"><input id="ma" type="number" step="any" placeholder="المبلغ" style="flex:1 1 110px"><button class="btn sm">سجّل</button></div></form>`;
    return `<div class="row wrap" style="margin-bottom:10px"><h2 style="margin:0">اليومية</h2><input type="date" id="jd" value="${d}" style="max-width:170px">
      <div class="seg" style="margin-inline-start:auto"><button class="btn sm ${jTab === 'gen' ? '' : 'ghost'}" data-j="gen">اليومية العامة</button><button class="btn sm ${jTab === 'drawer' ? '' : 'ghost'}" data-j="drawer">يومية الدرج (نقدية)</button></div></div>
    ${jTab === 'gen' ? `<p class="meta">كل حركات التحصيل والدفع والسلف والمسحوبات والسداد بتتسجل هنا لوحدها، بكل طرق الدفع. (تسليم النقدية بين العامل والمحاسب بيظهر في يومية الدرج بس.)</p>${form}<div class="jgrid">${col(R.filter(r => r.gen && r.dir === 'in'), 'in')}${col(R.filter(r => r.gen && r.dir === 'out'), 'out')}</div>
      <div class="card" style="margin-top:12px"><h3>ملخص حسب طريقة الدفع</h3><table><thead><tr><th>الطريقة</th><th class="n">داخل</th><th class="n">خارج</th><th class="n">الصافي</th></tr></thead><tbody>
      ${Object.entries(MT).map(([k, v]) => { const i = R.filter(r => r.gen && r.m === k && r.dir === 'in').reduce((a, r) => a + r.amt, 0), o = R.filter(r => r.gen && r.m === k && r.dir === 'out').reduce((a, r) => a + r.amt, 0); return i || o ? `<tr><td>${v}</td><td class="n in">${money(i)}</td><td class="n out">${money(o)}</td><td class="n"><b>${money(i - o)}</b></td></tr>` : ''; }).join('')}</tbody></table></div>`
    : `<p class="meta">النقدية اللي دخلت الدرج أو خرجت منه فعلاً: أول سطر المرحّل، وبعده تسليمات العمال اللي قبلتها، وحركات الإدارة النقدية، والسلف، والسداد. تحصيل العامل بيدخل الدرج لما يسلّمهولك.</p>${D.closed ? '' : form}<div class="jgrid">${col(cash.filter(r => r.dir === 'in'), 'in', true)}${col(cash.filter(r => r.dir === 'out'), 'out')}</div>
      <div class="tiles" style="margin-top:12px"><div class="tile t-in"><span>المرحّل + الداخل</span><b>${money(N(D.carry) + ci)}</b></div><div class="tile t-out"><span>الخارج</span><b>${money(co)}</b></div><div class="tile t-bal"><span>المفروض في الدرج</span><b>${money(expect)}</b></div></div>
      <div class="card"><h3>عدّ الدرج آخر اليوم</h3>${D.closed ? `<p class="meta">اتقفلت ${tm(D.closed_at)} بواسطة ${esc(pname(D.closed_by))} · عدّيت ${money(D.counted)} · ${N(D.counted) - expect === 0 ? '<b class="in">مظبوط ✓</b>' : `<b class="out">${N(D.counted) > expect ? 'زيادة' : 'عجز'} ${money(Math.abs(N(D.counted) - expect))}</b>`}<br>هيترحّل للي بعده: <b>${money(D.counted)}</b></p><button class="btn ghost sm" id="reopen">افتح اليومية تاني</button>`
        : `<div class="row wrap"><input type="number" step="any" id="cnt" placeholder="عدّيت كام في الدرج؟" style="flex:1 1 180px"><button class="btn" id="closeD">قفل اليومية ورحّل الرصيد</button></div><div class="meta" id="cntDiff" style="margin-top:6px"></div>`}</div>`}`; },
  bind(el) { const d = sub.day || today(), D = this._D, expect = this._expect;
    $('#jd', el).onchange = e => { sub.day = e.target.value; renderPage(); };
    $$('[data-j]', el).forEach(b => b.onclick = () => { jTab = b.dataset.j; renderPage(); });
    $$('[data-mdel]', el).forEach(b => b.onclick = () => act(() => q(sb.from('manual_journal').delete().eq('id', +b.dataset.mdel)), 'اتمسحت'));
    const f = $('#fM', el); if (f) f.onsubmit = e => { e.preventDefault(); const a = N($('#ma', el).value), x = $('#mx', el).value.trim(); if (!x || !(a > 0)) return toast('اكتب البيان والمبلغ', true);
      const dr = $('#md', el).value, ex = dr === 'out' ? $('#mexp', el).value : ''; act(() => q(sb.from('manual_journal').insert({ dir: dr, method: jTab === 'drawer' ? 'cash' : $('#mm', el).value, descr: x, amount: a, day: d, exp: ex })), ex ? 'اتسجلت في اليومية كمصروف ' + ex : 'اتسجلت في اليومية'); };
    const md = $('#md', el), mx = $('#mexp', el); if (md && mx) { const t = () => mx.classList.toggle('hidden', md.value !== 'out'); md.onchange = t; t(); }
    const c = $('#carry', el); if (c) c.onchange = () => act(() => q(sb.from('drawer_days').upsert({ day: d, carry: N(c.value), closed: false })));
    const n = $('#cnt', el); if (n) n.oninput = () => { const df = N(n.value) - expect; $('#cntDiff', el).innerHTML = n.value === '' ? '' : df === 0 ? '<b class="in">مظبوط ✓</b>' : `<b class="out">${df > 0 ? 'زيادة' : 'عجز'} ${money(Math.abs(df))}</b>`; };
    const cl = $('#closeD', el); if (cl) cl.onclick = () => { if (n.value === '') return toast('اكتب اللي عدّيته الأول', true); act(() => q(sb.from('drawer_days').upsert({ day: d, carry: N(D.carry), closed: true, counted: N(n.value), closed_at: new Date().toISOString(), closed_by: ME.id })), 'اليومية اتقفلت والرصيد اترحّل'); };
    const ro = $('#reopen', el); if (ro) ro.onclick = () => act(() => q(sb.from('drawer_days').update({ closed: false }).eq('day', d)));
  }
};

PAGES.a_cash = {
  async load() { const d = today();
    const [U, W, tx, mv, cl] = await Promise.all([q(sb.from('profiles').select('*').eq('active', true).order('name')), walletBal(null), q(sb.from('cash_tx').select('*').eq('day', d).order('created_at')),
      q(sb.from('wallet_moves').select('*').or(`status.eq.wait,day.eq.${d}`).order('created_at')), q(sb.from('closings').select('*').eq('day', d))]);
    const has = u => W.some(w => w.owner === u.id && w.active && (w.kind !== 'cash' || N(w.balance) || N(w.pending))) || (u.perm && (u.perm.coll || u.perm.pay)) || tx.some(t => t.worker_id === u.id);
    const P = U.filter(has); const wn = id => (W.find(w => w.id === id) || {}).name || '—';
    const pendAll = mv.filter(m => m.type === 'ho' && m.status === 'wait');
    return `<h2>فلوس المسؤولين · ${d}</h2><p class="meta">رصيد كل حساب بيتحسب لوحده من الحركات. النقدية لازم تتسلّملك قبل التقفيل، والمحافظ والبنوك بتراجعها بس.</p>
    ${pendAll.length ? `<div class="card" style="border-color:var(--acc)"><h3>تسليمات نقدية مستنية قبولك (${pendAll.length})</h3>${pendAll.map(m => `<div class="item"><span><b>${esc(pname(m.owner))}</b> بيقول إنه سلّمك<div class="meta">${m.day} ${tm(m.created_at)}${m.note ? ' · ' + esc(m.note) : ''}</div></span><em><b>${money(m.amount)}</b></em><button class="btn alt sm" data-hok="${m.id}">استلمت ✓</button><button class="btn ghost sm" data-hno="${m.id}">رفض</button></div>`).join('')}</div>` : ''}
    ${P.map(u => { const UW = W.filter(w => w.owner === u.id && w.active), L = tx.filter(t => t.worker_id === u.id), M = mv.filter(m => m.owner === u.id && m.day === d), c = cl.find(x => x.worker_id === u.id), tot = UW.reduce((a, w) => a + N(w.balance), 0);
      return `<div class="card"><div class="row wrap">${avatar(u)}<h3>${esc(u.name)}</h3><span style="margin-inline-start:auto"><span class="meta">إجمالي اللي معاه</span> <b>${money(tot)}</b></span></div>
       <div class="scroll"><table><thead><tr><th>الحساب</th><th class="n">الرصيد</th><th>ظبّط الرصيد (الرقم الصح)</th></tr></thead><tbody>
       ${UW.map(w => `<tr><td>${esc(w.name)}${N(w.pending) ? `<div class="meta">منها ${money(w.pending)} مستنية قبول</div>` : ''}</td><td class="n"><b class="${N(w.balance) < 0 ? 'out' : ''}">${money(w.balance)}</b></td>
        <td><div class="row"><input type="number" step="any" id="adj${w.id}" placeholder="${N(w.balance)}" style="min-height:36px;max-width:130px"><button class="btn ghost sm" data-adj="${w.id}" data-cur="${N(w.balance)}">ظبّط</button></div></td></tr>`).join('')}</tbody></table></div>
       ${L.length ? `<div class="scroll" style="margin-top:8px"><table class="stack"><thead><tr><th>الوقت</th><th>النوع</th><th>التاجر</th><th>الحساب</th><th class="n">المبلغ</th><th></th></tr></thead><tbody>${L.map(t => `<tr><td>${tm(t.created_at)}</td><td class="${t.type}">${t.type === 'in' ? 'تحصيل' : 'دفع'}</td><td>${esc(t.trader)}${t.party_id ? '' : ' <span class="chip c-bad">مش مربوط</span>'}${t.note ? `<div class="meta">${esc(t.note)}</div>` : ''}</td><td>${esc(wn(t.wallet_id))}</td><td class="n ${t.type}">${money(t.amount)}</td><td><button class="x" data-txdel="${t.id}" aria-label="حذف">×</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="meta" style="margin-top:6px">مفيش تحصيل أو دفع النهارده</div>'}
       ${M.length ? `<div style="margin-top:6px">${M.map(m => `<div class="item"><span>${MV[m.type]}${m.type === 'ho' ? (m.status === 'wait' ? ' (مستني)' : m.status === 'no' ? ' (اترفض)' : ' ✓') : ''}<div class="meta">${tm(m.created_at)} · ${esc(wn(m.wallet_id))} ${esc(m.note)}</div></span><em>${m.type === 'adj' && N(m.amount) > 0 ? '+' : '−'}${money(Math.abs(N(m.amount)))}</em><button class="x" data-mvdel="${m.id}" aria-label="حذف">×</button></div>`).join('')}</div>` : ''}
       <div class="tbal">${c ? `قفل اليومية ${tm(c.created_at)} ${c.ok ? '· <b class="in">راجعت الحسابات ✓</b>' : `<button class="btn alt sm" data-ok="${u.id}">تمام، راجعت الحسابات</button> <button class="btn ghost sm" data-undo="${u.id}">افتحله اليومية تاني</button>`}` : 'لسه ما قفلش اليومية'}</div></div>`; }).join('') || '<div class="empty">مفيش حد معاه حسابات أو صلاحية تحصيل ودفع</div>'}`; },
  bind(el) { const d = today(), now = () => new Date().toISOString();
    $$('[data-hok]', el).forEach(b => b.onclick = () => act(() => q(sb.from('wallet_moves').update({ status: 'ok', reviewed_by: ME.id, reviewed_at: now() }).eq('id', +b.dataset.hok)), 'استلمت ✓ والمبلغ دخل الدرج'));
    $$('[data-hno]', el).forEach(b => b.onclick = () => act(() => q(sb.from('wallet_moves').update({ status: 'no', reviewed_by: ME.id, reviewed_at: now() }).eq('id', +b.dataset.hno)), 'اترفض، والمبلغ رجع في نقدية العامل'));
    $$('[data-adj]', el).forEach(b => b.onclick = () => { const id = +b.dataset.adj, inp = $('#adj' + id, el); if (inp.value === '') return toast('اكتب الرصيد الصح', true); const diff = +(N(inp.value) - N(b.dataset.cur)).toFixed(2); if (!diff) return toast('الرصيد مظبوط أصلاً');
      const w = { id }; act(async () => { const [x] = await q(sb.from('wallets').select('owner,kind').eq('id', id)); await q(sb.from('wallet_moves').insert({ owner: x.owner, wallet_id: id, type: 'adj', method: x.kind, amount: diff, note: 'تظبيط رصيد' })); }, 'الرصيد اتظبط'); });
    $$('[data-ok]', el).forEach(b => b.onclick = () => act(() => q(sb.from('closings').update({ ok: true, approved_by: ME.id, approved_at: now() }).eq('worker_id', b.dataset.ok).eq('day', d)), 'تمام ✓'));
    $$('[data-undo]', el).forEach(b => b.onclick = () => act(() => q(sb.from('closings').delete().eq('worker_id', b.dataset.undo).eq('day', d)), 'اليومية اتفتحت للعامل تاني'));
    const sure = (b, fn, msg) => { if (b.dataset.sure) act(fn, msg); else { b.dataset.sure = 1; b.textContent = '؟'; b.style.color = 'var(--bad)'; toast('دوس تاني للتأكيد'); } };
    $$('[data-txdel]', el).forEach(b => b.onclick = () => sure(b, () => q(sb.from('cash_tx').delete().eq('id', +b.dataset.txdel)), 'اتمسحت'));
    $$('[data-mvdel]', el).forEach(b => b.onclick = () => sure(b, () => q(sb.from('wallet_moves').delete().eq('id', +b.dataset.mvdel)), 'اتمسحت'));
  }
};

let pFil = 'all', pQ = '';
PAGES.a_parties = {
  async load() {
    if (sub.pid) { const p = PARTIES.find(x => x.id === sub.pid); if (!p) { sub = {}; return this.load(); }
      const [full, lg] = await Promise.all([q(sb.from('parties').select('*').eq('id', p.id).single()), q(sb.from('ledger').select('*').eq('party_id', p.id).order('created_at', { ascending: false }))]);
      const S = await statement(p.id); this._S = S; const a = S.a;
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
       ${stOptsHTML()}${stmtHTML(S)}
       <div class="card"><h3>حركات الإدارة على الحساب</h3>${lg.map(l => `<div class="item"><span>${TY[l.t]} · ${MT[l.method]}<div class="meta">${l.day} ${esc(l.note)}</div></span><em>${money(l.amount)}</em><button class="x" data-ldel="${l.id}" aria-label="حذف">×</button></div>`).join('') || '<div class="empty">مفيش</div>'}</div>`; }
    const A = await q(sb.rpc('party_balances')); const L = A.filter(p => (pFil === 'all' || (pFil === 'c' ? p.kind !== 's' : p.kind !== 'c')) && p.name.includes(pQ.trim()));
    return `<div class="row wrap" style="margin-bottom:10px"><h2 style="margin:0">العملاء والموردين</h2><div class="seg" style="margin-inline-start:auto">${[['c', 'العملاء'], ['s', 'الموردين'], ['all', 'الكل']].map(([k, v]) => `<button class="btn sm ${pFil === k ? '' : 'ghost'}" data-pf="${k}">${v}</button>`).join('')}</div></div>
     <input id="pq" value="${esc(pQ)}" placeholder="🔍 دوّر على اسم" style="margin-bottom:10px">
     <div class="card scroll"><table class="stack"><thead><tr><th>الاسم</th><th>النوع</th><th class="n">كعميل (عليه)</th><th class="n">كمورد (ليه)</th><th class="n">الصافي</th></tr></thead><tbody>
     ${L.map(p => `<tr class="click" data-pid="${p.id}"><td><b>${esc(p.name)}</b></td><td><span class="chip ${KINDC[p.kind]}">${KIND[p.kind]}</span></td><td class="n">${p.kind === 's' ? '—' : money(p.cb)}</td><td class="n">${p.kind === 'c' ? '—' : money(p.sb)}</td><td class="n ${N(p.net) > 0 ? 'in' : N(p.net) < 0 ? 'out' : ''}">${netTxt(p.net)}</td></tr>`).join('') || '<tr><td class="empty" colspan="5">مفيش أسماء</td></tr>'}</tbody></table></div>
     <form class="card" id="fP"><h3>إضافة عميل أو مورد</h3><div class="row wrap" style="margin-top:8px"><input id="pn" placeholder="الاسم" style="flex:2 1 180px"><input id="pph" placeholder="التليفون" dir="ltr" style="flex:1 1 130px">
      <select id="pk" style="flex:1 1 150px"><option value="c">عميل</option><option value="s">مورد (بيتسجل عميل ومورد)</option></select><input id="po" type="number" step="any" placeholder="رصيد أول المدة" style="flex:1 1 140px"><button class="btn sm">ضيف</button></div>
      <p class="meta">المورد الجديد بيتسجل "عميل + مورد" على طول، عشان لو بعناله حاجة تتخصم من حسابه. العميل بيتسجل عميل بس، وتقدر تغيّر النوع بعدين من صفحته. رصيد أول المدة: للعميل "عليه لينا"، وللمورد "ليه عندنا".</p></form>`; },
  bind(el) {
    if (sub.pid) { const id = sub.pid;
      $('#back', el).onclick = () => go('a_parties');
      $('#fE', el).onsubmit = e => { e.preventDefault(); act(async () => { await q(sb.from('parties').update({ name: $('#eN', el).value.trim(), phone: $('#eP', el).value.trim(), kind: $('#eK', el).value, open_c: N($('#eC', el).value), open_s: N($('#eS', el).value) }).eq('id', id)); await loadRefs(); }, 'اتحفظ ✓'); };
      $('#fL', el).onsubmit = e => { e.preventDefault(); const v = N($('#la', el).value); if (!(v > 0)) return toast('اكتب المبلغ', true); act(() => q(sb.from('ledger').insert({ party_id: id, t: $('#lt', el).value, method: $('#lm', el).value, amount: v, note: $('#ln', el).value.trim() })), 'الحركة اتسجلت'); };
      $$('[data-ldel]', el).forEach(b => b.onclick = () => { if (b.dataset.sure) act(() => q(sb.from('ledger').delete().eq('id', +b.dataset.ldel)), 'اتمسحت'); else { b.dataset.sure = 1; b.textContent = '؟'; b.style.color = 'var(--bad)'; toast('دوس تاني للتأكيد'); } });
      bindStOpts(el, this._S); return; }
    $$('[data-pf]', el).forEach(b => b.onclick = () => { pFil = b.dataset.pf; renderPage(); });
    let h; $('#pq', el).oninput = e => { pQ = e.target.value; clearTimeout(h); h = setTimeout(renderPage, 250); };
    $$('[data-pid]', el).forEach(r => r.onclick = () => go('a_parties', { pid: +r.dataset.pid }));
    $('#fP', el).onsubmit = e => { e.preventDefault(); const n = $('#pn', el).value.trim(); if (!n) return toast('اكتب الاسم', true); const k = $('#pk', el).value, o = N($('#po', el).value);
      act(async () => { const [p] = await q(sb.from('parties').insert({ name: n, phone: $('#pph', el).value.trim(), kind: k === 's' ? 'b' : 'c', open_c: k === 's' ? 0 : o, open_s: k === 's' ? o : 0 }).select()); await loadRefs(); sub = { pid: p.id }; }, 'اتضاف ✓'); };
  }
};

PAGES.a_pay = {
  async load() { const ws = sub.week || weekStart(); const [W, H] = await Promise.all([q(sb.from('profiles').select('*').eq('active', true).order('role').order('name')), q(sb.from('hr').select('*').eq('week', ws).order('created_at'))]);
    const debts = await Promise.all(W.map(w => q(sb.rpc('worker_debt', { p_owner: w.id })).catch(() => 0)));
    return `<div class="row wrap" style="margin-bottom:6px"><h2 style="margin:0">المرتبات والسلف</h2><span class="meta">أسبوع ${ws}</span></div><p class="meta">الأسبوع 6 أيام شغل والحد إجازة. المستحقات بتزيد يومية كل يوم لحد ما توصل للمرتب كامل آخر الأسبوع. السلفة بتتخصم من المستحقات ومن الدرج. المسحوبات الشخصية مديونية لوحدها ومش بتتخصم من المرتب.</p>
    ${W.map((w, i) => { const L = H.filter(h => h.worker_id === w.id), P = payCalc(w.salary, L, ws), debt = N(debts[i]);
      return `<div class="card"><div class="row wrap">${avatar(w)}<h3>${esc(w.name)}</h3>${w.role === 'admin' ? `<span class="chip c-done">${esc(w.title || 'الإدارة')}</span>` : ''}<span class="meta" style="margin-inline-start:auto">المرتب الأسبوعي</span><input type="number" step="any" data-sal="${w.id}" value="${N(w.salary)}" style="max-width:120px"></div>
       <div class="tiles"><div class="tile"><span>اليومية · اشتغل ${P.days} من 6</span><b>${money(P.earned)}</b></div><div class="tile t-out"><span>غياب ${P.abs} يوم</span><b>${money(P.absA)}</b></div><div class="tile t-out"><span>سلف + خصومات</span><b>${money(P.adv + P.ded)}</b></div><div class="tile t-bal"><span>مستحقاته لحد النهارده</span><b>${money(P.net)}</b></div></div>
       <div class="row wrap"><select data-ht="${w.id}" style="flex:1 1 100px"><option value="adv">سلفة</option><option value="ded">خصم</option><option value="abs">غياب</option></select><input data-hv="${w.id}" type="number" step="any" placeholder="المبلغ / عدد الأيام" style="flex:1 1 120px"><input data-hn="${w.id}" placeholder="ملاحظة" style="flex:2 1 140px"><button class="btn sm" data-hadd="${w.id}">سجّل</button></div>
       ${L.length ? `<table style="margin-top:8px"><tbody>${L.map(h => `<tr><td>${h.day}</td><td class="out">${HRN[h.type]}</td><td>${esc(h.note)}</td><td class="n out">${h.type === 'abs' ? h.val + ' يوم' : money(h.val)}</td><td><button class="x" data-hdel="${h.id}" aria-label="حذف">×</button></td></tr>`).join('')}</tbody></table>` : ''}
       <div class="tbal row wrap" style="margin-top:10px"><span>المديونية: <b class="${debt > 0 ? 'out' : ''}">${money(debt)}</b></span>
        <span class="row" style="margin-inline-start:auto;flex-wrap:wrap"><input type="number" step="any" id="rp${w.id}" placeholder="مبلغ السداد" style="max-width:130px;min-height:36px"><select id="rm${w.id}" style="max-width:130px;min-height:36px">${Object.entries(MT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button class="btn alt sm" data-rp="${w.id}">سداد مديونية</button></span></div></div>`; }).join('') || '<div class="empty">مفيش حسابات</div>'}`; },
  bind(el) {
    $$('[data-sal]', el).forEach(i => i.onchange = () => act(() => q(sb.from('profiles').update({ salary: N(i.value) }).eq('id', i.dataset.sal)), 'المرتب اتحفظ'));
    $$('[data-hadd]', el).forEach(b => b.onclick = () => { const id = b.dataset.hadd, v = N($(`[data-hv="${id}"]`, el).value), t = $(`[data-ht="${id}"]`, el).value; if (!(v > 0)) return toast('اكتب المبلغ أو عدد الأيام', true);
      act(() => q(sb.from('hr').insert({ worker_id: id, type: t, val: v, note: $(`[data-hn="${id}"]`, el).value.trim() })), t === 'adv' ? 'السلفة اتسجلت واتخصمت من الدرج' : 'اتسجل'); });
    $$('[data-hdel]', el).forEach(b => b.onclick = () => act(() => q(sb.from('hr').delete().eq('id', +b.dataset.hdel)), 'اتمسح'));
    $$('[data-rp]', el).forEach(b => b.onclick = () => { const id = b.dataset.rp, v = N($('#rp' + id, el).value); if (!(v > 0)) return toast('اكتب مبلغ السداد', true);
      act(() => q(sb.from('wallet_moves').insert({ owner: id, type: 'repay', method: $('#rm' + id, el).value, amount: v, note: '' })), 'السداد اتسجل'); });
  }
};

let newW = PRESETS.map(([name, kind], i) => ({ name, kind, opening: '', on: i === 0 }));
PAGES.a_users = {
  async load() {
    if (sub.uid) { const [[u], W] = await Promise.all([q(sb.from('profiles').select('*').eq('id', sub.uid)), q(sb.rpc('wallet_balances', { p_owner: sub.uid }))]);
      if (!u) { sub = {}; return this.load(); }
      return `<button class="btn ghost sm" id="back">→ رجوع</button><div class="row wrap" style="margin:12px 0">${avatar(u)}<h2 style="margin:0">حسابات ${esc(u.name)}</h2></div>
       <div class="card"><h3>المحافظ والحسابات</h3><div class="scroll"><table><thead><tr><th>الاسم</th><th>النوع</th><th class="n">رصيد أول المدة</th><th class="n">الرصيد دلوقتي</th><th></th></tr></thead><tbody>
       ${W.map(w => `<tr style="${w.active ? '' : 'opacity:.5'}"><td><input id="wn${w.id}" value="${esc(w.name)}" style="min-height:36px;min-width:120px"></td><td>${WK[w.kind]}</td><td><input id="wo${w.id}" type="number" step="any" value="${N(w.opening)}" style="min-height:36px;max-width:120px"></td><td class="n"><b>${money(w.balance)}</b></td>
        <td><div class="row"><button class="btn sm" data-ws="${w.id}">حفظ</button><button class="btn ghost sm" data-wa="${w.id}" data-v="${w.active ? 0 : 1}">${w.active ? 'وقّف' : 'فعّل'}</button></div></td></tr>`).join('')}</tbody></table></div>
        <form id="fNW" class="row wrap" style="margin-top:10px"><input id="nwN" placeholder="اسم الحساب (مثلاً: بنك القاهرة)" style="flex:2 1 160px"><select id="nwK" style="flex:1 1 120px">${Object.entries(WK).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input id="nwO" type="number" step="any" placeholder="رصيد أول المدة" style="flex:1 1 120px"><button class="btn sm">+ ضيف حساب</button></form>
        <p class="meta">تغيير "رصيد أول المدة" بيغيّر الرصيد كله. لو عايز تظبط رصيد النهارده بس، استخدم "ظبّط" من صفحة فلوس المسؤولين.</p></div>
       <form class="card" id="fDebt"><h3>مديونية أول المدة</h3><div class="row wrap"><input id="dOpen" type="number" step="any" value="${N(u.debt_open)}" style="flex:1 1 140px"><button class="btn sm">حفظ</button></div><p class="meta">المديونية اللي على ${esc(u.name)} من قبل البرنامج. المسحوبات الجديدة بتتزود عليها لوحدها.</p></form>`; }
    const U = await q(sb.from('profiles').select('*').order('role').order('name'));
    const chips = (u, k) => `<label class="pchip ${u && u.perm && u.perm[k] ? 'on' : ''}"><input type="checkbox" ${u ? `data-pu="${u.id}"` : 'data-nk'} data-k="${k}" ${u && u.perm && u.perm[k] ? 'checked' : ''}>${PRN[k]}</label>`;
    const groups = u => PG.map(([g, ks]) => `<div style="margin-top:6px"><span class="meta">${g}</span><div class="chips">${ks.map(k => chips(u, k)).join('')}</div></div>`).join('');
    return `<div class="grid2"><form class="card" id="fW"><h2>حساب جديد</h2>
      <label for="wn">الاسم</label><input id="wn" required><label for="wu">اسم الدخول (إنجليزي)</label><input id="wu" required dir="ltr" autocapitalize="none" placeholder="youssef">
      <label for="wp">الباسورد (6 حروف على الأقل)</label><input id="wp" type="text" required dir="ltr" minlength="6" autocomplete="off">
      <label for="wr">النوع</label><select id="wr"><option value="worker">عامل</option><option value="admin">إدارة (صلاحيات كاملة)</option></select>
      <label for="wt">الوظيفة (اختياري)</label><input id="wt" placeholder="مثلاً: مسؤول تحصيل">
      <div id="wPerms"><label>الصلاحيات</label>${groups(null)}</div>
      <label>المحافظ والحسابات اللي معاه، ورصيد أول المدة لكل واحد</label>
      <div id="nwList">${newW.map((w, i) => `<div class="row" style="margin-bottom:6px"><label class="chk" style="margin:0;flex:1 1 140px"><input type="checkbox" data-nw="${i}" ${w.on ? 'checked' : ''} ${i === 0 ? 'disabled' : ''}>${w.custom ? `<input data-nwn="${i}" value="${esc(w.name)}" placeholder="اسم الحساب" style="min-height:36px">` : esc(w.name)}</label>${w.custom ? `<select data-nwk="${i}" style="max-width:120px;min-height:36px">${Object.entries(WK).map(([k, v]) => `<option value="${k}" ${w.kind === k ? 'selected' : ''}>${v}</option>`).join('')}</select>` : ''}<input data-nwo="${i}" type="number" step="any" value="${esc(w.opening)}" placeholder="رصيد أول المدة" style="max-width:140px;min-height:36px" ${w.on ? '' : 'disabled'}></div>`).join('')}</div>
      <button type="button" class="btn ghost sm" id="nwAdd">+ حساب تاني</button>
      <label for="wd">مديونية أول المدة (لو عليه فلوس من قبل البرنامج)</label><input id="wd" type="number" step="any" placeholder="0">
      <div class="err" id="wErr"></div><button class="btn full" id="wSave">اعمل الحساب</button>
      <p class="meta">ادّي العامل اسم الدخول والباسورد، ويقدر يغير الباسورد من الإعدادات.</p></form>
     <div>${U.map(u => `<div class="card" style="${u.active ? '' : 'opacity:.6'}"><div class="row wrap">${avatar(u)}<div><h3>${esc(u.name)}</h3><div class="meta" dir="ltr" style="text-align:end">@${esc(u.username)}</div></div>
       <span class="chip ${u.role === 'admin' ? 'c-done' : 'c-new'}" style="margin-inline-start:auto">${u.role === 'admin' ? 'إدارة · كل الصلاحيات' : esc(u.title || 'عامل')}</span></div>
       ${u.role === 'worker' ? groups(u) : ''}
       <div class="row wrap" style="margin-top:8px"><button class="btn ghost sm" data-wl="${u.id}">💼 الحسابات والمديونية</button>${u.id !== ME.id ? `<button class="btn ghost sm" data-act="${u.id}" data-v="${u.active ? 0 : 1}">${u.active ? 'وقّف الحساب' : 'فعّل الحساب'}</button>` : ''}</div></div>`).join('')}</div></div>`; },
  bind(el) {
    if (sub.uid) { const uid = sub.uid;
      $('#back', el).onclick = () => go('a_users');
      $$('[data-ws]', el).forEach(b => b.onclick = () => { const id = +b.dataset.ws; act(() => q(sb.from('wallets').update({ name: $('#wn' + id, el).value.trim() || 'حساب', opening: N($('#wo' + id, el).value) }).eq('id', id)), 'اتحفظ'); });
      $$('[data-wa]', el).forEach(b => b.onclick = () => act(() => q(sb.from('wallets').update({ active: b.dataset.v === '1' }).eq('id', +b.dataset.wa)), 'اتحفظ'));
      $('#fNW', el).onsubmit = e => { e.preventDefault(); const n = $('#nwN', el).value.trim(); if (!n) return toast('اكتب اسم الحساب', true); act(() => q(sb.from('wallets').insert({ owner: uid, name: n, kind: $('#nwK', el).value, opening: N($('#nwO', el).value) })), 'الحساب اتضاف'); };
      $('#fDebt', el).onsubmit = e => { e.preventDefault(); act(() => q(sb.from('profiles').update({ debt_open: N($('#dOpen', el).value) }).eq('id', uid)), 'اتحفظ'); };
      return; }
    $$('[data-pu]', el).forEach(c => c.onchange = async () => { const id = c.dataset.pu; c.parentElement.classList.toggle('on', c.checked);
      act(async () => { const u = await q(sb.from('profiles').select('perm').eq('id', id).single()); const perm = { ...(u.perm || {}), [c.dataset.k]: c.checked }; await q(sb.from('profiles').update({ perm }).eq('id', id)); }, `${c.checked ? 'اتفتحت' : 'اتقفلت'} صلاحية "${PRN[c.dataset.k]}"`); });
    $$('[data-nk]', el).forEach(c => c.onchange = () => c.parentElement.classList.toggle('on', c.checked));
    $('#wr', el).onchange = e => $('#wPerms', el).classList.toggle('hidden', e.target.value === 'admin');
    $$('[data-act]', el).forEach(b => b.onclick = () => act(() => q(sb.from('profiles').update({ active: b.dataset.v === '1' }).eq('id', b.dataset.act)), 'اتحفظ'));
    $$('[data-wl]', el).forEach(b => b.onclick = () => go('a_users', { uid: b.dataset.wl }));
    $$('[data-nw]', el).forEach(c => c.onchange = () => { newW[+c.dataset.nw].on = c.checked; const o = $(`[data-nwo="${c.dataset.nw}"]`, el); o.disabled = !c.checked; });
    $$('[data-nwo]', el).forEach(i => i.oninput = () => newW[+i.dataset.nwo].opening = i.value);
    $$('[data-nwn]', el).forEach(i => i.oninput = () => newW[+i.dataset.nwn].name = i.value);
    $$('[data-nwk]', el).forEach(s => s.onchange = () => newW[+s.dataset.nwk].kind = s.value);
    $('#nwAdd', el).onclick = () => { newW.push({ name: '', kind: 'bank', opening: '', on: true, custom: true }); renderPage(); };
    $('#fW', el).onsubmit = async e => { e.preventDefault(); const btn = $('#wSave', el), er = $('#wErr', el); er.textContent = '';
      const name = $('#wn', el).value.trim(), user = $('#wu', el).value.trim().toLowerCase(), pass = $('#wp', el).value, role = $('#wr', el).value;
      if (!/^[a-z0-9._-]{2,30}$/.test(user)) return er.textContent = 'اسم الدخول بالإنجليزي من غير مسافات';
      if (pass.length < 6) return er.textContent = 'الباسورد لازم 6 حروف على الأقل';
      const perm = {}; $$('[data-nk]', el).forEach(c => perm[c.dataset.k] = c.checked); btn.disabled = true;
      try { const tmp = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'taj-tmp' } });
        const r = await tmp.auth.signUp({ email: emailOf(user), password: pass }); if (r.error) throw r.error; if (!r.data.user) throw new Error('معرفتش أعمل الحساب');
        const id = r.data.user.id;
        await q(sb.from('profiles').insert({ id, name, username: user, role, title: $('#wt', el).value.trim() || (role === 'admin' ? 'الإدارة' : ''), perm: role === 'admin' ? {} : perm, debt_open: N($('#wd', el).value) }));
        const cashOpen = N(newW[0].opening); if (cashOpen) await q(sb.from('wallets').update({ opening: cashOpen }).eq('owner', id).eq('kind', 'cash'));
        const extra = newW.slice(1).filter(w => w.on && String(w.name).trim()).map(w => ({ owner: id, name: String(w.name).trim(), kind: w.kind, opening: N(w.opening) }));
        if (extra.length) await q(sb.from('wallets').insert(extra));
        newW = PRESETS.map(([name, kind], i) => ({ name, kind, opening: '', on: i === 0 }));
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

/* ---------- المخزن ---------- */
let skQ = '', skImp = null;
const SK_HEAD = ['اسم الصنف', 'عبوة في الكرتونة', 'عدد الكراتين', 'تكلفة العبوة'];
PAGES.a_stock = {
  async load() {
    const [I, W] = await Promise.all([q(sb.from('items').select('*').order('name').order('per_carton')), q(sb.from('trade_docs').select('id').eq('status', 'wait').in('dir', ['sell', 'rbuy']))]);
    const WI = W.length ? await q(sb.from('trade_items').select('item_id,cartons').in('doc_id', W.map(d => d.id))) : [];
    const res = id => WI.filter(x => x.item_id === id).reduce((a, x) => a + N(x.cartons), 0), val = i => N(i.stock) * N(i.per_carton) * N(i.avg_cost);
    const L = I.filter(i => i.name.includes(skQ.trim()));
    return `<h2>المخزن</h2><div class="tiles"><div class="tile"><span>أصناف فيها بضاعة</span><b>${I.filter(i => N(i.stock) > 0).length}</b></div><div class="tile t-bal"><span>إجمالي الكراتين</span><b>${I.reduce((a, i) => a + N(i.stock), 0).toLocaleString('en-US')}</b></div><div class="tile t-in"><span>قيمة المخزن بالتكلفة</span><b>${money(I.reduce((a, i) => a + val(i), 0))}</b></div></div>
     ${skImp ? `<div class="card" style="border-color:var(--acc)"><h3>مراجعة ملف المخزن قبل التسجيل (${skImp.ok.length} صنف)</h3>${skImp.bad.length ? `<p class="warn">${skImp.bad.length} سطر فيهم خانة ناقصة أو غلط وهيتسابوا: صفوف ${skImp.bad.slice(0, 15).join('، ')}${skImp.bad.length > 15 ? '…' : ''}</p>` : ''}
       <div class="scroll"><table><thead><tr><th>الصنف</th><th class="n">عبوة</th><th class="n">الكراتين</th><th class="n">تكلفة العبوة</th><th></th></tr></thead><tbody>${skImp.ok.slice(0, 60).map(r => `<tr><td>${esc(r.name)}</td><td class="n">${r.per_carton}</td><td class="n">${r.stock}</td><td class="n">${money(r.avg_cost)}</td><td>${I.some(i => i.name === r.name && N(i.per_carton) === r.per_carton) ? '<span class="chip c-acc">موجود، هيتعدل</span>' : '<span class="chip c-done">جديد</span>'}</td></tr>`).join('')}${skImp.ok.length > 60 ? `<tr><td colspan="5" class="meta">و ${skImp.ok.length - 60} صنف كمان…</td></tr>` : ''}</tbody></table></div>
       <div class="row wrap" style="margin-top:10px"><button class="btn alt" id="impOk">تمام، سجّل الرصيد ده</button><button class="btn ghost" id="impNo">إلغاء</button></div><p class="meta">الصنف الموجود قبل كده رصيده وتكلفته هيتغيروا للي في الملف.</p></div>` : ''}
     <div class="card"><h3>رصيد أول المدة من Excel</h3><p class="meta">نزّل النموذج، املاه (اسم الصنف، عبوة في الكرتونة، عدد الكراتين، تكلفة العبوة)، وارفعه هنا.</p><div class="row wrap"><button class="btn ghost sm" id="skTpl">⬇️ نزّل النموذج الفاضي</button><label class="btn sm" style="display:inline-flex">⬆️ ارفع ملف المخزن<input type="file" id="skFile" accept=".xlsx,.xls,.csv" hidden></label></div></div>
     <input id="skq" value="${esc(skQ)}" placeholder="🔍 دوّر على صنف" style="margin:10px 0">
     <div class="card scroll"><table class="stack"><thead><tr><th>الصنف</th><th class="n">عبوة/كرتونة</th><th class="n">الرصيد</th><th class="n">محجوز</th><th class="n">متاح</th><th class="n">تكلفة العبوة</th><th class="n">القيمة</th><th>جرد / تعديل</th></tr></thead><tbody>
     ${L.map(i => `<tr style="${i.active ? '' : 'opacity:.55'}"><td><b>${esc(i.name)}</b></td><td class="n">${N(i.per_carton)}</td><td class="n"><b>${N(i.stock)}</b></td><td class="n">${res(i.id) || ''}</td><td class="n">${N(i.stock) - res(i.id)}</td><td class="n">${money(i.avg_cost)}</td><td class="n">${money(val(i))}</td>
      <td><div class="row"><input id="sk${i.id}" type="number" step="any" value="${N(i.stock)}" aria-label="الرصيد" style="max-width:90px;min-height:36px"><input id="sc${i.id}" type="number" step="any" value="${N(i.avg_cost)}" aria-label="تكلفة العبوة" style="max-width:100px;min-height:36px"><button class="btn ghost sm" data-isv="${i.id}">حفظ</button></div></td></tr>`).join('') || '<tr><td class="empty" colspan="8">المخزن فاضي. ضيف أصناف أو ارفع ملف Excel.</td></tr>'}</tbody></table></div>
     <form class="card" id="fSk"><h3>إضافة صنف بإيدك</h3><div class="row wrap" style="margin-top:8px"><input id="skn" placeholder="اسم الصنف" style="flex:2 1 170px"><input id="skp" type="number" step="any" placeholder="عبوة في الكرتونة" style="flex:1 1 120px"><input id="skc" type="number" step="any" placeholder="عدد الكراتين" style="flex:1 1 110px"><input id="sku" type="number" step="any" placeholder="تكلفة العبوة" style="flex:1 1 110px"><button class="btn sm">ضيف</button></div>
      <p class="meta">الصنف بيتعرف باسمه + عدد العبوات في الكرتونة. نفس الاسم بعبوة مختلفة يبقى صنف تاني. المشتريات المقبولة بتزوّد المخزن وتحسب متوسط التكلفة لوحدها.</p></form>`; },
  bind(el) {
    let h; $('#skq', el).oninput = e => { skQ = e.target.value; clearTimeout(h); h = setTimeout(renderPage, 250); };
    $$('[data-isv]', el).forEach(b => b.onclick = () => { const id = +b.dataset.isv; act(() => q(sb.from('items').update({ stock: N($('#sk' + id, el).value), avg_cost: N($('#sc' + id, el).value) }).eq('id', id)), 'اتحفظ ✓'); });
    $('#fSk', el).onsubmit = e => { e.preventDefault(); const n = $('#skn', el).value.trim(), p = N($('#skp', el).value); if (!n || !(p > 0)) return toast('اكتب اسم الصنف وعدد العبوات في الكرتونة', true);
      act(() => q(sb.from('items').insert({ name: n, per_carton: p, stock: N($('#skc', el).value), avg_cost: N($('#sku', el).value) })), 'الصنف اتضاف'); };
    $('#skTpl', el).onclick = async () => { try { await loadXLSX(); const ws = XLSX.utils.aoa_to_sheet([SK_HEAD]); ws['!cols'] = SK_HEAD.map(() => ({ wch: 22 })); const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; XLSX.utils.book_append_sheet(wb, ws, 'المخزن');
      await saveBlob(new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'نموذج المخزن - تاج جروب.xlsx'); } catch (e) { fail(e); } };
    $('#skFile', el).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { await loadXLSX(); const wb = XLSX.read(await f.arrayBuffer()); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
      const hd = (rows[0] || []).map(x => String(x).trim()), col = k => hd.findIndex(x => x.includes(k)); const cN = col('اسم'), cP = col('عبوة'), cC = col('كراتين'), cU = col('تكلفة');
      if ([cN, cP, cC, cU].some(x => x < 0)) return toast('الملف لازم يبقى فيه الأعمدة: ' + SK_HEAD.join('، '), true);
      const ok = [], bad = [], seen = {}; rows.slice(1).forEach((r, i) => { const name = String(r[cN]).trim(), per = N(r[cP]), st = N(r[cC]), cost = N(r[cU]); if (!name && !per && !st) return;
        if (!name || !(per > 0) || st < 0 || cost < 0) return bad.push(i + 2); const key = name + '|' + per; if (seen[key] != null) { ok[seen[key]].stock += st; return; } seen[key] = ok.length; ok.push({ name, per_carton: per, stock: st, avg_cost: cost }); });
      if (!ok.length) return toast('مفيش أصناف سليمة في الملف', true); skImp = { ok, bad }; renderPage(); } catch (x) { fail(x); } e.target.value = ''; };
    const io = $('#impOk', el); if (io) io.onclick = () => { io.disabled = true; act(async () => { for (let i = 0; i < skImp.ok.length; i += 200) await q(sb.from('items').upsert(skImp.ok.slice(i, i + 200), { onConflict: 'name,per_carton' })); const n = skImp.ok.length; skImp = null; toast(`اتسجل ${n} صنف في المخزن ✓`); }); };
    const ino = $('#impNo', el); if (ino) ino.onclick = () => { skImp = null; renderPage(); };
  }
};

/* ---------- الربحية ---------- */
let pfR = 'month', pfF = '', pfT = '', pfTab = 'docs';
function pfRange() { const t = today(), m = t.slice(0, 8) + '01'; if (pfR === 'today') return [t, t]; if (pfR === 'week') return [weekStart(), t]; if (pfR === 'month') return [m, t]; return [pfF || m, pfT || t]; }
async function profitData(f, t) {
  const D = await q(sb.from('trade_docs').select('*').eq('status', 'ok').in('dir', ['sell', 'rsell']).gte('day', f).lte('day', t).order('day'));
  const [I, MJ, U, H] = await Promise.all([D.length ? q(sb.from('trade_items').select('*').in('doc_id', D.map(d => d.id))) : [], q(sb.from('manual_journal').select('*').eq('dir', 'out').neq('exp', '').gte('day', f).lte('day', t)),
    q(sb.from('profiles').select('id,name,salary,active')), q(sb.from('hr').select('*').gte('day', f).lte('day', t).in('type', ['abs', 'ded']))]);
  const all = I.map(i => { const d = D.find(x => x.id === i.doc_id), sg = d.dir === 'sell' ? 1 : -1, pcs = N(i.cartons) * N(i.per_carton), rev = sg * pcs * N(i.unit_price), has = i.cost != null, cogs = has ? sg * pcs * N(i.cost) : 0;
    return { d, i, sg, pcs, rev, cogs, prof: rev - cogs, has, loss: d.dir === 'sell' && has && N(i.unit_price) < N(i.cost) }; });
  const L = all.filter(l => l.has), end = t < today() ? t : today(); let wd = 0; for (let d = f; d <= end; d = addDays(d, 1)) if (new Date(d + 'T12:00:00Z').getUTCDay() !== 0) wd++;
  const SAL = U.filter(u => u.active && N(u.salary)).map(u => { const daily = N(u.salary) / 6, hh = H.filter(h => h.worker_id === u.id); return { name: u.name, v: daily * wd - hh.filter(h => h.type === 'abs').reduce((x, h) => x + N(h.val), 0) * daily - hh.filter(h => h.type === 'ded').reduce((x, h) => x + N(h.val), 0) }; });
  const EX = {}; MJ.forEach(m => EX[m.exp] = (EX[m.exp] || 0) + N(m.amount));
  const sum = (A, k) => A.reduce((a, x) => a + N(x[k]), 0), sales = sum(L, 'rev'), cogs = sum(L, 'cogs'), gross = sales - cogs, sal = sum(SAL, 'v'), exp = Object.values(EX).reduce((a, v) => a + v, 0);
  return { f, t, wd, L, missing: all.length - L.length, SAL, EX, sales, cogs, gross, sal, exp, net: gross - sal - exp };
}
const pct = (a, b) => N(b) ? (N(a) / N(b) * 100).toFixed(1) + '%' : '—';
function groupBy(L, key, label) { const G = {}; L.forEach(l => { const k = key(l); (G[k] = G[k] || { label: label(l), cartons: 0, rev: 0, prof: 0, n: 0 }); G[k].cartons += l.sg * N(l.i.cartons); G[k].rev += l.rev; G[k].prof += l.prof; G[k].n++; }); return Object.values(G).sort((a, b) => b.prof - a.prof); }
PAGES.a_profit = {
  async load() { const [f, t] = pfRange(), P = await profitData(f, t); this._P = P;
    const tbl = (H, R) => `<div class="card scroll"><table class="stack"><thead><tr>${H.map((h, i) => `<th class="${i ? 'n' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${R.join('') || `<tr><td class="empty" colspan="${H.length}">مفيش بيانات في الفترة دي</td></tr>`}</tbody></table></div>`;
    const pc = v => `<td class="n ${v < 0 ? 'out' : 'in'}"><b>${money(v)}</b></td>`;
    let body;
    if (pfTab === 'docs') { const G = {}; P.L.forEach(l => { const g = G[l.d.id] = G[l.d.id] || { d: l.d, rev: 0, prof: 0 }; g.rev += l.rev; g.prof += l.prof; });
      body = tbl(['الفاتورة', 'التاريخ', 'التاجر', 'المبيعات', 'الربح', 'النسبة'], Object.values(G).sort((a, b) => b.d.day.localeCompare(a.d.day)).map(g => `<tr><td>${g.d.dir === 'rsell' ? '↩︎ مرتجع ' : ''}#${g.d.no}</td><td class="n">${g.d.day}</td><td class="n">${esc(g.d.trader)}</td><td class="n">${money(g.rev)}</td>${pc(g.prof)}<td class="n">${pct(g.prof, g.rev)}</td></tr>`)); }
    else if (pfTab === 'items') body = tbl(['الصنف', 'كراتين اتباعت', 'المبيعات', 'الربح', 'النسبة'], groupBy(P.L, l => l.i.item_id || l.i.name, l => `${l.i.name} · ${N(l.i.per_carton)} عبوة`).map(g => `<tr><td>${esc(g.label)}</td><td class="n">${g.cartons}</td><td class="n">${money(g.rev)}</td>${pc(g.prof)}<td class="n">${pct(g.prof, g.rev)}</td></tr>`));
    else if (pfTab === 'traders') body = tbl(['التاجر', 'كراتين', 'المبيعات', 'الربح', 'النسبة'], groupBy(P.L, l => l.d.party_id || l.d.trader, l => (PARTIES.find(p => p.id === l.d.party_id) || {}).name || l.d.trader).map(g => `<tr><td>${esc(g.label)}</td><td class="n">${g.cartons}</td><td class="n">${money(g.rev)}</td>${pc(g.prof)}<td class="n">${pct(g.prof, g.rev)}</td></tr>`));
    else body = tbl(['الصنف', 'الفاتورة', 'التاجر', 'سعر البيع', 'التكلفة', 'الخسارة'], P.L.filter(l => l.loss).map(l => `<tr><td>${esc(l.i.name)}</td><td class="n">#${l.d.no} · ${l.d.day}</td><td class="n">${esc(l.d.trader)}</td><td class="n">${money(l.i.unit_price)}</td><td class="n">${money(l.i.cost)}</td>${pc(l.prof)}</tr>`));
    return `<div class="row wrap" style="margin-bottom:8px"><h2 style="margin:0">الربحية</h2><span class="meta">${f === t ? f : `من ${f} لحد ${t}`}</span></div>
     <div class="card"><div class="seg">${[['today', 'النهارده'], ['week', 'الأسبوع'], ['month', 'الشهر'], ['custom', 'مدة أحددها']].map(([k, v]) => `<button class="btn sm ${pfR === k ? '' : 'ghost'}" data-pr="${k}">${v}</button>`).join('')}</div>
      ${pfR === 'custom' ? `<div class="row wrap" style="margin-top:8px"><label style="flex:1 1 140px;margin:0">من<input type="date" id="pff" value="${f}"></label><label style="flex:1 1 140px;margin:0">لحد<input type="date" id="pft" value="${t}"></label></div>` : ''}</div>
     <div class="tiles"><div class="tile"><span>المبيعات (بعد المرتجعات)</span><b>${money(P.sales)}</b></div><div class="tile t-out"><span>تكلفة البضاعة اللي اتباعت</span><b>${money(P.cogs)}</b></div>
      <div class="tile t-in"><span>الربح قبل المصاريف</span><b>${money(P.gross)}</b><span>${pct(P.gross, P.sales)}</span></div><div class="tile t-out"><span>المصاريف (مرتبات + يومية)</span><b>${money(P.sal + P.exp)}</b></div>
      <div class="tile ${P.net < 0 ? 't-out' : 't-bal'}"><span>الصافي بعد المصاريف</span><b>${money(P.net)}</b><span>${pct(P.net, P.sales)}</span></div></div>
     ${P.missing ? `<p class="warn">${P.missing} سطر من فواتير قديمة (قبل المخزن) مالهمش تكلفة ومش محسوبين هنا.</p>` : ''}
     <div class="seg" style="margin:10px 0">${[['docs', 'بالفاتورة'], ['items', 'بالصنف'], ['traders', 'بالتاجر'], ['loss', 'اتباعت بخسارة']].map(([k, v]) => `<button class="btn sm ${pfTab === k ? '' : 'ghost'}" data-pt="${k}">${v}${k === 'loss' && P.L.some(l => l.loss) ? ` (${P.L.filter(l => l.loss).length})` : ''}</button>`).join('')}</div>${body}
     <div class="card"><h3>المصاريف في الفترة</h3><table><tbody>${P.SAL.map(s => `<tr><td>مرتب ${esc(s.name)} (${P.wd} يوم شغل)</td><td class="n out">${money(s.v)}</td></tr>`).join('')}
      ${Object.entries(P.EX).map(([k, v]) => `<tr><td>${esc(k)} (من اليومية)</td><td class="n out">${money(v)}</td></tr>`).join('')}<tr><td><b>الإجمالي</b></td><td class="n"><b>${money(P.sal + P.exp)}</b></td></tr></tbody></table>
      <p class="meta">المرتبات بتتحسب يومية بيومية (الحد إجازة) بعد الغياب والخصومات. مصاريف اليومية = أي حركة "خارج" متعلّم عليها نوع مصروف. السلف والمسحوبات والدفع للموردين مش مصاريف ومش محسوبين.</p></div>`; },
  bind(el) {
    $$('[data-pr]', el).forEach(b => b.onclick = () => { pfR = b.dataset.pr; renderPage(); }); $$('[data-pt]', el).forEach(b => b.onclick = () => { pfTab = b.dataset.pt; renderPage(); });
    const f = $('#pff', el), t = $('#pft', el); if (f) f.onchange = () => { pfF = f.value; renderPage(); }; if (t) t.onchange = () => { pfT = t.value; renderPage(); };
  }
};

/* ---------- تصدير Excel ---------- */
const EXP = [['journal', 'اليومية العامة'], ['drawer', 'يومية الدرج'], ['cashtx', 'حركات التحصيل والدفع'], ['market', 'أرصدة التجار'], ['pmoves', 'حركات حسابات التجار'],
  ['wallets', 'أرصدة المحافظ والحسابات'], ['wmoves', 'المسحوبات والتسليمات والتظبيطات'], ['debts', 'مديونيات العمال'], ['trade', 'فواتير الشراء والبيع'], ['invoices', 'فواتير التجهيز'], ['payroll', 'المرتبات والسلف'], ['stock', 'المخزن'], ['profit', 'الربحية'], ['audit', 'سجل التعديلات']];
let expSel = new Set(EXP.map(e => e[0])), expFrom = null, expTo = null;
function loadXLSX() { return window.XLSX ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = res; s.onerror = () => rej(new Error('معرفتش أحمّل مكتبة Excel، اتأكد من النت')); document.head.appendChild(s); }); }
PAGES.a_export = {
  async load() { expFrom = expFrom || today().slice(0, 8) + '01'; expTo = expTo || today();
    return `<h2>تصدير Excel</h2><div class="card"><div class="row wrap"><label style="flex:1 1 150px;margin:0">من<input type="date" id="xf" value="${expFrom}"></label><label style="flex:1 1 150px;margin:0">لحد<input type="date" id="xt" value="${expTo}"></label></div>
     <label class="chk" style="margin-top:14px;font-weight:700"><input type="checkbox" id="xall" ${expSel.size === EXP.length ? 'checked' : ''}> كل الأقسام</label>
     <div style="border-top:1px solid var(--line);margin-top:6px;padding-top:6px">${EXP.map(([k, t]) => `<label class="chk"><input type="checkbox" data-x="${k}" ${expSel.has(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div>
     <button class="btn full" id="xgo" style="margin-top:12px">⬇️ نزّل ملف Excel</button><div class="meta" id="xst" style="margin-top:6px">كل قسم بيطلع في صفحة لوحده جوه الملف. الأرصدة بتطلع زي ما هي النهارده، والحركات حسب الفترة اللي اخترتها.</div></div>`; },
  bind(el) {
    $('#xf', el).onchange = e => expFrom = e.target.value; $('#xt', el).onchange = e => expTo = e.target.value;
    const sync = () => { $('#xall', el).checked = expSel.size === EXP.length; };
    $$('[data-x]', el).forEach(c => c.onchange = () => { c.checked ? expSel.add(c.dataset.x) : expSel.delete(c.dataset.x); sync(); });
    $('#xall', el).onchange = e => { expSel = new Set(e.target.checked ? EXP.map(x => x[0]) : []); $$('[data-x]', el).forEach(c => c.checked = e.target.checked); };
    $('#xgo', el).onclick = async () => { if (!expSel.size) return toast('اختار قسم واحد على الأقل', true); if (expFrom > expTo) return toast('تاريخ البداية بعد النهاية', true);
      const b = $('#xgo', el), st = $('#xst', el); b.disabled = true; st.textContent = 'بجهّز الملف…';
      try { await loadXLSX(); await exportExcel([...expSel], expFrom, expTo); st.textContent = 'الملف اتنزل ✓'; } catch (e) { fail(e); st.textContent = ''; } b.disabled = false; };
  }
};
async function exportExcel(keys, f, t) {
  const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
  const add = (name, rows) => { const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ 'ملحوظة': 'مفيش بيانات في الفترة دي' }]); ws['!cols'] = Object.keys(rows[0] || { a: 1 }).map(k => ({ wch: Math.min(45, Math.max(12, k.length + 4, ...rows.slice(0, 200).map(r => String(r[k] ?? '').length + 2))) })); XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31)); };
  const r2 = n => Math.round(N(n) * 100) / 100, pn = id => (PARTIES.find(p => p.id === id) || {}).name || '';
  const need = k => keys.includes(k); const W = (need('cashtx') || need('wallets') || need('wmoves')) ? await walletBal(null) : [], wn = id => (W.find(w => w.id === id) || {}).name || '';
  if (need('journal') || need('drawer')) { const R = await journalRows(f, t);
    if (need('journal')) add('اليومية العامة', R.filter(r => r.gen).map(r => ({ 'التاريخ': r.day, 'الوقت': tm(r.at), 'البيان': r.desc, 'الطريقة': MT[r.m] || r.m, 'داخل': r.dir === 'in' ? r2(r.amt) : '', 'خارج': r.dir === 'out' ? r2(r.amt) : '' })));
    if (need('drawer')) { const DD = await q(sb.from('drawer_days').select('*').gte('day', f).lte('day', t)); const rows = [];
      for (let d = f; d <= t; d = addDays(d, 1)) { const L = R.filter(r => r.drw && r.day === d), dd = DD.find(x => x.day === d); if (!L.length && !dd) continue;
        if (dd) rows.push({ 'التاريخ': d, 'الوقت': '', 'البيان': 'المرحّل من اليومية السابقة', 'داخل': r2(dd.carry), 'خارج': '' });
        L.forEach(r => rows.push({ 'التاريخ': d, 'الوقت': tm(r.at), 'البيان': r.desc, 'داخل': r.dir === 'in' ? r2(r.amt) : '', 'خارج': r.dir === 'out' ? r2(r.amt) : '' }));
        if (dd && dd.closed) rows.push({ 'التاريخ': d, 'الوقت': '', 'البيان': 'عدّ الدرج آخر اليوم', 'داخل': r2(dd.counted), 'خارج': '' }); }
      add('يومية الدرج', rows); } }
  if (need('cashtx')) { const L = await q(sb.from('cash_tx').select('*').gte('day', f).lte('day', t).order('created_at'));
    add('التحصيل والدفع', L.map(x => ({ 'التاريخ': x.day, 'الوقت': tm(x.created_at), 'العامل': pname(x.worker_id), 'النوع': x.type === 'in' ? 'تحصيل' : 'دفع', 'التاجر': x.trader, 'الحساب': wn(x.wallet_id) || MT[x.method], 'المبلغ': r2(x.amount), 'ملاحظة': x.note }))); }
  if (need('market')) { const A = await q(sb.rpc('party_balances'));
    add('أرصدة التجار', A.map(a => ({ 'الاسم': a.name, 'النوع': KIND[a.kind], 'التليفون': a.phone, 'كعميل (عليه)': a.kind === 's' ? '' : r2(a.cb), 'كمورد (ليه)': a.kind === 'c' ? '' : r2(a.sb), 'الصافي': r2(a.net), 'الحالة': netTxt(a.net) }))); }
  if (need('pmoves')) { const [lg, ct, td] = await Promise.all([q(sb.from('ledger').select('*').gte('day', f).lte('day', t)), q(sb.from('cash_tx').select('*').gte('day', f).lte('day', t).not('party_id', 'is', null)), q(sb.from('trade_docs').select('*').eq('status', 'ok').gte('day', f).lte('day', t))]);
    const tot = td.length ? await q(sb.from('trade_totals').select('*').in('id', td.map(x => x.id))) : [];
    const TY = { sale: 'بعناله بضاعة', coll: 'حصّلنا منه', buy: 'اشترينا منه بضاعة', pay: 'دفعناله' };
    add('حركات التجار', [...lg.map(l => ({ d: l.day, a: l.created_at, 'التاجر': pn(l.party_id), 'الحركة': TY[l.t], 'الطريقة': ['coll', 'pay'].includes(l.t) ? MT[l.method] : '', 'المبلغ': r2(l.amount), 'المصدر': 'الإدارة', 'ملاحظة': l.note })),
      ...ct.map(x => ({ d: x.day, a: x.created_at, 'التاجر': pn(x.party_id), 'الحركة': x.type === 'in' ? 'حصّلنا منه' : 'دفعناله', 'الطريقة': wn(x.wallet_id) || MT[x.method], 'المبلغ': r2(x.amount), 'المصدر': pname(x.worker_id), 'ملاحظة': x.note })),
      ...td.map(x => ({ d: x.day, a: x.created_at, 'التاجر': pn(x.party_id) || x.trader, 'الحركة': x.dir === 'sell' ? 'بعناله بضاعة' : 'اشترينا منه بضاعة', 'الطريقة': '', 'المبلغ': r2((tot.find(y => y.id === x.id) || {}).total), 'المصدر': pname(x.by_worker), 'ملاحظة': 'فاتورة #' + x.no }))]
      .sort((a, b) => String(a.a).localeCompare(String(b.a))).map(({ d, a, ...r }) => ({ 'التاريخ': d, ...r }))); }
  if (need('wallets')) add('أرصدة المحافظ', W.map(w => ({ 'الشخص': pname(w.owner), 'الحساب': w.name, 'النوع': WK[w.kind], 'رصيد أول المدة': r2(w.opening), 'داخل': r2(w.ins), 'خارج': r2(w.outs), 'الرصيد': r2(w.balance), 'مستني قبول': r2(w.pending), 'شغال': w.active ? 'أيوه' : 'متوقف' })));
  if (need('wmoves')) { const M = await q(sb.from('wallet_moves').select('*').gte('day', f).lte('day', t).order('created_at'));
    add('المسحوبات والتسليمات', M.map(m => ({ 'التاريخ': m.day, 'الوقت': tm(m.created_at), 'الشخص': pname(m.owner), 'الحركة': MV[m.type], 'الحساب': wn(m.wallet_id) || MT[m.method], 'المبلغ': r2(m.amount), 'الحالة': m.type === 'ho' ? { wait: 'مستني', ok: 'اتقبل', no: 'اترفض' }[m.status] : '', 'ملاحظة': m.note }))); }
  if (need('debts')) { const U = await q(sb.from('profiles').select('id,name,debt_open').order('name')); const D = await Promise.all(U.map(u => q(sb.rpc('worker_debt', { p_owner: u.id })).catch(() => 0)));
    add('المديونيات', U.map((u, i) => ({ 'الاسم': u.name, 'مديونية أول المدة': r2(u.debt_open), 'المديونية دلوقتي': r2(D[i]) })).filter(x => x['المديونية دلوقتي'] || x['مديونية أول المدة'])); }
  if (need('trade')) { const D = await q(sb.from('trade_docs').select('*').gte('day', f).lte('day', t).order('created_at')); const I = D.length ? await q(sb.from('trade_items').select('*').in('doc_id', D.map(d => d.id))) : [];
    add('الشراء والبيع', D.flatMap(d => I.filter(i => i.doc_id === d.id).map(i => ({ 'التاريخ': d.day, 'رقم الفاتورة': d.no, 'النوع': DIRN[d.dir], 'العامل': pname(d.by_worker), 'التاجر': d.trader, 'الحالة': { wait: 'مستنية مراجعة', ok: 'اتقبلت', no: 'اترفضت' }[d.status], 'الصنف': i.name, 'الكراتين': N(i.cartons), 'عبوة في الكرتونة': N(i.per_carton), 'سعر العبوة': N(i.unit_price), 'سعر الكرتونة': r2(cartT(i)), 'الإجمالي': r2(lineT(i)) })))); }
  if (need('invoices')) { const L = await q(sb.from('invoices').select('*').gte('day', f).lte('day', t).order('created_at')); const I = L.length ? await q(sb.from('invoice_items').select('*').in('invoice_id', L.map(x => x.id))) : [];
    add('فواتير التجهيز', L.flatMap(x => I.filter(i => i.invoice_id === x.id).map(i => ({ 'التاريخ': x.day, 'رقم الفاتورة': x.no, 'التاجر': x.trader, 'الحالة': { new: 'جديدة', acc: 'بتتجهز', done: 'خلصت' }[x.status], 'المسؤول': x.accepted_by ? pname(x.accepted_by) : '', 'الصنف': i.name, 'الكمية': i.qty, 'اتجهز': i.done ? 'أيوه' : 'لأ' })))); }
  if (need('payroll')) { const [U, H] = await Promise.all([q(sb.from('profiles').select('id,name,salary').order('name')), q(sb.from('hr').select('*').gte('day', f).lte('day', t).order('created_at'))]);
    add('المرتبات والسلف', [...U.filter(u => N(u.salary)).map(u => ({ 'الاسم': u.name, 'البيان': 'المرتب الأسبوعي', 'التاريخ': '', 'القيمة': r2(u.salary), 'ملاحظة': 'اليومية ' + r2(N(u.salary) / 6) })),
      ...H.map(h => ({ 'الاسم': pname(h.worker_id), 'البيان': HRN[h.type], 'التاريخ': h.day, 'القيمة': h.type === 'abs' ? N(h.val) + ' يوم' : r2(h.val), 'ملاحظة': h.note }))]); }
  if (need('stock')) { const I = await q(sb.from('items').select('*').order('name'));
    add('المخزن', I.map(i => ({ 'الصنف': i.name, 'عبوة في الكرتونة': N(i.per_carton), 'الرصيد (كراتين)': N(i.stock), 'تكلفة العبوة': r2(i.avg_cost), 'تكلفة الكرتونة': r2(N(i.avg_cost) * N(i.per_carton)), 'القيمة': r2(N(i.stock) * N(i.per_carton) * N(i.avg_cost)) }))); }
  if (need('profit')) { const P = await profitData(f, t);
    add('الربحية', [...P.L.map(l => ({ 'التاريخ': l.d.day, 'الفاتورة': (l.d.dir === 'rsell' ? 'مرتجع #' : '#') + l.d.no, 'التاجر': l.d.trader, 'الصنف': l.i.name, 'الكراتين': l.sg * N(l.i.cartons), 'عبوة في الكرتونة': N(l.i.per_carton), 'سعر البيع للعبوة': N(l.i.unit_price), 'تكلفة العبوة': r2(l.i.cost), 'المبيعات': r2(l.rev), 'التكلفة': r2(l.cogs), 'الربح': r2(l.prof) })),
      {}, { 'التاريخ': 'الربح قبل المصاريف', 'الربح': r2(P.gross) }, ...P.SAL.map(s => ({ 'التاريخ': 'مرتب ' + s.name, 'الربح': -r2(s.v) })), ...Object.entries(P.EX).map(([k, v]) => ({ 'التاريخ': 'مصروف: ' + k, 'الربح': -r2(v) })), { 'التاريخ': 'الصافي بعد المصاريف', 'الربح': r2(P.net) }]); }
  if (need('audit')) { const L = await q(sb.from('audit_log').select('*').gte('at', addDays(f, -1)).lte('at', addDays(t, 2)).order('id'));
    add('سجل التعديلات', L.filter(l => { const d = cairoDay(l.at); return d >= f && d <= t; }).map(l => ({ 'التاريخ': cairoDay(l.at), 'الوقت': tm(l.at), 'مين': l.by_name, 'التعديل': l.msg }))); }
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  await saveBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `تاج جروب - ${f} إلى ${t}.xlsx`);
}
})();
