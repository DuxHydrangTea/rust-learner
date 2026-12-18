/** @param {string} value */
export function normalize(value) {
  return value.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replaceAll('đ', 'd').trim().replace(/\s+/g, ' ');
}

/** @param {string[]} ids @param {Set<string>} finished */
export function nextLesson(ids, finished) {
  return ids.find(id => !finished.has(id));
}

/** @param {string} body */
export function minutes(body) {
  return Math.max(1, Math.ceil(body.trim().split(/\s+/g).length / 180));
}

/** @param {number} value */
export function number(value) {
  return String(value).padStart(2, '0');
}

/** Common names people use before they know a chapter's terminology. */
const aliases = {
  '01-01': 'CPU bộ vi xử lý processor core register ALU phép cộng kiến trúc máy tính',
  '01-02': 'bit byte binary hexadecimal nhị phân Unicode ASCII số hệ 16',
  '01-03': 'RAM cache SSD memory địa chỉ ảo bộ nhớ chính',
  '01-04': 'compile compiler rustc binary process hệ điều hành biên dịch',
  '01-05': 'terminal shell pipe file path I/O stdin stdout stderr',
  '02-01': 'cargo rustup install hello world cài đặt biên dịch',
  '02-02': 'let mut const shadowing mutable biến số hằng số',
  '02-03': 'function fn return expression if else condition điều kiện',
  '02-04': 'array tuple loop for while vòng lặp',
  '02-05': 'project bài tập thống kê assert',
  '03-01': 'overflow endian endianness integer signed unsigned tràn số',
  '03-02': 'stack heap String ngăn xếp vùng nhớ động con trỏ pointer allocation cấp phát capacity',
  '03-03': 'quyền sở hữu ownership move copy clone drop giải phóng bộ nhớ',
  '03-04': 'borrowing borrow checker tham chiếu reference mutable &mut mượn độc quyền',
  '03-05': 'slice str unicode tiếng Việt UTF-8',
  '04-01': 'struct method field impl self cấu trúc',
  '04-02': 'enum match pattern matching so khớp mẫu biến thể',
  '04-03': 'Option Some None if let let else vắng mặt',
  '04-04': 'Result Ok Err parse error handling xử lý lỗi ?',
  '04-05': 'bài tập project nhật ký học',
  '05-01': 'generic generics tổng quát tham số kiểu',
  '05-02': 'trait bounds impl dyn dispatch giao diện',
  '05-03': 'lifetime annotation vòng đời tham chiếu',
  '05-04': 'closure capture function Fn FnMut FnOnce hàm ẩn danh',
  '05-05': 'iterator map filter collect lazy bộ lặp',
  '06-01': 'module crate visibility public pub riêng tư',
  '06-02': 'unit test integration test assert kiểm thử',
  '06-03': 'reader file buffer BufRead I/O tệp',
  '06-04': 'CLI arguments args exit code dòng lệnh',
  '06-05': 'context custom error source lỗi nguyên nhân',
  '07-01': 'thread concurrency parallelism multithreading đồng thời',
  '07-02': 'channel backpressure producer consumer mpsc bounded hàng đợi',
  '07-03': 'Arc Mutex lock khóa chia sẻ dữ liệu',
  '07-04': 'future poll waker pending ready async runtime',
  '07-05': 'executor asynchronous await bất đồng bộ',
  '08-01': 'alignment layout padding struct căn chỉnh bộ nhớ',
  '08-02': 'atomic nguyên tử relaxed ordering',
  '08-03': 'unsafe ffi abi extern C an toàn',
  '08-04': 'benchmark performance đo lường tối ưu',
  '08-05': 'capstone project bài tập đồ án tổng hợp',
};

/** @param {string} id @param {string} text */
export function searchText(id, text) {
  const key = /** @type {keyof typeof aliases} */ (id.slice(0, 5));
  return normalize([id, id.replaceAll('-', ' '), aliases[key] ?? '', text].join(' '));
}
