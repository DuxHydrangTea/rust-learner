---
title: "Đồ án cuối: công cụ kiểm tra nhật ký nhiệt độ"
description: "Ghép đọc luồng, giới hạn kích thước dòng, thống kê và kiểm thử thành một CLI có kết quả kiểm chứng được."
chapter: 8
order: 5
---

Lúc 7 giờ sáng, trạm gửi báo cáo “đỉnh nhiệt độ ban đêm là 0 °C”. Bạn nhìn vào đúng hai số đo: −9 và −2. Chiều cùng ngày, một tệp hỏng chỉ có **một dòng rất dài** làm chương trình cũ dùng hết bộ nhớ. Hai lỗi này có liên quan gì nhau? Cả hai đều xuất phát từ một giả định chưa được kiểm tra: “cực đại bắt đầu ở 0” và “một dòng luôn đủ nhỏ”.

Trong đồ án này, bạn đóng vai người nhận bàn giao. Trước khi đọc mã mẫu, hãy thử làm theo ba chặng: 5 phút viết các trường hợp kiểm tra, 10 phút ghép thuật toán theo sơ đồ, rồi 10 phút thử lệnh bằng stdin thật. Nếu đã làm bản riêng từ chương 6, giữ nguyên bản đó để so kết quả; tạo thư mục nháp mới cho bản tham khảo.

## Hợp đồng bàn giao

Bạn nhận tệp do trạm gửi về. Mỗi dòng là một số nguyên nhiệt độ °C từ −50 đến 80. Hãy tạo lệnh `so-do` đọc stdin, báo số mẫu, tổng và giá trị lớn nhất. Chương trình phải làm việc với tệp lớn mà không gom tất cả mẫu vào RAM.

Trước khi viết mã, chốt năm điều để có thể đánh giá một bản triển khai:

1. Mỗi dòng chiếm tối đa **64 byte, tính cả ký tự kết thúc dòng nếu có**. Đọc được LF, CRLF và dòng cuối không có LF.
2. Dòng trống, chuỗi UTF-8 lỗi, không phải số, vượt ngưỡng hoặc dài quá giới hạn đều làm dừng xử lý, báo đúng dòng.
3. Không nhầm tệp rỗng với tổng bằng 0. Dãy toàn số âm phải cho cực đại âm.
4. Không in báo cáo thành công trước khi xác nhận toàn bộ dữ liệu. Lỗi đi ra stderr với mã thoát khác 0.
5. Bộ tính toán phải thử được bằng dữ liệu trong bộ nhớ, không cần tạo hàng loạt tệp.

## Chặng 1: dữ liệu nào khiến bản cũ lộ lỗi?

Tự điền hai cột: báo cáo hợp lệ trên stdout, hay lỗi trên stderr? Với lỗi, ghi số dòng đầu tiên không hợp lệ. Ở bảng này, `\n` là một byte xuống dòng, `\r\n` là hai byte. Hàm chấp nhận khoảng trắng ở hai đầu số bằng `trim()` **sau khi** kiểm tra độ dài nguyên gốc.

| Dữ liệu | Điều cần phân biệt |
| --- | --- |
| `-9\r\n-2` | Cực đại âm, dòng cuối không có LF |
| `-3\n3\n` | Có dữ liệu dù tổng bằng 0 |
| Không có byte nào | Khác một dòng trắng |
| `19\n81\n0\n` | Có được in kết quả tạm cho 19 không? |
| 63 khoảng trắng, số 7, không LF | Vừa vặn hay quá dài? |
| Cũng dòng ấy, thêm LF ở cuối | Chỉ thêm một byte, có đổi kết quả không? |

<details>
<summary>Đáp án để đối chiếu trước khi viết hàm</summary>

Hai dòng đầu lần lượt cho `n=2 sum=-11 max=-2` và `n=2 sum=0 max=3`. Đầu vào rỗng báo `Không có mẫu`. Dãy có 81 báo `Dòng 2: ngoài ngưỡng` và không có báo cáo tạm. Dòng 63 khoảng trắng cộng một chữ số dài đúng 64 byte, được nhận với giá trị 7. Thêm LF thành 65 byte, bị từ chối ở dòng 1.

