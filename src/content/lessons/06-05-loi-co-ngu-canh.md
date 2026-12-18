---
title: "Giữ nguyên nguyên nhân lỗi khi đi qua nhiều tầng"
description: "Tạo lỗi có kiểu, thêm số dòng và dùng toán tử ? mà không làm mất thông tin giúp sửa dữ liệu."
chapter: 6
order: 5
---

## Đọc báo lỗi bằng mắt người sửa tệp

Một công cụ trả về `invalid digit found in string`. Bạn biết có ký tự không hợp lệ nhưng không biết ở đâu trong một tệp dài. Một công cụ khác chỉ nói `dòng 213`. Nó cho biết vị trí nhưng không nói lỗi gì. Một báo cáo tốt cần cả ngữ cảnh lẫn nguyên nhân.

Hôm nay ta thiết kế một bộ cộng mẫu: bỏ khoảng trắng hai đầu, chấp nhận từng số `i16`, tính tổng bằng `i64` và dừng ở lỗi đầu tiên. Bên gọi phải phân biệt lỗi phân tích với lỗi tràn tổng mà không so sánh chuỗi.

## Thiết kế đường đi của lỗi

**Dự đoán trước.** Với ba dòng 10, x, 5, ghi lại phép cộng cuối cùng được thực hiện. Sau khi lỗi đã đi qua `map_err`, theo bạn còn truy ngược được đối tượng lỗi của phép phân tích không, hay nó đã bị thay bằng câu tiếng Việt?

```rust
use std::{error::Error, fmt, num::ParseIntError};

#[derive(Debug)]
enum Loi {
    DocSo { dong: usize, goc: ParseIntError },
    Tran { dong: usize },
}

impl fmt::Display for Loi {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::DocSo { dong, .. } => write!(f, "Không đọc được số ở dòng {dong}"),
            Self::Tran { dong } => write!(f, "Tổng bị tràn ở dòng {dong}"),
        }
    }
}

impl Error for Loi {
    fn source(&self) -> Option<&(dyn Error + 'static)> {
        match self {
            Self::DocSo { goc, .. } => Some(goc),
            Self::Tran { .. } => None,
        }
    }
}

fn tong(s: &str) -> Result<i64, Loi> {
    let mut t = 0_i64;
    for (i, hang) in s.lines().enumerate() {
        let dong = i + 1;
        let x = hang.trim().parse::<i16>().map_err(|goc| Loi::DocSo { dong, goc })?;
        t = t.checked_add(i64::from(x)).ok_or(Loi::Tran { dong })?;
    }
    Ok(t)
}

fn main() {
    assert_eq!(tong("10\n-4").unwrap(), 6);
    if let Err(e) = tong("10\nx\n5") {
        println!("{e}");
        println!("Có nguyên nhân gốc: {}", e.source().is_some());
    }
}
```

```text
Không đọc được số ở dòng 2
Có nguyên nhân gốc: true
```

## Bóc từng phép biến đổi

`parse` trả về `Result<i16, ParseIntError>`. `map_err` giữ nguyên nhánh thành công nhưng bọc lỗi vào biến thể có số dòng. Dấu `?` lấy số nếu thành công; nếu thất bại, hàm trả lỗi sớm. Đến bước cộng, `checked_add` trả `Option`. `ok_or` chuyển trường hợp `None` thành một lỗi có ý nghĩa riêng.

`Display` là thông báo cho người dùng. `Debug` thuận tiện cho người phát triển. `source` trả về một tham chiếu đến nguyên nhân để tầng ngoài tùy chọn in chi tiết. Phần `'static` ràng buộc kiểu lỗi bên trong, không nói rằng tham chiếu trả về phải sống mãi; tham chiếu vẫn mượn từ `self`.

Nếu đặt `println!` ngay trong hàm `tong`, mọi người dùng thư viện đều phải chấp nhận cách hiển thị đó. Trả `Result` giúp giao diện dòng lệnh chọn stderr, còn ứng dụng đồ họa có thể tô sáng đúng ô cần sửa.

## Phòng thực hành · 20–25 phút: một lỗi mới, không phá hợp đồng cũ

Nhóm quy định báo cáo không có mẫu khác báo cáo tổng bằng 0. Người dùng muốn phân biệt hai trường hợp bằng chương trình, không chỉ đọc câu chữ. Đồng thời, các lỗi cũ vẫn phải mang đúng dòng và lỗi gốc để người phát triển tự chẩn đoán.

### Vẽ cây nguyên nhân

Với `"10\nx\n5"`, dòng 1 đã cộng 10. Dòng 2 tạo `ParseIntError`; lớp ngoài bọc nó vào `Loi::DocSo`, gắn `dong: 2`, rồi trả về. Không có lượt cộng dòng 3. Nếu chỉ dùng `format!` ở điểm này và trả chuỗi, người dùng vẫn có một câu đọc được, nhưng lớp tiếp theo không còn cách phân biệt lỗi kiểu nào ngoài so khớp văn bản.

