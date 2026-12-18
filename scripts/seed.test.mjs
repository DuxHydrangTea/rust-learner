import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { buildSeed, parseLesson } from './seed.mjs';

const chapters = JSON.parse(readFileSync(new URL('../src/data/chapters.json', import.meta.url)));
const migration = readFileSync(new URL('../migrations/0001_curriculum.sql', import.meta.url), 'utf8');
const example = "Bài 1: O'Brien; dữ liệu";
const doc = '---\r\ntitle: "' + example + '"\r\ndescription: "Từ bit đến byte"\r\nchapter: 1\r\norder: 1\r\n---\r\nVăn bản';
const lessons = chapters.flatMap(({ id }) =>
  Array.from({ length: 5 }, (_, i) => ({
    id: '0' + id + '-0' + (i + 1) + '-vi-du', chapter: id, order: i + 1,
    title: example, description: 'Từ bit đến byte',
  })),
);

test('Markdown dùng CRLF, dấu nháy và số bài trong tên tệp', () => {
  assert.deepEqual(parseLesson('01-01-vi-du.md', doc), lessons[0]);
  assert.throws(() => parseLesson('01-02-sai.md', doc));
  assert.throws(() => parseLesson('01-01-sai.md', doc.replace('chapter: 1', 'chapter: x')));
  assert.throws(() => parseLesson('01-01-sai.md', doc.replace('description:', 'khac:')));
});

test('Không sinh seed từ dữ liệu khuyết hoặc trùng vị trí', () => {
  assert.throws(() => buildSeed(chapters, lessons.slice(0, -1)));
  assert.throws(() => buildSeed(chapters, [...lessons.slice(0, -1), lessons[0]]));
});

test('Seed lại cập nhật nội dung, không làm mất tiến độ; khóa ngoại luôn đúng', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec(migration);
    const seed = buildSeed(chapters, lessons);
    assert.equal(seed, buildSeed(chapters, [...lessons].reverse()));
    db.exec(seed);
    db.exec(seed);
    assert.equal(db.prepare('SELECT count(*) AS n FROM chapters').get().n, 8);
    assert.equal(db.prepare('SELECT count(*) AS n FROM lessons').get().n, 40);
    assert.equal(db.prepare('SELECT title FROM lessons LIMIT 1').get().title, example);
    const insert = db.prepare('INSERT INTO progress(learner_id,lesson_id) VALUES (?,?)');
    insert.run('a', lessons[0].id);
    insert.run('b', lessons[0].id);
    assert.throws(() => insert.run('a', lessons[0].id));
    assert.throws(() => insert.run('a', 'missing'));
    const changed = [{ ...lessons[0], title: 'Bài đã sửa' }, ...lessons.slice(1)];
    db.exec(buildSeed(chapters, changed));
    assert.equal(db.prepare('SELECT title FROM lessons WHERE id = ?').get(lessons[0].id).title, 'Bài đã sửa');
    assert.equal(db.prepare('SELECT count(*) AS n FROM progress').get().n, 2);
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
  } finally {
    db.close();
  }
});
