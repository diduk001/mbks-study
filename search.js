const input = document.querySelector('#query');
const statusLine = document.querySelector('#status');
const results = document.querySelector('#results');
let questions;

// The asterisk denotes the Bell–LaPadula *-property. Arrows, operators,
// Cyrillic/Latin lookalikes and е/ё also carry meaning in these questions.
function normalize(text) {
  return text.normalize('NFC').toLocaleLowerCase('ru')
    .replace(/[\p{P}\s]/gu, char => char === '*' ? char : '');
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function showAnswer(card, row) {
  if (card.querySelector('.answer')) return;
  const answer = element('div', '', 'answer');
  for (const paragraph of row.a.split('\n\n')) {
    answer.append(element('p', paragraph));
  }
  for (const [index, path] of row.images.entries()) {
    const link = document.createElement('a');
    link.href = path;
    const img = document.createElement('img');
    img.src = path;
    img.loading = 'lazy';
    img.alt = 'Рисунок ' + (index + 1) + ' к вопросу «' + row.q + '» (открыть крупнее)';
    link.append(img);
    answer.append(link);
  }
  card.append(answer);
}

function openVariant(rows, trigger) {
  const offset = window.scrollY;
  const panel = element('section', '', 'variant');
  panel.id = 'selected-variant';
  const back = element('button', '← К результатам');
  back.type = 'button';
  const heading = element('h2', 'Вариант ' + rows[0].v);
  heading.tabIndex = -1;
  panel.append(back, heading);
  for (const row of rows) {
    const task = element('article', '', 'task');
    task.append(element('h3', row.n + '. ' + row.q));
    showAnswer(task, row);
    panel.append(task);
  }
  results.hidden = true;
  results.after(panel);
  heading.focus({preventScroll: true});
  panel.scrollIntoView();
  back.addEventListener('click', () => {
    panel.remove();
    results.hidden = false;
    trigger.focus({preventScroll: true});
    window.scrollTo(0, offset);
  });
}

function render() {
  if (!questions) return;
  document.querySelector('#selected-variant')?.remove();
  results.hidden = false;
  results.replaceChildren();
  const query = normalize(input.value);
  document.querySelector('#frequent').hidden = Boolean(query);
  const hits = new Set(query ? questions.filter(row => row.keys.some(key => key.includes(query))) : []);
  const variants = new Set(Array.from(hits, row => row.v).filter(Boolean));
  const extras = Array.from(hits).filter(row => !row.v);
  statusLine.textContent = !query ? '25 вариантов · 125 вопросов и 2 дополнительных'
    : hits.size ? 'Вариантов: ' + variants.size + ' · Совпадений: ' + hits.size
    : 'Совпадений нет. Попробуйте более короткий фрагмент вопроса.';

  for (const variant of variants) {
    const rows = questions.filter(row => row.v === variant);
    const card = element('section', '', 'variant');
    card.append(element('h2', 'Вариант ' + variant));
    const list = document.createElement('ol');
    for (const row of rows) {
      const item = document.createElement('li');
      if (hits.has(row)) {
        item.className = 'match';
        item.append(element('small', 'Совпадение'));
      }
      item.append(document.createTextNode(row.q));
      list.append(item);
    }
    const open = element('button', 'Все ответы варианта ' + variant);
    open.type = 'button';
    open.addEventListener('click', () => openVariant(rows, open));
    card.append(list, open);
    results.append(card);
  }
  for (const row of extras) {
    const card = document.createElement('details');
    card.append(element('summary', 'Вне вариантов · ' + row.q));
    card.addEventListener('toggle', () => { if (card.open) showAnswer(card, row); });
    card.open = hits.size === 1;
    results.append(card);
  }
}

for (const shortcut of document.querySelectorAll('#frequent button')) {
  shortcut.addEventListener('click', () => {
    input.value = shortcut.dataset.query;
    input.focus();
    render();
  });
}
input.addEventListener('input', render);
fetch('answers.json').then(response => {
  if (!response.ok) throw new Error('answer index');
  return response.json();
}).then(rows => {
  questions = rows.map(row => ({ ...row, keys: [row.q, row.alias || ''].map(normalize) }));
  render();
}).catch(() => { statusLine.textContent = 'Не удалось загрузить вопросы. Обновите страницу.'; });
