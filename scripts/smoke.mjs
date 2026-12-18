import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:4321');
assert.equal(origin.protocol, 'http:');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname));

async function page(path) {
  const response = await fetch(new URL(path, origin), { redirect: 'error' });
  assert.equal(response.status, 200, path);
  const html = await response.text();
  assert.match(html, /<html lang="vi"/);
  return html;
}

const home = await page('/');
const glossary = await page('/thuat-ngu/');
assert.match(glossary, /Ownership/);
const ids = readdirSync(new URL('../src/content/lessons/', import.meta.url))
  .filter(f => f.endsWith('.md')).sort().map(f => f.slice(0, -3));
assert.ok(ids.length > 0);
for (const id of ids) {
  const path = '/bai/' + id + '/';
  assert.ok(home.includes('data-lesson="' + id + '"'), path + ': thiếu bài trong mục lục');
  const html = await page(path);
  assert.ok(html.includes('data-finish="' + id + '"'), path);
  assert.match(html, /<h2 id="/, path + ': thiếu đề mục');
  assert.match(html, /<article class="article"/);
}
const api = await fetch(new URL('/api/progress', origin), {redirect:'error'});
assert.equal(api.status, 200);
assert.deepEqual(await api.json(), {completed: []});
console.log('OK: trang chủ, thuật ngữ, %d bài học và API tiến độ.', ids.length);
