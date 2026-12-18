---
title: "Iterator: lọc dữ liệu mà không nuốt lỗi"
description: "So sánh vòng lặp, chuỗi biến đổi lười và cách dừng đúng tại dòng đầu tiên bị hỏng."
chapter: 5
order: 5
---

## Câu hỏi trước khi lọc

Bạn nhận ba dòng `20`, `hỏng`, `34`. Với bảng xem nhanh, có thể chấp nhận chỉ hiện các số đọc được. Với báo cáo cần độ tin cậy, bỏ im lặng dòng thứ hai làm người đọc hiểu sai chất lượng dữ liệu. Hai việc có thể dùng cùng một bộ phân tích nhưng cần hai chính sách khác nhau.

Sau bài này, bạn sẽ biết khi nào một chuỗi iterator thực sự chạy và chọn giữa giữ lỗi, bỏ lỗi có chủ đích hoặc dừng ngay.

## Hai báo cáo từ cùng nguồn

**Dự đoán trước.** Với mỗi báo cáo, kẻ ba ô tương ứng với ba dòng. Đánh dấu ô nào được thử phân tích và ô nào không. Bạn có nghĩ `collect` sẽ đọc hết ba dòng rồi mới chọn lỗi không?

```rust
fn doc_chat(van_ban: &str) -> Result<Vec<i16>, usize> {
    van_ban.lines()
        .enumerate()
        .map(|(i, dong)| dong.trim().parse::<i16>().map_err(|_| i + 1))
        .collect()
}

fn main() {
    let du_lieu = "20\nhỏng\n34\n";
    let xem_nhanh: Vec<i16> = du_lieu.lines()
        .filter_map(|s| s.trim().parse::<i16>().ok())
        .collect();
    println!("{xem_nhanh:?}");
    println!("{:?}", doc_chat(du_lieu));

    let dau_tien = xem_nhanh.iter().copied().find(|&x| x >= 30);
    println!("{dau_tien:?}");
    println!("Giữ lại {} số", xem_nhanh.len());
}
```

```text
[20, 34]
Err(2)
Some(34)
Giữ lại 2 số
```

`map` mô tả cách biến đổi một phần tử. Bên nhận kết quả gọi `next()` khi cần. Nếu chỉ dựng chuỗi `lines().map(...)` rồi bỏ đi, closure chưa phân tích dòng nào. `collect` tiêu thụ iterator, còn `find` dừng ngay khi gặp phần tử thỏa điều kiện.

## Theo dấu dòng thứ hai

1. `enumerate` sinh chỉ số từ 0; cộng 1 để báo theo cách người mở tệp đếm dòng.
2. `parse::<i16>()` cũng có thể từ chối một dãy chữ số hợp lệ nhưng nằm ngoài khoảng của `i16`.
3. Trong bản xem nhanh, `ok()` đổi `Err` thành `None`. `filter_map` bỏ `None`. Nguyên nhân mất dữ liệu không còn được giữ lại.
4. Trong bản chặt, `collect` biết kiểu đích là `Result<Vec<i16>, usize>` từ chữ ký. Khi nhận `Err(2)`, nó dừng, bỏ phần đã gom và không đọc dòng 3.

Nếu muốn thông báo nguyên nhân thật, giữ cả `ParseIntError` bên cạnh số dòng. Bài này chỉ giữ số dòng để thấy cơ chế dừng.

## Quyền sở hữu và chi phí

`iter()` cho mượn từng phần tử, `iter_mut()` cho mượn để sửa, còn `into_iter()` trên một `Vec` sở hữu sẽ chuyển các phần tử ra. Ví dụ dùng `copied()` với `i16` để có `Option<i16>` độc lập. Trong `find`, vị từ vẫn nhận tham chiếu tới phần tử đang xét, nên ta viết `|&x|`.

Cả hai lệnh `collect` đều có thể cấp phát vùng chứa kết quả. Nếu chỉ cần số mẫu, dùng `count`. Nếu chỉ cần tổng, cân nhắc tích lũy vào kiểu đủ rộng và quy định rõ cách xử lý tràn.

