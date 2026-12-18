---
title: "Dự án nhỏ: kiểm tra nhật ký học theo dòng"
description: "Kết hợp struct, enum, Option và Result để báo lỗi từng dòng mà vẫn tính đúng tổng phút."
chapter: 4
order: 5
---
Một người bạn nhắn: “Tớ sửa mỗi chữ `abc` thành 15, sao báo cáo lại tăng **40 phút**?” Bạn mở mã cũ và phát hiện nó dừng ngay khi gặp lỗi. Sau khi sửa, chương trình mới đọc tiếp được cả buổi 25 phút phía dưới. Báo cáo trước đó im lặng bỏ qua phần tốt còn lại.

Hôm nay bạn sẽ viết công cụ đọc nhật ký chịu được lỗi theo dòng. Sau khi sửa một bản ghi 15 phút, tổng chỉ nên tăng 15. Mỗi thông báo phải dẫn người dùng trở về đúng dòng gốc, kể cả khi ở giữa có dòng trắng.

## Lập hợp đồng trước khi viết

Dữ liệu nhập có dạng `chủ đề,số phút`. Dưới đây là nội dung **bảy dòng**. Đừng bỏ mất dòng thứ hai khi chép ra giấy.

```text
Stack,20

Borrow,abc
,5
Enum, 25
Thiếu cột
Ôn tập,0
```

Tự tính trước ba con số: tổng số phút, số buổi hợp lệ và số dòng cần sửa. Coi mỗi dòng thuộc đúng một nhóm:

- Chỉ có khoảng trắng hoặc trống hẳn: bỏ qua có chủ đích, không báo lỗi.
- Một dấu phẩy, chủ đề sau khi cắt khoảng trắng không rỗng, số phút nguyên từ 0 đến 1.440: nhận. Dòng có **0 phút** vẫn là một bản ghi.
- Còn lại: chỉ ra **số dòng và lý do**, sau đó đọc tiếp.

Đây là định dạng tối giản, không phải trình đọc CSV đầy đủ. Nếu tên chủ đề chứa dấu phẩy, kể cả khi thêm dấu nháy, chương trình này cũng không hỗ trợ. Mỗi dòng được xét độc lập; chưa có cột ngày để kiểm tra tổng nhiều buổi trong cùng ngày.

## Chọn kiểu trước khi chọn vòng lặp

Khi một hàm chỉ trả về số phút, ta lấy số nào để biểu diễn dòng trắng? Nếu chọn 0, ta mất buổi nghỉ. Nếu chỉ dùng `Option<Buoi>`, ta biết có bản ghi hay không nhưng không phân biệt được bỏ qua và báo lỗi. Ghép hai điều đã học:

```text
doc_dong(dong) -> Result<Option<Buoi>, Loi>
├─ Ok
│  ├─ None           bỏ qua, không tăng số lỗi
│  └─ Some(Buoi)     cộng thời gian, tăng số buổi
└─ Err(Loi)          báo lỗi, không cộng thời gian
```

`Buoi` là một `struct` vì cần cả tên lẫn số phút. `Loi` là một `enum` vì lần này ta chỉ báo nguyên nhân đầu tiên phát hiện trên mỗi dòng. `Option` trả lời “có bản ghi không?”, còn `Result` trả lời “việc đọc dòng có thành công không?”. Đọc kiểu từ ngoài vào giúp bạn biết phải xét điều gì trước.

## Chạy thử với dữ liệu hỏng

Thay `src/main.rs` trong một dự án Cargo nháp bằng chương trình sau. Dấu `\n` trong chuỗi đưa vào một ký tự xuống dòng; hai dấu `\n` liền nhau tạo dòng trống. Chạy `cargo run --quiet` và kiểm tra tiên đoán trên giấy.

