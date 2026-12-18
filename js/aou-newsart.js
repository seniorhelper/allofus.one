/* ============================================================
   allofus.one · story art (2026-12-18)
   Original, code-drawn picture tiles for news stories and link previews that arrive with no picture of
   their own (or with a publisher's one-size-fits-all share image). Nothing is downloaded: each tile is a
   small SVG built here from the story's topic (read from its headline) and a hash of the headline, so two
   stories never get the same tile and the same story always gets the same one.
   artFor(title, tag) -> a data: URL safe to use in <img src> or an unquoted CSS url().
   isGeneric(url)     -> true when a picture URL is a known site-wide placeholder, not a story picture.
   ============================================================ */
const TOPICS = [
  ['tech', 'Tech', /\b(a\.?i\.?|artificial intelligence|software|apps?|robots?|chips?|tech|technology|cyber|data|internet|online|digital|startup|computing|computers?|phones?|gadgets?|code|coding|openai|google|apple|microsoft|meta|nvidia)\b/],
  ['money', 'Business', /\b(markets?|stocks?|econom\w*|banks?|inflation|rates?|prices?|business\w*|trade|tariffs?|jobs?|earnings|sales|retail|crypto|bitcoin|investors?|company|companies|ceo|billion|million|deal|merger|workers?)\b/],
  ['health', 'Health', /\b(health\w*|medical|medicine|hospitals?|vaccines?|disease|doctors?|drugs?|cancer|mental|fitness|wellness|nutrition|sleep|virus|patients?|clinic)\b/],
  ['space', 'Science', /\b(nasa|space|moon|mars|planets?|science|scientists?|research\w*|study|studies|telescope|physics|discover\w*|rocket|orbit|asteroid|galaxy|lab|fossil)\b/],
  ['nature', 'Planet', /\b(climate|weather|storms?|hurricane|wildfires?|earthquake|floods?|environment\w*|energy|solar|wind|ocean|sea|wildlife|animals?|forest|river|snow|heat|drought|volcano|species)\b/],
  ['sports', 'Sports', /\b(sports?|games?|teams?|league|cup|olympi\w*|nba|nfl|mlb|nhl|soccer|football|baseball|basketball|tennis|golf|coach|season|championship|match|race|athletes?)\b/],
  ['world', 'World', /\b(election\w*|president\w*|congress|senate|government|court|law|war|minister|policy|nations?|border|votes?|summit|treaty|leaders?|parliament|diploma\w*|united nations|global)\b/],
  ['arts', 'Culture', /\b(film|movies?|music|art|artists?|books?|museum|festival|culture|tv|shows?|stars?|album|theater|theatre|concert|award\w*|design|fashion|games? studio)\b/],
  ['home', 'Community', /\b(homes?|housing|real estate|construction|city|cities|schools?|community|communities|family|families|neighbo\w*|local|students?|teachers?|volunteers?|town)\b/],
  ['travel', 'Travel', /\b(travel\w*|flights?|airlines?|airport|tourism|tourists?|hotels?|cruise|trains?|rail|road trip|destinations?)\b/]
];
const PAL = {
  tech: [['#2563eb', '#7c3aed'], ['#0891b2', '#4f46e5'], ['#6d28d9', '#db2777']],
  money: [['#059669', '#0e7490'], ['#16a34a', '#ca8a04'], ['#0f766e', '#2563eb']],
  space: [['#4338ca', '#0ea5e9'], ['#7e22ce', '#2563eb'], ['#1d4ed8', '#c026d3']],
  health: [['#e11d48', '#f97316'], ['#db2777', '#7c3aed'], ['#dc2626', '#d97706']],
  nature: [['#16a34a', '#0891b2'], ['#65a30d', '#059669'], ['#0d9488', '#2563eb']],
  sports: [['#ea580c', '#dc2626'], ['#d97706', '#16a34a'], ['#c2410c', '#7c3aed']],
  world: [['#0369a1', '#0d9488'], ['#1d4ed8', '#0891b2'], ['#0e7490', '#4f46e5']],
  arts: [['#c026d3', '#ea580c'], ['#9333ea', '#e11d48'], ['#db2777', '#d97706']],
  home: [['#d97706', '#e11d48'], ['#ca8a04', '#16a34a'], ['#ea580c', '#0891b2']],
  travel: [['#0284c7', '#16a34a'], ['#0891b2', '#d97706'], ['#2563eb', '#db2777']],
  news: [['#0369a1', '#7c3aed'], ['#0f766e', '#ca8a04'], ['#4f46e5', '#e11d48']]
};
/* glyphs are drawn in a 120 x 120 box, white line art */
const G = {
  tech: '<rect x="30" y="30" width="60" height="60" rx="9"/><rect x="47" y="47" width="26" height="26" rx="4" fill="#fff" fill-opacity=".9" stroke="none"/><path d="M45 30V14M60 30V14M75 30V14M45 106V90M60 106V90M75 106V90M30 45H14M30 60H14M30 75H14M106 45H90M106 60H90M106 75H90"/>',
  money: '<path d="M16 102h92"/><rect x="24" y="68" width="16" height="28" rx="3" fill="#fff" fill-opacity=".9" stroke="none"/><rect x="50" y="50" width="16" height="46" rx="3" fill="#fff" fill-opacity=".9" stroke="none"/><rect x="76" y="34" width="16" height="62" rx="3" fill="#fff" fill-opacity=".9" stroke="none"/><path d="M20 50 46 30l18 10 36-26M84 14h16v16"/>',
  space: '<circle cx="60" cy="62" r="28" fill="#fff" fill-opacity=".9" stroke="none"/><ellipse cx="60" cy="62" rx="52" ry="15" transform="rotate(-20 60 62)"/><path d="M100 18v12M94 24h12M20 92v10M15 97h10"/><circle cx="24" cy="26" r="3.5" fill="#fff" stroke="none"/>',
  health: '<path d="M60 100C30 80 14 62 14 43c0-13 10-23 23-23 9 0 17 5 23 13 6-8 14-13 23-13 13 0 23 10 23 23 0 19-16 37-46 57z" fill="#fff" fill-opacity=".22"/><path d="M22 62h20l8-18 12 34 9-22 6 6h22"/>',
  nature: '<path d="M26 96C22 54 46 24 98 20c2 46-20 76-62 78" fill="#fff" fill-opacity=".22"/><path d="M26 96C22 54 46 24 98 20c2 46-20 76-62 78M24 104c14-30 32-48 58-66"/>',
  sports: '<path d="M38 18h44v26a22 22 0 0 1-44 0z" fill="#fff" fill-opacity=".22"/><path d="M38 18h44v26a22 22 0 0 1-44 0zM38 26H20c0 16 8 24 20 26M82 26h18c0 16-8 24-20 26M60 66v20M40 102h40M48 102c0-9 5-16 12-16s12 7 12 16"/>',
  world: '<circle cx="60" cy="60" r="44" fill="#fff" fill-opacity=".18"/><circle cx="60" cy="60" r="44"/><ellipse cx="60" cy="60" rx="19" ry="44"/><path d="M16 60h88M23 38h74M23 82h74"/>',
  arts: '<path d="M60 16c-26 0-46 18-46 42 0 22 18 40 40 40 8 0 10-6 7-11-4-7 0-14 9-14h10c16 0 26-10 26-24 0-19-20-33-46-33z" fill="#fff" fill-opacity=".22"/><path d="M60 16c-26 0-46 18-46 42 0 22 18 40 40 40 8 0 10-6 7-11-4-7 0-14 9-14h10c16 0 26-10 26-24 0-19-20-33-46-33z"/><circle cx="36" cy="54" r="6" fill="#fff" stroke="none"/><circle cx="52" cy="36" r="6" fill="#fff" stroke="none"/><circle cx="76" cy="36" r="6" fill="#fff" stroke="none"/>',
  home: '<path d="M22 56 60 22l38 34v44H22z" fill="#fff" fill-opacity=".22"/><path d="M12 60 60 18l48 42M22 52v48h76V52M50 100V72h20v28"/>',
  travel: '<path d="M106 16 14 54l34 12 12 34z" fill="#fff" fill-opacity=".22"/><path d="M106 16 14 54l34 12 12 34zM48 66l58-50"/>',
  news: '<rect x="18" y="24" width="72" height="76" rx="7" fill="#fff" fill-opacity=".22"/><path d="M18 31a7 7 0 0 1 7-7h58a7 7 0 0 1 7 7v62a7 7 0 0 0 14 0V44H90M34 44h40M34 60h40M34 76h24"/>'
};
const hash = (s) => { let h = 2166136261; s = String(s || ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const topicOf = (title, tag) => { const t = (String(title || '') + ' ' + String(tag || '')).toLowerCase(); for (const [k, label, re] of TOPICS) if (re.test(t)) return [k, label]; return ['news', 'News']; };
export const isGeneric = (url) => !url || /\/agn-og\.|\/(default|placeholder|og-default|share-default)[\w-]*\.(png|jpe?g|webp)(\?|$)/i.test(String(url));
const cache = new Map();
export function artFor(title, tag) {
  const key = String(title || '') + '|' + String(tag || ''); if (cache.has(key)) return cache.get(key);
  const [k, label] = topicOf(title, tag); const h = hash(key); const [c1, c2] = PAL[k][h % 3]; const flip = (h >> 3) & 1; const pat = (h >> 5) % 3; const ox = 70 + ((h >> 8) % 120), oy = 40 + ((h >> 12) % 90), r1 = 120 + ((h >> 16) % 90);
  let deco = '';
  if (pat === 0) { for (let y = 28; y < 360; y += 34) for (let x = 28 + ((y / 34) % 2) * 17; x < 640; x += 34) deco += `<circle cx="${x}" cy="${y}" r="2.6"/>`; deco = `<g fill="#fff" fill-opacity=".16">${deco}</g>`; }
  else if (pat === 1) { for (let x = -360; x < 640; x += 38) deco += `<path d="M${x} 360 ${x + 360} 0"/>`; deco = `<g stroke="#fff" stroke-opacity=".12" stroke-width="10">${deco}</g>`; }
  else { for (let i = 0; i < 6; i++) deco += `<circle cx="${flip ? 640 - ox : ox}" cy="${oy}" r="${40 + i * 44}"/>`; deco = `<g fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="3">${deco}</g>`; }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="${flip ? 1 : 0}" y1="0" x2="${flip ? 0 : 1}" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="${flip ? ox : 640 - ox}" cy="${360 - oy}" r="${r1}" fill="#fff" fill-opacity=".1"/><circle cx="${flip ? 640 - ox * 0.6 : ox * 0.6}" cy="${oy * 0.7}" r="${r1 * 0.45}" fill="#fff" fill-opacity=".08"/>${deco}<g transform="translate(212 72) scale(1.8)" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">${G[k]}</g><text x="26" y="336" font-family="system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif" font-size="22" font-weight="800" letter-spacing="3" fill="#fff" fill-opacity=".92">${label.toUpperCase()}</text></svg>`;
  const url = 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/'/g, '%27');
  cache.set(key, url); return url;
}
/* the picture to show for a story: its own when it has a real one, otherwise a drawn tile */
export const pictureFor = (item) => (item && item.image && !isGeneric(item.image)) ? item.image : artFor(item && item.title, item && item.tag);
