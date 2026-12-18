---
title: "Một hàm đọc được nhiều kiểu dữ liệu"
description: "Dùng tham số kiểu và lát cắt để lấy một mẫu mà không sao chép nó, kể cả khi nguồn rỗng."
chapter: 5
order: 1
---

## Khi đầu đo đổi loại dữ liệu

Một cảm biến gửi số nguyên `21`; cảm biến khác gửi nhãn `"ổn"`. Người trực ca chỉ muốn xem mẫu mới nhất. Nếu viết `cuoi_so` rồi sao chép thành `cuoi_chu`, lần sau sửa cách xử lý danh sách rỗng bạn phải nhớ sửa hai nơi. Ta có thể diễn đạt điều hai hàm thật sự cần: một dãy có thứ tự, bất kể phần tử là gì.

Sau bài này, bạn sẽ tự viết một hàm tổng quát, giải thích vì sao kết quả là `Option<&T>` và phân biệt kiểu tổng quát với việc trộn nhiều kiểu trong một danh sách.

## Đọc chữ ký từ trái sang phải

Trong một dự án Cargo trống, thay nội dung `src/main.rs` rồi chạy `cargo run --quiet`:

**Dừng 30 giây trước khi chạy.** Hàm dưới không nhận tên kiểu trong lời gọi. Hãy ghi bên lề kiểu `T` của từng ca và đoán xem có mất quyền dùng `nhan` ở dòng cuối không. Nếu nghĩ hàm phải chọn một kiểu dùng chung cho cả chương trình, thử chỉ ra lời gọi nào sẽ vướng trước.

```rust
fn moi_nhat<T>(mau: &[T]) -> Option<&T> {
    mau.last()
}

fn main() {
    let nhiet_do = [21_i16, 24, 23];
    let nhan = vec![String::from("ổn"), String::from("ấm")];
    let rong: [i16; 0] = [];

    println!("{:?}", moi_nhat(&nhiet_do));
    println!("{:?}", moi_nhat(&nhan));
    println!("{:?}", moi_nhat(&rong));
    println!("Còn {} nhãn", nhan.len());
}
```

```text
Some(23)
Some("ấm")
None
Còn 2 nhãn
```

- `<T>` khai báo một tên kiểu. Tại lời gọi đầu, trình biên dịch suy ra `T = i16`; ở lời gọi tiếp theo, `T = String`.
- `&[T]` là lát cắt được mượn. Hàm cần thấy các phần tử liên tiếp và độ dài chứ không cần biết ai sở hữu vùng lưu trữ. Cả mảng và `Vec` đều cho mượn được như vậy.
- `Option` buộc bên gọi tính tới trường hợp không có phần tử cuối. `&T` bên trong trỏ đến phần tử đang có, không phải một bản sao độc lập.

## CPU thực thi cái gì?

Hình dung lát cắt như một địa chỉ bắt đầu đi kèm số phần tử. Với ba số `i16`, mỗi số chiếm hai byte nên phần tử cuối bắt đầu cách đầu dãy bốn byte. Không được lấy chỉ số `len - 1` khi độ dài bằng không. Dùng `last()` đã gói cả phép kiểm tra ấy.

Rust thường **chuyên biệt hóa** hàm tổng quát cho những kiểu được dùng khi biên dịch. Mã xử lý dãy `String` biết khoảng cách giữa các đối tượng `String`, không cần dò từng byte văn bản để tìm phần tử kế tiếp. Trình tối ưu có thể gộp hoặc chèn thẳng mã hàm. Nhiều phiên bản đôi khi làm mã máy lớn hơn; đừng suy ra số bản sao trong tệp thực thi chỉ từ số lời gọi.

## Điều gì sẽ không chạy?

Đổi kiểu trả về thành `Option<T>` rồi gọi `mau.last().copied()`. Trình biên dịch cần bằng chứng rằng `T` là `Copy`. `String` không đáp ứng điều đó. Muốn một bản sở hữu riêng, có thể đặt ràng buộc `T: Clone` và dùng `cloned()`, nhưng việc sao chép văn bản có chi phí. Nếu chỉ để xem, giữ bản mượn.