</details>

## Chặng 2: chỉ giữ những gì cần cho bước kế

Giả sử chương trình nhận `19\n-3\n25\n`. Theo dõi biến cực đại bằng `Option`: chưa có số nào là `None`, không phải `Some(0)`. So sánh hàng cuối với ca toàn số âm trên để thấy vì sao không khởi tạo bằng 0.

| Vừa đọc | `dem` | `tong` | `max` |
| --- | --- | --- | --- |
| Chưa có gì | 0 | 0 | `None` |
| 19 | 1 | 19 | `Some(19)` |
| −3 | 2 | 16 | `Some(19)` |
| 25 | 3 | 41 | `Some(25)` |
| Hết dữ liệu | 3 | 41 | `Some(25)` |

Với mỗi mẫu đã nhận, ba biến phải mô tả cùng một phần đầu của tệp. Đừng tăng biến đếm trước khi biết mình đọc được một dòng hợp lệ. Một thói quen hữu ích: viết các nhánh dừng trước, đặt phần cập nhật sau mọi kiểm tra.

```text
đọc tối đa 65 byte hoặc tới LF
  ├─ 0 byte           → hết đầu vào, thử tạo báo cáo
  ├─ hơn 64 byte      → lỗi, dừng
  └─ 1..64 byte       → UTF-8 → trim → i16 → kiểm tra ngưỡng
                         ├─ lỗi: báo dòng, dừng
                         └─ hợp lệ: cập nhật rồi lặp
```

Nếu bạn chưa có dự án nháp, dùng `cargo new --edition 2024 so-do` và `cd so-do` trong một thư mục chưa có dự án tên đó. Đặt bộ kiểm tra ngay cạnh hàm tính toán. Đừng thêm thư viện ngoài: ta muốn chạy được cả khi không có mạng.

## Bản tham khảo chạy độc lập

Tạo một dự án Cargo mới, dùng edition 2024 và đặt đoạn sau vào `src/main.rs`. Thử tự viết hàm `thong_ke` theo hợp đồng trước khi đối chiếu.

```rust
use std::io::{self, BufRead, Read, Write};
use std::process::ExitCode;

const GIOI_HAN: u64 = 64;

#[derive(Debug, PartialEq)]
struct BaoCao { dem: u64, tong: i64, max: i16 }

fn thong_ke(mut nguon: impl BufRead) -> Result<BaoCao, String> {
    let mut buf = Vec::new();
    let mut dem = 0_u64;
    let mut tong = 0_i64;
    let mut max: Option<i16> = None;
    loop {
        buf.clear();
        let dong = dem.checked_add(1).ok_or("Quá nhiều dòng")?;
        let n = nguon.by_ref().take(GIOI_HAN + 1)
            .read_until(b'\n', &mut buf)
            .map_err(|e| format!("Dòng {dong}: {e}"))?;
        if n == 0 { break; }
        if n > GIOI_HAN as usize {
            return Err(format!("Dòng {dong}: quá dài"));
        }
        let s = std::str::from_utf8(&buf)
            .map_err(|_| format!("Dòng {dong}: lỗi UTF-8"))?;
        let x = s.trim().parse::<i16>()
            .map_err(|_| format!("Dòng {dong}: không phải số i16"))?;
        if !(-50..=80).contains(&x) {
            return Err(format!("Dòng {dong}: ngoài ngưỡng"));
        }
        tong = tong.checked_add(i64::from(x)).ok_or("Tràn tổng")?;
        max = Some(max.map_or(x, |cu| cu.max(x)));
        dem = dong;
    }
    Ok(BaoCao { dem, tong, max: max.ok_or("Không có mẫu")? })
}

fn main() -> ExitCode {
    let kq = thong_ke(io::stdin().lock()).and_then(|b| {
        writeln!(io::stdout().lock(), "n={} sum={} max={}", b.dem, b.tong, b.max)
            .map_err(|e| e.to_string())
    });
    match kq {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => { eprintln!("{e}"); ExitCode::FAILURE }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn am_va_khong_co_lf_cuoi() {
        let kq = thong_ke(&b"-9\r\n-2"[..]).unwrap();
        assert_eq!(kq, BaoCao { dem: 2, tong: -11, max: -2 });
    }

    #[test]
    fn rong_khac_tong_khong() {
        assert_eq!(thong_ke(&b""[..]).unwrap_err(), "Không có mẫu");
        assert_eq!(thong_ke(&b"-3\n3"[..]).unwrap().tong, 0);
    }

    #[test]
    fn dung_so_dong() {
        for s in ["1\n \n", "1\n81", "1\n?", "1\n-51"] {
            assert!(thong_ke(s.as_bytes()).unwrap_err().contains("Dòng 2:"));
        }
        assert!(thong_ke(&[0xff_u8][..]).unwrap_err().contains("UTF-8"));
    }

    #[test]
    fn bien_do_dai() {
        let vua = format!("{}7\n", " ".repeat(62));
        let dai = format!("{}7\n", " ".repeat(63));
        assert_eq!(thong_ke(vua.as_bytes()).unwrap().max, 7);
        assert!(thong_ke(dai.as_bytes()).unwrap_err().contains("quá dài"));
    }
}
```

