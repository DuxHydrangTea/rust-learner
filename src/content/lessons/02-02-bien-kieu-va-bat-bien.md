---
title: "Biến, kiểu và ba cách thay đổi giá trị"
description: "Phân biệt gán lại, che tên và hằng số qua một hóa đơn nhỏ."
chapter: 2
order: 2
---
Một cửa hàng bán vở với giá 12.000 đồng mỗi quyển. Khách chọn hai quyển rồi lấy thêm một. Bạn muốn số lượng thay đổi nhưng không muốn lỡ tay sửa giá niêm yết. Rust cho phép viết rõ ý định đó ngay ở chỗ đặt tên.

## Thử đọc như người sửa một hóa đơn

Đặt tên cho ba thẻ giấy: “đơn giá”, “số quyển”, “đã đủ tiền”. Chọn thẻ nào chỉ được đặt một lần, thẻ nào cần cập nhật sau khi khách thêm hàng, thẻ nào là **kết quả tính** chứ không phải dữ liệu mà nhân viên nhập. Kiểu dữ liệu nói về hình dạng của giá trị (một số không dấu hoặc đúng/sai); tính khả biến nói về việc **có thể đặt giá trị mới vào tên đó**. Hai quyết định khác nhau.

| Tên trong ví dụ | Phải thay đổi trong quy trình? | Dạng dữ liệu cần giữ |
| --- | --- | --- |
| `DON_GIA` | Không trong phiên bản này | Số đồng, không âm |
| `so_quyen` | Có khi khách thêm hoặc bớt | Số quyển, không âm |
| `du_tien` | Chỉ tính một lần sau khi chốt số lượng | Đúng hoặc sai |

Dự đoán: nếu bạn tính tổng khi khách còn chọn hai quyển rồi mới cập nhật lên ba, `tong` có tự cập nhật theo không? Phần thực hành sau khối mã sẽ cho cách bắt lỗi đó.

## Đọc khai báo từ trái sang phải

```rust
fn main() {
    const DON_GIA: u32 = 12_000;
    let mut so_quyen: u32 = 2;
    so_quyen += 1;
    let tong = DON_GIA * so_quyen;
    let du_tien = tong <= 40_000;

    println!("{so_quyen} quyển: {tong} đồng");
    println!("Đủ tiền: {du_tien}");
}
```

```text
3 quyển: 36000 đồng
Đủ tiền: true
```

- `const` đặt tên cho hằng số. Ta ghi rõ kiểu, dùng chữ hoa theo quy ước. Biểu thức khởi tạo phải dùng được trong ngữ cảnh hằng.
- `let` tạo một liên kết giữa tên và giá trị. Mặc định bạn không thể gán lại tên đã khởi tạo này. Thêm `mut` khi thật sự muốn cập nhật.
- `u32` là số nguyên không dấu 32 bit. Dấu gạch dưới trong `12_000` chỉ giúp đọc. Giá trị không mang sẵn đơn vị, nên tên biến và chữ in ra phải làm rõ điều đó.
- `+= 1` cộng thêm một rồi ghi lại. `<=` so sánh và cho kết quả `bool`, chỉ có `true` hoặc `false`.

Rust suy ra kiểu `tong` từ hai thừa số. Bỏ chú thích không biến Rust thành ngôn ngữ có thể tùy ý đổi kiểu khi chương trình đang chạy.

## Đặt lại tên cho kết quả mới

Đôi khi dữ liệu đi qua hai dạng khác nhau nhưng cùng vai trò. Thay toàn bộ tệp bằng ví dụ ngắn này:

```rust
fn main() {
    let ma = "A07";
    println!("Mã: {ma}");
    let ma = ma.len();
    println!("Độ dài: {ma} byte");
}
```

```text
Mã: A07
Độ dài: 3 byte
```

