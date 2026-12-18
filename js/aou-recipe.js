/* ============================================================
   allofus.one · Your feed recipe (2026-12-18)
   One readable page for everything that shapes a member's feed: the order, the words that lift or lower
   a post, muted words, reposts, and the "Today on allofus" cards. The recipe is the member's own:
   it is shown in plain language, can be saved under a name, downloaded as a small file, loaded back on any
   device, and shared as a link. A shared recipe only ever opens as a preview; nothing changes until the
   person presses "Use this recipe".
   Everything lives on the device (localStorage), in the same keys the feed already reads:
     aou_sort · aou_feedprefs {more,less,dear} · aou_feedctl {mute,hideReposts,circle} · aou_sysprefs {off,fewer,hidden}
   Never included in a recipe: who you are, your audiences, your hidden posts, or anything from the server.
   recipeView(body, ctx) is opened by aou-flat2.js at /?v=recipe. Works signed in or signed out.
   ============================================================ */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LS = { get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const SORTS = { new: ['Newest first', 'Posts appear newest first. Nothing is ranked.'], top: ['Top', 'Posts with the most reactions and comments come first. A comment counts as two reactions.'], hot: ['Hot', 'A published formula mixes freshness with reactions, so a fresh post with a few reactions beats an old post with many.'] };

/* ---------- cleaning: a recipe can arrive from a file or a link, so every field is rebuilt from scratch ---------- */
const word = (w) => String(w == null ? '' : w).toLowerCase().replace(/[^\p{L}\p{N} '\-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
const words = (a, max = 40) => { const out = []; (Array.isArray(a) ? a : String(a || '').split(/[,\n]+/)).forEach(x => { const w = word(x); if (w && !out.includes(w)) out.push(w); }); return out.slice(0, max); };
/* lift words are matched one word at a time by the feed, so phrases are split and tiny words dropped */
const singles = (a, max = 20) => words((Array.isArray(a) ? a : String(a || '').split(/[,\n]+/)).flatMap(x => word(x).split(' ')), 200).filter(w => w.length >= 3).slice(0, max);
const kinds = (a) => (Array.isArray(a) ? a : []).map(x => String(x).toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24)).filter(Boolean).slice(0, 12);
export function clean(r) {
  r = r && typeof r === 'object' ? r : {}; const c = r.cards && typeof r.cards === 'object' ? r.cards : {};
  return { v: 1, name: String(r.name == null ? '' : r.name).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40), sort: SORTS[r.sort] ? r.sort : 'new', dear: singles(r.dear, 20), more: singles(r.more, 60), less: singles(r.less, 60), mute: words(r.mute, 40), hideReposts: !!r.hideReposts, cards: { off: !!c.off, fewer: kinds(c.fewer), hidden: kinds(c.hidden) } };
}
/* ---------- read what the feed is using right now / write a recipe back ---------- */
export function current() {
  const fp = LS.get('aou_feedprefs', {}) || {}, ctl = LS.get('aou_feedctl', {}) || {}, sp = LS.get('aou_sysprefs', {}) || {};
  let sort = 'new'; try { sort = localStorage.getItem('aou_sort') || 'new'; } catch (e) { }
  const less = Array.isArray(fp.less) ? fp.less.map(String) : [];
  return clean({ name: '', sort, dear: String(fp.dear || '').split(/[,\s]+/), more: Array.isArray(fp.more) ? fp.more : [], less: less.filter(w => !/^allofus:/.test(w)), mute: ctl.mute, hideReposts: ctl.hideReposts, cards: { off: !!sp.off || less.some(w => /^(allofus|tips?|cards?)$/i.test(w)), fewer: sp.fewer, hidden: sp.hidden } });
}
export function apply(r) {
  r = clean(r);
  try { localStorage.setItem('aou_sort', r.sort); } catch (e) { }
  LS.set('aou_feedprefs', { more: r.more, less: r.less.filter(w => !/^(allofus|tips?|cards?)$/.test(w)).concat(r.cards.fewer.map(k => 'allofus:' + k)), dear: r.dear.join(', ') });
  const ctl = LS.get('aou_feedctl', {}) || {}; LS.set('aou_feedctl', { mute: r.mute, hideReposts: r.hideReposts, circle: typeof ctl.circle === 'string' ? ctl.circle : '' });
  LS.set('aou_sysprefs', { off: r.cards.off, fewer: r.cards.fewer, hidden: r.cards.hidden });
  return r;
}
/* ---------- plain language ---------- */
const list = (a, n = 12) => a.slice(0, n).map(w => `<b>${esc(w)}</b>`).join(', ') + (a.length > n ? ` and ${a.length - n} more` : '');
export function describe(r) {
  r = clean(r); const L = [];
  L.push(SORTS[r.sort][1]);
  const lifts = r.dear.length || r.more.length || r.less.length;
  if (r.dear.length) L.push(`Posts that mention ${list(r.dear)} are lifted toward the top.`);
  if (r.more.length) L.push(`Words from posts you marked "More like this" give a small lift: ${list(r.more)}.`);
  if (r.less.length) L.push(`Words from posts you marked "Less like this" are moved down: ${list(r.less)}.`);
  if (lifts && r.sort !== 'new') L.push('Word lifts apply when the order is Newest first. Under Top and Hot, the order follows reactions.');
  if (r.mute.length) L.push(`Posts that mention ${list(r.mute)} are hidden.`);
  if (r.hideReposts) L.push('Reposts are hidden.');
  L.push(r.cards.off ? '"Today on allofus" cards are off.' : `"Today on allofus" cards appear between posts, at most 4 per visit${r.cards.fewer.length || r.cards.hidden.length ? ', with the kinds you turned down shown less or not at all' : ''}.`);
  return L;
}
const isPlain = (r) => r.sort === 'new' && !r.dear.length && !r.more.length && !r.less.length && !r.mute.length && !r.hideReposts && !r.cards.off && !r.cards.fewer.length && !r.cards.hidden.length;
/* ---------- link + file ---------- */
const b64 = { enc: (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), dec: (s) => decodeURIComponent(escape(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')))) };
const pack = (r) => { r = clean(r); const o = { v: 1, n: r.name, s: r.sort, d: r.dear, m: r.more, l: r.less, x: r.mute, h: r.hideReposts ? 1 : 0, c: [r.cards.off ? 1 : 0, r.cards.fewer, r.cards.hidden] }; return b64.enc(JSON.stringify(o)); };
const unpack = (t) => { if (!t || t.length > 6000) return null; try { const o = JSON.parse(b64.dec(t)); if (!o || typeof o !== 'object') return null; const c = Array.isArray(o.c) ? o.c : []; return clean({ name: o.n, sort: o.s, dear: o.d, more: o.m, less: o.l, mute: o.x, hideReposts: !!o.h, cards: { off: !!c[0], fewer: c[1], hidden: c[2] } }); } catch (e) { return null; } };
export const shareLink = (r) => 'https://allofus.one/?v=recipe#r=' + pack(r);
const fromHash = () => { const m = /[#&]r=([A-Za-z0-9_-]+)/.exec(location.hash || ''); return m ? unpack(m[1]) : null; };
const fileOf = (r) => JSON.stringify({ what: 'allofus.one feed recipe', made: new Date().toISOString().slice(0, 10), recipe: clean(r) }, null, 2);

/* ---------- starters: plain, editable starting points (they only fill the form) ---------- */
const STARTERS = [
  ['Just the newest', 'Every post in the order it was written. No lifts, no mutes. This is how every feed here starts.', { sort: 'new' }],
  ['Calm scroll', 'Newest first, reposts hidden, and a short starter list of mute words that you can edit.', { sort: 'new', hideReposts: true, mute: ['outrage', 'scandal', 'feud', 'rant'] }],
  ['Makers and how-tos', 'Newest first, with a lift for posts where people make, build, paint, cook and teach.', { sort: 'new', dear: ['made', 'built', 'painted', 'recipe', 'project', 'tutorial', 'handmade', 'learned'] }],
  ['Good news first', 'Newest first, with a lift for kindness, thanks and small wins.', { sort: 'new', dear: ['kindness', 'thankful', 'grateful', 'helped', 'celebrate', 'proud', 'smile'] }]
];
const SAVED = 'aou_recipes';
const saved = () => { const a = LS.get(SAVED, []); return (Array.isArray(a) ? a : []).map(clean).filter(r => r.name).slice(0, 12); };

export const RECIPE_CSS = `.rc{max-width:860px;margin:0 auto;padding:16px clamp(12px,2.2vw,24px) 40px;display:grid;gap:14px}.rc h1{font:800 clamp(24px,3.4vw,32px)/1.15 var(--ff,system-ui,sans-serif);margin:0 0 6px;color:#0b1a3a}.rc h2{font:800 18px/1.25 var(--ff,system-ui,sans-serif);margin:0 0 8px;color:#0b1a3a}.rc p{margin:0 0 8px;color:#334155;font:500 14.5px/1.55 var(--ff,system-ui,sans-serif)}.rc .lead{font-size:16px;color:#1e293b}.rc-now{margin:0;padding:0;list-style:none;display:grid;gap:6px}.rc-now li{position:relative;padding:8px 10px 8px 34px;background:#f1f8ff;border:1px solid #cfe6fb;border-radius:8px;color:#0f172a;font:500 14.5px/1.5 var(--ff,system-ui,sans-serif)}.rc-now li:before{content:"";position:absolute;left:12px;top:15px;width:10px;height:10px;border-radius:2px;background:#0369a1}.rc-now.plain li{background:#f0fdf4;border-color:#bbf7d0}.rc-now.plain li:before{background:#15803d}.rc-f{display:grid;gap:14px}.rc-f fieldset{border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;margin:0;min-width:0}.rc-f legend{font:800 13px var(--ff,system-ui,sans-serif);color:#0b1a3a;padding:0 6px}.rc .rc-opt{display:flex!important;flex-direction:row;gap:10px;align-items:flex-start;padding:7px 4px;margin:0;cursor:pointer;text-transform:none;letter-spacing:0}.rc .rc-opt input{margin:3px 0 0;padding:0;width:18px!important;height:18px;flex:0 0 18px;accent-color:#0369a1}.rc .rc-opt span{display:block;flex:1;min-width:0;color:#475569;font:500 14px/1.45 var(--ff,system-ui,sans-serif)}.rc .rc-opt b{display:block;font:800 14.5px/1.35 var(--ff,system-ui,sans-serif);color:#0b1a3a}.rc .rc-f label.rc-l{display:grid!important;gap:5px;margin:0;font:800 14px/1.3 var(--ff,system-ui,sans-serif);color:#0b1a3a;text-transform:none;letter-spacing:0}.rc .rc-f label.rc-l small{font:500 13px/1.4 var(--ff,system-ui,sans-serif);color:#475569}.rc-f input[type=text],.rc-f textarea{width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:8px;padding:9px 11px;font:500 14.5px/1.4 var(--ff,system-ui,sans-serif);background:#fff;color:#0f172a}.rc-f input[type=text]:focus,.rc-f textarea:focus{outline:3px solid #bae6fd;border-color:#0369a1}.rc-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.rc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px}.rc-st{border:1.5px solid #e2e8f0;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px;background:#fff}.rc-st b{font:800 15px var(--ff,system-ui,sans-serif);color:#0b1a3a}.rc-st span{font:500 13.5px/1.45 var(--ff,system-ui,sans-serif);color:#475569;flex:1}.rc-st .fl-btn{align-self:flex-start}.rc-saved{display:grid;gap:8px;margin:8px 0 0;padding:0;list-style:none}.rc-saved li{display:flex;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font:700 14px var(--ff,system-ui,sans-serif);color:#0f172a}.rc-saved li span{flex:1;min-width:120px}.rc-note{background:#fffbeb;border:1.5px solid #fcd34d;border-radius:10px;padding:12px 14px}.rc-note h2{margin-bottom:6px}.rc-ok{background:#f0fdf4;border:1.5px solid #86efac;border-radius:10px;padding:12px 14px;color:#14532d;font:700 14.5px/1.5 var(--ff,system-ui,sans-serif);display:flex;gap:10px;align-items:center;flex-wrap:wrap}.rc-ok span{flex:1;min-width:200px}.rc-prom{margin:0;padding-left:18px;color:#334155;font:500 14.5px/1.6 var(--ff,system-ui,sans-serif)}.rc-link{width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:8px;padding:8px 10px;font:500 12.5px ui-monospace,Menlo,Consolas,monospace;color:#0f172a;background:#f8fafc}.rc a.tx{color:#0369a1;font-weight:700}`;
const css = () => { if (document.getElementById('aou-recipe-css')) return; const s = document.createElement('style'); s.id = 'aou-recipe-css'; s.textContent = RECIPE_CSS; document.head.appendChild(s); };

export async function recipeView(body, ctx) {
  css(); const toast = (ctx && ctx.toast) || (() => { });
  let incoming = fromHash(); let justSaved = false; try { justSaved = sessionStorage.getItem('aou_recipe_saved') === '1'; sessionStorage.removeItem('aou_recipe_saved'); } catch (e) { }
  const reloadWith = (r) => { apply(r); try { sessionStorage.setItem('aou_recipe_saved', '1'); } catch (e) { } try { history.replaceState(null, '', '/?v=recipe'); } catch (e) { } location.reload(); };
  const draw = () => {
    const cur = current(); const plain = isPlain(cur);
    body.innerHTML = `<div class="rc">
      <div class="fl-card"><h1>Your feed recipe</h1><p class="lead">Your feed runs on a recipe you can read, change, save and take with you. Nothing here is hidden, and nothing is decided for you.</p><p>New here? <a class="tx" href="/your-feed/">See how the feed works</a>.</p></div>
      ${justSaved ? `<div class="rc-ok" role="status"><span>Saved. Your feed now follows this recipe.</span><a class="fl-btn p sm" href="/">See your feed</a></div>` : ''}
      ${incoming ? `<div class="rc-note" id="rc-in"><h2>Someone shared a feed recipe with you${incoming.name ? `: ${esc(incoming.name)}` : ''}</h2><p>This is everything it would do. Nothing has changed on your feed.</p><ul class="rc-now">${describe(incoming).map(x => `<li>${x}</li>`).join('')}</ul><div class="rc-row" style="margin-top:10px"><button type="button" class="fl-btn p" id="rc-in-use">Use this recipe</button><button type="button" class="fl-btn" id="rc-in-edit">Open it in the editor first</button><button type="button" class="fl-btn" id="rc-in-no">No thanks</button></div></div>` : ''}
      <div class="fl-card"><h2>What your feed is doing right now</h2><ul class="rc-now${plain ? ' plain' : ''}">${describe(cur).map(x => `<li>${x}</li>`).join('')}</ul><p style="margin-top:10px">That is the whole recipe. Sponsored posts are always labeled, never more than 1 in 15, and your ad settings are in your <a class="tx" href="/?v=panel">Control panel</a>.</p></div>
      <div class="fl-card"><h2>Change the recipe</h2><form class="rc-f" id="rc-form" autocomplete="off">
        <fieldset><legend>Order</legend>${Object.keys(SORTS).map(k => `<label class="rc-opt"><input type="radio" name="sort" value="${k}"${cur.sort === k ? ' checked' : ''}><span><b>${esc(SORTS[k][0])}</b>${esc(SORTS[k][1])}</span></label>`).join('')}</fieldset>
        <label class="rc-l">Lift posts that mention<small>Single words, separated by commas. Matching posts move toward the top.</small><input type="text" name="dear" value="${esc(cur.dear.join(', '))}" placeholder="gardening, Denver, kindness"></label>
        <label class="rc-l">Hide posts that mention<small>Mute words, separated by commas. Matching posts are left out of your feed.</small><input type="text" name="mute" value="${esc(cur.mute.join(', '))}" placeholder="spoilers, a show you have not seen yet"></label>
        <label class="rc-l">A small lift for these words<small>Collected when you choose "More like this" on a post. Edit or clear them here.</small><input type="text" name="more" value="${esc(cur.more.join(', '))}" placeholder="none yet"></label>
        <label class="rc-l">Move these words down<small>Collected when you choose "Less like this" on a post. Edit or clear them here.</small><input type="text" name="less" value="${esc(cur.less.join(', '))}" placeholder="none yet"></label>
        <fieldset><legend>Also</legend><label class="rc-opt"><input type="checkbox" name="hideReposts"${cur.hideReposts ? ' checked' : ''}><span><b>Hide reposts</b>Only show posts people wrote themselves.</span></label><label class="rc-opt"><input type="checkbox" name="cardsOn"${cur.cards.off ? '' : ' checked'}><span><b>Show "Today on allofus" cards</b>Labeled tips and prompts between posts, at most 4 per visit.${cur.cards.fewer.length || cur.cards.hidden.length ? ' You turned some kinds down. Tick the box below to bring them all back.' : ''}</span></label>${cur.cards.fewer.length || cur.cards.hidden.length ? `<label class="rc-opt"><input type="checkbox" name="cardsReset"><span><b>Bring back every kind of card</b>Undo the "Fewer like this" choices you made on cards.</span></label>` : ''}</fieldset>
        <div class="rc-row"><button type="submit" class="fl-btn p">Save and apply</button><button type="button" class="fl-btn" id="rc-reset">Back to plain newest first</button></div>
      </form></div>
      <div class="fl-card"><h2>Starter recipes</h2><p>Pick one to load it into the editor above. Nothing changes until you press Save and apply.</p><div class="rc-grid">${STARTERS.map((s, i) => `<div class="rc-st"><b>${esc(s[0])}</b><span>${esc(s[1])}</span><button type="button" class="fl-btn sm" data-rc-start="${i}">Load into the editor</button></div>`).join('')}</div></div>
      <div class="fl-card"><h2>Keep it, move it, share it</h2><p>Your recipe is yours. It lives on this device, not on our servers, so you can carry it anywhere allofus.one runs.</p>
        <div class="rc-f"><label class="rc-l">Save this recipe under a name<small>Keep a few and switch between them. Saved on this device.</small><span class="rc-row"><input type="text" id="rc-name" maxlength="40" placeholder="Weekday mornings" style="flex:1 1 200px;width:auto"><button type="button" class="fl-btn sm" id="rc-keep">Save a copy</button></span></label>
        <ul class="rc-saved" id="rc-saved"></ul>
        <div class="rc-row"><button type="button" class="fl-btn sm" id="rc-dl">Download recipe file</button><button type="button" class="fl-btn sm" id="rc-up">Load a recipe file</button><input type="file" id="rc-file" accept="application/json,.json" hidden><button type="button" class="fl-btn sm" id="rc-share">Copy share link</button></div>
        <input class="rc-link" id="rc-linkbox" readonly hidden aria-label="Share link for this recipe">
        <p style="margin:0">A shared recipe opens as a preview with every line spelled out. It never applies itself. A recipe holds only the settings on this page: no name, no account, no posts.</p></div></div>
      <div class="fl-card"><h2>What a recipe can never do</h2><ul class="rc-prom"><li>It cannot hide a post from you without a line on this page saying so.</li><li>It cannot follow you around the web or use your activity on other sites.</li><li>It cannot be changed by us behind your back. Only this device can edit it.</li></ul><p style="margin-top:8px">Want everything else you have here too? <a class="tx" href="/?v=mydata">Download your data</a>.</p></div>
    </div>`;
    const form = $('#rc-form', body);
    const read = () => { const f = new FormData(form); const now = current(); const reset = f.get('cardsReset') === 'on'; return clean({ name: '', sort: f.get('sort'), dear: f.get('dear'), more: f.get('more'), less: f.get('less'), mute: f.get('mute'), hideReposts: f.get('hideReposts') === 'on', cards: { off: f.get('cardsOn') !== 'on', fewer: reset ? [] : now.cards.fewer, hidden: reset ? [] : now.cards.hidden } }); };
    const fill = (r) => { r = clean(r); $$('[name=sort]', form).forEach(x => { x.checked = x.value === r.sort; }); form.dear.value = r.dear.join(', '); form.more.value = r.more.join(', '); form.less.value = r.less.join(', '); form.mute.value = r.mute.join(', '); form.hideReposts.checked = r.hideReposts; form.cardsOn.checked = !r.cards.off; form.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    form.onsubmit = (e) => { e.preventDefault(); reloadWith(read()); };
    $('#rc-reset', body).onclick = () => { if (isPlain(current())) { toast('Your feed is already plain newest first.'); return; } reloadWith({ sort: 'new' }); };
    $$('[data-rc-start]', body).forEach(b => b.onclick = () => { fill(STARTERS[+b.dataset.rcStart][2]); toast('Loaded into the editor. Press Save and apply to use it.'); });
    const drawSaved = () => { const a = saved(); $('#rc-saved', body).innerHTML = a.map((r, i) => `<li><span>${esc(r.name)}</span><button type="button" class="fl-btn sm p" data-rc-use="${i}">Use</button><button type="button" class="fl-btn sm" data-rc-edit="${i}">Open in editor</button><button type="button" class="fl-btn sm" data-rc-del="${i}">Remove</button></li>`).join(''); $$('[data-rc-use]', body).forEach(b => b.onclick = () => reloadWith(saved()[+b.dataset.rcUse])); $$('[data-rc-edit]', body).forEach(b => b.onclick = () => { fill(saved()[+b.dataset.rcEdit]); toast('Loaded into the editor.'); }); $$('[data-rc-del]', body).forEach(b => b.onclick = () => { const x = saved(); x.splice(+b.dataset.rcDel, 1); LS.set(SAVED, x); drawSaved(); }); };
    drawSaved();
    $('#rc-keep', body).onclick = () => { const n = String($('#rc-name', body).value || '').replace(/[<>]/g, '').trim().slice(0, 40); if (!n) { toast('Give it a name first.'); $('#rc-name', body).focus(); return; } const r = read(); r.name = n; const a = saved().filter(x => x.name.toLowerCase() !== n.toLowerCase()); a.unshift(r); LS.set(SAVED, a.slice(0, 12)); $('#rc-name', body).value = ''; drawSaved(); toast('Saved a copy on this device.'); };
    $('#rc-dl', body).onclick = () => { try { const blob = new Blob([fileOf(read())], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'allofus-feed-recipe.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); } catch (e) { toast('Could not make the file on this device.'); } };
    $('#rc-up', body).onclick = () => $('#rc-file', body).click();
    $('#rc-file', body).onchange = async (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 20000) { toast('That file is too big to be a feed recipe.'); return; } try { const j = JSON.parse(await f.text()); const r = j && j.recipe ? j.recipe : j; if (!r || typeof r !== 'object' || (!r.sort && !r.dear && !r.mute)) throw new Error('not a recipe'); fill(r); toast('Loaded into the editor. Press Save and apply to use it.'); } catch (er) { toast('That file is not a feed recipe.'); } };
    $('#rc-share', body).onclick = async () => { const link = shareLink(read()); const box = $('#rc-linkbox', body); box.hidden = false; box.value = link; try { await navigator.clipboard.writeText(link); toast('Link copied.'); } catch (e) { box.focus(); box.select(); toast('Copy the link from the box.'); } };
    if (incoming) { const drop = () => { incoming = null; try { history.replaceState(null, '', '/?v=recipe'); } catch (e) { } }; $('#rc-in-use', body).onclick = () => { const r = incoming; drop(); reloadWith(r); }; $('#rc-in-edit', body).onclick = () => { const r = incoming; drop(); $('#rc-in', body).remove(); fill(r); toast('Loaded into the editor. Press Save and apply to use it.'); }; $('#rc-in-no', body).onclick = () => { drop(); $('#rc-in', body).remove(); }; }
    justSaved = false;
  };
  draw();
}
