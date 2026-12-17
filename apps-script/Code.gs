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
  // Spreadsheet IDs are deployment configuration, not source code. Set them
  // in Project Settings > Script Properties. Keeping them out of the repo
  // avoids publishing identifiers for sensitive customer/app workbooks.
  CUSTOMERS_SPREADSHEET_ID_PROPERTY: "CUSTOMERS_SPREADSHEET_ID",
  CUSTOMERS_SHEET_NAME_PROPERTY: "CUSTOMERS_SHEET_NAME",
  DEFAULT_CUSTOMERS_SHEET_NAME: "قاعده عملاء الشركه",

  // Leave APP_SPREADSHEET_ID unset when this script is bound to the app
  // workbook; set it only for a standalone script.
  APP_SPREADSHEET_ID_PROPERTY: "APP_SPREADSHEET_ID",
  USERS_SHEET_NAME: "Users",
  MATCH_LOG_SHEET_NAME: "Match_Log",
  AUDIT_LOG_SHEET_NAME: "Audit_Log",

  TOKEN_TTL_SECONDS: 60 * 60 * 12, // 12 ساعة
  SEARCH_LIMIT: 25,
  MATCH_TOLERANCE_RULE: "-1 < الفرق < 1",
  LOGIN_MAX_FAILED_ATTEMPTS: 10,
  LOGIN_LOCKOUT_SECONDS: 15 * 60,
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

const USER_HEADERS = [
  "username",
  "password",
  "password_hash",
  "display_name",
  "warehouse_groups",
  "is_active",
  "role",
  "last_login_at",
  "token_version",
];

const MATCH_LOG_HEADERS = [
  "match_id",
  "client_request_id",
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
  "original_system_balance_snapshot",
  "system_balance_edited",
  "system_balance_edit_reason",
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
  "visit_latitude",
  "visit_longitude",
  "visit_location_accuracy_m",
  "report_photo_url",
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
      case "logout":
        result = logout_(user);
        break;
      case "searchCustomers":
        result = searchCustomers_(req, user);
        break;
      case "getCustomer":
        result = getCustomer_(req, user);
        break;
      case "customerIndex":
        result = customerIndex_(user);
        break;
      case "saveMatch":
        result = saveMatch_(req, user);
        break;
      case "listMatches":
        result = listMatches_(req, user);
        break;
      case "getReportPhoto":
        result = getReportPhoto_(req, user);
        break;
      case "dashboardMetrics":
        result = dashboardMetrics_(user);
        break;
      case "customerWorklist":
        result = customerWorklist_(req, user);
        break;
      case "movementsIndex":
        result = movementsIndex_(req, user);
        break;
      case "customerMovements":
        result = customerMovements_(req, user);
        break;
      case "adminListAuditLog":
        requireAdminUser_(user);
        result = adminListAuditLog_(req);
        break;
      case "adminListUsers":
        requireAdminUser_(user);
        result = adminListUsers_();
        break;
      case "adminCreateUser":
        requireAdminUser_(user);
        result = adminCreateUser_(req, user);
        break;
      case "adminUpdateUser":
        requireAdminUser_(user);
        result = adminUpdateUser_(req, user);
        break;
      case "adminResetUserPassword":
        requireAdminUser_(user);
        result = adminResetUserPassword_(req, user);
        break;
      case "adminDeleteUser":
        requireAdminUser_(user);
        result = adminDeleteUser_(req, user);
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

  assertLoginNotLocked_(username);

  const usersSheet = getAppSheet_(CONFIG.USERS_SHEET_NAME);
  const users = readSheetObjects_(usersSheet);
  const activeMatches = users.filter((u) => {
    return normalizeString_(u.username).toLowerCase() === username &&
      parseBooleanLike_(u.is_active, false);
  });

  if (activeMatches.length > 1) {
    throw httpError_("يوجد أكثر من مستخدم مفعّل بنفس اسم المستخدم في تبويب Users. راجع إعدادات المستخدمين.", 500);
  }

  const matched = activeMatches[0];
  if (!matched || !verifyUserPassword_(matched, username, password)) {
    recordFailedLogin_(username);
    throw httpError_("بيانات الدخول غير صحيحة أو المستخدم غير مفعل.", 401);
  }

  clearFailedLogins_(username);
  const user = buildUserFromRow_(matched);
  const token = createSessionToken_(user);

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

function verifyUserPassword_(row, username, password) {
  const storedHash = normalizeString_(row.password_hash);
  if (storedHash) {
    const parts = storedHash.split("$");
    if (parts.length !== 3 || parts[0] !== "hmac-sha256" || !parts[1] || !parts[2]) {
      return false;
    }
    const expected = hashPasswordWithSalt_(username, password, parts[1]);
    return constantTimeEquals_(expected, storedHash);
  }

  // Plaintext passwords are no longer accepted; accounts without a hash
  // must have their password reset by the admin.
  return false;
}

function hashPasswordWithSalt_(username, password, salt) {
  // The HMAC key lives in Script Properties, not in the Users sheet. A copy
  // of the sheet alone therefore does not enable offline password guessing.
  // Rotating CSMATCHING_SECRET invalidates both sessions and password
  // hashes, so treat it as a long-lived deployment secret.
  const material = "password:v1:" + salt + ":" +
    normalizeString_(username).toLowerCase() + ":" + String(password || "");
  const bytes = Utilities.computeHmacSha256Signature(material, getScriptSecret_());
  const hex = bytes.map((b) => {
    const value = b < 0 ? b + 256 : b;
    return ("0" + value.toString(16)).slice(-2);
  }).join("");
  return "hmac-sha256$" + salt + "$" + hex;
}

/**
 * Manual admin helper: run from the Apps Script editor, then paste the
 * returned value into the user's password_hash cell and clear password.
 * Do not expose this as a Web App action.
 */
function hashPasswordForUser(username, password) {
  const salt = Utilities.getUuid().replace(/-/g, "");
  return hashPasswordWithSalt_(username, password, salt);
}

function loginFailureCacheKey_(username) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    normalizeString_(username).toLowerCase(),
    Utilities.Charset.UTF_8
  );
  const hex = bytes.map((b) => {
    const value = b < 0 ? b + 256 : b;
    return ("0" + value.toString(16)).slice(-2);
  }).join("");
  return "login_fail_" + hex;
}

function assertLoginNotLocked_(username) {
  const count = Number(CacheService.getScriptCache().get(loginFailureCacheKey_(username)) || 0);
  if (count >= CONFIG.LOGIN_MAX_FAILED_ATTEMPTS) {
    throw httpError_("تم إيقاف محاولات الدخول مؤقتًا بسبب تكرار كلمة مرور خاطئة. حاول مرة أخرى بعد 15 دقيقة.", 429);
  }
}

function recordFailedLogin_(username) {
  const cache = CacheService.getScriptCache();
  const key = loginFailureCacheKey_(username);
  const count = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(count), CONFIG.LOGIN_LOCKOUT_SECONDS);
}

function clearFailedLogins_(username) {
  CacheService.getScriptCache().remove(loginFailureCacheKey_(username));
}

function requireAuth_(req) {
  const token = String(req.token || "").trim();
  if (!token) throw httpError_("الجلسة غير صالحة. يرجى تسجيل الدخول.", 401);

  const payload = validateSessionToken_(token);
  if (!payload) throw httpError_("انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.", 401);

  const usersSheet = getAppSheet_(CONFIG.USERS_SHEET_NAME);
  const users = readSheetObjects_(usersSheet);
  const activeMatches = users.filter((u) => {
    return normalizeString_(u.username).toLowerCase() === String(payload.u).toLowerCase() &&
      parseBooleanLike_(u.is_active, false);
  });

  if (activeMatches.length > 1) {
    throw httpError_("يوجد أكثر من مستخدم مفعّل بنفس اسم المستخدم في تبويب Users. راجع إعدادات المستخدمين.", 500);
  }
  if (!activeMatches.length) throw httpError_("المستخدم غير موجود أو غير مفعل.", 401);

  const user = buildUserFromRow_(activeMatches[0]);
  if (Number(payload.tv || 0) !== Number(user.tokenVersion || 0)) {
    throw httpError_("انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.", 401);
  }
  return user;
}

function logout_(user) {
  // Incrementing token_version revokes every token issued before logout,
  // including copies that may still exist in another browser.
  incrementUserTokenVersion_(user.username);
  return { ok: true, message: "تم تسجيل الخروج." };
}

function incrementUserTokenVersion_(username) {
  const sheet = getAppSheet_(CONFIG.USERS_SHEET_NAME);
  ensureSheetHeaders_(sheet, USER_HEADERS);
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return;
  const headers = data[0].map((h) => normalizeHeader_(h));
  const usernameCol = headers.indexOf("username");
  const tokenVersionCol = headers.indexOf("token_version");
  if (usernameCol === -1 || tokenVersionCol === -1) return;

  for (let i = 1; i < data.length; i++) {
    if (normalizeString_(data[i][usernameCol]).toLowerCase() === normalizeString_(username).toLowerCase()) {
      const current = Number(data[i][tokenVersionCol] || 0);
      sheet.getRange(i + 1, tokenVersionCol + 1).setValue((Number.isFinite(current) ? current : 0) + 1);
      return;
    }
  }
}

function buildUserFromRow_(row) {
  const username = normalizeString_(row.username);
  const displayName = normalizeString_(row.display_name) || username;
  const warehouseGroups = parseWarehouseGroups_(row.warehouse_groups || row.warehouse_group || row["Warehouse Group"]);
  const role = normalizeRole_(row.role);
  const tokenVersion = Number(row.token_version || 0);

  return {
    username: username,
    displayName: displayName,
    warehouseGroups: warehouseGroups,
    role: role,
    isActive: parseBooleanLike_(row.is_active, false),
    tokenVersion: Number.isFinite(tokenVersion) ? tokenVersion : 0,
  };
}

function sanitizeUser_(user) {
  return {
    username: user.username,
    displayName: user.displayName,
    warehouseGroups: user.warehouseGroups,
    role: normalizeRole_(user.role),
    isActive: Boolean(user.isActive),
  };
}

/* =========================
 * User management (admin only)
 * ========================= */

function requireAdminUser_(user) {
  if (!user || normalizeRole_(user.role) !== "admin") {
    throw httpError_("هذه العملية متاحة لحسابات الأدمن فقط.", 403);
  }
  return true;
}

function normalizeRole_(role) {
  const normalized = normalizeString_(role).toLowerCase();
  if (normalized === "admin") return "admin";
  if (normalized === "supervisor") return "supervisor";
  return "matcher";
}

function canViewAllMatches_(user) {
  const role = normalizeRole_(user && user.role);
  return role === "admin" || role === "supervisor";
}

