---
title: "Ranh giới unsafe: ai phải chứng minh điều gì?"
description: "Đọc hợp đồng an toàn của một hàm theo ABI C và đóng gói lời gọi sau một giao diện dùng lát cắt."
chapter: 8
order: 3
---

## Từ lát cắt đến hai con số

Đồng nghiệp viết tài liệu cho trạm mới: “Đưa tên trạm và độ dài cho hàm kiểm tra, nhớ gửi cả chữ có dấu.” Với tên `Tân`, bạn truyền 3 hay 4? Quan trọng hơn, **ai bảo đảm vùng nhớ mà thư viện đọc còn tồn tại?** Hai câu hỏi này nhìn giống một bài về đếm ký tự, nhưng chúng kéo ta đến ranh giới nơi kiểu dữ liệu Rust không còn mô tả hết thỏa thuận.

Một thư viện bản địa muốn nhận địa chỉ byte đầu tiên và số lượng byte. Bên Rust đang có `&[u8]`, một lát cắt đã gắn con trỏ và độ dài với dữ liệu còn hợp lệ. Khi tách chúng thành hai tham số thô, nhiều bảo đảm không còn xuất hiện trên chữ ký.

Bài này dựng một phép tính tổng byte trong cùng chương trình để làm rõ hợp đồng. Không cần cài trình biên dịch C. Mục tiêu là giải thích vì sao **một giao diện an toàn phải đúng cho mọi đầu vào hợp lệ**, chứ không phải chỉ qua được một lần chạy thử.

## Thử một trường hợp chỉ dùng Rust an toàn

Gõ `println!("{} {}", "Tân".chars().count(), "Tân".len());` trong `main`. Với cách viết gồm chữ `â` dựng sẵn trong ví dụ, bạn nhận `3 4`. Dãy byte UTF-8 lần lượt là 84, 195, 162, 110. Khi cộng đúng ba byte đầu, tổng là 441 thay vì 551. Mã chạy không hề dừng, chỉ âm thầm trả lời **một câu hỏi khác**. Đây đã là lý do đủ mạnh để ghi rõ đơn vị của tham số ngay cả khi chưa nói tới an toàn bộ nhớ.

Trước khi dùng hàm thô, thử tách một bảng hợp đồng:

| Câu hỏi | Bên cung cấp hàm phải ghi | Bên gọi phải đưa bằng chứng |
| --- | --- | --- |
| Đọc cái gì? | Chính xác `n` byte, không dò ký tự kết thúc | `n` đến từ độ dài byte của vùng hợp lệ |
| Được giữ bao lâu? | Chỉ trong lúc gọi | Vùng nhớ sống đến khi hàm trả về |
| Có được sửa không? | Chỉ đọc | Không ai thay đổi dữ liệu khi đang đọc |
| Nếu không có byte? | Vẫn nhận con trỏ hợp lệ cho lát cắt rỗng | Dùng `as_ptr()` của chính lát cắt |

Hãy chạy chương trình sau bằng `cargo run --quiet`. Dự đoán trước hai kết quả. Sau đó thử thêm `println!("{}", tong_byte("Tân".as_bytes()));` vào cuối `main`. Đây là phép cộng các byte để minh họa giao diện, không phải thuật toán kiểm chứng tính toàn vẹn của tệp.

## Ví dụ mô phỏng ranh giới gọi hàm

```rust
/// # Safety
/// p phải khác null, trỏ tới n byte đã khởi tạo trong cùng
/// một vùng cấp phát hợp lệ, n <= isize::MAX. Các byte không
/// được bị sửa hoặc giải phóng trong lúc hàm đọc.
unsafe extern "C" fn tong_tho(p: *const u8, n: usize) -> u64 {
    // SAFETY: bên gọi bảo đảm đầy đủ điều kiện ghi ở trên.
    let b = unsafe { std::slice::from_raw_parts(p, n) };
    b.iter().fold(0_u64, |t, &x| t.wrapping_add(u64::from(x)))
}

fn tong_byte(b: &[u8]) -> u64 {
    // SAFETY: địa chỉ và chiều dài cùng thuộc lát cắt b.
    // Hàm không giữ con trỏ sau khi trả về.
    unsafe { tong_tho(b.as_ptr(), b.len()) }
}

fn main() {
    println!("{}", tong_byte(&[1, 2, 255]));
    println!("{}", tong_byte(&[]));
}
```

```text
258
0
```

`extern "C"` chọn giao diện nhị phân khi gọi hàm (ABI) theo nền tảng. Ví dụ định nghĩa cả hai phía trong Rust để chạy độc lập, không tuyên bố đã liên kết hay xuất ký hiệu sang một thư viện C thật. Trong dự án thực, bạn cần đối chiếu khai báo, kích thước kiểu, cách liên kết, quyền sở hữu và chính sách lỗi của đúng thư viện.

## Kiểm tra từng giả định

