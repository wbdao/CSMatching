(() => {
  "use strict";

  const state = {
    session: null,
    selectedCustomer: null,
    isBusy: false,
  };

  const els = {};

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    cacheEls();
    bindEvents();
    applyApiConfigState();
    restoreSession();
    updateCalculatedFields();
  }

  function cacheEls() {
    els.configWarning = document.getElementById("configWarning");
    els.loginSection = document.getElementById("loginSection");
    els.appSection = document.getElementById("appSection");
    els.loginForm = document.getElementById("loginForm");
    els.loginBtn = document.getElementById("loginBtn");
    els.loginMessage = document.getElementById("loginMessage");
    els.logoutBtn = document.getElementById("logoutBtn");
    els.currentUserName = document.getElementById("currentUserName");
    els.currentUserGroups = document.getElementById("currentUserGroups");
    els.sessionBadge = document.getElementById("sessionBadge");
    els.sessionBadgeText = document.getElementById("sessionBadgeText");

    els.searchForm = document.getElementById("searchForm");
    els.searchInput = document.getElementById("searchInput");
    els.searchBtn = document.getElementById("searchBtn");
    els.searchMessage = document.getElementById("searchMessage");
    els.searchResults = document.getElementById("searchResults");

    els.selectedCustomerBadge = document.getElementById("selectedCustomerBadge");
    els.matchForm = document.getElementById("matchForm");
    els.saveMatchBtn = document.getElementById("saveMatchBtn");
    els.resetMatchBtn = document.getElementById("resetMatchBtn");
    els.saveMessage = document.getElementById("saveMessage");

    // Customer display
    els.c_account = document.getElementById("c_account");
    els.c_name = document.getElementById("c_name");
    els.c_unifiedName = document.getElementById("c_unifiedName");
    els.c_telephone = document.getElementById("c_telephone");
    els.c_warehouseGroup = document.getElementById("c_warehouseGroup");
    els.c_accountStatus = document.getElementById("c_accountStatus");
    els.c_workerName = document.getElementById("c_workerName");
    els.c_worker = document.getElementById("c_worker");
    els.c_customerGroup = document.getElementById("c_customerGroup");
    els.c_segment = document.getElementById("c_segment");
    els.c_companyChain = document.getElementById("c_companyChain");
    els.c_paymentSchedule = document.getElementById("c_paymentSchedule");
    els.c_balance = document.getElementById("c_balance");
    els.c_creditLimit = document.getElementById("c_creditLimit");
    els.c_eligibleCreditLimit = document.getElementById("c_eligibleCreditLimit");
    els.c_idNumber = document.getElementById("c_idNumber");

    // Match form fields
    els.m_performedBy = document.getElementById("m_performedBy");
    els.m_matchDate = document.getElementById("m_matchDate");
    els.m_currentAddress = document.getElementById("m_currentAddress");
    els.m_correctAddress = document.getElementById("m_correctAddress");
    els.m_systemBalance = document.getElementById("m_systemBalance");
    els.m_customerBooksBalance = document.getElementById("m_customerBooksBalance");
    els.m_difference = document.getElementById("m_difference");
    els.m_matchStatus = document.getElementById("m_matchStatus");
    els.m_guaranteeDescription = document.getElementById("m_guaranteeDescription");
    els.m_lastInvoiceValue = document.getElementById("m_lastInvoiceValue");
    els.m_lastInvoiceDate = document.getElementById("m_lastInvoiceDate");
    els.m_whatsappNumbers = document.getElementById("m_whatsappNumbers");
    els.m_withdrawalsValue = document.getElementById("m_withdrawalsValue");
    els.m_collectionsValue = document.getElementById("m_collectionsValue");
    els.m_receivedReceiptFromRep = document.getElementById("m_receivedReceiptFromRep");
    els.m_receivedSystemInvoiceFromRep = document.getElementById("m_receivedSystemInvoiceFromRep");
    els.m_customerNotes = document.getElementById("m_customerNotes");
    els.m_customerIssues = document.getElementById("m_customerIssues");
    els.m_matchNotes = document.getElementById("m_matchNotes");
  }

  function bindEvents() {
    els.loginForm.addEventListener("submit", onLoginSubmit);
    els.logoutBtn.addEventListener("click", logout);
    els.searchForm.addEventListener("submit", onSearchSubmit);
    els.matchForm.addEventListener("submit", onSaveMatchSubmit);
    els.resetMatchBtn.addEventListener("click", () => resetMatchForm(true));

    els.m_systemBalance.addEventListener("input", updateCalculatedFields);
    els.m_customerBooksBalance.addEventListener("input", updateCalculatedFields);
  }

  function applyApiConfigState() {
    const configured = isApiConfigured();
    els.configWarning.classList.toggle("hidden", configured);
  }

  async function restoreSession() {
    const session = getSession();
    if (!session || !session.token) {
      showLoggedOut();
      return;
    }

    // Optimistically show session, then validate if API is configured.
    state.session = session;
    showLoggedIn(session);

    if (!isApiConfigured()) return;

    try {
      const res = await api.me();
      if (res && res.user) {
        state.session = { ...session, user: res.user, token: session.token };
        setSession(state.session);
        showLoggedIn(state.session);
      }
    } catch (err) {
      // Token may be expired/invalid
      clearSession();
      state.session = null;
      showLoggedOut();
      showMessage(els.loginMessage, "انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.", "warn");
    }
  }

  async function onLoginSubmit(e) {
    e.preventDefault();
    clearMessage(els.loginMessage);

    if (!isApiConfigured()) {
      showMessage(els.loginMessage, "لم يتم ضبط رابط API بعد. ضع رابط Apps Script في js/api.js", "error");
      return;
    }

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    if (!username || !password) {
      showMessage(els.loginMessage, "يرجى إدخال اسم المستخدم وكلمة المرور.", "error");
      return;
    }

    setBusy(els.loginBtn, true, "جارٍ الدخول...");
    try {
      const res = await api.login(username, password);
      const session = {
        token: res.token,
        user: res.user,
      };
      state.session = session;
      setSession(session);
      showLoggedIn(session);
      els.loginForm.reset();
      showMessage(els.searchMessage, "تم تسجيل الدخول. يمكنك البحث عن العملاء الآن.", "success");
    } catch (err) {
      showMessage(els.loginMessage, err.message || "فشل تسجيل الدخول.", "error");
    } finally {
      setBusy(els.loginBtn, false, "دخول");
    }
  }

  function logout() {
    clearSession();
    state.session = null;
    state.selectedCustomer = null;
    els.searchResults.innerHTML = "";
    els.searchInput.value = "";
    clearMessage(els.searchMessage);
    clearMessage(els.saveMessage);
    resetMatchForm(false);
    renderCustomer(null);
    showLoggedOut();
  }

  function showLoggedIn(session) {
    const user = session?.user || {};
    els.loginSection.classList.add("hidden");
    els.appSection.classList.remove("hidden");
    els.sessionBadge.classList.remove("hidden");
    els.sessionBadgeText.textContent = `مسجل الدخول: ${user.displayName || user.username || "-"}`;
    els.currentUserName.textContent = user.displayName || user.username || "-";
    els.currentUserGroups.textContent = formatWarehouseGroups(user.warehouseGroups);
    els.m_performedBy.value = user.displayName || user.username || "";
    if (!els.m_matchDate.value) {
      els.m_matchDate.value = toLocalDateTimeInputValue(new Date());
    }
  }

  function showLoggedOut() {
    els.loginSection.classList.remove("hidden");
    els.appSection.classList.add("hidden");
    els.sessionBadge.classList.add("hidden");
    els.sessionBadgeText.textContent = "غير مسجل الدخول";
  }

  async function onSearchSubmit(e) {
    e.preventDefault();
    clearMessage(els.searchMessage);

    if (!ensureSession()) return;
    const q = els.searchInput.value.trim();
    if (!q) {
      showMessage(els.searchMessage, "اكتب كود العميل أو الاسم أو رقم الهاتف للبحث.", "warn");
      return;
    }

    setBusy(els.searchBtn, true, "جارٍ البحث...");
    els.searchResults.innerHTML = '<div class="empty-state">جارٍ البحث...</div>';
    try {
      const res = await api.searchCustomers(q);
      const items = Array.isArray(res.items) ? res.items : [];
      renderSearchResults(items);
      if (!items.length) {
        showMessage(els.searchMessage, "لا توجد نتائج مطابقة ضمن صلاحياتك.", "warn");
      } else {
        showMessage(els.searchMessage, `تم العثور على ${items.length} نتيجة.`, "success");
      }
    } catch (err) {
      els.searchResults.innerHTML = "";
      handleApiError(err, els.searchMessage, "تعذر تنفيذ البحث.");
    } finally {
      setBusy(els.searchBtn, false, "بحث");
    }
  }

  function renderSearchResults(items) {
    if (!items.length) {
      els.searchResults.innerHTML = '<div class="empty-state">لا توجد نتائج.</div>';
      return;
    }

    els.searchResults.innerHTML = items.map((item) => {
      const account = escapeHtml(item.account || "");
      const name = escapeHtml(item.name || "");
      const unified = escapeHtml(item.unifiedName || "");
      const phone = escapeHtml(item.telephone || "");
      const wh = escapeHtml(item.warehouseGroup || "");
      const balance = escapeHtml(formatNumber(item.balance));
      return `
        <article class="result-item">
          <div class="result-main">
            <p class="result-title">${name || "(بدون اسم)"} <span class="muted">(${account || "-"})</span></p>
            <div class="result-meta">
              <span>الهاتف: ${phone || "-"}</span>
              <span>المخزن: ${wh || "-"}</span>
              <span>المديونية: ${balance}</span>
              ${unified ? `<span>الاسم الموحد: ${unified}</span>` : ""}
            </div>
          </div>
          <div class="result-actions">
            <button type="button" class="btn btn-secondary btn-small" data-select-account="${escapeAttr(item.account || "")}">اختيار</button>
          </div>
        </article>
      `;
    }).join("");

    els.searchResults.querySelectorAll("[data-select-account]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const account = btn.getAttribute("data-select-account");
        if (account) await loadCustomer(account);
      });
    });
  }

  async function loadCustomer(account) {
    if (!ensureSession()) return;
    clearMessage(els.saveMessage);
    showMessage(els.searchMessage, "جارٍ تحميل بيانات العميل...", "info");
    try {
      const res = await api.getCustomer(account);
      const customer = res.customer || res.item || null;
      if (!customer) throw new Error("لم يتم العثور على بيانات العميل.");
      state.selectedCustomer = customer;
      renderCustomer(customer);
      prefillMatchFormFromCustomer(customer);
      showMessage(els.searchMessage, "تم تحميل بيانات العميل. يمكنك إدخال المطابقة الآن.", "success");
      document.getElementById("m_customerBooksBalance").focus();
    } catch (err) {
      handleApiError(err, els.searchMessage, "تعذر تحميل بيانات العميل.");
    }
  }

  function renderCustomer(customer) {
    const c = customer || {};
    els.c_account.textContent = displayValue(c.account);
    els.c_name.textContent = displayValue(c.name);
    els.c_unifiedName.textContent = displayValue(c.unifiedName);
    els.c_telephone.textContent = displayValue(c.telephone);
    els.c_warehouseGroup.textContent = displayValue(c.warehouseGroup);
    els.c_accountStatus.textContent = displayValue(c.accountStatus);
    els.c_workerName.textContent = displayValue(c.workerName);
    els.c_worker.textContent = displayValue(c.worker);
    els.c_customerGroup.textContent = displayValue(c.customerGroup);
    els.c_segment.textContent = displayValue(c.segment);
    els.c_companyChain.textContent = displayValue(c.companyChain);
    els.c_paymentSchedule.textContent = displayValue(c.paymentSchedule);
    els.c_balance.textContent = formatNumber(c.balance);
    els.c_creditLimit.textContent = formatNumber(c.creditLimit);
    els.c_eligibleCreditLimit.textContent = formatNumber(c.eligibleCreditLimit);
    els.c_idNumber.textContent = displayValue(c.idNumber);

    if (customer && c.account) {
      els.selectedCustomerBadge.textContent = `عميل محدد: ${c.account}`;
      els.selectedCustomerBadge.className = "status-pill status-ok";
    } else {
      els.selectedCustomerBadge.textContent = "لم يتم اختيار عميل";
      els.selectedCustomerBadge.className = "status-pill status-neutral";
    }
  }

  function prefillMatchFormFromCustomer(customer) {
    // Keep entered values except fields that should follow selected customer.
    els.m_performedBy.value = state.session?.user?.displayName || state.session?.user?.username || "";
    els.m_systemBalance.value = toNumberInputValue(customer.balance);
    // Do not overwrite manual entry fields except system balance default.
    updateCalculatedFields();
  }

  function resetMatchForm(clearCustomer = false) {
    els.matchForm.reset();
    els.m_performedBy.value = state.session?.user?.displayName || state.session?.user?.username || "";
    els.m_matchDate.value = toLocalDateTimeInputValue(new Date());
    if (clearCustomer) {
      state.selectedCustomer = null;
      renderCustomer(null);
    } else if (state.selectedCustomer) {
      els.m_systemBalance.value = toNumberInputValue(state.selectedCustomer.balance);
    }
    clearMessage(els.saveMessage);
    updateCalculatedFields();
  }

  function updateCalculatedFields() {
    const systemBalance = parseNum(els.m_systemBalance.value);
    const booksBalance = parseNum(els.m_customerBooksBalance.value);

    if (systemBalance === null || booksBalance === null) {
      els.m_difference.value = "";
      els.m_matchStatus.value = "";
      return;
    }

    const diff = roundTo(systemBalance - booksBalance, 2);
    els.m_difference.value = formatNumber(diff);
    els.m_matchStatus.value = (diff > -1 && diff < 1) ? "مطابق" : "غير مطابق";
  }

  async function onSaveMatchSubmit(e) {
    e.preventDefault();
    clearMessage(els.saveMessage);

    if (!ensureSession()) return;
    if (!state.selectedCustomer || !state.selectedCustomer.account) {
      showMessage(els.saveMessage, "يجب اختيار عميل أولًا قبل حفظ المطابقة.", "error");
      return;
    }

    const validation = validateMatchForm();
    if (!validation.ok) {
      showMessage(els.saveMessage, validation.message, "error");
      return;
    }

    const payload = buildMatchPayload();
    setBusy(els.saveMatchBtn, true, "جارٍ الحفظ...");
    try {
      const res = await api.saveMatch(payload);
      const savedId = res.matchId || res.id || "";
      showMessage(
        els.saveMessage,
        `تم حفظ المطابقة بنجاح${savedId ? ` (رقم السجل: ${escapeHtml(String(savedId))})` : ""}. تم إنشاء سجل جديد.`,
        "success"
      );
      // Keep selected customer and system balance; clear match-entry fields for next visit.
      softResetAfterSave();
    } catch (err) {
      handleApiError(err, els.saveMessage, "تعذر حفظ المطابقة.");
    } finally {
      setBusy(els.saveMatchBtn, false, "حفظ المطابقة");
    }
  }

  function validateMatchForm() {
    const performedBy = els.m_performedBy.value.trim();
    const systemBalance = parseNum(els.m_systemBalance.value);
    const booksBalance = parseNum(els.m_customerBooksBalance.value);
    const notes = els.m_matchNotes.value.trim();

    if (!performedBy) return { ok: false, message: "اسم القائم بالمطابقة مطلوب. يرجى تسجيل الدخول مرة أخرى." };
    if (systemBalance === null) return { ok: false, message: "مديونية العميل بالسيستم مطلوبة ويجب أن تكون رقمًا." };
    if (booksBalance === null) return { ok: false, message: "رصيد الشركة لدى دفاتر العميل مطلوب ويجب أن تكون رقمًا." };
    if (!notes) return { ok: false, message: "ملاحظات المطابقة مطلوبة." };

    return { ok: true };
  }

  function buildMatchPayload() {
    const c = state.selectedCustomer || {};
    const systemBalance = parseNum(els.m_systemBalance.value);
    const booksBalance = parseNum(els.m_customerBooksBalance.value);
    const diff = roundTo(systemBalance - booksBalance, 2);
    const matchStatus = (diff > -1 && diff < 1) ? "مطابق" : "غير مطابق";

    return {
      performedBy: els.m_performedBy.value.trim(),
      matchDate: els.m_matchDate.value || "",
      account: c.account || "",
      customerSnapshot: {
        account: c.account || "",
        name: c.name || "",
        unifiedName: c.unifiedName || "",
        telephone: c.telephone || "",
        warehouseGroup: c.warehouseGroup || "",
        accountStatus: c.accountStatus || "",
        workerName: c.workerName || "",
        worker: c.worker || "",
        customerGroup: c.customerGroup || "",
        segment: c.segment || "",
        companyChain: c.companyChain || "",
        paymentSchedule: c.paymentSchedule || "",
        creditLimit: c.creditLimit ?? "",
        eligibleCreditLimit: c.eligibleCreditLimit ?? "",
        idNumber: c.idNumber || "",
        balance: c.balance ?? "",
      },
      currentAddress: els.m_currentAddress.value.trim(),
      correctAddress: els.m_correctAddress.value.trim(),
      systemDebtBalance: systemBalance,
      customerBooksBalance: booksBalance,
      differenceAmount: diff,
      matchStatus,
      toleranceRule: "-1 < الفرق < 1",
      guaranteeDescription: els.m_guaranteeDescription.value.trim(),
      lastInvoiceValue: toNullableNumber(els.m_lastInvoiceValue.value),
      lastInvoiceDate: els.m_lastInvoiceDate.value || "",
      followupWhatsappNumbers: els.m_whatsappNumbers.value.trim(),
      withdrawalsValue: toNullableNumber(els.m_withdrawalsValue.value),
      collectionsValue: toNullableNumber(els.m_collectionsValue.value),
      receivedReceiptFromRep: els.m_receivedReceiptFromRep.value,
      receivedSystemInvoiceFromRep: els.m_receivedSystemInvoiceFromRep.value,
      customerNotes: els.m_customerNotes.value.trim(),
      customerIssues: els.m_customerIssues.value.trim(),
      matchNotes: els.m_matchNotes.value.trim(),
      source: "web",
    };
  }

  function softResetAfterSave() {
    const keepAccount = state.selectedCustomer;
    els.m_currentAddress.value = "";
    els.m_correctAddress.value = "";
    els.m_customerBooksBalance.value = "";
    els.m_guaranteeDescription.value = "";
    els.m_lastInvoiceValue.value = "";
    els.m_lastInvoiceDate.value = "";
    els.m_whatsappNumbers.value = "";
    els.m_withdrawalsValue.value = "";
    els.m_collectionsValue.value = "";
    els.m_receivedReceiptFromRep.value = "";
    els.m_receivedSystemInvoiceFromRep.value = "";
    els.m_customerNotes.value = "";
    els.m_customerIssues.value = "";
    els.m_matchNotes.value = "";
    els.m_matchDate.value = toLocalDateTimeInputValue(new Date());
    if (keepAccount) {
      els.m_systemBalance.value = toNumberInputValue(keepAccount.balance);
    }
    updateCalculatedFields();
  }

  function ensureSession() {
    if (state.session && state.session.token) return true;
    showMessage(els.loginMessage, "يرجى تسجيل الدخول أولًا.", "warn");
    showLoggedOut();
    return false;
  }

  function handleApiError(err, targetEl, fallback) {
    const msg = err?.message || fallback;
    if (err?.status === 401) {
      clearSession();
      state.session = null;
      showLoggedOut();
      showMessage(els.loginMessage, "انتهت الجلسة أو بيانات الدخول غير صالحة. سجل الدخول مرة أخرى.", "warn");
      return;
    }
    showMessage(targetEl, msg, "error");
  }

  function setBusy(button, busy, label) {
    if (!button) return;
    button.disabled = !!busy;
    if (label) button.textContent = label;
  }

  function showMessage(el, text, type = "info") {
    if (!el) return;
    el.className = `message show ${type}`;
    el.textContent = text;
  }

  function clearMessage(el) {
    if (!el) return;
    el.className = "message";
    el.textContent = "";
  }

  function formatWarehouseGroups(groups) {
    if (Array.isArray(groups)) return groups.filter(Boolean).join(", ") || "-";
    if (typeof groups === "string" && groups.trim()) return groups;
    return "-";
  }

  function displayValue(v) {
    if (v === null || v === undefined) return "-";
    const s = String(v).trim();
    return s === "" ? "-" : s;
  }

  function formatNumber(v) {
    if (v === null || v === undefined || v === "") return "-";
    const n = Number(v);
    if (Number.isNaN(n)) return String(v);
    return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  function parseNum(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  function toNullableNumber(v) {
    const n = parseNum(v);
    return n === null ? "" : n;
  }

  function toNumberInputValue(v) {
    if (v === null || v === undefined || v === "") return "";
    const n = Number(v);
    return Number.isFinite(n) ? String(n) : "";
  }

  function roundTo(num, decimals) {
    const p = Math.pow(10, decimals);
    return Math.round((num + Number.EPSILON) * p) / p;
  }

  function toLocalDateTimeInputValue(date) {
    const pad = (n) => String(n).padStart(2, "0");
    const y = date.getFullYear();
    const m = pad(date.getMonth() + 1);
    const d = pad(date.getDate());
    const hh = pad(date.getHours());
    const mm = pad(date.getMinutes());
    return `${y}-${m}-${d}T${hh}:${mm}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/`/g, "&#96;");
  }
})();
