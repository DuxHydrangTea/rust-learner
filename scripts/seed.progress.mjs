// Kiểm thử trực tiếp trên Astro + D1 cục bộ đang chạy, không dùng cookie của người học.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4321');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname));
assert.equal(base.protocol, 'http:');
const url = new URL('/api/progress', base);
const lessons = new URL('../src/content/lessons/', import.meta.url);
const slug = readdirSync(lessons).filter(name => name.endsWith('.md')).sort()[0]?.slice(0, -3);
assert.ok(slug, 'Cần có ít nhất một bài học để kiểm tra.');

async function get(cookie) {
  const response = await fetch(url, { redirect: 'error', headers: cookie ? { cookie } : {} });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control'), /no-store/);
  return { cookie: response.headers.get('set-cookie'), data: await response.json() };
}

async function post(cookie, body, expected = 200, headers = {}) {
  const response = await fetch(url, {
    method: 'POST', redirect: 'error',
    headers: { origin: base.origin, 'content-type': 'application/json', cookie, ...headers },
    body: JSON.stringify(body),
  });
  assert.equal(response.status, expected);
  return response.json();
}

const a = await get();
assert.deepEqual(a.data, { completed: [] });
assert.match(a.cookie, /HttpOnly/i);
assert.match(a.cookie, /SameSite=Lax/i);
const cookie = a.cookie.split(';')[0];
const done = { slug, completed: true };
const undo = { slug, completed: false };
await post(cookie, done, 403, { origin: 'https://example.org' });
await post(cookie, done, 415, { 'content-type': 'text/plain' });
await post(cookie, { slug, completed: 1 }, 400);
await post(cookie, { ...done, padding: ' '.repeat(1024) }, 413);
await post(cookie, { slug: '99-99-khong-co', completed: true }, 404);
assert.deepEqual((await get(cookie)).data, { completed: [] });

try {
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.deepEqual(await post(cookie, done), { completed: [slug] });
  }
  assert.deepEqual((await get(cookie)).data, { completed: [slug] });
  assert.deepEqual((await get()).data, { completed: [] });
} finally {
  assert.deepEqual(await post(cookie, undo), { completed: [] });
}
assert.deepEqual(await post(cookie, undo), { completed: [] });
assert.deepEqual((await get(cookie)).data, { completed: [] });
console.log('Đạt: lưu, đọc lại, tách người học, bỏ đánh dấu và từ chối dữ liệu sai.');
