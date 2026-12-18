---
title: "Đọc tệp theo dòng mà không ôm cả tệp vào RAM"
description: "Dùng BufRead và Cursor để thử thuật toán đọc luồng, tính cực đại và giữ số dòng khi dữ liệu hỏng."
chapter: 6
order: 3
---

## Trước hết, cần nhớ bao nhiêu?

Muốn biết số lớn nhất trong 10 triệu dòng, ta không cần giữ cả 10 triệu số. Sau mỗi bước chỉ cần biết đã có mẫu nào chưa và số lớn nhất tới lúc này. Kỹ thuật xử lý khi dữ liệu đi qua như vậy gọi là **đọc theo luồng**.

Chúng ta sẽ viết một hàm dùng được với cả tệp thật và bộ nhớ giả lập. Hãy chú ý hai kiểu sự cố khác nhau: hệ điều hành không thể cung cấp dữ liệu, và hệ điều hành cung cấp được nhưng dòng đó không phải số.

## Mô phỏng một tệp trong bộ nhớ

**Dự đoán trước.** Ghi cực đại sau từng dòng của `-7\n-3\n-9\n`. Tệp rỗng có nên được xem là có nhiệt độ 0 không? Với dữ liệu sai ở dòng thứ hai, hàm có thể trả kết quả hợp lệ của dòng đầu cho bên gọi không?

```rust
use std::io::{self, BufRead, Cursor};

fn lon_nhat(nguon: impl BufRead) -> io::Result<Option<i16>> {
    let mut lon: Option<i16> = None;
    for (i, ket_qua) in nguon.lines().enumerate() {
        let dong = ket_qua?;
        let x = dong.trim().parse::<i16>().map_err(|_| {
            io::Error::new(io::ErrorKind::InvalidData, format!("dòng {}", i + 1))
        })?;
        lon = Some(lon.map_or(x, |cu| cu.max(x)));
    }
    Ok(lon)
}

fn main() -> io::Result<()> {
    println!("{:?}", lon_nhat(Cursor::new("-7\n-3\n-9\n"))?);
    println!("{:?}", lon_nhat(Cursor::new(""))?);
    let loi = lon_nhat(Cursor::new("12\n?\n")).unwrap_err();
    println!("Lỗi {loi}");
    Ok(())
}
```

```text
Some(-3)
None
Lỗi dòng 2
```

`Cursor` tạo nguồn đọc trên dữ liệu đã có, không cần tạo tệp thử. Để đọc tệp thật, mở bằng `std::fs::File::open("mau.txt")?` rồi bọc tệp trong `std::io::BufReader::new(tep)` và đưa vào `lon_nhat`. Hàm tính toán không cần biết tên tệp hay vị trí của nó.

## Theo một dòng từ ổ đĩa đến chương trình

Ổ lưu trữ và RAM là hai tầng khác nhau. Hệ điều hành có thể đã giữ một số trang tệp trong RAM. Khi chương trình cần thêm dữ liệu, lời gọi đọc có thể được đáp ứng từ bộ nhớ đệm đó hoặc phải đợi thiết bị. Không nên diễn giải mỗi lần gọi `lines().next()` thành một lần đọc vật lý.

`BufReader` giữ thêm một vùng đệm phía chương trình để nhiều yêu cầu nhỏ có thể được phục vụ từ một lượt đọc lớn. `lines` trả từng `Result<String>` và loại bỏ kết thúc dòng LF hoặc CRLF. Dòng cuối không có ký tự xuống dòng vẫn được xử lý. Văn bản UTF-8 lỗi có thể làm chính bước đọc dòng thất bại.

Phần trạng thái cực đại có kích thước cố định, nhưng `lines` vẫn tạo chuỗi đủ giữ cả một dòng. Tệp chứa một dòng dài hàng trăm MB vẫn có thể gây áp lực bộ nhớ. Đặt giới hạn độ dài nếu nguồn không kiểm soát được; kiểm tra sau lúc đã đọc trọn dòng không giúp giới hạn mức cấp phát đỉnh.

## Phòng thực hành · 20–25 phút: đọc lạnh, đọc lỗi, đọc thiếu LF

Lô cảm biến chuyển sang định dạng CRLF, và tệp có thể thiếu ký tự xuống dòng ở cuối khi được sao chép. Một bản sửa chỉ thử hai số dương kết thúc đúng LF dễ bỏ sót lỗi. Hãy bắt đầu bằng các byte cụ thể, chưa cần tiếp xúc ổ đĩa.