```rust
struct Buoi {
    ten: String,
    phut: u32,
}

enum Loi {
    ThieuCot,
    TrongTen,
    SaiPhut,
}

fn doc_dong(dong: &str) -> Result<Option<Buoi>, Loi> {
    if dong.trim().is_empty() {
        return Ok(None);
    }
    let (ten, chu) = dong.split_once(',').ok_or(Loi::ThieuCot)?;
    let ten = ten.trim();
    if ten.is_empty() {
        return Err(Loi::TrongTen);
    }
    let phut = chu.trim().parse::<u32>().map_err(|_| Loi::SaiPhut)?;
    if phut > 1_440 {
        return Err(Loi::SaiPhut);
    }
    Ok(Some(Buoi { ten: ten.to_owned(), phut }))
}

fn main() {
    let nhat_ky = "Stack,20\n\nBorrow,abc\n,5\nEnum, 25\nThiếu cột\nÔn tập,0";
    let mut tong = 0_u64;
    for (i, dong) in nhat_ky.lines().enumerate() {
        match doc_dong(dong) {
            Ok(None) => continue,
            Ok(Some(buoi)) => {
                tong += u64::from(buoi.phut);
                println!("{}: {} phút", buoi.ten, buoi.phut);
            }
            Err(loi) => {
                let ly_do = match loi {
                    Loi::ThieuCot => "thiếu dấu phẩy",
                    Loi::TrongTen => "chưa ghi chủ đề",
                    Loi::SaiPhut => "số phút không hợp lệ",
                };
                println!("Dòng {}: {ly_do}", i + 1);
            }
        }
    }
    println!("Tổng: {tong} phút");
    assert_eq!(tong, 45);
}
```

```text
Stack: 20 phút
Dòng 3: số phút không hợp lệ
Dòng 4: chưa ghi chủ đề
Enum: 25 phút
Dòng 6: thiếu dấu phẩy
Ôn tập: 0 phút
Tổng: 45 phút
```

Chương trình giữ đầu vào trong bộ nhớ để bạn tập trung vào **logic đọc** thay vì đồng thời phải xử lý tệp, đường dẫn và lỗi hệ điều hành. Sau này khi đọc từng dòng từ tệp, ta vẫn có thể dùng lại `doc_dong` vì nó chỉ cần một lát chuỗi.

## Lần theo một dòng bị hỏng

Đánh dấu đường đi của `"Borrow,abc"`. Đầu tiên, `trim().is_empty()` cho `false`. `split_once(',')` tìm dấu phẩy đầu, tạo hai lát `"Borrow"` và `"abc"`. Chúng là hai phần mượn, chưa cần sao chép văn bản. Vì có dấu phẩy, `ok_or(Loi::ThieuCot)` chuyển một `Some` thành `Ok`; dấu `?` lấy cặp lát ra.

Tên không rỗng. `parse::<u32>()` không đọc được chữ `abc`, `map_err` đổi lỗi thành `Loi::SaiPhut`. Dấu hỏi thứ hai trả `Err` **khỏi hàm đọc một dòng**. Không có giá trị `Buoi` nào được tạo cho dòng này; vòng lặp ngoài vẫn nhận được nguyên nhân để in.

Giờ thay đầu vào trong đầu bằng `"Thiếu cột"`. Lần này `split_once` trả `None`. `ok_or` chuyển nó thành `Err(Loi::ThieuCot)`; dấu hỏi đầu tiên trả lỗi sớm, chưa hề đụng đến `parse`. Cùng một cơ chế thoát, nhưng hai thông báo khác nhau.

| Dòng | Kết quả của hàm | Tổng sau dòng | Buổi hợp lệ | Lỗi |
| ---: | --- | ---: | ---: | ---: |
| 1 | `Ok(Some(...))` | 20 | 1 | 0 |
| 2 | `Ok(None)` | 20 | 1 | 0 |
| 3 | `Err(SaiPhut)` | 20 | 1 | 1 |
| 4 | `Err(TrongTen)` | 20 | 1 | 2 |
| 5 | `Ok(Some(...))` | 45 | 2 | 2 |
| 6 | `Err(ThieuCot)` | 45 | 2 | 3 |
| 7 | `Ok(Some(...))` | 45 | 3 | 3 |