Dòng thứ ba trong thân hàm khai báo một liên kết **mới**, dùng liên kết cũ ở vế phải. Cách che tên này gọi là *shadowing*. Liên kết mới có thể khác kiểu. Ngược lại, nếu chỉ viết `ma = ma.len();`, bạn đang yêu cầu gán một số vào nơi dành cho văn bản; thêm `mut` cũng không sửa được sai kiểu.

Trong hóa đơn thật, `ma` và `do_dai_ma` thường dễ đọc hơn hai tên giống nhau, nhất là khi cần cả hai giá trị. Hãy chọn tên theo thông tin cần giữ lại.

## Kiểu đúng vẫn có thể cho hóa đơn cũ

Thử chuyển dòng `let tong = DON_GIA * so_quyen;` lên ngay trước `so_quyen += 1;`. Đừng sửa gì khác. Chạy sẽ thấy `3 quyển: 24000 đồng`. Lần tính tổng tạo một **giá trị đã tính xong**, không nối `tong` với biểu thức như công thức trong bảng tính. Bạn vừa gặp lỗi thứ tự xử lý mà trình biên dịch không thể suy ra từ tên biến.

Với bản này, lỗi còn nguy hiểm hơn nếu khách chỉ có 30.000 đồng: kết quả so sánh cũ cho đủ tiền mặc dù đơn hàng mới là 36.000 đồng. Sửa bằng cách dời phép tính về sau bước chốt số lượng. Khi làm chức năng giỏ hàng thật, thử cả trường hợp “người dùng đổi số lượng sau khi báo giá” thay vì chỉ thử số lượng chưa thay đổi.

## Dự đoán chỗ trình biên dịch sẽ cản

Thay `main` bằng khối dưới, chạy để ghi nhận đầu ra, sau đó thử từng sai sót nêu dưới bảng. Khối ghi thời gian bằng phút trước, rồi tạo nhãn có đơn vị đọc được.

```rust
fn main() {
    let mut phut: u32 = 20;
    phut += 5;
    let tong_phut = phut;
    let phut = format!("{phut} phút đã học");
    println!("Nhãn: {phut}");
    println!("Để cộng tiếp: {tong_phut}");
}
```

```text
Nhãn: 25 phút đã học
Để cộng tiếp: 25
```

| Thay đổi để thử | Dự đoán cần kiểm tra |
| --- | --- |
| Bỏ `mut` ở khai báo đầu | Có còn gán thêm 5 vào liên kết đó không? |
| Bỏ `let` ở dòng tạo nhãn | Có thể đặt một `String` vào biến số ban đầu không? |
| Đổi dòng cuối thành `println!("{phut}")` | In số 25 trần hay in nhãn đầy đủ? |

<details>
<summary>Đối chiếu lỗi và cách đọc</summary>

Lượt một bị từ chối vì gán lại biến bất biến, thường là `E0384`. Lượt hai gặp lỗi không khớp kiểu, thường là `E0308`; `mut` không làm kiểu số thành kiểu “muốn gì cũng được”. Lượt ba biên dịch bình thường và in nhãn, do tên mới che tên số; nó không phải dữ liệu để cộng tiếp. Giữ `tong_phut` để tách giá trị nghiệp vụ khỏi cách hiển thị. Khôi phục mã chạy được trước khi chuyển bài.

</details>

## Bài tập

Khách đổi ý, chỉ lấy một quyển. Sửa ví dụ đầu để số lượng cuối bằng 1, thêm biến `tien_khach` bằng 10.000 đồng. Dự đoán và kiểm tra kết quả so sánh.

**Lời giải ngắn.** Thay `so_quyen += 1;` bằng `so_quyen -= 1;` rồi dùng `let tien_khach = 10_000;` và `let du_tien = tong <= tien_khach;`. Kết quả là 12.000 đồng và `false`. Đừng trừ số tiền theo thứ tự tùy ý khi dùng số không dấu; chương 3 sẽ xử lý phép trừ vượt phạm vi.

Đọc thêm: [biến và tính khả biến](https://doc.rust-lang.org/book/ch03-01-variables-and-mutability.html).
