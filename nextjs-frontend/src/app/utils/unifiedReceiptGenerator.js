let jsPDF;
try {
  jsPDF = require('jspdf').jsPDF;
} catch (error) {
  console.warn('jsPDF not available:', error.message);
}

// Strapi REST helpers (plain fetch — no TypeScript imports)
const STRAPI_URL = (process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/$/, '');
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN || '';

async function strapiGet(endpoint, params = {}) {
  const url = new URL(`${STRAPI_URL}/api/${endpoint}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${STRAPI_API_TOKEN}` },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Strapi GET /${endpoint} → ${res.status}`);
  return res.json();
}

function strapiMediaUrl(field) {
  if (!field) return null;
  const url = field.url || null;
  if (!url) return null;
  if (url.startsWith('http')) return url.split('?')[0];
  return `${STRAPI_URL}${url.split('?')[0]}`;
}

// ─────────────────────────────────────────────────────────────
// COLOUR PALETTE
// ─────────────────────────────────────────────────────────────
const C = {
  navy:       [13,  27,  62],   // deep navy  – header bg
  navyMid:    [25,  55, 109],   // mid navy   – section titles
  navyLight:  [41,  98, 175],   // light navy – accent stripe
  white:      [255, 255, 255],
  offWhite:   [250, 251, 253],  // alternating row bg
  labelGray:  [100, 116, 139],  // muted label text
  bodyDark:   [15,  23,  42],   // main body text
  border:     [214, 222, 235],  // subtle border
  green:      [22, 163,  74],   // status badge
  totalBg:    [13,  27,  62],   // same as navy for total bar
  footerBg:   [244, 246, 250],
};

// ─────────────────────────────────────────────────────────────
// MAIN EXPORT
// ─────────────────────────────────────────────────────────────
async function generateBlueHeaderReceiptPDF(paymentData, registrationData, receiptSettings = null) {
  if (!jsPDF) throw new Error('jsPDF not available');

  if (!receiptSettings) receiptSettings = await getReceiptSettings();

  const doc   = new jsPDF({ unit: 'mm', format: 'a4' });
  const PW    = doc.internal.pageSize.getWidth();   // 210
  const PH    = doc.internal.pageSize.getHeight();  // 297
  const ML    = 14;   // margin left
  const MR    = 14;   // margin right
  const CW    = PW - ML - MR;  // content width

  // ── 1. HEADER ──────────────────────────────────────────────
  const logoData = await getFooterLogo();
  await drawHeader(doc, PW, ML, MR, receiptSettings, paymentData, logoData);

  // ── 2. CONFERENCE TITLE STRIPE ─────────────────────────────
  let y = 38;
  y = drawConferenceStripe(doc, y, PW, ML, MR, receiptSettings);

  // ── 3. TWO-COLUMN INFO BLOCK ───────────────────────────────
  y = drawTwoColumnBlock(doc, y, PW, ML, MR, CW, paymentData, registrationData);

  // ── 4. ADDITIONAL DETAILS TABLE ────────────────────────────
  y = drawAdditionalDetails(doc, y, PW, ML, MR, CW, registrationData);

  // ── 5. TOTAL BAR (pinned near bottom) ──────────────────────
  // Reserve space at bottom: totalBar(18) + footer(14) + gap(4)
  const BOTTOM_RESERVED = 36;
  const totalBarY  = PH - BOTTOM_RESERVED;
  const footerY    = totalBarY + 18;

  drawTotalBar(doc, totalBarY, PW, ML, MR, paymentData);
  drawFooter(doc, footerY, PW, PH, receiptSettings);

  return Buffer.from(doc.output('arraybuffer'));
}

// ─────────────────────────────────────────────────────────────
// SECTION RENDERERS
// ─────────────────────────────────────────────────────────────

async function drawHeader(doc, PW, ML, MR, receiptSettings, paymentData, logoData) {
  // Gradient-style header (3 bands)
  fillRect(doc, 0, 0, PW, 8,  C.navy);
  fillRect(doc, 0, 8, PW, 12, C.navyMid);
  fillRect(doc, 0, 20, PW, 8, C.navy);

  // Logo OR company name (left side of header)
  let logoEmbedded = false;
  if (logoData?.url) {
    try {
      let logoUrl = logoData.url;
      // Strip any stale query params (Strapi v5 appends ?updatedAt=)
      logoUrl = logoUrl.split('?')[0];
      const res = await fetch(logoUrl);
      if (res.ok) {
        const buf = await res.arrayBuffer();
        const b64 = Buffer.from(buf).toString('base64');
        const fmt = logoUrl.toLowerCase().includes('.jpg') || logoUrl.toLowerCase().includes('.jpeg') ? 'JPEG' : 'PNG';
        // Logo: max 55mm wide, 14mm tall, vertically centred in 28mm header
        const logoW = 55;
        const logoH = 14;
        const logoY = (28 - logoH) / 2;
        doc.addImage(`data:image/${fmt.toLowerCase()};base64,${b64}`, fmt, ML, logoY, logoW, logoH);
        logoEmbedded = true;
        console.log('✅ Logo embedded in PDF header');
      }
    } catch (e) {
      console.error('❌ Logo embedding failed:', e.message);
    }
  }

  // Fallback: company name text if no logo
  if (!logoEmbedded) {
    setFont(doc, 'helvetica', 'bold', 13, C.white);
    doc.text(receiptSettings.companyName || 'Intelli Global Conferences', ML, 16);
  }

  // "PAYMENT RECEIPT" label (right)
  setFont(doc, 'helvetica', 'bold', 10, C.white);
  doc.text('PAYMENT RECEIPT', PW - MR, 13, { align: 'right' });

  // Date (right, smaller)
  const dateStr = formatDateShort(paymentData.clientDate || paymentData.paymentDate);
  setFont(doc, 'helvetica', 'normal', 7.5, [180, 200, 230]);
  doc.text(dateStr, PW - MR, 19, { align: 'right' });

  // Thin accent line below header
  setDrawColor(doc, C.navyLight);
  doc.setLineWidth(0.6);
  doc.line(0, 28, PW, 28);
}

function drawConferenceStripe(doc, y, PW, ML, MR, receiptSettings) {
  fillRect(doc, 0, y, PW, 10, [235, 240, 250]);
  setFont(doc, 'helvetica', 'bold', 9.5, C.navyMid);
  doc.text(receiptSettings.conferenceTitle || 'International Conference 2027', ML, y + 6.8);

  // Right-aligned "Official Receipt"
  setFont(doc, 'helvetica', 'italic', 7.5, C.labelGray);
  doc.text('Official Receipt', PW - MR, y + 6.8, { align: 'right' });

  // bottom border
  setDrawColor(doc, C.border);
  doc.setLineWidth(0.3);
  doc.line(0, y + 10, PW, y + 10);

  return y + 15;
}

function drawTwoColumnBlock(doc, y, PW, ML, MR, CW, paymentData, registrationData) {
  const colW  = (CW - 6) / 2;   // 6mm gap
  const leftX = ML;
  const rightX = ML + colW + 6;

  // Section headers
  drawSectionTitle(doc, 'Payment Information',   leftX,  y, colW);
  drawSectionTitle(doc, 'Registrant Details',    rightX, y, colW);
  y += 7;

  const paymentRows = [
    ['Transaction ID',  paymentData.transactionId  || 'N/A'],
    ['Order ID',        paymentData.orderId         || 'N/A'],
    ['Payment Method',  paymentData.paymentMethod   || 'PayPal'],
    ['Payment Date',    formatDateShort(paymentData.clientDate || paymentData.paymentDate)],
    ['Status',          paymentData.status          || 'COMPLETED'],
  ];

  const registrantRows = [
    ['Registration ID', registrationData.registrationId || 'N/A'],
    ['Full Name',       getFullName(registrationData)],
    ['Email',           getEmail(registrationData)],
    ['Phone',           getPhone(registrationData)],
    ['Country',         getCountry(registrationData)],
  ];

  const leftEndY  = drawInfoRows(doc, paymentRows,     leftX,  y, colW, true);
  const rightEndY = drawInfoRows(doc, registrantRows,  rightX, y, colW, false);

  // Vertical divider
  const divX = ML + colW + 3;
  setDrawColor(doc, C.border);
  doc.setLineWidth(0.25);
  doc.line(divX, y - 2, divX, Math.max(leftEndY, rightEndY) + 2);

  return Math.max(leftEndY, rightEndY) + 8;
}

function drawAdditionalDetails(doc, y, PW, ML, MR, CW, registrationData) {
  drawSectionTitle(doc, 'Registration & Accommodation Details', ML, y, CW);
  y += 7;

  const rows = [
    ['Registration Type',     getRegistrationTypeDisplay(registrationData)],
    ['Postal Address',        getAddress(registrationData)],
    ['No. of Participants',   String(registrationData.numberOfParticipants || 1)],
    ['Accompanying Persons',  String(registrationData.numberOfAccompanyingPersons || 0)],
    ['Accommodation Type',    registrationData.accommodationType    || 'N/A'],
    ['No. of Nights',         String(registrationData.accommodationNights || 0)],
    ['Check-In Date',         registrationData.checkInDate          || 'N/A'],
    ['Check-Out Date',        registrationData.checkOutDate         || 'N/A'],
  ];

  // Full-width label + value rows (alternating background)
  const LABEL_W = 55;
  const ROW_PAD = 2.5;
  const MIN_ROW_H = 8;

  rows.forEach(([label, value], i) => {
    // Calculate row height needed
    setFont(doc, 'helvetica', 'normal', 8, C.bodyDark);
    const wrappedLines = doc.splitTextToSize(String(value), CW - LABEL_W - 4);
    const rowH = Math.max(MIN_ROW_H, wrappedLines.length * 4.8 + ROW_PAD * 2);

    // Alternating row bg
    if (i % 2 === 0) {
      fillRect(doc, ML, y, CW, rowH, C.offWhite);
    }

    // Row border
    setDrawColor(doc, C.border);
    doc.setLineWidth(0.15);
    doc.rect(ML, y, CW, rowH);

    // Label cell bg
    fillRect(doc, ML, y, LABEL_W, rowH, [225, 232, 245]);

    // Label text
    setFont(doc, 'helvetica', 'bold', 7.8, C.navyMid);
    doc.text(label, ML + 3, y + rowH / 2 + 1.2);

    // Vertical divider between label and value
    setDrawColor(doc, C.border);
    doc.setLineWidth(0.15);
    doc.line(ML + LABEL_W, y, ML + LABEL_W, y + rowH);

    // Value text (with wrapping)
    setFont(doc, 'helvetica', 'normal', 8, C.bodyDark);
    doc.text(wrappedLines, ML + LABEL_W + 3, y + ROW_PAD + 4);

    y += rowH;
  });

  return y + 8;
}

function drawTotalBar(doc, y, PW, ML, MR, paymentData) {
  // Dark bar
  fillRect(doc, 0, y, PW, 18, C.totalBg);

  // Left label
  setFont(doc, 'helvetica', 'bold', 10, C.white);
  doc.text('TOTAL AMOUNT PAID', ML, y + 11.5);

  // Right amount – larger
  const amount = `${paymentData.currency || 'USD'}  ${Number(paymentData.amount || 0).toFixed(2)}`;
  setFont(doc, 'helvetica', 'bold', 15, [134, 239, 172]); // soft green
  doc.text(amount, PW - MR, y + 12, { align: 'right' });

  // Thin gold accent line above bar
  setDrawColor(doc, [180, 150, 60]);
  doc.setLineWidth(0.4);
  doc.line(0, y, PW, y);
}

function drawFooter(doc, y, PW, PH, receiptSettings) {
  fillRect(doc, 0, y, PW, PH - y, C.footerBg);

  // Top border
  setDrawColor(doc, C.border);
  doc.setLineWidth(0.25);
  doc.line(0, y, PW, y);

  const email = receiptSettings.contactInformation?.supportEmail || 'contactus@intelliglobalconferences.com';
  setFont(doc, 'helvetica', 'normal', 7.5, C.labelGray);
  doc.text(`For support: ${email}  •  This is an official payment receipt.`, PW / 2, y + 6, { align: 'center' });

  setFont(doc, 'helvetica', 'italic', 6.5, [180, 190, 210]);
  doc.text('Generated by Intelli Global Conference Management System', PW / 2, y + 11, { align: 'center' });
}

// ─────────────────────────────────────────────────────────────
// SHARED DRAWING HELPERS
// ─────────────────────────────────────────────────────────────

/**
 * Draw a list of [label, value] rows with alternating stripes.
 * Handles multi-line values automatically.
 * Returns the Y position after the last row.
 */
function drawInfoRows(doc, rows, x, y, colW, isLeft) {
  const LABEL_W   = 34;
  const ROW_PAD   = 2.2;
  const MIN_ROW_H = 7.5;

  rows.forEach(([label, value], i) => {
    const valW = colW - LABEL_W - 4;
    setFont(doc, 'helvetica', 'normal', 7.8, C.bodyDark);
    const lines = doc.splitTextToSize(String(value), valW);
    const rowH  = Math.max(MIN_ROW_H, lines.length * 4.6 + ROW_PAD * 2);

    // Row background (alternating)
    if (i % 2 === 0) {
      fillRect(doc, x, y, colW, rowH, C.offWhite);
    }

    // Row border
    setDrawColor(doc, C.border);
    doc.setLineWidth(0.15);
    doc.rect(x, y, colW, rowH);

    // Special: status badge
    if (label === 'Status') {
      // Label
      setFont(doc, 'helvetica', 'bold', 7.2, C.labelGray);
      doc.text(label, x + 2, y + rowH / 2 + 1);

      // Green badge
      const bx = x + LABEL_W + 1;
      const bw = doc.getTextWidth(String(value)) + 6;
      fillRect(doc, bx, y + 1.5, bw, rowH - 3, C.green);
      setFont(doc, 'helvetica', 'bold', 7, C.white);
      doc.text(String(value), bx + 3, y + rowH / 2 + 1.2);
    } else {
      // Label
      setFont(doc, 'helvetica', 'bold', 7.2, C.labelGray);
      doc.text(label, x + 2, y + ROW_PAD + 4);

      // Value
      setFont(doc, 'helvetica', 'normal', 7.8, C.bodyDark);
      doc.text(lines, x + LABEL_W + 2, y + ROW_PAD + 4);
    }

    y += rowH;
  });

  return y;
}

function drawSectionTitle(doc, title, x, y, w) {
  // Left accent bar
  fillRect(doc, x, y, 2.5, 5.5, C.navyLight);

  setFont(doc, 'helvetica', 'bold', 8.5, C.navyMid);
  doc.text(title.toUpperCase(), x + 5, y + 4.2);

  // Underline full width
  setDrawColor(doc, C.border);
  doc.setLineWidth(0.25);
  doc.line(x, y + 6, x + w, y + 6);
}

// ─────────────────────────────────────────────────────────────
// TINY UTILITIES
// ─────────────────────────────────────────────────────────────
function fillRect(doc, x, y, w, h, rgb) {
  doc.setFillColor(...rgb);
  doc.rect(x, y, w, h, 'F');
}

function setFont(doc, family, style, size, rgb) {
  doc.setFont(family, style);
  doc.setFontSize(size);
  doc.setTextColor(...rgb);
}

function setDrawColor(doc, rgb) {
  doc.setDrawColor(...rgb);
}

// ─────────────────────────────────────────────────────────────
// DATA HELPERS
// ─────────────────────────────────────────────────────────────
function getRegistrationTypeDisplay(r) {
  if (r.sponsorType)              return `Sponsorship – ${r.sponsorType}`;
  if (r.selectedRegistrationName) return r.selectedRegistrationName;
  if (r.registrationType)         return r.registrationType;
  if (r.selectedType?.name)       return r.selectedType.name;
  return 'Regular Registration';
}

function getFullName(r) {
  if (r.fullName) return r.fullName;
  const t = r.title       || r.personalDetails?.title       || '';
  const f = r.firstName   || r.personalDetails?.firstName   || '';
  const l = r.lastName    || r.personalDetails?.lastName    || '';
  return `${t} ${f} ${l}`.replace(/\s+/g, ' ').trim() || 'N/A';
}
function getEmail(r)   { return r.email   || r.personalDetails?.email   || 'N/A'; }
function getPhone(r)   { return r.phone   || r.phoneNumber || r.personalDetails?.phone || r.personalDetails?.phoneNumber || 'N/A'; }
function getCountry(r) { return r.country || r.personalDetails?.country || 'N/A'; }
function getAddress(r) {
  return r.fullPostalAddress || r.address
    || r.personalDetails?.fullPostalAddress || r.personalDetails?.address || 'N/A';
}

function formatDateShort(ds) {
  if (!ds) ds = new Date().toISOString();
  try {
    return new Date(ds).toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: '2-digit',
    });
  } catch { return ds; }
}

// ─────────────────────────────────────────────────────────────
// STRAPI HELPERS
// ─────────────────────────────────────────────────────────────
async function getReceiptSettings() {
  try {
    const res = await strapiGet('receipt-setting');
    const raw = res?.data;
    if (!raw) return getDefaultReceiptSettings();
    return {
      conferenceTitle: raw.conferenceTitle || 'International Business Conference 2027',
      companyName: raw.companyName || 'Intelli Global Conferences',
      contactInformation: {
        supportEmail: raw.supportEmail || 'contactus@intelliglobalconferences.com',
        contactPhone: raw.contactPhone || '',
      },
      emailSettings: {
        senderEmail: raw.senderEmail || 'contactus@intelliglobalconferences.com',
        senderName: raw.senderName || 'Intelli Global Conferences',
        emailSubjectLine: raw.emailSubjectLine || '',
      },
      receiptTemplate: { useBlueHeader: true },
    };
  } catch { return getDefaultReceiptSettings(); }
}

async function getFooterLogo() {
  try {
    const res = await strapiGet('site-setting', {
      'populate[0]': 'footerLogo',
      'populate[1]': 'logo',
    });
    const raw = res?.data;
    if (!raw) return null;
    if (raw.footerLogo?.url) return { url: strapiMediaUrl(raw.footerLogo), alt: raw.footerLogo.alternativeText || 'Logo' };
    if (raw.logo?.url) return { url: strapiMediaUrl(raw.logo), alt: raw.logo.alternativeText || 'Logo' };
    return null;
  } catch { return null; }
}

function getDefaultReceiptSettings() {
  return {
    conferenceTitle: 'International Business Conference 2027',
    companyName: 'Intelli Global Conferences',
    contactInformation: { supportEmail: 'contactus@intelliglobalconferences.com' },
  };
}

module.exports = { generateBlueHeaderReceiptPDF, getReceiptSettings, getFooterLogo };