1. **Địa chỉ và độ dài:** `as_ptr` và `len` lấy từ cùng một lát cắt. Không có tham số thứ hai để bên gọi an toàn tùy tiện tăng chiều dài.
2. **Căn chỉnh và tính hợp lệ:** con trỏ của lát cắt Rust hợp lệ để đọc các byte đã khởi tạo trong phạm vi ấy. Với `u8`, yêu cầu căn chỉnh là 1. `from_raw_parts` vẫn yêu cầu con trỏ không null kể cả khi độ dài bằng 0.
3. **Thời gian:** hàm chỉ đọc đồng bộ, không cất con trỏ để dùng sau lúc trả về. Nếu thư viện giữ địa chỉ cho công việc nền, lập luận này không còn đủ.
4. **Tràn:** ví dụ định nghĩa tổng theo phép cộng quay vòng của `u64`, không để tràn tạo panic vượt qua ranh giới ABI. Với yêu cầu tổng chính xác, cần giao thức báo lỗi khác.

`unsafe fn` đặt một nghĩa vụ cho người gọi. Khối `unsafe { ... }` đánh dấu chỗ lập trình viên khẳng định đã thỏa điều kiện của thao tác đặc biệt. Nó không tắt mọi kiểm tra kiểu và không tự xác nhận con trỏ. Đối với bài toán chỉ bằng Rust, nên dùng `iter` trực tiếp trên lát cắt gốc thay vì đi đường vòng này.

## Thay một câu trong tài liệu, bằng chứng nào mất hiệu lực?

Giả sử phiên bản thư viện mới ghi: “Hàm đưa yêu cầu vào hàng chờ, một luồng nền sẽ xử lý sau.” Địa chỉ, độ dài và mã Rust của bạn vẫn hệt như cũ. Chữ ký vẫn biên dịch. Nhưng `tong_byte` chỉ mượn `b` cho thời gian gọi hàm; sau khi hàm trả về, chủ sở hữu có thể sửa hoặc hủy dữ liệu. Bằng chứng ở mục thời gian đã biến mất.

Không thể sửa một thỏa thuận như vậy bằng cách thêm chú thích `SAFETY` dài hơn. Bạn phải dùng giao diện có hợp đồng sở hữu và tín hiệu hoàn tất rõ ràng, chẳng hạn thư viện cam kết sao chép dữ liệu trước khi trả về, hoặc chọn phiên bản xử lý đồng bộ. Nếu tài liệu không nói, dừng tại đây và xác minh với bên cung cấp. Đừng đoán dựa trên một lần chạy có vẻ đúng.

Cũng cần phân biệt ba việc: `extern "C"` mô tả cách hai phía **gọi nhau**, `#[repr(C)]` ở bài trước nói về **bố cục đối tượng**, còn điều kiện an toàn là phần hai bên phải chứng minh bằng quy tắc sử dụng. Không dòng nào trong hai thuộc tính tự bảo đảm một thư viện hiểu cùng đơn vị, cùng quy tắc sở hữu hay cùng thời gian sống.

## Bài tập: yêu cầu ba byte, nhưng chỉ khi có đủ ba byte

Cho bên gọi nhập `n` độc lập để tính tổng phần đầu của lát cắt. Với `[1, 2, 255]`, yêu cầu 0, 2, 3 và 4 byte phải lần lượt cho `Some(0)`, `Some(3)`, `Some(258)` và `None`. Người dùng không được tự gọi hàm thô. Hãy làm bằng **mã an toàn** và lý giải vì sao không cần thêm khối `unsafe`.

<details>
<summary>Gợi ý 1: đừng chuyển tiếp số n cho ranh giới thô</summary>

Dùng `b.get(..n)` để trả về `Option<&[u8]>`. Bây giờ độ dài nằm ngay trong lát cắt con, thay vì một số độc lập mà người gọi phải tự chứng minh.

</details>

<details>
<summary>Lời giải: thêm hàm này vào chương trình đầu và thay main</summary>

```rust
fn tong_dau(b: &[u8], n: usize) -> Option<u64> {
    b.get(..n).map(tong_byte)
}

fn main() {
    let b = [1, 2, 255];
    for n in [0, 2, 3, 4] {
        println!("{:?}", tong_dau(&b, n));
    }
    assert_eq!(tong_dau("Tân".as_bytes(), 4), Some(551));
    assert_eq!(tong_dau(&b, usize::MAX), None);
}
```

`get` kiểm tra phạm vi với độ dài thật. Chỉ nhánh `Some` mới gọi `tong_byte`. Hàm cũ tiếp tục lấy con trỏ và độ dài từ cùng một lát cắt. Không có phép cộng `n + 1` làm tràn ở ca `usize::MAX`. Nếu mục tiêu là tiền tố **văn bản** chứ không phải tiền tố byte, đó là hợp đồng mới: dùng `str::get(..n)` để còn kiểm tra ranh giới UTF-8.

</details>

Đọc thêm: [from_raw_parts và điều kiện an toàn](https://doc.rust-lang.org/std/slice/fn.from_raw_parts.html) cùng [FFI trong Rustonomicon](https://doc.rust-lang.org/nomicon/ffi.html).
