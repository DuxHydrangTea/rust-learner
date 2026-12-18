---
title: "Thiết kế CLI để người và chương trình đều dùng được"
description: "Nhận tham số, đọc stdin, tách stdout khỏi stderr và dùng mã thoát để báo lỗi nhất quán."
chapter: 6
order: 4
---

## Vì sao không in tất cả bằng println?

Bạn muốn đếm xem có bao nhiêu số đạt ngưỡng. Hôm nay bạn đọc kết quả bằng mắt, ngày mai một chương trình khác sẽ lấy kết quả làm số đầu vào. Nếu đầu ra lẫn cả lời chào và cảnh báo, chương trình thứ hai sẽ không thể phân tích nó.

Hãy định nghĩa hợp đồng trước: nhận **một** ngưỡng nguyên, đọc mỗi số ở một dòng, in đúng một số đếm khi thành công. Cú pháp lệnh sai trả mã 2. Dữ liệu lỗi trả mã 1 và không được in kết quả dở dang.

## Một lệnh chạy được với đường ống

**Dự đoán trước.** Với ngưỡng 30 và ba dòng 20, 30, 41, vẽ hai cột stdout và stderr rồi ghi vào đúng cột sẽ có nội dung. Làm lại với dòng cuối là `?`: hai dòng trước đã được đọc, liệu có được in số đếm dở dang không?

```rust
use std::{env, io::{self, BufRead, Write}, process::ExitCode};

fn chay(nguong: i16) -> Result<(), String> {
    let mut dem: u64 = 0;
    for (i, dong) in io::stdin().lock().lines().enumerate() {
        let s = dong.map_err(|e| format!("Không đọc được: {e}"))?;
        let x: i16 = s.trim().parse().map_err(|_| format!("Sai dòng {}", i + 1))?;
        if x >= nguong {
            dem = dem.checked_add(1).ok_or("Quá nhiều mẫu")?;
        }
    }
    writeln!(io::stdout().lock(), "{dem}").map_err(|e| e.to_string())
}

fn main() -> ExitCode {
    let mut args = env::args_os().skip(1);
    let nguong = args.next().and_then(|s| s.to_str()?.parse::<i16>().ok());
    let (Some(nguong), None) = (nguong, args.next()) else {
        eprintln!("Cách dùng: dem <ngưỡng>");
        return ExitCode::from(2);
    };
    match chay(nguong) {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => { eprintln!("{e}"); ExitCode::from(1) }
    }
}
```

Trên Linux hoặc macOS, trong dự án Cargo chứa ví dụ, chạy:

```sh
printf '20\n30\n41\n' | cargo run --quiet -- 30
printf '20\n?\n' | cargo run --quiet -- 30
echo $?
```

Lệnh đầu đưa `2` ra stdout. Lệnh thứ hai báo `Sai dòng 2` ở stderr. Ngay sau đó `echo $?` in `1` trong shell thông dụng. Dấu `--` tách tùy chọn của Cargo khỏi tham số của chương trình. Nếu chạy không có đường ống, chương trình sẽ đợi dữ liệu nhập đến khi gặp cuối luồng, chẳng hạn Ctrl+D trên một dòng trống ở terminal Unix.

## Ba ranh giới cần giữ rõ

- **Tham số:** phần tử đầu theo quy ước là tên chương trình. `args_os` cho phép xử lý cả đối số không phải Unicode; ở đây tham số số không chuyển được thành chuỗi sẽ bị từ chối. Nếu nhận đường dẫn tệp, thường nên giữ nguyên `OsString` và chuyển sang `PathBuf`.
- **Dữ liệu:** `stdin().lock()` cho phép đọc ổn định qua cùng một khóa. Mã chỉ ghi kết quả sau khi xử lý thành công mọi dòng.
- **Báo lỗi:** bên gọi có thể xét mã thoát mà không phải hiểu tiếng Việt. Một lỗi ghi stdout cũng phải xét đến, chẳng hạn khi đầu bên kia của ống đóng sớm.

## Phòng thực hành · 20–25 phút: thử đủ đường đi của một lệnh