function validateManagedUsername_(value) {
  const username = normalizeString_(value).toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username)) {
    throw httpError_("اسم المستخدم يجب أن يكون من 3 إلى 40 حرفًا إنجليزيًا أو رقمًا، ويمكن استخدام النقطة والشرطة والشرطة السفلية.", 400);
  }
  return username;
}

function validateManagedPassword_(value, username) {
  const password = String(value || "").trim();
  if (password.length < 10 || password.length > 128 ||
      !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw httpError_(
      "كلمة المرور يجب أن تكون 10 أحرف على الأقل وتحتوي على حروف وأرقام.", 400);
  }
  if (password.toLowerCase() === normalizeString_(username).toLowerCase()) {
    throw httpError_("كلمة المرور لا يمكن أن تكون نفس اسم المستخدم.", 400);
  }
  return password;
}

function validateManagedDisplayName_(value) {
  const displayName = normalizeString_(value);
  if (!displayName || displayName.length > 100) {
    throw httpError_("اسم العرض مطلوب وبحد أقصى 100 حرف.", 400);
  }
  return displayName;
}

function validateManagedWarehouseGroups_(value) {
  const rawGroups = parseWarehouseGroups_(value);
  const seen = new Set();
  const groups = [];
  rawGroups.forEach((group) => {
    const clean = normalizeString_(group).replace(/\s+/g, " ");
    const key = normalizeGroupKey_(clean);
    if (!key || seen.has(key)) return;
    if (clean.length > 30 || !/^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u.test(clean)) {
      throw httpError_("صيغة مجموعة مخزن غير صالحة: " + clean, 400);
    }
    seen.add(key);
    groups.push(clean);
  });
  if (!groups.length) {
    throw httpError_("حدد مجموعة مخزن واحدة على الأقل للمستخدم.", 400);
  }
  if (groups.length > 50) {
    throw httpError_("عدد مجموعات المخازن أكبر من الحد المسموح.", 400);
  }
  return groups;
}

function validateManagedRole_(value) {
  const role = normalizeString_(value).toLowerCase();
  if (role === "admin") {
    throw httpError_("لا يمكن إنشاء أو تعيين أدمن آخر؛ الأدوار المتاحة هي محاسب أو مشرف فقط.", 400);
  }
  if (role !== "supervisor" && role !== "matcher") {
    throw httpError_("الدور يجب أن يكون محاسبًا (matcher) أو مشرفًا (supervisor).", 400);
  }
  return role;
}

function getUsersSheetForAdmin_() {
  const sheet = getAppSheet_(CONFIG.USERS_SHEET_NAME);
  ensureSheetHeaders_(sheet, USER_HEADERS);
  return sheet;
}

function publicAdminUser_(row) {
  const user = buildUserFromRow_(row);
  let lastLoginAt = "";
  if (row.last_login_at instanceof Date) {
    lastLoginAt = row.last_login_at.toISOString();
  } else {
    lastLoginAt = normalizeString_(row.last_login_at);
  }
  return {
    username: user.username,
    displayName: user.displayName,
    warehouseGroups: user.warehouseGroups,
    role: normalizeRole_(user.role),
    isActive: Boolean(user.isActive),
    lastLoginAt: lastLoginAt,
    hasPasswordHash: Boolean(normalizeString_(row.password_hash)),
    hasLegacyPassword: Boolean(normalizeString_(row.password)),
  };
}

function readManagedUsers_(sheet) {
  return readSheetObjects_(sheet)
    .filter((row) => normalizeString_(row.username))
    .map((row) => ({ row: row, user: publicAdminUser_(row) }));
}

function findManagedUser_(entries, username) {
  const target = normalizeString_(username).toLowerCase();
  const matches = entries.filter((entry) => entry.user.username.toLowerCase() === target);
  if (matches.length > 1) {
    throw httpError_("يوجد أكثر من صف بنفس اسم المستخدم في تبويب Users. راجع البيانات يدويًا قبل التعديل.", 409);
  }
  return matches[0] || null;
}

function countActiveAdmins_(entries) {
  return entries.filter((entry) => entry.user.isActive && entry.user.role === "admin").length;
}

function assertManagedUserChangeAllowed_(actor, target, nextRole, nextIsActive, isDelete) {
  const isSelf = actor.username.toLowerCase() === target.username.toLowerCase();
  const removesAdminAccess = target.isActive && target.role === "admin" &&
    (isDelete || !nextIsActive || nextRole !== "admin");

  if (isSelf && isDelete) {
    throw httpError_("لا يمكنك حذف حسابك الحالي.", 400);
  }
  if (isSelf && !nextIsActive) {
    throw httpError_("لا يمكنك تعطيل حسابك الحالي.", 400);
  }
  if (isSelf && target.role === "admin" && nextRole !== "admin") {
    throw httpError_("لا يمكنك إزالة صلاحية الأدمن من حسابك الحالي.", 400);
  }
  return removesAdminAccess;
}

function assertNotLastActiveAdmin_(entries, removesAdminAccess) {
  if (removesAdminAccess && countActiveAdmins_(entries) <= 1) {
    throw httpError_("لا يمكن تعطيل أو حذف أو تخفيض صلاحية آخر أدمن مفعّل في النظام.", 400);
  }
}

function setManagedUserCell_(sheet, rowNumber, header, value) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    .map((h) => normalizeHeader_(h));
  const col = headers.indexOf(normalizeHeader_(header));
  if (col === -1) throw httpError_("عمود المستخدمين المطلوب غير موجود: " + header, 500);
  sheet.getRange(rowNumber, col + 1).setValue(sanitizeSheetCellValue_(value));
}

function withUserManagementLock_(callback) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function adminListUsers_() {
  const sheet = getUsersSheetForAdmin_();
  const users = readManagedUsers_(sheet).map((entry) => entry.user);
  const roleRank = { admin: 0, supervisor: 1, matcher: 2 };
  users.sort((a, b) => {
    if (a.role !== b.role) return (roleRank[a.role] ?? 2) - (roleRank[b.role] ?? 2);
    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
    return a.displayName.localeCompare(b.displayName, "ar");
  });
  return { ok: true, users: users };
}

function adminCreateUser_(req, actor) {
  const input = req.user && typeof req.user === "object" ? req.user : req;
  const username = validateManagedUsername_(input.username);
  const displayName = validateManagedDisplayName_(input.displayName || input.display_name);
  const warehouseGroups = validateManagedWarehouseGroups_(input.warehouseGroups || input.warehouse_groups);
  const role = validateManagedRole_(input.role || "matcher");
  const isActive = parseBooleanLike_(input.isActive != null ? input.isActive : input.is_active, true);
  const password = validateManagedPassword_(input.password, username);

  return withUserManagementLock_(function () {
    const sheet = getUsersSheetForAdmin_();
    const entries = readManagedUsers_(sheet);
    if (findManagedUser_(entries, username)) {
      throw httpError_("اسم المستخدم موجود بالفعل.", 409);
    }

    appendObjectRow_(sheet, USER_HEADERS, {
      username: username,
      password: "",
      password_hash: hashPasswordForUser(username, password),
      display_name: displayName,
      warehouse_groups: warehouseGroups.join(","),
      is_active: isActive,
      role: role,
      last_login_at: "",
      token_version: 0,
    });

    appendAuditLog_(actor, "user_created", "user", username, {
      displayName: displayName, role: role, isActive: isActive,
      warehouseGroups: warehouseGroups,
    });
    const created = findManagedUser_(readManagedUsers_(sheet), username);
    return {
      ok: true,
      message: "تم إنشاء المستخدم بنجاح.",
      user: created ? created.user : null,
    };
  });
}

function adminUpdateUser_(req, actor) {
  const input = req.user && typeof req.user === "object" ? req.user : req;
  const username = validateManagedUsername_(input.username);
  const displayName = validateManagedDisplayName_(input.displayName || input.display_name);
  const warehouseGroups = validateManagedWarehouseGroups_(input.warehouseGroups || input.warehouse_groups);
  const requestedRole = normalizeString_(input.role || "matcher").toLowerCase();
  const isActive = parseBooleanLike_(input.isActive != null ? input.isActive : input.is_active, false);

  return withUserManagementLock_(function () {
    const sheet = getUsersSheetForAdmin_();
    const entries = readManagedUsers_(sheet);
    const targetEntry = findManagedUser_(entries, username);
    if (!targetEntry) throw httpError_("المستخدم غير موجود.", 404);
    // The existing main admin keeps the admin role; no other account can
    // be promoted to admin. New/edited accounts are accountant or supervisor.
    const role = targetEntry.user.role === "admin" && requestedRole === "admin"
      ? "admin"
      : validateManagedRole_(requestedRole);

    const removesAdminAccess = assertManagedUserChangeAllowed_(
      actor, targetEntry.user, role, isActive, false
    );
    assertNotLastActiveAdmin_(entries, removesAdminAccess);

    const rowNumber = targetEntry.row.__rowNumber;
    setManagedUserCell_(sheet, rowNumber, "display_name", displayName);
    setManagedUserCell_(sheet, rowNumber, "warehouse_groups", warehouseGroups.join(","));
    setManagedUserCell_(sheet, rowNumber, "role", role);
    setManagedUserCell_(sheet, rowNumber, "is_active", isActive);

    // Revoke existing sessions when access is reduced. Group and role
    // changes are also read fresh on every authenticated request.
    if (!isActive || (targetEntry.user.role === "admin" && role !== "admin")) {
      incrementUserTokenVersion_(username);
    }

    appendAuditLog_(actor, "user_updated", "user", username, {
      before: {
        displayName: targetEntry.user.displayName,
        role: targetEntry.user.role,
        isActive: targetEntry.user.isActive,
        warehouseGroups: targetEntry.user.warehouseGroups,
      },
      after: {
        displayName: displayName, role: role, isActive: isActive,
        warehouseGroups: warehouseGroups,
      },
    });
    const updated = findManagedUser_(readManagedUsers_(sheet), username);
    return {
      ok: true,
      message: "تم تحديث المستخدم بنجاح.",
      user: updated ? updated.user : null,
    };
  });
}

