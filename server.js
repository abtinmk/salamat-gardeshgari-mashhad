require('dotenv').config();

const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');

const submitRouter = require('./routes/submit');
const adminRouter = require('./routes/admin');
const adminAuth = require('./middleware/adminAuth');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Temporary diagnostic logging — shows every incoming request in the terminal.
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// Public: the form itself
app.use(express.static(path.join(__dirname, 'public')));

// API: form submission (multipart/form-data, handled inside the router)
app.use('/api', submitRouter);

// Admin: dashboard + status updates (Basic Auth protected inside admin.js)
app.use('/admin', adminRouter);

// Uploaded files are only reachable by an authenticated admin
app.use('/uploads', adminAuth, express.static(path.join(__dirname, UPLOAD_DIR)));

// Friendly error handling for multer (e.g. file too large)
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ success: false, errors: [`خطای آپلود فایل: ${err.message}`] });
  }
  if (err) {
    console.error(err);
    return res.status(500).json({ success: false, errors: ['خطای داخلی سرور'] });
  }
  next();
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Admin panel: http://localhost:${PORT}/admin`);
});