Cột tổng giống nhau ở ba dòng cuối, nhưng cột lỗi và cột số buổi khác nhau. Vì vậy chỉ kiểm tra `assert_eq!(tong, 45)` chưa chứng minh báo cáo đúng. Một chương trình âm thầm vứt hết các buổi nghỉ vẫn vượt được phép kiểm tra duy nhất này.

## Hai quyết định ảnh hưởng trực tiếp đến người dùng

**Đánh số trước khi bỏ qua.** `lines()` tách văn bản thành các dòng và `enumerate()` gắn chỉ số từ 0. Lúc in ta cộng 1 cho người đọc. Nếu lọc dòng trống **trước khi** đánh số, thông báo của `Borrow,abc` sẽ trỏ về dòng 2. Người dùng tìm đúng vị trí ấy mà chẳng thấy gì để sửa.

**Sở hữu tên hay mượn tạm?** `ten.to_owned()` tạo `String` riêng cho bản ghi hợp lệ, nên sau đó có thể lưu bản ghi ngay cả khi vùng nhập đã được tái sử dụng. Ví dụ chỉ in ngay rồi bỏ bản ghi, vì vậy có cách tránh bản sao. Đổi lại, kiểu bản ghi sẽ phải thể hiện nó mượn dữ liệu nguồn. Chương sau ta sẽ học cách viết mối quan hệ đó bằng [lifetime](/bai/05-03-lifetime-cua-du-lieu-muon/).

Hãy thử `"Tên,10,20"`. Vì `split_once` chỉ tách ở dấu đầu tiên, vế sau là `"10,20"`, không đọc được thành số. Kết quả bị từ chối đúng, nhưng lý do “số phút không hợp lệ” chưa đủ tốt. Một bản nâng cấp đáng làm là báo chính xác “thừa cột”.

## Bài tập nghiệm thu

Sửa `Borrow,abc` thành `Borrow,15`, thêm `Kiểm thử,1441` ở dòng 8 và `Tên,10,20` ở dòng 9. Viết báo cáo đếm cả buổi hợp lệ, dòng bỏ qua và lỗi. Yêu cầu:

1. Kết quả là **60 phút, 4 buổi, 1 dòng bỏ qua, 4 lỗi**. Các dòng lỗi là 4, 6, 8, 9. Dòng 9 phải báo “thừa cột”.
2. Với chuỗi nhập rỗng, bốn con số đều bằng 0. Một bản ghi `"Nghỉ,0"` phải làm tăng số buổi lên 1.
3. Kiểm chứng một dòng lỗi nằm giữa hai dòng đúng không cắt đứt việc cộng tổng.

<details>
<summary>Gợi ý 1: đừng lấy số phút làm điều kiện đếm</summary>

Chỉ tăng số buổi khi có `Ok(Some(...))`. Chỉ tăng số lần bỏ qua ở `Ok(None)`. Đếm lỗi ở `Err`. Cộng ba số đếm cuối cùng phải bằng số dòng nguồn được `lines()` trả về.

</details>

<details>
<summary>Gợi ý 2: tách báo cáo khỏi việc in</summary>

Thử viết một hàm trả về bốn con số để kiểm tra được cả các mẫu nhỏ. Sau lần `split_once` đầu, nếu phần còn lại vẫn chứa dấu phẩy thì báo thừa cột, trước khi thử đọc số.

</details>

<details>
<summary>Lời giải chạy độc lập với các ca nghiệm thu</summary>