function adminResetUserPassword_(req, actor) {
  const username = validateManagedUsername_(req.username);
  const password = validateManagedPassword_(req.newPassword || req.password, username);

  return withUserManagementLock_(function () {
    const sheet = getUsersSheetForAdmin_();
    const entries = readManagedUsers_(sheet);
    const targetEntry = findManagedUser_(entries, username);
    if (!targetEntry) throw httpError_("المستخدم غير موجود.", 404);

    const rowNumber = targetEntry.row.__rowNumber;
    setManagedUserCell_(sheet, rowNumber, "password_hash", hashPasswordForUser(username, password));
    setManagedUserCell_(sheet, rowNumber, "password", "");
    incrementUserTokenVersion_(username);
    clearFailedLogins_(username);
    appendAuditLog_(actor, "user_password_reset", "user", username, {});

    return {
      ok: true,
      message: actor.username.toLowerCase() === username
        ? "تم تغيير كلمة المرور. ستحتاج إلى تسجيل الدخول مرة أخرى."
        : "تمت إعادة تعيين كلمة المرور وإلغاء جلسات المستخدم الحالية.",
    };
  });
}

function adminDeleteUser_(req, actor) {
  const username = validateManagedUsername_(req.username);

  return withUserManagementLock_(function () {
    const sheet = getUsersSheetForAdmin_();
    const entries = readManagedUsers_(sheet);
    const targetEntry = findManagedUser_(entries, username);
    if (!targetEntry) throw httpError_("المستخدم غير موجود.", 404);

    const removesAdminAccess = assertManagedUserChangeAllowed_(
      actor, targetEntry.user, targetEntry.user.role, targetEntry.user.isActive, true
    );
    assertNotLastActiveAdmin_(entries, removesAdminAccess);

    const deletedUser = targetEntry.user;
    sheet.deleteRow(targetEntry.row.__rowNumber);
    clearFailedLogins_(username);
    appendAuditLog_(actor, "user_deleted", "user", username, {
      displayName: deletedUser.displayName,
      role: deletedUser.role,
      warehouseGroups: deletedUser.warehouseGroups,
    });
    return { ok: true, message: "تم حذف المستخدم بنجاح." };
  });
}

function createSessionToken_(user) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const exp = issuedAt + CONFIG.TOKEN_TTL_SECONDS;
  const payload = {
    u: user.username,
    tv: Number(user.tokenVersion || 0),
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
  return payload;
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
  if (!provided || !constantTimeEquals_(provided, configured)) {
    throw httpError_("غير مصرح. كلمة مرور الأدمن غير صحيحة.", 401);
  }
  return true;
}

function updateUserLastLogin_(usersSheet, usernameLower) {
  const data = usersSheet.getDataRange().getValues();
  if (data.length < 2) return;
  const headers = data[0].map((h) => normalizeHeader_(h));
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

function findHeaderIndex_(headers, wantedHeader) {
  const wanted = normalizeHeader_(wantedHeader);
  let index = headers.indexOf(wanted);
  if (index !== -1) return index;
  // Tolerate header spelling variants in the customer database such as
  // "CustomerGroup", "Customer-Group" or extra spaces/underscores.
  const compact = (value) => normalizeHeader_(value).replace(/_/g, "");
  const wantedCompact = compact(wantedHeader);
  for (let i = 0; i < headers.length; i++) {
    if (compact(headers[i]) === wantedCompact) return i;
  }
  return -1;
}

function getCustomerSheetLayout_() {
  const sheet = getCustomersSheet_();
  const lastRow = sheet.getLastRow();
  const lastColumn = sheet.getLastColumn();
  const headers = lastColumn > 0
    ? sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map((h) => normalizeHeader_(h))
    : [];
  const columnIndex = {};
  Object.keys(CUSTOMER_COLUMNS).forEach((field) => {
    columnIndex[field] = findHeaderIndex_(headers, CUSTOMER_COLUMNS[field]);
  });
  return { sheet: sheet, lastRow: lastRow, lastColumn: lastColumn, columnIndex: columnIndex };
}

function readCustomerColumn_(layout, field) {
  const index = layout.columnIndex[field];
  if (index === -1 || layout.lastRow < 2) return null;
  return layout.sheet.getRange(2, index + 1, layout.lastRow - 1, 1).getValues();
}

function readCustomerByRowNumber_(layout, rowNumber) {
  const values = layout.sheet.getRange(rowNumber, 1, 1, layout.lastColumn).getValues()[0];
  const customer = {};
  Object.keys(CUSTOMER_COLUMNS).forEach((field) => {
    const idx = layout.columnIndex[field];
    customer[field] = idx === -1 ? "" : values[idx];
  });
  return mapCustomerRow_(customer);
}

function searchCustomers_(req, user) {
  const q = normalizeSearchText_(req.q);
  if (!q) {
    return { ok: true, items: [], hasMore: false };
  }

  const allowedGroups = new Set((user.warehouseGroups || []).map(normalizeGroupKey_));
  const layout = getCustomerSheetLayout_();
  if (layout.lastRow < 2) return { ok: true, items: [], hasMore: false, limit: CONFIG.SEARCH_LIMIT };

  // Read only the searchable columns (6 instead of the full customer row),
  // then load full rows for the page of results only.
  const searchFields = ["account", "name", "unifiedName", "telephone", "workerName"];
  const columns = {};
  searchFields.concat(["warehouseGroup"]).forEach((field) => {
    columns[field] = readCustomerColumn_(layout, field);
  });
  const cell = (field, i) => columns[field] ? columns[field][i][0] : "";

  const matchedRowNumbers = [];
  let hasMore = false;
  for (let i = 0; i < layout.lastRow - 1; i++) {
    const warehouseGroup = normalizeString_(cell("warehouseGroup", i));
    if (!allowedGroups.has(normalizeGroupKey_(warehouseGroup))) continue;
    const haystack = normalizeSearchText_(
      searchFields.map((field) => cell(field, i)).join(" | "));
    if (haystack.indexOf(q) === -1) continue;
    if (matchedRowNumbers.length >= CONFIG.SEARCH_LIMIT) {
      hasMore = true;
      break;
    }
    matchedRowNumbers.push(i + 2);
  }

  const results = matchedRowNumbers.map((rowNumber) =>
    readCustomerByRowNumber_(layout, rowNumber));
  return { ok: true, items: results, hasMore: hasMore, limit: CONFIG.SEARCH_LIMIT };
}

function customerIndex_(user) {
  const allowedGroups = new Set((user.warehouseGroups || []).map(normalizeGroupKey_));
  const layout = getCustomerSheetLayout_();
  const fields = Object.keys(CUSTOMER_COLUMNS);
  const columns = {};
  fields.forEach((field) => { columns[field] = readCustomerColumn_(layout, field); });
  const items = [];
  for (let i = 0; i < layout.lastRow - 1; i++) {
    const row = {};
    fields.forEach((field) => {
      row[field] = columns[field] ? columns[field][i][0] : "";
    });
    if (!normalizeIdentifier_(row.account)) continue;
    if (!allowedGroups.has(normalizeGroupKey_(row.warehouseGroup))) continue;
    items.push(mapCustomerRow_(row));
  }
  return { ok: true, items: items, syncedAt: new Date().toISOString() };
}

function getCustomer_(req, user) {
  const account = normalizeString_(req.account);
  if (!account) throw httpError_("كود العميل مطلوب.", 400);

  const customer = findAllowedCustomer_(account, user);
  return { ok: true, customer: customer };
}

function findCustomerRowNumbersByAccount_(layout, account) {
  const accountIndex = layout.columnIndex.account;
  if (accountIndex === -1 || layout.lastRow < 2) return [];

  // Fast path: let Sheets find exact account cells server-side instead of
  // downloading the whole customer base. Fall back to a single-column scan
  // when TextFinder is unavailable or finds nothing (for example when the
  // account is stored as a number and leading zeros differ).
  try {
    if (typeof layout.sheet.createTextFinder === "function") {
      const ranges = layout.sheet.createTextFinder(account)
        .matchCase(false)
        .matchEntireCell(true)
        .findAll();
      const rowNumbers = [];
      ranges.forEach((range) => {
        if (range.getColumn() === accountIndex + 1 && range.getRow() > 1) {
          rowNumbers.push(range.getRow());
        }
      });
      if (rowNumbers.length) return rowNumbers;
    }
  } catch (err) {
    // Fall through to the column scan below.
  }

  const accountKey = normalizeKey_(account);
  const accounts = readCustomerColumn_(layout, "account");
  const rowNumbers = [];
  if (!accounts) return rowNumbers;
  for (let i = 0; i < accounts.length; i++) {
    if (normalizeKey_(accounts[i][0]) === accountKey) rowNumbers.push(i + 2);
  }
  return rowNumbers;
}

function findAllowedCustomer_(account, user) {
  const allowedGroups = new Set((user.warehouseGroups || []).map(normalizeGroupKey_));
  const layout = getCustomerSheetLayout_();
  const rowNumbers = findCustomerRowNumbersByAccount_(layout, account);
  const matches = rowNumbers.map((rowNumber) =>
    readCustomerByRowNumber_(layout, rowNumber));

  if (!matches.length) throw httpError_("العميل غير موجود.", 404);

  const allowedMatches = matches.filter((customer) => isCustomerAllowed_(customer, allowedGroups));
  if (!allowedMatches.length) {
    throw httpError_("غير مسموح لك بالوصول إلى هذا العميل.", 403);
  }
  if (allowedMatches.length > 1) {
    throw httpError_("يوجد أكثر من عميل بنفس الكود ضمن صلاحياتك. راجع تكرار Account في قاعدة العملاء قبل المتابعة.", 409);
  }
  return allowedMatches[0];
}

function mapCustomerRow_(row) {
  return {
    account: normalizeIdentifier_(row.account),
    name: normalizeString_(row.name),
    warehouseGroup: normalizeString_(row.warehouseGroup),
    customerGroup: normalizeString_(row.customerGroup),
    eligibleCreditLimit: toNumberOrString_(row.eligibleCreditLimit),
    creditLimit: toNumberOrString_(row.creditLimit),
    balance: toNumberOrString_(row.balance),
    paymentSchedule: normalizeString_(row.paymentSchedule),
    worker: normalizeIdentifier_(row.worker),
    workerName: normalizeString_(row.workerName),
    companyChain: normalizeString_(row.companyChain),
    segment: normalizeString_(row.segment),
    idNumber: normalizeIdentifier_(row.idNumber),
    telephone: normalizeIdentifier_(row.telephone),
    accountStatus: normalizeString_(row.accountStatus),
    unifiedName: normalizeString_(row.unifiedName),
  };
}

function isCustomerAllowed_(customer, allowedGroupsSet) {
  const group = normalizeGroupKey_(customer.warehouseGroup);
  if (!group) return false;
  return allowedGroupsSet.has(group);
}

/* =========================
 * Save Match
 * ========================= */


// صورة المحضر الموقّع: تُحفظ في مجلد Drive خاص (يُنشأ تلقائيًا أول مرة،
// أو مجلد محدد في Script Property باسم REPORT_PHOTOS_FOLDER_ID).
// الصورة تبقى خاصة بحساب مالك السكربت؛ شارك المجلد يدويًا لمن يحتاج الاطلاع.
function saveReportPhoto_(dataUrl, accountCode, matchId) {
  const match = String(dataUrl || "").match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw httpError_("صورة المحضر غير صالحة.", 400);
  if (match[2].length > 3500000) {
    throw httpError_("صورة المحضر كبيرة جدًا. صوّرها من جديد أو قلّل حجمها.", 400);
  }
  const mime = match[1];
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const folderId = getScriptProperty_("REPORT_PHOTOS_FOLDER_ID");
  let folder;
  if (folderId) {
    folder = DriveApp.getFolderById(folderId);
  } else {
    const name = "CSMatching - محاضر المطابقة";
    const existing = DriveApp.getFoldersByName(name);
    folder = existing.hasNext() ? existing.next() : DriveApp.createFolder(name);
  }
  const blob = Utilities.newBlob(
    Utilities.base64Decode(match[2]), mime,
    `${accountCode}_${matchId}.${ext}`);
  const file = folder.createFile(blob);
  // Store only the file id. Access is through the app after a session
  // and ownership check; no Drive link is ever exposed.
  return file.getId();
}


function getReportPhoto_(req, user) {
  const matchId = normalizeString_(req.matchId);
  if (!matchId) throw httpError_("رقم السجل مطلوب.", 400);
  const sheet = getOrCreateSheet_(CONFIG.MATCH_LOG_SHEET_NAME);
  const rows = readSheetColumns_(sheet,
    ["match_id", "performed_by_username", "report_photo_url"]);
  const row = rows.find((r) => normalizeString_(r.match_id) === matchId);
  if (!row || !normalizeString_(row.report_photo_url)) {
    throw httpError_("لا توجد صورة محضر لهذا السجل.", 404);
  }
  const owner = normalizeString_(row.performed_by_username).toLowerCase();
  if (!canViewAllMatches_(user) && owner !== String(user.username || "").toLowerCase()) {
    throw httpError_("ليس لديك صلاحية عرض صورة هذا المحضر.", 403);
  }
  const file = DriveApp.getFileById(normalizeString_(row.report_photo_url));
  const blob = file.getBlob();
  return {
    ok: true,
    dataUrl: `data:${blob.getContentType()};base64,${Utilities.base64Encode(blob.getBytes())}`,
  };
}

function saveMatch_(req, user) {
  const match = req.match || {};
  const account = normalizeString_(match.account || (match.customerSnapshot && match.customerSnapshot.account));
  if (!account) throw httpError_("يجب اختيار العميل قبل الحفظ.", 400);

  const clientRequestId = normalizeString_(match.clientRequestId);
  if (clientRequestId && !/^[A-Za-z0-9._-]{8,128}$/.test(clientRequestId)) {
    throw httpError_("معرّف طلب الحفظ غير صالح.", 400);
  }

  // Re-read the customer server-side. The client snapshot is never trusted
  // for identity, warehouse permission, or the original system balance.
  const customerRow = findAllowedCustomer_(account, user);

  const systemDebtBalance = toNumberRequired_(match.systemDebtBalance, "مديونية العميل بالسيستم");
  const customerBooksBalance = toNumberRequired_(match.customerBooksBalance, "رصيد الشركة لدى دفاتر العميل");
  const matchNotes = normalizeString_(match.matchNotes);
  if (!matchNotes) throw httpError_("ملاحظات المطابقة مطلوبة.", 400);

  const originalSystemBalance = toNumberOrString_(customerRow.balance);
  const originalBalanceNumber = typeof originalSystemBalance === "number" ? originalSystemBalance : null;
  const systemBalanceEdited = originalBalanceNumber === null ||
    Math.abs(systemDebtBalance - originalBalanceNumber) > 0.005;
  const systemBalanceEditReason = normalizeString_(match.systemBalanceEditReason);
  if (systemBalanceEdited && !systemBalanceEditReason) {
    throw httpError_(
      originalBalanceNumber === null
        ? "قيمة مديونية النظام غير متاحة كرقم في الشيت؛ اكتب سبب إدخالها يدويًا."
        : "غيّرت مديونية النظام عن قيمة الشيت؛ اكتب سبب التعديل قبل الحفظ.",
      400
    );
  }

  const lastInvoiceValue = toOptionalNonNegativeNumber_(match.lastInvoiceValue, "قيمة آخر فاتورة");
  const withdrawalsValue = toOptionalNonNegativeNumber_(match.withdrawalsValue, "قيمة مسحوبات العميل");
  const collectionsValue = toOptionalNonNegativeNumber_(match.collectionsValue, "قيمة متحصلات العميل");
  const lastInvoiceDate = parseOptionalInvoiceDate_(match.lastInvoiceDate);
  const visitLatitude = toOptionalCoordinate_(match.visitLatitude, -90, 90, "خط عرض موقع الزيارة");
  const visitLongitude = toOptionalCoordinate_(match.visitLongitude, -180, 180, "خط طول موقع الزيارة");
  const visitLocationAccuracy = toOptionalNonNegativeNumber_(
    match.visitLocationAccuracy, "دقة موقع الزيارة");

  // Server-side authoritative calculation
  const differenceAmount = roundTo_(systemDebtBalance - customerBooksBalance, 2);
  const matchStatus = (differenceAmount > -1 && differenceAmount < 1) ? "مطابق" : "غير مطابق";

  const createdAt = new Date();
  const matchDate = parseMatchDate_(match.matchDate, createdAt);

  const rowObject = {
    match_id: generateMatchId_(),
    client_request_id: clientRequestId,
    created_at: createdAt,
    match_date: matchDate,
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
    original_system_balance_snapshot: originalSystemBalance,
    system_balance_edited: systemBalanceEdited,
    system_balance_edit_reason: systemBalanceEdited ? systemBalanceEditReason : "",
    customer_books_balance: customerBooksBalance,
    difference_amount: differenceAmount,
    match_status: matchStatus,
    tolerance_rule: CONFIG.MATCH_TOLERANCE_RULE,
    credit_limit_snapshot: toNumberOrString_(customerRow.creditLimit),
    eligible_credit_limit_snapshot: toNumberOrString_(customerRow.eligibleCreditLimit),
    guarantee_description: normalizeString_(match.guaranteeDescription),
    last_invoice_value: lastInvoiceValue,
    last_invoice_date: lastInvoiceDate,
    followup_whatsapp_numbers: normalizeString_(match.followupWhatsappNumbers),
    withdrawals_value: withdrawalsValue,
    collections_value: collectionsValue,
    received_receipt_from_rep: normalizeString_(match.receivedReceiptFromRep),
    received_system_invoice_from_rep: normalizeString_(match.receivedSystemInvoiceFromRep),
    customer_notes: normalizeString_(match.customerNotes),
    customer_issues: normalizeString_(match.customerIssues),
    match_notes: matchNotes,
    source: normalizeString_(match.source) || "web",
    visit_latitude: visitLatitude,
    visit_longitude: visitLongitude,
    visit_location_accuracy_m: visitLocationAccuracy,
    report_photo_url: "",
  };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const matchLogSheet = getOrCreateSheet_(CONFIG.MATCH_LOG_SHEET_NAME);
    ensureSheetHeaders_(matchLogSheet, MATCH_LOG_HEADERS);

    if (clientRequestId) {
      const existing = findMatchByClientRequestId_(matchLogSheet, clientRequestId);
      if (existing) {
        return {
          ok: true,
          duplicate: true,
          matchId: existing.match_id || "",
          matchStatus: existing.match_status || matchStatus,
          differenceAmount: existing.difference_amount,
          message: "هذه المطابقة كانت محفوظة بالفعل، ولم يتم إنشاء سجل مكرر.",
        };
      }
    }

    if (match.reportPhoto) {
      rowObject.report_photo_url = saveReportPhoto_(
        match.reportPhoto, rowObject.account_code, rowObject.match_id);
    }
    appendObjectRow_(matchLogSheet, MATCH_LOG_HEADERS, rowObject);
    if (systemBalanceEdited) {
      appendAuditLog_(user, "system_balance_edited", "customer", account, {
        matchId: rowObject.match_id,
        originalSystemBalance: originalSystemBalance,
        submittedSystemBalance: systemDebtBalance,
        reason: systemBalanceEditReason,
      });
    }
  } finally {
    lock.releaseLock();
  }

  return {
    ok: true,
    duplicate: false,
    matchId: rowObject.match_id,
    matchStatus: matchStatus,
    differenceAmount: differenceAmount,
    hasReportPhoto: !!rowObject.report_photo_url,
    message: "تم حفظ المطابقة بنجاح.",
  };
}

