---
title: "Chia công việc cho các luồng mà không sao chép dữ liệu"
description: "Phân biệt đồng thời với song song, dùng thread::scope để hai luồng đọc chung một lát cắt an toàn."
chapter: 7
order: 1
---

Một trạm vừa gửi năm số đo. Chương trình cũ đọc từng số rồi cộng dồn. Bạn tách dữ liệu làm đôi, giao hai luồng tính riêng. Trước khi bấm chạy, đồng nghiệp hỏi: **“Nếu nửa sau xong trước thì sao? Máy có phải chép cả tệp cho mỗi luồng không?”**

Trong 5 phút đầu, thử vẽ hai đoạn của dãy `[2, 4, 8, -1, 7]`. Không yêu cầu chúng dài bằng nhau. Điều kiện nào đủ để chẳng mất số `8` ở giữa, cũng không cộng nó hai lần? Giữ hình vẽ cạnh bàn phím để so với chương trình.

## Hai việc cùng tiến triển có cần hai lõi?

Khi nghe nhạc và gõ văn bản, bạn thấy hai chương trình cùng làm việc. Một lõi CPU cũng có thể tạo cảm giác ấy bằng cách chuyển qua lại giữa các luồng có thể chạy. **Đồng thời** nói về nhiều công việc cùng tiến triển trong một khoảng thời gian. **Song song** đòi hỏi các phần công việc thực sự được thực hiện tại cùng một thời điểm.

Ta thử chia một dãy thành hai phần, cho mỗi luồng tính một tổng riêng rồi ghép kết quả. Đích đến là hiểu vì sao có thể mượn dữ liệu gốc mà không dùng `clone` hay khóa, chưa phải chứng minh chương trình nhanh hơn.

## Hai lát cắt, hai tổng riêng

Trong dự án Cargo nháp, thay `src/main.rs` bằng mã sau rồi chạy `cargo run --quiet`. Hãy dự đoán hai dòng đầu ra trước khi xem đáp án. Đặc biệt, nếu một hàm đã giao dữ liệu cho hai luồng, dòng `mau.len()` ở hàm `main` có hợp lệ không?

```rust
use std::thread;

fn tong(mau: &[i16]) -> i64 {
    mau.iter().map(|&x| i64::from(x)).sum()
}

fn tong_hai_nua(mau: &[i16]) -> i64 {
    let (trai, phai) = mau.split_at(mau.len() / 2);
    thread::scope(|s| {
        let a = s.spawn(|| tong(trai));
        let b = s.spawn(|| tong(phai));
        a.join().expect("luồng trái lỗi") + b.join().expect("luồng phải lỗi")
    })
}

fn main() {
    let mau = vec![2, 4, 8, -1, 7];
    println!("Tổng: {}", tong_hai_nua(&mau));
    println!("Còn {} mẫu", mau.len());
    assert_eq!(tong_hai_nua(&[]), 0);
}
```

```text
Tổng: 20
Còn 5 mẫu
```

Độ dài 5 chia nguyên cho 2 cho ta vị trí 2. Nửa trái chứa `[2, 4]`, nửa phải chứa `[8, -1, 7]`. Dù nửa nào hoàn thành trước, hai tổng được ghép ở vị trí xác định. Dữ liệu ví dụ đủ nhỏ để tổng vừa `i64`; với kho dữ liệu rất lớn cần xác định chính sách tràn.

## Vì sao mượn được qua luồng?

Một luồng thường có ngăn xếp riêng, nhưng các luồng trong cùng tiến trình dùng chung không gian địa chỉ. Dữ liệu của `Vec` không phải tự nhân đôi khi luồng mới ra đời. Tuy vậy, nếu luồng còn đọc sau khi chủ sở hữu giải phóng vùng nhớ thì nguy hiểm.

`thread::scope` bảo đảm các luồng thuộc phạm vi đã kết thúc trước khi phạm vi trả về. Vì vậy chúng có thể mượn dữ liệu còn sống bên ngoài. `join` cho ta kết quả hoặc thông tin luồng hoảng loạn. Ở ví dụ nhỏ, `expect` cho dừng cả chương trình khi có sự cố; công cụ thực tế có thể báo lỗi về bên gọi.

Với `thread::spawn` không giới hạn theo phạm vi, closure phải thỏa `'static` vì luồng có thể sống lâu hơn hàm tạo nó. Viết `move` để đưa một tham chiếu ngắn hạn vào closure không biến dữ liệu phía sau thành dữ liệu tĩnh.

## Kính lúp: vẽ vùng nhớ mà mỗi luồng nhìn thấy

Một lát cắt có thể được hình dung như một cặp “bắt đầu từ đâu, đọc mấy phần tử”. Hai vạch ở hình sau là **ranh giới giữa các phần tử**. Vị trí cắt 2 chính là đầu phần tử thứ ba, không phải cuối phần tử thứ ba.

