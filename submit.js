const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');

const db = require('../config/store');
const { sendMail } = require('../config/mailer');

const router = express.Router();

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

// Files are held in memory just long enough to validate the whole
// submission, then written to disk under the generated track code.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB per file (gallery zip is the largest at 20MB)
});

const FILE_FIELDS = [
  { name: 'logo', maxCount: 1 },
  { name: 'license', maxCount: 1 },
  { name: 'insurance', maxCount: 1 },
  { name: 'tariffs', maxCount: 1 },
  { name: 'doctors_list', maxCount: 1 },
  { name: 'gallery', maxCount: 1 },
  { name: 'introduction', maxCount: 1 }, // optional
];

const REQUIRED_FILE_FIELDS = FILE_FIELDS
  .map((f) => f.name)
  .filter((name) => name !== 'introduction');

const REQUIRED_TEXT_FIELDS = [
  'company_name', 'brand_name', 'national_id', 'established_date', 'company_type',
  'province', 'address', 'postal_code', 'phone', 'mobile', 'email',
];

function toArray(value) {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

function generateTrackCode() {
  const yy = new Date().getFullYear() % 100;
  const rand = crypto.randomInt(1000, 9999);
  return `HT-${yy}-${rand}`;
}

function uniqueTrackCode() {
  let code;
  do {
    code = generateTrackCode();
  } while (db.trackCodeExists(code));
  return code;
}

function safeExt(originalName) {
  const ext = path.extname(originalName || '').toLowerCase();
  // keep it short and predictable; drop anything weird
  return /^\.[a-z0-9]{1,6}$/.test(ext) ? ext : '';
}

router.post('/submit', upload.fields(FILE_FIELDS), async (req, res) => {
  const errors = [];
  const body = req.body || {};
  const files = req.files || {};

  for (const field of REQUIRED_TEXT_FIELDS) {
    if (!body[field] || !String(body[field]).trim()) {
      errors.push(`فیلد "${field}" الزامی است.`);
    }
  }

  for (const field of REQUIRED_FILE_FIELDS) {
    if (!files[field] || files[field].length === 0) {
      errors.push(`فایل "${field}" الزامی است.`);
    }
  }

  const specialties = toArray(body.specialties);
  if (specialties.length === 0) {
    errors.push('حداقل یک تخصص باید انتخاب شود.');
  }

  const termsAccepted = body.terms_accepted === 'on' || body.terms_accepted === 'true';
  if (!termsAccepted) {
    errors.push('پذیرش قوانین الزامی است.');
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, errors });
  }

  const trackCode = uniqueTrackCode();
  const submissionDir = path.join(UPLOAD_DIR, trackCode);
  fs.mkdirSync(submissionDir, { recursive: true });

  const storedFiles = {};
  for (const field of Object.keys(files)) {
    const file = files[field][0];
    const filename = `${field}${safeExt(file.originalname)}`;
    const destPath = path.join(submissionDir, filename);
    fs.writeFileSync(destPath, file.buffer);
    storedFiles[field] = destPath;
  }

  const amenities = toArray(body.amenities);

  db.insert({
    track_code: trackCode,
    company_name: body.company_name,
    brand_name: body.brand_name,
    national_id: body.national_id,
    economic_code: body.economic_code || null,
    established_date: body.established_date,
    company_type: body.company_type,
    website: body.website || null,
    province: body.province,
    address: body.address,
    postal_code: body.postal_code,
    phone: body.phone,
    mobile: body.mobile,
    email: body.email,
    whatsapp: body.whatsapp || null,
    specialties,
    amenities,
    price_display: body.price_display || null,
    discount_code: body.discount_code || null,
    terms_accepted: true,
    files: storedFiles,
  });

  res.json({ success: true, trackCode });

  // Fire-and-forget notification emails — never block or fail the response on mail issues.
  const adminTo = process.env.MAIL_TO;
  if (adminTo) {
    sendMail({
      to: adminTo,
      subject: `ثبت‌نام جدید: ${body.company_name} (${trackCode})`,
      text: [
        `کد پیگیری: ${trackCode}`,
        `نام شرکت: ${body.company_name}`,
        `نام تجاری: ${body.brand_name}`,
        `استان: ${body.province}`,
        `ایمیل: ${body.email}`,
        `موبایل: ${body.mobile}`,
        `تخصص‌ها: ${specialties.join(', ')}`,
      ].join('\n'),
    });
  }

  if (body.email) {
    sendMail({
      to: body.email,
      subject: `ثبت درخواست عضویت شما - کد پیگیری ${trackCode}`,
      text: [
        `با سلام،`,
        `درخواست عضویت "${body.company_name}" با موفقیت ثبت شد.`,
        `کد پیگیری شما: ${trackCode}`,
        `مدارک شما ظرف ۴۸ ساعت کاری بررسی خواهد شد.`,
      ].join('\n'),
    });
  }
});

module.exports = router;
