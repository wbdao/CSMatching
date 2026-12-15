/**
 * CSMatching - Google Apps Script Web App
 * --------------------------------------
 * تصميم مقترح (مُوصى به):
 * - ملف شيت "قاعدة العملاء" (موجود وكبير): للقراءة فقط.
 * - ملف شيت "التطبيق" (جديد): يحتوي Users + Match_Log (قراءة/كتابة).
 *
 * هذا يقلل الحمل على ملف قاعدة العملاء ويتجنب إضافة بيانات تشغيلية عليه.
 */

const CONFIG = {
  // ملف قاعدة العملاء (الموجود) - قراءة فقط
  CUSTOMERS_SPREADSHEET_ID: "1U5mxsJIKZ_eVMlEgSZQBuBNJUEH7zX4Z",
  CUSTOMERS_SHEET_NAME: "قاعده عملاء الشركه",

  // ملف التطبيق (الجديد) - Users + Match_Log
  // اتركه فارغًا "" إذا كان مشروع Apps Script مربوطًا (Bound) بملف شيت التطبيق الجديد.
  APP_SPREADSHEET_ID: "19l96jdsLeRnkmiHnjR-tjMVbbxEQo3TflIGOWaOs7z8",
  USERS_SHEET_NAME: "Users",
  MATCH_LOG_SHEET_NAME: "Match_Log",

  TOKEN_TTL_SECONDS: 60 * 60 * 12, // 12 ساعة
  SEARCH_LIMIT: 25,
  MATCH_TOLERANCE_RULE: "-1 < الفرق < 1",
};

const CUSTOMER_COLUMNS = {
  account: "Account",
  name: "Name",
  warehouseGroup: "Warehouse Group",
  customerGroup: "Customer group",
  eligibleCreditLimit: "Eligible credit limit",
  creditLimit: "Credit limit",
  balance: "Balance",
  paymentSchedule: "Payment schedule",
  worker: "Worker",
  workerName: "Worker Name",
  companyChain: "Company chain",
  segment: "Segment",
  idNumber: "ID number",
  telephone: "Telephone",
  accountStatus: "Account status",
  unifiedName: "الاسم الموحد",
};

const MATCH_LOG_HEADERS = [
  "match_id",
  "created_at",
  "match_date",
  "performed_by_username",
  "performed_by_name",
  "warehouse_group_snapshot",
  "account_code",
  "account_name_snapshot",
  "telephone_snapshot",
  "unified_name_snapshot",
  "worker_name_snapshot",
  "worker_snapshot",
  "account_status_snapshot",
  "customer_group_snapshot",
  "company_chain_snapshot",
  "segment_snapshot",
  "payment_schedule_snapshot",
  "current_address",
  "correct_address",
  "system_debt_balance",
  "customer_books_balance",
  "difference_amount",
  "match_status",
  "tolerance_rule",
  "credit_limit_snapshot",
  "eligible_credit_limit_snapshot",
  "guarantee_description",
  "last_invoice_value",
  "last_invoice_date",
  "followup_whatsapp_numbers",
  "withdrawals_value",
  "collections_value",
  "received_receipt_from_rep",
  "received_system_invoice_from_rep",
  "customer_notes",
  "customer_issues",
  "match_notes",
  "source",
];

function doGet(e) {
  return handleRequest_("GET", e);
}

function doPost(e) {
  return handleRequest_("POST", e);
}

function handleRequest_(method, e) {
  try {
    const req = parseRequest_(method, e);
    const action = String(req.action || "").trim();

    if (!action) {
      return jsonResponse_({ ok: false, message: "Missing action" }, 400);
    }

    // Public actions
    if (action === "login") {
      return jsonResponse_(login_(req));
    }
    if (action === "ping") {
      return jsonResponse_({ ok: true, message: "pong" });
    }

    // Admin-only actions (protected by Script Property: ADMIN_PASSWORD)
    if (action === "setupSheets") {
      requireAdmin_(req);
      return jsonResponse_({ ok: true, message: setupSheets() });
    }

    // Authenticated actions
    const user = requireAuth_(req);
    let result;

    switch (action) {
      case "me":
        result = { ok: true, user: sanitizeUser_(user) };
        break;
      case "searchCustomers":
        result = searchCustomers_(req, user);
        break;
      case "getCustomer":
        result = getCustomer_(req, user);
        break;
      case "saveMatch":
        result = saveMatch_(req, user);
        break;
      default:
        return jsonResponse_({ ok: false, message: `Unknown action: ${action}` }, 400);
    }

    return jsonResponse_(result);
  } catch (err) {
    const status = err && err.statusCode ? err.statusCode : 500;
    const message = err && err.message ? err.message : String(err);
    return jsonResponse_({ ok: false, message: message }, status);
  }
}

