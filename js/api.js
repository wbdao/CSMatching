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
    const message = data?.message || data?.error || `حدث خطأ (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = data;
    throw error;
  }
  return data;
}

async function apiGet(action, params = {}) {
  if (!isApiConfigured()) {
    throw new Error("لم يتم ضبط رابط API بعد. راجع ملف js/api.js");
  }
  const url = new URL(API_BASE_URL);
  url.searchParams.set("action", action);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });
  const token = getAuthToken();
  if (token) url.searchParams.set("token", token);

  const response = await fetch(url.toString(), {
    method: "GET",
  });
  return parseApiResponse(response);
}

async function apiPost(action, payload = {}) {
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
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body,
  });
  return parseApiResponse(response);
}

const api = {
  login(username, password) {
    return apiPost("login", { username, password });
  },
  me() {
    return apiGet("me");
  },
  searchCustomers(query) {
    return apiGet("searchCustomers", { q: query });
  },
  getCustomer(account) {
    return apiGet("getCustomer", { account });
  },
  saveMatch(match) {
    return apiPost("saveMatch", { match });
  },
};
