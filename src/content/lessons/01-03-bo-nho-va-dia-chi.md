---
title: "RAM, ổ đĩa và những địa chỉ không nhìn thấy"
description: "Nhìn luồng đọc tệp qua các tầng nhớ và ước tính chi phí lưu dữ liệu bằng byte."
chapter: 1
order: 3
---
Bạn mở một tệp ghi chú, thêm một dòng rồi mất điện trước khi lưu. Lần mở sau, bạn có thể thấy bản cũ. Tại sao CPU đã xử lý dòng mới mà ổ đĩa chưa có nó? Hãy vẽ hành trình của một đoạn dữ liệu.

## Thử lần theo bản nháp của chính bạn

Dùng một ghi chú thử có nội dung `Phiên 1: 20 phút`. Lưu nó. Thêm câu `Phiên 2: 25 phút` nhưng chưa lưu. Mở **cùng tệp từ một chương trình khác** nếu trình soạn thảo cho phép. Trước khi xem, đoán có bao nhiêu câu ở mỗi cửa sổ. Nếu trình soạn thảo tự lưu, đừng tắt tính năng ảnh hưởng tài liệu thật; mô phỏng bằng bảng bên dưới.

| Thời điểm | Nội dung trong trình soạn thảo | Nội dung mà lần đọc tệp mới thường thấy |
| --- | --- | --- |
| Vừa lưu lần đầu | Phiên 1 | Phiên 1 |
| Gõ thêm, chưa lưu | Phiên 1, Phiên 2 | Phiên 1 |
| Lưu lại thành công | Phiên 1, Phiên 2 | Phiên 1, Phiên 2 |

Nếu chỉ so hai cửa sổ của **cùng** trình soạn thảo, có thể chúng đang nhìn chung một bộ đệm đang chỉnh. Vì vậy dùng ứng dụng khác giúp kiểm tra chính tệp hơn là trạng thái giao diện. Lần đọc mới đã thấy câu thứ hai là bằng chứng thao tác lưu có hiệu lực với chương trình đang chạy. Đó vẫn **không phải** phép thử an toàn về mất điện hay đảm bảo dữ liệu đã bền trên ổ. Không cần làm mất điện để chứng minh sự khác nhau.

## Một tệp, nhiều nơi tồn tại

1. **Ổ lưu trữ** như SSD giữ dữ liệu qua lúc tắt nguồn. Tệp có tên, đường dẫn và quyền truy cập do hệ thống tệp quản lý.
2. **RAM** là vùng làm việc của máy. Hệ điều hành có thể giữ những phần tệp vừa đọc trong RAM để lần sau không phải đọc lại từ ổ.
3. **Bộ nhớ đệm của CPU** (*cache*) giữ các khối dữ liệu gần lõi xử lý. Khi bạn duyệt các byte liên tiếp, byte tiếp theo có thể đã ở gần. Đây là một lý do để học mảng trước những cấu trúc phân tán.
4. **Thanh ghi** chứa những toán hạng lõi đang xử lý, chẳng hạn độ dài đoạn văn.

Sửa trên màn hình thường là sửa trạng thái của trình soạn thảo. Nó có thể tự lưu hoặc chờ bạn chọn lưu. Ngay cả khi chương trình đã yêu cầu ghi, hệ điều hành còn có thể đệm dữ liệu; phần mềm cần độ bền sau sự cố phải xử lý yêu cầu đồng bộ phù hợp. Đừng coi mỗi lần gõ phím là một lần ghi ổ đĩa.

## Địa chỉ là số thứ tự của ô nào?

Hình dung một dãy ô, mỗi ô chứa một byte. Một mảng ba byte bắt đầu ở địa chỉ giả định 1000 sẽ có ba ô ở 1000, 1001 và 1002. Ô đầu cách điểm bắt đầu **0 byte**. Đây là cách trực quan để nhớ rằng phần tử đầu của mảng Rust có chỉ số 0.

Trên Linux thông thường, chương trình thấy *địa chỉ ảo*. Hệ điều hành và phần cứng quản lý ánh xạ từng vùng địa chỉ, gọi là trang, đến bộ nhớ vật lý khi cần. Hai tiến trình khác nhau có thể cùng thấy địa chỉ 1000 trong ví dụ mà không dùng chung một ô RAM. Không phải mọi địa chỉ đều hợp lệ, và địa chỉ ảo rộng 64 bit không có nghĩa máy đã lắp lượng RAM tương ứng.

## Trò chơi địa chỉ: hai người cùng gọi ô số 18

