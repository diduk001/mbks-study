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

function render() {
  if (!questions) return;
  const query = normalize(input.value);
  const hits = query ? questions.filter(row => row.keys.some(key => key.includes(query))) : [];
  results.replaceChildren();
  statusLine.textContent = !query ? '25 вариантов · 125 вопросов и 2 дополнительных'
    : hits.length ? 'Найдено вопросов: ' + hits.length
    : 'Совпадений нет. Попробуйте более короткий фрагмент вопроса.';
  for (const row of hits) {
    const card = document.createElement('details');
    const summary = document.createElement('summary');
    const variant = row.v ? 'Вариант ' + row.v : 'Вне вариантов';
    summary.append(element('span', variant + ' · Вопрос ' + row.n, 'meta'),
      element('span', row.q, 'question'));
    card.append(summary);
    card.addEventListener('toggle', () => { if (card.open) showAnswer(card, row); });
    if (hits.length === 1) {
      card.open = true;
      showAnswer(card, row);
    }
    results.append(card);
  }
}

input.addEventListener('input', render);
fetch('answers.json').then(response => {
  if (!response.ok) throw new Error('answer index');
  return response.json();
}).then(rows => {
  questions = rows.map(row => ({ ...row, keys: [row.q, row.alias || ''].map(normalize) }));
  render();
}).catch(() => { statusLine.textContent = 'Не удалось загрузить вопросы. Обновите страницу.'; });
