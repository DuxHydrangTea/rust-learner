import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, nextLesson, minutes } from '../src/lib/course.mjs';

test('tìm kiếm tiếng Việt không cần dấu, phân biệt từ khóa Rust', () => {
  assert.equal(normalize('  Đường  dẫn  Điện TỬ '), 'duong dan dien tu');
  assert.equal(normalize('&mut String'), '&mut string');
  assert.equal(normalize('sở hữu'), 'so huu');
});
test('đọc tiếp bài chưa xong đầu tiên, bỏ qua ID không còn trong khóa', () => {
  const course = ['a', 'b', 'c'];
  assert.equal(nextLesson(course, new Set(['c', 'old', 'a'])), 'b');
  assert.equal(nextLesson(course, new Set(course)), undefined);
  assert.equal(nextLesson([], new Set()), undefined);
});
test('thời lượng ước tính tăng khi thêm mã hoặc nội dung', () => {
  assert.equal(minutes(''), 1);
  assert.ok(minutes('ví dụ '.repeat(500)) >= 5);
});

test('tìm bài bằng thuật ngữ Anh, Việt và slug thay vì chỉ mô tả', async () => {
  const { searchText } = await import('../src/lib/course.mjs');
  assert.match(searchText('01-01-cpu-va-lenh', 'Phép cộng'), /cpu/);
  assert.match(searchText('03-03-ownership-move-va-copy', 'Ai dọn bộ nhớ?'), /quyen so huu/);
  assert.match(searchText('03-04-muon-va-tham-chieu', ''), /borrowing/);
  assert.match(searchText('03-04-muon-va-tham-chieu', ''), /muon va tham chieu/);
  assert.match(searchText('08-01-bo-tri-bo-nho', ''), /alignment/);
});