const AUDIT_LOG_HEADERS = [
  "audit_id", "created_at", "actor_username", "actor_name",
  "action", "target_type", "target_id", "details_json",
];

const MATCH_HISTORY_COLUMNS = [
  "match_id", "created_at", "match_date", "performed_by_username",
  "performed_by_name", "warehouse_group_snapshot", "account_code",
  "account_name_snapshot", "telephone_snapshot", "system_debt_balance",
  "customer_books_balance", "difference_amount", "match_status",
  "system_balance_edited", "system_balance_edit_reason", "match_notes", "report_photo_url",
];

function readSheetColumns_(sheet, wantedHeaders) {
  const lastRow = sheet.getLastRow();
  const lastColumn = sheet.getLastColumn();
  if (lastRow < 2 || lastColumn < 1) return [];
  const headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0]
    .map((h) => normalizeHeader_(h));
  const columns = wantedHeaders.map((header) => ({
    header: normalizeHeader_(header),
    index: findHeaderIndex_(headers, header),
  }));
  const columnValues = columns.map((col) => {
    if (col.index === -1) return null;
    return sheet.getRange(2, col.index + 1, lastRow - 1, 1).getValues();
  });
  const rows = [];
  for (let r = 0; r < lastRow - 1; r++) {
    const obj = { __rowNumber: r + 2 };
    let hasValue = false;
    columns.forEach((col, i) => {
      const value = columnValues[i] ? columnValues[i][r][0] : "";
      obj[col.header] = value;
      if (value !== "" && value !== null && value !== undefined) hasValue = true;
    });
    if (hasValue) rows.push(obj);
  }
  return rows;
}

function readSheetColumnArrays_(sheet, wantedHeaders) {
  const lastRow = sheet.getLastRow();
  const lastColumn = sheet.getLastColumn();
  if (lastRow < 2 || lastColumn < 1) return { rowCount: 0, columns: {} };
  const headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0]
    .map((h) => normalizeHeader_(h));
  const columns = {};
  wantedHeaders.forEach((header) => {
    const key = normalizeHeader_(header);
    const index = findHeaderIndex_(headers, header);
    columns[key] = index === -1 ? null
      : sheet.getRange(2, index + 1, lastRow - 1, 1).getValues();
  });
  return { rowCount: lastRow - 1, columns: columns };
}