## Vì sao cần đọc thêm đúng một byte?

Nếu chỉ lấy 64 byte, khi thấy 64 byte không có LF, ta chưa biết đây là dòng cuối kết thúc đúng giới hạn hay mới là phần đầu của một dòng dài. Lấy tối đa 65 byte giúp phân biệt hai tình huống **trước khi** cấp phát bộ nhớ theo độ dài thật của một dòng bất kỳ. `read_until` vẫn dừng sớm khi gặp LF. Dòng dài bị từ chối ngay; phiên bản này không cố khôi phục và đọc tiếp phần còn lại.

`by_ref` mượn nguồn cho một lần đọc để `take` không lấy mất quyền sở hữu của nó. `buf.clear()` đưa độ dài về 0 nhưng giữ lại dung lượng phục vụ vòng sau. Số dòng ở đây tính từ số mẫu đã nhận cộng một, vì hợp đồng không bỏ qua bất kỳ dòng nào. Nếu sau này cho phép bỏ chú thích hoặc dòng rỗng, phải dùng bộ đếm dòng riêng.

## Chạy như người dùng

Trong shell Unix, chạy:

```sh
cargo test
printf '19\n-3\n25\n' | cargo run --quiet
printf '19\n99\n' | cargo run --quiet
echo $?
```

Mong đợi **4 kiểm thử đạt**. Lệnh với ba mẫu in `n=3 sum=41 max=25`. Lệnh sau chỉ báo `Dòng 2: ngoài ngưỡng` ở stderr, mã thoát là 1. Kiểm tra thêm bằng một tệp thực qua `cargo run --quiet < mau.txt`.

## Chặng 3: kiểm tra điều mà unit test không nhìn thấy

`thong_ke` đúng chưa chứng minh `main` gửi lỗi ra đúng nơi. Chạy ba lệnh sau từ ngay dự án Unix vừa tạo. Đoạn này dùng Bash và không ghi đè tệp đầu vào. Nếu đang bật `set -e`, dùng một phiên Bash tương tác bình thường để quan sát mã thoát khác 0.

```bash
cargo build --quiet
bao_cao=$(printf '19\n81\n0\n' | ./target/debug/so-do)
ma=$?
printf 'stdout=<%s> ma=%s\n' "$bao_cao" "$ma"
```

