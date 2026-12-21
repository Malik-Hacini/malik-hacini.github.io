const library = document.querySelector('.library');
const tools = library.querySelector('.library-tools');
const [search, order] = tools.querySelectorAll('input, select');
const random = tools.querySelector('button');
random.onclick = () => {
  const links = library.querySelectorAll('li:not([hidden]) a[href]');
  if (links.length) location.assign(links[Math.floor(Math.random() * links.length)].href);
};

const empty = library.querySelector('[role="status"]');
const normalize = text => text.toLowerCase().normalize('NFKD')
  .replace(/\p{M}/gu, '').replaceAll('œ', 'oe').replaceAll('æ', 'ae')
  .replace(/['’]/g, '').replace(/[^\p{L}\p{N}★⭐]+/gu, ' ').trim()
  .replace(/isation(s?)\b/g, 'ization$1').replace(/\b(behavi|col|fav|hon|lab|neighb|rig)our/g, '$1or');

const subjects = {
  Mathematics: 'maths mathématiques',
  Physics: 'physique',
  'Philosophy of Mathematics': 'philosophie des mathématiques',
};

// Reserve exact format words so "books" only returns books, even when a note mentions one.
const formats = {
  Book: 'book books livre livres',
  Channel: 'channel channels chaine chaines',
  Video: 'video videos',
  Playlist: 'playlist playlists',
  Essay: 'essay essays essai essais',
  Paper: 'paper papers article articles',
  Post: 'post posts billet billets',
  Course: 'course courses cours',
  Website: 'website websites site sites',
};
const formatByWord = new Map();
for (const [type, words] of Object.entries(formats)) {
  for (const word of words.split(' ')) formatByWord.set(word, type);
}
const favoriteTerm = /^(?:stars?|starred|favs?|favorites?|favoris?|etoilee?s?|★|⭐)$/;

function matcher(term) {
  if (favoriteTerm.test(term)) return item => item.starred;
  const format = formatByWord.get(term);
  if (format) return item => item.type === format;

  const singular = term.replace(/ies$/, 'y').replace(/([^siu])s$/, '$1');
  if (singular === term || singular.length < 3) return item => item.text.includes(term);
  return item => item.text.includes(term) || item.text.includes(singular);
}

function groupByChannel(items) {
  const channels = new Map();
  const youtube = items.filter(({ link }) => /(^|\.)youtube\.com$|^youtu\.be$/.test(link.hostname));
  for (const { row, type, title, link } of youtube) {
    if (type !== 'Channel') continue;
    channels.set(link.pathname.replace(/^\/|\/$/g, ''), row);
    channels.set(title, row);
  }
  for (const item of youtube) {
    if (!['Video', 'Playlist'].includes(item.type)) continue;
    const { row } = item;
    const parent = channels.get(row.dataset.channel || row.querySelector('small')?.textContent);
    if (parent) item.sublist = parent.querySelector('ol') || parent.appendChild(document.createElement('ol'));
  }
}

const groups = [...library.querySelectorAll('section')].map(section => {
  const list = section.querySelector('ol');
  const topic = section.querySelector('h2').firstChild.textContent.trim();
  const items = [...list.children].map(row => {
    const { type, tags, level, year, channel } = row.dataset;
    const link = row.querySelector('a, strong');
    const text = normalize([topic, subjects[topic], type, tags, level, channel, row.textContent].join(' '));
    const starred = !!row.querySelector('.favorite');
    return { row, link, type, title: link.textContent, year: parseInt(year), text, starred };
  });
  groupByChannel(items);
  return { section, list, items, count: section.querySelector('h2 span') };
});

function update() {
  const query = normalize(search.value);
  if (Boolean(query) !== searching) {
    searching = Boolean(query);
    arrange();
  }
  const matchers = query.split(/\s+/).map(matcher);
  let total = 0;
  for (const { section, items, count } of groups) {
    let matches = 0;
    for (const item of items) {
      item.row.hidden = !matchers.every(test => test(item));
      if (!item.row.hidden) matches++;
    }
    section.hidden = matches === 0;
    count.textContent = matches;
    total += matches;
  }
  empty.hidden = total > 0;
  random.disabled = total === 0;
}

// Browse by channel, but search and sort matching resources independently.
let searching;
function arrange() {
  for (const { list, items } of groups) {
    const sorted = items.slice();
    if (order.value === 'title') sorted.sort((a, b) => a.title.localeCompare(b.title));
    if (['newest', 'oldest'].includes(order.value)) {
      const direction = order.value === 'newest' ? -1 : 1;
      sorted.sort((a, b) => (a.year && b.year) ? direction * (a.year - b.year) : !!b.year - !!a.year);
    }
    for (const { row, sublist } of sorted) {
      (searching || !sublist ? list : sublist).append(row);
    }
  }
}

order.onchange = arrange;
search.oninput = update;
tools.hidden = false;
update();