## Phòng thực hành · 20–25 phút: bỏ dòng trắng, đừng đánh mất địa chỉ lỗi

Một nhật ký học có dòng trắng xen giữa các buổi. Nhóm muốn cho phép dòng trắng, nhưng nếu chuỗi nhập sai thì thông báo vẫn phải chỉ đúng vị trí trong tệp. Hai lựa chọn giống nhau trên dữ liệu sạch lại có thể khác nhau đúng ở nơi người dùng cần trợ giúp.

### Lần theo một chuỗi lười

Thử thêm `eprintln!("đọc {}", i + 1);` bên trong closure `map` của `doc_chat` rồi chạy trên chuỗi ban đầu. Dự đoán có hiện “đọc 3” không. Cuối cùng hoàn tác lệnh in để không trộn ghi chú thử nghiệm với đầu ra thật.

| Khi iterator được hỏi | `collect::<Vec<_>>()` sau `filter_map` | `collect::<Result<Vec<_>, _>>()` |
| --- | --- | --- |
| dòng 1: `20` | Đưa 20 vào kết quả | Đưa 20 vào kết quả tạm |
| dòng 2: `hỏng` | Không có phần tử để thêm | Trả `Err(2)` |
| dòng 3: `34` | Đưa 34 vào kết quả | Không được hỏi |

Lưu ý: đầu vào xấu ở dòng 2 không có trong báo cáo nhanh, nhưng điều đó không có nghĩa lượt phân tích chưa xảy ra. Đổi `.ok()` thành thao tác giữ lỗi nếu bên sử dụng cần báo số dòng sai.

### Tự viết chính sách bỏ dòng trắng

Chấp nhận chuỗi `" 20\n\n 34 \n"` và trả `Ok(vec![20, 34])`. Đối với `"20\n \n32768\n34"`, trả lỗi ở dòng 3 và không đọc dòng 4. Kiểm tra cả `""` và `"\n \n"`. Bạn có thể dùng một bộ đếm thử hoặc in ra vị trí phân tích để thấy dòng 4 chưa tới được `map`.

<details>
<summary>Gợi ý 1: đếm theo mục tiêu người dùng</summary>

Để người dùng tìm vị trí trong trình soạn thảo, cần đánh số trước khi bỏ dòng trắng. Với đầu vào ví dụ, chỉ số 0, 1, 2, 3 đi cùng từng dòng trước khi lọc.

</details>

<details>
<summary>Gợi ý 2: tách điều kiện bỏ qua khỏi điều kiện sai</summary>

Khoảng trắng sạch có thể được bỏ có chủ đích. Số ngoài khoảng `i16` phải giữ ở nhánh `Err`, không đưa vào `filter_map` với `ok()`.

</details>

<details>
<summary>Lời giải và một phép thử chống đánh số lại</summary>

```rust
fn doc(van_ban: &str) -> Result<Vec<i16>, usize> {
    van_ban.lines().enumerate()
        .filter(|(_, dong)| !dong.trim().is_empty())
        .map(|(i, dong)| dong.trim().parse::<i16>().map_err(|_| i + 1))
        .collect()
}

fn main() {
    assert_eq!(doc(" 20\n\n 34 \n"), Ok(vec![20, 34]));
    assert_eq!(doc("20\n \n32768\n34"), Err(3));
    assert_eq!(doc(""), Ok(vec![]));
    assert_eq!(doc("\n \n"), Ok(vec![]));
}
```

Tạm đảo `enumerate` xuống sau bước lọc (sửa tham số closure tương ứng), bạn sẽ thấy ca lỗi đổi từ 3 thành 2. Chương trình vẫn biên dịch, nên chính ca kiểm thử chứa dòng trắng mới kiểm chứng yêu cầu. Một vòng `for` với `continue` làm vị trí dòng cũng rõ ràng; giữ iterator nếu nó giúp bạn đọc chính sách theo đúng thứ tự.

</details>

Đọc thêm: [Processing a Series of Items with Iterators](https://doc.rust-lang.org/book/ch13-02-iterators.html).
