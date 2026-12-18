/* ============================================================
   allofus.one · Meet the Makers (2026-12-18)
   The place to browse, search and follow the people who make and teach here (members approved in Spark Studio).
   Two tabs: the directory (cards with a search box) and the Makers feed (only makers' posts, newest first).
   The founder is always the first card, labeled Founder, so the page is never empty.
   Where the list comes from, in this order (each step is used only when the one before is not available):
     1. rpc makers_directory          (added by allofus-ALL-v163.sql)
     2. creator_profiles (enabled)    (only readable where the database allows it)
     3. recent public posters checked one by one with the existing rpc creator_card (at most 16, cached 30 minutes)
   makersView(body, ctx) is opened by aou-flat2.js at /?v=makers. ctx: { sb, live, getMe, toast, nav, feedList, founder, names, fillNames }.
   ============================================================ */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CACHE = 'aou_makers', TTL = 30 * 60 * 1000;
const FOUNDER_LINE = 'Building allofus.one in Denver. Posts new projects, did-you-knows and optical illusions.';
const safeImg = (u) => (typeof u === 'string' && /^https:\/\//i.test(u)) ? u : '';

export const MAKERS_CSS = `.mk{max-width:1080px;margin:0 auto;padding:16px clamp(12px,2.2vw,24px) 40px;display:grid;gap:14px}.mk h1{font:800 clamp(24px,3.4vw,32px)/1.15 var(--ff,system-ui,sans-serif);margin:0 0 6px;color:#0b1a3a}.mk h2{font:800 18px/1.25 var(--ff,system-ui,sans-serif);margin:0 0 8px;color:#0b1a3a}.mk p{margin:0 0 8px;color:#334155;font:500 14.5px/1.55 var(--ff,system-ui,sans-serif)}.mk .lead{font-size:16px;color:#1e293b;max-width:720px}.mk-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.mk-tabs{display:flex;gap:8px;flex-wrap:wrap}.mk-tabs button{border:2px solid #0369a1;background:#fff;color:#0369a1;border-radius:8px;padding:9px 16px;font:800 14.5px var(--ff,system-ui,sans-serif);cursor:pointer;min-height:42px}.mk-tabs button[aria-selected=true]{background:#0369a1;color:#fff}.mk-tabs button:focus-visible{outline:3px solid #bae6fd;outline-offset:2px}.mk-find{flex:1 1 240px;min-width:0;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:8px;padding:10px 12px;font:500 15px var(--ff,system-ui,sans-serif);background:#fff;color:#0f172a}.mk-find:focus{outline:3px solid #bae6fd;border-color:#0369a1}.mk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}.mk-card{background:#fff;border:1.5px solid #e2e8f0;border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:8px;min-width:0}.mk-card.first{border-color:#f59e0b;box-shadow:0 0 0 3px #fef3c7}.mk-top{display:flex;gap:12px;align-items:center;min-width:0}.mk-av{flex:none;width:58px;height:58px;border-radius:50%;background:#e0f2fe center/cover;display:grid;place-items:center;font:800 22px var(--ff,system-ui,sans-serif);color:#0369a1}.mk-id{min-width:0}.mk-id b{display:block;font:800 16px/1.25 var(--ff,system-ui,sans-serif);color:#0b1a3a;overflow-wrap:anywhere}.mk-id small{display:block;font:500 12.5px var(--ff,system-ui,sans-serif);color:#475569;overflow-wrap:anywhere}.mk-badge{display:inline-block;background:#fef3c7;color:#92400e;border:1px solid #f59e0b;border-radius:6px;padding:1px 8px;font:800 11px var(--ff,system-ui,sans-serif);letter-spacing:.04em;text-transform:uppercase;margin-bottom:3px}.mk-card p{flex:1;margin:0;font-size:14px;color:#334155;overflow-wrap:anywhere}.mk-empty{border:1.5px dashed #94a3b8;border-radius:12px;padding:16px;background:#f8fafc}.mk-facts{margin:0;padding-left:18px;color:#334155;font:500 14.5px/1.6 var(--ff,system-ui,sans-serif)}.mk a.tx{color:#0369a1;font-weight:700}.mk-count{font:700 13px var(--ff,system-ui,sans-serif);color:#475569}`;
const css = () => { if (document.getElementById('aou-makers-css')) return; const s = document.createElement('style'); s.id = 'aou-makers-css'; s.textContent = MAKERS_CSS; document.head.appendChild(s); };

async function loadMakers(ctx) {
  const sb = ctx.sb, me = ctx.getMe && ctx.getMe(), F = ctx.founder; let rows = null;
  try { const c = JSON.parse(sessionStorage.getItem(CACHE) || 'null'); if (c && Date.now() - c.t < TTL && c.signed === !!me && Array.isArray(c.rows)) rows = c.rows; } catch (e) { }
  if (!rows && ctx.live && sb) {
    rows = [];
    try { const { data, error } = await sb.rpc('makers_directory', { p_limit: 80 }); if (error) throw error; (data || []).forEach(r => rows.push({ id: r.user_id, username: r.username, name: r.display_name, avatar: r.avatar, headline: r.headline })); }
    catch (e1) {
      let ids = [], heads = {};
      try { const { data, error } = await sb.from('creator_profiles').select('user_id,headline').eq('enabled', true).limit(80); if (error) throw error; (data || []).forEach(r => { ids.push(r.user_id); heads[r.user_id] = r.headline; }); } catch (e2) { }
      if (ids.length <= 1 && me) { /* the table only shows a member their own row: look at who has posted lately and ask the public maker card for each */
        try { const { data } = await sb.from('feed_posts').select('user_id').eq('public', true).order('created_at', { ascending: false }).limit(120); const seen = []; (data || []).forEach(r => { if (r.user_id && !seen.includes(r.user_id)) seen.push(r.user_id); }); if (F && !seen.includes(F)) seen.unshift(F);
          const got = await Promise.all(seen.slice(0, 16).map(id => sb.rpc('creator_card', { p_user: id }).then(r => [id, r && r.data], () => [id, null])));
          got.forEach(([id, card]) => { if (card && ((card.handles && card.handles.length) || card.headline) && !ids.includes(id)) { ids.push(id); heads[id] = card.headline; } }); } catch (e3) { }
      }
      if (ids.length) { try { await ctx.fillNames(ids.map(id => ({ user_id: id }))); } catch (e4) { } const N = ctx.names(); ids.forEach(id => { const n = N[id] || {}; if (n.username) rows.push({ id, username: n.username, name: n.name, avatar: n.avatar, headline: heads[id] }); }); }
    }
    try { sessionStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), signed: !!me, rows })); } catch (e) { }
  }
  rows = (rows || []).filter(r => r && r.id);
  /* the founder is always first */
  let f = rows.find(r => r.id === F); rows = rows.filter(r => r.id !== F);
  if (!f) { f = { id: F }; if (ctx.live && sb) { try { await ctx.fillNames([{ user_id: F }]); const n = ctx.names()[F] || {}; f.username = n.username; f.name = n.name; f.avatar = n.avatar; } catch (e) { } } }
  f.founder = true; if (!f.headline) f.headline = FOUNDER_LINE; if (!f.name) f.name = 'Zach';
  rows.sort((a, b) => String(a.name || a.username || '').localeCompare(String(b.name || b.username || '')));
  return [f].concat(rows);
}
const cardHTML = (m) => { const av = safeImg(m.avatar); const nm = m.name || m.username || 'Maker'; const href = m.username ? '/?u=' + encodeURIComponent(m.username) : '';
  return `<article class="mk-card${m.founder ? ' first' : ''}" data-mk="${esc((nm + ' ' + (m.username || '') + ' ' + (m.headline || '')).toLowerCase())}"><div class="mk-top"><span class="mk-av"${av ? ` style="background-image:url(${esc(av)});color:transparent"` : ''}>${esc(nm[0].toUpperCase())}</span><span class="mk-id">${m.founder ? '<span class="mk-badge">Founder</span>' : ''}<b>${esc(nm)}</b>${m.username ? `<small>@${esc(m.username)}</small>` : ''}</span></div><p>${esc(m.headline || 'Maker on allofus.one.')}</p>${href ? `<a class="fl-btn sm" href="${href}">See profile and posts</a>` : ''}</article>`; };