### Từng trạng thái của bộ xử lý

| Sau khi đọc | `lon` | Việc tiếp theo |
| --- | --- | --- |
| Chưa có dòng | `None` | Đợi `lines()` trả một phần tử |
| `-7` | `Some(-7)` | Giá trị đầu trở thành ứng viên |
| `-3` | `Some(-3)` | Cập nhật vì −3 lớn hơn −7 |
| `-9` | `Some(-3)` | Giữ ứng viên cũ |
| Hết luồng | `Some(-3)` | Trả `Ok(Some(-3))` |

Nếu thay dòng thứ hai bằng `?`, `?` trong mã Rust có nghĩa khác ký tự `?` trong tệp. Ký tự trong tệp khiến `parse` trả lỗi; toán tử trong mã đưa lỗi đó ra khỏi hàm. Thử đặt `eprintln!` khi đọc mỗi dòng, chạy dữ liệu `"-7\n?\n-9"` rồi đối chiếu dòng cuối đã được đưa tới chính sách parse chưa. Vùng đệm có thể đã đọc một phần các byte phía sau dù hàm chưa xử lý chúng.

### Tự mở rộng: thống kê rút gọn, không cần Vec

Trả về cặp “số mẫu và cực đại”, nhận bất kỳ `BufRead`. Với `"-10\r\n-2"` kết quả là `(2, Some(-2))`. Với chuỗi rỗng, `(0, None)`. Với `"1\n\n3"`, dừng do sai cú pháp ở dòng 2. Với một byte `0xff`, bảo đảm vẫn báo lỗi dữ liệu và số dòng. Không thêm danh sách chứa toàn bộ dòng.

<details>
<summary>Gợi ý 1: quyết định khi nào tăng đếm</summary>

Chỉ tăng bộ đếm sau khi đọc và phân tích trọn dòng. `enumerate` cho biết chỉ số dòng đang thử, trong khi `dem` là số mẫu đã xác nhận.

</details>

<details>
<summary>Gợi ý 2: không mất lỗi đọc</summary>

Dữ liệu không phải UTF-8 có thể bị từ chối trước `parse`. Đưa số dòng vào thông báo của cả hai nhánh. Để bảo toàn toàn bộ chuỗi nguyên nhân thay vì ghép văn bản, xem bài lỗi có ngữ cảnh sau đó.

</details>

<details>
<summary>Lời giải với các nguồn đọc trong bộ nhớ</summary>

```rust
use std::io::{self, BufRead, Cursor};

fn thong_ke(nguon: impl BufRead) -> io::Result<(usize, Option<i16>)> {
    let mut dem = 0_usize;
    let mut lon: Option<i16> = None;
    for (i, ket_qua) in nguon.lines().enumerate() {
        let stt = i + 1;
        let dong = ket_qua.map_err(|e| {
            io::Error::new(e.kind(), format!("dòng {stt}: không đọc được: {e}"))
        })?;
        let x = dong.trim().parse::<i16>().map_err(|e| {
            io::Error::new(io::ErrorKind::InvalidData, format!("dòng {stt}: {e}"))
        })?;
        dem += 1;
        lon = Some(lon.map_or(x, |cu| cu.max(x)));
    }
    Ok((dem, lon))
}

fn main() -> io::Result<()> {
    assert_eq!(thong_ke(Cursor::new("-10\r\n-2"))?, (2, Some(-2)));
    assert_eq!(thong_ke(Cursor::new(""))?, (0, None));
    for (b, stt) in [(b"1\n\n3".as_slice(), 2), (&[0xff][..], 1)] {
        let e = thong_ke(Cursor::new(b)).unwrap_err();
        assert_eq!(e.kind(), io::ErrorKind::InvalidData);
        assert!(e.to_string().starts_with(&format!("dòng {stt}:")));
    }
    Ok(())
}
```

Cặp này chưa cho phép khôi phục sau dữ liệu hỏng; đó là chính sách đã chọn. Nếu báo cáo cần tất cả sự cố, thay vì bỏ qua lỗi, thiết kế thêm nơi thu chúng và giới hạn số lỗi được giữ. Đồ án cuối khóa còn thêm giới hạn theo byte ngay trong lượt đọc để kiểm soát bộ nhớ của một dòng quá dài.

</details>

Đọc thêm: [BufRead](https://doc.rust-lang.org/std/io/trait.BufRead.html) và [BufReader](https://doc.rust-lang.org/std/io/struct.BufReader.html).