| Đầu vào hoặc sự cố | Người sửa tệp cần biết | Phần mềm cần biết |
| --- | --- | --- |
| Có một dòng hỏng | Dòng nào sai | `DocSo` và lỗi phân tích gốc |
| Tổng vượt phạm vi | Dừng ở dòng nào | `Tran`, không có lỗi con |
| Tệp không có dòng mẫu | Tệp không có mẫu | Biến thể riêng, không có lỗi con |
| Có 7 và −7 | Kết quả đúng là 0 | `Ok(0)` |

### Tự thêm `KhongCoMau`

Tạo biến thể riêng và giữ sự khác nhau giữa chuỗi rỗng và một dòng chứa khoảng trắng. Bài này dùng chính sách: chuỗi rỗng không có mẫu; dòng trắng là một dòng thật nhưng phân tích lỗi. `"7\n-7"` trả `Ok(0)`; `"\n"` trả lỗi `DocSo` ở dòng 1, có `source`; `""` trả `KhongCoMau`, không có `source`. Giữ nguyên phạm vi số của ví dụ đầu.

<details>
<summary>Gợi ý 1: không suy ra số mẫu từ giá trị cộng</summary>

Dùng một trạng thái “đã có một mẫu hợp lệ” hoặc cho bộ tích lũy là `Option<i64>`. Sau mỗi phép cộng thành công, lưu một `Some` ngay cả khi tổng bằng 0.

</details>

<details>
<summary>Gợi ý 2: buộc mọi nơi trình bày lỗi cùng cập nhật</summary>

Sau khi thêm biến thể, thử chạy `cargo check` trước khi sửa `match`. Rust liệt kê những nhánh còn thiếu. Đừng thay các nhánh cụ thể bằng một nhánh `_` chỉ để hết lỗi, trừ khi nó thật sự mô tả mọi biến thể mới.

</details>

<details>
<summary>Lời giải với trạng thái tích lũy và phép thử chuỗi lỗi</summary>

```rust
use std::{error::Error, fmt, num::ParseIntError};

#[derive(Debug)]
enum Loi {
    DocSo { dong: usize, goc: ParseIntError },
    Tran { dong: usize },
    KhongCoMau,
}

impl fmt::Display for Loi {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::DocSo { dong, .. } => write!(f, "Không đọc được số ở dòng {dong}"),
            Self::Tran { dong } => write!(f, "Tổng bị tràn ở dòng {dong}"),
            Self::KhongCoMau => f.write_str("Không có mẫu"),
        }
    }
}

impl Error for Loi {
    fn source(&self) -> Option<&(dyn Error + 'static)> {
        match self {
            Self::DocSo { goc, .. } => Some(goc),
            Self::Tran { .. } | Self::KhongCoMau => None,
        }
    }
}

fn tong(s: &str) -> Result<i64, Loi> {
    let mut t: Option<i64> = None;
    for (i, hang) in s.lines().enumerate() {
        let dong = i + 1;
        let x = hang.trim().parse::<i16>().map_err(|goc| Loi::DocSo { dong, goc })?;
        t = Some(t.unwrap_or(0).checked_add(i64::from(x)).ok_or(Loi::Tran { dong })?);
    }
    t.ok_or(Loi::KhongCoMau)
}

fn main() {
    assert_eq!(tong("7\n-7").unwrap(), 0);

    let thieu = tong("").unwrap_err();
    assert!(matches!(thieu, Loi::KhongCoMau));
    assert!(thieu.source().is_none());
    assert_eq!(thieu.to_string(), "Không có mẫu");

    let trang = tong("\n").unwrap_err();
    assert!(matches!(trang, Loi::DocSo { dong: 1, .. }));
    assert!(trang.source().and_then(|e| e.downcast_ref::<ParseIntError>()).is_some());
}
```

`unwrap_or(0)` ở đây dùng 0 làm phần tử trung tính **khi cộng số đầu tiên**, không dùng nó để đánh dấu tệp rỗng. Nếu triển khai phiên bản chỉ cần in lỗi cho người đọc, `String` có thể đủ. Một thư viện được dùng lại ở nhiều nơi hưởng lợi từ lỗi có kiểu; lớp CLI có thể chọn thông báo ngắn mặc định và chỉ in nguyên nhân chi tiết ở chế độ chẩn đoán.

</details>

Đọc thêm: [Trait Error](https://doc.rust-lang.org/std/error/trait.Error.html) và [Result](https://doc.rust-lang.org/std/result/enum.Result.html).