function parseRequest_(method, e) {
  const req = {};
  const params = (e && e.parameter) ? e.parameter : {};

  Object.keys(params).forEach((k) => {
    req[k] = params[k];
  });

  if (method === "POST") {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (raw) {
      try {
        const body = JSON.parse(raw);
        if (body && typeof body === "object") {
          Object.keys(body).forEach((k) => {
            req[k] = body[k];
          });
        }
      } catch (err) {
        throw httpError_("Invalid JSON body", 400);
      }
    }
  }

  return req;
}

function jsonResponse_(obj, statusCode) {
  // Apps Script Web Apps do not allow custom HTTP status codes reliably for browser clients.
  // We return status in JSON and use 200 for transport success when possible.
  const payload = Object.assign({}, obj);
  if (statusCode && statusCode !== 200) {
    payload.statusCode = statusCode;
  }
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function httpError_(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode || 500;
  return err;
}

/* =========================
 * Auth
 * ========================= */

function login_(req) {
  const username = normalizeString_(req.username).toLowerCase();
  const password = String(req.password || "").trim();

  if (!username || !password) {
    throw httpError_("اسم المستخدم وكلمة المرور مطلوبان.", 400);
  }

  const usersSheet = getAppSheet_(CONFIG.USERS_SHEET_NAME);
  const users = readSheetObjects_(usersSheet);
  const matched = users.find((u) => {
    const uName = normalizeString_(u.username).toLowerCase();
    const uPass = String(u.password != null && u.password !== "" ? u.password : (u.pin != null ? u.pin : "")).trim();
    const active = parseBooleanLike_(u.is_active, true);
    return uName === username && uPass === password && active;
  });

  if (!matched) {
    throw httpError_("بيانات الدخول غير صحيحة أو المستخدم غير مفعل.", 401);
  }

  const user = buildUserFromRow_(matched);
  const token = createSessionToken_(user.username);

  // Optional: update last_login_at
  try {
    updateUserLastLogin_(usersSheet, username);
  } catch (e) {
    // ignore non-critical failure
  }

  return {
    ok: true,
    token: token,
    user: sanitizeUser_(user),
  };
}

function requireAuth_(req) {
  const token = String(req.token || "").trim();
  if (!token) throw httpError_("الجلسة غير صالحة. يرجى تسجيل الدخول.", 401);

  const username = validateSessionToken_(token);
  if (!username) throw httpError_("انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.", 401);

  const usersSheet = getAppSheet_(CONFIG.USERS_SHEET_NAME);
  const users = readSheetObjects_(usersSheet);
  const matched = users.find((u) => normalizeString_(u.username).toLowerCase() === username.toLowerCase() && parseBooleanLike_(u.is_active, true));

  if (!matched) throw httpError_("المستخدم غير موجود أو غير مفعل.", 401);
  return buildUserFromRow_(matched);
}

function buildUserFromRow_(row) {
  const username = normalizeString_(row.username);
  const displayName = normalizeString_(row.display_name) || username;
  const warehouseGroups = parseWarehouseGroups_(row.warehouse_groups || row.warehouse_group || row["Warehouse Group"]);
  const role = normalizeString_(row.role) || "matcher";

  return {
    username: username,
    displayName: displayName,
    warehouseGroups: warehouseGroups,
    role: role,
    isActive: parseBooleanLike_(row.is_active, true),
  };
}

function sanitizeUser_(user) {
  return {
    username: user.username,
    displayName: user.displayName,
    warehouseGroups: user.warehouseGroups,
    role: user.role || "matcher",
  };
}

function createSessionToken_(username) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const exp = issuedAt + CONFIG.TOKEN_TTL_SECONDS;
  const payload = {
    u: username,
    iat: issuedAt,
    exp: exp,
  };
  const payloadB64 = base64UrlEncode_(JSON.stringify(payload));
  const sig = signPayload_(payloadB64);
  return payloadB64 + "." + sig;
}

function validateSessionToken_(token) {
  const parts = String(token).split(".");
  if (parts.length !== 2) return null;
  const payloadB64 = parts[0];
  const sig = parts[1];
  const expected = signPayload_(payloadB64);
  if (!constantTimeEquals_(sig, expected)) return null;

  let payload;
  try {
    payload = JSON.parse(base64UrlDecode_(payloadB64));
  } catch (e) {
    return null;
  }

  if (!payload || !payload.u || !payload.exp) return null;
  const now = Math.floor(Date.now() / 1000);
  if (now > Number(payload.exp)) return null;
  return String(payload.u);
}

