---
title: "Cắt chuỗi tiếng Việt mà không cắt nhầm byte"
description: "Làm quen với &str, lát cắt mảng và ranh giới UTF-8 qua một nhãn món ăn."
chapter: 3
order: 5
---
Bạn được giao rút gọn nhãn cho ứng dụng đặt món. Bản thử với `"Pho bo"` hoạt động: lấy ba byte bên trái, hiện `"Pho"`. Đến ngày nhập thực đơn có dấu, đúng mã ấy lại làm ứng dụng dừng ở `"Phở bò"`. Đồng nghiệp đề nghị “tăng lên năm là xong”. Bạn sẽ dùng tên món nào để chứng minh bản sửa ấy vẫn chưa đúng?

Trước khi trả lời, tách hai yêu cầu thường bị nói lẫn: **lấy ba chữ đầu** và **lấy từ đầu tiên**. Cùng một ví dụ có thể làm cả hai có vẻ giống nhau.

## Một cửa sổ nhìn vào vùng nhớ

Đặt đoạn sau vào `src/main.rs` của dự án nháp. Trước khi chạy `cargo run --quiet`, đoán ba dòng đầu. Đặc biệt, nếu ba byte đầu không hợp lệ, chương trình có kịp in dòng cuối không?

```rust
fn mon_dau(dong: &str) -> &str {
    dong.split(' ').next().unwrap_or("")
}

fn main() {
    let ten = String::from("Phở bò");
    let ma = [10_u8, 20, 30, 40];
    let giua: &[u8] = &ma[1..3];

    println!("{} byte, {} giá trị Unicode", ten.len(), ten.chars().count());
    println!("Ba byte đầu: {:?}", ten.get(..3));
    println!("Từ đầu: {}", mon_dau(&ten));
    println!("Phần giữa: {giua:?}");
}
```

```text
9 byte, 6 giá trị Unicode
Ba byte đầu: None
Từ đầu: Phở
Phần giữa: [20, 30]
```

Một *slice* là cách nhìn vào một dải liên tiếp. `&[u8]` cho bạn mượn một lát các phần tử kiểu `u8`; `&str` cho bạn mượn một lát văn bản UTF-8 hợp lệ. Về mặt khái niệm, để mô tả cửa sổ này cần biết nơi bắt đầu và chiều dài. Không có yêu cầu sao chép toàn bộ dữ liệu gốc. Bạn cũng không được dùng cửa sổ sau khi chủ sở hữu đã giải phóng vùng dữ liệu.

Với mảng `ma`, khoảng `1..3` bắt đầu tại chỉ số 1 và dừng **trước** chỉ số 3. Kết quả chứa hai phần tử 20, 30. Nếu đổi `10_u8` thành `10_u32` và kiểu của `giua` thành `&[u32]`, hai phần tử vẫn là 20, 30. Lúc này phần dữ liệu của lát chiếm tám byte chứ không phải hai. Chỉ số mảng vẫn tính theo phần tử, không theo số byte.

Với chuỗi, khoảng trong `get` tính theo **byte**. Rust không cung cấp cách lấy `ten[2]` để đoán bạn muốn byte, giá trị Unicode hay ký tự nhìn thấy. Hãy nhìn thẳng vào dữ liệu để xem chúng lệch nhau từ đâu.

## Bản đồ byte của một bát phở

Thay toàn bộ chương trình bằng đoạn này. `char_indices()` lần lượt đưa ra cặp **vị trí byte bắt đầu** và giá trị `char` tại đó. `len_utf8()` trả số byte cần để mã hóa giá trị này. Dự đoán vị trí bắt đầu của chữ `b`.

```rust
fn main() {
    let ten = "Phở bò";
    for (i, c) in ten.char_indices() {
        println!("{i}: {c:?} dài {} byte", c.len_utf8());
    }
    println!("Các byte: {:02X?}", ten.as_bytes());
    println!("Cắt ở 5: {:?}", ten.get(..5));
}
```

```text
0: 'P' dài 1 byte
1: 'h' dài 1 byte
2: 'ở' dài 3 byte
5: ' ' dài 1 byte
6: 'b' dài 1 byte
7: 'ò' dài 2 byte
Các byte: [50, 68, E1, BB, 9F, 20, 62, C3, B2]
Cắt ở 5: Some("Phở")
```

Dòng byte dùng hệ 16, không phải số thập phân. Vẽ lại với một cột cho từng byte:

```text
Vị trí   0   1   2   3   4   5   6   7   8   9
         |   |   |           |   |   |       |
Byte     50  68  E1  BB  9F  20  62  C3  B2
Ký tự    P   h   └── ở ───┘  ␣   b   └─ ò ─┘
```

