# Từ điển dữ liệu — Demo "Trợ lý vận hành nhà phân phối"

Tài liệu mô tả từng bảng (tab) trong Google Sheet `Demo_PhanPhoi`: ý nghĩa, từng cột, kiểu dữ liệu, ví dụ, và workflow nào dùng. Toàn bộ dữ liệu do tôi tự tạo cho demo, không phải dữ liệu thật của doanh nghiệp nào.

Phạm vi dữ liệu: 15 nhà phân phối (NPP), 10 mặt hàng (SKU), doanh số theo ngày từ **24/09/2026 đến 30/01/2027** (nghỉ Chủ nhật), chỉ tiêu từ tháng 10/2026 đến tháng 01/2027. Dữ liệu có chủ đích đặt các đợt giảm doanh số của từng nhà phân phối (cứ vài ngày một đợt, kéo dài 10 ngày) để kiểm thử chức năng cảnh báo.

## Sơ đồ quan hệ giữa các bảng

```
NPP (ma_npp) ──┬──< DoanhSo >── (ma_sku) SKU
               └──< ChiTieu
DeNghiMua  (bảng ghi kết quả đề nghị mua hàng, độc lập)
TongHopNPP, TongHopSKU  (bảng tóm tắt tính từ DoanhSo + ChiTieu + NPP + SKU)
```

## Nhóm 1 — Danh mục (dữ liệu gốc, ít thay đổi)

### `NPP` — Nhà phân phối (15 dòng)
| Cột | Kiểu | Ý nghĩa | Ví dụ |
|---|---|---|---|
| `ma_npp` | Văn bản (khóa chính) | Mã nhà phân phối | `NPP01` |
| `ten_npp` | Văn bản | Tên nhà phân phối | `Phân phối Hà Nội Central` |
| `vung` | Văn bản | Vùng: Bắc, Trung, Nam | `Bắc` |
| `tinh` | Văn bản | Tỉnh/thành phố | `Hà Nội` |
| `nguoi_phu_trach` | Văn bản | Nhân viên kinh doanh phụ trách | `Trần Minh Quân` |

### `SKU` — Mặt hàng (10 dòng)
| Cột | Kiểu | Ý nghĩa | Ví dụ |
|---|---|---|---|
| `ma_sku` | Văn bản (khóa chính) | Mã mặt hàng | `SKU01` |
| `ten_sp` | Văn bản | Tên sản phẩm | `Nước giải khát chanh 330ml` |
| `nhom_hang` | Văn bản | Nhóm hàng: Đồ uống, Thực phẩm khô, Bánh kẹo, Gia vị - dầu ăn, Sữa - dinh dưỡng | `Đồ uống` |
| `gia` | Số (đồng) | Đơn giá bán | `9000` |

## Nhóm 2 — Giao dịch (dữ liệu phát sinh)

### `DoanhSo` — Doanh số theo ngày (8.325 dòng)
Mỗi dòng là doanh số của **một nhà phân phối, một mặt hàng, một ngày**. Mỗi nhà phân phối bán 5 mặt hàng cố định.
| Cột | Kiểu | Ý nghĩa | Ví dụ |
|---|---|---|---|
| `ngay` | Ngày (`yyyy-mm-dd`) | Ngày bán | `2026-09-24` |
| `ma_npp` | Văn bản (khóa ngoại → `NPP`) | Nhà phân phối | `NPP01` |
| `ma_sku` | Văn bản (khóa ngoại → `SKU`) | Mặt hàng | `SKU09` |
| `so_luong` | Số nguyên | Số lượng bán | `20` |
| `doanh_thu` | Số (đồng) | Doanh thu = số lượng × giá | `640000` |

Dùng bởi: WF1 (tính toán báo cáo).

### `ChiTieu` — Chỉ tiêu doanh thu tháng (60 dòng)
| Cột | Kiểu | Ý nghĩa | Ví dụ |
|---|---|---|---|
| `thang` | Văn bản `yyyy-mm` | Tháng áp dụng | `2026-11` |
| `ma_npp` | Văn bản (khóa ngoại → `NPP`) | Nhà phân phối | `NPP01` |
| `chi_tieu_doanh_thu` | Số (đồng) | Chỉ tiêu doanh thu cả tháng | `35540000` |

Dùng bởi: WF1 (tiến độ chỉ tiêu), WF2 (tool `DocChiTieu`).