function signPayload_(payloadB64) {
  const secret = getScriptSecret_();
  const bytes = Utilities.computeHmacSha256Signature(payloadB64, secret);
  return base64UrlEncodeBytes_(bytes);
}

function getScriptSecret_() {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty("CSMATCHING_SECRET");
  if (!secret) {
    // Auto-create a secret on first run.
    secret = Utilities.getUuid() + "-" + Utilities.getUuid();
    props.setProperty("CSMATCHING_SECRET", secret);
  }
  return secret;
}

function requireAdmin_(req) {
  const props = PropertiesService.getScriptProperties();
  const configured = String(props.getProperty("ADMIN_PASSWORD") || "");
  if (!configured) {
    throw httpError_("ADMIN_PASSWORD غير مضبوط في Script Properties.", 403);
  }
  const provided = String(req.adminPassword || req.admin_password || "");
  if (!provided || provided !== configured) {
    throw httpError_("غير مصرح. كلمة مرور الأدمن غير صحيحة.", 401);
  }
  return true;
}

function updateUserLastLogin_(usersSheet, usernameLower) {
  const data = usersSheet.getDataRange().getValues();
  if (data.length < 2) return;
  const headers = data[0].map((h) => normalizeString_(h));
  const usernameCol = headers.indexOf("username");
  let lastLoginCol = headers.indexOf("last_login_at");

  if (usernameCol === -1) return;
  if (lastLoginCol === -1) {
    // Do not create structure automatically to avoid surprising sheet edits.
    return;
  }

  for (let i = 1; i < data.length; i++) {
    const rowUsername = normalizeString_(data[i][usernameCol]).toLowerCase();
    if (rowUsername === usernameLower) {
      usersSheet.getRange(i + 1, lastLoginCol + 1).setValue(new Date());
      return;
    }
  }
}

/* =========================
 * Customers (read-only)
 * ========================= */

function searchCustomers_(req, user) {
  const q = normalizeString_(req.q).toLowerCase();
  if (!q) {
    return { ok: true, items: [] };
  }

  const allowedGroups = new Set((user.warehouseGroups || []).map(normalizeKey_));
  const sheet = getCustomersSheet_();
  const rows = readSheetObjects_(sheet);
  const results = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const customer = mapCustomerRow_(row);
    if (!isCustomerAllowed_(customer, allowedGroups)) continue;

    const haystack = [
      customer.account,
      customer.name,
      customer.unifiedName,
      customer.telephone,
      customer.workerName,
    ].map((v) => normalizeString_(v).toLowerCase()).join(" | ");

    if (haystack.indexOf(q) !== -1) {
      results.push(customer);
      if (results.length >= CONFIG.SEARCH_LIMIT) break;
    }
  }

  return { ok: true, items: results };
}

function getCustomer_(req, user) {
  const account = normalizeString_(req.account);
  if (!account) throw httpError_("كود العميل مطلوب.", 400);

  const allowedGroups = new Set((user.warehouseGroups || []).map(normalizeKey_));
  const sheet = getCustomersSheet_();
  const rows = readSheetObjects_(sheet);
  const accountKey = normalizeKey_(account);

  for (let i = 0; i < rows.length; i++) {
    const customer = mapCustomerRow_(rows[i]);
    if (normalizeKey_(customer.account) === accountKey) {
      if (!isCustomerAllowed_(customer, allowedGroups)) {
        throw httpError_("غير مسموح لك بالوصول إلى هذا العميل.", 403);
      }
      return { ok: true, customer: customer };
    }
  }

  throw httpError_("العميل غير موجود.", 404);
}

