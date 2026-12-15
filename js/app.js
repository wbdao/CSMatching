(() => {
  "use strict";

  const state = {
    session: null,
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
    els.pageTitle = document.getElementById("pageTitle");
    els.pageEyebrow = document.getElementById("pageEyebrow");
    els.overviewUsersAction = document.getElementById("overviewUsersAction");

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
  }

  function bindEvents() {
    els.loginForm.addEventListener("submit", onLoginSubmit);
    els.logoutBtn.addEventListener("click", logout);
    els.searchForm.addEventListener("submit", onSearchSubmit);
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
    });

    els.addUserBtn.addEventListener("click", openCreateUserEditor);
    els.refreshUsersBtn.addEventListener("click", () => loadManagedUsers(true));
    els.userAdminSearch.addEventListener("input", renderManagedUsers);
    els.userAdminFilter.addEventListener("change", renderManagedUsers);
    els.userEditorForm.addEventListener("submit", onSaveManagedUserSubmit);
    els.cancelUserEditorBtn.addEventListener("click", closeUserEditor);
    els.userPasswordForm.addEventListener("submit", onResetManagedUserPasswordSubmit);
    els.cancelUserPasswordBtn.addEventListener("click", closeUserPasswordPanel);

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
        showMessage(els.searchMessage, "تم تسجيل الدخول. يمكنك البحث عن العملاء الآن.", "success");
      }
    } catch (err) {
      showMessage(els.loginMessage, err.message || "فشل تسجيل الدخول.", "error");
    } finally {
      setBusy(els.loginBtn, false, "دخول");
    }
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
    state.session = null;
    state.selectedCustomer = null;
    state.pendingSaveRequestId = "";
    state.searchRequestSeq += 1;
    state.customerRequestSeq += 1;
    state.usersRequestSeq += 1;
    state.managedUsers = [];
    state.editingUsername = "";
    els.searchResults.innerHTML = "";
    els.searchInput.value = "";
    clearMessage(els.searchMessage);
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
    updateCurrentUserHeader(user);
    els.m_performedBy.value = user.displayName || user.username || "";
    if (!els.m_matchDate.value) {
      els.m_matchDate.value = toLocalDateTimeInputValue(new Date());
      state.matchDateManuallyEdited = false;
    }

    const isAdmin = isCurrentUserAdmin();
    els.adminNavLink.classList.toggle("hidden", !isAdmin);
    els.overviewUsersAction.classList.toggle("hidden", !isAdmin);
    if (!isAdmin) {
      state.managedUsers = [];
      els.usersList.innerHTML = "";
      closeUserEditor();
      closeUserPasswordPanel();
    }
    showView(viewFromHash(), false);
  }

  function updateCurrentUserHeader(user) {
    els.sessionBadgeText.textContent = `مسجل الدخول: ${user.displayName || user.username || "-"}`;
    els.currentUserName.textContent = user.displayName || user.username || "-";
    els.currentUserGroups.textContent = formatWarehouseGroups(user.warehouseGroups);
  }

  function showLoggedOut() {
    document.body.classList.remove("is-authenticated");
    els.loginSection.classList.remove("hidden");
    els.appSection.classList.add("hidden");
    els.sessionBadge.classList.add("hidden");
    els.sessionBadgeText.textContent = "غير مسجل الدخول";
    els.adminNavLink.classList.add("hidden");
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
      searchSection: "search",
      customerSection: "customer",
      matchSection: "match",
      usersSection: "users",
    };
    return aliases[hash] || hash || "overview";
  }

  function showView(view, updateHash = true) {
    const titles = {
      overview: ["لوحة العمل الميدانية", "نظرة عامة"],
      search: ["الخطوة 1 · البحث", "البحث عن عميل"],
      customer: ["الخطوة 2 · مراجعة البيانات", "بيانات العميل"],
      match: ["الخطوة 3 · التسجيل", "نموذج المطابقة"],
      users: ["إدارة النظام", "إدارة المستخدمين"],
    };
    let nextView = titles[view] ? view : "overview";
    if (nextView === "users" && !isCurrentUserAdmin()) nextView = "overview";
    state.activeView = nextView;

    document.querySelectorAll("[data-view-section]").forEach((section) => {
      section.classList.toggle("hidden", section.getAttribute("data-view-section") !== nextView);
    });
    document.querySelectorAll("[data-view-link]").forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("data-view-link") === nextView);
    });
    els.pageEyebrow.textContent = titles[nextView][0];
    els.pageTitle.textContent = titles[nextView][1];

    if (updateHash && window.location.hash !== `#${nextView}`) {
      window.history.replaceState(null, "", `#${nextView}`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (nextView === "users") loadManagedUsers(false);
    if (nextView === "search") els.searchInput.focus();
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
    els.usersAdminStat.textContent = String(users.filter((u) => u.role === "admin").length);
    els.usersInactiveStat.textContent = String(users.filter((u) => !u.isActive).length);

    const query = els.userAdminSearch.value.trim().toLowerCase();
    const filter = els.userAdminFilter.value;
    const currentUsername = String(state.session?.user?.username || "").toLowerCase();
    const filtered = users.filter((user) => {
      if (filter === "active" && !user.isActive) return false;
      if (filter === "inactive" && user.isActive) return false;
      if (filter === "admin" && user.role !== "admin") return false;
      if (filter === "matcher" && user.role === "admin") return false;
      if (!query) return true;
      const haystack = [
        user.username,
        user.displayName,
        formatWarehouseGroups(user.warehouseGroups),
        user.role === "admin" ? "أدمن admin" : "قائم بالمطابقة matcher",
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
        : '<span class="user-badge badge-matcher">قائم بالمطابقة</span>';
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
    els.u_role.value = user.role === "admin" ? "admin" : "matcher";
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
      els.overviewUsersAction.classList.toggle("hidden", !isAdmin);
      if (!isAdmin && state.activeView === "users") showView("overview");
    } catch (err) {
      // The admin operation already succeeded; a stale header can be
      // refreshed by reloading or signing in again.
    }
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

    const requestSeq = ++state.searchRequestSeq;
    setBusy(els.searchBtn, true, "جارٍ البحث...");
    els.searchResults.innerHTML = '<div class="empty-state">جارٍ البحث...</div>';
    try {
      const res = await api.searchCustomers(q);
      if (requestSeq !== state.searchRequestSeq) return;
      const items = Array.isArray(res.items) ? res.items : [];
      renderSearchResults(items);
      if (!items.length) {
        showMessage(els.searchMessage, "لا توجد نتائج مطابقة ضمن صلاحياتك.", "warn");
      } else if (res.hasMore) {
        showMessage(
          els.searchMessage,
          `يتم عرض أول ${items.length} نتيجة فقط، وهناك نتائج أخرى. ضيّق البحث بالكود أو رقم الهاتف.`,
          "warn"
        );
      } else {
        showMessage(els.searchMessage, `تم العثور على ${items.length} نتيجة.`, "success");
      }
    } catch (err) {
      if (requestSeq !== state.searchRequestSeq) return;
      els.searchResults.innerHTML = "";
      handleApiError(err, els.searchMessage, "تعذر تنفيذ البحث.");
    } finally {
      if (requestSeq === state.searchRequestSeq) {
        setBusy(els.searchBtn, false, "بحث");
      }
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
    const requestSeq = ++state.customerRequestSeq;
    clearMessage(els.saveMessage);
    showMessage(els.searchMessage, "جارٍ تحميل بيانات العميل...", "info");
    try {
      const res = await api.getCustomer(account);
      if (requestSeq !== state.customerRequestSeq) return;
      const customer = res.customer || res.item || null;
      if (!customer) throw new Error("لم يتم العثور على بيانات العميل.");
      const previousAccount = String(state.selectedCustomer?.account || "");
      const isDifferentCustomer = previousAccount !== String(customer.account || "");
      state.selectedCustomer = customer;
      renderCustomer(customer);
      prefillMatchFormFromCustomer(customer, isDifferentCustomer);
      showMessage(els.searchMessage, "تم تحميل بيانات العميل. يمكنك مراجعة بياناته الآن.", "success");
      showView("customer");
    } catch (err) {
      if (requestSeq !== state.customerRequestSeq) return;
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
    ].forEach((el) => {
      if (el) el.value = "";
    });
  }

  function resetMatchForm(clearCustomer = false) {
    els.matchForm.reset();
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

    if (!state.pendingSaveRequestId) {
      state.pendingSaveRequestId = generateRequestId();
    }
    const payload = buildMatchPayload(state.pendingSaveRequestId);
    setBusy(els.saveMatchBtn, true, "جارٍ الحفظ...");
    try {
      const res = await api.saveMatch(payload);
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
      source: "web",
    };
  }

  function softResetAfterSave() {
    const keepAccount = state.selectedCustomer;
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
      els.searchMessage,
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