Một đồng đội chuẩn bị dùng kết quả làm đầu vào cho bảng tổng hợp. Họ không muốn đọc tiếng Việt để đoán lần chạy vừa thành công hay thất bại. Tự đóng vai chương trình bên gọi: chuyển riêng hai luồng vào hai tệp tạm trong một thư mục luyện tập, rồi kiểm tra mã thoát **ngay sau** khi chạy.

```sh
printf '20\n?\n' | cargo run --quiet -- 30 >ket-qua.txt 2>loi.txt
ma=$?
printf 'mã=%s\n' "$ma"
cat ket-qua.txt
cat loi.txt
```

Lệnh `cat` cuối có thể chạy thành công dù lệnh Rust thất bại. Nếu xem `$?` sau `cat`, bạn đang xem sai trạng thái. Dùng thư mục luyện tập để các đường dẫn chuyển hướng không trùng tệp quan trọng.

| Ca | Đọc stdin? | stdout | stderr | Mã |
| --- | --- | --- | --- | --- |
| Ngưỡng 30, dòng 29 rồi 30 | Có | `1` | Rỗng | 0 |
| Ngưỡng 30, có dòng `?` | Có, dừng khi lỗi | Rỗng | `Sai dòng 2` nếu lỗi ở dòng 2 | 1 |
| Ngưỡng thiếu hoặc tham số thừa | Không | Rỗng | Cách dùng | 2 |

### Tự bổ sung `--help`

`--help` đứng một mình phải in cách dùng ra stdout, trả 0 và không đọc stdin. `--help 30` được xem là sai cú pháp: stderr, mã 2. Toàn bộ hành vi trước đó phải giữ nguyên. Hãy thử `-5` ở vị trí ngưỡng để kiểm tra cách phân biệt số âm và tên tùy chọn.

<details>
<summary>Gợi ý 1: phân loại cú pháp trước khi đọc dữ liệu</summary>

Đọc tối đa hai tham số sau tên chương trình. Nếu đã có tham số thứ hai, lời gọi không thể là ca “đúng một tham số”, bất kể tham số thứ nhất là gì.

</details>

<details>
<summary>Gợi ý 2: giữ hai đường xuất khác nhau</summary>

Cùng một câu “Cách dùng” là kết quả thành công khi người dùng yêu cầu trợ giúp, nhưng là chẩn đoán khi truyền sai tham số. Chỉ gọi `chay` khi đã phân tích được ngưỡng.

</details>

<details>
<summary>Lời giải: thay riêng main của ví dụ đầu</summary>

Giữ toàn bộ phần import và hàm `chay`. Thay hàm `main` bằng:

```rust
fn main() -> ExitCode {
    const GIUP: &str = "Cách dùng: dem <ngưỡng> | dem --help";
    let mut args = env::args_os().skip(1);
    match (args.next(), args.next()) {
        (Some(s), None) if s == "--help" => {
            match writeln!(io::stdout().lock(), "{GIUP}") {
                Ok(()) => ExitCode::SUCCESS,
                Err(e) => { eprintln!("{e}"); ExitCode::from(1) }
            }
        }
        (Some(s), None) => {
            let Some(nguong) = s.to_str().and_then(|t| t.parse::<i16>().ok()) else {
                eprintln!("{GIUP}");
                return ExitCode::from(2);
            };
            match chay(nguong) {
                Ok(()) => ExitCode::SUCCESS,
                Err(e) => { eprintln!("{e}"); ExitCode::from(1) }
            }
        }
        _ => {
            eprintln!("{GIUP}");
            ExitCode::from(2)
        }
    }
}
```

Chuỗi thông báo sử dụng có thêm mô tả `--help`; thông tin cốt lõi và kênh lỗi không đổi. Thử nhận `--help` mà không nhập stdin. Nếu lệnh vẫn đợi, hãy kiểm tra xem đã chạm `stdin().lock().lines()` trước khi tách nhánh trợ giúp chưa. Khi viết kiểm thử tích hợp, kiểm tra tất cả: mã, stdout và stderr. Một kiểm thử chỉ nhìn mã 0 không phát hiện được câu trợ giúp bị in nhầm kênh.

</details>

Đọc thêm: [args_os](https://doc.rust-lang.org/std/env/fn.args_os.html) và [ExitCode](https://doc.rust-lang.org/std/process/struct.ExitCode.html).
