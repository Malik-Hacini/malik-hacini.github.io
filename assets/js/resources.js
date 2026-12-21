const library = document.querySelector('.library');
const tools = library.querySelector('.library-tools');
const [search, order] = tools.querySelectorAll('input, select');
const random = tools.querySelector('button');
random.onclick = () => {
  const links = library.querySelectorAll('li:not([hidden]) > div a[href]');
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

// Keep the numbered list intact. Each video also gets its own search result.
function indexVideos(items, subject) {
  const videos = new Map(items.filter(item => item.type === 'Video').map(item => [item.link.href, item]));
  for (const playlist of items.filter(item => item.type === 'Playlist')) {
    for (const video of playlist.row.querySelectorAll('details li')) {
      const link = video.querySelector('a');
      const { author, tags } = video.dataset;
      const keywords = normalize([link.textContent, tags].join(' '));
      playlist.text += ' ' + keywords;
      let item = videos.get(link.href);
      if (!item) {
        const row = document.createElement('li');
        row.dataset.type = 'Video';
        const body = document.createElement('div');
        const byline = document.createElement('small');
        byline.textContent = [author, link.textContent.includes(playlist.title) ? '' : playlist.title]
          .filter(Boolean).join(' · ');
        body.append(link.cloneNode(true), byline);
        row.append(playlist.row.querySelector('.icon').cloneNode(true), body);
        item = { row, title: link.textContent, type: 'Video', episode: true, text: subject + ' video youtube' };
        items.push(item);
        videos.set(link.href, item);
      }
      item.text += ' ' + keywords + ' ' + normalize([author, playlist.title].join(' '));
    }
  }
}

const groups = [...library.querySelectorAll('section')].map(section => {
  const list = section.querySelector('ol');
  const topic = section.querySelector('h2').firstChild.textContent.trim();
  const subject = normalize([topic, subjects[topic]].join(' '));
  const items = [...list.children].map(row => {
    const { type, tags, level, year, channel } = row.dataset;
    const link = row.querySelector('a, strong');
    const text = normalize([subject, type, tags, level, channel, year, row.querySelector('div').textContent].join(' '));
    const starred = !!row.querySelector('.favorite');
    return { row, link, type, title: link.textContent, year: parseInt(year), text, starred };
  });
  groupByChannel(items);
  indexVideos(items, subject);
  return { section, list, items, count: section.querySelector('h2 span') };
});

function update() {
  const query = normalize(search.value);
  if (Boolean(query) !== searching) {
    searching = Boolean(query);
    arrange();
  }
  const matchers = query.split(/\s+/).map(matcher);
  // A format word can also be part of a topic, e.g. "règle de la chaîne".
  const phrase = query.includes(' ');
  let total = 0;
  for (const { section, items, count } of groups) {
    let matches = 0;
    for (const item of items) {
      const found = matchers.every(test => test(item)) || (phrase && item.text.includes(query));
      item.row.hidden = !found || (!searching && item.episode);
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
    for (const { row, sublist, episode } of sorted) {
      if (!searching && episode) row.remove();
      else (searching || !sublist ? list : sublist).append(row);
    }
  }
}

order.onchange = arrange;
search.oninput = update;
tools.hidden = false;
update();
