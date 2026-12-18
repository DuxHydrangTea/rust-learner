---
title: "Viết kiểm thử từ biên của hợp đồng"
description: "Phân biệt ca đúng, ca sai và lỗi biên bằng cargo test, kiểm thử đơn vị và kiểm thử tích hợp."
chapter: 6
order: 2
---

## Lỗi chỉ lệch một dấu bằng

Điều kiện `x > -50 && x < 80` trông rất giống yêu cầu “từ −50 đến 80, kể cả hai đầu”. Nếu chỉ kiểm tra nhiệt độ phòng, lỗi sẽ lọt qua. Trước khi viết hàm, hãy chọn đầu vào khiến **hai cách hiểu cho kết quả khác nhau**.

Trong bài này, ta kiểm tra hàm nhận một dòng văn bản. Dữ liệu sai cú pháp và dữ liệu vượt ngưỡng phải cho hai lỗi khác nhau. Bạn sẽ tự chạy bộ test, cố ý làm một ca đỏ rồi khôi phục quy tắc đúng.

## Từ bảng trường hợp sang mã

Tạo package thư viện với `cargo new so-do --lib`, vào thư mục đó và thay `src/lib.rs` bằng:

**Dự đoán trước.** Phác một ma trận gồm hai điểm biên, hai điểm kế bên và hai dạng sai cú pháp. Qua tên test và bảng ca trong ví dụ, hãy đoán nếu bỏ dấu `=` của khoảng thì có bao nhiêu **hàm test** thất bại, không phải bao nhiêu đầu vào thất bại.

```rust
#[derive(Debug, PartialEq)]
pub enum Loi { DinhDang, NgoaiNguong }

pub fn doc(s: &str) -> Result<i16, Loi> {
    let x = s.trim().parse::<i16>().map_err(|_| Loi::DinhDang)?;
    if (-50..=80).contains(&x) {
        Ok(x)
    } else {
        Err(Loi::NgoaiNguong)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hai_dau_deu_hop_le() {
        for (s, x) in [(" -50 ", -50), ("80", 80)] {
            assert_eq!(doc(s), Ok(x), "đầu vào: {s:?}");
        }
    }

    #[test]
    fn ngay_ngoai_mien() {
        for s in ["-51", "81"] {
            assert_eq!(doc(s), Err(Loi::NgoaiNguong));
        }
    }

    #[test]
    fn khong_phai_so_i16() {
        for s in ["", "12.5", "40000"] {
            assert_eq!(doc(s), Err(Loi::DinhDang));
        }
    }
}
```

Chạy `cargo test --lib`. Kết quả mong đợi là **3 passed, 0 failed**. Thứ tự tên test có thể khác nhau vì bộ chạy được phép thực hiện song song.

`#[cfg(test)]` đưa module vào khi biên dịch chế độ kiểm thử. `#[test]` đăng ký từng hàm. `assert_eq!` cần phép so sánh và khả năng in chẩn đoán, do đó `Loi` dẫn xuất `PartialEq` lẫn `Debug`. So sánh trực tiếp `Result` giúp phát hiện trường hợp sai loại lỗi, điều mà chỉ gọi `is_err()` không làm được.

## Kiểm tra chính bộ kiểm tra

Đổi `..=80` thành `..80`, rồi chạy `cargo test --lib hai_dau`. Ca `"80"` phải thất bại. Nếu vẫn xanh, hãy xem lại bạn đã chạy đúng thư mục và đúng test chưa. Khôi phục dấu bằng rồi chạy toàn bộ.

Để mô phỏng một người sử dụng thư viện, có thể đặt thêm tệp `tests/doc.rs` dùng `use so_do::{doc, Loi};` và một hàm `#[test]` kiểm tra `doc(" 7 ")` bằng `Ok(7)`. Tệp đó là crate riêng, chỉ nhìn thấy API công khai. Chạy `cargo test` không kèm `--lib` để bao gồm nó.

## Phòng thực hành · 20–25 phút: sửa chính sách lỗi từ bài kiểm thử