```text
Chỉ số          0     1      2     3     4
Vùng dữ liệu  [ 2  |  4  ][  8  | -1  |  7  ]
                ↑            ↑
trai           đầu, dài 2    │
phai                         đầu + 2 phần tử, dài 3
```

Hãy lấy bút đánh dấu chủ sở hữu. Từ đầu đến cuối vẫn là `mau` trong `main`. `&mau` được chuyển thành tham chiếu lát cắt nhờ quy tắc ép kiểu tham chiếu của Rust. Hai luồng chỉ cần hai lát cắt, không cần thêm một bản `Vec`. Địa chỉ trong sơ đồ là mô hình logic, không phải nhật ký truy cập RAM. Dữ liệu có thể đang nằm trong bộ nhớ đệm của CPU.

Có một điều dễ gây ngộ nhận: hai nửa không giao nhau **không phải** điều kiện bắt buộc để nhiều luồng cùng đọc kiểu `i16`. Nếu cả hai đều đọc cả dãy, dữ liệu vẫn an toàn, nhưng tổng báo cáo sẽ thành 40. Ở đây ta cần hai phạm vi không giao nhau để đáp ứng bài toán đếm mỗi mẫu đúng một lần. Nếu đổi yêu cầu thành mỗi bên sửa phần mình, cần lát cắt khả biến và một cách chứng minh không chồng lấn, chẳng hạn `split_at_mut`.

| Thời điểm có thể xảy ra | Luồng chính | Luồng trái | Luồng phải |
| --- | --- | --- | --- |
| 1 | Tạo cả hai công việc | Chưa được chạy | Đọc 8, −1, 7 |
| 2 | Đợi `a.join()` | Đọc 2, 4 | Đã trả về 14 |
| 3 | Nhận 6, sau đó nhận 14 | Đã kết thúc | Đã kết thúc |
| 4 | Trả tổng 20 | | |

`join` theo thứ tự trái rồi phải không ép luồng trái *chạy* trước. Nhưng nếu chuyển lệnh `a.join()` lên trước cả `s.spawn` thứ hai, công việc mới chỉ được giao sau khi công việc cũ kết thúc. Chương trình vẫn cho 20. Đó là lý do kiểm thử giá trị trả về không đủ chứng minh hai luồng đã chạy song song.

## Có đáng chia đôi không?

Khởi tạo luồng, lập lịch và chờ kết quả đều có chi phí. Với năm số, một vòng lặp tuần tự thường hợp lý hơn. Đo với nhiều kích thước trong bản release và tách thời gian tạo luồng khỏi thời gian tính nếu muốn quyết định dùng nhóm luồng tái sử dụng.

## Thử đổi phép toán: một số 0 sai rất khó nhìn thấy

Đổi công việc từ tính tổng sang tìm nhiệt độ lớn nhất. Cứ coi nửa rỗng là 0 có được không? Ghi thử đáp án cho `[]`, `[9]`, `[-9]`, `[-8, -3, -7]`. Sau đó viết chương trình để lần lượt thu được `None`, `Some(9)`, `Some(-9)` và `Some(-3)`. Đừng loại bỏ ca rỗng chỉ để làm vừa chữ ký hàm.

<details>
<summary>Gợi ý 1: thử trường hợp dễ đánh lừa</summary>

Với đúng một số −9, phép chia nguyên cho hai cho 0. Nửa trái rỗng, bên phải có −9. Lấy số lớn hơn giữa 0 và −9 sẽ tạo ra một nhiệt độ không hề được đo.

</details>

<details>
<summary>Gợi ý 2: quyết định xem có giá trị trước khi so sánh</summary>

`iter().copied().max()` đã trả về `Option<i16>`. Ghép hai kết quả thành một mảng hai phần tử, rồi dùng `flatten` để bỏ các `None`. Nếu cả hai đều rỗng thì sao?

</details>

<details>
<summary>Lời giải chạy độc lập và cách tự chấm</summary>

```rust
use std::thread;

fn lon_nhat(mau: &[i16]) -> Option<i16> {
    let (trai, phai) = mau.split_at(mau.len() / 2);
    thread::scope(|s| {
        let a = s.spawn(|| trai.iter().copied().max());
        let b = s.spawn(|| phai.iter().copied().max());
        [a.join().unwrap(), b.join().unwrap()]
            .into_iter().flatten().max()
    })
}

fn main() {
    let ca: &[&[i16]] = &[&[], &[9], &[-9], &[-8, -3, -7]];
    for mau in ca {
        let kq = lon_nhat(mau);
        assert_eq!(kq, mau.iter().copied().max());
        println!("{kq:?}");
    }
}
```

Phép tính tuần tự trong `assert_eq!` là một cách đối chiếu đơn giản. Nếu đổi vị trí cắt từ giữa thành 0 hoặc độ dài cả dãy, cả bốn kiểm tra vẫn phải qua. Việc phân công trở nên mất cân đối, nhưng đáp án không được đổi.

</details>

Đọc thêm: [Scoped threads](https://doc.rust-lang.org/std/thread/fn.scope.html).