### `DeNghiMua` — Đề nghị mua hàng (do WF3 ghi)
Mỗi dòng là một đề nghị đã có quyết định (Duyệt hoặc Từ chối).
| Cột | Kiểu | Ý nghĩa | Ví dụ |
|---|---|---|---|
| `thoi_gian` | Văn bản `yyyy-mm-dd hh:mm` | Thời điểm ghi nhận | `2026-12-24 23:25` |
| `nguoi_de_nghi` | Văn bản | Người điền form | `Nguyễn Văn B` |
| `bo_phan` | Văn bản | Bộ phận: Kinh doanh, Kế toán, Kho, Thu mua, Marketing | `Kinh doanh` |
| `mat_hang` | Văn bản | Món cần mua | `Máy tính` |
| `so_luong` | Số | Số lượng | `1` |
| `don_gia` | Số (đồng) | Đơn giá | `60000000` |
| `tong_tien` | Số (đồng) | = số lượng × đơn giá | `60000000` |
| `ly_do` | Văn bản | Lý do mua | `Hỏng` |
| `nguoi_duyet` | Văn bản | Cấp duyệt theo quy tắc ngưỡng 20 triệu | `Giám đốc` |
| `trang_thai` | Văn bản | `Duyệt` hoặc `Từ chối` | `Duyệt` |

Dùng bởi: WF3.

### `LogBaoCao` — Nhật ký báo cáo (dự phòng)
Có sẵn cột `thoi_gian`, `tong_doanh_thu_hom_qua`, `so_npp_canh_bao`, `noi_dung`. **Hiện chưa có workflow nào ghi vào bảng này**; để dành cho bước nâng cấp (lưu lịch sử bản tin hằng ngày).

## Nhóm 3 — Bảng tóm tắt (cho trợ lý AI đọc)

Hai bảng này **tính sẵn từ dữ liệu gốc** để AI chỉ cần đọc vài chục dòng thay vì hơn 8.000 dòng. Các cột là **công thức Google Sheets** tính theo ngày hôm nay: ngày tham chiếu (`du_lieu_den_ngay`) là ngày mới nhất có doanh số mà không quá hôm qua.

### `TongHopNPP` (15 dòng)
| Cột | Ý nghĩa |
|---|---|
| `ma_npp`, `ten_npp`, `vung`, `tinh`, `nguoi_phu_trach` | Lấy từ `NPP` |
| `doanh_thu_7_ngay_gan_nhat` | Tổng doanh thu 7 ngày gần nhất (tính đến `du_lieu_den_ngay`) |
| `doanh_thu_7_ngay_truoc_do` | Tổng doanh thu 7 ngày liền trước đó |
| `thay_doi_pct` | % thay đổi = (7 ngày gần nhất − 7 ngày trước) / 7 ngày trước × 100 |
| `doanh_thu_thang_hien_tai` | Doanh thu lũy kế từ đầu tháng |
| `chi_tieu_thang` | Chỉ tiêu tháng hiện tại (từ `ChiTieu`) |
| `dat_chi_tieu_pct` | = lũy kế / chỉ tiêu × 100 |
| `nhip_du_kien_pct` | Tỷ lệ ngày làm việc (trừ Chủ nhật) đã qua của tháng, tính đến `du_lieu_den_ngay` |
| `du_lieu_den_ngay` | Ngày dữ liệu cuối cùng |

### `TongHopSKU` (10 dòng)
| Cột | Ý nghĩa |
|---|---|
| `ma_sku`, `ten_sp`, `nhom_hang` | Lấy từ `SKU` |
| `doanh_thu_28_ngay` | Tổng doanh thu 28 ngày gần nhất |
| `so_luong_28_ngay` | Tổng số lượng bán 28 ngày gần nhất |
| `du_lieu_den_ngay` | Ngày dữ liệu cuối cùng |

## Quy ước nghiệp vụ dùng trong tính toán

| Khái niệm | Định nghĩa |
|---|---|
| "Hôm qua" / ngày báo cáo | Ngày hôm qua theo giờ Việt Nam. Rơi vào Chủ nhật, hoặc quá ngày cuối của dữ liệu thì lấy ngày gần nhất có dữ liệu |
| Nhà phân phối "tụt" | `thay_doi_pct` ≤ −20 |
| Mặt hàng "bán chậm" | Doanh thu 28 ngày thấp nhất (`doanh_thu_28_ngay`) |
| "Chậm tiến độ chỉ tiêu" | `dat_chi_tieu_pct` thấp hơn `nhip_du_kien_pct` từ 3 điểm % trở lên (cùng quy tắc ở WF1 và WF2) |
| Cấp duyệt đề nghị mua | Tổng tiền > 20.000.000 đ → Giám đốc; ngược lại → Trưởng bộ phận |
