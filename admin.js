const express = require('express');
const db = require('../config/store');
const adminAuth = require('../middleware/adminAuth');

const router = express.Router();
router.use(adminAuth);

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

const PAGE_STYLE = `
  body { font-family: Tahoma, Arial, sans-serif; direction: rtl; background: #f0f4f8; color:#1e293b; padding: 30px; }
  table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 12px; overflow: hidden; }
  th, td { padding: 12px 16px; text-align: right; border-bottom: 1px solid #e9edf2; font-size: 14px; }
  th { background: #0a3d62; color: #fff; }
  tr:hover { background: #f8fafc; }
  a { color: #0a3d62; }
  .badge { padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: bold; }
  .badge.pending { background:#fef3c7; color:#92400e; }
  .badge.approved { background:#d1fae5; color:#065f46; }
  .badge.rejected { background:#fee2e2; color:#991b1b; }
  .card { background:#fff; border-radius: 16px; padding: 25px; margin-bottom: 20px; }
  .field { margin-bottom: 10px; }
  .field b { display:inline-block; min-width: 160px; }
  .files a { display:inline-block; margin-left: 12px; margin-bottom: 8px; background:#e9edf2; padding:6px 14px; border-radius:20px; text-decoration:none; font-size:13px; }
  form.status { display:inline; }
  select, button { padding: 6px 10px; border-radius: 8px; border: 1px solid #e2e8f0; }
`;

router.get('/', (req, res) => {
  const rows = db.getAll();
  const items = rows.map((r) => `
    <tr>
      <td>${r.id}</td>
      <td>${escapeHtml(r.track_code)}</td>
      <td>${escapeHtml(r.company_name)}</td>
      <td>${escapeHtml(r.province)}</td>
      <td>${escapeHtml(r.mobile)}</td>
      <td><span class="badge ${r.status}">${escapeHtml(r.status)}</span></td>
      <td>${escapeHtml(r.created_at)}</td>
      <td><a href="/admin/${r.id}">مشاهده</a></td>
    </tr>
  `).join('');

  res.send(`<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="UTF-8">
    <title>پنل مدیریت ثبت‌نام‌ها</title><style>${PAGE_STYLE}</style></head>
    <body>
      <h1>ثبت‌نام‌های دریافتی (${rows.length})</h1>
      <table>
        <thead><tr><th>#</th><th>کد پیگیری</th><th>نام شرکت</th><th>استان</th><th>موبایل</th><th>وضعیت</th><th>تاریخ</th><th></th></tr></thead>
        <tbody>${items || '<tr><td colspan="8">هنوز ثبت‌نامی وجود ندارد.</td></tr>'}</tbody>
      </table>
    </body></html>`);
});

router.get('/:id', (req, res) => {
  const row = db.getById(req.params.id);
  if (!row) return res.status(404).send('یافت نشد');

  const specialties = row.specialties || [];
  const amenities = row.amenities || [];
  const files = row.files || {};

  const fileLinks = Object.entries(files)
    .map(([field, filePath]) => `<a href="/uploads/${encodeURIComponent(row.track_code)}/${encodeURIComponent(filePath.split('/').pop())}" target="_blank">${escapeHtml(field)}</a>`)
    .join('');

  res.send(`<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="UTF-8">
    <title>${escapeHtml(row.company_name)} — ${escapeHtml(row.track_code)}</title><style>${PAGE_STYLE}</style></head>
    <body>
      <p><a href="/admin">&larr; بازگشت به لیست</a></p>
      <div class="card">
        <h1>${escapeHtml(row.company_name)} <span class="badge ${row.status}">${escapeHtml(row.status)}</span></h1>
        <div class="field"><b>کد پیگیری:</b> ${escapeHtml(row.track_code)}</div>
        <div class="field"><b>نام تجاری:</b> ${escapeHtml(row.brand_name)}</div>
        <div class="field"><b>کد ثبت ملی:</b> ${escapeHtml(row.national_id)}</div>
        <div class="field"><b>کد اقتصادی:</b> ${escapeHtml(row.economic_code)}</div>
        <div class="field"><b>تاریخ تاسیس:</b> ${escapeHtml(row.established_date)}</div>
        <div class="field"><b>نوع شرکت:</b> ${escapeHtml(row.company_type)}</div>
        <div class="field"><b>وبسایت:</b> ${escapeHtml(row.website)}</div>
        <div class="field"><b>استان:</b> ${escapeHtml(row.province)}</div>
        <div class="field"><b>آدرس:</b> ${escapeHtml(row.address)}</div>
        <div class="field"><b>کدپستی:</b> ${escapeHtml(row.postal_code)}</div>
        <div class="field"><b>تلفن:</b> ${escapeHtml(row.phone)}</div>
        <div class="field"><b>موبایل:</b> ${escapeHtml(row.mobile)}</div>
        <div class="field"><b>ایمیل:</b> ${escapeHtml(row.email)}</div>
        <div class="field"><b>واتساپ:</b> ${escapeHtml(row.whatsapp)}</div>
        <div class="field"><b>تخصص‌ها:</b> ${specialties.map(escapeHtml).join('، ')}</div>
        <div class="field"><b>امکانات:</b> ${amenities.map(escapeHtml).join('، ')}</div>
        <div class="field"><b>نمایش تعرفه:</b> ${escapeHtml(row.price_display)}</div>
        <div class="field"><b>کد تخفیف:</b> ${escapeHtml(row.discount_code)}</div>
        <div class="field files"><b>مدارک:</b><br>${fileLinks}</div>
        <form class="status" method="post" action="/admin/${row.id}/status">
          <b>تغییر وضعیت:</b>
          <select name="status">
            <option value="pending" ${row.status === 'pending' ? 'selected' : ''}>در انتظار بررسی</option>
            <option value="approved" ${row.status === 'approved' ? 'selected' : ''}>تایید شده</option>
            <option value="rejected" ${row.status === 'rejected' ? 'selected' : ''}>رد شده</option>
          </select>
          <button type="submit">ذخیره</button>
        </form>
      </div>
    </body></html>`);
});

router.post('/:id/status', express.urlencoded({ extended: false }), (req, res) => {
  const { status } = req.body;
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).send('وضعیت نامعتبر');
  }
  db.updateStatus(req.params.id, status);
  res.redirect(`/admin/${req.params.id}`);
});

module.exports = router;
