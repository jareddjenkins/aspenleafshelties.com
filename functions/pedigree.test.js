const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parsePedigree } = require('./pedigree');

const rows = Array.from({ length: 16 }, (_, row) => {
  const cells = [8, 4, 2, 1].filter(span => row % span === 0).map(span =>
    `<td rowspan="${span}"><a href="https://example.org/">Dog ${row}/${span}</a></td>`);
  return '<tr>' + cells.join('') + '</tr>';
});
const html = '<table id="pedigreeTable">' + rows.join('') + '</table>';

test('preserves ancestor positions and drops unrelated links', () => {
  const pedigree = parsePedigree(html);
  assert.equal(pedigree.length, 30);
  assert.deepEqual(pedigree.slice(0, 2).map(dog => dog.name), ['Dog 0/8', 'Dog 8/8']);
  assert.ok(pedigree.every(dog => !dog.url && !dog.photo));
});
test('rejects missing generations and misplaced ancestors', () => {
  assert.throws(() => parsePedigree('<p>incomplete</p>'));
  assert.throws(() => parsePedigree(html.replace('rowspan="8"', 'rowspan="7"')));
});
