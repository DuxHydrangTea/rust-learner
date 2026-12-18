---
title: "Không có dữ liệu cũng là một kết quả"
description: "Dùng Option, if let và let else để phân biệt chưa ghi nhận với số 0 hợp lệ."
chapter: 4
order: 3
---
Bạn và một người bạn cùng nhìn vào nhật ký ba ngày. Người thứ nhất tính trung bình **8,33 phút**. Người thứ hai tính **25 phút**. Ứng dụng lại hiện **12,5 phút**. Dữ liệu gốc chỉ có ba ô: một ngày chủ động nghỉ, một ngày quên nhập và một ngày học 25 phút. Ai tính sai?

Trước khi viết công thức, hãy viết đúng câu hỏi. Hôm nay ta muốn biết **số phút trung bình trên những ngày đã ghi nhận**, kể cả ngày xác nhận nghỉ. Chưa biết một số thì không được bí mật thay nó bằng 0.

## Hai khả năng, không cần số đặc biệt

Nếu dùng `[0, 0, 25]`, bạn đã mất dấu ngày nào quên nhập. Dùng −1 làm mã đặc biệt lại buộc mọi hàm đọc nhớ một ngoại lệ và không thể dùng kiểu số không dấu như `u32`. Rust có sẵn một `enum` để ghi lại sự khác biệt:

| Cách viết | Điều ta biết |
| --- | --- |
| `Some(0)` | Có bản ghi, người học đã xác nhận nghỉ. |
| `None` | Chưa có bản ghi. Không biết đã học hay nghỉ. |
| `Some(25)` | Có bản ghi 25 phút. |

`Option<u32>` nghĩa là nếu có giá trị thì phần bên trong là số `u32`. Cặp dấu `< >` chỉ ra kiểu của dữ liệu được mang theo. `Some` và `None` là tên hai biến thể, tương tự những trạng thái bạn vừa định nghĩa ở [bài enum](/bai/04-02-enum-va-match/). `None` không phải là số 0 viết dưới tên khác.

Trong chương trình dưới đây chỉ có ba ô, mà vòng lặp lại in bốn lần. Hãy ghi nhãn dự đoán cho các chỉ số 0, 1, 2, 3. Đặc biệt, chỉ số 1 và 3 có cho cùng một thông báo không? Thay `src/main.rs` trong dự án nháp rồi chạy `cargo run --quiet`.

```rust
fn mo_ta(ghi_nhan: Option<u32>) -> String {
    match ghi_nhan {
        None => String::from("Chưa ghi"),
        Some(0) => String::from("Ngày nghỉ"),
        Some(phut) => format!("Đã học {phut} phút"),
    }
}

fn in_ngay(tuan: &[Option<u32>], chi_so: usize) {
    let Some(muc) = tuan.get(chi_so) else {
        println!("Ngoài lịch");
        return;
    };
    println!("{}", mo_ta(*muc));
}

fn main() {
    let tuan = [Some(0), None, Some(25)];
    for i in 0..4 {
        in_ngay(&tuan, i);
    }
}
```

```text
Ngày nghỉ
Chưa ghi
Đã học 25 phút
Ngoài lịch
```

## Vì sao xuất hiện hai lớp Option?

Hãy hình dung một dãy hộc tủ. Người quản lý phải trả lời hai câu **theo thứ tự**: có hộc số này không? Nếu có, trong hộc có phiếu không? Một phiếu ghi số 0 vẫn là phiếu.

`tuan` là lát cắt chứa các phần tử `Option<u32>`. `get` không lấy quyền sở hữu một phần tử. Nó trả về tham chiếu đến phần tử nếu vị trí tồn tại, nên kiểu đầy đủ là `Option<&Option<u32>>`. Đọc từ ngoài vào:

```text
get(i)
├─ None                    không có hộc i
└─ Some(muc)               có hộc, muc là tham chiếu đến phần tử
   └─ xem giá trị *muc
      ├─ None              có hộc nhưng chưa nộp phiếu
      ├─ Some(0)           phiếu ghi ngày nghỉ
      └─ Some(n)           phiếu ghi n phút, n khác 0
```

Thử đặt `println!("{:?}", tuan.get(i));` trước lời gọi `in_ngay` trong vòng lặp. Dạng in chẩn đoán sẽ lần lượt là `Some(Some(0))`, `Some(None)`, `Some(Some(25))`, `None`. Bạn không thấy ký hiệu `&` trong kết quả in vì nó hiển thị giá trị được tham chiếu. Đừng suy ngược toàn bộ kiểu chỉ từ một dòng in.

Dòng `let Some(muc) = tuan.get(chi_so) else { ... };` làm hai việc. Nếu không khớp, nhánh `else` báo ngoài lịch rồi `return` khỏi **hàm in một ngày**. Nếu khớp, ta đi tiếp với `muc` đã có sẵn. Nhánh `else` phải rời luồng hiện tại, nếu chỉ in rồi tiếp tục thì lấy đâu ra `muc` cho dòng sau?

