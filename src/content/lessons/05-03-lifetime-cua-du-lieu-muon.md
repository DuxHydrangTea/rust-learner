---
title: "Lifetime: nhãn này mượn từ dòng nào?"
description: "Lần theo nguồn của một tham chiếu trả về và biết khi nào nên chuyển sang String sở hữu riêng."
chapter: 5
order: 3
---

## Dòng dữ liệu không sống mãi

Trạm gửi `san-thuong:31`. Bạn chỉ cần phần trước dấu hai chấm để ghi tên trạm. Dùng `&str` tránh tạo bản sao, nhưng lát cắt ấy nhìn vào bộ nhớ của ai? Câu hỏi này quan trọng hơn việc nhớ cú pháp dấu nháy đơn.

Mục tiêu của bài là đọc được quan hệ giữa tham chiếu đầu vào và đầu ra, rồi sửa một thiết kế mượn sai mà không cố kéo dài dữ liệu bằng chú thích lifetime.

## Hai đầu vào, một nguồn kết quả

**Dự đoán trước.** Sau dấu ngoặc đóng của khối nhỏ, cả hai đầu vào đều được tạo trong hàm `main` nhưng chỉ một chuỗi bị hủy lúc đó. Gạch dưới chuỗi đã mất và đoán lệnh in có được Rust chấp nhận không.

```rust
fn ten_tram<'a>(dong: &'a str, dau: &str) -> Option<&'a str> {
    let (ten, _) = dong.split_once(dau)?;
    let ten = ten.trim();
    if ten.is_empty() { None } else { Some(ten) }
}

fn main() {
    let dong = String::from(" sân thượng :31");
    let ten;
    {
        let phan_cach = String::from(":");
        ten = ten_tram(&dong, &phan_cach);
    }
    println!("{}", ten.unwrap_or("không rõ"));
    assert_eq!(ten_tram(" :31", ":"), None);
}
```

```text
sân thượng
```

Dừng ở dấu ngoặc đóng bên trong `main`. `phan_cach` đã bị hủy, nhưng `dong` vẫn còn đó. `split_once` dùng dấu phân cách để xác định vị trí, rồi trả về hai lát cắt **của dòng gốc**. `trim` cũng chỉ thu hẹp vùng nhìn. Chương trình không phải giữ chuỗi dấu phân cách sau lời gọi.

## Đọc `'a` như một lời cam kết

`&'a str` ở kết quả nói rằng người gọi có thể dùng tham chiếu trong khoảng mượn đã chọn cho `dong`. Chú thích không hẹn giờ xóa dữ liệu, không cấp phát thêm bộ nhớ và không kéo dài tuổi thọ độc lập của `String`. Trình biên dịch kiểm tra quan hệ này; CPU không cần một đồng hồ đếm ngược cho từng tham chiếu.

Nếu chỉ có một đầu vào là tham chiếu, quy tắc lược bỏ lifetime thường đủ. Ở đây cả `dong` lẫn `dau` đều là tham chiếu. Nếu bỏ hết `'a` khỏi chữ ký, trình biên dịch không thể suy ra từ chữ ký đầu ra gắn với nguồn nào. Gán cùng `'a` cho cả hai lại giới hạn không cần thiết: ca dùng `ten` sau khi `phan_cach` bị hủy sẽ không còn hợp lệ.

## Muốn cất nhãn thì sao?

Giả sử bạn đưa `dong` vào cùng khối bên trong và muốn giữ tên trạm ở ngoài. Bản mượn không thể sống qua dữ liệu nguồn. Ba hướng sửa có ý nghĩa khác nhau:

1. Giữ dòng gốc ở phạm vi ngoài nếu vẫn cần đầy đủ văn bản.
2. Hoàn tất xử lý ngay trong khối nếu chỉ cần in một lần.
3. Tạo `Option<String>` bằng `ten_tram(&dong, ":").map(str::to_owned)` nếu phải giữ tên sau khi bỏ dòng gốc.

Thay `'a` bằng `'static` không làm nội dung đọc từ tệp biến thành chuỗi cố định. Hãy chọn người sở hữu trước khi sửa chữ ký.

## Phòng thực hành · 15–25 phút: lưu tên trạm nhưng không lưu cả dòng