Bạn sẽ thấy lỗi `Dòng 2: ngoài ngưỡng` đi thẳng tới terminal. Biến `bao_cao` chỉ lấy stdout, vì thế dòng cuối phải là `stdout=<> ma=1`. Lưu mã thoát ngay sau lần chạy: thực hiện một lệnh `echo` trước khi đọc `$?` sẽ làm mất dấu vết của lệnh cần kiểm tra. Phép thay thế lệnh của Bash bỏ các ký tự xuống dòng cuối, nên thử nghiệm này không phân biệt được stdout thật sự rỗng với chỉ có LF. Muốn chứng minh đúng từng byte, dùng `Command::output` và kiểm tra `output.stdout.is_empty()`.

Để tạo đúng 64 rồi 65 byte, thay vì đếm dấu cách bằng mắt:

```bash
printf '%64d' 7 | ./target/debug/so-do
printf '%64d\n' 7 | ./target/debug/so-do
```

Lần đầu nhận `n=1 sum=7 max=7`; lần sau `Dòng 1: quá dài`. Bộ đệm đọc bên dưới có thể lấy sẵn nhiều byte, nhưng `buf` của vòng xử lý không phình theo một dòng hàng triệu byte. Đừng nhầm giới hạn độ dài đọc ở đây với lời hứa rằng toàn bộ tiến trình chỉ cần 65 byte RAM.

## Bài nâng cấp có tiêu chí tự chấm

Thêm trường trung bình với hai chữ số thập phân. Dùng chính bộ dữ liệu ba mẫu trên để kiểm tra `13.67`. Sau đó thêm một ca trung bình âm và bảo đảm tệp rỗng vẫn báo lỗi thay vì chia cho 0.

<details>
<summary>Gợi ý 1: đừng làm mất phần lẻ trước khi định dạng</summary>

`41 / 3` khi cả hai đều là số nguyên đã cho 13. Ép kết quả ấy sang `f64` không lấy lại phần mất đi. Hãy chuyển hai toán hạng trước phép chia. `BaoCao` chỉ được tạo sau khi đã có ít nhất một số; đó là lý do mẫu số khác 0.

</details>

<details>
<summary>Lời giải: chỉ thay phần xuất báo cáo, rồi kiểm tra bằng ba lệnh</summary>

Thay biểu thức `writeln!` và dòng `.map_err` trong closure `and_then` bằng:

```rust
let tb = b.tong as f64 / b.dem as f64;
writeln!(io::stdout().lock(), "n={} sum={} max={} avg={tb:.2}",
    b.dem, b.tong, b.max)
    .map_err(|e| e.to_string())
```

Chạy:

```bash
printf '19\n-3\n25\n' | cargo run --quiet
printf '%s\n' -9 -2 | cargo run --quiet
printf '' | cargo run --quiet
```

Hai dòng đầu phải cho `n=3 sum=41 max=25 avg=13.67` và `n=2 sum=-11 max=-2 avg=-5.50`. Lệnh cuối vẫn báo `Không có mẫu`. Với số liệu vượt độ chính xác nguyên của `f64`, cần xác định quy tắc làm tròn phù hợp thay vì coi hai chữ số hiển thị là lời hứa chính xác tuyệt đối.

</details>

**Trước khi khép đồ án**, thử trả lời: nếu ngày mai trạm cho phép dòng chú thích bắt đầu bằng `#`, biến nào không còn đủ để chỉ số dòng lỗi? Hãy viết ca `19\n# đêm\n99\n` trước khi sửa. Khi đã cho phép chú thích, lỗi phải ở dòng 3 dù chỉ có một mẫu hợp lệ. Bạn đã có một cách phát triển công cụ: thay đổi hợp đồng bằng một ví dụ, kiểm tra điểm vỡ, rồi mới sửa mã.

Đọc thêm: [Read::take](https://doc.rust-lang.org/std/io/trait.Read.html#method.take), [BufRead::read_until](https://doc.rust-lang.org/std/io/trait.BufRead.html#method.read_until) và [kiểm thử CLI bằng Command](https://doc.rust-lang.org/std/process/struct.Command.html).