Trong `mo_ta(*muc)`, Rust có thể sao chép `Option<u32>` vì dữ liệu trong nó là kiểu `Copy`. Nếu mỗi phiếu là một `String`, đừng máy móc làm theo: khi đó nên để hàm nhận tham chiếu hoặc dùng `as_ref()` để xem phần bên trong mà không chuyển quyền sở hữu.

## Chỉ làm gì đó khi có dữ liệu

Trước khi tính trung bình, thử một mục tiêu nhỏ hơn: in những ngày đã có phiếu. Với từng phần tử, liệu điều kiện `if let Some(phut)` có bỏ qua số 0 không?

```rust
fn main() {
    let ngay = [Some(0_u32), None, Some(25)];
    for (i, muc) in ngay.iter().enumerate() {
        if let Some(phut) = muc {
            println!("Ngày {}: {phut}", i + 1);
        }
    }
}
```

```text
Ngày 1: 0
Ngày 3: 25
```

`iter()` đi qua từng phần tử bằng tham chiếu. `enumerate()` ghép số thứ tự bắt đầu từ 0 vào từng lần lấy phần tử. Ta cộng 1 khi hiển thị cho người đọc. Mẫu `Some(phut)` kiểm tra có dữ liệu hay không, không kiểm tra số bên trong có lớn hơn 0 hay không. Đó là lý do dòng đầu vẫn xuất hiện.

Ba cách viết đều có chỗ dùng: `match` khi muốn nói rõ từng kết quả, `if let` khi chỉ làm việc ở một nhánh, và `let ... else` khi cần rời hàm sớm để phần sau làm việc với dữ liệu đã có.

## Bài tập

Viết `trung_binh(ngay: &[Option<u32>]) -> Option<f64>`. Mẫu số là số ngày thực sự có phiếu. Thử bốn đầu vào: dãy đầu bài, hai ngày chưa ghi, một ngày đã xác nhận nghỉ và một lát rỗng. Không được chia cho 0 hay cho ra một con số có vẻ hợp lệ khi chưa có phiếu.

<details>
<summary>Gợi ý 1: ghi hai cột sau mỗi lượt</summary>

| Sau khi đọc | Tổng | Số ngày đã ghi |
| --- | ---: | ---: |
| `Some(0)` | 0 | 1 |
| `None` | 0 | 1 |
| `Some(25)` | 25 | 2 |

Chỉ nhìn tổng sẽ không phân biệt được dòng thứ nhất với lúc chưa đọc gì. Bạn cần bộ đếm riêng.

</details>

<details>
<summary>Gợi ý 2: chia rồi mới đổi kiểu thì sao?</summary>

`25 / 2` khi cả hai đều là số nguyên cho 12. Chuyển 12 sang số thực không khôi phục phần lẻ. Với dữ liệu ngắn trong bài, có thể cộng số phút bằng `f64::from` và đếm bằng `u32`.

</details>

<details>
<summary>Lời giải: ba phép chia, ba câu hỏi</summary>

```rust
fn trung_binh(ngay: &[Option<u32>]) -> Option<f64> {
    let mut tong = 0.0;
    let mut dem = 0_u32;
    for muc in ngay {
        if let Some(phut) = muc {
            tong += f64::from(*phut);
            dem += 1;
        }
    }
    if dem == 0 {
        None
    } else {
        Some(tong / f64::from(dem))
    }
}

fn main() {
    let lich = [Some(0), None, Some(25)];
    for mau in [&lich[..], &[None, None], &[Some(0)], &[]] {
        println!("{:?}", trung_binh(mau));
    }
    assert_eq!(trung_binh(&lich), Some(12.5));
    assert_eq!(trung_binh(&[None]), None);
    assert_eq!(trung_binh(&[Some(0)]), Some(0.0));
}
```

```text
Some(12.5)
None
Some(0.0)
None
```

Chia 25 cho 3 là tính trên toàn bộ lịch, ngầm coi ngày trống là 0. Chia cho 1 là chỉ xét ngày thực sự học trên 0 phút. Chia cho 2 mới khớp quy tắc đã đặt ra. Không ai làm sai phép chia; hai người đầu đã trả lời hai câu hỏi khác.

Với cuốn lịch ngắn, `u32` dư sức giữ số ngày. Kết quả 12,5 biểu diễn chính xác bằng số thực nhị phân. Nếu đổi 25 thành 26 và thêm một ngày ghi 0, trung bình sẽ là 26/3. Hãy chọn số chữ số thập phân khi **hiển thị**, đừng làm tròn từng ngày trước khi cộng.

</details>

Thử nêu một chỗ mà `unwrap_or(0)` vẫn hợp lý: nếu chỉ cần **tổng số phút đã ghi**, một ngày chưa có dữ liệu đóng góp 0 vào tổng. Nhưng ngay khi cần cả số ngày đã ghi, phép thay thế sớm đó làm mất thông tin.

Tra cứu [Option và các phương thức liên quan](https://doc.rust-lang.org/std/option/enum.Option.html).