function mapCustomerRow_(row) {
  return {
    account: getRowValue_(row, CUSTOMER_COLUMNS.account),
    name: getRowValue_(row, CUSTOMER_COLUMNS.name),
    warehouseGroup: getRowValue_(row, CUSTOMER_COLUMNS.warehouseGroup),
    customerGroup: getRowValue_(row, CUSTOMER_COLUMNS.customerGroup),
    eligibleCreditLimit: toNumberOrString_(getRowValue_(row, CUSTOMER_COLUMNS.eligibleCreditLimit)),
    creditLimit: toNumberOrString_(getRowValue_(row, CUSTOMER_COLUMNS.creditLimit)),
    balance: toNumberOrString_(getRowValue_(row, CUSTOMER_COLUMNS.balance)),
    paymentSchedule: getRowValue_(row, CUSTOMER_COLUMNS.paymentSchedule),
    worker: getRowValue_(row, CUSTOMER_COLUMNS.worker),
    workerName: getRowValue_(row, CUSTOMER_COLUMNS.workerName),
    companyChain: getRowValue_(row, CUSTOMER_COLUMNS.companyChain),
    segment: getRowValue_(row, CUSTOMER_COLUMNS.segment),
    idNumber: getRowValue_(row, CUSTOMER_COLUMNS.idNumber),
    telephone: getRowValue_(row, CUSTOMER_COLUMNS.telephone),
    accountStatus: getRowValue_(row, CUSTOMER_COLUMNS.accountStatus),
    unifiedName: getRowValue_(row, CUSTOMER_COLUMNS.unifiedName),
  };
}

function isCustomerAllowed_(customer, allowedGroupsSet) {
  const group = normalizeKey_(customer.warehouseGroup);
  if (!group) return false;
  return allowedGroupsSet.has(group);
}

/* =========================
 * Save Match
 * ========================= */

function saveMatch_(req, user) {
  const match = req.match || {};
  const account = normalizeString_(match.account || (match.customerSnapshot && match.customerSnapshot.account));
  if (!account) throw httpError_("يجب اختيار العميل قبل الحفظ.", 400);

  // Ensure the customer exists and is allowed
  const allowedGroups = new Set((user.warehouseGroups || []).map(normalizeKey_));
  const customersSheet = getCustomersSheet_();
  const customers = readSheetObjects_(customersSheet);
  const customerRow = customers
    .map(mapCustomerRow_)
    .find((c) => normalizeKey_(c.account) === normalizeKey_(account));

  if (!customerRow) throw httpError_("العميل غير موجود.", 404);
  if (!isCustomerAllowed_(customerRow, allowedGroups)) throw httpError_("غير مسموح لك بحفظ مطابقة لهذا العميل.", 403);

  const systemDebtBalance = toNumberRequired_(match.systemDebtBalance, "مديونية العميل بالسيستم");
  const customerBooksBalance = toNumberRequired_(match.customerBooksBalance, "رصيد الشركة لدى دفاتر العميل");
  const matchNotes = normalizeString_(match.matchNotes);
  if (!matchNotes) throw httpError_("ملاحظات المطابقة مطلوبة.", 400);

  // Server-side authoritative calculation
  const differenceAmount = roundTo_(systemDebtBalance - customerBooksBalance, 2);
  const matchStatus = (differenceAmount > -1 && differenceAmount < 1) ? "مطابق" : "غير مطابق";

  const matchLogSheet = getOrCreateSheet_(CONFIG.MATCH_LOG_SHEET_NAME);
  ensureSheetHeaders_(matchLogSheet, MATCH_LOG_HEADERS);

  const matchId = generateMatchId_();
  const createdAt = new Date();
  const matchDate = normalizeString_(match.matchDate) ? new Date(match.matchDate) : createdAt;

  const rowObject = {
    match_id: matchId,
    created_at: createdAt,
    match_date: isValidDate_(matchDate) ? matchDate : createdAt,
    performed_by_username: user.username,
    performed_by_name: user.displayName || user.username,
    warehouse_group_snapshot: customerRow.warehouseGroup || "",
    account_code: customerRow.account || account,
    account_name_snapshot: customerRow.name || "",
    telephone_snapshot: customerRow.telephone || "",
    unified_name_snapshot: customerRow.unifiedName || "",
    worker_name_snapshot: customerRow.workerName || "",
    worker_snapshot: customerRow.worker || "",
    account_status_snapshot: customerRow.accountStatus || "",
    customer_group_snapshot: customerRow.customerGroup || "",
    company_chain_snapshot: customerRow.companyChain || "",
    segment_snapshot: customerRow.segment || "",
    payment_schedule_snapshot: customerRow.paymentSchedule || "",
    current_address: normalizeString_(match.currentAddress),
    correct_address: normalizeString_(match.correctAddress),
    system_debt_balance: systemDebtBalance,
    customer_books_balance: customerBooksBalance,
    difference_amount: differenceAmount,
    match_status: matchStatus,
    tolerance_rule: CONFIG.MATCH_TOLERANCE_RULE,
    credit_limit_snapshot: toNumberOrString_(customerRow.creditLimit),
    eligible_credit_limit_snapshot: toNumberOrString_(customerRow.eligibleCreditLimit),
    guarantee_description: normalizeString_(match.guaranteeDescription),
    last_invoice_value: toNullableNumber_(match.lastInvoiceValue),
    last_invoice_date: normalizeString_(match.lastInvoiceDate),
    followup_whatsapp_numbers: normalizeString_(match.followupWhatsappNumbers),
    withdrawals_value: toNullableNumber_(match.withdrawalsValue),
    collections_value: toNullableNumber_(match.collectionsValue),
    received_receipt_from_rep: normalizeString_(match.receivedReceiptFromRep),
    received_system_invoice_from_rep: normalizeString_(match.receivedSystemInvoiceFromRep),
    customer_notes: normalizeString_(match.customerNotes),
    customer_issues: normalizeString_(match.customerIssues),
    match_notes: matchNotes,
    source: normalizeString_(match.source) || "web",
  };

  appendObjectRow_(matchLogSheet, MATCH_LOG_HEADERS, rowObject);

  return {
    ok: true,
    matchId: matchId,
    matchStatus: matchStatus,
    differenceAmount: differenceAmount,
    message: "تم حفظ المطابقة بنجاح.",
  };
}

