import { normalize, nextLesson, searchText } from './course.mjs';

const theme = document.querySelector<HTMLButtonElement>('.theme-toggle')!;
theme.addEventListener('click', () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('rust:theme', root.dataset.theme); } catch { /* Private mode */ }
});

const search = document.querySelector<HTMLDialogElement>('#search')!;
const query = search.querySelector<HTMLInputElement>('#query')!;
const results = [...search.querySelectorAll<HTMLAnchorElement>('[data-id]')];
const index = results.map(link => searchText(link.dataset.id!, link.textContent ?? ''));
const ids = results.map(link => link.dataset.id!);
function filter() {
  const words = normalize(query.value).split(' ');
  let count = 0;
  results.forEach((link, i) => {
    link.hidden = !words.every(word => index[i].includes(word));
    if (!link.hidden) count++;
  });
  search.querySelector('.search-count')!.textContent = count
    ? count + ' bài học' : 'Không tìm thấy bài phù hợp. Thử một từ khóa khác.';
}
function openSearch() {
  query.value = '';
  filter();
  search.showModal();
  query.focus();
}
document.querySelector('.search-open')!.addEventListener('click', openSearch);
query.addEventListener('input', filter);
query.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    results.find(link => !link.hidden)?.click();
  }
});
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (search.open) search.close(); else openSearch();
  }
});
search.addEventListener('click', event => {
  if (event.target === search) search.close();
});

const finish = document.querySelector<HTMLButtonElement>('[data-finish]');
const feedback = document.querySelector<HTMLElement>('[data-feedback]');
const start = document.querySelector<HTMLAnchorElement>('[data-start]');
function paint(completed: string[]) {
  const done = new Set(completed.filter(slug => ids.includes(slug)));
  document.querySelectorAll<HTMLElement>('[data-lesson]').forEach(link => {
    const read = done.has(link.dataset.lesson!);
    link.classList.toggle('done', read);
    if (read) link.setAttribute('aria-description', 'Đã học'); else link.removeAttribute('aria-description');
  });
  if (start) {
    const next = nextLesson(ids, done);
    start.href = next ? '/bai/' + next + '/' : '#lo-trinh';
    start.querySelector('span')!.textContent = !next ? 'Ôn tập' : done.size ? 'Học tiếp' : 'Bắt đầu học';
    document.querySelector('[data-total]')!.textContent = done.size + ' / ' + ids.length + ' bài';
    document.querySelector('progress')!.value = done.size;
    document.querySelectorAll('.unit').forEach(unit => {
      const n = unit.querySelectorAll('.done').length;
      const total = unit.querySelectorAll('[data-lesson]').length;
      unit.querySelector('.unit-status')!.textContent = n ? n + ' / ' + total + ' bài đã học' : total + ' bài';
    });
  }
  if (finish && feedback) {
    const read = done.has(finish.dataset.finish!);
    finish.setAttribute('aria-pressed', String(read));
    finish.querySelector('span')!.textContent = read ? 'Đã học' : 'Đánh dấu đã học';
    feedback.textContent = read ? 'Đã lưu. Nhấn lại để bỏ đánh dấu.' : 'Tiến độ gắn với trình duyệt này.';
  }
}

async function sync(change?: {slug: string; completed: boolean}) {
  if (finish) finish.disabled = true;
  try {
    const response = await fetch('/api/progress', {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
      ...(change ? {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(change),
      } : {}),
    });
    if (!response.ok) throw Error();
    const { completed } = await response.json() as {completed: string[]};
    if (!Array.isArray(completed)) throw Error();
    paint(completed);
    if (finish) finish.disabled = false;
  } catch {
    const total = document.querySelector('[data-total]');
    if (total) total.textContent = 'Chưa tải được';
    if (feedback) feedback.textContent = change
      ? 'Không thể xác nhận đã lưu. Tải lại trang để kiểm tra.'
      : 'Không tải được tiến độ. Bạn vẫn có thể đọc bài học.';
  }
}
finish?.addEventListener('click', () => {
  if (feedback) feedback.textContent = 'Đang lưu…';
  void sync({ slug: finish.dataset.finish!, completed: finish.getAttribute('aria-pressed') !== 'true' });
});
if (finish || start) {
  void sync();
  window.addEventListener('pageshow', event => { if (event.persisted) void sync(); });
}
