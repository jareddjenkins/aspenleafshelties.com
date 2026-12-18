const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parsePedigree } = require('./pedigree');

function exportFor(depth) {
  const spans = Array.from({ length: depth }, (_, i) => 2 ** (depth - i - 1));
  const rows = Array.from({ length: 2 ** depth }, (_, row) => {
  const cells = spans.filter(span => row % span === 0).map(span =>
    `<td rowspan="${span}"><a href="https://example.org/">Dog ${row}/${span}</a></td>`);
  return '<tr>' + cells.join('') + '</tr>';
});
return '<table id="pedigreeTable">' + rows.join('') + '</table>';
}
const html = exportFor(4);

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

for (let depth = 4; depth <= 8; depth++) {
  test(`imports all positions for ${depth} generations`, () => {
    const pedigree = parsePedigree(exportFor(depth));
    assert.deepEqual(pedigree.map(dog => dog.position),
      Array.from({ length: 2 ** (depth + 1) - 2 }, (_, i) => i + 2));
    assert.equal(pedigree.at(-1).name, `Dog ${2 ** depth - 1}/1`);
  });
}
test('rejects generation counts outside the import range', () => {
  for (const depth of [3, 9]) assert.throws(() => parsePedigree(exportFor(depth)));
});
