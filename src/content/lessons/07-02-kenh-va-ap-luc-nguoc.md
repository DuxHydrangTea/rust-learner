---
title: "Kênh truyền: khi bên sản xuất nhanh hơn bên nhận"
description: "Truyền quyền sở hữu qua sync_channel, giới hạn hàng đợi và đóng kênh đúng lúc để không chờ mãi."
chapter: 7
order: 2
---

## Một máy đo gửi 100 mẫu trong khi bạn xử lý được 10

Nếu số mẫu đến mỗi giây luôn lớn hơn số xử lý được, hàng đợi cứ tăng. Sau một phút, chênh lệch lý thuyết đã là 5.400 mẫu. Tăng bộ nhớ chỉ giúp hoãn thời điểm quá tải. Bạn phải chọn: chặn nguồn phát, bỏ bớt mẫu theo quy tắc hay chuyển sang nơi lưu trữ khác.

Bài này chọn **áp lực ngược**: khi hàng đợi đầy, bên gửi phải chờ bên nhận lấy bớt dữ liệu. Ta dùng kênh có nhiều đầu gửi nhưng một đầu nhận.

## Thí nghiệm: biết chắc hàng đợi đầy mà không cần canh thời gian

Hãy cho máy đo gửi hai mẫu liên tiếp khi chưa ai đọc. Với một chỗ trống trong hàng đợi, giá trị thứ hai sẽ đi đâu? Nếu nguồn phát là phần cứng không thể dừng, ta cần biết *ngay* để chọn phương án xử lý, thay vì nằm chờ vô hạn.

Lưu đoạn này vào `src/main.rs`, đoán thứ tự hai nhiệt độ in ra rồi chạy `cargo run --quiet`. Không có luồng nền, nên thí nghiệm không phụ thuộc vào tốc độ máy.

```rust
use std::sync::mpsc::{sync_channel, TrySendError};

fn main() {
    let (gui, nhan) = sync_channel(1);
    gui.try_send(21).unwrap();
    let cho_gui = match gui.try_send(29) {
        Err(TrySendError::Full(mau)) => mau,
        khac => panic!("Chờ lỗi Full, nhận {khac:?}"),
    };
    println!("Đã nhận: {}", nhan.recv().unwrap());
    gui.try_send(cho_gui).unwrap();
    drop(gui);
    println!("Gửi lại: {}", nhan.recv().unwrap());
    assert!(nhan.recv().is_err());
}
```

| Thao tác | Ngăn đệm sau đó | Ai giữ mẫu 29? |
| --- | --- | --- |
| Gửi 21 | 21 | Chưa tạo |
| Thử gửi 29 | 21 | Bên gửi, trong lỗi `Full` |
| Nhận lần đầu | Rỗng | Biến `cho_gui` |
| Thử gửi lại | 29 | Kênh |
| Hủy đầu gửi | 29 | Kênh |
| Nhận lần hai | Rỗng | Bên nhận |

Hai dòng cần thấy là `Đã nhận: 21` và `Gửi lại: 29`. Lần nhận cuối trả lỗi thay vì chờ. Đóng kênh không xóa các mẫu đã nằm trong đệm. Cũng đừng suy ngược từ đó rằng `send` thành công nghĩa là người nhận đã ghi mẫu xuống đĩa. Nếu cần biên nhận, phải có tín hiệu xác nhận *sau khi ghi*.

Thử thay `drop(gui);` bằng cách giữ cả hai đầu đến hết hàm. Đừng chạy nguyên dòng `recv` cuối đang chờ: đổi nó thành `println!("{:?}", nhan.try_recv());` trước. Kết quả lúc này là `Err(Empty)`: chưa có mẫu, nhưng vẫn còn khả năng sẽ có người gửi. Khác biệt giữa rỗng và đóng là đầu mối gỡ lỗi ở ví dụ tiếp theo.

## Thử với đúng một vị trí đệm

```rust
use std::{sync::mpsc::sync_channel, thread};

fn main() {
    let (gui, nhan) = sync_channel::<(usize, String)>(1);
    thread::scope(|s| {
        for (i, ten) in ["Đông", "Tây", "Nam"].into_iter().enumerate() {
            let cong = gui.clone();
            s.spawn(move || {
                let nhan_tram = format!("Trạm {ten}");
                cong.send((i, nhan_tram)).expect("đầu nhận đã đóng");
            });
        }
        drop(gui);
        let mut ket_qua: Vec<_> = nhan.into_iter().collect();
        ket_qua.sort_by_key(|(i, _)| *i);
        for (_, ten) in ket_qua {
            println!("{ten}");
        }
    });
}
```

```text
Trạm Đông
Trạm Tây
Trạm Nam
```

