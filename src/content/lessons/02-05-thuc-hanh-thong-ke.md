---
title: "Thực hành: đồng hồ đo thời gian học"
description: "Ghép hàm, mảng và điều kiện để làm báo cáo tuần có kiểm tra tự động bằng assert_eq!."
chapter: 2
order: 5
---
Bạn muốn trả lời hai câu: tuần này học được bao nhiêu phút và có bao nhiêu ngày đạt mục tiêu? Làm một báo cáo nhỏ sẽ cho thấy lợi ích của việc tách xử lý dữ liệu khỏi hiển thị. Ta dùng đúng bảy số, mỗi số là số phút của một ngày từ thứ Hai đến Chủ nhật. Ngày nghỉ ghi 0.

## Vai người kiểm thử: bài toán nào là đủ cụ thể?

Một người bạn nhìn danh sách `[20, 0, 35, 25, 40, 15, 30]` rồi nói “tuần này học bốn buổi”. Người khác nói “học sáu buổi”. Cả hai có thể đúng theo cách gọi riêng: **bốn ngày đạt 25 phút**, nhưng sáu ngày có học. Đặt tên đầu ra cho đúng câu hỏi ngay trong lần thử đầu. Bài này in tổng phút và số ngày đạt mục tiêu, không tự hiểu “đạt” là “có học”.

Trước khi chạy, tách bảy ô ngày ra giấy và lập hai cột đếm. Người giữ cột tổng cộng mọi ô. Người giữ cột đạt chỉ tăng 1 khi ô từ 25 trở lên. Theo dấu giữa tuần:

| Đến hết ngày | Số phút vừa đọc | Tổng tích lũy | Số ngày đạt |
| --- | --- | --- | --- |
| 1 | 20 | 20 | 0 |
| 2 | 0 | 20 | 0 |
| 3 | 35 | 55 | 1 |
| 4 | 25 | 80 | 2 |

Điền tiếp ba lượt. Bảng tố cáo ngay nơi thuật toán lệch: nếu ngày 4 chưa tăng số đếm, dấu so sánh có thể sai; nếu tổng ngày 1 vẫn bằng 0, bạn có thể đã chỉ cộng ngày đạt.

## Chốt quy tắc trước

- Ngày bằng ngưỡng được tính là đạt.
- Không tự bỏ ngày nghỉ khỏi tổng số ngày trong tuần.
- Hàm tính toán trả về cặp kết quả, không tự in.
- Dữ liệu mẫu là số phút hợp lệ trong một ngày; bài này chưa đọc dữ liệu không đáng tin cậy từ người dùng.

Hãy cộng dãy `[20, 0, 35, 25, 40, 15, 30]`. Với ngưỡng 25, bốn ngày đạt là 35, 25, 40 và 30. Tổng cả tuần là 165 phút. Nếu bạn chỉ cộng bốn ngày đạt, kết quả sẽ sai yêu cầu.

## Bản chạy được

```rust
fn thong_ke(tuan: [u32; 7], muc_tieu: u32) -> (u32, u32) {
    let mut tong = 0;
    let mut dat = 0;
    for phut in tuan {
        tong += phut;
        if phut >= muc_tieu {
            dat += 1;
        }
    }
    (tong, dat)
}

fn main() {
    let tuan = [20, 0, 35, 25, 40, 15, 30];
    let (tong, dat) = thong_ke(tuan, 25);

    assert_eq!((tong, dat), (165, 4));
    assert_eq!(thong_ke([0; 7], 25), (0, 0));
    assert_eq!(thong_ke([25; 7], 25), (175, 7));

    println!("{} giờ {} phút", tong / 60, tong % 60);
    println!("Đạt mục tiêu: {dat}/7 ngày");
}
```

```text
2 giờ 45 phút
Đạt mục tiêu: 4/7 ngày
```

`[25; 7]` tạo bảy phần tử cùng bằng 25. Đừng nhầm cách ghi giá trị này với `[u32; 7]` ở phần khai báo kiểu. Chia hai số nguyên dương bằng `/` lấy phần nguyên; `%` lấy số dư. Kiểm lại: `2 × 60 + 45 = 165`.

## Tự tìm lỗi bằng ví dụ nhỏ

Tạm chuyển `tong += phut;` vào bên trong nhánh `if`, rồi chạy. Phép kiểm tra đầu tiên sẽ phát hiện tổng chỉ còn 130. Hai phép kiểm tra với tuần toàn 0 và tuần toàn 25 không thể tự phát hiện lỗi này: trong cả hai trường hợp, phần bị bỏ qua không đóng góp phút nào. Đưa phép cộng về đúng chỗ trước khi tiếp tục.