export async function makersView(body, ctx) {
  css(); const me = ctx.getMe && ctx.getMe(); let tab = /[?&]tab=feed\b/.test(location.search) ? 'feed' : 'makers';
  body.innerHTML = `<div class="mk">
    <div class="fl-card"><h1>Meet the Makers</h1><p class="lead">Makers are members who share what they make and teach: art, music, builds, guides and good ideas. Browse them, search them, or read a feed of only their posts.</p><div class="mk-row"><a class="fl-btn p" href="/?v=sparkstudio">Become a maker</a><a class="fl-btn" href="/spark-studio/">How Spark Studio works</a></div></div>
    <div class="mk-tabs" role="tablist" aria-label="Meet the Makers"><button type="button" role="tab" data-mk-tab="makers" aria-selected="${tab === 'makers'}">Makers</button><button type="button" role="tab" data-mk-tab="feed" aria-selected="${tab === 'feed'}">Makers feed</button></div>
    <div id="mk-pane"><div class="fl-empty">Loading makers…</div></div>
    <div class="fl-card"><h2>How makers work here</h2><ul class="mk-facts"><li>Every maker application is reviewed by a person.</li><li>Makers keep 100% of what fans tip them. allofus.one never takes a cut.</li><li>The Makers feed is newest first. Nobody can pay to be placed higher on this page.</li></ul></div>
  </div>`;
  const pane = $('#mk-pane', body); let makers = [];
  const showMakers = () => {
    const others = makers.length - 1;
    pane.innerHTML = `<div class="mk-row" style="margin-bottom:12px"><input class="mk-find" id="mk-find" type="search" placeholder="Search makers by name or what they make" aria-label="Search makers"><span class="mk-count" id="mk-count" role="status"></span></div><div class="mk-grid" id="mk-grid">${makers.map(cardHTML).join('')}</div>${others < 1 ? `<div class="mk-empty" style="margin-top:12px"><h2>${me ? 'The next card could be yours' : 'Makers are joining now'}</h2><p>${me ? 'Makers are just getting started here. If you make, teach or share something, apply in Spark Studio and your card appears on this page once a person approves it.' : 'Join free to see every maker, read the Makers feed and apply to be one.'}</p><div class="mk-row">${me ? '<a class="fl-btn p sm" href="/?v=sparkstudio">Apply in Spark Studio</a>' : '<button type="button" class="fl-btn p sm" data-join>Join free</button><button type="button" class="fl-btn sm" data-signin>Sign in</button>'}</div></div>` : ''}<p style="margin-top:12px">Looking for someone who is not a maker? <a class="tx" href="/?v=search">Search all members</a>.</p>`;
    const find = $('#mk-find', pane), count = $('#mk-count', pane);
    const run = () => { const q = find.value.trim().toLowerCase(); let n = 0; $$('.mk-card', pane).forEach(c => { const ok = !q || c.dataset.mk.includes(q); c.hidden = !ok; if (ok) n++; }); count.textContent = q ? (n ? `${n} match${n === 1 ? '' : 'es'}` : 'No makers match that yet.') : `${makers.length} maker${makers.length === 1 ? '' : 's'}`; };
    find.oninput = run; run();
  };
  const showFeed = () => { pane.innerHTML = '<p style="margin:0 0 10px">Posts from makers only, newest first.</p><div id="mk-feed"></div>'; ctx.feedList($('#mk-feed', pane), { users: makers.map(m => m.id), publicOnly: true, makers: true, noRank: true, noAds: true, sort: 'new' }); };
  const show = () => { $$('[data-mk-tab]', body).forEach(b => b.setAttribute('aria-selected', String(b.dataset.mkTab === tab))); if (tab === 'feed') showFeed(); else showMakers(); };
  $$('[data-mk-tab]', body).forEach(b => b.onclick = () => { tab = b.dataset.mkTab; show(); });
  try { makers = await loadMakers(ctx); } catch (e) { makers = [{ id: ctx.founder, founder: true, name: 'Zach', headline: FOUNDER_LINE }]; }
  if (!body.isConnected || !pane.isConnected) return;
  show();
}