Vẽ hai cuốn sổ riêng mang tên **trình soạn thảo** và **trình xem**. Trong mỗi sổ, kẻ ô 16 đến 19; gọi chung đó là trang ảo giả định. Máy thật có trang lớn hơn nhiều, nhưng bốn ô đủ để tập tính. Vẽ thêm bảng của RAM, với hai nhóm ô vật lý 40 đến 43 và 80 đến 83.

- Sơ đồ của trình soạn thảo ánh xạ trang 16–19 vào nhóm bắt đầu ở 40.
- Sơ đồ của trình xem ánh xạ trang 16–19 vào nhóm bắt đầu ở 80.
- Cả hai đều hỏi “đọc ô 18”. Tính **độ dời trong trang** trước, rồi cộng nó vào điểm bắt đầu nhóm vật lý.

<details>
<summary>Đối chiếu: cùng số 18, hai vị trí khác nhau</summary>

`18 − 16 = 2`. Trình soạn thảo dùng `40 + 2 = 42`, trình xem dùng `80 + 2 = 82`. Chỉ đưa số 18 mà quên nói tiến trình nào là chưa đủ. Nếu hệ điều hành cố ý cho hai tiến trình chia sẻ cùng vùng, các ánh xạ có thể trỏ vào cùng một nhóm vật lý. Bài tập tách hai trường hợp thay vì khẳng định “không bao giờ chia sẻ”.

</details>

Nếu bạn thêm một trang 20–23 chưa hợp lệ và chương trình thử đọc ô 21, không có thao tác “tìm ô RAM gần nhất”. Truy cập tới trang chưa có dữ liệu và truy cập tới vùng bị cấm cũng khác nhau: hệ điều hành có thể xử lý trang hợp lệ chưa sẵn sàng, còn trang không cho phép không trở thành hợp lệ chỉ vì chương trình cần nó. Rust an toàn cho bạn những công cụ như lát cắt có độ dài để tránh tự thực hiện các phép đoán địa chỉ này.

## Tính trước khi cấp phát

Một ảnh 800 × 600, mỗi điểm ảnh có ba kênh màu, mỗi kênh 1 byte. Nếu xếp liên tục, chưa nén và không thêm phần đệm, dữ liệu màu là:

```text
800 × 600 × 3 = 1 440 000 byte
1 440 000 / 1 048 576 ≈ 1,37 MiB
```

`1 MiB = 1024 × 1024` byte, còn `1 MB = 1 000 000` byte. Tệp ảnh nén có thể nhỏ hơn nhiều. Đừng dùng kích thước tệp nén để ước tính trực tiếp lượng RAM sau giải mã.

### Thử đặt ngân sách bộ nhớ cho ảnh

Bạn được dành **8 MiB** cho dữ liệu màu, không tính phần khác của chương trình. Xử lý ảnh 800 × 600 với ba kênh như trên. Tính trước khi chọn một phương án: giữ cả 6 ảnh, giữ một ảnh mỗi lần, hay chỉ đọc từng hàng để cộng tổng màu?

<details>
<summary>Gợi ý và đối chiếu phép tính</summary>

Sáu ảnh cần `6 × 1 440 000 = 8 640 000` byte, lớn hơn `8 × 1 048 576 = 8 388 608` byte. Một ảnh thì vừa. Một hàng dài `800 × 3 = 2400` byte, nên nếu nguồn cho đọc theo hàng và phép tính chỉ cần tổng màu, đọc từng hàng tiết kiệm hơn. Nếu bước xử lý cần các hàng ngay bên trên và bên dưới, hãy giữ một cửa sổ vài hàng; nếu nguồn không thể giải mã theo hàng, giả thiết đọc mỗi hàng không còn đúng. Hãy nêu rõ những gì dữ liệu đòi hỏi trước khi chọn cách lưu.

</details>

## Bài tập

Nếu thêm kênh trong suốt cũng dài 1 byte, 10 ảnh như trên chiếm tối thiểu bao nhiêu byte dữ liệu điểm ảnh? Liệu chương trình phải giữ cả 10 ảnh cùng lúc không?

**Đối chiếu.** `800 × 600 × 4 × 10 = 19 200 000` byte. Nếu chỉ cần tính màu trung bình từng ảnh, bạn có thể xử lý xong một ảnh rồi dùng lại vùng nhớ; đổi lại phải tổ chức thứ tự đọc phù hợp.

Đọc sâu hơn: [tổng quan bộ nhớ ảo của Linux](https://docs.kernel.org/admin-guide/mm/concepts.html).
