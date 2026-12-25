# Trợ lý vận hành nhà phân phối (demo n8n + AI)

Demo cá nhân mô phỏng một bài toán của bộ phận phân tích dữ liệu hệ thống phân phối: **báo cáo doanh số hằng ngày, hỏi đáp dữ liệu bằng tiếng Việt, và quy trình đề nghị mua hàng có phê duyệt**, xây bằng n8n, Google Sheets, Telegram và Google Gemini.

**Video demo (2 phút, có phụ đề):** [Demo_n8n_TroLyVanHanhNPP.mp4](Demo_n8n_TroLyVanHanhNPP.mp4)

> **Về dữ liệu:** toàn bộ dữ liệu (nhà phân phối, mặt hàng, doanh số, chỉ tiêu, tên người) do tôi tự tạo cho demo này. Đây không phải dữ liệu thật của doanh nghiệp nào.

## 1. Bài toán

Người quản lý kinh doanh một nhà phân phối hàng tiêu dùng thường gặp ba vấn đề:
1. Mỗi sáng phải tự mở bảng tính, so sánh doanh số để tìm nhà phân phối đang tụt. Việc này tốn thời gian và dễ bỏ sót.
2. Muốn hỏi nhanh một con số ("nhà phân phối miền Trung nào chưa đạt chỉ tiêu?") thì phải nhờ người làm báo cáo.
3. Đề nghị mua hàng giữa các phòng ban đi qua tin nhắn, khó theo dõi ai duyệt, duyệt khi nào.

## 2. Giải pháp (3 workflow)

| # | Workflow | Người dùng được gì | Công nghệ |
|---|---|---|---|
| WF1 | Báo cáo sáng tự động | 8h sáng nhận bản tin Telegram: doanh thu ngày, top nhà phân phối, **nhà phân phối tụt từ 20% trở lên** kèm người phụ trách, tiến độ chỉ tiêu | Schedule, Google Sheets, Code (JavaScript), Gemini, Telegram |
| WF2 | Hỏi đáp dữ liệu | Gõ câu hỏi tiếng Việt, trợ lý trả lời đúng số liệu và ngày dữ liệu; thiếu dữ liệu thì nói "không có dữ liệu", không bịa | Chat Trigger, AI Agent (Gemini), 3 tool đọc Google Sheets, bộ nhớ hội thoại |
| WF3 | Đề nghị mua hàng có duyệt | Điền form → hệ thống tính tổng tiền, xác định cấp duyệt → người duyệt nhận link phê duyệt → kết quả ghi vào Sheet và báo lại | Form Trigger, Code, Telegram, Wait (chờ form), Google Sheets |

Sơ đồ từng workflow: xem `So-do-quy-trinh.html`. Mô tả dữ liệu: xem `Tu-dien-du-lieu.md`.

## 3. Yêu cầu nghiệp vụ và quy tắc

**Người dùng:** giám đốc kinh doanh (nhận báo cáo, hỏi đáp), nhân viên các bộ phận (gửi đề nghị mua), trưởng bộ phận hoặc giám đốc (duyệt).

**Quy tắc nghiệp vụ đã định nghĩa:**
- Ngày báo cáo là **hôm qua theo ngày thật** (hôm qua là Chủ nhật thì lấy ngày gần nhất có dữ liệu).
- Nhà phân phối **"tụt"**: doanh thu 7 ngày gần nhất giảm từ 20% trở lên so với 7 ngày liền trước.
- Mặt hàng **"bán chậm"**: doanh thu 28 ngày gần nhất thấp nhất (không xếp theo số lượng).
- **Chậm tiến độ chỉ tiêu**: % đạt chỉ tiêu tháng thấp hơn tỷ lệ ngày làm việc đã qua (trừ Chủ nhật) từ 3 điểm % trở lên.
- **Cấp duyệt:** tổng tiền đề nghị trên 20.000.000 đ do Giám đốc duyệt, còn lại do Trưởng bộ phận.
- Trợ lý AI **chỉ được dùng số liệu từ các công cụ**, luôn nêu ngày dữ liệu, không đoán số.

## 4. Quyết định thiết kế đáng chú ý

