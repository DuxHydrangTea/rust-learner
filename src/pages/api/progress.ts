import type { APIContext, APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

const cookieId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const lessonId = /^\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/;

function reply(body: object, status = 200) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie' },
  });
}

async function learner({ url, cookies }: APIContext) {
  const secure = url.protocol === 'https:';
  const key = secure ? '__Host-rust-learner' : 'rust-learner-local';
  let token = cookies.get(key)?.value;
  if (!token || !cookieId.test(token)) {
    token = crypto.randomUUID();
    cookies.set(key, token, {
      httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 365 * 24 * 60 * 60,
    });
  }
  // Dữ liệu xuất từ D1 không chứa chính cookie mà trình duyệt gửi.
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}

const list = (id: string) => env.DB.prepare(
  'SELECT lesson_id FROM progress WHERE learner_id = ? ORDER BY lesson_id',
).bind(id);

type Row = { lesson_id: string };
const completed = (rows: Row[]) => reply({ completed: rows.map(row => row.lesson_id) });
const unavailable = () => reply({ error: 'Chưa thể đồng bộ tiến độ. Hãy thử lại sau.' }, 503);

export const GET: APIRoute = async context => {
  try {
    const id = await learner(context);
    return completed((await list(id).all<Row>()).results);
  } catch {
    return unavailable();
  }
};

// Một yêu cầu dạng stream có thể không gửi Content-Length.
async function readChange(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const bytes = new Uint8Array(1024);
  let used = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (used + value.byteLength > bytes.length) {
      await reader.cancel();
      return undefined; // Không có giá trị JSON hợp lệ nào là undefined.
    }
    bytes.set(value, used);
    used += value.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes.subarray(0, used)));
}

export const POST: APIRoute = async context => {
  const { request, url } = context;
  const origin = request.headers.get('origin');
  if (origin !== null && origin !== url.origin) {
    return reply({ error: 'Nguồn yêu cầu không hợp lệ.' }, 403);
  }
  const mime = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (mime !== 'application/json') return reply({ error: 'Cần gửi JSON.' }, 415);
  const body = await readChange(request).catch(() => null);
  if (body === undefined) return reply({ error: 'Yêu cầu quá lớn.' }, 413);
  if (!body || typeof body !== 'object' ||
      !('slug' in body) || typeof body.slug !== 'string' ||
      body.slug.length > 200 || !lessonId.test(body.slug) ||
      !('completed' in body) || typeof body.completed !== 'boolean') {
    return reply({ error: 'Mã bài hoặc trạng thái không hợp lệ.' }, 400);
  }

  try {
    const id = await learner(context);
    const change = body.completed
      ? 'INSERT OR IGNORE INTO progress (learner_id, lesson_id) SELECT ?, id FROM lessons WHERE id = ?'
      : 'DELETE FROM progress WHERE learner_id = ? AND lesson_id = ?';
    // Cả ba câu lệnh dùng cùng một giao dịch D1; bài không có trong mục lục
    // không bao giờ tạo một bản ghi tiến độ.
    const [lesson, , current] = await env.DB.batch<Row>([
      env.DB.prepare('SELECT id AS lesson_id FROM lessons WHERE id = ?').bind(body.slug),
      env.DB.prepare(change).bind(id, body.slug),
      list(id),
    ]);
    if (!lesson.results.length) return reply({ error: 'Bài học chưa có trong mục lục.' }, 404);
    return completed(current.results);
  } catch {
    return unavailable();
  }
};