function dateToIso_(value) {
  if (value instanceof Date && isValidDate_(value)) return value.toISOString();
  const text = normalizeString_(value);
  if (!text) return "";
  const parsed = new Date(text);
  return isValidDate_(parsed) ? parsed.toISOString() : text;
}

function publicMatchRecord_(row) {
  return {
    matchId: normalizeString_(row.match_id),
    createdAt: dateToIso_(row.created_at),
    matchDate: dateToIso_(row.match_date),
    performedByUsername: normalizeString_(row.performed_by_username),
    performedByName: normalizeString_(row.performed_by_name),
    warehouseGroup: normalizeString_(row.warehouse_group_snapshot),
    account: normalizeIdentifier_(row.account_code),
    accountName: normalizeString_(row.account_name_snapshot),
    telephone: normalizeIdentifier_(row.telephone_snapshot),
    systemDebtBalance: toNumberOrString_(row.system_debt_balance),
    customerBooksBalance: toNumberOrString_(row.customer_books_balance),
    differenceAmount: toNumberOrString_(row.difference_amount),
    matchStatus: normalizeString_(row.match_status),
    systemBalanceEdited: parseBooleanLike_(row.system_balance_edited, false),
    systemBalanceEditReason: normalizeString_(row.system_balance_edit_reason),
    matchNotes: normalizeString_(row.match_notes),
    hasReportPhoto: !!normalizeString_(row.report_photo_url),
  };
}

function listMatches_(req, user) {
  const isAdmin = canViewAllMatches_(user);
  const exportMode = parseBooleanLike_(req.export, false);
  const limit = Math.min(Math.max(Number(req.limit) || 50, 1), exportMode ? 1000 : 100);
  const offset = Math.max(Number(req.offset) || 0, 0);
  const query = normalizeSearchText_(req.q);
  const status = normalizeString_(req.status);
  const warehouseGroup = normalizeGroupKey_(req.warehouseGroup);
  const performedBy = normalizeString_(req.performedBy).toLowerCase();
  const dateFrom = req.dateFrom ? new Date(req.dateFrom) : null;
  const dateTo = req.dateTo ? new Date(req.dateTo) : null;
  if (dateFrom && !isValidDate_(dateFrom)) throw httpError_("تاريخ البداية غير صالح.", 400);
  if (dateTo && !isValidDate_(dateTo)) throw httpError_("تاريخ النهاية غير صالح.", 400);
  if (dateTo) dateTo.setHours(23, 59, 59, 999);

  const sheet = getAppSheet_(CONFIG.MATCH_LOG_SHEET_NAME);
  ensureSheetHeaders_(sheet, MATCH_LOG_HEADERS);
  const rows = readSheetColumns_(sheet, MATCH_HISTORY_COLUMNS);
  const items = [];
  let total = 0;

  // Match_Log is append-only, so reverse order is newest first without sorting.
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i];
    const rowUsername = normalizeString_(row.performed_by_username).toLowerCase();
    if (!isAdmin && rowUsername !== user.username.toLowerCase()) continue;
    if (status && normalizeString_(row.match_status) !== status) continue;
    if (warehouseGroup && normalizeGroupKey_(row.warehouse_group_snapshot) !== warehouseGroup) continue;
    if (isAdmin && performedBy && rowUsername !== performedBy) continue;
    if (dateFrom || dateTo) {
      const when = row.match_date instanceof Date ? row.match_date : new Date(row.match_date || row.created_at);
      if (dateFrom && (!isValidDate_(when) || when < dateFrom)) continue;
      if (dateTo && (!isValidDate_(when) || when > dateTo)) continue;
    }
    if (query) {
      const haystack = [row.match_id, row.account_code, row.account_name_snapshot,
        row.telephone_snapshot, row.performed_by_name, row.match_notes]
        .map(normalizeSearchText_).join(" | ");
      if (haystack.indexOf(query) === -1) continue;
    }
    if (total >= offset && items.length < limit) items.push(publicMatchRecord_(row));
    total += 1;
  }

  return { ok: true, items: items, total: total, limit: limit, offset: offset,
    hasMore: offset + items.length < total };
}

function dashboardMetrics_(user) {
  const isAdmin = canViewAllMatches_(user);
  const sheet = getAppSheet_(CONFIG.MATCH_LOG_SHEET_NAME);
  ensureSheetHeaders_(sheet, MATCH_LOG_HEADERS);
  const data = readSheetColumnArrays_(sheet, [
    "match_date", "created_at", "performed_by_username", "performed_by_name",
    "warehouse_group_snapshot", "account_code", "difference_amount",
    "match_status", "system_balance_edited",
  ]);
  const col = (name, i) => data.columns[name] ? data.columns[name][i][0] : "";

  const now = new Date();
  const todayKey = now.toDateString();
  const month = now.getMonth();
  const year = now.getFullYear();
  const metrics = {
    total: 0, today: 0, thisMonth: 0, matched: 0, unmatched: 0,
    matchRate: 0, totalAbsoluteDifference: 0, averageAbsoluteDifference: 0,
    editedBalances: 0, uniqueCustomers: 0,
  };
  const customers = new Set();
  const byWarehouse = {};
  const byUser = {};
  const last7 = [];
  const dayKeys = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = d.toDateString();
    const item = { date: d.toISOString(), label: Utilities.formatDate(d, Session.getScriptTimeZone(), "dd/MM"), count: 0 };
    last7.push(item);
    dayKeys[key] = item;
  }

  for (let i = 0; i < data.rowCount; i++) {
    const username = normalizeString_(col("performed_by_username", i));
    if (!isAdmin && username.toLowerCase() !== user.username.toLowerCase()) continue;
    const rawWhen = col("match_date", i) || col("created_at", i);
    const when = rawWhen instanceof Date ? rawWhen : new Date(rawWhen);
    const diff = parseNumberValue_(col("difference_amount", i));
    const status = normalizeString_(col("match_status", i));
    const warehouse = normalizeString_(col("warehouse_group_snapshot", i)) || "-";
    const displayName = normalizeString_(col("performed_by_name", i)) || username || "-";

    metrics.total += 1;
    if (isValidDate_(when)) {
      if (when.toDateString() === todayKey) metrics.today += 1;
      if (when.getMonth() === month && when.getFullYear() === year) metrics.thisMonth += 1;
      if (dayKeys[when.toDateString()]) dayKeys[when.toDateString()].count += 1;
    }
    if (status === "مطابق") metrics.matched += 1;
    else if (status === "غير مطابق") metrics.unmatched += 1;
    if (diff !== null) metrics.totalAbsoluteDifference += Math.abs(diff);
    if (parseBooleanLike_(col("system_balance_edited", i), false)) metrics.editedBalances += 1;
    const account = normalizeIdentifier_(col("account_code", i));
    if (account) customers.add(account.toLowerCase());

    if (!byWarehouse[warehouse]) byWarehouse[warehouse] = { name: warehouse, total: 0, matched: 0, unmatched: 0 };
    byWarehouse[warehouse].total += 1;
    if (status === "مطابق") byWarehouse[warehouse].matched += 1;
    if (status === "غير مطابق") byWarehouse[warehouse].unmatched += 1;

    const userKey = username.toLowerCase() || displayName;
    if (!byUser[userKey]) byUser[userKey] = { username: username, name: displayName, total: 0, matched: 0, unmatched: 0 };
    byUser[userKey].total += 1;
    if (status === "مطابق") byUser[userKey].matched += 1;
    if (status === "غير مطابق") byUser[userKey].unmatched += 1;
  }

  metrics.uniqueCustomers = customers.size;
  metrics.matchRate = metrics.total ? roundTo_((metrics.matched / metrics.total) * 100, 1) : 0;
  metrics.totalAbsoluteDifference = roundTo_(metrics.totalAbsoluteDifference, 2);
  metrics.averageAbsoluteDifference = metrics.total
    ? roundTo_(metrics.totalAbsoluteDifference / metrics.total, 2) : 0;

  const sortTop = (obj) => Object.keys(obj).map((k) => obj[k])
    .sort((a, b) => b.total - a.total).slice(0, 8);
  return {
    ok: true,
    scope: isAdmin ? "all" : "own",
    metrics: metrics,
    byWarehouse: sortTop(byWarehouse),
    byUser: isAdmin ? sortTop(byUser) : [],
    last7Days: last7,
  };
}