Nhật ký nhập nhiều dòng, mỗi dòng đi qua một biến tạm. Khâu báo cáo chỉ muốn giữ nhãn. Bạn cần chọn giữa giữ toàn bộ dòng, xử lý ngay hoặc chỉ sở hữu một bản tên nhỏ hơn. Đừng đoán bằng việc thêm `'a` vào mọi chỗ: hãy để một ca lỗi chỉ ra dữ liệu nào đang bị giữ.

### Xem lỗi xuất hiện đúng tại ranh giới

Trong ví dụ đầu, chuyển `let dong = String::from(" sân thượng :31");` vào khối cùng `phan_cach`, để `println!` ở ngoài. Dự đoán vị trí bị báo trước khi chạy `cargo check`. Nếu đã sửa thêm nhiều nơi, hoàn tác tới đúng một thay đổi để biết nguyên nhân.

| Thời điểm | `dong` trong bản gốc | `dong` sau thay đổi | Lát cắt tên |
| --- | --- | --- | --- |
| Sau khi gọi `ten_tram` | Còn sống | Còn sống | Mượn được |
| Ra khỏi khối nhỏ | Còn sống | Đã hủy | Chỉ bản gốc còn hợp lệ |
| Khi in ở ngoài | Còn sống | Không tồn tại | Bản sửa bị từ chối |

Chẩn đoán thường báo dữ liệu `does not live long enough`, chỉ chỗ tạo, chỗ bị hủy và chỗ muốn dùng lại. Giữ mỗi tên bằng một `String` hợp lý nếu dòng đầy đủ sẽ bị bỏ. Tuy nhiên sao chép tên ngay không cần thiết nếu cả nhãn lẫn tệp sẽ được coi xong trong cùng hàm nhỏ.

### Tự thiết kế nhãn dự phòng

Viết hai biến thể: `hoac` cho phép mượn nhãn từ dòng **hoặc** từ một giá trị dự phòng; `nhan_bao_cao` trả nhãn sở hữu được để đưa ra ngoài khối chứa dòng. Dòng `" mái :29"` phải ra `"mái"`; `":29"` phải ra giá trị dự phòng. Với bản sở hữu, ca sử dụng sau khi khối đóng phải chạy.

<details>
<summary>Gợi ý 1: gạch dưới các nguồn kết quả</summary>

Dấu phân cách chỉ để tìm vị trí. Giá trị dự phòng là một nguồn kết quả có thật; nếu trả `&str` thì thời gian dùng kết quả không thể vượt cả dữ liệu dòng lẫn dự phòng.

</details>

<details>
<summary>Gợi ý 2: sao chép phần cần giữ, không sao chép mọi thứ</summary>

Hãy tìm và cắt lát trước, chọn một trong hai nhãn, rồi mới gọi `to_owned()`.

</details>

<details>
<summary>Lời giải và hai ca đối chiếu</summary>

```rust
fn hoac<'a>(dong: &'a str, mac_dinh: &'a str) -> &'a str {
    match dong.split_once(':').map(|(ten, _)| ten.trim()) {
        Some(ten) if !ten.is_empty() => ten,
        _ => mac_dinh,
    }
}

fn nhan_bao_cao(dong: &str, mac_dinh: &str) -> String {
    hoac(dong, mac_dinh).to_owned()
}

fn main() {
    assert_eq!(hoac(" mái :29", "vô danh"), "mái");
    assert_eq!(hoac(":29", "vô danh"), "vô danh");

    let nhan = {
        let dong = String::from(" Đông :22");
        let de_phong = String::from("vô danh");
        nhan_bao_cao(&dong, &de_phong)
    };
    assert_eq!(nhan, "Đông");
}
```

Nếu đổi chữ ký `nhan_bao_cao` về `&str` và bỏ `to_owned()`, chương trình phải bị từ chối ở điểm sử dụng bên ngoài hoặc tại chữ ký thiếu lifetime. Đó là bằng chứng hai thiết kế không có cùng hợp đồng. Trình biên dịch không mắc lỗi “không thấy chuỗi còn trong RAM”; quyền đọc chuỗi chấm dứt khi chủ sở hữu hủy nó, kể cả vài byte vật lý tình cờ chưa đổi.

</details>

Đọc thêm: [Validating References with Lifetimes](https://doc.rust-lang.org/book/ch10-03-lifetime-syntax.html).