`gui.clone()` tạo thêm tay cầm gửi vào **cùng** kênh, không tạo hàng đợi riêng. `send` lấy quyền sở hữu tuple chứa `String`. Khi gửi thành công, luồng gửi không tiếp tục dùng biến `nhan_tram`. Đầu nhận lấy lại quyền sở hữu. Nếu đầu nhận đã biến mất, lỗi gửi có thể trả lại thông điệp chưa chuyển được.

## Hai điểm dễ làm chương trình treo

**Quên đầu gửi ban đầu.** Vòng lặp nhận kết thúc khi đã lấy hết thông điệp và không còn bất kỳ đầu gửi nào. Bản sao trong từng luồng được hủy khi luồng kết thúc. Biến `gui` ở luồng chính vẫn còn nếu không `drop`. Khi ấy bên nhận có thể đợi mãi một thông điệp không bao giờ đến.

**Đợi luồng gửi xong trước khi nhận.** Nếu luồng chính gọi `join` tất cả trước khi đọc, hàng đợi một chỗ có thể đã đầy. Luồng gửi thứ hai chờ chỗ trống; luồng chính chờ chính luồng đó kết thúc. Trong ví dụ, việc nhận diễn ra ngay bên trong phạm vi, trước khi nó chờ toàn bộ luồng.

## Giới hạn của giới hạn

Dung lượng 1 chỉ giới hạn số thông điệp đang chờ trong kênh. Nó không giới hạn độ dài từng chuỗi, dữ liệu các luồng đang giữ hay bộ `Vec` được `collect` phía sau. Ở đây chỉ có ba trạm và ta muốn sắp xếp để đầu ra ổn định. Với luồng dữ liệu bất tận, xử lý từng thông điệp rồi bỏ thay vì gom tất cả.

## Bài tập: thử kênh không có chỗ tạm

Chạy lại **ví dụ ba trạm** với dung lượng 0. Gạch bỏ dòng sắp xếp trong lần chạy thứ hai. Bạn có thể cam kết nhận đủ ba tên nếu không có luồng nào lỗi không? Có thể cam kết trạm Đông đến trước không? Giờ so với thí nghiệm một luồng `try_send` ở đầu bài. Vì sao đặt dung lượng 0 ở đó lại cho kết quả khác?

<details>
<summary>Gợi ý 1: đừng đếm các chỗ đệm, hãy đếm những người đang đợi</summary>

Kênh dung lượng 0 cần người nhận đang sẵn sàng để bàn giao. Trong thí nghiệm thứ nhất, ai có thể gọi `recv` cùng lúc với `try_send`?

</details>

<details>
<summary>Gợi ý 2: tách điều phải đúng khỏi thứ tự tình cờ</summary>

Đừng kiểm tra một chuỗi in cố định sau khi bỏ sắp xếp. Trước khi sắp xếp, kiểm tra số lượng; sau khi sắp xếp, kiểm tra tập chỉ số. Đừng viết kiểm thử buộc thứ tự *phải khác nhau* qua hai lần chạy.

</details>

<details>
<summary>Đối chiếu: ba trạm vẫn hoạt động, chương trình một luồng thì không</summary>

Trong ví dụ ba trạm, mỗi luồng gửi có thể chờ đến lúc vòng nhận đón nó. Dung lượng 0 không tự bỏ thông điệp. Hãy đặt `assert_eq!(ket_qua.len(), 3);` trước khi sắp xếp, rồi thêm `assert_eq!(ket_qua.iter().map(|p| p.0).collect::<Vec<_>>(), vec![0, 1, 2]);` sau khi sắp xếp. Mọi lần chạy đều cần qua hai kiểm tra, nhưng lịch chạy không cam kết trạm nào gửi trước.

Ở ví dụ một luồng, `gui.try_send(21)` lập tức trả `Err(Full(21))` vì không có người nhận đang chờ. Đổi thành `send` đồng bộ tại đây sẽ làm chính luồng cần gọi `recv` dừng lại. Muốn dùng cách chuyển tay trực tiếp, phải chuyển một đầu sang luồng khác hoặc thiết kế lại cách giao tiếp.

</details>

**Trở lại trạm thật:** nếu tốc độ chênh 90 mẫu mỗi giây, một hàng đợi 900 chỗ chỉ hấp thụ được khoảng 10 giây chênh lệch liên tục, giả sử tốc độ đều và ban đầu rỗng. Câu hỏi cần hỏi chủ trạm là “được phép mất mẫu nào, và ai sẽ biết đã mất?”, chứ không chỉ “RAM còn bao nhiêu?”.

Đọc thêm: [sync_channel trong thư viện chuẩn](https://doc.rust-lang.org/std/sync/mpsc/fn.sync_channel.html).
