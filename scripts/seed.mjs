import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';

function requiredText(value, field) {
  if (typeof value !== 'string' || !value.trim() || value.includes('\0')) {
    throw new Error('Thiếu hoặc sai trường ' + field);
  }
  return value.trim();
}

export function parseLesson(file, source) {
  const name = /^(\d{2})-(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.exec(file);
  const header = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(source);
  if (!name || file.length > 203 || !header || !source.slice(header[0].length).trim()) {
    throw new Error('Kiểm tra tên tệp, frontmatter và nội dung: ' + file);
  }
  const data = parse(header[1], { maxAliasCount: 0 });
  if (data?.chapter !== Number(name[1]) || data.order !== Number(name[2])) {
    throw new Error('chapter hoặc order không khớp tên tệp: ' + file);
  }
  return {
    id: file.slice(0, -3), chapter: data.chapter, order: data.order,
    title: requiredText(data.title, file + ': title'),
    description: requiredText(data.description, file + ': description'),
  };
}

// Wrangler nhận một tệp SQL tĩnh: chỉ số nguyên đã kiểm tra và chuỗi SQLite
// với dấu nháy đơn được nhân đôi. Không nội suy tham số HTTP vào tệp này.
const quote = (value) => "'" + requiredText(value, 'text').replaceAll("'", "''") + "'";

export function buildSeed(chapters, lessons) {
  if (!chapters.length || chapters.some((ch, i) => ch.id !== i + 1)) {
    throw new Error('Mã chương phải liên tiếp từ 1.');
  }
  const sorted = [...lessons].sort((a, b) => a.chapter - b.chapter || a.order - b.order);
  const counts = Array(chapters.length).fill(0);
  for (const { id, chapter, order } of sorted) {
    if (!Number.isSafeInteger(chapter) || !chapters[chapter - 1] ||
        order !== counts[chapter - 1] + 1) {
      throw new Error('Thiếu hoặc trùng vị trí bài: ' + id);
    }
    counts[chapter - 1]++;
  }
  if (counts.some(n => n < 5)) throw new Error('Mỗi chương cần ít nhất 5 bài.');
  const chapterRows = chapters.map(ch =>
    '(' + [ch.id, quote(ch.title), quote(ch.description)].join(', ') + ')');
  const lessonRows = sorted.map(l =>
    '(' + [quote(l.id), l.chapter, l.order, quote(l.title), quote(l.description)].join(', ') + ')');

  // Không REPLACE/DELETE: giữ nguyên liên kết với progress khi sửa nội dung.
  return [
    '-- Tự sinh bởi npm run db:generate. Hãy sửa Markdown hoặc chapters.json.',
    'INSERT INTO chapters (id, title, description) VALUES',
    chapterRows.join(',\n'),
    'ON CONFLICT(id) DO UPDATE SET title = excluded.title, description = excluded.description;',
    '',
    'INSERT INTO lessons (id, chapter_id, position, title, description) VALUES',
    lessonRows.join(',\n'),
    'ON CONFLICT(id) DO UPDATE SET chapter_id = excluded.chapter_id, position = excluded.position,',
    '  title = excluded.title, description = excluded.description;',
    '',
  ].join('\n');
}

if (import.meta.main) {
  const chapters = JSON.parse(readFileSync(new URL('../src/data/chapters.json', import.meta.url), 'utf8'));
  const dir = new URL('../src/content/lessons/', import.meta.url);
  const lessons = readdirSync(dir).filter(f => f.endsWith('.md')).map(file =>
    parseLesson(file, readFileSync(new URL(encodeURIComponent(file), dir), 'utf8')));
  writeFileSync(new URL('./seed.sql', import.meta.url), buildSeed(chapters, lessons));
  console.log('Đã sinh scripts/seed.sql: %d chương, %d bài.', chapters.length, lessons.length);
}
