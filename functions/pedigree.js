const { parseFragment } = require('parse5');

function descendants(node, tag) {
  return (node.childNodes ?? []).flatMap((child) =>
    child.tagName === tag ? [child] : descendants(child, tag));
}

function attr(node, name) {
  return node?.attrs?.find((item) => item.name === name)?.value;
}

function text(node) {
  return node.value ?? (node.childNodes ?? []).map(text).join('');
}

function providerUrl(value, path) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) ||
        !['pedigreelines.com', 'www.pedigreelines.com'].includes(url.hostname) ||
        url.username || url.password || url.port || !path.test(url.pathname)) {
      return '';
    }
    return 'https://www.pedigreelines.com' + url.pathname;
  } catch {
    return '';
  }
}

function parsePedigree(html) {
  if (typeof html !== 'string' || html.length > 1000000) {
    throw new Error('Paste a 4–8 generation HTML export from Sheltie Pedigree Lines.');
  }
  const tables = descendants(parseFragment(html), 'table');
  const table = tables.find((item) => attr(item, 'id') === 'pedigreeTable');
  const rows = table ? descendants(table, 'tr') : [];
  const generations = Math.log2(rows.length);
  if (!Number.isInteger(generations) || generations < 4 || generations > 8) {
    throw new Error('The export must contain 4 to 8 generations.');
  }

  const ends = Array(generations).fill(0);
  const ancestors = [];
  rows.forEach((row, rowIndex) => {
    const cells = (row.childNodes ?? []).filter((node) => node.tagName === 'td');
    cells.forEach((cell) => {
      const column = ends.indexOf(rowIndex);
      const span = rows.length >> (column + 1);
      if (column < 0 || rowIndex % span !== 0 ||
          Number(attr(cell, 'rowspan') ?? 1) !== span || attr(cell, 'colspan')) {
        throw new Error('The pedigree rows do not match the selected generation count.');
      }
      ends[column] += span;
      const link = descendants(cell, 'a').find((anchor) => text(anchor).trim());
      const name = text(link ?? cell).replace(/\s+/g, ' ').trim();
      if (name.length > 250) {
        throw new Error('An ancestor name in the export is too long.');
      }
      const image = descendants(cell, 'img')[0];
      const background = attr(image, 'style')?.match(/background-image:\s*url\(\s*['"]?([^'")\s]+)/i);
      ancestors.push({
        position: (2 << column) + rowIndex / span,
        name,
        url: providerUrl(attr(link, 'href'), /^\/dog\/show\/(?:name|id)\/[^/]+$/),
        photo: providerUrl(background?.[1] ?? attr(image, 'src'), /^\/img\/dog\/\d+-small\.jpg$/i),
      });
    });
    if (ends.some((end) => end <= rowIndex)) {
      throw new Error('Some pedigree cells are missing from the export.');
    }
  });
  return ancestors.sort((first, second) => first.position - second.position);
}

module.exports = { parsePedigree };
