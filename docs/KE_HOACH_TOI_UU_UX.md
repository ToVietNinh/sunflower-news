# Kế hoạch tối ưu trải nghiệm đọc WonderBuzz365

Ưu tiên sửa tìm kiếm và thanh điều hướng trước. Sau đó tối ưu ảnh đầu trang trên điện thoại. Giữ hiệu ứng hiện nội dung ở 120 ms trong đợt thử để đo được tác động của thay đổi về ảnh và dữ liệu.

## Kết quả kiểm tra

Đã chạy bản build production của mã nguồn hiện tại với API và dữ liệu cục bộ. Luồng kiểm tra trên Chrome gồm trang chủ, chuyên mục Local News, bài nổi bật, tìm kiếm hai lần liên tiếp và lưu bài khi đọc với tư cách khách. Bài đã lưu xuất hiện đúng ở Favorite Articles. Ở khung 390 × 844 px, bài mẫu vừa chiều ngang và cỡ chữ thân bài là 17 px.

| Trải nghiệm | Quan sát | Ảnh hưởng |
| --- | --- | --- |
| Tìm kiếm lần thứ hai | Tìm `education`, sau đó mở lại ô tìm ở đầu trang và gửi `water`. URL đổi sang `/search?q=water` nhưng tiêu đề và ô nhập trên trang kết quả vẫn là `education`. | Người đọc dễ hiểu nhầm mình đang xem kết quả của từ khóa mới. |
| Điều hướng trên màn hình cỡ vừa | Ở 1.024 px, mục Local News đè lên phần 365 của logo. Vùng logo và menu lấn nhau khoảng 72 px. Ở 1.100 px hai vùng còn lấn khoảng 34 px. | Hai liên kết khó đọc và khó bấm riêng. |
| Dùng menu bằng bàn phím | Sau khi mở menu trên điện thoại và nhấn Tab, tiêu điểm ở nút Open menu phía sau lớp phủ. | Người dùng bàn phím có thể di chuyển trên phần trang bị che. |
| Ảnh trang chủ trên điện thoại | Trong 21 ảnh ở phần nội dung, 18 ảnh nằm dưới màn hình đầu tiên. Cả 21 đều thiếu chế độ tải trì hoãn. Ảnh bài nổi bật có kích thước nguồn 1.400 px, hiển thị ở 358 px trên thiết bị thử có tỷ lệ điểm ảnh 1×. | Trình duyệt tải cả ảnh ở xa vùng đọc trong khi người đọc đang chờ ảnh chính. |
| Dữ liệu dùng chung | Layout lấy danh sách tối đa 50 bài và nguồn dữ liệu trang chủ cho cả các trang khác. Với 9 bài, hai phản hồi API lần lượt khoảng 23 KB và 89 KB trước nén. Danh sách cho menu có cả HTML thân bài. | Dữ liệu cho menu và chân trang tăng theo số lượng và độ dài bài. |

![Thanh điều hướng ở chiều rộng 1.024 px. Mục Local News đè lên số 365 trên logo.](images/ux-navigation-1024.png)

## Thứ tự triển khai và nghiệm thu

| Đợt | Công việc | Điều kiện nghiệm thu | Ước tính |
| --- | --- | --- | --- |
| 1. Sửa tìm kiếm | Đồng bộ truy vấn và chuyên mục đang áp dụng với URL khi gửi tìm kiếm, đổi bộ lọc và dùng nút Quay lại/Tiến. Giữ khả năng gõ để xem kết quả. | Tìm hai từ khóa liên tiếp từ đầu trang. URL, ô nhập, tiêu đề, danh sách cùng khớp. Mở liên kết có bộ lọc ở tab mới cho cùng kết quả. | 0,5–1 ngày |
| 2. Sửa điều hướng | Chuyển sang menu thu gọn tại các chiều rộng thiếu chỗ và áp dụng lựa chọn hiển thị chuyên mục từ CMS. Khi mở menu, đưa tiêu điểm vào trong, giữ vòng Tab, hỗ trợ Escape và trả tiêu điểm về nút mở. Áp dụng cùng cách xử lý cho hộp tìm kiếm. | Kiểm tra ở 360, 390, 768, 1.024, 1.100, 1.280 và 1.440 px. Logo, chuyên mục và nút tìm kiếm bấm độc lập. Hoàn thành luồng mở, chọn mục và đóng chỉ bằng bàn phím. | 0,5–1 ngày |
| 3. Tăng tốc ảnh | Cấp ảnh theo chiều rộng hiển thị và mật độ điểm ảnh. Ưu tiên tải ảnh nổi bật nếu nằm trong màn hình đầu, tải trì hoãn ảnh thẻ bài ở phía dưới và giữ sẵn tỷ lệ khung. Bắt đầu ở trang chủ rồi áp dụng cho chuyên mục và trang bài. | Chụp lại ở 1× và 2× để kiểm tra độ nét. Chạy lại cùng phép đo, kiểm tra trình duyệt chọn đúng phiên bản ảnh và ảnh xa màn hình chưa tải ngay. Mục tiêu LCP trang chủ ≤ 2,5 giây, CLS ≤ 0,1. | 1–2 ngày |
| 4. Giảm dữ liệu của layout | Chỉ lấy thông tin tóm tắt cần để hiển thị menu và tin thịnh hành. Tách phần này khỏi phản hồi trang chủ đầy đủ. | Phản hồi dành cho menu không chứa HTML thân bài. So sánh kích thước phản hồi và HTML trước/sau trên cùng dữ liệu. Kiểm tra lại xem trước chuyên mục và gợi ý tìm kiếm. | 1–2 ngày |