/* =========================
 * Sheet helpers
 * ========================= */

function getCustomersSpreadsheet_() {
  if (!CONFIG.CUSTOMERS_SPREADSHEET_ID) {
    throw httpError_("CUSTOMERS_SPREADSHEET_ID غير مضبوط في الإعدادات.", 500);
  }
  return SpreadsheetApp.openById(CONFIG.CUSTOMERS_SPREADSHEET_ID);
}

function getAppSpreadsheet_() {
  // إذا كان السكربت مربوطًا (Bound) بملف شيت التطبيق الجديد، اترك APP_SPREADSHEET_ID فارغًا.
  if (CONFIG.APP_SPREADSHEET_ID && String(CONFIG.APP_SPREADSHEET_ID).trim()) {
    return SpreadsheetApp.openById(String(CONFIG.APP_SPREADSHEET_ID).trim());
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  throw httpError_("لم يتم تحديد ملف شيت التطبيق. اضبط APP_SPREADSHEET_ID أو اربط السكربت بملف شيت التطبيق.", 500);
}

function getSheet_(name) {
  return getAppSheet_(name);
}

function getAppSheet_(name) {
  const ss = getAppSpreadsheet_();
  const sheet = ss.getSheetByName(name);
  if (!sheet) {
    const tabs = ss.getSheets().map(function (s) { return s.getName(); }).join(", ");
    throw httpError_('لم يتم العثور على تبويب "' + name + '" داخل ملف التطبيق (' + ss.getName() + '). التبويبات الموجودة: ' + tabs, 500);
  }
  return sheet;
}

function getCustomersSheet_() {
  const ss = getCustomersSpreadsheet_();
  const sheet = ss.getSheetByName(CONFIG.CUSTOMERS_SHEET_NAME);
  if (!sheet) {
    const tabs = ss.getSheets().map(function (s) { return s.getName(); }).join(", ");
    throw httpError_('لم يتم العثور على تبويب العملاء "' + CONFIG.CUSTOMERS_SHEET_NAME + '" داخل ملف قاعدة العملاء (' + ss.getName() + '). التبويبات الموجودة: ' + tabs, 500);
  }
  return sheet;
}

function getOrCreateSheet_(name) {
  const ss = getAppSpreadsheet_();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function ensureSheetHeaders_(sheet, headers) {
  const lastCol = Math.max(sheet.getLastColumn(), headers.length);
  const existing = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const isEmpty = existing.every((v) => normalizeString_(v) === "");
  if (isEmpty) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    return;
  }

  // Ensure all required headers exist (append missing at end only).
  const current = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map((h) => normalizeString_(h));
  const missing = headers.filter((h) => current.indexOf(h) === -1);
  if (missing.length) {
    sheet.getRange(1, current.length + 1, 1, missing.length).setValues([missing]);
  }
}

function readSheetObjects_(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map((h) => normalizeString_(h));
  const rows = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const obj = { __rowNumber: i + 1 };
    let hasValue = false;
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c] || `col_${c + 1}`;
      const value = row[c];
      obj[key] = value;
      if (!hasValue && value !== "" && value !== null && value !== undefined) hasValue = true;
    }
    if (hasValue) rows.push(obj);
  }
  return rows;
}