function customerWorklist_(req, user) {
  const type = normalizeString_(req.type || "all").toLowerCase();
  const overdueDays = Math.min(Math.max(Number(req.overdueDays) || 30, 1), 3650);
  const limit = Math.min(Math.max(Number(req.limit) || 50, 1), 500);
  const offset = Math.max(Number(req.offset) || 0, 0);
  const allowedGroups = new Set((user.warehouseGroups || []).map(normalizeGroupKey_));
  const now = Date.now();
  const query = normalizeSearchText_(req.q);
  const filters = {
    warehouseGroup: normalizeGroupKey_(req.warehouseGroup),
    customerGroup: normalizeString_(req.customerGroup).toLowerCase(),
    segment: normalizeString_(req.segment).toLowerCase(),
    accountStatus: normalizeString_(req.accountStatus).toLowerCase(),
    workerName: normalizeString_(req.workerName).toLowerCase(),
    companyChain: normalizeString_(req.companyChain).toLowerCase(),
    paymentSchedule: normalizeString_(req.paymentSchedule).toLowerCase(),
    minBalance: Math.max(Number(req.minBalance) || 0, 0),
    noPaymentDays: Math.max(Number(req.noPaymentDays) || 0, 0),
  };
  const movementSummary = movementSummaryMap_();

  const matchSheet = getAppSheet_(CONFIG.MATCH_LOG_SHEET_NAME);
  ensureSheetHeaders_(matchSheet, MATCH_LOG_HEADERS);
  const matchData = readSheetColumnArrays_(matchSheet, [
    "account_code", "match_date", "created_at", "match_status", "difference_amount",
  ]);
  const matchCol = (name, i) => matchData.columns[name] ? matchData.columns[name][i][0] : "";
  const latestByAccount = {};
  for (let i = 0; i < matchData.rowCount; i++) {
    const account = normalizeIdentifier_(matchCol("account_code", i)).toLowerCase();
    if (!account) continue;
    const rawWhen = matchCol("match_date", i) || matchCol("created_at", i);
    const when = rawWhen instanceof Date ? rawWhen : new Date(rawWhen);
    const time = isValidDate_(when) ? when.getTime() : 0;
    if (!latestByAccount[account] || time >= latestByAccount[account].time) {
      latestByAccount[account] = {
        time: time,
        status: normalizeString_(matchCol("match_status", i)),
        differenceAmount: toNumberOrString_(matchCol("difference_amount", i)),
      };
    }
  }

  const customerSheet = getCustomersSheet_();
  const customerData = readSheetColumnArrays_(customerSheet, [
    CUSTOMER_COLUMNS.account, CUSTOMER_COLUMNS.name, CUSTOMER_COLUMNS.warehouseGroup,
    CUSTOMER_COLUMNS.telephone, CUSTOMER_COLUMNS.balance, CUSTOMER_COLUMNS.workerName,
    CUSTOMER_COLUMNS.accountStatus, CUSTOMER_COLUMNS.customerGroup,
    CUSTOMER_COLUMNS.segment, CUSTOMER_COLUMNS.companyChain,
    CUSTOMER_COLUMNS.paymentSchedule, CUSTOMER_COLUMNS.unifiedName,
  ]);
  const custCol = (header, i) => {
    const key = normalizeHeader_(header);
    return customerData.columns[key] ? customerData.columns[key][i][0] : "";
  };

  const summary = { total: 0, neverMatched: 0, overdue: 0, unmatched: 0, highBalance: 0 };
  const filterOptionSets = {
    warehouseGroups: new Set(), customerGroups: new Set(), segments: new Set(),
    accountStatuses: new Set(), workerNames: new Set(), companyChains: new Set(),
    paymentSchedules: new Set(),
  };
  const addOption = (set, value) => {
    const clean = normalizeString_(value);
    if (clean) set.add(clean);
  };
  const candidates = [];
  let candidateTotal = 0;
  const keepTop = offset + limit;
  for (let i = 0; i < customerData.rowCount; i++) {
    const account = normalizeIdentifier_(custCol(CUSTOMER_COLUMNS.account, i));
    if (!account) continue;
    const warehouseGroup = normalizeString_(custCol(CUSTOMER_COLUMNS.warehouseGroup, i));
    if (!allowedGroups.has(normalizeGroupKey_(warehouseGroup))) continue;

    const customerGroup = normalizeString_(custCol(CUSTOMER_COLUMNS.customerGroup, i));
    const segment = normalizeString_(custCol(CUSTOMER_COLUMNS.segment, i));
    const accountStatus = normalizeString_(custCol(CUSTOMER_COLUMNS.accountStatus, i));
    const workerName = normalizeString_(custCol(CUSTOMER_COLUMNS.workerName, i));
    const companyChain = normalizeString_(custCol(CUSTOMER_COLUMNS.companyChain, i));
    const paymentSchedule = normalizeString_(custCol(CUSTOMER_COLUMNS.paymentSchedule, i));
    addOption(filterOptionSets.warehouseGroups, warehouseGroup);
    addOption(filterOptionSets.customerGroups, customerGroup);
    addOption(filterOptionSets.segments, segment);
    addOption(filterOptionSets.accountStatuses, accountStatus);
    addOption(filterOptionSets.workerNames, workerName);
    addOption(filterOptionSets.companyChains, companyChain);
    addOption(filterOptionSets.paymentSchedules, paymentSchedule);

    if (filters.warehouseGroup &&
        normalizeGroupKey_(warehouseGroup) !== filters.warehouseGroup) continue;
    if (filters.customerGroup &&
        customerGroup.toLowerCase() !== filters.customerGroup) continue;
    if (filters.segment && segment.toLowerCase() !== filters.segment) continue;
    if (filters.accountStatus &&
        accountStatus.toLowerCase() !== filters.accountStatus) continue;
    if (filters.workerName && workerName.toLowerCase() !== filters.workerName) continue;
    if (filters.companyChain &&
        companyChain.toLowerCase() !== filters.companyChain) continue;
    if (filters.paymentSchedule &&
        paymentSchedule.toLowerCase() !== filters.paymentSchedule) continue;
    if (query) {
      const haystack = normalizeSearchText_([
        account,
        custCol(CUSTOMER_COLUMNS.name, i),
        custCol(CUSTOMER_COLUMNS.unifiedName, i),
        custCol(CUSTOMER_COLUMNS.telephone, i),
      ].join(" | "));
      if (haystack.indexOf(query) === -1) continue;
    }

    const latest = latestByAccount[account.toLowerCase()] || null;
    const daysSince = latest && latest.time
      ? Math.floor((now - latest.time) / 86400000) : null;
    const balance = toNumberOrString_(custCol(CUSTOMER_COLUMNS.balance, i));
    const absBalance = typeof balance === "number" ? Math.abs(balance) : 0;
    const neverMatched = !latest;
    const overdue = !neverMatched && daysSince !== null && daysSince >= overdueDays;
    const unmatched = Boolean(latest && latest.status === "غير مطابق");
    const highBalance = absBalance >= 10000;
    if (filters.minBalance && absBalance < filters.minBalance) continue;
    const movement = movementSummary[account.toLowerCase()] || null;
    const lastPaymentTime = movement && movement.lastPaymentAt
      ? new Date(movement.lastPaymentAt).getTime() : 0;
    const daysSincePayment = lastPaymentTime
      ? Math.floor((now - lastPaymentTime) / 86400000) : null;
    if (filters.noPaymentDays &&
        (daysSincePayment === null || daysSincePayment < filters.noPaymentDays)) {
      continue;
    }

    summary.total += 1;
    if (neverMatched) summary.neverMatched += 1;
    if (overdue) summary.overdue += 1;
    if (unmatched) summary.unmatched += 1;
    if (highBalance) summary.highBalance += 1;

    if (type === "never" && !neverMatched) continue;
    if (type === "overdue" && !overdue) continue;
    if (type === "unmatched" && !unmatched) continue;
    if (type === "high_balance" && !highBalance) continue;
    if (type === "all" && !neverMatched && !overdue && !unmatched && !highBalance) continue;

    const priority = roundTo_((neverMatched ? 100 : 0) + (unmatched ? 80 : 0) +
      Math.min(daysSince || 0, 180) + Math.min(absBalance / 1000, 50) +
      (daysSincePayment !== null && daysSincePayment >= 90 ? 60 :
        daysSincePayment !== null && daysSincePayment >= 60 ? 35 : 0) +
      (movement && movement.chequeReturns ? 40 : 0), 1);
    candidateTotal += 1;

    // Keep only the highest-priority page window instead of building and
    // sorting an object for every candidate in a large customer base.
    let replaceIndex = -1;
    if (candidates.length >= keepTop) {
      if (!keepTop) continue;
      replaceIndex = 0;
      for (let j = 1; j < candidates.length; j++) {
        if (candidates[j].priority < candidates[replaceIndex].priority) replaceIndex = j;
      }
      if (priority <= candidates[replaceIndex].priority) continue;
    }

    const reasons = [];
    if (neverMatched) reasons.push("لم تتم مطابقته من قبل");
    if (unmatched) reasons.push("آخر مطابقة غير مطابقة");
    if (overdue) reasons.push("متأخر منذ " + daysSince + " يوم");
    if (highBalance) reasons.push("مديونية مرتفعة");
    if (daysSincePayment !== null && daysSincePayment >= 60) {
      reasons.push("بدون دفع منذ " + daysSincePayment + " يوم");
    }
    if (movement && movement.chequeReturns) {
      reasons.push("شيكات مرتدة: " + movement.chequeReturns);
    }
    const candidate = {
      account: account,
      name: normalizeString_(custCol(CUSTOMER_COLUMNS.name, i)),
      warehouseGroup: warehouseGroup,
      telephone: normalizeIdentifier_(custCol(CUSTOMER_COLUMNS.telephone, i)),
      balance: balance,
      workerName: workerName,
      accountStatus: accountStatus,
      customerGroup: customerGroup,
      segment: segment,
      companyChain: companyChain,
      paymentSchedule: paymentSchedule,
      lastMatchAt: latest && latest.time ? new Date(latest.time).toISOString() : "",
      lastMatchStatus: latest ? latest.status : "",
      lastDifferenceAmount: latest ? latest.differenceAmount : "",
      lastPaymentAt: movement ? movement.lastPaymentAt : "",
      daysSincePayment: daysSincePayment,
      chequeReturns: movement ? movement.chequeReturns : 0,
      daysSinceLastMatch: daysSince,
      reasons: reasons,
      priority: priority,
    };
    if (replaceIndex === -1) candidates.push(candidate);
    else candidates[replaceIndex] = candidate;
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return {
    ok: true,
    items: candidates.slice(offset, offset + limit),
    total: candidateTotal,
    limit: limit,
    offset: offset,
    hasMore: offset + limit < candidateTotal,
    summary: summary,
    overdueDays: overdueDays,
    filterOptions: req.includeFilterOptions === false ? null : {
      warehouseGroups: Array.from(filterOptionSets.warehouseGroups).sort(),
      customerGroups: Array.from(filterOptionSets.customerGroups).sort(),
      segments: Array.from(filterOptionSets.segments).sort(),
      accountStatuses: Array.from(filterOptionSets.accountStatuses).sort(),
      workerNames: Array.from(filterOptionSets.workerNames).sort(),
      companyChains: Array.from(filterOptionSets.companyChains).sort(),
      paymentSchedules: Array.from(filterOptionSets.paymentSchedules).sort(),
    },
  };
}


// --- Customer movements (حركات العملاء) ---
const MOVEMENT_SUMMARY_HEADERS = [
  "account_code", "last_payment_at", "last_payment_amount", "payment_count",
  "last_sale_at", "last_sale_amount", "sale_count", "cheque_returns",
  "last_movement_at", "updated_at",
];
const MOVEMENT_SUMMARY_MAX_AGE_MS = 6 * 60 * 60 * 1000;

function getMovementsSheet_() {
  const sheetName = getScriptProperty_("MOVEMENTS_SHEET_NAME") || "حركات العملاء";
  const spreadsheetId = getScriptProperty_(CONFIG.CUSTOMERS_SPREADSHEET_ID_PROPERTY);
  if (!spreadsheetId) {
    throw httpError_("CUSTOMERS_SPREADSHEET_ID غير مضبوط في Script Properties.", 500);
  }
  const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(sheetName);
  if (!sheet) throw httpError_("تبويب حركات العملاء غير موجود.", 500);
  return sheet;
}

function movementSummaryMap_() {
  const sheet = getOrCreateSheet_("Movement_Summary");
  ensureSheetHeaders_(sheet, MOVEMENT_SUMMARY_HEADERS);
  const lastUpdated = Number(getScriptProperty_("MOVEMENT_SUMMARY_UPDATED_AT") || 0);
  const stale = !lastUpdated || Date.now() - lastUpdated > MOVEMENT_SUMMARY_MAX_AGE_MS;
  if (sheet.getLastRow() < 2) {
    try {
      rebuildMovementSummary_(sheet);
    } catch (err) {
      return {};
    }
  }
  // Stale summaries are refreshed by a scheduled trigger, never inside a
  // user request, so worklist/customer loads stay fast and predictable.
  const data = readSheetColumnArrays_(sheet, MOVEMENT_SUMMARY_HEADERS);
  const col = (name, i) => data.columns[normalizeHeader_(name)]
    ? data.columns[normalizeHeader_(name)][i][0] : "";
  const map = {};
  for (let i = 0; i < data.rowCount; i++) {
    const account = normalizeIdentifier_(col("account_code", i)).toLowerCase();
    if (!account) continue;
    map[account] = {
      lastPaymentAt: dateToIso_(col("last_payment_at", i)),
      lastPaymentAmount: toNumberOrString_(col("last_payment_amount", i)),
      paymentCount: Number(col("payment_count", i)) || 0,
      lastSaleAt: dateToIso_(col("last_sale_at", i)),
      lastSaleAmount: toNumberOrString_(col("last_sale_amount", i)),
      saleCount: Number(col("sale_count", i)) || 0,
      chequeReturns: Number(col("cheque_returns", i)) || 0,
      lastMovementAt: dateToIso_(col("last_movement_at", i)),
    };
  }
  return map;
}

function refreshMovementSummaryScheduled() {
  const sheet = getOrCreateSheet_("Movement_Summary");
  ensureSheetHeaders_(sheet, MOVEMENT_SUMMARY_HEADERS);
  rebuildMovementSummary_(sheet);
}

function setupMovementSummaryTrigger() {
  ScriptApp.getProjectTriggers()
    .filter((trigger) =>
      trigger.getHandlerFunction() === "refreshMovementSummaryScheduled")
    .forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  ScriptApp.newTrigger("refreshMovementSummaryScheduled")
    .timeBased().everyHours(6).create();
  refreshMovementSummaryScheduled();
}

function rebuildMovementSummary_(summarySheet) {
  const sheet = getMovementsSheet_();
  const data = readSheetColumnArrays_(sheet, [
    "Account", "Transaction type", "Date", "Amount", "Mvoucher", "Description",
  ]);
  const col = (name, i) => data.columns[normalizeHeader_(name)]
    ? data.columns[normalizeHeader_(name)][i][0] : "";
  const byAccount = {};
  for (let i = 0; i < data.rowCount; i++) {
    const account = normalizeIdentifier_(col("Account", i));
    if (!account) continue;
    const key = account.toLowerCase();
    const type = normalizeString_(col("Transaction type", i));
    const rawDate = col("Date", i);
    const when = rawDate instanceof Date ? rawDate : new Date(rawDate);
    const time = isValidDate_(when) ? when.getTime() : 0;
    const amount = toNumberOrString_(col("Amount", i));
    const entry = byAccount[key] || (byAccount[key] = {
      account: account, lastPaymentAt: 0, lastPaymentAmount: "", paymentCount: 0,
      lastSaleAt: 0, lastSaleAmount: "", saleCount: 0, chequeReturns: 0,
      lastMovementAt: 0,
    });
    if (time > entry.lastMovementAt) entry.lastMovementAt = time;
    if (type === "Payment") {
      entry.paymentCount += 1;
      if (time >= entry.lastPaymentAt) {
        entry.lastPaymentAt = time;
        entry.lastPaymentAmount = amount;
      }
    } else if (type === "Sales order") {
      entry.saleCount += 1;
      if (time >= entry.lastSaleAt) {
        entry.lastSaleAt = time;
        entry.lastSaleAmount = amount;
      }
    }
    const mvoucher = normalizeString_(col("Mvoucher", i)).toUpperCase();
    const description = normalizeString_(col("Description", i));
    if (mvoucher === "CHEC" || description.indexOf("رد") !== -1 &&
        description.indexOf("شيك") !== -1) {
      entry.chequeReturns += 1;
    }
  }
  const now = new Date();
  const rows = Object.keys(byAccount).map((key) => {
    const e = byAccount[key];
    return [
      e.account,
      e.lastPaymentAt ? new Date(e.lastPaymentAt) : "",
      e.lastPaymentAmount, e.paymentCount,
      e.lastSaleAt ? new Date(e.lastSaleAt) : "",
      e.lastSaleAmount, e.saleCount, e.chequeReturns,
      e.lastMovementAt ? new Date(e.lastMovementAt) : "",
      now,
    ];
  });
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const lastRow = summarySheet.getLastRow();
    if (lastRow > 1) {
      summarySheet.getRange(2, 1, lastRow - 1, MOVEMENT_SUMMARY_HEADERS.length)
        .clearContent();
    }
    if (rows.length) {
      summarySheet.getRange(2, 1, rows.length, MOVEMENT_SUMMARY_HEADERS.length)
        .setValues(rows);
    }
    PropertiesService.getScriptProperties()
      .setProperty("MOVEMENT_SUMMARY_UPDATED_AT", String(Date.now()));
  } finally {
    lock.releaseLock();
  }
}