Người nhập gửi `"40000"` và khó hiểu khi thấy thông báo “sai định dạng”. Nhóm quyết định với mọi số **biểu diễn được bằng `i64`**, nếu ngoài −50 đến 80 thì trả `NgoaiNguong`. `"12.5"` và các chuỗi không phân tích được thành `i64` vẫn là `DinhDang`. Quy tắc sau cùng giúp bạn có thể viết test rõ ràng mà không cần giải bài toán số nguyên lớn tuỳ ý.

### Từ ca đỏ đến ca xanh

Sửa các danh sách ca trong test trước: chuyển `"40000"` sang test kiểm tra ngoài miền và thêm `"9223372036854775808"` vào nhóm sai định dạng. Dự đoán lỗi: mã cũ sẽ trả về biến thể nào cho `"40000"`? Hãy chạy `cargo test --lib` và đọc hai phía của `assert_eq!`. Kết quả dự kiến của lượt này là đúng một trong ba hàm test thất bại. Một test có nhiều phép khẳng định vẫn chỉ được bộ chạy đếm là **một** test.

Sau đó sửa mã, chạy lại cả bộ. Đừng sửa kỳ vọng thêm lần nữa cho khớp với kết quả nếu nghiệp vụ không đổi. Giữ ca biên −50 và 80 để tránh vô tình đổi từ khoảng đóng sang nửa mở khi sửa phần phân tích.

### Tiêu chí tự chấm

`"40000"` và `"-40000"` đều là `NgoaiNguong`. Hai đầu vào `-50` và `80` qua. `"12.5"` và `"9223372036854775808"` vẫn là `DinhDang`. Test có thể chạy bằng `cargo test --lib` trên máy khác mà không dùng tệp hay biến môi trường.

<details>
<summary>Gợi ý 1: phân biệt phân tích và kiểm tra ngưỡng</summary>

Bước phân tích cần đủ rộng để lưu được số có cú pháp đúng thuộc hợp đồng. Bước kiểm tra ngưỡng biết giá trị nào cảm biến chấp nhận; nó không cần biết số nhập có dài bao nhiêu chữ số.

</details>

<details>
<summary>Gợi ý 2: thu hẹp kiểu sau khi kiểm tra</summary>

Có thể gọi `i16::try_from(x)` sau khi kiểm tra khoảng. Điều đó giữ phép chuyển được kiểm tra nếu hợp đồng thay đổi về sau.

</details>

<details>
<summary>Lời giải hoàn chỉnh (src/lib.rs)</summary>

```rust
#[derive(Debug, PartialEq, Eq)]
pub enum Loi { DinhDang, NgoaiNguong }

pub fn doc(s: &str) -> Result<i16, Loi> {
    let x = s.trim().parse::<i64>().map_err(|_| Loi::DinhDang)?;
    if !(-50..=80).contains(&x) {
        return Err(Loi::NgoaiNguong);
    }
    i16::try_from(x).map_err(|_| Loi::NgoaiNguong)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hai_dau_deu_hop_le() {
        for (s, x) in [(" -50 ", -50), ("80", 80)] {
            assert_eq!(doc(s), Ok(x), "{s:?}");
        }
    }

    #[test]
    fn cu_phap_dung_nhung_ngoai_mien() {
        for s in ["-51", "81", "40000", "-40000"] {
            assert_eq!(doc(s), Err(Loi::NgoaiNguong), "{s:?}");
        }
    }

    #[test]
    fn khong_doc_duoc_i64() {
        for s in ["", "12.5", "9223372036854775808"] {
            assert_eq!(doc(s), Err(Loi::DinhDang), "{s:?}");
        }
    }
}
```

Có thể tách nhỏ thành nhiều test theo đầu vào nếu khi hỏng bạn muốn thấy tất cả ca sai trong cùng một lượt, thay vì dừng ở assert đầu của mỗi nhóm. Khi đặt tên theo hợp đồng, người đọc vẫn hiểu mục đích nếu ta đổi cách cài đặt bên dưới.

</details>

Đọc thêm: [Writing Automated Tests](https://doc.rust-lang.org/book/ch11-01-writing-tests.html) và [Test Organization](https://doc.rust-lang.org/book/ch11-03-test-organization.html).