function appendObjectRow_(sheet, preferredHeaders, rowObject) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map((h) => normalizeString_(h));
  const row = headers.map((h) => {
    if (Object.prototype.hasOwnProperty.call(rowObject, h)) return rowObject[h];
    // Fallback for cases where header order differs and preferred headers were appended.
    return "";
  });
  sheet.appendRow(row);
}

/* =========================
 * Utility helpers
 * ========================= */

function getRowValue_(row, columnName) {
  if (!row || !columnName) return "";
  if (Object.prototype.hasOwnProperty.call(row, columnName)) return row[columnName];

  // Try loose match for minor header spacing differences
  const target = normalizeKey_(columnName);
  for (var key in row) {
    if (normalizeKey_(key) === target) return row[key];
  }
  return "";
}

function normalizeString_(v) {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function normalizeKey_(v) {
  return normalizeString_(v)
    .toLowerCase()
    .replace(/[\u200f\u200e]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseWarehouseGroups_(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeString_).filter(Boolean);
  }
  const s = normalizeString_(value);
  if (!s) return [];
  return s.split(/[,\n;|]+/).map((x) => normalizeString_(x)).filter(Boolean);
}

function parseBooleanLike_(value, defaultValue) {
  if (value === true || value === false) return value;
  const s = normalizeString_(value).toLowerCase();
  if (!s) return defaultValue;
  if (["true", "1", "yes", "y", "نعم", "active"].indexOf(s) !== -1) return true;
  if (["false", "0", "no", "n", "لا", "inactive"].indexOf(s) !== -1) return false;
  return defaultValue;
}

function toNumberOrString_(value) {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "number") return value;
  const s = String(value).replace(/,/g, "").trim();
  if (!s) return "";
  const n = Number(s);
  return Number.isFinite(n) ? n : String(value).trim();
}

function toNumberRequired_(value, fieldLabel) {
  const n = toNullableNumber_(value);
  if (n === null) throw httpError_(`${fieldLabel} مطلوب ويجب أن يكون رقمًا.`, 400);
  return n;
}

function toNullableNumber_(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const s = String(value).replace(/,/g, "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function roundTo_(num, decimals) {
  const p = Math.pow(10, decimals);
  return Math.round((num + Number.EPSILON) * p) / p;
}

function isValidDate_(d) {
  return d instanceof Date && !isNaN(d.getTime());
}

function generateMatchId_() {
  const tz = Session.getScriptTimeZone() || "UTC";
  const stamp = Utilities.formatDate(new Date(), tz, "yyyyMMdd-HHmmss");
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `MATCH-${stamp}-${rand}`;
}

function base64UrlEncode_(str) {
  const bytes = Utilities.newBlob(str).getBytes();
  return base64UrlEncodeBytes_(bytes);
}

function base64UrlEncodeBytes_(bytes) {
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/g, "");
}

function base64UrlDecode_(b64url) {
  let b64 = String(b64url).replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4) b64 += "=";
  const bytes = Utilities.base64Decode(b64);
  return Utilities.newBlob(bytes).getDataAsString();
}

function constantTimeEquals_(a, b) {
  a = String(a || "");
  b = String(b || "");
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/* =========================
 * Optional one-time setup helpers (run manually from Apps Script editor)
 * ========================= */

function setupSheets() {
  const ss = getAppSpreadsheet_();

  let users = ss.getSheetByName(CONFIG.USERS_SHEET_NAME);
  if (!users) users = ss.insertSheet(CONFIG.USERS_SHEET_NAME);
  ensureSheetHeaders_(users, ["username", "password", "display_name", "warehouse_groups", "is_active", "role", "last_login_at"]);

  let log = ss.getSheetByName(CONFIG.MATCH_LOG_SHEET_NAME);
  if (!log) log = ss.insertSheet(CONFIG.MATCH_LOG_SHEET_NAME);
  ensureSheetHeaders_(log, MATCH_LOG_HEADERS);

  return "Sheets are ready: Users, Match_Log";
}

function createDemoUser() {
  const ss = getAppSpreadsheet_();
  const users = ss.getSheetByName(CONFIG.USERS_SHEET_NAME) || ss.insertSheet(CONFIG.USERS_SHEET_NAME);
  ensureSheetHeaders_(users, ["username", "password", "display_name", "warehouse_groups", "is_active", "role", "last_login_at"]);
  users.appendRow(["matcher1", "123456", "محاسب المطابقة 1", "WH1,WH2", true, "matcher", ""]);
  return "Demo user created: matcher1 / 123456 (change it)";
}