Ước tính dành cho một lập trình viên. Có thể phát hành hai đợt đầu cùng nhau và đánh giá tối ưu ảnh ở đợt riêng.

## Đo trước và sau

- **Điều kiện thử**. Chrome mô phỏng màn hình 390 × 844 px, mật độ 1×, CPU chậm 4 lần, tải xuống 3 Mbps, độ trễ cấu hình 100 ms, tắt bộ nhớ đệm trình duyệt. Chạy ba lần cho mỗi trang. Các con số phục vụ so sánh cùng điều kiện. Số liệu từ người đọc thực tế trên tên miền production cần đo riêng.
- **Trang chủ**. Trung vị lần vẽ nội dung đầu tiên (FCP) là 1,26 giây. Phần tử nội dung lớn nhất xuất hiện (LCP) sau 3,37 giây, là một ảnh ở cả ba lần đo. Mức dịch chuyển bố cục (CLS) khoảng 0,008. HTML ban đầu khoảng 207 KiB sau giải nén.
- **Bài nổi bật**. Cùng điều kiện thử, FCP trung vị là 0,89 giây, LCP 1,95 giây và CLS khoảng 0,014. Trang chủ cần ưu tiên tối ưu ảnh trước.
- **Sau triển khai**. Đo lại theo cùng cấu hình và theo dõi riêng điện thoại, máy tính trên production. Khi đủ dữ liệu thực tế, dùng phân vị 75 với mục tiêu LCP ≤ 2,5 giây, INP ≤ 200 ms và CLS ≤ 0,1. [Ngưỡng Core Web Vitals của Google](https://web.dev/articles/vitals)
- **Kiểm thử hồi quy**. Mở bài từ trang chủ, quay lại chuyên mục, tìm hai từ khóa liên tiếp, đổi chuyên mục, lưu bài và mở lại Favorite Articles. Dùng Tab, Shift+Tab và Escape để thử menu và tìm kiếm. [Hướng dẫn hộp thoại của W3C](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

## Kết quả sau tối ưu

Đã triển khai bốn đợt trong bản chạy cục bộ và kiểm tra bằng bản build production.

- Tìm kiếm lần hai cập nhật đúng URL, ô nhập và tiêu đề. Nút Quay lại khôi phục từ khóa trước đó. Bộ lọc cũng ghi vào URL.
- Thanh chuyên mục đầy đủ xuất hiện từ 1.440 px. Các chiều rộng nhỏ hơn dùng menu thu gọn và danh sách chuyên mục tôn trọng lựa chọn hiển thị từ CMS.
- Menu, hộp tìm kiếm và đăng ký newsletter đưa tiêu điểm vào bên trong, giữ vòng Tab, khóa cuộn nền và trả tiêu điểm khi đóng.
- Ảnh bài nổi bật tải ưu tiên. Ảnh thẻ bài và ảnh tác giả trong thẻ tải trì hoãn. Với Unsplash, trình duyệt chọn ảnh theo kích thước và mật độ điểm ảnh. Ở màn hình thử 390 px, ảnh nổi bật dùng phiên bản 384 px. Ảnh tải lên và nguồn khác tiếp tục dùng URL gốc, có tải trì hoãn cho thẻ bài.
- Layout dùng API `/api/v1/navigation` riêng với tóm tắt bài viết và ba tin thịnh hành. Trên cùng dữ liệu thử, phản hồi khoảng 7 KB, thay cho hai phản hồi khoảng 23 KB và 89 KB. Phản hồi mới loại HTML thân bài và các trường không dùng trong menu.

| Chỉ số trang chủ | Trước | Sau |
| --- | --- | --- |
| LCP trung vị ba lần đo | 3,37 giây | 1,44 giây |
| LCP từng lần sau tối ưu | | 2,06 / 1,44 / 1,41 giây |
| CLS | 0,008 | 0,008 |
| HTML ban đầu sau giải nén | 207 KiB | 196 KiB |

Các phép đo dùng cấu hình mô phỏng đã nêu ở trên. Cần xác nhận thêm trên tên miền production với dữ liệu người đọc thực tế.