## Phòng thực hành · 15–20 phút: đếm lùi trong nhật ký

Bạn mở nhật ký học tập dài ba buổi. Buổi mới nhất có chỉ số đếm lùi 0, buổi trước đó là 1. Cùng một quy tắc áp dụng được cho danh sách số phút và danh sách tiêu đề, nhưng phần mềm không được hiển thị một buổi không tồn tại.

### Theo dấu người sở hữu và vị trí

| Lời gọi | Rust suy ra `T` | Lát cắt nhìn vào | Kết quả |
| --- | --- | --- | --- |
| `moi_nhat(&nhiet_do)` | `i16` | Vùng chứa ba số trong mảng | Tham chiếu tới số 23 |
| `moi_nhat(&nhan)` | `String` | Các phần tử của `Vec` | Tham chiếu tới đối tượng `String` thứ hai |
| `moi_nhat(&rong)` | `i16` | Không có phần tử nào để truy cập | `None` |

Dòng in độ dài cuối vẫn hợp lệ, vì không có lời gọi nào lấy quyền sở hữu `nhan`. Nhìn vào chữ ký, bạn có thể loại trừ các cách hiểu đó trước cả khi mở phần thân. Tương tự, kiểu `&[T]` không cho phép sửa phần tử; nếu thực sự phải sửa, cả chữ ký và lời gọi đều cần mượn khả biến.

### Tự viết `lui`

Viết hàm `lui(&mau, n)` trả phần tử cách mẫu mới nhất `n` bước. Bạn đạt yêu cầu khi `[10, 20, 30]` với `n = 0` cho 30, `n = 2` cho 10, `n = 3` cho `None`. Với mảng rỗng và với `n = usize::MAX`, chương trình phải trả `None` thay vì panic. Chạy cả với một `Vec<String>` và kiểm tra vẫn dùng được vector.

<details>
<summary>Gợi ý 1: đừng nhầm chỉ số đếm lùi với chỉ số mảng</summary>

Bắt đầu ở cuối: 30, 20, 10. Đếm lùi 2 phải bỏ qua 30 và 20. Nếu lấy `mau.get(2)` ngay, bạn sẽ nhận chính 30.

</details>

<details>
<summary>Gợi ý 2: chọn hướng xử lý thiếu dữ liệu</summary>

Một cách là đảo hướng iterator rồi dùng `nth`. Nếu muốn tính chỉ số trực tiếp, dùng `checked_sub` hai lần và trả `None` ngay khi bước nào không trừ được. Đừng viết `len - (n + 1)`: riêng `n + 1` đã có thể tràn.

</details>

<details>
<summary>Lời giải độc lập và lý do không dùng clone</summary>

```rust
fn lui<T>(mau: &[T], n: usize) -> Option<&T> {
    let cuoi = mau.len().checked_sub(1)?;
    mau.get(cuoi.checked_sub(n)?)
}

fn main() {
    let a = [10, 20, 30];
    assert_eq!(lui(&a, 0), Some(&30));
    assert_eq!(lui(&a, 2), Some(&10));
    assert_eq!(lui(&a, 3), None);
    assert_eq!(lui(&a, usize::MAX), None);
    assert_eq!(lui::<i16>(&[], 0), None);

    let nhat_ky = vec![String::from("trait"), String::from("closure")];
    assert_eq!(lui(&nhat_ky, 1).map(String::as_str), Some("trait"));
    assert_eq!(nhat_ky.len(), 2);
}
```

Ca cuối còn kiểm tra kiểu không phải `Copy`. Hai phép trừ có kiểm tra báo đúng tại ranh giới, dù `mau.get` ở cuối cũng kiểm tra chỉ số. Chọn phép tính chỉ số nếu ý định là “đi thẳng vào phần tử”; cách `mau.iter().rev().nth(n)` dễ đọc nếu ý định là “duyệt ngược”. Cả hai giữ nguyên quyền sở hữu của dữ liệu.

</details>

Đọc thêm: [Generic Data Types, The Rust Book](https://doc.rust-lang.org/book/ch10-01-syntax.html).