## Chọn phép thử nào bắt được lỗi nào?

Lần lượt thay **một chi tiết**, chạy, rồi khôi phục. Đặt tay lên bảng giấy và dự đoán phép thử đầu tiên bị hỏng trước khi đọc thông báo `assert_eq!`.

| Sửa lỗi có chủ ý | Kết quả sai của tuần mẫu | Vì sao đáng kiểm thử |
| --- | --- | --- |
| Đổi `>=` thành `>` | `(165, 3)` | Ngày đúng 25 bị bỏ |
| Chỉ tính tổng trong nhánh đạt | `(130, 4)` | Ngày 20 và 15 vẫn phải cộng |
| Đổi `dat += 1` thành `dat = 1` | `(165, 1)` | Có đạt một ngày không giống số ngày đạt |
| Khởi tạo `tong = 1` | `(166, 4)` | Ngày đầu chưa đọc mà đã có một phút |

Khi thấy thông báo ghi `left` và `right`, nhìn lại thứ tự biểu thức: mã đang viết `assert_eq!(giá_trị_thực, giá_trị_mong_đợi)`. Đừng sửa con số mong đợi cho hết báo lỗi nếu quy tắc chưa đổi. Ví dụ, đổi bản mong đợi thành 130 sẽ che vấn đề cộng tổng của tuần. Bảng giấy ở đầu bài là nguồn kết quả dự đoán độc lập với đoạn mã.

### Thử thách: tìm ngày học lâu nhất mà không bỏ ngày đầu

Giữ `thong_ke` và viết thêm một hàm trả **số thứ tự** ngày nhiều phút nhất. Nếu nhiều ngày bằng nhau, chọn ngày đầu trong số đó. Với tuần mẫu phải trả 5; với `[40, 0, 35, 25, 40, 15, 30]` trả 1; với `[0; 7]` trả 1 do hòa. Đừng bắt đầu số thứ tự ở 0 khi in kết quả.

<details>
<summary>Gợi ý 1: một biến nhớ chỉ số tốt nhất</summary>

Mảng có đúng bảy ngày, nên ngày đầu luôn tồn tại. Giả định đầu tiên `let mut nhat = 0;`. Đi từ chỉ số 1 đến 6 và cập nhật nếu ngày mới **nhiều hơn hẳn** ngày đang giữ. Dùng `>=` sẽ chọn ngày sau cùng khi hòa.

</details>

<details>
<summary>Gợi ý 2 và lời giải khóa biên</summary>

```rust
fn ngay_nhieu_nhat(tuan: [u32; 7]) -> usize {
    let mut nhat = 0;
    for i in 1..tuan.len() {
        if tuan[i] > tuan[nhat] {
            nhat = i;
        }
    }
    nhat + 1
}

fn main() {
    assert_eq!(ngay_nhieu_nhat([20, 0, 35, 25, 40, 15, 30]), 5);
    assert_eq!(ngay_nhieu_nhat([40, 0, 35, 25, 40, 15, 30]), 1);
    assert_eq!(ngay_nhieu_nhat([0; 7]), 1);
    println!("Đã kiểm tra ba tuần");
}
```

Kiểu trả về `usize` thích hợp cho số thứ tự bắt nguồn từ chỉ số mảng. Quy tắc “hòa thì lấy ngày đầu” là thỏa thuận của chức năng này, không phải luật chung. Nếu muốn tuần toàn 0 không có ngày nổi bật, ta cần mô tả trường hợp **không có kết quả** thay vì tùy ý trả 0. Chương 4 sẽ cho công cụ làm đúng điều đó.

</details>

## Nâng cấp

Người học đổi mục tiêu thành 30. Dự đoán cặp kết quả rồi thêm một `assert_eq!`. Nếu đặt mục tiêu bằng 0, ngày nghỉ có được tính không?

**Đối chiếu.** Ngưỡng 30 cho `(165, 3)`. Ngưỡng 0 cho `(165, 7)` vì mọi số ở đây đều không âm. Quy tắc đó có hợp lý hay không là quyết định của người thiết kế. Nếu muốn cấm mục tiêu bằng 0, ta cần cách biểu diễn đầu vào không hợp lệ, chủ đề của chương 4.

Lưu bản chạy được trước khi chuyển bài. Sang chương 3, ta sẽ hỏi vì sao cùng là số nguyên mà có lúc Rust cho phép sao chép, có lúc lại phải cân nhắc giới hạn và cách lưu trong bộ nhớ.
