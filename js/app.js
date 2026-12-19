(() => {
  "use strict";

  const state = {
    session: null,
    customerIndex: null,
    indexSyncPromise: null,
    movementsSyncPromise: null,
    selectedCustomer: null,
    isBusy: false,
    searchRequestSeq: 0,
    customerRequestSeq: 0,
    pendingSaveRequestId: "",
    matchDateManuallyEdited: false,
    managedUsers: [],
    editingUsername: "",
    usersRequestSeq: 0,
    activeView: "overview",
    historyOffset: 0,
    historyTotal: 0,
    historyLimit: 50,
    historyRequestSeq: 0,
    worklistOffset: 0,
    worklistTotal: 0,
    worklistLimit: 50,
    worklistRequestSeq: 0,
    auditOffset: 0,
    auditTotal: 0,
    auditLimit: 50,
    auditRequestSeq: 0,
    deferredInstallPrompt: null,
    reportPhotoDataUrl: "",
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
    els.currentUserRole = document.getElementById("currentUserRole");
    els.sessionBadge = document.getElementById("sessionBadge");
    els.sessionBadgeText = document.getElementById("sessionBadgeText");
    els.pageTitle = document.getElementById("pageTitle");
    els.pageEyebrow = document.getElementById("pageEyebrow");
    els.overviewUsersAction = document.getElementById("overviewUsersAction");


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
    els.m_systemBalanceEditReason = document.getElementById("m_systemBalanceEditReason");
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

    // User management (admin only)
    els.adminNavLink = document.getElementById("adminNavLink");
    els.auditNavLink = document.getElementById("auditNavLink");
    els.usersSection = document.getElementById("usersSection");
    els.addUserBtn = document.getElementById("addUserBtn");
    els.refreshUsersBtn = document.getElementById("refreshUsersBtn");
    els.userAdminSearch = document.getElementById("userAdminSearch");
    els.userAdminFilter = document.getElementById("userAdminFilter");
    els.userAdminMessage = document.getElementById("userAdminMessage");
    els.usersList = document.getElementById("usersList");
    els.usersTotalStat = document.getElementById("usersTotalStat");
    els.usersActiveStat = document.getElementById("usersActiveStat");
    els.usersAdminStat = document.getElementById("usersAdminStat");
    els.usersInactiveStat = document.getElementById("usersInactiveStat");
    els.userEditorPanel = document.getElementById("userEditorPanel");
    els.userEditorTitle = document.getElementById("userEditorTitle");
    els.userEditorForm = document.getElementById("userEditorForm");
    els.u_username = document.getElementById("u_username");
    els.u_displayName = document.getElementById("u_displayName");
    els.u_passwordField = document.getElementById("u_passwordField");
    els.u_password = document.getElementById("u_password");
    els.u_warehouseGroups = document.getElementById("u_warehouseGroups");
    els.u_role = document.getElementById("u_role");
    els.u_isActive = document.getElementById("u_isActive");
    els.cancelUserEditorBtn = document.getElementById("cancelUserEditorBtn");
    els.saveUserBtn = document.getElementById("saveUserBtn");
    els.userPasswordPanel = document.getElementById("userPasswordPanel");
    els.userPasswordForm = document.getElementById("userPasswordForm");
    els.u_resetUsername = document.getElementById("u_resetUsername");
    els.u_newPassword = document.getElementById("u_newPassword");
    els.u_confirmPassword = document.getElementById("u_confirmPassword");
    els.cancelUserPasswordBtn = document.getElementById("cancelUserPasswordBtn");
    els.saveUserPasswordBtn = document.getElementById("saveUserPasswordBtn");

    els.historyFilters = document.getElementById("historyFilters");
    els.historySearch = document.getElementById("historySearch");
    els.historyStatus = document.getElementById("historyStatus");
    els.historyWarehouse = document.getElementById("historyWarehouse");
    els.historyDateFrom = document.getElementById("historyDateFrom");
    els.historyDateTo = document.getElementById("historyDateTo");
    els.historySearchBtn = document.getElementById("historySearchBtn");
    els.exportMatchesBtn = document.getElementById("exportMatchesBtn");
    els.historyMessage = document.getElementById("historyMessage");
    els.historyList = document.getElementById("historyList");
    els.historyPrevBtn = document.getElementById("historyPrevBtn");
    els.historyNextBtn = document.getElementById("historyNextBtn");
    els.historyPageInfo = document.getElementById("historyPageInfo");
    els.refreshMetricsBtn = document.getElementById("refreshMetricsBtn");
    els.metricsMessage = document.getElementById("metricsMessage");
    els.metricTotal = document.getElementById("metricTotal");
    els.metricToday = document.getElementById("metricToday");
    els.metricMonth = document.getElementById("metricMonth");
    els.metricMatchRate = document.getElementById("metricMatchRate");
    els.metricUnmatched = document.getElementById("metricUnmatched");
    els.metricAvgDiff = document.getElementById("metricAvgDiff");
    els.metricUniqueCustomers = document.getElementById("metricUniqueCustomers");
    els.metricEdited = document.getElementById("metricEdited");
    els.metricsLast7 = document.getElementById("metricsLast7");
    els.metricsByWarehouse = document.getElementById("metricsByWarehouse");
    els.metricsByUserCard = document.getElementById("metricsByUserCard");
    els.metricsByUser = document.getElementById("metricsByUser");
    els.worklistFilters = document.getElementById("worklistFilters");
    els.worklistType = document.getElementById("worklistType");
    els.worklistOverdueDays = document.getElementById("worklistOverdueDays");
    els.worklistSearchBtn = document.getElementById("worklistSearchBtn");
    els.worklistResetBtn = document.getElementById("worklistResetBtn");
    els.worklistSearch = document.getElementById("worklistSearch");
    els.worklistWarehouseGroup = document.getElementById("worklistWarehouseGroup");
    els.worklistCustomerGroup = document.getElementById("worklistCustomerGroup");
    els.worklistSegment = document.getElementById("worklistSegment");
    els.worklistAccountStatus = document.getElementById("worklistAccountStatus");
    els.worklistWorkerName = document.getElementById("worklistWorkerName");
    els.worklistCompanyChain = document.getElementById("worklistCompanyChain");
    els.worklistPaymentSchedule = document.getElementById("worklistPaymentSchedule");
    els.worklistMinBalance = document.getElementById("worklistMinBalance");
    els.worklistNoPaymentDays = document.getElementById("worklistNoPaymentDays");
    els.movementSummary = document.getElementById("movementSummary");
    els.trialBalance = document.getElementById("trialBalance");
    els.trialFromDate = document.getElementById("trialFromDate");
    els.trialToDate = document.getElementById("trialToDate");
    els.trialApplyBtn = document.getElementById("trialApplyBtn");
    els.worklistMessage = document.getElementById("worklistMessage");
    els.worklistList = document.getElementById("worklistList");
    els.worklistPrevBtn = document.getElementById("worklistPrevBtn");
    els.worklistNextBtn = document.getElementById("worklistNextBtn");
    els.worklistPageInfo = document.getElementById("worklistPageInfo");
    els.worklistTotalStat = document.getElementById("worklistTotalStat");
    els.worklistNeverStat = document.getElementById("worklistNeverStat");
    els.worklistOverdueStat = document.getElementById("worklistOverdueStat");
    els.worklistUnmatchedStat = document.getElementById("worklistUnmatchedStat");
    els.auditFilters = document.getElementById("auditFilters");
    els.auditSearch = document.getElementById("auditSearch");
    els.auditActionType = document.getElementById("auditActionType");
    els.auditSearchBtn = document.getElementById("auditSearchBtn");
    els.auditMessage = document.getElementById("auditMessage");
    els.auditList = document.getElementById("auditList");
    els.auditPrevBtn = document.getElementById("auditPrevBtn");
    els.auditNextBtn = document.getElementById("auditNextBtn");
    els.auditPageInfo = document.getElementById("auditPageInfo");
    els.offlineBanner = document.getElementById("offlineBanner");
    els.installAppBtn = document.getElementById("installAppBtn");
    els.clearLocalDataBtn = document.getElementById("clearLocalDataBtn");
    els.syncStatusText = document.getElementById("syncStatusText");
    els.whatsappCustomerBtn = document.getElementById("whatsappCustomerBtn");
    els.captureLocationBtn = document.getElementById("captureLocationBtn");
    els.locationStatus = document.getElementById("locationStatus");
    els.m_visitLatitude = document.getElementById("m_visitLatitude");
    els.m_visitLongitude = document.getElementById("m_visitLongitude");
    els.m_visitLocationAccuracy = document.getElementById("m_visitLocationAccuracy");
  }

  function bindEvents() {
    els.loginForm.addEventListener("submit", onLoginSubmit);
    els.logoutBtn.addEventListener("click", logout);
    document.getElementById("trialModalClose")?.addEventListener("click", () => {
      document.getElementById("trialModal")?.classList.add("hidden");
    });
    document.getElementById("trialModal")?.addEventListener("click", (e) => {
      if (e.target.id === "trialModal") e.target.classList.add("hidden");
    });
    document.getElementById("photoModalClose")?.addEventListener("click", () => {
      document.getElementById("photoModal")?.classList.add("hidden");
    });
    document.getElementById("photoModal")?.addEventListener("click", (e) => {
      if (e.target.id === "photoModal") e.target.classList.add("hidden");
    });
    els.trialApplyBtn.addEventListener("click", () => {
      // Display only: recompute from movements already loaded in the
      // frontend. Never call the API from this button.
      if (Array.isArray(state.customerMovements)) {
        renderTrialBalance(computeTrialBalanceClient(
          state.customerMovements, els.trialFromDate.value, els.trialToDate.value));
      } else {
        els.trialBalance.innerHTML =
          '<div class="empty-state">حركات العميل لسه بتتحمل، استنى ثواني واضغط عرض الميزان تاني.</div>';
      }
    });
    els.matchForm.addEventListener("submit", onSaveMatchSubmit);
    els.resetMatchBtn.addEventListener("click", () => resetMatchForm(true));

    els.m_systemBalance.addEventListener("input", updateCalculatedFields);
    els.m_customerBooksBalance.addEventListener("input", updateCalculatedFields);
    els.m_matchDate.addEventListener("input", () => {
      state.matchDateManuallyEdited = true;
    });
    // Editing the form after a failed/uncertain save means the next submit
    // is a new record, so it must not reuse the previous request id.
    els.matchForm.addEventListener("input", () => {
      state.pendingSaveRequestId = "";
      saveMatchDraft();
    });
    els.captureLocationBtn.addEventListener("click", captureVisitLocation);
    const menuToggleBtn = document.getElementById("menuToggleBtn");
    const navOverlay = document.getElementById("navOverlay");
    const setNavOpen = (open) => {
      document.body.classList.toggle("nav-open", open);
      menuToggleBtn?.setAttribute("aria-expanded", String(open));
      menuToggleBtn?.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
    };
    menuToggleBtn?.addEventListener("click", () =>
      setNavOpen(!document.body.classList.contains("nav-open")));
    navOverlay?.addEventListener("click", () => setNavOpen(false));
    document.addEventListener("click", (e) => {
      if (!document.body.classList.contains("nav-open")) return;
      if (!e.target.closest(".sidebar") && !e.target.closest("#menuToggleBtn")) setNavOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setNavOpen(false);
    });
    document.querySelectorAll("[data-view-link]").forEach((link) =>
      link.addEventListener("click", () => setNavOpen(false)));
    document.getElementById("toggleExtraFieldsBtn")?.addEventListener("click", (e) => {
      const collapsed = els.matchForm.classList.toggle("extra-collapsed");
      e.currentTarget.setAttribute("aria-expanded", String(!collapsed));
      const hint = e.currentTarget.querySelector(".toggle-hint");
      if (hint) hint.textContent = collapsed ? "▸ إظهار" : "▾ طيّ";
    });
    document.getElementById("m_reportPhoto")?.addEventListener("change", onReportPhotoSelected);
    document.getElementById("removeReportPhotoBtn")?.addEventListener("click", () => setReportPhoto(""));
    document.getElementById("printMahdarBtn")?.addEventListener("click", () => printMatchReport());
    document.getElementById("printMahdarBtn2")?.addEventListener("click", () => printMatchReport());
    document.getElementById("printBlankMahdarBtn")?.addEventListener("click", () => printMatchReport(null, true));
    document.getElementById("mahdarSearchForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      renderMahdarResults();
    });
    document.getElementById("mahdarSearchInput")?.addEventListener("input", renderMahdarResults);
    document.getElementById("mahdarBulkSegment")?.addEventListener("change", populateMahdarBulkFilters);
    document.getElementById("mahdarBulkChain")?.addEventListener("change", updateMahdarBulkCount);
    document.getElementById("mahdarBulkOnlyMovements")?.addEventListener("change", updateMahdarBulkCount);
    document.getElementById("printBulkMahdarBtn")?.addEventListener("click", printBulkMahdar);
    bindInlineCustomerSearch("matchSearchForm", "matchSearchInput", "matchSearchResults", "match", "اختيار لهذه المطابقة");
    bindInlineCustomerSearch("customerSearchForm", "customerSearchInput", "customerSearchResults", "customer", "عرض بيانات العميل");
    const mahdarYearInput = document.getElementById("mahdarYear");
    if (mahdarYearInput) {
      const now = new Date();
      mahdarYearInput.value = localStorage.getItem("csmatching.mahdarYear")
        || String(now.getFullYear() + (now.getMonth() === 11 ? 1 : 0));
      mahdarYearInput.addEventListener("change", () => {
        const y = parseInt(mahdarYearInput.value, 10);
        if (y >= 2020 && y <= 2100) localStorage.setItem("csmatching.mahdarYear", String(y));
      });
    }
    els.installAppBtn.addEventListener("click", installApp);
    els.clearLocalDataBtn?.addEventListener("click", onClearLocalDataClick);
    window.addEventListener("online", updateConnectionStatus);
    window.addEventListener("offline", updateConnectionStatus);
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      els.installAppBtn.classList.remove("hidden");
    });
    updateConnectionStatus();
    registerServiceWorker();

    els.addUserBtn.addEventListener("click", openCreateUserEditor);
    els.refreshUsersBtn.addEventListener("click", () => loadManagedUsers(true));
    els.userAdminSearch.addEventListener("input", renderManagedUsers);
    els.userAdminFilter.addEventListener("change", renderManagedUsers);
    els.userEditorForm.addEventListener("submit", onSaveManagedUserSubmit);
    els.cancelUserEditorBtn.addEventListener("click", closeUserEditor);
    els.userPasswordForm.addEventListener("submit", onResetManagedUserPasswordSubmit);
    els.cancelUserPasswordBtn.addEventListener("click", closeUserPasswordPanel);
    els.historyFilters.addEventListener("submit", (e) => {
      e.preventDefault();
      state.historyOffset = 0;
      loadMatchHistory(true);
    });
    els.historyPrevBtn.addEventListener("click", () => {
      state.historyOffset = Math.max(0, state.historyOffset - state.historyLimit);
      loadMatchHistory(true);
    });
    els.historyNextBtn.addEventListener("click", () => {
      state.historyOffset += state.historyLimit;
      loadMatchHistory(true);
    });
    els.exportMatchesBtn.addEventListener("click", exportMatchHistory);
    els.refreshMetricsBtn.addEventListener("click", () => loadDashboardMetrics(true, true));
    els.worklistFilters.addEventListener("submit", (e) => {
      e.preventDefault();
      state.worklistOffset = 0;
      state.worklistChunkOffset = 0;
      state.worklistResponse = null;
      loadCustomerWorklist(true);
    });
    els.worklistPrevBtn.addEventListener("click", () => {
      state.worklistOffset = Math.max(0, state.worklistOffset - state.worklistLimit);
      if (state.worklistResponse) renderCustomerWorklist(state.worklistResponse);
      else loadCustomerWorklist(true);
    });
    els.worklistNextBtn.addEventListener("click", () => {
      state.worklistOffset += state.worklistLimit;
      const loaded = state.worklistResponse?.items?.length || 0;
      if (state.worklistResponse && state.worklistOffset < loaded) {
        renderCustomerWorklist(state.worklistResponse);
      } else if (state.worklistOffset < state.worklistTotal) {
        state.worklistChunkOffset = loaded;
        loadCustomerWorklist(true);
      } else if (state.worklistResponse) {
        renderCustomerWorklist(state.worklistResponse);
      } else {
        loadCustomerWorklist(true);
      }
    });
    els.worklistResetBtn.addEventListener("click", () => {
      els.worklistFilters.reset();
      els.worklistOverdueDays.value = "30";
      state.worklistOffset = 0;
      state.worklistChunkOffset = 0;
      state.worklistResponse = null;
      loadCustomerWorklist(true);
    });
    els.auditFilters.addEventListener("submit", (e) => {
      e.preventDefault();
      state.auditOffset = 0;
      loadAuditLog(true);
    });
    els.auditPrevBtn.addEventListener("click", () => {
      state.auditOffset = Math.max(0, state.auditOffset - state.auditLimit);
      loadAuditLog(true);
    });
    els.auditNextBtn.addEventListener("click", () => {
      state.auditOffset += state.auditLimit;
      loadAuditLog(true);
    });

    document.querySelectorAll("[data-view-link]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        showView(link.getAttribute("data-view-link"));
      });
    });
    document.querySelectorAll("[data-go-view]").forEach((button) => {
      button.addEventListener("click", () => showView(button.getAttribute("data-go-view")));
    });
    window.addEventListener("hashchange", () => {
      if (state.session?.token) showView(viewFromHash(), false);
    });
  }

  function applyApiConfigState() {
    const configured = isApiConfigured();
    els.configWarning.classList.toggle("hidden", configured);
  }

  async function onClearLocalDataClick() {
    if (!ensureSession()) return;
    const ok = window.confirm("\u0633\u064A\u062A\u0645 \u0645\u0633\u062D \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0643\u0627\u0634 \u0627\u0644\u0645\u062D\u0644\u064A (\u0641\u0647\u0631\u0633 \u0627\u0644\u0639\u0645\u0644\u0627\u0621/\u0627\u0644\u062D\u0631\u0643\u0627\u062A) \u062B\u0645 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629. \u0647\u0644 \u062A\u0631\u064A\u062F \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629\u061F");
    if (!ok) return;
    setBusy(els.clearLocalDataBtn, true, "\u062C\u0627\u0631\u064D \u0627\u0644\u0645\u0633\u062D...");
    try {
      await clearLocalAppData();
      showMessage(els.metricsMessage, "\u062A\u0645 \u0645\u0633\u062D \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062D\u0644\u064A\u0629. \u062C\u0627\u0631\u064D \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629...", "success");
      renderSyncStatus();
      state.indexSyncPromise = syncCustomerIndex(true);
      state.movementsSyncPromise = syncMovementsIndex(true);
      await Promise.allSettled([
        state.indexSyncPromise,
        state.movementsSyncPromise,
      ]);
      await Promise.allSettled([
        loadDashboardMetrics(false, true),
        loadCustomerWorklist(false, true),
        loadMatchHistory(false, true),
      ]);
      showMessage(els.metricsMessage, "\u062A\u0645\u062A \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0628\u0646\u062C\u0627\u062D.", "success");
    } catch (err) {
      handleApiError(err, els.metricsMessage, "\u062A\u0639\u0630\u0631 \u0645\u0633\u062D/\u0625\u0639\u0627\u062F\u0629 \u0645\u0632\u0627\u0645\u0646\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062D\u0644\u064A\u0629.");
    } finally {
      setBusy(els.clearLocalDataBtn, false, "\u0645\u0633\u062D/\u0625\u0639\u0627\u062F\u0629 \u0645\u0632\u0627\u0645\u0646\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062D\u0644\u064A\u0629");
      renderSyncStatus();
    }
  }

  async function restoreSession() {
    const session = getSession();
    if (!session || !session.token || isTokenExpired(session.token)) {
      clearSession();
      showLoggedOut();
      return;
    }

    if (!isApiConfigured()) {
      clearSession();
      showLoggedOut();
      return;
    }

    showLoggedOut();
    showMessage(els.loginMessage, "جارٍ التحقق من الجلسة...", "info");
    try {
      const res = await api.me();
      if (!res || !res.user) throw new Error("Invalid session");
      state.session = { ...session, user: res.user, token: session.token };
      setSession(state.session);
      showLoggedIn(state.session);
      clearMessage(els.loginMessage);
      warnIfNoWarehouseGroups(res.user);
    } catch (err) {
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
      if (!warnIfNoWarehouseGroups(res.user)) {
        showMessage(els.loginMessage, "تم تسجيل الدخول. يمكنك البحث عن العملاء الآن.", "success");
      }
    } catch (err) {
      showMessage(els.loginMessage, err.message || "فشل تسجيل الدخول.", "error");
    } finally {
      setBusy(els.loginBtn, false, "دخول");
    }
  }

  function syncTimestampKey(name) {
    const username = state.session?.user?.username || "anon";
    return `csmatching.${name}.${username}`;
  }

  function getSyncStatus() {
    let indexSyncedAt = 0;
    let movementsSyncedAt = 0;
    try { indexSyncedAt = Number(localStorage.getItem(syncTimestampKey("indexSyncedAt")) || 0); } catch (err) {}
    try { movementsSyncedAt = Number(localStorage.getItem(syncTimestampKey("movementsSyncedAt")) || 0); } catch (err) {}
    return {
      indexSyncedAt,
      movementsSyncedAt,
      indexCount: Array.isArray(state.customerIndex) ? state.customerIndex.length : 0,
    };
  }

  function formatSyncTime(ts) {
    if (!ts) return "\u0644\u0645 \u062A\u062A\u0645 \u0628\u0639\u062F";
    try {
      return new Date(ts).toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", year: "numeric", month: "2-digit", day: "2-digit" });
    } catch (err) {
      return new Date(ts).toLocaleString();
    }
  }

  function renderSyncStatus() {
    const el = document.getElementById("syncStatusText");
    if (!el) return;
    const s = getSyncStatus();
    const online = navigator.onLine ? "متصل" : "أوفلاين";
    el.textContent = `الحالة: ${online} | آخر مزامنة العملاء: ${formatSyncTime(s.indexSyncedAt)} | آخر مزامنة الحركات: ${formatSyncTime(s.movementsSyncedAt)} | العملاء المحملون محليًا: ${formatNumber(s.indexCount)}`;
  }

  async function clearLocalAppData() {
    const username = state.session?.user?.username || "anon";
    clearAppCache();
    try { localStorage.removeItem("csmatching.indexSyncedAt"); } catch (err) {}
    try { localStorage.removeItem("csmatching.movementsSyncedAt"); } catch (err) {}
    try { localStorage.removeItem(`csmatching.indexSyncedAt.${username}`); } catch (err) {}
    try { localStorage.removeItem(`csmatching.movementsSyncedAt.${username}`); } catch (err) {}
    try { localStorage.removeItem("csmatching.matchDraft.v1"); } catch (err) {}
    state.customerIndex = null;
    state.indexSyncPromise = null;
    state.movementsSyncPromise = null;
    if ("indexedDB" in window) {
      await new Promise((resolve) => {
        try {
          const req = indexedDB.deleteDatabase("csmatching-db");
          req.onsuccess = () => resolve();
          req.onerror = () => resolve();
          req.onblocked = () => resolve();
        } catch (err) {
          resolve();
        }
      });
    }
    renderSyncStatus();
  }

  async function logout() {
    const hadSession = Boolean(state.session?.token);
    if (hadSession && isApiConfigured()) {
      try {
        // Best effort only: local logout must not hang on a slow network.
        await Promise.race([
          api.logout(),
          new Promise((resolve) => setTimeout(resolve, 3000)),
        ]);
      } catch (err) {
        // The token still expires server-side; local state is cleared below.
      }
    }
    clearSession();
    await clearLocalAppData();
    state.searchItems = [];
    state.session = null;
    state.selectedCustomer = null;
    state.pendingSaveRequestId = "";
    state.searchRequestSeq += 1;
    state.customerRequestSeq += 1;
    state.usersRequestSeq += 1;
    state.managedUsers = [];
    state.editingUsername = "";
    clearMessage(els.saveMessage);
    clearMessage(els.userAdminMessage);
    els.usersList.innerHTML = "";
    closeUserEditor();
    closeUserPasswordPanel();
    resetMatchForm(false);
    renderCustomer(null);
    showLoggedOut();
  }

  function showLoggedIn(session) {
    const user = session?.user || {};
    document.body.classList.add("is-authenticated");
    els.loginSection.classList.add("hidden");
    els.appSection.classList.remove("hidden");
    els.sessionBadge.classList.remove("hidden");
    els.logoutBtn.classList.remove("hidden");
    updateCurrentUserHeader(user);
    renderSyncStatus();
    els.m_performedBy.value = user.displayName || user.username || "";
    if (!els.m_matchDate.value) {
      els.m_matchDate.value = toLocalDateTimeInputValue(new Date());
      state.matchDateManuallyEdited = false;
    }

    const isAdmin = isCurrentUserAdmin();
    els.adminNavLink.classList.toggle("hidden", !isAdmin);
    els.auditNavLink.classList.toggle("hidden", !isAdmin);
    els.overviewUsersAction.classList.toggle("hidden", !isAdmin);
    if (!isAdmin) {
      state.managedUsers = [];
      els.usersList.innerHTML = "";
      closeUserEditor();
      closeUserPasswordPanel();
    }
    showView(viewFromHash(), false);
    prefetchAppData();
  }

  // --- IndexedDB customer index (phase 1: local search) ---
  function openIdb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("csmatching-db", 2);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("customers")) {
          db.createObjectStore("customers", { keyPath: "account" });
        }
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta");
        if (!db.objectStoreNames.contains("movements")) {
          db.createObjectStore("movements", { keyPath: "account" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function idbReplaceCustomers(items, username) {
    const db = await openIdb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(["customers", "meta"], "readwrite");
      const store = tx.objectStore("customers");
      store.clear();
      items.forEach((item) => store.put(item));
      tx.objectStore("meta").put(
        { username, syncedAt: new Date().toISOString(), count: items.length },
        "customerIndex");
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }
  async function idbLoadCustomers(username) {
    try {
      const db = await openIdb();
      const meta = await new Promise((resolve) => {
        const req = db.transaction("meta").objectStore("meta").get("customerIndex");
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (!meta || meta.username !== username) { db.close(); return null; }
      const items = await new Promise((resolve) => {
        const req = db.transaction("customers").objectStore("customers").getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
      db.close();
      return items.length ? items : null;
    } catch { return null; }
  }
  async function syncCustomerIndex(force = false) {
    const username = state.session?.user?.username || "";
    if (!username) return;
    const cached = await idbLoadCustomers(username);
    if (cached) state.customerIndex = cached;
    renderSyncStatus();
    const syncedAt = Number(localStorage.getItem(syncTimestampKey("indexSyncedAt")) || 0);
    if (!force && cached && Date.now() - syncedAt < 6 * 3600000) return;
    try {
      const res = await api.customerIndex();
      const items = Array.isArray(res.items) ? res.items : [];
      if (items.length) {
        state.customerIndex = items;
        await idbReplaceCustomers(items, username);
        localStorage.setItem(syncTimestampKey("indexSyncedAt"), String(Date.now()));
      }
    } catch {
      // Older server or offline: keep cached index / API search fallback.
    } finally {
      renderSyncStatus();
    }
  }
  function normalizeLocalSearch(value) {
    return String(value || "")
      .replace(/[ً-ٰٟ]/g, "")
      .replace(/[إأآا]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
      .toLowerCase().replace(/\s+/g, " ").trim();
  }
  function localSearchCustomers(q) {
    const needle = normalizeLocalSearch(q);
    const matches = (state.customerIndex || []).filter((c) =>
      normalizeLocalSearch([c.account, c.name, c.unifiedName, c.telephone, c.workerName].join(" | "))
        .includes(needle));
    return { items: matches.slice(0, 50), hasMore: matches.length > 50 };
  }

  function movementAccountKey(account) {
    return String(account || "").trim().toLowerCase();
  }
  async function idbMovementsMeta(username) {
    try {
      const db = await openIdb();
      const meta = await new Promise((resolve) => {
        const req = db.transaction("meta").objectStore("meta").get("movementsIndex");
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      db.close();
      return meta && meta.username === username ? meta : null;
    } catch { return null; }
  }
  async function idbGetMovements(account) {
    const key = movementAccountKey(account);
    if (!key) return null;
    try {
      const db = await openIdb();
      let row = await new Promise((resolve) => {
        const req = db.transaction("movements").objectStore("movements").get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (!row) {
        // Rows written by older versions used the raw account casing.
        const all = await new Promise((resolve) => {
          const req = db.transaction("movements").objectStore("movements").getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => resolve([]);
        });
        row = all.find((r) => movementAccountKey(r.account) === key) || null;
      }
      db.close();
      // Freshness is governed by the one-time movements sync timestamp, so
      // stored rows stay usable offline instead of expiring per row.
      return row || null;
    } catch { return null; }
  }
  // أكواد الحسابات التي لها حركات محفوظة محليًا، لفلتر الطباعة الجماعية.
  async function idbMovementAccountKeys() {
    if (state.movementAccountKeys) return state.movementAccountKeys;
    try {
      const db = await openIdb();
      const keys = await new Promise((resolve) => {
        const req = db.transaction("movements").objectStore("movements").getAllKeys();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
      db.close();
      state.movementAccountKeys = new Set(keys.map((k) => movementAccountKey(k)));
    } catch {
      state.movementAccountKeys = new Set();
    }
    return state.movementAccountKeys;
  }

  async function syncMovementsIndex(force = false) {
    const username = state.session?.user?.username || "";
    if (!username) return;
    const syncedAt = Number(localStorage.getItem(syncTimestampKey("movementsSyncedAt")) || 0);
    const meta = await idbMovementsMeta(username);
    if (!force && meta && Date.now() - syncedAt < 6 * 3600000) {
      renderSyncStatus();
      return;
    }
    try {
      const db = await openIdb();
      const now = Date.now();
      let count = 0;
      let offset = 0;
      // Single request: the server reads movements once and returns all.
      while (offset !== null) {
        const res = await api.movementsIndex();
        const byAccount = res.byAccount || {};
        const summaries = res.summaries || {};
        await new Promise((resolve, reject) => {
          const tx = db.transaction(["movements", "meta"], "readwrite");
          const store = tx.objectStore("movements");
          Object.entries(byAccount).forEach(([account, tuples]) => {
            const key = movementAccountKey(account);
            if (!key) return;
            const items = Array.isArray(tuples) ? tuples.map((t) => Array.isArray(t) ? {
              date: t[0], amount: t[1], mvoucher: t[2], type: t[3],
              voucher: t[4], invoice: t[5], description: t[6], workerName: t[7],
            } : t) : [];
            store.put({
              account: key, items, cachedAt: now,
              summary: summaries[key] || {},
            });
            count += 1;
          });
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
        });
        offset = res.nextOffset;
        if (offset === undefined) break; // older server: single response
      }
      await new Promise((resolve, reject) => {
        const tx = db.transaction("meta", "readwrite");
        tx.objectStore("meta").put(
          { username, syncedAt: now, count }, "movementsIndex");
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      localStorage.setItem(syncTimestampKey("movementsSyncedAt"), String(now));
      state.movementAccountKeys = null;
    } catch (err) {
      console.warn("Movements sync failed:", err);
      state.movementsSyncError = err?.message || String(err);
    } finally {
      renderSyncStatus();
    }
  }

  function prefetchAppData() {
    // Start the one-time local dataset fetch immediately so an early search
    // or selection can await these same promises (no duplicate requests).
    renderSyncStatus();
    if (!state.indexSyncPromise) state.indexSyncPromise = syncCustomerIndex();
    if (!state.movementsSyncPromise) state.movementsSyncPromise = syncMovementsIndex();

    const run = async () => {
      await Promise.allSettled([
        state.indexSyncPromise,
        state.movementsSyncPromise,
      ]);
      // Everything below is a cache-backed initial load; later filter and
      // pagination actions read from the cache instead of the server.
      await Promise.allSettled([
        loadDashboardMetrics(false),
        loadCustomerWorklist(false),
        loadMatchHistory(false),
      ]);
      renderSyncStatus();
    };
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(run, { timeout: 3000 });
    } else {
      window.setTimeout(run, 600);
    }
  }

  function updateCurrentUserHeader(user) {
    els.sessionBadgeText.textContent = `مسجل الدخول: ${user.displayName || user.username || "-"}`;
    els.currentUserName.textContent = user.displayName || user.username || "-";
    const groups = Array.isArray(user.warehouseGroups)
      ? user.warehouseGroups.filter(Boolean)
      : String(user.warehouseGroups || "").split(",").map((g) => g.trim()).filter(Boolean);
    els.currentUserGroups.textContent = groups.length
      ? `${groups.length} مجموعة مخزن`
      : "لا توجد مجموعات";
    els.currentUserGroups.title = formatWarehouseGroups(user.warehouseGroups);
    const role = String(user.role || "matcher").toLowerCase();
    els.currentUserRole.textContent = role === "admin" ? "أدمن"
      : role === "supervisor" ? "مشرف" : "محاسب";
  }

  function showLoggedOut() {
    document.body.classList.remove("is-authenticated");
    els.loginSection.classList.remove("hidden");
    els.appSection.classList.add("hidden");
    els.sessionBadge.classList.add("hidden");
    els.logoutBtn.classList.add("hidden");
    els.sessionBadgeText.textContent = "غير مسجل الدخول";
    els.adminNavLink.classList.add("hidden");
    els.auditNavLink.classList.add("hidden");
    els.overviewUsersAction.classList.add("hidden");
    state.activeView = "overview";
    document.querySelectorAll("[data-view-section]").forEach((section) => {
      section.classList.toggle("hidden", section.getAttribute("data-view-section") !== "overview");
    });
    els.pageEyebrow.textContent = "لوحة العمل الميدانية";
    els.pageTitle.textContent = "مطابقة العملاء";
  }

  function viewFromHash() {
    const hash = String(window.location.hash || "").replace(/^#/, "");
    const aliases = {
      overviewSection: "overview",
      searchSection: "customer",
      customerSection: "customer",
      matchSection: "match",
      worklistSection: "worklist",
      historySection: "history",
      usersSection: "users",
      auditSection: "audit",
    };
    return aliases[hash] || hash || "overview";
  }

  function showView(view, updateHash = true) {
    const titles = {
      overview: ["لوحة العمل الميدانية", "نظرة عامة"],
      customer: ["الخطوة 1 · مراجعة البيانات", "بيانات العميل"],
      match: ["الخطوة 2 · التسجيل", "نموذج المطابقة"],
      mahdar: ["الطباعة الميدانية", "محضر المطابقة"],
      worklist: ["أولويات المتابعة", "قائمة عمل العملاء"],
      history: ["المتابعة والتقارير", "سجل المطابقات"],
      users: ["إدارة النظام", "إدارة المستخدمين"],
      audit: ["إدارة النظام", "سجل التدقيق"],
    };
    let nextView = titles[view] ? view : "overview";
    if ((nextView === "users" || nextView === "audit") && !isCurrentUserAdmin()) nextView = "overview";
    state.activeView = nextView;

    document.querySelectorAll("[data-view-section]").forEach((section) => {
      section.classList.toggle("hidden", section.getAttribute("data-view-section") !== nextView);
    });
    document.querySelectorAll("[data-view-link]").forEach((link) => {
      const isActive = link.getAttribute("data-view-link") === nextView;
      link.classList.toggle("is-active", isActive);
      if (isActive && window.innerWidth <= 920) {
        link.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    });
    els.pageEyebrow.textContent = titles[nextView][0];
    els.pageTitle.textContent = titles[nextView][1];

    if (updateHash && window.location.hash !== `#${nextView}`) {
      window.history.replaceState(null, "", `#${nextView}`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (nextView === "users") loadManagedUsers(false);
    if (nextView === "history") loadMatchHistory(false);
    if (nextView === "worklist") loadCustomerWorklist(false);
    if (nextView === "audit") loadAuditLog(false);
    if (nextView === "overview" && state.session?.token) loadDashboardMetrics(false);
    if (nextView === "customer") document.getElementById("customerSearchInput")?.focus();
    if (nextView === "mahdar") { populateMahdarBulkFilters(); document.getElementById("mahdarSearchInput")?.focus(); }
    if (nextView === "match") updateMatchCustomerBanner();
  }

  function isCurrentUserAdmin() {
    return String(state.session?.user?.role || "").toLowerCase() === "admin";
  }

  async function loadManagedUsers(showLoading) {
    if (!isCurrentUserAdmin() || !ensureSession()) return;
    const requestSeq = ++state.usersRequestSeq;
    if (showLoading) {
      els.usersList.innerHTML = '<div class="empty-state">جارٍ تحميل المستخدمين...</div>';
    }
    setBusy(els.refreshUsersBtn, true, "جارٍ التحديث...");
    try {
      const res = await api.adminListUsers();
      if (requestSeq !== state.usersRequestSeq) return;
      state.managedUsers = Array.isArray(res.users) ? res.users : [];
      renderManagedUsers();
    } catch (err) {
      if (requestSeq !== state.usersRequestSeq) return;
      els.usersList.innerHTML = "";
      handleApiError(err, els.userAdminMessage, "تعذر تحميل المستخدمين.");
    } finally {
      if (requestSeq === state.usersRequestSeq) {
        setBusy(els.refreshUsersBtn, false, "تحديث القائمة");
      }
    }
  }

  function renderManagedUsers() {
    const users = state.managedUsers || [];
    els.usersTotalStat.textContent = String(users.length);
    els.usersActiveStat.textContent = String(users.filter((u) => u.isActive).length);
    els.usersAdminStat.textContent = String(users.filter((u) => u.role === "supervisor").length);
    els.usersInactiveStat.textContent = String(users.filter((u) => !u.isActive).length);

    const query = els.userAdminSearch.value.trim().toLowerCase();
    const filter = els.userAdminFilter.value;
    const currentUsername = String(state.session?.user?.username || "").toLowerCase();
    const filtered = users.filter((user) => {
      if (filter === "active" && !user.isActive) return false;
      if (filter === "inactive" && user.isActive) return false;
      if (filter === "supervisor" && user.role !== "supervisor") return false;
      if (filter === "matcher" && user.role !== "matcher") return false;
      if (!query) return true;
      const haystack = [
        user.username,
        user.displayName,
        formatWarehouseGroups(user.warehouseGroups),
        user.role === "admin" ? "أدمن admin"
          : user.role === "supervisor" ? "مشرف supervisor" : "محاسب matcher",
      ].join(" ").toLowerCase();
      return haystack.includes(query);
    });

    if (!filtered.length) {
      els.usersList.innerHTML = '<div class="empty-state">لا توجد مستخدمون مطابقون للبحث أو التصفية.</div>';
      return;
    }

    els.usersList.innerHTML = filtered.map((user) => {
      const username = String(user.username || "");
      const isSelf = username.toLowerCase() === currentUsername;
      const initial = escapeHtml(String(user.displayName || username || "?").trim().charAt(0) || "?");
      const roleBadge = user.role === "admin"
        ? '<span class="user-badge badge-admin">أدمن</span>'
        : user.role === "supervisor"
          ? '<span class="user-badge badge-supervisor">مشرف</span>'
          : '<span class="user-badge badge-matcher">محاسب</span>';
      const activeBadge = user.isActive
        ? '<span class="user-badge badge-active">مفعّل</span>'
        : '<span class="user-badge badge-inactive">موقوف</span>';
      const legacyBadge = user.hasLegacyPassword && !user.hasPasswordHash
        ? '<span class="user-badge badge-legacy">كلمة مرور نصية قديمة</span>'
        : "";
      const selfBadge = isSelf ? '<span class="user-badge badge-matcher">حسابك الحالي</span>' : "";
      const lastLogin = user.lastLoginAt ? formatAdminDate(user.lastLoginAt) : "لم يسجل الدخول بعد";

      return `
        <article class="user-card ${user.isActive ? "" : "is-inactive"}">
          <div class="user-card-main">
            <div class="user-avatar" aria-hidden="true">${initial}</div>
            <div>
              <h3>${escapeHtml(user.displayName || username || "-")}</h3>
              <div class="user-username">${escapeHtml(username)}</div>
              <div class="user-badges">${roleBadge}${activeBadge}${legacyBadge}${selfBadge}</div>
              <div class="user-meta">
                <span>المخازن: ${escapeHtml(formatWarehouseGroups(user.warehouseGroups))}</span>
                <span>آخر دخول: ${escapeHtml(lastLogin)}</span>
              </div>
            </div>
          </div>
          <div class="user-actions">
            <button type="button" class="btn btn-secondary btn-small" data-user-action="edit" data-username="${escapeAttr(username)}">تعديل</button>
            <button type="button" class="btn btn-secondary btn-small" data-user-action="password" data-username="${escapeAttr(username)}">كلمة المرور</button>
            <button type="button" class="btn btn-secondary btn-small" data-user-action="toggle" data-username="${escapeAttr(username)}" ${isSelf ? "disabled" : ""}>${user.isActive ? "تعطيل" : "تفعيل"}</button>
            <button type="button" class="btn btn-danger-soft btn-small" data-user-action="delete" data-username="${escapeAttr(username)}" ${isSelf ? "disabled" : ""}>حذف</button>
          </div>
        </article>
      `;
    }).join("");

    els.usersList.querySelectorAll("[data-user-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const username = button.getAttribute("data-username") || "";
        const action = button.getAttribute("data-user-action");
        const user = findManagedUser(username);
        if (!user) return;
        if (action === "edit") openEditUserEditor(user);
        if (action === "password") openUserPasswordPanel(user);
        if (action === "toggle") toggleManagedUserActive(user, button);
        if (action === "delete") deleteManagedUser(user, button);
      });
    });
  }

  function findManagedUser(username) {
    const target = String(username || "").toLowerCase();
    return (state.managedUsers || []).find((u) => String(u.username || "").toLowerCase() === target) || null;
  }

  function formatAdminDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString("ar-EG", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function openCreateUserEditor() {
    state.editingUsername = "";
    els.userEditorForm.reset();
    els.userEditorTitle.textContent = "إضافة مستخدم جديد";
    els.u_username.readOnly = false;
    els.u_passwordField.classList.remove("hidden");
    els.u_password.required = true;
    els.u_role.disabled = false;
    document.getElementById("u_roleAdminOption").hidden = true;
    els.u_role.value = "matcher";
    els.u_isActive.value = "true";
    els.saveUserBtn.textContent = "إنشاء المستخدم";
    closeUserPasswordPanel();
    els.userEditorPanel.classList.remove("hidden");
    els.userEditorPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    els.u_username.focus();
  }

  function openEditUserEditor(user) {
    state.editingUsername = user.username;
    els.userEditorForm.reset();
    els.userEditorTitle.textContent = `تعديل المستخدم: ${user.displayName || user.username}`;
    els.u_username.value = user.username || "";
    els.u_username.readOnly = true;
    els.u_displayName.value = user.displayName || "";
    els.u_password.value = "";
    els.u_password.required = false;
    els.u_passwordField.classList.add("hidden");
    els.u_warehouseGroups.value = Array.isArray(user.warehouseGroups)
      ? user.warehouseGroups.join(",")
      : String(user.warehouseGroups || "");
    const adminOption = document.getElementById("u_roleAdminOption");
    if (user.role === "admin") {
      adminOption.hidden = false;
      els.u_role.value = "admin";
      els.u_role.disabled = true;
    } else {
      adminOption.hidden = true;
      els.u_role.disabled = false;
      els.u_role.value = user.role === "supervisor" ? "supervisor" : "matcher";
    }
    els.u_isActive.value = user.isActive ? "true" : "false";
    els.saveUserBtn.textContent = "حفظ التعديلات";
    closeUserPasswordPanel();
    els.userEditorPanel.classList.remove("hidden");
    els.userEditorPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    els.u_displayName.focus();
  }

  function closeUserEditor() {
    if (!els.userEditorPanel) return;
    state.editingUsername = "";
    els.userEditorPanel.classList.add("hidden");
    els.userEditorForm.reset();
    els.u_password.value = "";
  }

  async function onSaveManagedUserSubmit(e) {
    e.preventDefault();
    clearMessage(els.userAdminMessage);
    if (!isCurrentUserAdmin() || !ensureSession()) return;

    const isEditing = Boolean(state.editingUsername);
    const payload = {
      username: els.u_username.value.trim().toLowerCase(),
      displayName: els.u_displayName.value.trim(),
      warehouseGroups: els.u_warehouseGroups.value.split(/[,،\n;|]+/).map((x) => x.trim()).filter(Boolean),
      role: els.u_role.value,
      isActive: els.u_isActive.value === "true",
    };

    if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(payload.username)) {
      showMessage(els.userAdminMessage, "اسم المستخدم يجب أن يكون من 3 إلى 40 حرفًا إنجليزيًا صغيرًا أو رقمًا.", "error");
      return;
    }
    if (!payload.displayName) {
      showMessage(els.userAdminMessage, "اسم العرض مطلوب.", "error");
      return;
    }
    if (!payload.warehouseGroups.length) {
      showMessage(els.userAdminMessage, "حدد مجموعة مخزن واحدة على الأقل.", "error");
      return;
    }
    if (!isEditing) {
      payload.password = els.u_password.value.trim();
      if (payload.password.length < 8) {
        showMessage(els.userAdminMessage, "كلمة المرور يجب أن تكون 8 أحرف على الأقل.", "error");
        return;
      }
    }

    setBusy(els.saveUserBtn, true, isEditing ? "جارٍ الحفظ..." : "جارٍ الإنشاء...");
    try {
      const res = isEditing
        ? await api.adminUpdateUser(payload)
        : await api.adminCreateUser(payload);
      closeUserEditor();
      showMessage(els.userAdminMessage, res.message || "تم حفظ المستخدم بنجاح.", "success");
      await loadManagedUsers(false);
      if (payload.username === String(state.session?.user?.username || "").toLowerCase()) {
        await refreshCurrentUserHeader();
      }
    } catch (err) {
      handleApiError(err, els.userAdminMessage, "تعذر حفظ المستخدم.");
    } finally {
      setBusy(els.saveUserBtn, false, isEditing ? "حفظ التعديلات" : "إنشاء المستخدم");
    }
  }

  function openUserPasswordPanel(user) {
    closeUserEditor();
    els.userPasswordForm.reset();
    els.u_resetUsername.value = user.username || "";
    els.userPasswordPanel.classList.remove("hidden");
    els.userPasswordPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    els.u_newPassword.focus();
  }

  function closeUserPasswordPanel() {
    if (!els.userPasswordPanel) return;
    els.userPasswordPanel.classList.add("hidden");
    els.userPasswordForm.reset();
    els.u_newPassword.value = "";
    els.u_confirmPassword.value = "";
  }

  async function onResetManagedUserPasswordSubmit(e) {
    e.preventDefault();
    clearMessage(els.userAdminMessage);
    if (!isCurrentUserAdmin() || !ensureSession()) return;

    const username = els.u_resetUsername.value.trim().toLowerCase();
    const newPassword = els.u_newPassword.value.trim();
    const confirmPassword = els.u_confirmPassword.value.trim();
    if (newPassword.length < 8) {
      showMessage(els.userAdminMessage, "كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showMessage(els.userAdminMessage, "تأكيد كلمة المرور غير مطابق.", "error");
      return;
    }

    const isSelf = username === String(state.session?.user?.username || "").toLowerCase();
    setBusy(els.saveUserPasswordBtn, true, "جارٍ التغيير...");
    try {
      const res = await api.adminResetUserPassword(username, newPassword);
      closeUserPasswordPanel();
      if (isSelf) {
        clearSession();
        state.session = null;
        state.managedUsers = [];
        showLoggedOut();
        showMessage(els.loginMessage, res.message || "تم تغيير كلمة المرور. سجل الدخول مرة أخرى.", "success");
        return;
      }
      showMessage(els.userAdminMessage, res.message || "تمت إعادة تعيين كلمة المرور.", "success");
      await loadManagedUsers(false);
    } catch (err) {
      handleApiError(err, els.userAdminMessage, "تعذر تغيير كلمة المرور.");
    } finally {
      setBusy(els.saveUserPasswordBtn, false, "تغيير كلمة المرور");
    }
  }

  async function toggleManagedUserActive(user, button) {
    clearMessage(els.userAdminMessage);
    if (!isCurrentUserAdmin() || !ensureSession()) return;
    const nextIsActive = !user.isActive;
    const actionLabel = nextIsActive ? "تفعيل" : "تعطيل";
    if (!window.confirm(`هل تريد ${actionLabel} حساب ${user.displayName || user.username}؟`)) return;

    setBusy(button, true, "جارٍ التنفيذ...");
    try {
      const res = await api.adminUpdateUser({
        username: user.username,
        displayName: user.displayName,
        warehouseGroups: user.warehouseGroups,
        role: user.role,
        isActive: nextIsActive,
      });
      showMessage(els.userAdminMessage, res.message || `تم ${actionLabel} المستخدم.`, "success");
      await loadManagedUsers(false);
    } catch (err) {
      handleApiError(err, els.userAdminMessage, `تعذر ${actionLabel} المستخدم.`);
      renderManagedUsers();
    }
  }

  async function deleteManagedUser(user, button) {
    clearMessage(els.userAdminMessage);
    if (!isCurrentUserAdmin() || !ensureSession()) return;
    const confirmed = window.confirm(
      `حذف حساب ${user.displayName || user.username} نهائيًا؟\nلن يتم حذف سجلات المطابقة السابقة، لكن المستخدم لن يستطيع تسجيل الدخول.`
    );
    if (!confirmed) return;

    setBusy(button, true, "جارٍ الحذف...");
    try {
      const res = await api.adminDeleteUser(user.username);
      closeUserEditor();
      closeUserPasswordPanel();
      showMessage(els.userAdminMessage, res.message || "تم حذف المستخدم.", "success");
      await loadManagedUsers(false);
    } catch (err) {
      handleApiError(err, els.userAdminMessage, "تعذر حذف المستخدم.");
      renderManagedUsers();
    }
  }

  async function refreshCurrentUserHeader() {
    try {
      const res = await api.me();
      if (!res?.user || !state.session) return;
      state.session = { ...state.session, user: res.user };
      setSession(state.session);
      updateCurrentUserHeader(res.user);
      els.m_performedBy.value = res.user.displayName || res.user.username || "";
      const isAdmin = isCurrentUserAdmin();
      els.adminNavLink.classList.toggle("hidden", !isAdmin);
    els.auditNavLink.classList.toggle("hidden", !isAdmin);
      els.overviewUsersAction.classList.toggle("hidden", !isAdmin);
      if (!isAdmin && (state.activeView === "users" || state.activeView === "audit")) showView("overview");
    } catch (err) {
      // The admin operation already succeeded; a stale header can be
      // refreshed by reloading or signing in again.
    }
  }

  // --- Safe local cache (short TTL, per user, cleared on logout) ---
  const CACHE_PREFIX = "csmatching.cache.v1.";
  const CACHE_TTL_MS = 2 * 60 * 1000;
  const FILTER_OPTIONS_TTL_MS = 24 * 60 * 60 * 1000;

  function cacheKey(name) {
    const username = state.session?.user?.username || "anon";
    return CACHE_PREFIX + username + "." + name;
  }

  function readCache(name, ttlMs) {
    try {
      const raw = localStorage.getItem(cacheKey(name));
      if (!raw) return null;
      const entry = JSON.parse(raw);
      if (!entry || typeof entry.savedAt !== "number") return null;
      return { data: entry.data, fresh: Date.now() - entry.savedAt < ttlMs };
    } catch (err) {
      return null;
    }
  }

  function writeCache(name, data) {
    try {
      localStorage.setItem(cacheKey(name),
        JSON.stringify({ savedAt: Date.now(), data: data }));
    } catch (err) { /* storage full/unavailable: cache is best-effort */ }
  }

  function clearAppCache() {
    try {
      Object.keys(localStorage)
        .filter((key) => key.startsWith(CACHE_PREFIX))
        .forEach((key) => localStorage.removeItem(key));
    } catch (err) {}
  }

  async function loadDashboardMetrics(showLoading, force = false) {
    if (!ensureSession()) return;
    const cached = readCache("metrics", CACHE_TTL_MS);
    if (cached) {
      renderDashboardMetrics(cached.data);
      if (cached.fresh && !force) return;
    }
    setBusy(els.refreshMetricsBtn, true, "جارٍ التحديث...");
    try {
      const res = await api.dashboardMetrics();
      writeCache("metrics", res);
      renderDashboardMetrics(res);
      clearMessage(els.metricsMessage);
    } catch (err) {
      handleApiError(err, els.metricsMessage, "تعذر تحميل مؤشرات لوحة التحكم.");
    } finally {
      setBusy(els.refreshMetricsBtn, false, "تحديث المؤشرات");
    }
  }

  function renderDashboardMetrics(res) {
    const m = res.metrics || {};
    els.metricTotal.textContent = formatNumber(m.total ?? 0);
    els.metricToday.textContent = formatNumber(m.today ?? 0);
    els.metricMonth.textContent = formatNumber(m.thisMonth ?? 0);
    els.metricMatchRate.textContent = `${formatNumber(m.matchRate ?? 0)}%`;
    els.metricUnmatched.textContent = formatNumber(m.unmatched ?? 0);
    els.metricAvgDiff.textContent = formatNumber(m.averageAbsoluteDifference ?? 0);
    els.metricUniqueCustomers.textContent = formatNumber(m.uniqueCustomers ?? 0);
    els.metricEdited.textContent = formatNumber(m.editedBalances ?? 0);

    const days = Array.isArray(res.last7Days) ? res.last7Days : [];
    const maxDay = Math.max(1, ...days.map((d) => Number(d.count) || 0));
    els.metricsLast7.innerHTML = days.map((day) => `
      <div class="bar-item">
        <strong>${escapeHtml(formatNumber(day.count ?? 0))}</strong>
        <div class="bar-track"><div class="bar-fill" style="height:${Math.max(3, ((Number(day.count) || 0) / maxDay) * 100)}%"></div></div>
        <span>${escapeHtml(day.label || "")}</span>
      </div>
    `).join("") || '<div class="empty-state">لا توجد بيانات.</div>';

    const renderRanks = (items, labelKey) => {
      if (!items.length) return '<div class="empty-state">لا توجد بيانات بعد.</div>';
      const max = Math.max(1, ...items.map((item) => Number(item.total) || 0));
      return items.map((item) => `
        <div class="rank-row">
          <div class="rank-row-head">
            <strong>${escapeHtml(item[labelKey] || item.username || "-")}</strong>
            <span>${escapeHtml(formatNumber(item.total ?? 0))} · مطابق ${escapeHtml(formatNumber(item.matched ?? 0))}</span>
          </div>
          <div class="rank-track"><div class="rank-fill" style="width:${((Number(item.total) || 0) / max) * 100}%"></div></div>
        </div>
      `).join("");
    };
    els.metricsByWarehouse.innerHTML = renderRanks(
      Array.isArray(res.byWarehouse) ? res.byWarehouse : [], "name"
    );
    const byUser = Array.isArray(res.byUser) ? res.byUser : [];
    els.metricsByUserCard.classList.toggle("hidden", !byUser.length);
    els.metricsByUser.innerHTML = renderRanks(byUser, "name");
  }

  async function loadCustomerWorklist(showLoading, force = false) {
    if (!ensureSession()) return;
    const requestSeq = ++state.worklistRequestSeq;
    if (showLoading) {
      els.worklistList.innerHTML = '<div class="empty-state">جارٍ تجهيز قائمة العمل...</div>';
    }
    const payload = {
        q: els.worklistSearch.value.trim(),
        warehouseGroup: els.worklistWarehouseGroup.value,
        customerGroup: els.worklistCustomerGroup.value,
        segment: els.worklistSegment.value,
        accountStatus: els.worklistAccountStatus.value,
        workerName: els.worklistWorkerName.value,
        companyChain: els.worklistCompanyChain.value,
        paymentSchedule: els.worklistPaymentSchedule.value,
        minBalance: Number(els.worklistMinBalance.value) || 0,
        noPaymentDays: Number(els.worklistNoPaymentDays.value) || 0,
        type: els.worklistType.value,
        overdueDays: Number(els.worklistOverdueDays.value) || 30,
        limit: 500,
        offset: state.worklistChunkOffset || 0,
        includeFilterOptions: !readCache("worklistFilterOptions", FILTER_OPTIONS_TTL_MS)?.fresh,
    };
    const cacheName = "worklist." + JSON.stringify(payload);
    const cached = readCache(cacheName, CACHE_TTL_MS);
    if (cached) {
      state.worklistTotal = Number(cached.data.total) || 0;
      state.worklistResponse = cached.data;
      renderCustomerWorklist(cached.data);
      // Applying a filter or paginating reuses cached data. Only the initial
      // open (stale cache) or an explicit force hits the server again.
      if (!force && (showLoading || cached.fresh)) return;
    } else {
      const cachedOptions = readCache("worklistFilterOptions", FILTER_OPTIONS_TTL_MS);
      if (cachedOptions) fillWorklistFilterOptions(cachedOptions.data);
    }
    setBusy(els.worklistSearchBtn, true, "جارٍ التحديث...");
    try {
      const res = await api.customerWorklist(payload);
      writeCache(cacheName, res);
      if (res.filterOptions) writeCache("worklistFilterOptions", res.filterOptions);
      if (requestSeq !== state.worklistRequestSeq) return;
      state.worklistTotal = Number(res.total) || 0;
      if (state.worklistChunkOffset && state.worklistResponse) {
        res.items = [...(state.worklistResponse.items || []), ...(res.items || [])];
        res.summary = state.worklistResponse.summary;
      }
      state.worklistResponse = res;
      renderCustomerWorklist(res);
      if (!res.filterOptions && payload.includeFilterOptions) {
        showMessage(
          els.worklistMessage,
          "الفلاتر تحتاج أحدث نسخة من Apps Script: انسخ Code.gs الجديد وانشر New version ثم حدّث الصفحة.",
          "warn"
        );
      } else {
        clearMessage(els.worklistMessage);
      }
    } catch (err) {
      if (requestSeq !== state.worklistRequestSeq) return;
      els.worklistList.innerHTML = "";
      handleApiError(err, els.worklistMessage, "تعذر تحميل قائمة العمل.");
    } finally {
      if (requestSeq === state.worklistRequestSeq) {
        setBusy(els.worklistSearchBtn, false, "تحديث القائمة");
      }
    }
  }

  function fillWorklistFilterOptions(options) {
    if (!options) return;
    const fill = (select, values, allLabel) => {
      if (!select || !Array.isArray(values)) return;
      const current = select.value;
      select.innerHTML = `<option value="">${escapeHtml(allLabel)}</option>` +
        values.map((value) =>
          `<option value="${escapeAttr(value)}">${escapeHtml(value)}</option>`).join("");
      select.value = values.includes(current) ? current : "";
    };
    fill(els.worklistWarehouseGroup, options.warehouseGroups, "كل المخازن");
    fill(els.worklistCustomerGroup, options.customerGroups, "كل المجموعات");
    fill(els.worklistSegment, options.segments, "كل المحافظات");
    fill(els.worklistAccountStatus, options.accountStatuses, "كل الحالات");
    fill(els.worklistWorkerName, options.workerNames, "كل الموظفين");
    fill(els.worklistCompanyChain, options.companyChains, "كل المراكز");
    fill(els.worklistPaymentSchedule, options.paymentSchedules, "كل الجداول");
  }

  function renderCustomerWorklist(res) {
    fillWorklistFilterOptions(res.filterOptions);
    const allItems = Array.isArray(res.items) ? res.items : [];
    const items = allItems.slice(
      state.worklistOffset, state.worklistOffset + state.worklistLimit);
    const summary = res.summary || {};
    els.worklistTotalStat.textContent = formatNumber(summary.total ?? 0);
    els.worklistNeverStat.textContent = formatNumber(summary.neverMatched ?? 0);
    els.worklistOverdueStat.textContent = formatNumber(summary.overdue ?? 0);
    els.worklistUnmatchedStat.textContent = formatNumber(summary.unmatched ?? 0);

    if (!items.length) {
      els.worklistList.innerHTML = '<div class="empty-state">لا يوجد عملاء ضمن أولوية التصفية الحالية.</div>';
    } else {
      els.worklistList.innerHTML = items.map((item) => `
        <article class="history-card">
          <div class="history-card-head">
            <div>
              <h3>${escapeHtml(item.name || "-")} <span class="muted">(${escapeHtml(item.account || "-")})</span></h3>
              <div class="history-meta">
                <span>المخزن: ${escapeHtml(item.warehouseGroup || "-")}</span>
                <span>المديونية: ${escapeHtml(formatNumber(item.balance))}</span>
                ${item.telephone ? `<span>الهاتف: ${escapeHtml(item.telephone)}</span>` : ""}
                <span>آخر مطابقة: ${item.lastMatchAt ? escapeHtml(formatAdminDate(item.lastMatchAt)) : "لا توجد"}</span>
                ${item.lastMatchStatus ? `<span>الحالة: ${escapeHtml(item.lastMatchStatus)}</span>` : ""}
                ${item.companyChain ? `<span>المركز: ${escapeHtml(item.companyChain)}</span>` : ""}
                ${item.customerGroup ? `<span>مجموعة العميل: ${escapeHtml(item.customerGroup)}</span>` : ""}
                ${item.segment ? `<span>المحافظة: ${escapeHtml(item.segment)}</span>` : ""}
                ${item.workerName ? `<span>الموظف: ${escapeHtml(item.workerName)}</span>` : ""}
                ${item.accountStatus ? `<span>حالة الحساب: ${escapeHtml(item.accountStatus)}</span>` : ""}
                ${item.daysSincePayment !== null && item.daysSincePayment !== undefined ? `<span>آخر دفع منذ ${escapeHtml(item.daysSincePayment)} يوم</span>` : ""}
                ${item.chequeReturns ? `<span class="cheque-alert">شيكات مرتدة: ${escapeHtml(item.chequeReturns)}</span>` : ""}
              </div>
              <div class="reason-list">
                ${(item.reasons || []).map((reason) => `<span>${escapeHtml(reason)}</span>`).join("")}
              </div>
            </div>
            <div class="user-actions">
              <span class="priority-badge ${(item.priority ?? 0) >= 80 ? "p-high" : (item.priority ?? 0) >= 50 ? "p-mid" : "p-low"}">أولوية ${escapeHtml(formatNumber(item.priority ?? 0))}</span>
              <button type="button" class="btn btn-primary btn-small" data-worklist-account="${escapeAttr(item.account || "")}">اختيار العميل</button>
            </div>
          </div>
        </article>
      `).join("");
      els.worklistList.querySelectorAll("[data-worklist-account]").forEach((button) => {
        button.addEventListener("click", async () => {
          const account = button.getAttribute("data-worklist-account");
          if (account) await loadCustomer(account);
        });
      });
    }

    const from = state.worklistTotal ? state.worklistOffset + 1 : 0;
    const to = Math.min(
      state.worklistOffset + items.length, state.worklistTotal, allItems.length);
    els.worklistPageInfo.textContent = `${from}–${to} من ${state.worklistTotal}`;
    els.worklistPrevBtn.disabled = state.worklistOffset <= 0;
    els.worklistNextBtn.disabled = to >= state.worklistTotal;
  }

  async function loadAuditLog(showLoading, force = false) {
    if (!ensureSession()) return;
    const requestSeq = ++state.auditRequestSeq;
    if (showLoading) {
      els.auditList.innerHTML = '<div class="empty-state">جارٍ تحميل سجل التدقيق...</div>';
    }
    const payload = {
      q: els.auditSearch.value.trim(),
      actionType: els.auditActionType.value,
      limit: state.auditLimit,
      offset: state.auditOffset,
    };
    const cacheName = "audit." + JSON.stringify(payload);
    const cached = readCache(cacheName, CACHE_TTL_MS);
    if (cached) {
      state.auditTotal = Number(cached.data.total) || 0;
      renderAuditLog(Array.isArray(cached.data.items) ? cached.data.items : []);
      if (!force && (showLoading || cached.fresh)) return;
    }
    setBusy(els.auditSearchBtn, true, "جارٍ البحث...");
    try {
      const res = await api.adminListAuditLog(payload);
      writeCache(cacheName, res);
      if (requestSeq !== state.auditRequestSeq) return;
      state.auditTotal = Number(res.total) || 0;
      renderAuditLog(Array.isArray(res.items) ? res.items : []);
      clearMessage(els.auditMessage);
    } catch (err) {
      if (requestSeq !== state.auditRequestSeq) return;
      els.auditList.innerHTML = "";
      handleApiError(err, els.auditMessage, "تعذر تحميل سجل التدقيق.");
    } finally {
      if (requestSeq === state.auditRequestSeq) {
        setBusy(els.auditSearchBtn, false, "بحث");
      }
    }
  }

  function auditActionLabel(action) {
    const labels = {
      user_created: "إنشاء مستخدم",
      user_updated: "تعديل مستخدم",
      user_password_reset: "إعادة تعيين كلمة مرور",
      user_deleted: "حذف مستخدم",
      system_balance_edited: "تعديل مديونية النظام",
    };
    return labels[action] || action || "-";
  }

  function renderAuditLog(items) {
    if (!items.length) {
      els.auditList.innerHTML = '<div class="empty-state">لا توجد عمليات تدقيق مطابقة للتصفية الحالية.</div>';
    } else {
      els.auditList.innerHTML = items.map((item) => `
        <article class="history-card">
          <div class="history-card-head">
            <div>
              <h3>${escapeHtml(auditActionLabel(item.action))} <span class="muted">(${escapeHtml(item.targetId || "-")})</span></h3>
              <div class="history-meta">
                <span>الوقت: ${escapeHtml(formatAdminDate(item.createdAt))}</span>
                <span>المنفذ: ${escapeHtml(item.actorName || item.actorUsername || "-")}</span>
                <span>النوع: ${escapeHtml(item.targetType || "-")}</span>
                <span>رقم العملية: ${escapeHtml(item.auditId || "-")}</span>
              </div>
              ${item.details && Object.keys(item.details).length
                ? `<p class="history-notes">${escapeHtml(JSON.stringify(item.details))}</p>` : ""}
            </div>
          </div>
        </article>
      `).join("");
    }
    const from = state.auditTotal ? state.auditOffset + 1 : 0;
    const to = Math.min(state.auditOffset + items.length, state.auditTotal);
    els.auditPageInfo.textContent = `${from}–${to} من ${state.auditTotal}`;
    els.auditPrevBtn.disabled = state.auditOffset <= 0;
    els.auditNextBtn.disabled = to >= state.auditTotal;
  }

  function historyFiltersPayload(exportMode = false) {
    return {
      q: els.historySearch.value.trim(),
      status: els.historyStatus.value,
      warehouseGroup: els.historyWarehouse.value.trim(),
      dateFrom: els.historyDateFrom.value,
      dateTo: els.historyDateTo.value,
      limit: exportMode ? 1000 : state.historyLimit,
      offset: exportMode ? 0 : state.historyOffset,
      export: exportMode,
    };
  }

  async function loadMatchHistory(showLoading, force = false) {
    if (!ensureSession()) return;
    const requestSeq = ++state.historyRequestSeq;
    if (showLoading) {
      els.historyList.innerHTML = '<div class="empty-state">جارٍ تحميل سجل المطابقات...</div>';
    }
    const payload = historyFiltersPayload(false);
    const cacheName = "history." + JSON.stringify(payload);
    const cached = readCache(cacheName, CACHE_TTL_MS);
    if (cached) {
      state.historyTotal = Number(cached.data.total) || 0;
      renderMatchHistory(Array.isArray(cached.data.items) ? cached.data.items : []);
      // Filter/pagination reads the local cache; no extra server call.
      if (!force && (showLoading || cached.fresh)) return;
    }
    setBusy(els.historySearchBtn, true, "جارٍ البحث...");
    try {
      const res = await api.listMatches(payload);
      writeCache(cacheName, res);
      if (requestSeq !== state.historyRequestSeq) return;
      state.historyTotal = Number(res.total) || 0;
      renderMatchHistory(Array.isArray(res.items) ? res.items : []);
      clearMessage(els.historyMessage);
    } catch (err) {
      if (requestSeq !== state.historyRequestSeq) return;
      els.historyList.innerHTML = "";
      handleApiError(err, els.historyMessage, "تعذر تحميل سجل المطابقات.");
    } finally {
      if (requestSeq === state.historyRequestSeq) {
        setBusy(els.historySearchBtn, false, "بحث");
      }
    }
  }

  function renderMatchHistory(items) {
    if (!items.length) {
      els.historyList.innerHTML = '<div class="empty-state">لا توجد مطابقات مطابقة للتصفية الحالية.</div>';
    } else {
      els.historyList.innerHTML = items.map((item) => {
        const matched = item.matchStatus === "مطابق";
        return `
          <article class="history-card ${matched ? "" : "is-unmatched"}">
            <div class="history-card-head">
              <div>
                <h3>${escapeHtml(item.accountName || "-")} <span class="muted">(${escapeHtml(item.account || "-")})</span></h3>
                <div class="history-meta">
                  <span>التاريخ: ${escapeHtml(formatAdminDate(item.matchDate || item.createdAt))}</span>
                  <span>المخزن: ${escapeHtml(item.warehouseGroup || "-")}</span>
                  <span>القائم بالمطابقة: ${escapeHtml(item.performedByName || item.performedByUsername || "-")}</span>
                  ${item.telephone ? `<span>الهاتف: ${escapeHtml(item.telephone)}</span>` : ""}
                </div>
              </div>
              <span class="status-pill ${matched ? "status-ok" : "status-bad"}">${escapeHtml(item.matchStatus || "-")}</span>
            </div>
            <div class="history-amounts">
              <div><span>مديونية النظام</span><strong>${escapeHtml(formatNumber(item.systemDebtBalance))}</strong></div>
              <div><span>رصيد دفاتر العميل</span><strong>${escapeHtml(formatNumber(item.customerBooksBalance))}</strong></div>
              <div><span>الفرق</span><strong>${escapeHtml(formatNumber(item.differenceAmount))}</strong></div>
              <div><span>رقم السجل</span><strong>${escapeHtml(item.matchId || "-")}</strong></div>
            </div>
            ${item.systemBalanceEdited ? `<p class="history-notes"><strong>تم تعديل مديونية النظام:</strong> ${escapeHtml(item.systemBalanceEditReason || "-")}</p>` : ""}
            ${item.matchNotes ? `<p class="history-notes"><strong>ملاحظات المطابقة:</strong> ${escapeHtml(item.matchNotes)}</p>` : ""}
            ${item.hasReportPhoto ? `<p class="history-notes"><button type="button" class="btn btn-secondary btn-small" data-report-photo="${escapeAttr(item.matchId || "")}">عرض صورة المحضر الموقّع</button></p>` : ""}
          </article>
        `;
      }).join("");
    }

    const from = state.historyTotal ? state.historyOffset + 1 : 0;
    const to = Math.min(state.historyOffset + items.length, state.historyTotal);
    els.historyPageInfo.textContent = `${from}–${to} من ${state.historyTotal}`;
    els.historyList.querySelectorAll("[data-report-photo]").forEach((btn) => {
      btn.addEventListener("click", () => openReportPhoto(btn.getAttribute("data-report-photo")));
    });
    els.historyPrevBtn.disabled = state.historyOffset <= 0;
    els.historyNextBtn.disabled = to >= state.historyTotal;
  }

  async function exportMatchHistory() {
    if (!ensureSession()) return;
    setBusy(els.exportMatchesBtn, true, "جارٍ التصدير...");
    try {
      const res = await api.listMatches(historyFiltersPayload(true));
      const items = Array.isArray(res.items) ? res.items : [];
      if (!items.length) {
        showMessage(els.historyMessage, "لا توجد بيانات لتصديرها.", "warn");
        return;
      }
      const headers = ["رقم السجل","التاريخ","كود العميل","اسم العميل","الهاتف","المخزن","القائم بالمطابقة","مديونية النظام","رصيد دفاتر العميل","الفرق","الحالة","سبب تعديل مديونية النظام","ملاحظات المطابقة"];
      const rows = items.map((item) => [
        item.matchId, item.matchDate || item.createdAt, item.account, item.accountName,
        item.telephone, item.warehouseGroup, item.performedByName || item.performedByUsername,
        item.systemDebtBalance, item.customerBooksBalance, item.differenceAmount,
        item.matchStatus, item.systemBalanceEditReason, item.matchNotes,
      ]);
      const csv = [headers, ...rows]
        .map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n");
      const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `CSMatching-history-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showMessage(els.historyMessage, `تم تصدير ${items.length} سجل.`, "success");
    } catch (err) {
      handleApiError(err, els.historyMessage, "تعذر تصدير سجل المطابقات.");
    } finally {
      setBusy(els.exportMatchesBtn, false, "تصدير Excel/CSV");
    }
  }

  async function loadCustomer(account, stayView) {
    if (!ensureSession()) return;
    const sameAccount = (c) =>
      String(c.account || "").trim().toLowerCase() ===
      String(account || "").trim().toLowerCase();
    const findLocal = () => (state.searchItems || []).find(sameAccount) ||
      (state.customerIndex || []).find(sameAccount);
    let local = findLocal();
    if (!local) {
      // Selection must not trigger a per-customer server lookup.
      if (!state.indexSyncPromise) state.indexSyncPromise = syncCustomerIndex();
      await state.indexSyncPromise;
      local = findLocal();
    }
    if (!local) {
      alert("العميل غير موجود في البيانات المحلية. استخدم زر مسح/إعادة مزامنة البيانات المحلية.");
      return;
    }
    const previousAccount = String(state.selectedCustomer?.account || "");
    state.selectedCustomer = local;
    renderCustomer(local);
    prefillMatchFormFromCustomer(local, previousAccount !== String(local.account || ""));
    showView(stayView || "customer");
  }

  function computeTrialBalanceClient(items, fromDateValue, toDateValue) {
    const fromKey = fromDateValue || null;
    const toKey = toDateValue || null;
    const tb = {
      opening: 0, sales: 0, returns: 0, salesDiscount: 0,
      cashCollection: 0, chequeCollection: 0, discounts: 0,
      transfers: 0, vendors: 0, other: 0, daily: [],
    };
    const daily = {};
    const sorted = [...items].sort((a, b) =>
      new Date(a.date || 0) - new Date(b.date || 0));
    sorted.forEach((item) => {
      const amount = Number(item.amount) || 0;
      const code = String(item.mvoucher || "").trim().toUpperCase();
      const parsed = item.date ? new Date(item.date) : null;
      const dayKey = parsed && !Number.isNaN(parsed.getTime())
        ? `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`
        : "";
      if (fromKey !== null && dayKey && dayKey < fromKey) {
        tb.opening += amount;
        return;
      }
      if (toKey !== null && dayKey && dayKey > toKey) return;
      const day = dayKey ? (daily[dayKey] || (daily[dayKey] = {
        date: dayKey, sales: 0, returns: 0, salesDiscount: 0, discounts: 0,
        transfers: 0, cashCollection: 0, chequeCollection: 0, other: 0,
      })) : null;
      const add = (field, value) => {
        tb[field] += value;
        if (day && field in day) day[field] += value;
        else if (day) day.other += value;
      };
      if (fromKey === null && code === "OB00") tb.opening += amount;
      else if (code === "CUSI") add("sales", amount);
      else if (code === "SCNV") add("returns", -amount);
      else if (code === "FRTV" || code === "FTXV") add("salesDiscount", -amount);
      else if (code === "CUST") add("cashCollection", -amount);
      else if (code === "CHEC") add("chequeCollection", -amount);
      else if (code === "DIS-" || code === "GL-0") add("discounts", -amount);
      else if (code === "CUTR") add("transfers", amount);
      else if (code.startsWith("VEND") || code === "VENI") add("vendors", amount);
      else add("other", amount);
    });
    tb.netSales = tb.sales - tb.returns - tb.salesDiscount;
    tb.netCollections = tb.cashCollection + tb.chequeCollection;
    tb.closing = tb.opening + tb.netSales - tb.netCollections -
      tb.discounts + tb.transfers + tb.vendors + tb.other;
    let running = tb.opening;
    tb.daily = Object.keys(daily).sort().map((key) => {
      const d = daily[key];
      d.opening = running;
      d.netSales = d.sales - d.returns - d.salesDiscount;
      d.netCollections = d.cashCollection + d.chequeCollection;
      running += d.netSales - d.netCollections - d.discounts +
        d.transfers + d.other;
      d.closing = running;
      return d;
    });
    return tb;
  }

  function renderTrialBalance(tb) {
    if (!tb) {
      els.trialBalance.innerHTML =
        '<div class="empty-state">الميزان يحتاج أحدث نسخة من Apps Script: ' +
        'حدّث Code.gs وانشر New version ثم حدّث الصفحة.</div>';
      return;
    }
    const money = (value) => {
      const n = Number(value) || 0;
      if (!n) return "-";
      const text = formatNumber(Math.abs(n));
      return n < 0 ? `(${text})` : text;
    };
    const dayName = (dateText) => {
      const date = new Date(dateText + "T00:00:00");
      return Number.isNaN(date.getTime()) ? "-"
        : date.toLocaleDateString("ar-EG", { weekday: "long" });
    };
    const dateLabel = (dateText) => {
      const date = new Date(dateText + "T00:00:00");
      return Number.isNaN(date.getTime()) ? dateText
        : date.toLocaleDateString("en-GB");
    };
    const daily = Array.isArray(tb.daily) ? tb.daily : [];
    const showOther = ((Number(tb.other) || 0) + (Number(tb.vendors) || 0)) !== 0;
    const cell = (d, field, label) => {
      const value = Number(d[field]) || 0;
      if (!value) return "<td>-</td>";
      return `<td><button type="button" class="trial-cell-btn" data-trial-date="${escapeAttr(d.date)}" data-trial-field="${field}" data-trial-label="${escapeAttr(label)}">${escapeHtml(money(value))}</button></td>`;
    };
    const rows = daily.map((d) => `
      <tr>
        <td>${escapeHtml(dayName(d.date))}</td>
        <td>${escapeHtml(dateLabel(d.date))}</td>
        <td>${escapeHtml(money(d.opening))}</td>
        ${cell(d, "sales", "مبيعات")}
        ${cell(d, "returns", "مرتجعات")}
        ${cell(d, "salesDiscount", "خصم مبيعات")}
        <td>${escapeHtml(money(d.netSales))}</td>
        ${cell(d, "discounts", "خصومات")}
        ${cell(d, "transfers", "نقل رصيد")}
        ${cell(d, "cashCollection", "تحصيل نقدي")}
        ${cell(d, "chequeCollection", "تحصيل شيكات")}
        <td>${escapeHtml(money(d.netCollections))}</td>
        ${showOther ? cell(d, "other", "أخرى") : ""}
        <td><strong>${escapeHtml(money(d.closing))}</strong></td>
      </tr>`).join("");
    els.trialBalance.innerHTML = `
      <div class="trial-table-wrap">
        <table class="trial-table">
          <thead><tr>
            <th>اليوم</th><th>التاريخ</th><th>أول المدة</th><th>مبيعات</th>
            <th>مرتجعات</th><th>خصم مبيعات</th><th>صافي مبيعات</th>
            <th>خصومات</th><th>نقل رصيد</th><th>تحصيل نقدي</th>
            <th>تحصيل شيكات</th><th>صافي تحصيلات</th>${showOther ? "<th>أخرى</th>" : ""}<th>آخر المدة</th>
          </tr></thead>
          <tbody>
            ${rows || `<tr><td colspan="${showOther ? 14 : 13}">لا توجد حركات في الفترة المحددة.</td></tr>`}
            <tr class="trial-total-row">
              <td colspan="2">الإجمالي</td>
              <td>${escapeHtml(money(tb.opening))}</td>
              <td>${escapeHtml(money(tb.sales))}</td>
              <td>${escapeHtml(money(tb.returns))}</td>
              <td>${escapeHtml(money(tb.salesDiscount))}</td>
              <td>${escapeHtml(money(tb.netSales))}</td>
              <td>${escapeHtml(money(tb.discounts))}</td>
              <td>${escapeHtml(money(tb.transfers))}</td>
              <td>${escapeHtml(money(tb.cashCollection))}</td>
              <td>${escapeHtml(money(tb.chequeCollection))}</td>
              <td>${escapeHtml(money(tb.netCollections))}</td>
              ${showOther ? `<td>${escapeHtml(money((Number(tb.other) || 0) + (Number(tb.vendors) || 0)))}</td>` : ""}
              <td><strong>${escapeHtml(money(tb.closing))}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>`;
    (els.trialBalance.querySelectorAll ? els.trialBalance.querySelectorAll("[data-trial-field]") : []).forEach((btn) => {
      btn.addEventListener("click", () => openTrialDetails(
        btn.getAttribute("data-trial-date"),
        btn.getAttribute("data-trial-field"),
        btn.getAttribute("data-trial-label")));
    });
  }

  const TRIAL_FIELD_CODES = {
    sales: ["CUSI"], returns: ["SCNV"],
    salesDiscount: ["FRTV", "FTXV"], discounts: ["DIS-", "GL-0"],
    transfers: ["CUTR"], cashCollection: ["CUST"],
    chequeCollection: ["CHEC"],
  };
  function openTrialDetails(dateKey, field, label) {
    const codes = TRIAL_FIELD_CODES[field] || [];
    const known = ["CUSI","SCNV","FRTV","FTXV","CUST","CHEC","DIS-","GL-0","CUTR"];
    const items = (state.customerMovements || []).filter((item) => {
      const parsed = item.date ? new Date(item.date) : null;
      if (!parsed || Number.isNaN(parsed.getTime())) return false;
      const key = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
      const code = String(item.mvoucher || "").trim().toUpperCase();
      if (key !== dateKey) return false;
      if (field === "other") {
        if (known.includes(code)) return false;
        if (code === "OB00" && !els.trialFromDate.value) return false;
        return true;
      }
      return codes.includes(code);
    });
    const modal = document.getElementById("trialModal");
    document.getElementById("trialModalTitle").textContent =
      `${label} · ${dateKey} (${items.length} حركة)`;
    const total = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    document.getElementById("trialModalBody").innerHTML = items.length
      ? `<table><thead><tr>
          <th>التاريخ</th><th>الكود</th><th>القيمة</th>
          <th>المستند</th><th>الوصف</th>
        </tr></thead><tbody>
        ${items.map((item) => `<tr>
          <td>${escapeHtml(formatDateTime(item.date))}</td>
          <td><strong>${escapeHtml(item.mvoucher || "-")}</strong></td>
          <td class="num">${escapeHtml(formatNumber(item.amount))}</td>
          <td>${escapeHtml(item.voucher || item.invoice || "")}</td>
          <td>${escapeHtml(item.description && item.description !== "0" ? item.description : "")}</td>
        </tr>`).join("")}
        <tr class="trial-modal-total"><td colspan="2">الإجمالي</td>
          <td class="num">${escapeHtml(formatNumber(total))}</td><td colspan="2"></td></tr>
        </tbody></table>`
      : '<div class="empty-state">لا توجد حركات مطابقة.</div>';
    modal.classList.remove("hidden");
  }




  function setReportPhoto(dataUrl) {
    state.reportPhotoDataUrl = dataUrl || "";
    const preview = document.getElementById("reportPhotoPreview");
    const status = document.getElementById("reportPhotoStatus");
    const removeBtn = document.getElementById("removeReportPhotoBtn");
    const input = document.getElementById("m_reportPhoto");
    if (preview) {
      preview.src = state.reportPhotoDataUrl;
      preview.classList.toggle("hidden", !state.reportPhotoDataUrl);
    }
    if (status) status.textContent = state.reportPhotoDataUrl
      ? "تم إرفاق صورة المحضر، ستُرفع مع الحفظ."
      : "لم يتم إرفاق صورة.";
    if (removeBtn) removeBtn.classList.toggle("hidden", !state.reportPhotoDataUrl);
    if (!state.reportPhotoDataUrl && input) input.value = "";
  }

  async function onReportPhotoSelected(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await compressReportPhoto(file);
      setReportPhoto(dataUrl);
    } catch {
      alert("تعذر قراءة الصورة. جرّب صورة أخرى.");
      setReportPhoto("");
    }
  }

  // Compress on-device so the upload stays small on field connections.
  function compressReportPhoto(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
      img.src = url;
    });
  }


  // Photo access is only through the app: the server checks the session
  // and record ownership, then returns the image itself. No Drive link.
  async function openReportPhoto(matchId) {
    if (!matchId) return;
    const modal = document.getElementById("photoModal");
    const img = document.getElementById("photoModalImg");
    if (!modal || !img) return;
    img.removeAttribute("src");
    modal.classList.remove("hidden");
    try {
      const res = await api.getReportPhoto(matchId);
      img.src = res.dataUrl || "";
    } catch (err) {
      modal.classList.add("hidden");
      alert(err?.message || "تعذر تحميل صورة المحضر.");
    }
  }


  // Inline customer search inside a screen: selecting a customer fills
  // that screen in place, without leaving it.
  function bindInlineCustomerSearch(formId, inputId, boxId, stayView, buttonLabel) {
    const render = () => renderInlineCustomerSearch(inputId, boxId, stayView, buttonLabel);
    document.getElementById(formId)?.addEventListener("submit", (e) => {
      e.preventDefault();
      render();
    });
    document.getElementById(inputId)?.addEventListener("input", render);
  }

  function renderInlineCustomerSearch(inputId, boxId, stayView, buttonLabel) {
    const input = document.getElementById(inputId);
    const box = document.getElementById(boxId);
    if (!input || !box) return;
    const q = input.value.trim();
    if (!q) { box.innerHTML = ""; return; }
    if (!state.customerIndex?.length) {
      box.innerHTML = '<div class="empty-state">بيانات العملاء لسه بتتزامن، استنى ثواني وحاول تاني.</div>';
      return;
    }
    const { items, hasMore } = localSearchCustomers(q);
    box.innerHTML = items.length ? items.map((c) => `
      <article class="result-item">
        <div class="result-main">
          <p class="result-title">${escapeHtml(c.name || "-")} <span class="muted">(${escapeHtml(c.account || "-")})</span></p>
          <div class="result-meta">
            <span>${escapeHtml([c.companyChain, c.segment].filter(Boolean).join(" - "))}</span>
            <span>المديونية: ${escapeHtml(formatNumber(c.balance))}</span>
          </div>
        </div>
        <div class="result-actions">
          <button type="button" class="btn btn-primary btn-small" data-inline-select="${escapeAttr(c.account || "")}">${escapeHtml(buttonLabel)}</button>
        </div>
      </article>`).join("") + (hasMore ? '<div class="empty-state">وفيه نتائج أكتر، ضيّق البحث.</div>' : "")
      : '<div class="empty-state">لا توجد نتائج مطابقة.</div>';
    box.querySelectorAll("[data-inline-select]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await loadCustomer(btn.getAttribute("data-inline-select"), stayView);
        box.innerHTML = "";
        input.value = "";
      });
    });
  }

  function renderMahdarResults() {
    const input = document.getElementById("mahdarSearchInput");
    const box = document.getElementById("mahdarResults");
    const msg = document.getElementById("mahdarSearchMessage");
    if (!input || !box) return;
    const q = input.value.trim();
    if (!q) { box.innerHTML = ""; if (msg) msg.textContent = ""; return; }
    if (!state.customerIndex?.length) {
      if (msg) msg.textContent = "بيانات العملاء لسه بتتزامن، استنى ثواني وحاول تاني.";
      box.innerHTML = "";
      return;
    }
    const { items, hasMore } = localSearchCustomers(q);
    if (msg) msg.textContent = items.length
      ? `ظهر ${items.length} عميل${hasMore ? " (وفيه أكتر، ضيّق البحث)" : ""}. اختر العميل لطباعة محضره ببياناته.`
      : "لا توجد نتائج مطابقة.";
    box.innerHTML = items.map((c, i) => `
      <article class="result-item">
        <div class="result-main">
          <p class="result-title">${escapeHtml(c.name || "-")}</p>
          <div class="result-meta">${escapeHtml(c.account || "")} · ${escapeHtml(c.companyChain || "")} - ${escapeHtml(c.segment || "")} · مديونية ${escapeHtml(formatNumber(c.balance))}</div>
        </div>
        <button class="btn btn-primary btn-small" type="button" data-mahdar-print="${i}">طباعة محضر العميل</button>
      </article>`).join("");
    box.querySelectorAll("[data-mahdar-print]").forEach((btn) => {
      btn.addEventListener("click", () => printMatchReport(items[Number(btn.getAttribute("data-mahdar-print"))], false));
    });
  }

  // محضر مطابقة أرصدة العملاء: نموذج قابل للطباعة بنفس شكل الورقة،
  // مملوء بالبيانات الأساسية المتاحة وباقي الخانات فارغة للكتابة اليدوية.

  // معظم العملاء لهم حساب منزلي وحساب كهرباء، والاسم الموحد في قاعدة
  // العملاء يجمعهما. نوع الحساب من مجموعة العميل: Wsagent-H منزلي
  // وWsagent-E كهرباء، أو من الاسم إن ظهرت الكلمة.
  function mahdarAccountType(c) {
    const group = String(c?.customerGroup || "");
    const name = String(c?.name || "");
    if (/-E$/i.test(group) || name.includes("كهربا")) return "electric";
    if (/-H$/i.test(group) || name.includes("منزلي")) return "home";
    return "other";
  }

  // حسابات نفس العميل بالاسم الموحد، بشرط أن تكون حسابًا منزليًا واحدًا
  // وحساب كهرباء واحدًا على الأكثر، حتى لا تندمج فروع السلاسل الكبيرة
  // (مثل التوحيد والنور) التي تشترك في اسم موحد واحد.
  function mahdarSiblingAccounts(c) {
    if (!c || !c.account) return [];
    const unified = String(c.unifiedName || "").trim();
    if (!unified || !Array.isArray(state.customerIndex)) return [c];
    const group = state.customerIndex.filter(
      (x) => String(x.unifiedName || "").trim() === unified);
    // عقود الشركات منفصلة ولا تُدمج: لو في المجموعة حساب مركزي، كل
    // عقد يطبع لوحده حتى لو اشترك المركزيان في اسم موحد واحد.
    if (group.some(isCentralAccount)) return [c];
    const home = group.filter((x) => mahdarAccountType(x) === "home");
    const electric = group.filter((x) => mahdarAccountType(x) === "electric");
    if (group.length > 4 || home.length > 1 || electric.length > 1
      || home.length + electric.length < 2) return [c];
    return [...home, ...electric];
  }


  // الحسابات ذات الفروع لها حساب مركزي ينتهي اسمه بـ«مركزي/مركزى» وهو
  // الذي يحمل الرصيد، والفروع أرصدتها صفرية غالبًا. «المخزن المركزي»
  // ليس حسابًا مركزيًا للمطابقة.
  function isCentralAccount(c) {
    const name = String(c?.name || "").replace(/ى/g, "ي");
    return name.includes("مركزي") && !name.includes("مخزن");
  }

  function mahdarCentralAccount(c) {
    if (!c || !c.account || !Array.isArray(state.customerIndex)) return null;
    const unified = String(c.unifiedName || "").trim();
    if (!unified) return null;
    const group = state.customerIndex.filter(
      (x) => String(x.unifiedName || "").trim() === unified);
    if (group.length < 3) return null;
    const centrals = group.filter(isCentralAccount);
    if (centrals.length <= 1) return centrals[0] || null;
    // أكثر من عقد مركزي لنفس الشركة (منزلي وكهرباء مثلًا): كل عقد
    // لوحده، والفرع يروح لمركزي نفس نوع حسابه.
    if (isCentralAccount(c)) return c;
    const sameType = centrals.filter(
      (x) => mahdarAccountType(x) === mahdarAccountType(c));
    return sameType.length === 1 ? sameType[0] : null;
  }

  async function buildMahdarSheet(customerOverride, blank, forceBasic) {
    const c = blank ? {} : (customerOverride || state.selectedCustomer);
    if (!blank && (!c || !c.account)) {
      alert("اختر عميلًا أولًا لطباعة محضر المطابقة.");
      return null;
    }
    const useForm = !blank && !forceBasic && (!customerOverride || String(customerOverride.account || "").toLowerCase() === String(state.selectedCustomer?.account || "").toLowerCase());
    const val = (el) => (useForm && el && el.value ? String(el.value).trim() : "");
    const num = (v) => {
      const n = parseNum(v);
      return n === null ? "" : formatNumber(n);
    };
    const esc = escapeHtml;
    const now = new Date();
    const matchDate = useForm && els.m_matchDate && els.m_matchDate.value
      ? new Date(els.m_matchDate.value) : now;
    const dayName = matchDate.toLocaleDateString("ar-EG", { weekday: "long" });
    const dateText = matchDate.toLocaleDateString("en-GB");
    // سنة المحضر قابلة للتعديل من شاشة المحضر وتُحفظ على الجهاز،
    // والافتراضي سنة النموذج القادمة عند التجهيز في ديسمبر.
    const savedYear = parseInt(localStorage.getItem("csmatching.mahdarYear") || "", 10);
    const formYear = savedYear >= 2020 && savedYear <= 2100
      ? savedYear
      : matchDate.getFullYear() + (matchDate.getMonth() === 11 ? 1 : 0);

    // فرع سلسلة له حساب مركزي: المحضر يطلع باسم الحساب المركزي صاحب الرصيد.
    const central = blank ? null : mahdarCentralAccount(c);
    const effective = central || c;
    // دمج حسابي المنزلي والكهرباء لنفس العميل بالاسم الموحد في محضر واحد.
    const accounts = blank ? [] : (central ? [central] : mahdarSiblingAccounts(c));
    const merged = accounts.length > 1;
    const homeAccount = accounts.find((x) => mahdarAccountType(x) === "home");
    const electricAccount = accounts.find((x) => mahdarAccountType(x) === "electric");
    const selectedType = mahdarAccountType(effective);
    const formSystem = parseNum(val(els.m_systemBalance));
    const balanceOf = (account) => {
      if (!account) return null;
      if (!merged && formSystem !== null) return formSystem;
      return parseNum(account.balance);
    };
    const homeBalance = balanceOf(homeAccount);
    const electricBalance = balanceOf(electricAccount);
    const otherBalance = !homeAccount && !electricAccount && !blank
      ? (formSystem ?? parseNum(effective.balance)) : null;
    const systemTotal = blank ? null
      : [homeBalance, electricBalance, otherBalance]
        .filter((n) => n !== null).reduce((a, b) => a + b, 0);
    const booksBalance = parseNum(val(els.m_customerBooksBalance));
    const selectedSystem = selectedType === "home" ? homeBalance
      : selectedType === "electric" ? electricBalance : otherBalance;
    const diff = selectedSystem !== null && booksBalance !== null
      ? roundTo(selectedSystem - booksBalance, 2) : null;
    const status = diff === null ? "" : (diff > -1 && diff < 1 ? "مطابق" : "غير مطابق");
    const col = (amount) => amount === null || amount === undefined ? "" : num(amount);
    const booksCol = (kind) => booksBalance === null ? ""
      : (!merged || kind === selectedType) ? num(booksBalance) : "";
    const diffCol = (kind) => diff === null ? ""
      : (!merged || kind === selectedType) ? num(diff) : "";
    const displayName = central ? (c.unifiedName || central.name || "")
      : merged && c.unifiedName ? c.unifiedName : (c.name || "");
    const displayCodes = merged
      ? accounts.map((x) => `${mahdarAccountType(x) === "home" ? "منزلي" : "كهرباء"} ${x.account}`).join(" / ")
      : central ? `${central.account} (مركزي)` : (c.account || "");
    const creditTotal = accounts.length
      ? accounts.reduce((a, x) => a + (parseNum(x.creditLimit) || 0), 0) : null;
    const guaranteeTotal = accounts.length
      ? accounts.reduce((a, x) => a + (parseNum(x.eligibleCreditLimit) || 0), 0) : null;

    let sum = {};
    let items = [];
    if (!blank) {
      // آخر فاتورة وآخر دفعة عبر حسابي المنزلي والكهرباء معًا.
      const summaries = [];
      for (const account of accounts) {
        if (useForm && String(account.account).toLowerCase()
          === String(state.selectedCustomer?.account || "").toLowerCase()) {
          summaries.push(state.customerMovementSummary || {});
          items.push(...(Array.isArray(state.customerMovements) ? state.customerMovements : []));
        } else {
          const cached = await idbGetMovements(account.account);
          summaries.push(cached?.summary || {});
          items.push(...(cached?.items || []));
        }
      }
      sum = summaries.filter((s) => s.lastPaymentAt)
        .sort((a, b) => new Date(b.lastPaymentAt) - new Date(a.lastPaymentAt))[0] || {};
      items.sort((a, b) => new Date(b.date) - new Date(a.date));
    }
    // مسحوبات ومتحصلات العميل من كل حركاته (الحسابين معًا عند الدمج):
    // المسحوبات صافي المبيعات، والمتحصلات صافي التحصيل النقدي والشيكات.
    // بجانب المسحوبات تاريخا أول وآخر تعامل بيع، وبجانب المتحصلات
    // تاريخا أول وآخر تعامل تحصيل.
    const trialAll = items.length ? computeTrialBalanceClient(items, null, null) : null;
    const withdrawalsValue = val(els.m_withdrawalsValue)
      || (trialAll ? num(trialAll.netSales) : "");
    const collectionsValue = val(els.m_collectionsValue)
      || (trialAll ? num(trialAll.netCollections) : "");
    const dealRange = (codes) => {
      const dates = items
        .filter((i) => codes.includes(String(i.mvoucher || "").trim().toUpperCase()))
        .map((i) => new Date(i.date)).filter((d) => !Number.isNaN(d.getTime()))
        .sort((a, b) => a - b);
      return {
        first: dates.length ? formatDateTime(dates[0]) : "",
        last: dates.length ? formatDateTime(dates[dates.length - 1]) : "",
      };
    };
    const salesRange = dealRange(["CUSI", "SCNV"]);
    const collectionsRange = dealRange(["CUST", "CHEC"]);
    const lastInvoice = items.find((i) => String(i.mvoucher || "").toUpperCase() === "CUSI");
    const lastInvoiceValue = val(els.m_lastInvoiceValue) || (lastInvoice ? num(lastInvoice.amount) : "");
    const lastInvoiceDate = val(els.m_lastInvoiceDate)
      || (lastInvoice ? formatDateTime(lastInvoice.date) : "");
    const lastPaymentDate = sum.lastPaymentAt ? formatDateTime(sum.lastPaymentAt) : "";
    const lastPaymentValue = sum.lastPaymentAmount !== undefined && sum.lastPaymentAmount !== ""
      ? num(Math.abs(parseNum(sum.lastPaymentAmount) || 0)) : "";
    const address = [effective.companyChain, effective.segment].filter(Boolean).join(" - ") || [c.companyChain, c.segment].filter(Boolean).join(" - ");
    const performer = state.session?.user?.displayName || state.session?.user?.username || "";
    const check = (on) => on ? "☑" : "☐";

    const sheet = `<div class="sheet"><div class="head"><h1>مطابقة أرصدة العملاء ${formYear}م</h1><div class="dept">قسم الحسابات / مراجعة الحسابات</div></div>
<div class="intro">
  إنه في يوم <span class="fill">${esc(dayName)}</span> الموافق <span class="fill">${esc(dateText)}</span>
  تمت الزيارة الميدانية للسيد العميل <span class="fill">${esc(displayName)}</span> / كود العميل <span class="fill">${esc(displayCodes)}</span><br>
  العنوان الحالي / <span class="fill">${esc(val(els.m_currentAddress) || address)}</span>
  &nbsp;|&nbsp; العنوان الصحيح / <span class="fill">${esc(val(els.m_correctAddress))}</span>
</div>

<div class="section">أولاً: بيانات المطابقة والأرصدة (حساب المنزلي وحساب الكهرباء)</div>
<table>
  <tr><th>البيان</th><th>حساب المنزلي</th><th>حساب الكهرباء</th><th>الإجمالي الكلي</th></tr>
  <tr><td class="label">رصيد مديونية العميل بالسيستم</td>
      <td class="num">${col(homeBalance)}</td><td class="num">${col(electricBalance)}</td><td class="num">${col(systemTotal)}</td></tr>
  <tr><td class="label">رصيد الشركة لدى دفاتر العميل</td>
      <td class="num">${booksCol("home")}</td><td class="num">${booksCol("electric")}</td><td class="num">${merged ? "" : booksCol("total")}</td></tr>
  <tr><td class="label">الفرق بين رصيد العميل ورصيد السيستم</td>
      <td class="num">${diffCol("home")}</td><td class="num">${diffCol("electric")}</td><td class="num">${merged ? "" : diffCol("total")}</td></tr>
  <tr><td class="label">حالة المطابقة</td>
      <td colspan="3">${check(status === "مطابق")} مطابق &nbsp;&nbsp; ${check(status === "غير مطابق")} غير مطابق (يوجد فرق) &nbsp;&nbsp; ☐ تحت المراجعة</td></tr>
  <tr class="tall"><td class="label">ملاحظات العميل</td><td colspan="3">${esc(val(els.m_customerNotes))}</td></tr>
  <tr class="ruled"><td class="label">مشاكل خاصة بالعميل</td><td colspan="3"><div class="lines">${esc(val(els.m_customerIssues))}</div></td></tr>
</table>

<div class="section">ثانياً: بيانات الائتمان والضمانات والفواتير</div>
<table>
  <tr><th>البند</th><th>البيان / القيمة</th><th>البند</th><th>البيان / القيمة</th><th>البند</th><th>البيان / القيمة</th></tr>
  <tr><td class="label">الحد الائتماني</td><td class="num">${num(creditTotal)}</td>
      <td class="label">قيمة الضمان</td><td class="num">${num(guaranteeTotal)}</td>
      <td class="label">مساحة المعرض</td><td></td></tr>
  <tr><td class="label">وصف الضمان</td><td colspan="5">${esc(val(els.m_guaranteeDescription))}</td></tr>
  <tr><td class="label">قيمة آخر فاتورة</td><td class="num">${esc(lastInvoiceValue)}</td>
      <td class="label">تاريخها</td><td>${esc(lastInvoiceDate)}</td>
      <td class="label">قيمة آخر دفعة</td><td class="num">${esc(lastPaymentValue)}</td></tr>
  <tr><td class="label">تاريخ آخر دفعة</td><td>${esc(lastPaymentDate)}</td>
      <td class="label" colspan="2">أرقام واتس المعرض للمتابعة</td>
      <td colspan="2">${esc(val(els.m_whatsappNumbers) || effective.telephone || c.telephone || "")}</td></tr>
</table>

<div class="section">ثالثاً: بيانات خاصة بقسم مراجعة الحسابات عن العميل</div>
<table>
  <tr><th>البيان</th><th>القيمة</th><th>تاريخ أول تعامل</th><th>تاريخ آخر تعامل</th></tr>
  <tr><td class="label">قيمة مسحوبات العميل (بيع)</td><td class="num">${esc(withdrawalsValue)}</td><td>${esc(salesRange.first)}</td><td>${esc(salesRange.last)}</td></tr>
  <tr><td class="label">قيمة متحصلات العميل (تحصيل)</td><td class="num">${esc(collectionsValue)}</td><td>${esc(collectionsRange.first)}</td><td>${esc(collectionsRange.last)}</td></tr>
  <tr><td class="label">استلام إذن قبض من المندوب</td>
      <td>${check(val(els.m_receivedReceiptFromRep) === "نعم")} نعم &nbsp; ${check(val(els.m_receivedReceiptFromRep) === "لا")} لا</td>
      <td class="label">استلام فاتورة سيستم</td>
      <td>${check(val(els.m_receivedSystemInvoiceFromRep) === "نعم")} نعم &nbsp; ${check(val(els.m_receivedSystemInvoiceFromRep) === "لا")} لا</td></tr>
  <tr class="tall"><td class="label">ملاحظات قسم المراجعة</td><td colspan="3"></td></tr>
</table>

<div class="section">رابعاً: بيانات المحاسب والعنوان التفصيلي</div>
<table>
  <tr class="tall"><td class="label" style="width:26%">ملاحظات المحاسب</td><td>${esc(val(els.m_matchNotes))}</td></tr>
  <tr class="tall"><td class="label">عنوان تفصيلي وعلامة مميزة</td><td>${esc(address)}</td></tr>
</table>

<table style="margin-top:14px">
  <tr><th>توقيع القائم بالزيارة والمطابقة</th><th>توقيع وختم السيد العميل</th><th>اعتماد قسم مراجعة الحسابات</th></tr>
  <tr class="sign">
    <td>الاسم: <span class="fill">${esc(performer)}</span> &nbsp; التوقيع: ................</td>
    <td>الاسم: <span class="fill">${esc(displayName)}</span> &nbsp; الختم/التوقيع: ................</td>
    <td>المراجع: ................ &nbsp; التاريخ: ....../....../${formYear}</td>
  </tr>
</table>
<div class="foot"><span>نموذج مطابقة أرصدة العملاء ${formYear}م — قسم الحسابات</span><span>صفحة 1 من 1</span></div></div>
`;
    return { sheet, formYear, account: c.account || "" };
  }

  function mahdarPrintDocument(sheets, formYear, titleSuffix) {
    return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<title>محضر مطابقة أرصدة العملاء ${formYear}م${titleSuffix || ""}</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Tahoma, Arial, sans-serif; color: #16283c; margin: 0; font-size: 12px; }
  .sheet { page-break-inside: avoid; page-break-after: always; }
  .sheet:last-of-type { page-break-after: auto; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; }
  h1 { font-size: 20px; margin: 0 0 6px; }
  .dept { border: 1.5px solid #16283c; padding: 4px 14px; font-weight: 700; }
  .intro { border: 1.5px solid #16283c; border-inline-start: 6px solid #16283c; padding: 8px 12px; line-height: 1.9; margin-bottom: 8px; }
  .fill { border-bottom: 1px dotted #555; padding: 0 6px; font-weight: 700; }
  .section { background: #dfe8f2; border: 1.5px solid #16283c; border-inline-start: 6px solid #16283c;
             padding: 4px 12px; font-weight: 800; margin: 8px 0 0; }
  table { width: 100%; border-collapse: collapse; }
  td, th { border: 1px solid #7d93ad; padding: 4px 8px; }
  th { background: #eef3f9; }
  .label { background: #eef3f9; font-weight: 700; white-space: nowrap; }
  .num { text-align: center; direction: ltr; font-weight: 700; }
  .tall td { height: 36px; vertical-align: top; }
  .ruled td { height: 58px; vertical-align: top; }
  .ruled .lines { height: 100%;
    background-image: repeating-linear-gradient(to bottom, transparent 0, transparent 17px, #a9bccd 17px, #a9bccd 18px);
    background-position: 0 4px; }
  .sign td { height: 60px; vertical-align: bottom; }
  .foot { display: flex; justify-content: space-between; color: #5a718c; font-size: 11px; margin-top: 14px; }
  @media print { .no-print { display: none; } }
  .no-print { text-align: center; margin: 14px; }
  .no-print button { font-size: 16px; padding: 10px 34px; cursor: pointer; }
</style></head><body>
<div class="no-print"><button onclick="window.print()">طباعة المحاضر (${sheets.length})</button></div>
${sheets.join("\n")}
<script>
window.addEventListener("load", () => {
  // المحضر ورقة واحدة مع كل محاسب: تصغير تلقائي لو المحتوى زاد عن صفحة A4.
  const all = document.querySelectorAll(".sheet");
  if (all.length === 1 && all[0].scrollHeight > 1030) {
    document.body.style.zoom = String(1030 / all[0].scrollHeight);
  }
  setTimeout(() => window.print(), 350);
});
<\/script>
</body></html>`;
  }

  async function printMatchReport(customerOverride, blank) {
    const built = await buildMahdarSheet(customerOverride, blank);
    if (!built) return;
    const win = window.open("", "_blank");
    if (!win) {
      alert("المتصفح منع فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة لهذا الموقع وحاول تاني.");
      return;
    }
    win.document.open();
    win.document.write(mahdarPrintDocument([built.sheet], built.formYear,
      built.account ? " — " + built.account : ""));
    win.document.close();
  }

  // طباعة محاضر جماعية لمنطقة واحدة قبل النزول الميداني:
  // اختيار المحافظة (Segment) والمركز (Company chain) من البيانات المحلية،
  // وكل عميل يطبع في ورقة واحدة مستقلة من غير أي طلب للخادم.
  function mahdarBulkCustomers() {
    const segment = document.getElementById("mahdarBulkSegment")?.value || "";
    const chain = document.getElementById("mahdarBulkChain")?.value || "";
    if (!segment) return [];
    const filtered = (state.customerIndex || [])
      .filter((c) => String(c.segment || "") === segment
        && (!chain || String(c.companyChain || "") === chain))
      .sort((a, b) => String(a.companyChain || "").localeCompare(String(b.companyChain || ""), "ar")
        || String(a.unifiedName || a.name || "").localeCompare(String(b.unifiedName || b.name || ""), "ar"));
    // العميل صاحب حسابي منزلي وكهرباء بالاسم الموحد يطبع مرة واحدة مدمجًا،
    // وفروع السلسلة تطبع مرة واحدة باسم حسابها المركزي صاحب الرصيد.
    const seen = new Set();
    const result = [];
    for (const c of filtered) {
      const central = mahdarCentralAccount(c);
      if (central) {
        const key = "central:" + String(central.account).toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        result.push(central);
        continue;
      }
      const siblings = mahdarSiblingAccounts(c);
      if (siblings.length > 1) {
        const key = "unified:" + String(c.unifiedName || "").trim();
        if (seen.has(key)) continue;
        seen.add(key);
      }
      result.push(c);
    }
    return result;
  }

  function populateMahdarBulkFilters() {
    const segSel = document.getElementById("mahdarBulkSegment");
    const chainSel = document.getElementById("mahdarBulkChain");
    if (!segSel || !chainSel) return;
    const customers = state.customerIndex || [];
    const currentSegment = segSel.value;
    const segments = [...new Set(customers.map((c) => String(c.segment || "")).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, "ar"));
    segSel.innerHTML = '<option value="">اختر المحافظة</option>'
      + segments.map((v) => `<option value="${escapeAttr(v)}">${escapeHtml(v)}</option>`).join("");
    if (segments.includes(currentSegment)) segSel.value = currentSegment;
    const currentChain = chainSel.value;
    const chains = [...new Set(customers
      .filter((c) => !segSel.value || String(c.segment || "") === segSel.value)
      .map((c) => String(c.companyChain || "")).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, "ar"));
    chainSel.innerHTML = '<option value="">كل مراكز المحافظة</option>'
      + chains.map((v) => `<option value="${escapeAttr(v)}">${escapeHtml(v)}</option>`).join("");
    if (chains.includes(currentChain)) chainSel.value = currentChain;
    updateMahdarBulkCount();
  }

  // استبعاد العملاء الذين لم تتم عليهم أي حركات: مركز فيه 100 عميل
  // الشغال فيهم 20 يطبع 20 محضرًا فقط. العميل المدمج يكفي أن يكون
  // لأحد حسابيه حركات، والسلسلة تُفحص بحسابها المركزي.
  async function mahdarBulkFilteredCustomers() {
    const customers = mahdarBulkCustomers();
    const onlyMovements = document.getElementById("mahdarBulkOnlyMovements")?.checked;
    if (!onlyMovements || !customers.length) return { customers, excluded: 0 };
    const keys = await idbMovementAccountKeys();
    if (!keys.size) return { customers, excluded: 0 };
    const kept = customers.filter((c) => {
      const central = mahdarCentralAccount(c);
      const accounts = central ? [central] : mahdarSiblingAccounts(c);
      return accounts.some((x) => keys.has(movementAccountKey(x.account)));
    });
    return { customers: kept, excluded: customers.length - kept.length };
  }

  async function updateMahdarBulkCount() {
    const countEl = document.getElementById("mahdarBulkCount");
    const btn = document.getElementById("printBulkMahdarBtn");
    if (!countEl || !btn) return;
    if (!state.customerIndex?.length) {
      countEl.textContent = "بيانات العملاء لسه بتتزامن، استنى ثواني.";
      btn.disabled = true;
      return;
    }
    const { customers, excluded } = await mahdarBulkFilteredCustomers();
    const count = customers.length;
    countEl.textContent = count
      ? `${count} محضر في الاختيار الحالي، كل عميل في ورقة واحدة (المنزلي والكهرباء مدمجان بالاسم الموحد)${excluded ? `، واستُبعد ${excluded} عميل بدون حركات` : ""}.`
      : excluded
        ? `لا يوجد عملاء لهم حركات في الاختيار الحالي (استُبعد ${excluded} بدون حركات).`
        : "اختر المحافظة عشان يظهر عدد العملاء.";
    btn.disabled = !count;
  }

  async function printBulkMahdar() {
    const { customers } = await mahdarBulkFilteredCustomers();
    if (!customers.length) return;
    if (customers.length > 60
      && !confirm(`هتطبع ${customers.length} محضر، كل عميل في ورقة. متأكد؟`)) return;
    const win = window.open("", "_blank");
    if (!win) {
      alert("المتصفح منع فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة لهذا الموقع وحاول تاني.");
      return;
    }
    win.document.open();
    win.document.write("<p style=\"font-family:Tahoma,sans-serif;text-align:center;margin-top:40px\">جارٍ تجهيز المحاضر...</p>");
    win.document.close();
    const sheets = [];
    let formYear = "";
    for (const customer of customers) {
      const built = await buildMahdarSheet(customer, false, true);
      if (built) { sheets.push(built.sheet); formYear = built.formYear; }
    }
    if (!sheets.length) { win.close(); return; }
    win.document.open();
    win.document.write(mahdarPrintDocument(sheets, formYear, ` — ${sheets.length} محضر`));
    win.document.close();
  }

  function renderCustomerMovements(summary, items) {
    const sum = summary || {};
    const days = sum.lastPaymentAt
      ? Math.floor((Date.now() - new Date(sum.lastPaymentAt).getTime()) / 86400000)
      : null;
    els.movementSummary.innerHTML = `
      <span>آخر دفعة: ${escapeHtml(sum.lastPaymentAt ? formatDateTime(sum.lastPaymentAt) : "-")}
        ${sum.lastPaymentAmount !== "" && sum.lastPaymentAmount !== undefined ? `(${escapeHtml(formatNumber(sum.lastPaymentAmount))})` : ""}
        ${days !== null ? `· منذ ${days} يوم` : ""}</span>
      <span>آخر شراء: ${escapeHtml(sum.lastSaleAt ? formatDateTime(sum.lastSaleAt) : "-")}</span>
      <span>عدد الدفعات: ${escapeHtml(sum.paymentCount ?? 0)}</span>
      ${sum.chequeReturns ? `<span class="cheque-alert">تنبيه: شيكات مرتدة ${escapeHtml(sum.chequeReturns)}</span>` : ""}`;
    state.customerMovements = items;
    state.customerMovementSummary = sum;
    updateCustomerAlertStrip(sum);
    autofillMatchExtraFields(state.selectedCustomer, items);
    renderTrialBalance(computeTrialBalanceClient(
      items, els.trialFromDate.value, els.trialToDate.value));
  }

  async function loadCustomerMovements(account) {
    state.customerMovements = null;
    els.trialBalance.innerHTML = "";
    els.movementSummary.innerHTML = "";

    let cached = await idbGetMovements(account);
    if (!cached && state.movementsSyncPromise) {
      els.trialBalance.innerHTML = '<div class="empty-state">جارٍ تجهيز الحركات من البيانات المحلية...</div>';
      await state.movementsSyncPromise;
      cached = await idbGetMovements(account);
    }
    if (state.selectedCustomer?.account !== account) return;
    if (cached) {
      renderCustomerMovements(cached.summary, cached.items || []);
      return;
    }
    // Movements are fetched once on open (movementsIndex). Do not fetch a
    // single customer again just because it was selected.
    els.trialBalance.innerHTML =
      '<div class="empty-state">لا توجد حركات محفوظة محليًا لهذا العميل. استخدم زر مسح/إعادة مزامنة البيانات المحلية.</div>';
    // شريط الملخص لا يفضل «جارٍ التحميل...» لعميل بلا حركات أصلًا.
    // نفرّق بين مزامنة اكتملت (لا حركات فعلًا) ومزامنة لم تكتمل/فشلت.
    let movementsSyncedAt = 0;
    try {
      movementsSyncedAt = Number(
        localStorage.getItem(syncTimestampKey("movementsSyncedAt")) || 0);
    } catch (err) {}
    const strip = document.getElementById("customerSummaryStrip");
    const last = strip?.querySelectorAll(".sum-value")[3];
    if (last) {
      last.textContent = movementsSyncedAt && !state.movementsSyncError
        ? "لا توجد حركات مسجلة"
        : "غير متاحة حتى اكتمال المزامنة";
    }
  }

  function formatDateTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value || "-");
    return date.toLocaleDateString("ar-EG", {
      year: "numeric", month: "short", day: "numeric",
    });
  }

  // شريط ملخص العميل: الأهم للمحاسب في نظرة واحدة.
  function renderCustomerSummaryStrip(c) {
    const strip = document.getElementById("customerSummaryStrip");
    const alertStrip = document.getElementById("customerAlertStrip");
    if (!strip) return;
    if (!c || !c.account) {
      strip.classList.add("hidden");
      if (alertStrip) alertStrip.classList.add("hidden");
      return;
    }
    const item = (label, value, rtl) =>
      `<div class="sum-item"><span class="label">${label}</span><div class="sum-value${rtl ? " rtl" : ""}">${escapeHtml(value)}</div></div>`;
    // لو للعميل حسابا منزلي وكهرباء بالاسم الموحد، الشريط يعرض
    // الإجمالي وتفصيله بدل مديونية حساب واحد فقط، زي المحضر.
    const siblings = mahdarSiblingAccounts(c);
    const debtItem = siblings.length > 1
      ? item("إجمالي المديونية (منزلي + كهرباء)",
          `${formatNumber(siblings.reduce((a, x) => a + (parseNum(x.balance) || 0), 0))} ` +
          `(${siblings.map((x) => `${mahdarAccountType(x) === "electric" ? "كهرباء" : "منزلي"} ${formatNumber(x.balance)}`).join(" / ")})`, true)
      : item("مديونية العميل بالسيستم", formatNumber(c.balance));
    strip.innerHTML =
      debtItem +
      item("الاسم الموحد", c.unifiedName || c.name || "-", true) +
      item("المحافظة / المركز", [c.segment, c.companyChain].filter(Boolean).join(" / ") || "-", true) +
      item("آخر دفعة", "جارٍ التحميل...", true);
    strip.classList.remove("hidden");
    if (alertStrip) alertStrip.classList.add("hidden");
  }

  function updateCustomerAlertStrip(sum) {
    const strip = document.getElementById("customerSummaryStrip");
    const alertStrip = document.getElementById("customerAlertStrip");
    if (strip && sum) {
      const last = strip.querySelectorAll(".sum-value")[3];
      if (last) {
        last.textContent = sum.lastPaymentAt
          ? `${formatDateTime(sum.lastPaymentAt)} (${formatNumber(Math.abs(parseNum(sum.lastPaymentAmount) || 0))})`
          : "لا توجد دفعات";
      }
    }
    if (!alertStrip || !sum) return;
    const alerts = [];
    if (sum.lastPaymentAt) {
      const days = Math.floor((Date.now() - new Date(sum.lastPaymentAt).getTime()) / 86400000);
      if (days > 90) alerts.push(`آخر دفعة منذ ${days} يوم (أكثر من 90 يوم)`);
    } else {
      alerts.push("لا توجد دفعات مسجلة لهذا العميل");
    }
    if (sum.chequeReturns) alerts.push(`شيكات مرتدة: ${sum.chequeReturns}`);
    alertStrip.textContent = alerts.length ? "تنبيه: " + alerts.join(" · ") : "";
    alertStrip.classList.toggle("hidden", !alerts.length);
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
    if (c.account) loadCustomerMovements(c.account);
    els.c_companyChain.textContent = displayValue(c.companyChain);
    els.c_paymentSchedule.textContent = displayValue(c.paymentSchedule);
    els.c_balance.textContent = formatNumber(c.balance);
    els.c_creditLimit.textContent = formatNumber(c.creditLimit);
    els.c_eligibleCreditLimit.textContent = formatNumber(c.eligibleCreditLimit);
    els.c_idNumber.textContent = displayValue(c.idNumber);
    updateWhatsappCustomerLink(c);
    renderCustomerSummaryStrip(c);

    updateMatchCustomerBanner();
    if (customer && c.account) {
      els.selectedCustomerBadge.textContent = `عميل محدد: ${c.account}`;
      els.selectedCustomerBadge.className = "status-pill status-ok";
    } else {
      els.selectedCustomerBadge.textContent = "لم يتم اختيار عميل";
      els.selectedCustomerBadge.className = "status-pill status-neutral";
    }
  }


  function updateMatchCustomerBanner() {
    const banner = document.getElementById("matchCustomerBanner");
    if (!banner) return;
    const c = state.selectedCustomer;
    if (c && c.account) {
      banner.className = "message success";
      banner.textContent = `العميل الحالي: ${c.name || "-"} (${c.account})`
        + `${c.companyChain || c.segment ? ` · ${[c.companyChain, c.segment].filter(Boolean).join(" - ")}` : ""}`
        + ` · مديونية السيستم: ${formatNumber(c.balance)}`;
      // Make sure the form carries this customer's system balance.
      if (!els.m_systemBalance.value) {
        els.m_systemBalance.value = toNumberInputValue(c.balance);
        updateCalculatedFields();
      }
    } else {
      banner.className = "message warn";
      banner.textContent = "لم يتم اختيار عميل بعد. ابحث عن عميل واختره أولًا، وسيظهر هنا تلقائيًا.";
    }
  }

  // تعبئة تلقائية لحقول النموذج من بيانات العميل وحركاته المحلية،
  // من غير الكتابة فوق أي قيمة أدخلها المحاسب أو استُعيدت من مسودة.
  function autofillMatchExtraFields(customer, items) {
    const c = customer || state.selectedCustomer;
    if (!c || !c.account) return;
    const fill = (el, value) => {
      if (el && !el.value && value !== "" && value !== null && value !== undefined) {
        el.value = value;
      }
    };
    fill(els.m_currentAddress,
      [c.companyChain, c.segment].filter(Boolean).join(" - "));
    fill(els.m_whatsappNumbers, c.telephone || "");
    if (Array.isArray(items) && items.length) {
      const invoices = items.filter((i) =>
        String(i.mvoucher || "").trim().toUpperCase() === "CUSI");
      if (invoices.length) {
        const last = invoices.reduce((a, b) =>
          new Date(b.date) > new Date(a.date) ? b : a);
        fill(els.m_lastInvoiceValue, toNumberInputValue(Math.abs(parseNum(last.amount) || 0)));
        const d = new Date(last.date);
        if (!Number.isNaN(d.getTime())) {
          fill(els.m_lastInvoiceDate,
            `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
        }
      }
      const totals = computeTrialBalanceClient(items, null, null);
      fill(els.m_withdrawalsValue, toNumberInputValue(totals.netSales));
      fill(els.m_collectionsValue, toNumberInputValue(totals.netCollections));
    }
  }

  function prefillMatchFormFromCustomer(customer, resetEntryFields = false) {
    if (resetEntryFields) {
      // Never carry one customer's balances/notes into another customer's
      // match record.
      clearMatchEntryFields();
    }
    els.m_performedBy.value = state.session?.user?.displayName || state.session?.user?.username || "";
    els.m_systemBalance.value = toNumberInputValue(customer.balance);
    els.m_systemBalanceEditReason.value = "";
    els.m_matchDate.value = toLocalDateTimeInputValue(new Date());
    state.matchDateManuallyEdited = false;
    state.pendingSaveRequestId = "";
    restoreMatchDraft(customer);
    autofillMatchExtraFields(customer, state.customerMovements);
    updateCalculatedFields();
  }

  function clearMatchEntryFields() {
    [
      els.m_currentAddress,
      els.m_correctAddress,
      els.m_systemBalanceEditReason,
      els.m_customerBooksBalance,
      els.m_guaranteeDescription,
      els.m_lastInvoiceValue,
      els.m_lastInvoiceDate,
      els.m_whatsappNumbers,
      els.m_withdrawalsValue,
      els.m_collectionsValue,
      els.m_receivedReceiptFromRep,
      els.m_receivedSystemInvoiceFromRep,
      els.m_customerNotes,
      els.m_customerIssues,
      els.m_matchNotes,
      els.m_visitLatitude,
      els.m_visitLongitude,
      els.m_visitLocationAccuracy,
    ].forEach((el) => {
      if (el) el.value = "";
    });
    if (els.locationStatus) {
      els.locationStatus.textContent = "لم يتم تسجيل موقع الزيارة.";
    }
    setReportPhoto("");
  }

  function resetMatchForm(clearCustomer = false) {
    els.matchForm.reset();
    clearMatchDraft();
    if (els.locationStatus) els.locationStatus.textContent = "لم يتم تسجيل موقع الزيارة.";
    state.pendingSaveRequestId = "";
    state.matchDateManuallyEdited = false;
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

    const badge = document.getElementById("matchStatusBadge");
    if (systemBalance === null || booksBalance === null) {
      els.m_difference.value = "";
      els.m_matchStatus.value = "";
      if (badge) badge.classList.add("hidden");
      return;
    }

    const diff = roundTo(systemBalance - booksBalance, 2);
    els.m_difference.value = formatNumber(diff);
    const matched = diff > -1 && diff < 1;
    els.m_matchStatus.value = matched ? "مطابق" : "غير مطابق";
    if (badge) {
      badge.textContent = matched ? "✓ مطابق" : "✗ غير مطابق";
      badge.className = "match-status-badge " + (matched ? "ok" : "bad");
    }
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

    if (!state.pendingSaveRequestId) {
      state.pendingSaveRequestId = generateRequestId();
    }
    const payload = buildMatchPayload(state.pendingSaveRequestId);
    setBusy(els.saveMatchBtn, true, "جارٍ الحفظ...");
    try {
      const res = await api.saveMatch(payload);
      clearAppCache();
      const savedId = res.matchId || res.id || "";
      showMessage(
        els.saveMessage,
        res.duplicate
          ? `هذه المطابقة كانت محفوظة بالفعل${savedId ? ` (رقم السجل: ${savedId})` : ""}، ولم يتم إنشاء سجل مكرر.`
          : `تم حفظ المطابقة بنجاح${savedId ? ` (رقم السجل: ${savedId})` : ""}. تم إنشاء سجل جديد.`,
        "success"
      );
      state.pendingSaveRequestId = "";
      // Keep selected customer and system balance; clear match-entry fields for next visit.
      softResetAfterSave();
    } catch (err) {
      if (err?.code === "TIMEOUT") {
        showMessage(
          els.saveMessage,
          "انتهت مهلة الاتصال أثناء الحفظ. لا تغيّر البيانات واضغط حفظ مرة أخرى؛ سيمنع النظام إنشاء سجل مكرر لنفس الطلب.",
          "warn"
        );
      } else {
        handleApiError(err, els.saveMessage, "تعذر حفظ المطابقة.");
      }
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

    const originalBalance = parseNum(state.selectedCustomer?.balance);
    const balanceWasEdited = originalBalance === null || Math.abs(systemBalance - originalBalance) > 0.005;
    if (balanceWasEdited && !els.m_systemBalanceEditReason.value.trim()) {
      return {
        ok: false,
        message: originalBalance === null
          ? "قيمة مديونية النظام غير متاحة كرقم في الشيت؛ اكتب سبب إدخالها يدويًا."
          : "غيّرت مديونية النظام عن قيمة الشيت؛ اكتب سبب التعديل قبل الحفظ.",
      };
    }

    const optionalNonNegative = [
      [els.m_lastInvoiceValue, "قيمة آخر فاتورة"],
      [els.m_withdrawalsValue, "قيمة مسحوبات العميل"],
      [els.m_collectionsValue, "قيمة متحصلات العميل"],
    ];
    for (const [el, label] of optionalNonNegative) {
      if (!el.value.trim()) continue;
      const value = parseNum(el.value);
      if (value === null) return { ok: false, message: `${label} يجب أن تكون رقمًا.` };
      if (value < 0) return { ok: false, message: `${label} لا يمكن أن تكون سالبة.` };
    }

    if (els.m_lastInvoiceDate.value) {
      const invoiceDate = new Date(`${els.m_lastInvoiceDate.value}T00:00:00`);
      if (Number.isNaN(invoiceDate.getTime())) {
        return { ok: false, message: "تاريخ آخر فاتورة غير صالح." };
      }
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (invoiceDate > today) {
        return { ok: false, message: "تاريخ آخر فاتورة لا يمكن أن يكون في المستقبل." };
      }
    }

    if (state.matchDateManuallyEdited && els.m_matchDate.value) {
      const matchDate = new Date(els.m_matchDate.value);
      if (Number.isNaN(matchDate.getTime())) {
        return { ok: false, message: "تاريخ/وقت المطابقة غير صالح." };
      }
      if (matchDate.getTime() > Date.now() + 5 * 60 * 1000) {
        return { ok: false, message: "تاريخ/وقت المطابقة لا يمكن أن يكون في المستقبل." };
      }
    }

    return { ok: true };
  }

  function buildMatchPayload(clientRequestId) {
    const c = state.selectedCustomer || {};
    const systemBalance = parseNum(els.m_systemBalance.value);
    const booksBalance = parseNum(els.m_customerBooksBalance.value);
    const diff = roundTo(systemBalance - booksBalance, 2);
    const matchStatus = (diff > -1 && diff < 1) ? "مطابق" : "غير مطابق";

    const matchDate = state.matchDateManuallyEdited && els.m_matchDate.value
      ? new Date(els.m_matchDate.value)
      : new Date();

    return {
      clientRequestId,
      performedBy: els.m_performedBy.value.trim(),
      // Send an absolute timestamp so the server does not have to guess
      // which timezone a datetime-local value was entered in.
      matchDate: matchDate.toISOString(),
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
      systemBalanceEditReason: els.m_systemBalanceEditReason.value.trim(),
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
      reportPhoto: state.reportPhotoDataUrl || "",
      visitLatitude: toNullableNumber(els.m_visitLatitude.value),
      visitLongitude: toNullableNumber(els.m_visitLongitude.value),
      visitLocationAccuracy: toNullableNumber(els.m_visitLocationAccuracy.value),
      source: "web",
    };
  }

  function normalizeWhatsappPhone(value) {
    let digits = String(value || "").replace(/\D/g, "");
    if (digits.startsWith("0020")) digits = digits.slice(2);
    if (digits.startsWith("0")) digits = "20" + digits.slice(1);
    return digits;
  }

  function updateWhatsappCustomerLink(customer) {
    const phone = normalizeWhatsappPhone(customer?.telephone);
    if (!phone || phone.length < 10) {
      els.whatsappCustomerBtn.classList.add("hidden");
      els.whatsappCustomerBtn.href = "#";
      return;
    }
    const message = `مرحبًا ${customer.name || ""}، بخصوص مطابقة حسابكم رقم ${customer.account || ""}، نرجو تجهيز كشف حساب الشركة لديكم للمراجعة.`;
    els.whatsappCustomerBtn.href =
      `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    els.whatsappCustomerBtn.classList.remove("hidden");
  }

  function captureVisitLocation() {
    if (!navigator.geolocation) {
      els.locationStatus.textContent = "المتصفح لا يدعم تحديد الموقع.";
      return;
    }
    setBusy(els.captureLocationBtn, true, "جارٍ تحديد الموقع...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        els.m_visitLatitude.value = position.coords.latitude;
        els.m_visitLongitude.value = position.coords.longitude;
        els.m_visitLocationAccuracy.value = Math.round(position.coords.accuracy || 0);
        els.locationStatus.textContent =
          `تم تسجيل الموقع بدقة تقريبية ${Math.round(position.coords.accuracy || 0)} متر.`;
        setBusy(els.captureLocationBtn, false, "تحديث موقعي الحالي");
        saveMatchDraft();
      },
      () => {
        els.locationStatus.textContent =
          "تعذر تحديد الموقع. تأكد من السماح للمتصفح باستخدام الموقع.";
        setBusy(els.captureLocationBtn, false, "تسجيل موقعي الحالي");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  }

  const MATCH_DRAFT_KEY = "csmatching.matchDraft.v1";
  const MATCH_DRAFT_FIELDS = [
    "m_currentAddress", "m_correctAddress", "m_systemBalance",
    "m_systemBalanceEditReason", "m_customerBooksBalance",
    "m_guaranteeDescription", "m_lastInvoiceValue", "m_lastInvoiceDate",
    "m_whatsappNumbers", "m_withdrawalsValue", "m_collectionsValue",
    "m_receivedReceiptFromRep", "m_receivedSystemInvoiceFromRep",
    "m_customerNotes", "m_customerIssues", "m_matchNotes",
    "m_visitLatitude", "m_visitLongitude", "m_visitLocationAccuracy",
  ];

  function saveMatchDraft() {
    if (!state.selectedCustomer?.account) return;
    const draft = { account: state.selectedCustomer.account, savedAt: Date.now(), fields: {} };
    MATCH_DRAFT_FIELDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) draft.fields[id] = el.value;
    });
    try { localStorage.setItem(MATCH_DRAFT_KEY, JSON.stringify(draft)); } catch (err) {}
  }

  function restoreMatchDraft(customer) {
    try {
      const draft = JSON.parse(localStorage.getItem(MATCH_DRAFT_KEY) || "null");
      if (!draft || String(draft.account) !== String(customer?.account || "")) return;
      Object.keys(draft.fields || {}).forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.value = draft.fields[id];
      });
      if (els.m_visitLatitude.value && els.m_visitLongitude.value) {
        els.locationStatus.textContent = "تمت استعادة موقع زيارة محفوظ في المسودة.";
      }
      showMessage(els.saveMessage, "تمت استعادة مسودة مطابقة محفوظة على هذا الجهاز.", "info");
    } catch (err) {}
  }

  function clearMatchDraft() {
    try { localStorage.removeItem(MATCH_DRAFT_KEY); } catch (err) {}
  }

  function updateConnectionStatus() {
    if (els.offlineBanner) {
      els.offlineBanner.classList.toggle("hidden", navigator.onLine);
    }
    renderSyncStatus();
  }

  async function installApp() {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    els.installAppBtn.classList.add("hidden");
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js").catch(() => {});
    });
  }

  function softResetAfterSave() {
    const keepAccount = state.selectedCustomer;
    clearMatchDraft();
    clearMatchEntryFields();
    els.m_matchDate.value = toLocalDateTimeInputValue(new Date());
    state.matchDateManuallyEdited = false;
    state.pendingSaveRequestId = "";
    if (keepAccount) {
      els.m_systemBalance.value = toNumberInputValue(keepAccount.balance);
    }
    updateCalculatedFields();
  }

  function ensureSession() {
    if (state.session?.token && !isTokenExpired(state.session.token)) return true;
    clearSession();
    state.session = null;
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

  function warnIfNoWarehouseGroups(user) {
    const groups = user?.warehouseGroups;
    const hasGroups = Array.isArray(groups) ? groups.filter(Boolean).length > 0 : Boolean(String(groups || "").trim());
    if (hasGroups) return false;
    showMessage(
      els.loginMessage,
      "حسابك مسجل الدخول، لكن لا توجد Warehouse Groups مربوطة به. اطلب من المسؤول إضافة warehouse_groups لحسابك في تبويب Users.",
      "warn"
    );
    return true;
  }

  function isTokenExpired(token) {
    try {
      const payloadPart = String(token || "").split(".")[0];
      if (!payloadPart) return true;
      const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
      const payload = JSON.parse(atob(padded));
      return !payload.exp || Number(payload.exp) * 1000 <= Date.now();
    } catch {
      return true;
    }
  }

  function generateRequestId() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return `req-${Date.now()}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;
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
    const n = parseNum(v);
    if (n === null) return String(v);
    return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  function parseNum(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === "number") return Number.isFinite(v) ? v : null;

    let s = String(v).trim();
    if (!s) return null;

    // Accept Arabic-Indic digits, thousands separators, accounting-style
    // negatives such as (1,234.50), and a trailing minus sign.
    s = s
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٬,\s_]/g, "")
      .replace(/٫/g, ".")
      .replace(/−/g, "-");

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

  function toNullableNumber(v) {
    const n = parseNum(v);
    return n === null ? "" : n;
  }

  function toNumberInputValue(v) {
    const n = parseNum(v);
    return n === null ? "" : String(n);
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