function movementsIndex_(req, user) {
  // One pass over the movements sheet with only the columns the trial
  // balance and movement list need. No per-chunk rescans.
  const allowed = new Set(customerIndex_(user).items.map((c) =>
    normalizeIdentifier_(c.account).toLowerCase()));
  const sheet = getMovementsSheet_();
  const data = readSheetColumnArrays_(sheet, [
    "Account", "Date", "Transaction type", "voucher", "Invoice",
    "Description", "Amount", "Mvoucher", "المندوب",
  ]);
  const col = (name, i) => data.columns[normalizeHeader_(name)]
    ? data.columns[normalizeHeader_(name)][i][0] : "";
  const byAccount = {};
  for (let i = 0; i < data.rowCount; i++) {
    const account = normalizeIdentifier_(col("Account", i));
    if (!allowed.has(account.toLowerCase())) continue;
    (byAccount[account] || (byAccount[account] = [])).push([
      dateToIso_(col("Date", i)), toNumberOrString_(col("Amount", i)),
      normalizeString_(col("Mvoucher", i)),
      normalizeString_(col("Transaction type", i)),
      normalizeIdentifier_(col("voucher", i)),
      normalizeIdentifier_(col("Invoice", i)),
      normalizeString_(col("Description", i)),
      normalizeString_(col("المندوب", i)),
    ]);
  }
  Object.values(byAccount).forEach((items) => items.reverse());
  return { ok: true, byAccount: byAccount, summaries: movementSummaryMap_() };
}

function customerMovements_(req, user) {
  const account = normalizeIdentifier_(req.account);
  if (!account) throw httpError_("كود العميل مطلوب.", 400);
  findAllowedCustomer_(account, user);
  const limit = Math.min(Math.max(Number(req.limit) || 50, 1), 5000);
  const sheet = getMovementsSheet_();
  // Read only the needed columns in batch; never one getRange per row.
  const data = readSheetColumnArrays_(sheet, [
    "Account", "Date", "Transaction type", "voucher", "Invoice",
    "Description", "Amount", "Mvoucher", "المندوب",
  ]);
  const col = (name, i) => data.columns[normalizeHeader_(name)]
    ? data.columns[normalizeHeader_(name)][i][0] : "";
  const items = [];
  for (let i = 0; i < data.rowCount; i++) {
    if (normalizeIdentifier_(col("Account", i)).toLowerCase() !==
        account.toLowerCase()) continue;
    items.push({
      date: dateToIso_(col("Date", i)),
      type: normalizeString_(col("Transaction type", i)),
      voucher: normalizeIdentifier_(col("voucher", i)),
      invoice: normalizeIdentifier_(col("Invoice", i)),
      description: normalizeString_(col("Description", i)),
      amount: toNumberOrString_(col("Amount", i)),
      mvoucher: normalizeString_(col("Mvoucher", i)),
      workerName: normalizeString_(col("المندوب", i)),
    });
  }
  const summary = movementSummaryMap_()[account.toLowerCase()] || null;
  return {
    ok: true, account: account, summary: summary,
    items: items.slice(-limit).reverse(),
  };
}

function appendAuditLog_(actor, action, targetType, targetId, details) {
  try {
    const sheet = getOrCreateSheet_(CONFIG.AUDIT_LOG_SHEET_NAME);
    ensureSheetHeaders_(sheet, AUDIT_LOG_HEADERS);
    appendObjectRow_(sheet, AUDIT_LOG_HEADERS, {
      audit_id: "A-" + Utilities.getUuid().slice(0, 8).toUpperCase(),
      created_at: new Date(),
      actor_username: actor ? normalizeString_(actor.username) : "",
      actor_name: actor ? normalizeString_(actor.displayName) : "",
      action: normalizeString_(action),
      target_type: normalizeString_(targetType),
      target_id: normalizeString_(targetId),
      details_json: JSON.stringify(details || {}),
    });
  } catch (err) {
    // Audit logging must never block the primary operation.
  }
}

function adminListAuditLog_(req) {
  const limit = Math.min(Math.max(Number(req.limit) || 50, 1), 100);
  const offset = Math.max(Number(req.offset) || 0, 0);
  const query = normalizeSearchText_(req.q);
  const action = normalizeString_(req.actionType);
  const sheet = getOrCreateSheet_(CONFIG.AUDIT_LOG_SHEET_NAME);
  ensureSheetHeaders_(sheet, AUDIT_LOG_HEADERS);
  const rows = readSheetColumns_(sheet, AUDIT_LOG_HEADERS);
  const items = [];
  let total = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i];
    if (action && normalizeString_(row.action) !== action) continue;
    if (query) {
      const haystack = [row.audit_id, row.actor_username, row.actor_name,
        row.action, row.target_type, row.target_id, row.details_json]
        .map(normalizeSearchText_).join(" | ");
      if (haystack.indexOf(query) === -1) continue;
    }
    if (total >= offset && items.length < limit) {
      let details = {};
      try { details = JSON.parse(normalizeString_(row.details_json) || "{}"); } catch (err) { details = {}; }
      items.push({
        auditId: normalizeString_(row.audit_id),
        createdAt: dateToIso_(row.created_at),
        actorUsername: normalizeString_(row.actor_username),
        actorName: normalizeString_(row.actor_name),
        action: normalizeString_(row.action),
        targetType: normalizeString_(row.target_type),
        targetId: normalizeString_(row.target_id),
        details: details,
      });
    }
    total += 1;
  }
  return { ok: true, items: items, total: total, limit: limit, offset: offset,
    hasMore: offset + items.length < total };
}

