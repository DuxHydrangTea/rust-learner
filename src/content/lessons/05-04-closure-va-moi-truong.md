---
title: "Closure nhớ gì khi bạn đưa hàm đi chỗ khác?"
description: "Phân biệt mượn, thay đổi và lấy quyền sở hữu biến bên ngoài qua Fn, FnMut, FnOnce và move."
chapter: 5
order: 4
---

## Một quy tắc có mang theo ngưỡng

Người trực ca đổi ngưỡng cảnh báo theo mùa. Bạn muốn tạo phép kiểm tra một lần rồi dùng lại cho từng mẫu. Một hàm bình thường không tự nhìn thấy biến cục bộ ở chỗ được gọi; một **closure** có thể giữ lại phần môi trường mình cần.

Đến cuối bài, hãy giải thích vì sao một closure ghi `move` vẫn gọi được nhiều lần, còn một closure khác chỉ gọi được một lần.

## Thử đoán trước khi chạy

**Dự đoán trước.** Khoanh mọi biến được nhắc tới trong thân closure nhưng khai báo ở ngoài nó. Thử ghi mỗi biến được đọc, được sửa hay được chuyển hẳn ra ngoài. Từ đó dự đoán closure nào có thể gọi lần thứ hai.

```rust
fn tao_bo_loc(nguong: i16) -> impl Fn(i16) -> bool {
    move |gia_tri| gia_tri >= nguong
}

fn dem<F>(mau: &[i16], mut dat: F) -> usize
where
    F: FnMut(i16) -> bool,
{
    let mut so = 0;
    for &gia_tri in mau {
        if dat(gia_tri) { so += 1; }
    }
    so
}

fn main() {
    let nong = tao_bo_loc(30);
    let mut da_doc = 0;
    let vuot = dem(&[28, 30, 31], |x| {
        da_doc += 1;
        nong(x)
    });
    println!("{vuot}/{da_doc}");

    let ten = String::from("Trạm Đông");
    let lay_ten = move || ten;
    println!("{}", lay_ten());
    println!("{}", nong(29));
}
```

```text
2/3
Trạm Đông
false
```

Cặp dấu `|x|` khai báo tham số. `||` nghĩa là không có tham số nào. `nguong` đi vào closure trả về từ `tao_bo_loc` bằng giá trị, nên không mượn một biến cục bộ đã hết phạm vi. Vì `i16` là `Copy`, thực chất có một bản sao nhỏ. Đọc nó không tiêu thụ nó.

## Đâu là điểm khác nhau giữa ba trait?

| Điều hàm gọi được phép làm | Ràng buộc thích hợp | Ví dụ |
| --- | --- | --- |
| Gọi qua tham chiếu chia sẻ | `Fn` | Đọc ngưỡng đã lưu |
| Gọi lặp lại và cho phép thay đổi trạng thái | `FnMut` | Tăng `da_doc` |
| Gọi nhiều nhất một lần, có thể tiêu thụ môi trường | `FnOnce` | Lấy hẳn `String` ra |

Closure thực thi `Fn` cũng dùng được ở nơi cần `FnMut` hay `FnOnce`. Chiều ngược lại không luôn đúng. Nếu `dem` chỉ đòi `FnOnce`, lần đầu trong vòng lặp đã có quyền tiêu thụ closure, nên không thể bảo đảm lượt sau gọi được.

`move` trả lời **giữ biến bằng cách nào**. Phần thân closure quyết định **có thể gọi thế nào**. `lay_ten` chuyển `String` ra ngoài, còn `nong` chỉ đọc số bên trong. Hai closure cùng dùng `move` nhưng không cùng khả năng gọi.

## Phòng thực hành · 20–25 phút: mỗi buổi học được đếm đúng một lần

Giả sử người học đặt mục tiêu mỗi buổi ít nhất 30 phút. Họ cần hai con số: số buổi đã xem và số buổi đạt mục tiêu. Khi debug, bạn thêm `move` để “đỡ lỗi mượn” nhưng báo cáo thành `2/0`. Hãy tìm cách một chương trình biên dịch thành công vẫn tính sai.

### Ghi lại trạng thái qua lần gọi

| Mẫu | Biến đếm phía ngoài nếu mượn `&mut` | Nếu closure nhận bản sao bằng `move` | Đạt? |
| --- | --- | --- | --- |
| 28 | 1 | ngoài: 0, trong: 1 | Không |
| 30 | 2 | ngoài: 0, trong: 2 | Có |
| 31 | 3 | ngoài: 0, trong: 3 | Có |

Bản sao số đếm trong bảng chỉ tồn tại trong môi trường closure. Sau khi `dem` hoàn tất, phần trạng thái đó không được trả ra. Chữ `move` không đồng nghĩa với “chuyển hẳn” nếu kiểu được chuyển là kiểu `Copy`.

Cố gọi `lay_ten()` thêm một lần trong bản gốc rồi chạy `cargo check`. Chú ý chỗ phép gọi trước đã dùng quyền sở hữu của closure: phần thân trả nguyên `String` nên không còn giá trị để trả lần hai. Nếu chỉ muốn in cùng nhãn hai lần, đôi khi closure tự in bằng tham chiếu đã đủ. Sao chép nhãn để trả bản sở hữu mỗi lần cũng khả thi nhưng thay đổi chi phí.

### Tự xây bộ báo cáo không mượn bộ đếm bên ngoài

Thiết kế hàm chạy vị từ đúng một lần trên mỗi phần tử và trả `(đã_xem, đạt)`. Kiểm tra cả danh sách rỗng, danh sách có đúng ngưỡng và một vị từ bên gọi có trạng thái để bạn chứng minh không gọi hai lần mỗi phần tử. Hàm vẫn phải nhận vị từ có thể sửa biến cục bộ hoặc giữ trạng thái.

<details>
<summary>Gợi ý 1: chọn nơi sở hữu bộ đếm</summary>

`mau.len()` đã cho số phần tử cần kiểm tra nếu thuật toán chắc chắn duyệt hết. Không nhất thiết đặt phép tăng số đã xem ở bên gọi.

</details>

<details>
<summary>Gợi ý 2: dùng trạng thái thử nghiệm</summary>

Viết closure tăng một biến mỗi lần được gọi để đo hành vi từ bên ngoài trong test. Đó là phép đo của test, không phải nguồn số liệu cần thiết để hàm chạy.

</details>

<details>
<summary>Lời giải và kiểm tra tính đúng một lần</summary>

```rust
fn bao_cao(mau: &[i16], mut dat: impl FnMut(i16) -> bool) -> (usize, usize) {
    let vuot = mau.iter().filter(|&&x| dat(x)).count();
    (mau.len(), vuot)
}

fn main() {
    let mut so_lan = 0;
    let kq = bao_cao(&[28, 30, 31], |x| {
        so_lan += 1;
        x >= 30
    });
    assert_eq!(kq, (3, 2));
    assert_eq!(so_lan, 3);
    assert_eq!(bao_cao(&[], |_| panic!("không được gọi")), (0, 0));
}
```

`iter` đưa tham chiếu `&i16`, còn `filter` cho vị từ mượn từng **phần tử của iterator**, nên tham số trong closure ở đây là `&&i16`. Mẫu `|&&x|` lấy ra số `i16` có thể sao chép. Nếu thấy hình thức đó khó đọc, một vòng `for &x in mau` với hai dòng rõ ràng tốt hơn một chuỗi iterator chỉ viết để ngắn.

</details>

Đọc thêm: [Closures: Anonymous Functions That Capture Their Environment](https://doc.rust-lang.org/book/ch13-01-closures.html).