1. **Tính toán bằng code, AI chỉ viết lời.** Ở WF1, các con số (tổng, %, danh sách tụt) do Code node tính; Gemini chỉ viết bản tin từ số đã tính. Làm vậy tránh việc AI tự "tính nhẩm" sai.
2. **Cho AI đọc bảng tóm tắt, không đọc hơn 8.000 dòng thô.** Ở WF2, trợ lý đọc hai bảng đã tổng hợp (`TongHopNPP`, `TongHopSKU`) nên nhanh hơn và ít sai hơn.
3. **Quy tắc nghiệp vụ nằm trong prompt.** Lần thử đầu, câu "mặt hàng nào bán chậm nhất" cho kết quả lẫn lộn giữa số lượng và doanh thu. Sau khi định nghĩa rõ "bán chậm" là doanh thu thấp nhất, kết quả khớp số liệu kiểm tra. Tương tự với từ "tụt".
4. **Phê duyệt bằng đường link.** Nút bấm trên Telegram cần địa chỉ công khai (HTTPS); n8n chạy trên máy cá nhân nên tôi dùng link phê duyệt và node Wait.

## 5. Kết quả kiểm thử

- WF1 (ngày báo cáo 24/12/2026, chạy ngày 25/12): doanh thu 11.212.000 đ; phát hiện đúng 3 nhà phân phối tụt mạnh (−48,8%, −34%, −25,3%) và 2 nhà phân phối chậm tiến độ chỉ tiêu. Mã tính toán đã thử với nhiều ngày giả lập (đầu tuần, sau Chủ nhật, qua năm mới, quá ngày cuối của dữ liệu). Số liệu khớp với kết quả tính độc lập bằng Python.
- WF2: 3 câu hỏi kiểm thử. Câu về nhà phân phối chưa đạt chỉ tiêu và câu về doanh thu hôm qua (không có trong bảng tóm tắt → trả lời "không có dữ liệu") đạt ngay; câu về mặt hàng bán chậm sai ở lần đầu, đúng sau khi bổ sung quy tắc.
- WF3: nhánh Duyệt cho kết quả đúng (tin báo + ghi Sheet). Nhánh Từ chối cũng cho kết quả đúng: tin Telegram báo "TỪ CHỐI" kèm ghi chú của người duyệt, và dòng đề nghị được ghi vào Sheet với trạng thái `Từ chối`.

## 6. Hạn chế và hướng phát triển

| Hạn chế hiện tại | Hướng cải tiến |
|---|---|
| Hai bảng tóm tắt (`TongHopNPP`, `TongHopSKU`) tính bằng công thức Google Sheets theo ngày hôm nay, nên WF2 luôn trả lời theo số mới nhất. Công thức đọc toàn bộ cột của tab `DoanhSo`, sẽ chậm dần khi dữ liệu lớn | Với dữ liệu lớn, ghi bảng tóm tắt bằng một workflow n8n chạy mỗi sáng |
| Dữ liệu demo chỉ có đến 30/01/2027 | Nối nguồn dữ liệu thật |
| Lịch 8h chỉ chạy khi máy chạy n8n đang bật | Chạy n8n trên máy chủ (Docker, VPS) |
| Hỏi đáp dùng khung chat của n8n; chưa hỏi được qua Telegram (cần địa chỉ công khai) | Dùng tunnel/máy chủ có HTTPS để bật Telegram Trigger |
| Phê duyệt bằng link, chưa có nút bấm trong Telegram | Dùng "Send and wait for response" của Telegram khi có địa chỉ công khai |
| Bảng `LogBaoCao` chưa được ghi | Thêm bước ghi lịch sử bản tin mỗi ngày |
| Mô hình AI phiên bản preview, có thể đổi tên hoặc giới hạn lượt gọi | Cố định mô hình khi triển khai thật; thêm xử lý lỗi và thử lại |
| Chưa phân quyền người duyệt theo tài khoản | Tích hợp danh sách người dùng/vai trò |

## 7. Cách chạy lại

1. Cài n8n (`npm install -g n8n`, chạy bằng lệnh `n8n`).
2. Tạo Google Sheet từ `Demo_PhanPhoi.xlsx` (đã gồm cả hai tab tóm tắt).
3. Tạo credential: Google Sheets (OAuth2), Google Gemini (API key), Telegram (token từ BotFather).
4. Nhập (Import from file) 3 file trong thư mục `workflows/`, rồi chọn lại credential và tài liệu Google Sheet trong từng node. Ở các node Telegram, thay `YOUR_CHAT_ID` bằng ID cuộc trò chuyện của bạn.
5. Đặt múi giờ workflow là Asia/Ho_Chi_Minh.

File workflow không chứa khoá API hay token.

## 8. Thư mục

```
README.md                 Tài liệu này
Tu-dien-du-lieu.md        Mô tả bảng và cột dữ liệu
So-do-quy-trinh.html      Sơ đồ 3 workflow
Demo_PhanPhoi.xlsx        Dữ liệu demo (gồm hai bảng tóm tắt cho WF2)
Demo_n8n_TroLyVanHanhNPP.mp4  Video demo
code-node_bao-cao.js      Mã tính toán của WF1
workflows/               3 file workflow n8n (xuất JSON)
```
