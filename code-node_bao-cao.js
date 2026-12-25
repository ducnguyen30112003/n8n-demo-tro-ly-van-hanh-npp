// ===== Code node: "Run Once for All Items" =====
const rows   = $('DoanhSo').all().map(i => i.json);
const target = $('ChiTieu').all().map(i => i.json);
const npps   = $('NPP').all().map(i => i.json);
const skus   = $('SKU').all().map(i => i.json);

const toDate = s => new Date(String(s).slice(0, 10) + 'T00:00:00');
const p2     = n => String(n).padStart(2, '0');
const key    = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;   // theo giờ máy, không lệch múi giờ
const addDay = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const money  = v => Math.round(v).toLocaleString('vi-VN') + ' đ';

// "Hôm qua" tính theo ngày thật (giờ Việt Nam). Hôm qua là Chủ nhật (không có dữ liệu) thì lấy ngày gần nhất trước đó có dữ liệu.
const yesterday = $now.minus({ days: 1 }).toFormat('yyyy-MM-dd');
const refKey = rows.map(r => String(r.ngay).slice(0, 10)).filter(k => k <= yesterday).sort().pop();
if (!refKey) return [{ json: { summary: { loi: 'Chưa có dữ liệu doanh số đến ' + yesterday }, text: 'Chưa có dữ liệu doanh số đến ' + yesterday } }];
const maxD = toDate(refKey);
const data = rows.map(r => ({ d: toDate(r.ngay), npp: r.ma_npp, sku: r.ma_sku, rev: Number(r.doanh_thu) }))
                 .filter(r => r.d <= maxD);                       // bỏ các ngày sau ngày báo cáo
const sumRange = (list, from, to) => list.filter(r => r.d >= from && r.d <= to).reduce((s, r) => s + r.rev, 0);

// 1) Doanh thu ngày mới nhất & so với cùng thứ tuần trước
const yRev = sumRange(data, maxD, maxD);
const lastWeekSameDay = sumRange(data, addDay(maxD, -7), addDay(maxD, -7));

// 2) Từng NPP: 7 ngày gần nhất so với 7 ngày trước đó
const w1 = [addDay(maxD, -6), maxD], w0 = [addDay(maxD, -13), addDay(maxD, -7)];
const nameOf = Object.fromEntries(npps.map(n => [n.ma_npp, n.ten_npp]));
const regionOf = Object.fromEntries(npps.map(n => [n.ma_npp, n.vung]));
const ownerOf = Object.fromEntries(npps.map(n => [n.ma_npp, n.nguoi_phu_trach]));
const perNpp = npps.map(n => {
  const mine = data.filter(r => r.npp === n.ma_npp);
  const a = sumRange(mine, ...w0), b = sumRange(mine, ...w1);
  return { ma: n.ma_npp, ten: n.ten_npp, vung: n.vung, phu_trach: n.nguoi_phu_trach,
           tuan_truoc: a, tuan_nay: b, thay_doi_pct: a ? Math.round((b - a) / a * 1000) / 10 : null };
});
const canhBao = perNpp.filter(p => p.thay_doi_pct !== null && p.thay_doi_pct <= -20)
                      .sort((x, y) => x.thay_doi_pct - y.thay_doi_pct);
const byWeek = [...perNpp].sort((x, y) => y.tuan_nay - x.tuan_nay);

// 3) Tiến độ chỉ tiêu tháng của ngày mới nhất
const ym = key(maxD).slice(0, 7);
const monthData = data.filter(r => key(r.d).slice(0, 7) === ym);
const daysSold = new Set(monthData.map(r => key(r.d))).size;
let totalDays = 0; const first = new Date(maxD.getFullYear(), maxD.getMonth(), 1);
for (let d = new Date(first); d.getMonth() === maxD.getMonth(); d = addDay(d, 1)) if (d.getDay() !== 0) totalDays++;
const nhipDuKien = daysSold / totalDays;                     // đã bán bao nhiêu % số ngày làm việc của tháng
const tienDo = npps.map(n => {
  const t = target.find(x => x.thang === ym && x.ma_npp === n.ma_npp);
  const rev = monthData.filter(r => r.npp === n.ma_npp).reduce((s, r) => s + r.rev, 0);
  const tg = t ? Number(t.chi_tieu_doanh_thu) : 0;
  const pct = tg ? rev / tg : null;
  return { ma: n.ma_npp, ten: n.ten_npp, vung: n.vung, da_ban: rev, chi_tieu: tg,
           dat_pct: pct === null ? null : Math.round(pct * 1000) / 10,
           cham_tien_do: pct !== null && pct * 100 < nhipDuKien * 100 - 3 };   // chậm hơn nhịp dự kiến trên 3 điểm %
});
const chamTienDo = tienDo.filter(t => t.cham_tien_do).sort((a, b) => a.dat_pct - b.dat_pct);

// 4) Mặt hàng 28 ngày gần nhất
const skuRev = skus.map(s => ({ ma: s.ma_sku, ten: s.ten_sp, doanh_thu_28_ngay: sumRange(data.filter(r => r.sku === s.ma_sku), addDay(maxD, -27), maxD) }))
                   .sort((a, b) => a.doanh_thu_28_ngay - b.doanh_thu_28_ngay);

const summary = {
  ngay_bao_cao: key(maxD),
  doanh_thu_ngay: money(yRev),
  so_voi_cung_thu_tuan_truoc_pct: lastWeekSameDay ? Math.round((yRev - lastWeekSameDay) / lastWeekSameDay * 1000) / 10 : null,
  tong_7_ngay: money(sumRange(data, ...w1)),
  tong_7_ngay_truoc: money(sumRange(data, ...w0)),
  top3_npp_7_ngay: byWeek.slice(0, 3).map(p => ({ ten: p.ten, doanh_thu: money(p.tuan_nay) })),
  canh_bao_tut_tren_20pct: canhBao.map(p => ({ ten: p.ten, vung: p.vung, phu_trach: p.phu_trach, thay_doi_pct: p.thay_doi_pct, tuan_truoc: money(p.tuan_truoc), tuan_nay: money(p.tuan_nay) })),
  tien_do_chi_tieu_thang: { thang: ym, nhip_du_kien_pct: Math.round(nhipDuKien * 1000) / 10,
    cham_tien_do: chamTienDo.map(t => ({ ten: t.ten, vung: t.vung, dat_pct: t.dat_pct, da_ban: money(t.da_ban), chi_tieu: money(t.chi_tieu) })) },
  mat_hang_ban_cham_28_ngay: skuRev.slice(0, 2).map(s => ({ ten: s.ten, doanh_thu: money(s.doanh_thu_28_ngay) })),
};

// Văn bản số liệu thô, dùng khi chưa nối AI
const lines = [
  `BÁO CÁO NGÀY ${summary.ngay_bao_cao}`,
  `Doanh thu ngày: ${summary.doanh_thu_ngay} (${summary.so_voi_cung_thu_tuan_truoc_pct}% so với cùng thứ tuần trước)`,
  `7 ngày gần nhất: ${summary.tong_7_ngay} | 7 ngày trước đó: ${summary.tong_7_ngay_truoc}`,
  `⚠️ Nhà phân phối tụt trên 20%: ` + (canhBao.length ? canhBao.map(p => `${p.ten} (${p.thay_doi_pct}%)`).join('; ') : 'không có'),
];
return [{ json: { summary, text: lines.join('\n') } }];
