/**
 * إعدادات الربط مع Google Apps Script
 * -----------------------------------
 * بعد نشر Apps Script Web App، ضع الرابط هنا.
 * مثال:
 * const API_BASE_URL = "https://script.google.com/macros/s/XXXX/exec";
 */
const API_BASE_URL = "https://script.google.com/macros/s/AKfycbyE6ysKqcmNEwn4ZvkPKe6tQUF-GE4DHtPPhwegUZxxSylZMzXi9rMLpuvPrKzzNy4/exec";

const APP_CONFIG = {
  STORAGE_KEY: "csmatching_session_v1",
  MATCH_TOLERANCE_RULE: "-1 < الفرق < 1",
  REQUEST_TIMEOUT_MS: 45000,
  CUSTOMERS_SHEET_NAME: "قاعده عملاء الشركه",
};

function isApiConfigured() {
  return typeof API_BASE_URL === "string" && API_BASE_URL.trim().length > 0 && !API_BASE_URL.includes("PASTE_");
}

function getSession() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setSession(session) {
  localStorage.setItem(APP_CONFIG.STORAGE_KEY, JSON.stringify(session));
}

function clearSession() {
  localStorage.removeItem(APP_CONFIG.STORAGE_KEY);
}

function getAuthToken() {
  return getSession()?.token || "";
}

async function parseApiResponse(response) {
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch (err) {
    throw new Error("استجابة غير صالحة من الخادم. تأكد من نشر Apps Script بشكل صحيح.");
  }
  if (!response.ok || data.ok === false) {
    // Apps Script Web Apps usually return HTTP 200 even for application
    // errors, so the JSON statusCode is the authoritative status here.
    const status = Number(data?.statusCode) || response.status;
    const message = data?.message || data?.error || `حدث خطأ (${status})`;
    const error = new Error(message);
    error.status = status;
    error.payload = data;
    throw error;
  }
  return data;
}

let activeApiRequests = 0;
function updateGlobalLoader() {
  const loader = document.getElementById("globalLoader");
  if (loader) loader.classList.toggle("hidden", activeApiRequests <= 0);
}

async function fetchWithTimeout(url, options = {}) {
  activeApiRequests += 1;
  updateGlobalLoader();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs || APP_CONFIG.REQUEST_TIMEOUT_MS);
  try {
    const { timeoutMs: _ignored, ...fetchOptions } = options;
    return await fetch(url, { ...fetchOptions, signal: controller.signal });
  } catch (err) {
    if (err?.name === "AbortError") {
      const timeoutError = new Error("انتهت مهلة الاتصال بالخادم. تحقق من الاتصال ثم حاول مرة أخرى.");
      timeoutError.code = "TIMEOUT";
      throw timeoutError;
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    activeApiRequests = Math.max(0, activeApiRequests - 1);
    updateGlobalLoader();
  }
}

async function apiPost(action, payload = {}, timeoutMs) {
  if (!isApiConfigured()) {
    throw new Error("لم يتم ضبط رابط API بعد. راجع ملف js/api.js");
  }
  const token = getAuthToken();
  const body = JSON.stringify({
    action,
    token,
    ...payload,
  });

  // Use text/plain to avoid CORS preflight issues with Apps Script Web Apps.
  // Authenticated reads also use POST so the session token and search terms
  // are not exposed in URL query strings.
  const response = await fetchWithTimeout(API_BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body,
    timeoutMs,
  });
  return parseApiResponse(response);
}

const api = {
  login(username, password) {
    return apiPost("login", { username, password });
  },
  me() {
    return apiPost("me");
  },
  logout() {
    return apiPost("logout");
  },
  searchCustomers(query) {
    return apiPost("searchCustomers", { q: query });
  },
  customerIndex() {
    return apiPost("customerIndex", {}, 120000);
  },
  getCustomer(account) {
    return apiPost("getCustomer", { account });
  },
  saveMatch(match) {
    return apiPost("saveMatch", { match }, match && match.reportPhoto ? 180000 : undefined);
  },
  dashboardMetrics() {
    return apiPost("dashboardMetrics");
  },
  customerWorklist(filters = {}) {
    return apiPost("customerWorklist", filters);
  },
  movementsIndex() {
    return apiPost("movementsIndex", {}, 300000);
  },
  customerMovements(account, limit = 50, fromDate = "", toDate = "") {
    return apiPost("customerMovements", { account, limit, fromDate, toDate });
  },
  listMatches(filters = {}) {
    return apiPost("listMatches", filters);
  },
  getReportPhoto(matchId) {
    return apiPost("getReportPhoto", { matchId }, 120000);
  },
  adminListAuditLog(filters = {}) {
    return apiPost("adminListAuditLog", filters);
  },
  adminListUsers() {
    return apiPost("adminListUsers");
  },
  adminCreateUser(user) {
    return apiPost("adminCreateUser", { user });
  },
  adminUpdateUser(user) {
    return apiPost("adminUpdateUser", { user });
  },
  adminResetUserPassword(username, newPassword) {
    return apiPost("adminResetUserPassword", { username, newPassword });
  },
  adminDeleteUser(username) {
    return apiPost("adminDeleteUser", { username });
  },
};
