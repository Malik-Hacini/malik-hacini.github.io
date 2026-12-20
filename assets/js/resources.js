const library = document.querySelector('.library');
const tools = library.querySelector('.library-tools');
const [search, filter, order] = tools.querySelectorAll('input, select');
const random = tools.querySelector('button');
random.onclick = () => {
  const links = library.querySelectorAll('li:not([hidden]) a[href]');
  if (links.length) location.assign(links[Math.floor(Math.random() * links.length)].href);
};

const empty = library.querySelector('[role="status"]');
const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('œ', 'oe');

const favoriteTerm = /^(?:stars?|starred|favs?|favou?rites?|favoris?|etoiles?|★|⭐)$/;

const groups = [...library.querySelectorAll('section')].map(section => {
  const list = section.querySelector('ol');
  const topic = section.querySelector('h2').firstChild.textContent.trim();
  const items = [...list.children].map(row => {
    const { type, tags, level, year } = row.dataset;
    const title = row.querySelector('a, strong').textContent;
    const text = normalize([topic, type, tags, level, row.textContent].join(' '));
    const starred = !!row.querySelector('.favorite');
    return { row, topic, type, level, title, year: parseInt(year), text, starred };
  });
  return { section, list, items, count: section.querySelector('h2 span') };
});

const resources = groups.flatMap(group => group.items);
for (const [key, label] of Object.entries({topic: 'Collection', type: 'Format', level: 'Level'})) {
  const options = document.createElement('optgroup');
  options.label = label;
  options.dataset.key = key;
  const values = new Set(resources.map(item => item[key]).filter(Boolean));
  for (const value of values) options.append(new Option(value, value));
  if (values.size) filter.append(options);
}

function update() {
  const terms = normalize(search.value).trim().split(/\s+/);
  const favorites = filter.value === 'starred' || terms.some(term => favoriteTerm.test(term));
  const words = terms.filter(term => !favoriteTerm.test(term));
  const key = filter.selectedOptions[0].parentElement.dataset.key;
  let total = 0;
  for (const { section, items, count } of groups) {
    let matches = 0;
    for (const item of items) {
      item.row.hidden = (favorites && !item.starred) || (key && item[key] !== filter.value)
        || !words.every(term => item.text.includes(term));
      if (!item.row.hidden) matches++;
    }
    section.hidden = matches === 0;
    count.textContent = matches;
    total += matches;
  }
  empty.hidden = total > 0;
  random.disabled = total === 0;
}

order.onchange = () => {
  for (const { list, items } of groups) {
    const sorted = items.slice();
    if (order.value === 'title') sorted.sort((a, b) => a.title.localeCompare(b.title));
    if (['newest', 'oldest'].includes(order.value)) {
      const direction = order.value === 'newest' ? -1 : 1;
      sorted.sort((a, b) => (a.year && b.year) ? direction * (a.year - b.year) : !!b.year - !!a.year);
    }
    list.append(...sorted.map(item => item.row));
  }
};

search.oninput = filter.onchange = update;
tools.hidden = false;
update();