Điểm dừng 3 giữ lại `50 68 E1`: có byte đầu của `ở` nhưng thiếu `BB 9F`. Văn bản không còn là UTF-8 hợp lệ. `ten.get(..3)` trả `None` để bạn chủ động xử lý. Ngược lại, `&ten[..3]` sẽ gây `panic` ở dữ liệu này. Một mốc sau cuối chuỗi, chẳng hạn 10, cũng cho `None` khi dùng `get`. Cả hai đầu khoảng đều phải đúng biên và nằm trong phạm vi.

Thử `ten.get(5..5)`. Một khoảng rỗng tại biên hợp lệ cho `Some("")`, không phải `None`. Câu hỏi ở đây là “có cắt đúng được không?”, không phải “kết quả có chữ nào không?”.

## Chọn thao tác theo ý nghĩa

Quay lại đề nghị đổi số 3 thành 5. Với `"Cà phê"`, các byte đầu tương ứng `C`, hai byte cho `à`, một dấu cách rồi `p`. Lát năm byte là `"Cà p"`. Nó **hợp lệ về UTF-8 nhưng sai yêu cầu**. Không có lỗi chạy nào nhắc bạn điều này.

| Bạn cần gì? | Cách làm | Lưu ý |
| --- | --- | --- |
| Từ đầu, bỏ qua cả dấu cách và tab đầu dòng | `dong.split_whitespace().next()` | Dòng trống không có từ. |
| Phần trước dấu cách ASCII đầu tiên, kể cả phần rỗng | `dong.split(' ').next()` | Tab không phải dấu cách ASCII. |
| Tối đa ba giá trị Unicode từ trái | `dong.chars().take(3)` | Chưa chắc là ba ký tự mà mắt cảm nhận. |
| Giữ nguyên dãy byte để kiểm tra | `dong.as_bytes()` | Đừng gọi một dải byte tùy ý là văn bản. |

Ở hàm `mon_dau` đầu bài, `next()` thử lấy phần đầu tiên, `unwrap_or("")` chọn chuỗi rỗng khi không có phần nào. Với `split(' ')` và một dấu cách ở đầu, bạn đã nhận **một phần rỗng hợp lệ** ngay trước dấu cách nên không tìm tiếp được từ đầu. Thử đổi bộ tách thay vì chèn một độ dài khác.

Tới đây, `.chars().count()` vẫn chưa phải câu trả lời chung cho giao diện. Hai chuỗi `"à"` và `"a\u{0300}"` có thể trông như nhau. Chuỗi sau là chữ `a` rồi một dấu huyền kết hợp. Chuỗi trước có một `char`, chuỗi sau có hai. Nếu giao diện cần giữ nguyên các cụm ký tự người đọc cảm nhận, hãy xem đó là bài toán phân đoạn văn bản riêng.

## Bài tập

Viết `nhan(dong: &str) -> &str` trả về từ đầu tiên không rỗng, không tạo `String` mới. Khi không có từ, trả `"(trống)"`. Cần xử lý đúng `"Phở bò"`, `"  Cà\tphê"`, `"Bún"` và `" \t "`. Sau đó kiểm tra ngược: `"Cà phê"` có mấy byte, mấy `char`, và cắt ở mốc 3 có được không?

<details>
<summary>Gợi ý 1: bỏ hẳn con số 3 hoặc 5</summary>

Tìm dấu phân cách theo ý nghĩa của đề, không cần đo từng chữ. Dùng một phương thức tự bỏ qua các cụm khoảng trắng.

</details>

<details>
<summary>Gợi ý 2: trường hợp không có từ nào</summary>

Sau khi tách, `next()` trả kết quả có hoặc không có từ. Chọn văn bản mặc định bằng `unwrap_or`. Chuỗi chữ viết trực tiếp trong mã tồn tại đủ lâu để mượn.

</details>

<details>
<summary>Lời giải và lý do không phải sao chép văn bản</summary>

```rust
fn nhan(dong: &str) -> &str {
    dong.split_whitespace().next().unwrap_or("(trống)")
}

fn main() {
    for dong in ["Phở bò", "  Cà\tphê", "Bún", " \t "] {
        println!("{}", nhan(dong));
    }
    let ca = "Cà phê";
    assert_eq!((ca.len(), ca.chars().count()), (8, 6));
    assert_eq!(ca.get(..3), Some("Cà"));
    assert_eq!(ca.get(..5), Some("Cà p"));
    assert_eq!("a\u{0300}".chars().count(), 2);
}
```

```text
Phở
Cà
Bún
(trống)
```

Khi có từ, ta trả lại vùng mượn trong `dong`. Người gọi phải giữ chuỗi đầu vào hợp lệ trong thời gian còn dùng kết quả. Nếu muốn giữ nhãn sau khi xóa hay sửa dữ liệu gốc, hãy cân nhắc tạo một `String` sở hữu riêng. Việc đó có chi phí, nhưng khi ấy bạn thật sự cần hai giá trị độc lập.

</details>

Xem thêm [lát cắt trong Rust](https://doc.rust-lang.org/book/ch04-03-slices.html) và [các phương thức của str](https://doc.rust-lang.org/std/primitive.str.html).