```rust
struct Buoi {
    ten: String,
    phut: u32,
}

enum Loi {
    ThieuCot,
    ThuaCot,
    TrongTen,
    SaiPhut,
}

fn doc_dong(dong: &str) -> Result<Option<Buoi>, Loi> {
    if dong.trim().is_empty() {
        return Ok(None);
    }
    let (ten, chu) = dong.split_once(',').ok_or(Loi::ThieuCot)?;
    if chu.contains(',') {
        return Err(Loi::ThuaCot);
    }
    let ten = ten.trim();
    if ten.is_empty() {
        return Err(Loi::TrongTen);
    }
    let phut = chu.trim().parse::<u32>().map_err(|_| Loi::SaiPhut)?;
    if phut > 1_440 {
        return Err(Loi::SaiPhut);
    }
    Ok(Some(Buoi { ten: ten.to_owned(), phut }))
}

#[derive(Default, Debug, PartialEq)]
struct BaoCao {
    phut: u64,
    buoi: usize,
    bo_qua: usize,
    loi: usize,
}

fn thong_ke(van_ban: &str) -> BaoCao {
    let mut kq = BaoCao::default();
    for dong in van_ban.lines() {
        match doc_dong(dong) {
            Ok(None) => kq.bo_qua += 1,
            Ok(Some(b)) => {
                kq.phut += u64::from(b.phut);
                kq.buoi += 1;
            }
            Err(_) => kq.loi += 1,
        }
    }
    kq
}

fn main() {
    let du_lieu = "Stack,20\n\nBorrow,15\n,5\nEnum, 25\nThiếu cột\nÔn tập,0\nKiểm thử,1441\nTên,10,20";
    for (i, dong) in du_lieu.lines().enumerate() {
        match doc_dong(dong) {
            Ok(None) => continue,
            Ok(Some(b)) => println!("{}: {} phút", b.ten, b.phut),
            Err(loi) => {
                let ly_do = match loi {
                    Loi::ThieuCot => "thiếu dấu phẩy",
                    Loi::ThuaCot => "thừa cột",
                    Loi::TrongTen => "chưa ghi chủ đề",
                    Loi::SaiPhut => "số phút không hợp lệ",
                };
                println!("Dòng {}: {ly_do}", i + 1);
            }
        }
    }
    let kq = thong_ke(du_lieu);
    println!("{} phút, {} buổi, {} bỏ qua, {} lỗi", kq.phut, kq.buoi, kq.bo_qua, kq.loi);
    assert_eq!(kq, BaoCao { phut: 60, buoi: 4, bo_qua: 1, loi: 4 });
    assert_eq!(thong_ke(""), BaoCao::default());
    assert_eq!(thong_ke("Nghỉ,0").buoi, 1);
    assert_eq!(thong_ke("A,10\nsai\nB,15").phut, 25);
    assert!(matches!(doc_dong("Tên,10,20"), Err(Loi::ThuaCot)));
}
```

```text
Stack: 20 phút
Borrow: 15 phút
Dòng 4: chưa ghi chủ đề
Enum: 25 phút
Dòng 6: thiếu dấu phẩy
Ôn tập: 0 phút
Dòng 8: số phút không hợp lệ
Dòng 9: thừa cột
60 phút, 4 buổi, 1 bỏ qua, 4 lỗi
```

`#[derive(Default, Debug, PartialEq)]` nhờ Rust tạo cách khởi tạo mặc định, in để chẩn đoán và so sánh bằng nhau. Các trường số của báo cáo mặc định bằng 0. Ở đây ta dùng hai lượt đọc để giữ phần thống kê thuần túy, dễ thử trên các mẫu ngắn. Cái giá là phải phân tích từng dòng hai lần. Nếu đầu vào là một luồng lớn chỉ đọc một lần, tốt hơn là cập nhật báo cáo ngay trong vòng lặp in, hoặc tách thao tác cập nhật thành một phương thức nhận kết quả của `doc_dong`.

</details>

Đến đây, thử mô tả quy tắc của chương trình mà không dùng tên kiểu Rust: một dòng có thể được nhận, bỏ qua có chủ đích, hoặc bị từ chối kèm lý do. Nếu bạn chỉ được dùng một con số để báo kết quả, bạn sẽ mất những thông tin nào?

Tham khảo [split_once và lines của str](https://doc.rust-lang.org/std/primitive.str.html#method.split_once) cùng [cách đổi Option sang Result](https://doc.rust-lang.org/std/option/enum.Option.html#method.ok_or).