function findMatchByClientRequestId_(sheet, clientRequestId) {
  const lastRow = sheet.getLastRow();
  const lastColumn = sheet.getLastColumn();
  if (lastRow < 2 || lastColumn < 1) return null;

  const headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map((h) => normalizeHeader_(h));
  const requestIdCol = headers.indexOf("client_request_id");
  if (requestIdCol === -1) return null;

  const requestIds = sheet.getRange(2, requestIdCol + 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < requestIds.length; i++) {
    if (normalizeString_(requestIds[i][0]) !== clientRequestId) continue;
    const rowValues = sheet.getRange(i + 2, 1, 1, lastColumn).getValues()[0];
    const existing = {};
    headers.forEach((header, idx) => {
      if (header) existing[header] = rowValues[idx];
    });
    return existing;
  }
  return null;
}

function parseMatchDate_(value, fallback) {
  if (!normalizeString_(value)) return fallback;
  const parsed = new Date(value);
  if (!isValidDate_(parsed)) {
    throw httpError_("تاريخ/وقت المطابقة غير صالح.", 400);
  }
  if (parsed.getTime() > Date.now() + 5 * 60 * 1000) {
    throw httpError_("تاريخ/وقت المطابقة لا يمكن أن يكون في المستقبل.", 400);
  }
  return parsed;
}

function parseOptionalInvoiceDate_(value) {
  const text = normalizeString_(value);
  if (!text) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw httpError_("تاريخ آخر فاتورة غير صالح.", 400);
  }
  const parsed = new Date(text + "T00:00:00");
  if (!isValidDate_(parsed)) {
    throw httpError_("تاريخ آخر فاتورة غير صالح.", 400);
  }
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (parsed > today) {
    throw httpError_("تاريخ آخر فاتورة لا يمكن أن يكون في المستقبل.", 400);
  }
  return parsed;
}

function toOptionalCoordinate_(value, min, max, fieldLabel) {
  const number = toNullableNumber_(value);
  if (number === null) {
    if (value === null || value === undefined || normalizeString_(value) === "") return "";
    throw httpError_(fieldLabel + " يجب أن يكون رقمًا.", 400);
  }
  if (number < min || number > max) {
    throw httpError_(fieldLabel + " خارج النطاق المسموح.", 400);
  }
  return number;
}

function toOptionalNonNegativeNumber_(value, fieldLabel) {
  const number = toNullableNumber_(value);
  if (number === null) {
    if (value === null || value === undefined || normalizeString_(value) === "") return "";
    throw httpError_(fieldLabel + " يجب أن تكون رقمًا.", 400);
  }
  if (number < 0) {
    throw httpError_(fieldLabel + " لا يمكن أن تكون سالبة.", 400);
  }
  return number;
}

/* =========================
 * Sheet helpers
 * ========================= */

function getScriptProperty_(name) {
  return normalizeString_(PropertiesService.getScriptProperties().getProperty(name));
}

function getCustomersSpreadsheet_() {
  const spreadsheetId = getScriptProperty_(CONFIG.CUSTOMERS_SPREADSHEET_ID_PROPERTY);
  if (!spreadsheetId) {
    throw httpError_("CUSTOMERS_SPREADSHEET_ID غير مضبوط في Script Properties.", 500);
  }
  return SpreadsheetApp.openById(spreadsheetId);
}

function getCustomersSheetName_() {
  return getScriptProperty_(CONFIG.CUSTOMERS_SHEET_NAME_PROPERTY) || CONFIG.DEFAULT_CUSTOMERS_SHEET_NAME;
}

function getAppSpreadsheet_() {
  // إذا كان السكربت مربوطًا (Bound) بملف شيت التطبيق، اترك
  // APP_SPREADSHEET_ID غير مضبوط في Script Properties.
  const spreadsheetId = getScriptProperty_(CONFIG.APP_SPREADSHEET_ID_PROPERTY);
  if (spreadsheetId) {
    return SpreadsheetApp.openById(spreadsheetId);
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  throw httpError_("لم يتم تحديد ملف شيت التطبيق. اضبط APP_SPREADSHEET_ID في Script Properties أو اربط السكربت بملف شيت التطبيق.", 500);
}

function getAppSheet_(name) {
  const ss = getAppSpreadsheet_();
  const sheet = ss.getSheetByName(name);
  if (!sheet) {
    console.error("Missing app sheet tab: " + name);
    throw httpError_('لم يتم العثور على تبويب "' + name + '" داخل ملف التطبيق. راجع إعدادات الشيت.', 500);
  }
  return sheet;
}

function getCustomersSheet_() {
  const ss = getCustomersSpreadsheet_();
  const sheetName = getCustomersSheetName_();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    console.error("Missing customers sheet tab: " + sheetName);
    throw httpError_('لم يتم العثور على تبويب العملاء "' + sheetName + '" داخل ملف قاعدة العملاء. راجع إعدادات الشيت.', 500);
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
  // Header comparison is case/space/underscore-insensitive so an existing
  // "Warehouse Groups" style header is not duplicated.
  const currentRaw = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const current = currentRaw.map((h) => normalizeHeader_(h));
  const missing = headers.filter((h) => current.indexOf(normalizeHeader_(h)) === -1);
  if (missing.length) {
    sheet.getRange(1, currentRaw.length + 1, 1, missing.length).setValues([missing]);
  }
}

function readSheetObjects_(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map((h) => normalizeHeader_(h));
  const rows = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const obj = { __rowNumber: i + 1 };
    let hasValue = false;
    for (let c = 0; c < headers.length; c++) {
      const baseKey = headers[c] || `col_${c + 1}`;
      let key = baseKey;
      let suffix = 2;
      while (Object.prototype.hasOwnProperty.call(obj, key) && normalizeString_(obj[key]) !== "") {
        key = baseKey + "__" + suffix;
        suffix += 1;
      }
      const value = row[c];
      obj[key] = value;
      if (!hasValue && value !== "" && value !== null && value !== undefined) hasValue = true;
    }
    if (hasValue) rows.push(obj);
  }
  return rows;
}

function appendObjectRow_(sheet, preferredHeaders, rowObject) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    .map((h) => normalizeHeader_(h));
  const normalizedRowObject = {};
  Object.keys(rowObject).forEach((key) => {
    normalizedRowObject[normalizeHeader_(key)] = rowObject[key];
  });
  const row = headers.map((h) => {
    if (Object.prototype.hasOwnProperty.call(normalizedRowObject, h)) {
      return sanitizeSheetCellValue_(normalizedRowObject[h]);
    }
    return "";
  });
  sheet.appendRow(row);
}

function sanitizeSheetCellValue_(value) {
  if (typeof value !== "string") return value;
  // Prevent user-entered text from being interpreted as a Sheets formula.
  // A leading apostrophe forces text in Google Sheets and is not displayed.
  if (/^[=+\-@\t\r]/.test(value)) return "'" + value;
  return value;
}

/* =========================
 * Utility helpers
 * ========================= */

function normalizeString_(v) {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function normalizeDigits_(v) {
  return String(v == null ? "" : v)
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
}

function normalizeHeader_(v) {
  return normalizeString_(v)
    .toLowerCase()
    .replace(/[\u200f\u200e]/g, "")
    .replace(/[\s-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function normalizeKey_(v) {
  return normalizeDigits_(normalizeString_(v))
    .toLowerCase()
    .replace(/[\u200f\u200e]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeGroupKey_(v) {
  // Treat WH-1, WH_1, WH 1 and wh1 as the same warehouse group. This avoids
  // a user seeing zero customers because of a harmless formatting mismatch.
  return normalizeKey_(v).replace(/[\s_-]+/g, "");
}

function normalizeSearchText_(v) {
  return normalizeDigits_(normalizeString_(v))
    .toLowerCase()
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[\u200f\u200e]/g, "")
    .replace(/[\s\-()+]+/g, "")
    .trim();
}

function normalizeIdentifier_(v) {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") {
    // Identifiers should be stored as text in Sheets to preserve leading
    // zeros; this only prevents values such as 1001.0 in API responses.
    return Number.isInteger(v) ? String(v) : String(v);
  }
  return normalizeString_(v);
}

function parseWarehouseGroups_(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeString_).filter(Boolean);
  }
  const s = normalizeString_(value);
  if (!s) return [];
  return s.split(/[,،\n;|]+/).map((x) => normalizeString_(x)).filter(Boolean);
}

function parseBooleanLike_(value, defaultValue) {
  if (value === true || value === false) return value;
  if (typeof value === "number") return value !== 0;
  const s = normalizeString_(value).toLowerCase();
  if (!s) return defaultValue;
  if (["true", "1", "yes", "y", "نعم", "active", "مفعل", "نشط"].indexOf(s) !== -1) return true;
  if (["false", "0", "no", "n", "لا", "inactive", "غير مفعل", "موقوف", "غير نشط"].indexOf(s) !== -1) return false;
  return defaultValue;
}

function parseNumberValue_(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;

  let s = normalizeDigits_(String(value).trim())
    .replace(/[٬,\s_]/g, "")
    .replace(/٫/g, ".")
    .replace(/−/g, "-");
  if (!s) return null;

  let sign = 1;
  if (/^\(.*\)$/.test(s)) {
    sign = -1;
    s = s.slice(1, -1);
  }
  if (s.endsWith("-")) {
    sign *= -1;
    s = s.slice(0, -1);
  }

  const n = Number(s);
  return Number.isFinite(n) ? sign * n : null;
}

function toNumberOrString_(value) {
  if (value === null || value === undefined || value === "") return "";
  const n = parseNumberValue_(value);
  return n === null ? String(value).trim() : n;
}

function toNumberRequired_(value, fieldLabel) {
  const n = toNullableNumber_(value);
  if (n === null) throw httpError_(`${fieldLabel} مطلوب ويجب أن يكون رقمًا.`, 400);
  return n;
}

function toNullableNumber_(value) {
  return parseNumberValue_(value);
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
  const unique = Utilities.getUuid().replace(/-/g, "").slice(0, 8).toUpperCase();
  return `MATCH-${stamp}-${unique}`;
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
  ensureSheetHeaders_(users, USER_HEADERS);

  let log = ss.getSheetByName(CONFIG.MATCH_LOG_SHEET_NAME);
  if (!log) log = ss.insertSheet(CONFIG.MATCH_LOG_SHEET_NAME);
  ensureSheetHeaders_(log, MATCH_LOG_HEADERS);

  let audit = ss.getSheetByName(CONFIG.AUDIT_LOG_SHEET_NAME);
  if (!audit) audit = ss.insertSheet(CONFIG.AUDIT_LOG_SHEET_NAME);
  ensureSheetHeaders_(audit, AUDIT_LOG_HEADERS);

  return "Sheets are ready: Users, Match_Log, Audit_Log";
}
