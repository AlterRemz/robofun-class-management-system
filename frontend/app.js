(function () {
  "use strict";

  const Data = window.RobofunData;
  let state = Data.loadState();
  let currentUser = null;
  let currentPage = "overview";
  let selectedDay = Data.DAYS.includes(new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(new Date()))
    ? new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(new Date())
    : "Senin";
  let selectedLevel = "all";
  let selectedTeacher = "all";
  let pendingAction = null;

  const elements = {
    authScreen: document.getElementById("authScreen"),
    appShell: document.getElementById("appShell"),
    sidebar: document.getElementById("sidebar"),
    sidebarNav: document.getElementById("sidebarNav"),
    pageContainer: document.getElementById("pageContainer"),
    pageTitle: document.getElementById("pageTitle"),
    profileName: document.getElementById("profileName"),
    profileRole: document.getElementById("profileRole"),
    profileAvatar: document.getElementById("profileAvatar"),
    topbarAvatar: document.getElementById("topbarAvatar"),
    rolePill: document.getElementById("rolePill"),
    topbarDate: document.getElementById("topbarDate"),
    drawer: document.getElementById("drawer"),
    drawerBackdrop: document.getElementById("drawerBackdrop"),
    modalLayer: document.getElementById("modalLayer"),
    toastRegion: document.getElementById("toastRegion")
  };

  const NAVIGATION = {
    admin: [
      { section: "Workspace", links: [{ id: "overview", label: "Overview", icon: "⌂" }, { id: "schedule", label: "Jadwal & kuota", icon: "▦" }, { id: "bookings", label: "Booking & pembayaran", icon: "↗", count: "pending" }] },
      { section: "Operasional", links: [{ id: "reschedules", label: "Pengajuan reschedule", icon: "⇄", count: "reschedules" }, { id: "users", label: "Manajemen pengguna", icon: "◎" }, { id: "reports", label: "Laporan rekapitulasi", icon: "▤" }] }
    ],
    parent: [
      { section: "Akun saya", links: [{ id: "dashboard", label: "Paket saya", icon: "⌂" }, { id: "booking", label: "Jadwal & booking", icon: "▦" }, { id: "history", label: "Riwayat booking", icon: "↗" }, { id: "my-reschedules", label: "Reschedule", icon: "⇄" }] }
    ],
    teacher: [
      { section: "Ruang mengajar", links: [{ id: "teaching-dashboard", label: "Dashboard mengajar", icon: "⌂" }, { id: "teaching", label: "Jadwal mengajar saya", icon: "▦" }, { id: "attendance", label: "Absensi sesi", icon: "✓" }] }
    ]
  };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }

  function person(id) { return state.users.find((item) => item.id === id); }
  function student(id) { return state.students.find((item) => item.id === id); }
  function schedule(id) { return state.schedules.find((item) => item.id === id); }
  function booking(id) { return state.bookings.find((item) => item.id === id); }
  function teacherName(id) { return person(id)?.name || "Teacher"; }
  function parentStudent() { return state.students.find((item) => item.parentId === currentUser.id); }
  function parentBookings() {
    const child = parentStudent();
    return child ? state.bookings.filter((item) => item.studentId === child.id) : [];
  }
  function readableDate(date) {
    return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(date instanceof Date ? date : new Date(date));
  }
  function statusBadge(status) {
    const classes = { pending: "status-pending", confirmed: "status-confirmed", approved: "status-approved", rejected: "status-rejected", Hadir: "status-hadir", Izin: "status-izin", Alpha: "status-alpha" };
    const labels = { pending: "Menunggu verifikasi", confirmed: "Dikonfirmasi", approved: "Disetujui", rejected: "Ditolak", Hadir: "Hadir", Izin: "Izin", Alpha: "Alpha" };
    return `<span class="status-badge ${classes[status] || "status-izin"}">${esc(labels[status] || status)}</span>`;
  }
  function activeCountForTeacher(teacherId) {
    const slotIds = state.schedules.filter((item) => item.teacherId === teacherId).map((item) => item.id);
    return state.bookings.filter((item) => slotIds.includes(item.scheduleId) && item.status === "confirmed").length;
  }
  function pageHeading(title, subtitle, action) {
    return `<div class="page-heading"><div><p class="eyebrow">ROBOFUN CLASS MANAGEMENT</p><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>${action ? `<div class="heading-actions">${action}</div>` : ""}</div>`;
  }
  function navCount(key) {
    if (key === "pending") return state.bookings.filter((item) => item.status === "pending").length;
    if (key === "reschedules") return state.reschedules.filter((item) => item.status === "pending").length;
    return 0;
  }

  function updateTopbar() {
    const roleNames = { admin: "ADMIN", parent: "ORANG TUA", teacher: "TEACHER" };
    const roleLabels = { admin: "Admin Robofun", parent: "Orang Tua", teacher: "Teacher" };
    elements.profileName.textContent = currentUser.name;
    elements.profileRole.textContent = roleLabels[currentUser.role];
    elements.profileAvatar.textContent = currentUser.name.charAt(0).toUpperCase();
    elements.topbarAvatar.textContent = currentUser.name.charAt(0).toUpperCase();
    elements.rolePill.textContent = roleNames[currentUser.role];
    elements.topbarDate.textContent = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date());
  }

  function renderNavigation() {
    const groups = NAVIGATION[currentUser.role];
    elements.sidebarNav.innerHTML = groups.map((group) => `<div class="nav-section-label">${esc(group.section)}</div>${group.links.map((link) => {
      const count = link.count ? navCount(link.count) : 0;
      return `<a class="nav-link ${currentPage === link.id ? "is-active" : ""}" href="#${esc(link.id)}" data-route="${esc(link.id)}"><span class="nav-icon" aria-hidden="true">${link.icon}</span><span>${esc(link.label)}</span>${count ? `<span class="nav-count">${count}</span>` : ""}</a>`;
    }).join("")}`).join("");
  }

  function enterApp(user, page) {
    currentUser = user;
    currentPage = page || ({ admin: "overview", parent: "dashboard", teacher: "teaching-dashboard" }[user.role]);
    Data.saveSession(user.id);
    elements.authScreen.classList.add("is-hidden");
    elements.appShell.classList.remove("is-hidden");
    updateTopbar();
    render();
  }

  function leaveApp() {
    localStorage.removeItem(Data.SESSION_KEY);
    currentUser = null;
    elements.appShell.classList.add("is-hidden");
    elements.authScreen.classList.remove("is-hidden");
    closeDrawer();
    closeModal();
  }

  function render() {
    if (!currentUser) return;
    renderNavigation();
    const titles = {
      overview: "Overview", schedule: "Jadwal & kuota", bookings: "Booking & pembayaran", reschedules: "Pengajuan reschedule", users: "Manajemen pengguna", reports: "Laporan rekapitulasi",
      dashboard: "Paket saya", booking: "Jadwal & booking", history: "Riwayat booking", "my-reschedules": "Reschedule",
      "teaching-dashboard": "Dashboard mengajar", teaching: "Jadwal mengajar saya", attendance: "Absensi sesi"
    };
    elements.pageTitle.textContent = titles[currentPage] || "Robofun";
    const renderers = {
      overview: renderAdminDashboard, schedule: renderAdminSchedule, bookings: renderAdminBookings, reschedules: renderAdminReschedules,
      users: renderAdminUsers, reports: renderReports, dashboard: renderParentDashboard, booking: renderParentSchedule,
      history: renderParentHistory, "my-reschedules": renderParentReschedules, "teaching-dashboard": renderTeacherDashboard,
      teaching: renderTeacherSchedule, attendance: renderAttendance
    };
    elements.pageContainer.innerHTML = renderers[currentPage] ? renderers[currentPage]() : renderAdminDashboard();
    elements.pageContainer.focus({ preventScroll: true });
    elements.sidebar.classList.remove("is-open");
    document.getElementById("mobileScrim").classList.remove("is-open");
  }

  function renderAdminDashboard() {
    const activeStudents = state.students.filter((item) => item.packageStatus === "Aktif").length;
    const filled = state.bookings.filter((item) => item.status === "confirmed").length;
    const waiting = state.bookings.filter((item) => item.status === "pending").length;
    const reschedules = state.reschedules.filter((item) => item.status === "pending").length;
    const pendingPayments = state.payments.filter((item) => item.status === "pending");
    return `${pageHeading("Overview", "Ringkasan aktivitas kelas dan operasional Robofun.", `<button class="button button-primary" data-action="route" data-route-target="schedule">＋ Kelola jadwal</button>`)}
      <div class="bento-grid">
        ${metricCard("Total siswa aktif", activeStudents, "◎", "6 siswa terdaftar", "green")}
        ${metricCard("Booking terkonfirmasi", filled, "▦", `${state.schedules.length} slot operasional`, "green")}
        ${metricCard("Menunggu verifikasi", waiting, "◷", "Perlu ditinjau admin", "amber")}
        ${metricCard("Pengajuan reschedule", reschedules, "⇄", "Menunggu persetujuan", "amber")}
      </div>
      <div class="dashboard-grid">
        <section class="surface panel"><div class="panel-heading"><div><h2 class="section-title">Perlu perhatian</h2><p class="section-subtitle">Antrian yang membutuhkan tindak lanjut.</p></div><button class="text-link" data-action="route" data-route-target="bookings">Lihat semua ↗</button></div>
          ${pendingPayments.length ? `<div class="activity-list">${pendingPayments.map((payment) => {
            const child = student(payment.studentId); const payBooking = booking(payment.bookingId); const slot = schedule(payBooking?.scheduleId);
            return `<button class="activity-item activity-button" data-action="open-booking" data-id="${esc(payBooking?.id)}"><span class="activity-marker">↗</span><span class="activity-copy"><strong>Verifikasi ${esc(child?.name || "siswa")}</strong><small>Transfer ${currency(payment.amount)} · ${esc(slot?.day || "")}, ${esc(slot?.start || "")}</small></span><span class="activity-time">${readableDate(payment.transferDate)}</span></button>`;
          }).join("")}</div>` : `<div class="empty-state">Tidak ada verifikasi tertunda.</div>`}
        </section>
        <section class="surface panel"><div class="panel-heading"><div><h2 class="section-title">Aksi cepat</h2><p class="section-subtitle">Pintasan operasional harian.</p></div></div><div class="quick-actions">
          <button class="quick-action" data-action="route" data-route-target="schedule"><span>▦</span><strong>Kelola jadwal</strong></button>
          <button class="quick-action" data-action="route" data-route-target="bookings"><span>↗</span><strong>Verifikasi booking</strong></button>
          <button class="quick-action" data-action="route" data-route-target="reschedules"><span>⇄</span><strong>Review reschedule</strong></button>
          <button class="quick-action" data-action="route" data-route-target="reports"><span>▤</span><strong>Buka laporan</strong></button>
        </div></section>
      </div>
      <section class="content-section"><div class="section-header"><div><h2 class="section-title">Okupansi kelas minggu ini</h2><p class="section-subtitle">Tingkat keterisian per hari, dari seluruh sesi aktif.</p></div></div><div class="surface panel">${renderOccupancySummary()}</div></section>
      <div class="content-section banner"><span class="banner-symbol">i</span><span><strong>Pengingat operasional.</strong> Pembayaran paket dilakukan melalui transfer bank sebelum tanggal 10 setiap bulan. Siswa yang terlambat tidak mendapatkan tambahan waktu kelas.</span></div>`;
  }

  function metricCard(label, value, icon, foot, tone) {
    return `<article class="surface metric-card"><div class="metric-top"><span>${esc(label)}</span><span class="metric-icon">${icon}</span></div><div class="metric-value">${esc(value)}</div><div class="metric-foot"><strong class="${tone === "amber" ? "metric-amber" : ""}">${esc(foot)}</strong></div></article>`;
  }

  function currency(value) { return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value || 0)); }

  function renderOccupancySummary() {
    return `<div class="occupancy-days">${Data.DAYS.map((day) => {
      const daySlots = state.schedules.filter((item) => item.day === day && item.active);
      const dayBookings = daySlots.reduce((sum, item) => sum + Data.occupancy(state, item.id), 0);
      const max = daySlots.reduce((sum, item) => sum + item.capacity, 0);
      return `<div class="occupancy-row"><span>${day}</span><span class="occupancy-bar"><i style="width:${max ? Math.round(dayBookings / max * 100) : 0}%"></i></span><span class="mono">${dayBookings}/${max}</span></div>`;
    }).join("")}</div>`;
  }

  function renderAdminSchedule() {
    const day = document.getElementById("adminDayFilter")?.value || "all";
    const list = state.schedules.filter((item) => item.active && (day === "all" || item.day === day)).sort((a, b) => a.dayIndex - b.dayIndex || a.sessionIndex - b.sessionIndex);
    const rows = list.map((item) => {
      const count = Data.occupancy(state, item.id);
      return `<tr><td><span class="table-primary">${esc(item.day)}</span><span class="table-secondary">Sesi ${item.sessionIndex + 1}</span></td><td><span class="mono">${esc(item.start)}–${esc(item.end)}</span></td><td>${esc(item.level)}</td><td>${esc(teacherName(item.teacherId))}</td><td><span class="quota-readout">${count}<span>/3</span></span></td><td>${count === item.capacity ? `<span class="status-badge status-rejected">Penuh</span>` : `<span class="status-badge status-confirmed">${item.capacity - count} tersedia</span>`}</td><td><button class="table-action" data-action="edit-schedule" data-id="${esc(item.id)}">Ubah</button><button class="table-action danger-link" data-action="delete-schedule" data-id="${esc(item.id)}">Hapus</button></td></tr>`;
    }).join("");
    return `${pageHeading("Jadwal & kuota", "Atur sesi operasional dan pantau kapasitas maksimal tiga murid.", `<button class="button button-primary" data-action="add-schedule">＋ Tambah sesi</button>`)}
      <section class="surface panel"><div class="section-header"><div><h2 class="section-title">Jadwal operasional</h2><p class="section-subtitle">Senin sampai Sabtu · lima sesi per hari.</p></div><select class="filter-select" id="adminDayFilter"><option value="all">Semua hari</option>${Data.DAYS.map((name) => `<option ${day === name ? "selected" : ""}>${name}</option>`).join("")}</select></div>
      <div class="table-wrap"><table><thead><tr><th>Hari / sesi</th><th>Waktu WIB</th><th>Level</th><th>Teacher</th><th>Kuota</th><th>Ketersediaan</th><th>Aksi</th></tr></thead><tbody>${rows || `<tr><td colspan="7" class="empty-state">Tidak ada sesi pada filter ini.</td></tr>`}</tbody></table></div></section>
      <div class="content-section banner"><span class="banner-symbol">i</span><span>Setiap sesi terhubung ke satu kelompok teacher dengan kapasitas maksimal <strong>3 murid</strong>. Level teacher harus sesuai dengan level sesi.</span></div>`;
  }

  function renderAdminBookings() {
    const filter = document.getElementById("bookingStatusFilter")?.value || "all";
    const items = state.bookings.filter((item) => filter === "all" || item.status === filter).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return `${pageHeading("Booking & pembayaran", "Tinjau pendaftaran, bukti transfer, dan status konfirmasi.")}
      <section class="surface panel"><div class="section-header"><div><h2 class="section-title">Pendaftaran kelas</h2><p class="section-subtitle">Booking pending ikut menahan satu kursi hingga diputuskan.</p></div><select class="filter-select" id="bookingStatusFilter"><option value="all">Semua status</option><option value="pending" ${filter === "pending" ? "selected" : ""}>Menunggu verifikasi</option><option value="confirmed" ${filter === "confirmed" ? "selected" : ""}>Dikonfirmasi</option><option value="rejected" ${filter === "rejected" ? "selected" : ""}>Ditolak</option></select></div>
        <div class="table-wrap"><table><thead><tr><th>Siswa</th><th>Jenis</th><th>Jadwal</th><th>Teacher</th><th>Pembayaran</th><th>Status</th><th></th></tr></thead><tbody>${items.map((item) => {
          const child = student(item.studentId); const slot = schedule(item.scheduleId); const payment = state.payments.find((entry) => entry.id === item.paymentId);
          return `<tr><td><span class="table-primary">${esc(child?.name || "Siswa")}</span><span class="table-secondary">${esc(child?.level || "")}</span></td><td>${item.type === "trial" ? "Trial" : "Reguler 4x"}</td><td>${esc(slot?.day || "-")}<span class="table-secondary mono">${esc(slot?.start || "")}–${esc(slot?.end || "")}</span></td><td>${esc(teacherName(slot?.teacherId))}</td><td>${payment ? `<span class="table-primary">${currency(payment.amount)}</span><span class="table-secondary">${esc(payment.bank)} · ${esc(payment.proofName)}</span>` : `<span class="table-secondary">${item.type === "trial" ? "Gratis" : "Belum ada bukti"}</span>`}</td><td>${statusBadge(item.status)}</td><td><button class="table-action" data-action="open-booking" data-id="${esc(item.id)}">Detail ↗</button></td></tr>`;
        }).join("") || `<tr><td colspan="7" class="empty-state">Belum ada pendaftaran.</td></tr>`}</tbody></table></div></section>`;
  }

  function renderAdminReschedules() {
    const pending = state.reschedules.filter((item) => item.status === "pending");
    const completed = state.reschedules.filter((item) => item.status !== "pending");
    return `${pageHeading("Pengajuan reschedule", "Periksa jadwal lama dan pilihan pengganti sebelum menyetujui.")}
      <section class="surface panel"><div class="panel-heading"><div><h2 class="section-title">Menunggu persetujuan</h2><p class="section-subtitle">Persetujuan memindahkan booking tanpa mengurangi jatah pertemuan.</p></div></div>
      ${pending.length ? `<div class="reschedule-list">${pending.map((request) => renderRescheduleItem(request, true)).join("")}</div>` : `<div class="empty-state">Tidak ada pengajuan reschedule tertunda.</div>`}</section>
      ${completed.length ? `<section class="content-section surface panel"><div class="panel-heading"><div><h2 class="section-title">Riwayat keputusan</h2><p class="section-subtitle">Pengajuan yang sudah diproses.</p></div></div><div class="activity-list">${completed.map((request) => renderRescheduleItem(request, false)).join("")}</div></section>` : ""}`;
  }

  function renderRescheduleItem(request, pending) {
    const item = booking(request.bookingId); const child = student(item?.studentId); const from = schedule(request.fromScheduleId); const to = schedule(request.toScheduleId);
    return `<article class="reschedule-item"><div class="reschedule-info"><div><span class="table-primary">${esc(child?.name || "Siswa")}</span><span class="table-secondary">${esc(child?.level || "")}</span></div><div class="reschedule-slots"><span>${esc(from?.day || "-")} · ${esc(from?.start || "")}</span><b>→</b><span>${esc(to?.day || "-")} · ${esc(to?.start || "")}</span></div><small>${esc(request.note || "Tanpa catatan")}</small></div><div class="reschedule-actions">${pending ? `<button class="button button-secondary" data-action="open-reschedule" data-id="${esc(request.id)}">Tinjau</button>` : statusBadge(request.status)}</div></article>`;
  }

  function renderAdminUsers() {
    const parents = state.users.filter((item) => item.role === "parent");
    const teachers = state.users.filter((item) => item.role === "teacher" && item.active);
    return `${pageHeading("Manajemen pengguna", "Kelola akun orang tua, data siswa, dan empat teacher aktif.", `<button class="button button-secondary" data-action="add-teacher">＋ Tambah / ganti teacher</button><button class="button button-primary" data-action="add-parent">＋ Tambah orang tua / siswa</button>`)}
      <section class="surface panel"><div class="panel-heading"><div><h2 class="section-title">Teacher</h2><p class="section-subtitle">Dua teacher tersedia untuk setiap level pembelajaran.</p></div></div><div class="teacher-user-grid">${teachers.map((item) => `<article class="teacher-user"><span class="avatar">${esc(item.name.charAt(0))}</span><div class="teacher-user-copy"><strong>${esc(item.name)}</strong><small>${esc(item.email)} · ${esc(item.phone)}</small><span class="level-chip">${esc(item.level)}</span></div><button class="icon-action" title="Ubah data teacher" data-action="edit-user" data-id="${esc(item.id)}">✎</button></article>`).join("")}</div></section>
      <section class="content-section surface panel"><div class="panel-heading"><div><h2 class="section-title">Orang tua & siswa</h2><p class="section-subtitle">Akun, level belajar, dan progres paket.</p></div></div><div class="table-wrap"><table><thead><tr><th>Orang tua</th><th>Siswa</th><th>Level</th><th>Paket</th><th>Kontak</th><th>Aksi</th></tr></thead><tbody>${parents.map((item) => {
        const child = state.students.find((entry) => entry.parentId === item.id);
        return `<tr><td><span class="table-primary">${esc(item.name)}</span><span class="table-secondary">${esc(item.email)}</span></td><td>${esc(child?.name || item.childName || "-")}</td><td>${esc(child?.level || item.level || "-")}</td><td>${child ? `${child.remaining}/${child.total} pertemuan` : "Belum aktif"}</td><td>${esc(item.phone || "-")}</td><td><button class="table-action" data-action="edit-user" data-id="${esc(item.id)}">Ubah</button><button class="table-action danger-link" data-action="delete-user" data-id="${esc(item.id)}">Hapus</button></td></tr>`;
      }).join("") || `<tr><td colspan="6" class="empty-state">Belum ada akun orang tua.</td></tr>`}</tbody></table></div></section>`;
  }

  function renderReports() {
    const total = state.schedules.filter((item) => item.active).length;
    const booked = state.schedules.reduce((sum, item) => sum + Data.occupancy(state, item.id), 0);
    const attendanceRows = state.attendance.slice().sort((a, b) => b.date.localeCompare(a.date));
    const slotRows = state.schedules.filter((item) => item.active).sort((a, b) => a.dayIndex - b.dayIndex || a.sessionIndex - b.sessionIndex).map((item) => {
      const count = Data.occupancy(state, item.id);
      return `<tr><td>${esc(item.day)}</td><td class="mono">${esc(item.start)}–${esc(item.end)}</td><td>${esc(item.level)}</td><td>${esc(teacherName(item.teacherId))}</td><td>${count}/3</td><td>${count === 3 ? "Penuh" : `${3 - count} kursi`}</td></tr>`;
    }).join("");
    return `${pageHeading("Laporan rekapitulasi", "Ringkasan jadwal, okupansi kuota, dan kehadiran.", `<button class="button button-primary" data-action="print-report">▤ Cetak laporan</button>`)}
      <div class="print-only report-print-heading"><strong>ROBOFUN. · Laporan operasional</strong><span>Dicetak ${readableDate(new Date())}</span></div>
      <div class="bento-grid">${metricCard("Slot operasional", total, "▦", "30 slot / minggu", "green")}${metricCard("Kursi terisi", booked, "◎", `${Math.round(booked / (total * 3) * 100)}% okupansi`, "green")}${metricCard("Rekap absensi", attendanceRows.length, "✓", "Catatan tersimpan", "green")}${metricCard("Siswa terdaftar", state.students.length, "◉", "Seluruh level", "green")}</div>
      <section class="content-section surface panel"><div class="panel-heading"><div><h2 class="section-title">Rekap jadwal & kuota</h2><p class="section-subtitle">Okupansi per slot pada seluruh hari operasional.</p></div></div><div class="table-wrap"><table><thead><tr><th>Hari</th><th>Jam</th><th>Level</th><th>Teacher</th><th>Terisi</th><th>Status</th></tr></thead><tbody>${slotRows}</tbody></table></div></section>
      <section class="content-section surface panel"><div class="panel-heading"><div><h2 class="section-title">Rekap kehadiran</h2><p class="section-subtitle">${attendanceRows.length} status absensi tersimpan.</p></div></div><div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Siswa</th><th>Jadwal</th><th>Teacher</th><th>Status</th></tr></thead><tbody>${attendanceRows.map((entry) => { const child = student(entry.studentId); const slot = schedule(entry.scheduleId); return `<tr><td>${readableDate(entry.date)}</td><td>${esc(child?.name || "-")}</td><td>${esc(slot?.day || "-")} · ${esc(slot?.start || "")}</td><td>${esc(teacherName(entry.teacherId))}</td><td>${statusBadge(entry.status)}</td></tr>`; }).join("") || `<tr><td colspan="5" class="empty-state">Belum ada absensi yang tersimpan.</td></tr>`}</tbody></table></div></section>`;
  }

  function renderParentDashboard() {
    const child = parentStudent();
    if (!child) return `${pageHeading("Paket saya", "Akun belum memiliki data siswa.")}<div class="surface empty-state">Hubungi admin Robofun untuk melengkapi data siswa.</div>`;
    const confirmed = parentBookings().filter((item) => item.status === "confirmed");
    const next = confirmed.map((item) => ({ booking: item, slot: schedule(item.scheduleId) })).filter((item) => item.slot).sort((a, b) => a.slot.dayIndex - b.slot.dayIndex || a.slot.sessionIndex - b.slot.sessionIndex)[0];
    const trialUsed = child.trialUsed;
    return `${pageHeading("Paket saya", `Perjalanan belajar ${esc(child.name)} di Robofun.`, `<button class="button button-primary" data-action="route" data-route-target="booking">Cari jadwal kelas ↗</button>`)}
      <section class="package-hero"><div class="hero-copy"><div class="hero-kicker"><i></i> PAKET ${esc(child.packageStatus.toUpperCase())} · ${esc(child.level.toUpperCase())}</div><h2>${esc(child.name)}</h2><div class="hero-child">${next ? `Jadwal aktif berikutnya · ${esc(next.slot.day)}, ${esc(next.slot.start)} WIB` : "Belum ada jadwal terkonfirmasi"}</div><div class="hero-details"><div class="hero-detail"><span>Masa berlaku</span><strong>${esc(child.validUntil)} · paket 2 bulan</strong></div><div class="hero-detail"><span>Kesempatan trial</span><strong>${trialUsed ? "Sudah digunakan" : "Belum digunakan"}</strong></div><div class="hero-detail"><span>Level belajar</span><strong>${esc(child.level)}</strong></div></div></div>
        <div class="hero-side"><div class="progress-heading"><span>Sisa pertemuan paket</span><strong>${child.remaining}/${child.total}</strong></div><div class="progress-track"><div class="progress-fill" style="width:${Math.max(0, child.remaining / child.total * 100)}%"></div></div><p class="progress-caption">${child.total - child.remaining} pertemuan telah digunakan dari 4 sesi bulanan.</p><span class="bonus-label">✳ Bonus pertemuan minggu ke-5</span></div></section>
      <div class="parent-reminder banner"><span class="banner-symbol">i</span><span>Pembayaran paket dilakukan melalui transfer bank sebelum <strong>tanggal 10 setiap bulan</strong>. Siswa yang terlambat tidak mendapatkan tambahan waktu kelas.</span></div>
      <div class="dashboard-grid content-section"><section class="surface panel"><div class="panel-heading"><div><h2 class="section-title">Jadwal terkonfirmasi</h2><p class="section-subtitle">Jadwal reguler milik ${esc(child.name)}.</p></div><button class="text-link" data-action="route" data-route-target="history">Riwayat ↗</button></div>${confirmed.length ? `<div class="activity-list">${confirmed.slice(0, 5).map((item) => { const slot = schedule(item.scheduleId); return `<div class="activity-item"><span class="activity-marker">▦</span><span class="activity-copy"><strong>${esc(slot?.day || "-")} · ${esc(slot?.start || "")}–${esc(slot?.end || "")}</strong><small>${esc(slot?.level || "")} · ${esc(teacherName(slot?.teacherId))}</small></span><span class="status-badge status-confirmed">Aktif</span></div>`; }).join("")}</div>` : `<div class="empty-state">Belum ada jadwal yang dikonfirmasi.</div>`}</section>
        <section class="surface panel"><div class="panel-heading"><div><h2 class="section-title">Akses cepat</h2><p class="section-subtitle">Kelola kelas dan jadwal belajar.</p></div></div><div class="quick-actions"><button class="quick-action" data-action="route" data-route-target="booking"><span>▦</span><strong>Booking kelas</strong></button><button class="quick-action" data-action="route" data-route-target="my-reschedules"><span>⇄</span><strong>Ajukan reschedule</strong></button><button class="quick-action" data-action="route" data-route-target="history"><span>↗</span><strong>Riwayat pembayaran</strong></button><button class="quick-action" data-action="open-payment-reminder"><span>₨</span><strong>Info pembayaran</strong></button></div></section></div>`;
  }

  function renderParentSchedule() {
    const child = parentStudent();
    if (!child) return `${pageHeading("Jadwal & booking", "Data siswa belum tersedia.")}`;
    const activeSchedules = state.schedules.filter((item) => item.active && item.day === selectedDay && (selectedLevel === "all" || item.level === selectedLevel) && (selectedTeacher === "all" || item.teacherId === selectedTeacher)).sort((a, b) => a.sessionIndex - b.sessionIndex);
    const schedulesHTML = activeSchedules.length ? activeSchedules.map((item) => renderSessionCard(item, child)).join("") : `<div class="surface empty-state">Tidak ada sesi untuk filter ini.</div>`;
    return `${pageHeading("Jadwal & booking", `Pilih sesi ${esc(child.name)} · level ${esc(child.level)}.`, `<span class="status-badge status-confirmed">${esc(child.level)}</span>`)}
      <div class="schedule-toolbar"><div class="day-tabs" role="tablist" aria-label="Pilih hari">${Data.DAYS.map((day) => `<button class="day-tab ${day === selectedDay ? "is-active" : ""}" type="button" data-action="select-day" data-day="${day}">${day}</button>`).join("")}</div><div class="filters"><select class="filter-select" id="levelFilter"><option value="all">Semua level</option>${Data.LEVELS.map((level) => `<option ${selectedLevel === level ? "selected" : ""}>${level}</option>`).join("")}</select><select class="filter-select" id="teacherFilter"><option value="all">Semua teacher</option>${state.users.filter((item) => item.role === "teacher").map((item) => `<option value="${esc(item.id)}" ${selectedTeacher === item.id ? "selected" : ""}>${esc(item.name)}</option>`).join("")}</select></div></div>
      <div class="session-grid">${schedulesHTML}</div>
      <div class="content-section banner"><span class="banner-symbol">i</span><span><strong>Trial gratis satu kali</strong> untuk setiap calon siswa. Paket reguler terdiri dari 4 pertemuan per bulan, berlaku 2 bulan, dengan bonus pertemuan pada minggu ke-5.</span></div>`;
  }

  function renderSessionCard(item, child) {
    const count = Data.occupancy(state, item.id); const full = count >= item.capacity;
    const error = Data.validateBooking(state, child.id, item.id, "trial");
    const notBookable = Boolean(error) && !error.includes("trial") && !error.includes("Kesempatan") || full;
    return `<article class="session-card ${full ? "is-full" : ""}"><div class="session-time">${esc(item.start)}–${esc(item.end)} <small>WIB</small></div><div class="session-level">${esc(item.level)}</div><div class="session-teacher">Teacher · ${esc(teacherName(item.teacherId))}</div><div class="seat-status ${full ? "is-full" : ""}"><span class="seat-dots">${[0, 1, 2].map((index) => `<i class="seat-dot ${index < count ? "is-filled" : ""}"></i>`).join("")}</span><span>${full ? "Penuh" : `${count}/3 Terisi`}</span></div><div class="session-footer"><span class="session-code">${esc(item.id.toUpperCase())}</span><button class="session-select" data-action="open-booking-form" data-id="${esc(item.id)}" ${full || notBookable ? "disabled" : ""}>${full ? "Penuh" : notBookable ? "Tidak tersedia" : "Pilih sesi"}</button></div></article>`;
  }

  function renderParentHistory() {
    const items = parentBookings().slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const child = parentStudent();
    return `${pageHeading("Riwayat booking", "Pantau status booking dan bukti pembayaran akun Anda.")}
      <section class="surface panel"><div class="panel-heading"><div><h2 class="section-title">Pendaftaran ${esc(child?.name || "siswa")}</h2><p class="section-subtitle">Informasi ini hanya menampilkan data akun Anda.</p></div></div><div class="table-wrap"><table><thead><tr><th>Kode booking</th><th>Jadwal</th><th>Jenis</th><th>Pembayaran</th><th>Status</th><th></th></tr></thead><tbody>${items.map((item) => {
        const slot = schedule(item.scheduleId); const payment = state.payments.find((entry) => entry.id === item.paymentId);
        return `<tr><td><span class="table-primary mono">${esc(item.id.slice(-10).toUpperCase())}</span><span class="table-secondary">${readableDate(item.createdAt)}</span></td><td>${esc(slot?.day || "-")}<span class="table-secondary mono">${esc(slot?.start || "")}</span></td><td>${item.type === "trial" ? "Trial" : "Reguler 4x"}</td><td>${payment ? `<span class="table-primary">${currency(payment.amount)}</span><span class="table-secondary">${esc(payment.bank)} · ${esc(payment.proofName)}</span>` : item.type === "trial" ? "Gratis" : "-"}</td><td>${statusBadge(item.status)}</td><td>${payment ? `<button class="table-action" data-action="view-own-payment" data-id="${esc(payment.id)}">Lihat bukti ↗</button>` : ""}</td></tr>`;
      }).join("") || `<tr><td colspan="6" class="empty-state">Belum ada riwayat booking.</td></tr>`}</tbody></table></div></section>`;
  }

  function renderParentReschedules() {
    const ownIds = parentBookings().map((item) => item.id);
    const eligible = parentBookings().filter((item) => item.status === "confirmed");
    const requests = state.reschedules.filter((item) => ownIds.includes(item.bookingId)).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
    return `${pageHeading("Pengajuan reschedule", "Pindahkan jadwal aktif tanpa memotong jatah pertemuan.", eligible.length ? `<button class="button button-primary" data-action="add-reschedule">＋ Ajukan pindah jadwal</button>` : "")}
      <div class="banner"><span class="banner-symbol">i</span><span>Pengajuan dilakukan sebelum sesi berlangsung. Jadwal baru baru aktif setelah disetujui admin, dan kuota slot lama akan kembali tersedia.</span></div>
      <section class="content-section surface panel"><div class="panel-heading"><div><h2 class="section-title">Permintaan saya</h2><p class="section-subtitle">Status persetujuan jadwal pengganti.</p></div></div>${requests.length ? `<div class="reschedule-list">${requests.map((request) => renderRescheduleItem(request, false)).join("")}</div>` : `<div class="empty-state">Belum ada pengajuan reschedule.</div>`}</section>
      <section class="content-section surface panel"><div class="panel-heading"><div><h2 class="section-title">Booking aktif</h2><p class="section-subtitle">Pilih jadwal aktif saat membuat pengajuan.</p></div></div><div class="activity-list">${eligible.map((item) => { const slot = schedule(item.scheduleId); return `<div class="activity-item"><span class="activity-marker">⇄</span><span class="activity-copy"><strong>${esc(slot?.day || "-")} · ${esc(slot?.start || "")}</strong><small>${esc(slot?.level || "")} · ${esc(teacherName(slot?.teacherId))}</small></span><button class="table-action" data-action="start-reschedule" data-id="${esc(item.id)}">Pindahkan ↗</button></div>`; }).join("") || `<div class="empty-state">Tidak ada booking aktif yang bisa dipindahkan.</div>`}</div></section>`;
  }

  function teacherSchedules() {
    return state.schedules.filter((item) => item.active && item.teacherId === currentUser.id).sort((a, b) => a.dayIndex - b.dayIndex || a.sessionIndex - b.sessionIndex);
  }
  function bookingsForSchedule(scheduleId) {
    return state.bookings.filter((item) => item.scheduleId === scheduleId && item.status === "confirmed");
  }
  function todayDay() {
    const day = new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(new Date());
    return Data.DAYS.includes(day) ? day : "Senin";
  }
  function attendanceDate() { return new Date().toISOString().slice(0, 10); }
  function attendanceFor(bookingId, date) { return state.attendance.find((item) => item.bookingId === bookingId && item.date === date); }

  function renderTeacherDashboard() {
    const allSchedules = teacherSchedules();
    const todaySchedules = allSchedules.filter((item) => item.day === todayDay());
    const allBookings = allSchedules.flatMap((item) => bookingsForSchedule(item.id));
    const unmarked = todaySchedules.flatMap((item) => bookingsForSchedule(item.id)).filter((item) => !attendanceFor(item.id, attendanceDate())).length;
    return `${pageHeading("Dashboard mengajar", `Selamat mengajar, ${esc(currentUser.name)}. Berikut ringkasan sesi Anda.`)}
      <div class="bento-grid">${metricCard("Sesi hari ini", todaySchedules.length, "▦", todayDay(), "green")}${metricCard("Murid diampu", new Set(allBookings.map((item) => item.studentId)).size, "◎", currentUser.level, "green")}${metricCard("Belum diabsen", unmarked, "◷", "Sesi hari ini", unmarked ? "amber" : "green")}${metricCard("Level mengajar", currentUser.level, "✳", "Teacher aktif", "green")}</div>
      <section class="content-section surface panel"><div class="panel-heading"><div><h2 class="section-title">Sesi hari ini · ${todayDay()}</h2><p class="section-subtitle">Daftar murid pada sesi yang menjadi tanggung jawab Anda.</p></div><button class="button button-secondary" data-action="route" data-route-target="attendance">Buka absensi</button></div>${todaySchedules.length ? `<div class="teacher-session-list">${todaySchedules.map((item) => renderTeacherSession(item, true)).join("")}</div>` : `<div class="empty-state">Tidak ada sesi terjadwal hari ini.</div>`}</section>`;
  }

  function renderTeacherSchedule() {
    const list = teacherSchedules();
    return `${pageHeading("Jadwal mengajar saya", `Sesi level ${esc(currentUser.level)} yang ditangani ${esc(currentUser.name)}.`)}
      <div class="teacher-session-list">${list.map((item) => renderTeacherSession(item, false)).join("") || `<div class="surface empty-state">Belum ada sesi aktif.</div>`}</div>`;
  }

  function renderTeacherSession(item, includeAttendance) {
    const students = bookingsForSchedule(item.id);
    const attendanceLabel = students.filter((entry) => attendanceFor(entry.id, attendanceDate())).length;
    return `<article class="surface teacher-session"><div class="teacher-session-top"><div><div class="teacher-session-time">${esc(item.start)}–${esc(item.end)} WIB</div><div class="teacher-session-day">${esc(item.day)} · Sesi ${item.sessionIndex + 1}</div></div><span class="status-badge ${attendanceLabel === students.length && students.length ? "status-confirmed" : "status-pending"}">${attendanceLabel}/${students.length} absen</span></div><h3>${esc(item.level)}</h3><div class="teacher-session-meta">${students.length}/3 murid terdaftar</div><div class="student-list">${students.map((entry) => { const child = student(entry.studentId); const record = attendanceFor(entry.id, attendanceDate()); return `<div class="student-row"><span class="student-avatar">${esc(child?.name.charAt(0) || "?")}</span><span class="student-row-copy"><strong>${esc(child?.name || "Siswa")}</strong><small>${esc(child?.level || "")} · sisa ${child?.remaining ?? 0} pertemuan</small></span>${record ? statusBadge(record.status) : `<span class="table-secondary">Belum absen</span>`}</div>`; }).join("") || `<div class="empty-state">Belum ada booking terkonfirmasi.</div>`}</div>${includeAttendance ? `<div class="session-footer"><span class="session-code">${esc(item.id.toUpperCase())}</span><button class="session-select" data-action="route" data-route-target="attendance">Isi absensi →</button></div>` : ""}</article>`;
  }

  function renderAttendance() {
    const list = teacherSchedules();
    const date = attendanceDate();
    return `${pageHeading("Absensi sesi", `Tandai kehadiran murid · ${readableDate(new Date())}.`)}
      <div class="banner"><span class="banner-symbol">i</span><span>Status <strong>Hadir</strong> mengurangi satu sisa pertemuan siswa. Simpan hanya setelah sesi selesai.</span></div>
      <section class="content-section"><div class="teacher-session-list">${list.map((item) => {
        const students = bookingsForSchedule(item.id);
        const rows = students.map((entry) => {
          const child = student(entry.studentId); const record = attendanceFor(entry.id, date);
          return `<div class="attendance-row"><div class="student-row"><span class="student-avatar">${esc(child?.name.charAt(0) || "?")}</span><span class="student-row-copy"><strong>${esc(child?.name || "Siswa")}</strong><small>Sisa ${child?.remaining ?? 0}/${child?.total ?? 0} pertemuan</small></span></div><div class="attendance-controls"><select class="filter-select attendance-select" data-booking-id="${esc(entry.id)}"><option value="">Pilih status</option>${["Hadir", "Izin", "Alpha"].map((status) => `<option ${record?.status === status ? "selected" : ""}>${status}</option>`).join("")}</select><button class="button button-secondary attendance-save" data-action="save-attendance" data-id="${esc(entry.id)}">Simpan</button></div></div>`;
        }).join("");
        return `<article class="surface attendance-session"><div class="attendance-session-heading"><div><span class="session-time">${esc(item.start)}–${esc(item.end)} WIB</span><h2>${esc(item.day)} · ${esc(item.level)}</h2></div><span class="status-badge status-izin">${students.length}/3 murid</span></div>${rows || `<div class="empty-state">Belum ada murid terdaftar di sesi ini.</div>`}</article>`;
      }).join("")}</div></section>`;
  }

  function openDrawer(title, subtitle, body, footer, onReady) {
    elements.drawer.innerHTML = `<div class="drawer-header"><div><h2>${esc(title)}</h2><p>${esc(subtitle)}</p></div><button class="drawer-close" type="button" data-action="close-drawer" aria-label="Tutup">×</button></div><div class="drawer-body">${body}</div>${footer ? `<div class="drawer-footer">${footer}</div>` : ""}`;
    elements.drawer.classList.add("is-open");
    elements.drawer.setAttribute("aria-hidden", "false");
    elements.drawerBackdrop.classList.add("is-open");
    if (onReady) onReady();
  }

  function closeDrawer() {
    elements.drawer.classList.remove("is-open");
    elements.drawer.setAttribute("aria-hidden", "true");
    elements.drawerBackdrop.classList.remove("is-open");
  }

  function showToast(title, message, isError) {
    const toast = document.createElement("div");
    toast.className = `toast ${isError ? "is-error" : ""}`;
    toast.innerHTML = `<span class="toast-mark">${isError ? "!" : "✓"}</span><span class="toast-copy"><strong>${esc(title)}</strong><small>${esc(message)}</small></span>`;
    elements.toastRegion.appendChild(toast);
    window.setTimeout(() => { toast.style.opacity = "0"; toast.style.transform = "translateY(6px)"; window.setTimeout(() => toast.remove(), 220); }, 3600);
  }

  function openConfirm(title, message, confirmLabel, action, danger) {
    pendingAction = action;
    elements.modalLayer.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><span class="modal-icon">${danger ? "!" : "↗"}</span><h2 id="modalTitle">${esc(title)}</h2><p>${esc(message)}</p><div class="modal-actions"><button class="button button-secondary" data-action="cancel-confirm">Batal</button><button class="button ${danger ? "button-danger" : "button-primary"}" data-action="confirm-action">${esc(confirmLabel)}</button></div></div>`;
    elements.modalLayer.classList.add("is-open");
    elements.modalLayer.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    elements.modalLayer.classList.remove("is-open");
    elements.modalLayer.setAttribute("aria-hidden", "true");
    pendingAction = null;
  }

  function openBookingDrawer(scheduleId) {
    const slot = schedule(scheduleId); const child = parentStudent();
    if (!slot || !child) return;
    if (Data.remainingSeats(state, slot) < 1) return showToast("Kelas penuh", "Pilih sesi lain yang masih tersedia.", true);
    const trialError = Data.validateBooking(state, child.id, slot.id, "trial");
    const trialAllowed = !trialError;
    const body = `<div class="detail-list"><div><dt>Jadwal</dt><dd>${esc(slot.day)} · ${esc(slot.start)}–${esc(slot.end)} WIB</dd></div><div><dt>Level</dt><dd>${esc(slot.level)}</dd></div><div><dt>Teacher</dt><dd>${esc(teacherName(slot.teacherId))}</dd></div><div><dt>Kuota tersisa</dt><dd>${Data.remainingSeats(state, slot)}/3 kursi</dd></div></div>
      <form id="bookingForm" class="drawer-form"><input type="hidden" name="scheduleId" value="${esc(slot.id)}"><div class="form-group"><label for="bookingType">Jenis kelas</label><select class="form-control" id="bookingType" name="type"><option value="trial" ${trialAllowed ? "" : "disabled"}>Kelas Trial · Gratis ${trialAllowed ? "" : "(sudah digunakan)"}</option><option value="regular">Paket Reguler · 4 pertemuan</option></select><small class="form-hint">Trial maksimal satu kali per calon siswa. Paket reguler berlaku 2 bulan, bonus pertemuan minggu ke-5.</small></div>
      <div id="paymentFields" class="is-hidden"><div class="form-grid"><div class="form-group"><label for="transferSender">Nama pengirim</label><input class="form-control" id="transferSender" name="sender" placeholder="Nama pada rekening"></div><div class="form-group"><label for="transferBank">Nama bank</label><select class="form-control" id="transferBank" name="bank"><option value="">Pilih bank</option><option>BCA</option><option>Mandiri</option><option>BNI</option><option>BRI</option><option>Bank lainnya</option></select></div><div class="form-group"><label for="transferAmount">Nominal transfer</label><input class="form-control" id="transferAmount" name="amount" type="number" min="1" value="450000"></div><div class="form-group"><label for="transferDate">Tanggal transfer</label><input class="form-control" id="transferDate" name="transferDate" type="date" value="${attendanceDate()}"></div></div><div class="form-group"><label>Bukti transfer</label><label class="upload-box" for="proofFile"><input id="proofFile" name="proof" type="file" accept="image/png,image/jpeg,image/webp"><span class="upload-content"><span>＋</span><strong>Pilih gambar bukti transfer</strong><small>PNG, JPG, atau WEBP · maks. 3 MB</small></span></label><div id="proofPreviewContainer"></div></div><div class="banner"><span class="banner-symbol">i</span><span>Transfer dilakukan sebelum tanggal 10 setiap bulan. Pendaftaran reguler menunggu verifikasi admin.</span></div></div></form>`;
    openDrawer("Booking kelas", `Daftarkan ${child.name} ke sesi pilihan.`, body, `<button class="button button-secondary" data-action="close-drawer">Batal</button><button class="button button-primary" data-action="submit-booking">Kirim pendaftaran</button>`, () => {
      const type = document.getElementById("bookingType");
      const paymentFields = document.getElementById("paymentFields");
      type.addEventListener("change", () => paymentFields.classList.toggle("is-hidden", type.value !== "regular"));
    });
  }

  function openBookingReview(bookingId) {
    const item = booking(bookingId); if (!item) return;
    const child = student(item.studentId); const slot = schedule(item.scheduleId); const payment = state.payments.find((entry) => entry.id === item.paymentId);
    const body = `<dl class="detail-list"><div><dt>Siswa</dt><dd>${esc(child?.name || "-")}</dd></div><div><dt>Jenis kelas</dt><dd>${item.type === "trial" ? "Trial gratis" : "Paket reguler · 4x"}</dd></div><div><dt>Jadwal</dt><dd>${esc(slot?.day || "-")} · ${esc(slot?.start || "")}–${esc(slot?.end || "")} WIB</dd></div><div><dt>Teacher</dt><dd>${esc(teacherName(slot?.teacherId))}</dd></div><div><dt>Kode booking</dt><dd class="mono">${esc(item.id.toUpperCase())}</dd></div></dl>
      ${payment ? `<div class="drawer-subheading"><strong>Bukti transfer</strong><span>${statusBadge(payment.status)}</span></div><dl class="detail-list"><div><dt>Pengirim</dt><dd>${esc(payment.sender)}</dd></div><div><dt>Bank</dt><dd>${esc(payment.bank)}</dd></div><div><dt>Nominal</dt><dd>${currency(payment.amount)}</dd></div><div><dt>Tanggal</dt><dd>${readableDate(payment.transferDate)}</dd></div><div><dt>Nama file</dt><dd>${esc(payment.proofName)}</dd></div></dl><img class="proof-preview" src="${esc(payment.proofData)}" alt="Preview bukti transfer ${esc(payment.proofName)}">` : `<div class="banner drawer-banner"><span class="banner-symbol">i</span><span>Pendaftaran trial tidak memerlukan pembayaran. Verifikasi tetap diperlukan sebelum jadwal aktif.</span></div>`}`;
    const footer = item.status === "pending" ? `<button class="button button-danger" data-action="decide-booking" data-id="${esc(item.id)}" data-decision="rejected">Tolak</button><button class="button button-primary" data-action="decide-booking" data-id="${esc(item.id)}" data-decision="confirmed">Setujui booking</button>` : `<button class="button button-secondary" data-action="close-drawer">Tutup</button>`;
    openDrawer("Detail pendaftaran", "Periksa informasi booking dan bukti pembayaran.", body, footer);
  }

  function openOwnPayment(paymentId) {
    const payment = state.payments.find((item) => item.id === paymentId);
    const child = payment && student(payment.studentId);
    if (!payment || !child || child.parentId !== currentUser.id) return showToast("Akses tidak tersedia", "Bukti ini bukan milik akun Anda.", true);
    const body = `<dl class="detail-list"><div><dt>Pengirim</dt><dd>${esc(payment.sender)}</dd></div><div><dt>Bank</dt><dd>${esc(payment.bank)}</dd></div><div><dt>Nominal</dt><dd>${currency(payment.amount)}</dd></div><div><dt>Tanggal transfer</dt><dd>${readableDate(payment.transferDate)}</dd></div><div><dt>Status</dt><dd>${statusBadge(payment.status)}</dd></div></dl><img class="proof-preview" src="${esc(payment.proofData)}" alt="Preview bukti transfer ${esc(payment.proofName)}">`;
    openDrawer("Bukti pembayaran", `Pembayaran ${child.name}.`, body, `<button class="button button-secondary" data-action="close-drawer">Tutup</button>`);
  }

  function openRescheduleReview(requestId) {
    const request = state.reschedules.find((item) => item.id === requestId); if (!request) return;
    const item = booking(request.bookingId); const child = student(item?.studentId); const from = schedule(request.fromScheduleId); const to = schedule(request.toScheduleId);
    const body = `<div class="drawer-subheading"><strong>${esc(child?.name || "Siswa")}</strong>${statusBadge(request.status)}</div><div class="comparison"><div class="comparison-slot"><small>JADWAL SAAT INI</small><strong>${esc(from?.day || "-")}<br>${esc(from?.start || "")}–${esc(from?.end || "")} WIB<br>${esc(from?.level || "")}</strong></div><span class="comparison-arrow">→</span><div class="comparison-slot new"><small>JADWAL PENGGANTI</small><strong>${esc(to?.day || "-")}<br>${esc(to?.start || "")}–${esc(to?.end || "")} WIB<br>${esc(to?.level || "")}</strong></div></div><dl class="detail-list"><div><dt>Teacher tujuan</dt><dd>${esc(teacherName(to?.teacherId))}</dd></div><div><dt>Kuota setelah pindah</dt><dd>${to ? `${Data.remainingSeats(state, to)}/3 kursi` : "-"}</dd></div><div><dt>Diajukan</dt><dd>${readableDate(request.requestedAt)}</dd></div></dl><div class="form-group"><label>Catatan orang tua</label><p class="drawer-note">${esc(request.note || "Tidak ada catatan.")}</p></div><div class="banner"><span class="banner-symbol">i</span><span>Setujui hanya bila kuota masih tersedia. Sisa pertemuan siswa tidak berubah.</span></div>`;
    const footer = request.status === "pending" ? `<button class="button button-danger" data-action="decide-reschedule" data-id="${esc(request.id)}" data-decision="reject">Tolak</button><button class="button button-primary" data-action="decide-reschedule" data-id="${esc(request.id)}" data-decision="approve">Setujui pindah</button>` : `<button class="button button-secondary" data-action="close-drawer">Tutup</button>`;
    openDrawer("Review reschedule", "Bandingkan jadwal sebelum memberi keputusan.", body, footer);
  }

  function openParentReschedule(bookingId) {
    const item = booking(bookingId); const oldSlot = item && schedule(item.scheduleId); const child = item && student(item.studentId);
    if (!item || !oldSlot || !child) return;
    const destinations = state.schedules.filter((slot) => slot.active && slot.level === child.level && slot.id !== oldSlot.id && Data.remainingSeats(state, slot) > 0).sort((a, b) => a.dayIndex - b.dayIndex || a.sessionIndex - b.sessionIndex);
    const body = `<div class="comparison"><div class="comparison-slot"><small>JADWAL SAAT INI</small><strong>${esc(oldSlot.day)}<br>${esc(oldSlot.start)}–${esc(oldSlot.end)} WIB<br>${esc(oldSlot.level)}</strong></div><span class="comparison-arrow">→</span><div class="comparison-slot new"><small>PILIHAN BARU</small><strong id="reschedulePreview">Pilih sesi di bawah</strong></div></div><form id="rescheduleForm"><input type="hidden" name="bookingId" value="${esc(item.id)}"><div class="form-group"><label for="rescheduleSlot">Jadwal pengganti</label><select class="form-control" id="rescheduleSlot" name="toScheduleId" required><option value="">Pilih sesi tersedia</option>${destinations.map((slot) => `<option value="${esc(slot.id)}">${esc(slot.day)} · ${esc(slot.start)}–${esc(slot.end)} · ${esc(teacherName(slot.teacherId))} · ${Data.remainingSeats(state, slot)}/3 kursi</option>`).join("")}</select></div><div class="form-group"><label for="rescheduleNote">Catatan (opsional)</label><textarea class="form-control" id="rescheduleNote" name="note" placeholder="Ceritakan alasan pindah jadwal"></textarea></div></form><div class="banner"><span class="banner-symbol">i</span><span>Pengajuan harus dikirim sebelum sesi berjalan. Jatah pertemuan tidak akan dipotong.</span></div>`;
    openDrawer("Ajukan reschedule", `Pilih sesi lain untuk ${child.name}.`, body, `<button class="button button-secondary" data-action="close-drawer">Batal</button><button class="button button-primary" data-action="submit-reschedule">Kirim pengajuan</button>`, () => {
      document.getElementById("rescheduleSlot").addEventListener("change", (event) => {
        const slot = schedule(event.target.value);
        document.getElementById("reschedulePreview").innerHTML = slot ? `${esc(slot.day)}<br>${esc(slot.start)}–${esc(slot.end)} WIB<br>${esc(teacherName(slot.teacherId))}` : "Pilih sesi di bawah";
      });
    });
  }

  function openScheduleForm(scheduleId) {
    const existing = scheduleId ? schedule(scheduleId) : null;
    const teachers = state.users.filter((item) => item.role === "teacher" && item.active);
    const dayOptions = Data.DAYS.map((day) => `<option ${existing?.day === day ? "selected" : ""}>${day}</option>`).join("");
    const sessionOptions = Data.SESSION_TIMES.map((time, index) => `<option value="${index}" ${existing?.sessionIndex === index ? "selected" : ""}>${time.start}–${time.end} WIB</option>`).join("");
    const teacherOptions = teachers.map((item) => `<option value="${esc(item.id)}" data-level="${esc(item.level)}" ${existing?.teacherId === item.id ? "selected" : ""}>${esc(item.name)} · ${esc(item.level)}</option>`).join("");
    const body = `<form id="scheduleForm"><input type="hidden" name="id" value="${esc(existing?.id || "")}"><div class="form-group"><label for="scheduleDay">Hari</label><select class="form-control" id="scheduleDay" name="day">${dayOptions}</select></div><div class="form-group"><label for="scheduleSession">Sesi</label><select class="form-control" id="scheduleSession" name="sessionIndex">${sessionOptions}</select></div><div class="form-group"><label for="scheduleLevel">Level</label><select class="form-control" id="scheduleLevel" name="level">${Data.LEVELS.map((level) => `<option ${existing?.level === level ? "selected" : ""}>${level}</option>`).join("")}</select></div><div class="form-group"><label for="scheduleTeacher">Teacher penanggung jawab</label><select class="form-control" id="scheduleTeacher" name="teacherId">${teacherOptions}</select></div><div class="banner"><span class="banner-symbol">i</span><span>Kapasitas setiap jadwal ditetapkan maksimal tiga murid.</span></div></form>`;
    openDrawer(existing ? "Ubah jadwal" : "Tambah sesi", "Atur jadwal operasional kelas Robofun.", body, `<button class="button button-secondary" data-action="close-drawer">Batal</button><button class="button button-primary" data-action="save-schedule">Simpan jadwal</button>`, () => {
      const levelControl = document.getElementById("scheduleLevel"); const teacherControl = document.getElementById("scheduleTeacher");
      levelControl.addEventListener("change", () => {
        const options = [...teacherControl.options];
        const valid = options.find((option) => option.dataset.level === levelControl.value);
        if (valid) teacherControl.value = valid.value;
        options.forEach((option) => { option.hidden = option.dataset.level !== levelControl.value; });
      });
      levelControl.dispatchEvent(new Event("change"));
    });
  }

  function openUserForm(userId) {
    const existing = userId ? person(userId) : null;
    const child = existing && state.students.find((item) => item.parentId === existing.id);
    const isTeacher = existing?.role === "teacher";
    const body = isTeacher ? `<form id="userForm"><input type="hidden" name="id" value="${esc(existing.id)}"><input type="hidden" name="role" value="teacher"><div class="form-group"><label for="userName">Nama teacher</label><input class="form-control" id="userName" name="name" value="${esc(existing.name)}" required></div><div class="form-group"><label for="userEmail">Email</label><input class="form-control" id="userEmail" name="email" type="email" value="${esc(existing.email)}" required></div><div class="form-group"><label for="userPhone">Nomor telepon</label><input class="form-control" id="userPhone" name="phone" value="${esc(existing.phone)}"></div><div class="form-group"><label>Level khusus</label><input class="form-control" value="${esc(existing.level)}" disabled></div><div class="banner"><span class="banner-symbol">i</span><span>Level teacher dipertahankan agar struktur dua teacher per level tetap utuh.</span></div></form>` : `<form id="userForm"><input type="hidden" name="id" value="${esc(existing?.id || "")}"><input type="hidden" name="role" value="parent"><div class="form-group"><label for="userName">Nama orang tua</label><input class="form-control" id="userName" name="name" value="${esc(existing?.name || "")}" required></div><div class="form-group"><label for="userEmail">Email</label><input class="form-control" id="userEmail" name="email" type="email" value="${esc(existing?.email || "")}" required></div><div class="form-group"><label for="userPhone">Nomor telepon</label><input class="form-control" id="userPhone" name="phone" value="${esc(existing?.phone || "")}" required></div><hr class="drawer-divider"><div class="form-group"><label for="childName">Nama siswa</label><input class="form-control" id="childName" name="childName" value="${esc(child?.name || existing?.childName || "")}" required></div><div class="form-group"><label for="childLevel">Level belajar</label><select class="form-control" id="childLevel" name="level">${Data.LEVELS.map((level) => `<option ${(child?.level || existing?.level || Data.LEVELS[0]) === level ? "selected" : ""}>${level}</option>`).join("")}</select></div></form>`;
    openDrawer(existing ? `Ubah ${isTeacher ? "teacher" : "data akun"}` : "Tambah orang tua & siswa", "Lengkapi data akun dan informasi belajar.", body, `<button class="button button-secondary" data-action="close-drawer">Batal</button><button class="button button-primary" data-action="save-user">Simpan data</button>`);
  }

  function openAddUserForm() { openUserForm(null); }

  function openTeacherReplacementForm() {
    const teachers = state.users.filter((item) => item.role === "teacher");
    const body = `<form id="teacherReplacementForm"><div class="form-group"><label for="replacementLevel">Level khusus</label><select class="form-control" id="replacementLevel" name="level">${Data.LEVELS.map((level) => `<option>${level}</option>`).join("")}</select></div><div class="form-group"><label for="replacementId">Teacher yang digantikan</label><select class="form-control" id="replacementId" name="replaceId">${teachers.map((item) => `<option value="${esc(item.id)}" data-level="${esc(item.level)}">${esc(item.name)} · ${esc(item.level)}</option>`).join("")}</select></div><div class="form-group"><label for="replacementName">Nama teacher baru</label><input class="form-control" id="replacementName" name="name" placeholder="Nama lengkap" required></div><div class="form-group"><label for="replacementEmail">Alamat email</label><input class="form-control" id="replacementEmail" name="email" type="email" placeholder="teacher@robofun.id" required></div><div class="form-group"><label for="replacementPhone">Nomor telepon</label><input class="form-control" id="replacementPhone" name="phone" placeholder="08xx xxxx xxxx"></div><div class="banner"><span class="banner-symbol">i</span><span>Teacher baru mengambil alih jadwal teacher terpilih. Jumlah roster tetap dua teacher untuk level ini.</span></div></form>`;
    openDrawer("Tambah / ganti teacher", "Perbarui roster tanpa mengubah struktur level.", body, `<button class="button button-secondary" data-action="close-drawer">Batal</button><button class="button button-primary" data-action="save-teacher-replacement">Simpan roster</button>`, () => {
      const levelControl = document.getElementById("replacementLevel"); const teacherControl = document.getElementById("replacementId");
      levelControl.addEventListener("change", () => {
        const options = [...teacherControl.options];
        const valid = options.find((option) => option.dataset.level === levelControl.value);
        if (valid) teacherControl.value = valid.value;
        options.forEach((option) => { option.hidden = option.dataset.level !== levelControl.value; });
      });
      levelControl.dispatchEvent(new Event("change"));
    });
  }

  function saveTeacherReplacement() {
    const form = document.getElementById("teacherReplacementForm"); if (!form) return;
    const fields = new FormData(form); const previous = person(fields.get("replaceId"));
    const email = fields.get("email").trim().toLowerCase();
    if (!previous || previous.level !== fields.get("level")) return showToast("Roster berubah", "Pilih teacher lama pada level yang sama.", true);
    if (state.users.some((item) => item.email.toLowerCase() === email && item.id !== previous.id)) return showToast("Email sudah terdaftar", "Gunakan alamat email yang berbeda.", true);
    const replacement = { id: Data.makeId("teacher"), role: "teacher", name: fields.get("name").trim(), email, phone: fields.get("phone").trim(), level: previous.level, active: true };
    previous.active = false;
    state.users.push(replacement);
    state.schedules.forEach((item) => { if (item.teacherId === previous.id) item.teacherId = replacement.id; });
    Data.saveState(state); closeDrawer(); render(); showToast("Roster teacher diperbarui", `${previous.name} digantikan tanpa mengubah jumlah teacher per level.`);
  }

  function submitBooking() {
    const form = document.getElementById("bookingForm"); if (!form) return;
    const fields = new FormData(form); const type = fields.get("type");
    try {
      if (type === "regular") {
        if (!fields.get("sender") || !fields.get("bank") || !fields.get("amount") || !fields.get("transferDate") || !form.dataset.proofData) throw new Error("Lengkapi data transfer dan unggah gambar bukti pembayaran.");
      }
      const proofData = form.dataset.proofData || "";
      Data.createBooking(state, { studentId: parentStudent().id, scheduleId: fields.get("scheduleId"), type, sender: fields.get("sender"), bank: fields.get("bank"), amount: fields.get("amount"), transferDate: fields.get("transferDate"), proofName: form.dataset.proofName, proofData });
      state = Data.loadState(); closeDrawer(); render(); showToast("Pendaftaran terkirim", type === "trial" ? "Admin akan mengonfirmasi jadwal trial Anda." : "Booking menunggu verifikasi pembayaran oleh admin.");
    } catch (error) { showToast("Pendaftaran belum terkirim", error.message, true); }
  }

  function submitReschedule() {
    const form = document.getElementById("rescheduleForm"); if (!form) return;
    const fields = new FormData(form);
    if (!fields.get("toScheduleId")) return showToast("Jadwal belum dipilih", "Pilih jadwal pengganti yang masih tersedia.", true);
    try {
      Data.createReschedule(state, fields.get("bookingId"), fields.get("toScheduleId"), fields.get("note"));
      state = Data.loadState(); closeDrawer(); render(); showToast("Pengajuan terkirim", "Admin akan meninjau jadwal pengganti Anda.");
    } catch (error) { showToast("Pengajuan gagal", error.message, true); }
  }

  function saveSchedule() {
    const form = document.getElementById("scheduleForm"); if (!form) return;
    const fields = new FormData(form); const id = fields.get("id"); const teacher = person(fields.get("teacherId"));
    if (!teacher || teacher.level !== fields.get("level")) return showToast("Teacher tidak sesuai", "Pilih teacher dengan level yang sama.", true);
    const sameSlot = state.schedules.find((item) => item.id !== id && item.active && item.day === fields.get("day") && item.sessionIndex === Number(fields.get("sessionIndex")) && item.teacherId === teacher.id);
    if (sameSlot) return showToast("Jadwal duplikat", "Teacher ini sudah memiliki sesi pada hari dan jam tersebut.", true);
    const time = Data.SESSION_TIMES[Number(fields.get("sessionIndex"))];
    if (id) {
      const item = schedule(id);
      if (!item) return;
      if (state.bookings.some((entry) => entry.scheduleId === id && ["pending", "confirmed"].includes(entry.status)) && (item.day !== fields.get("day") || item.sessionIndex !== Number(fields.get("sessionIndex")) || item.level !== fields.get("level"))) {
        return showToast("Jadwal tidak dapat dipindah", "Sesi dengan booking aktif tidak dapat mengubah hari, waktu, atau level.", true);
      }
      Object.assign(item, { day: fields.get("day"), dayIndex: Data.DAYS.indexOf(fields.get("day")), sessionIndex: Number(fields.get("sessionIndex")), start: time.start, end: time.end, level: fields.get("level"), teacherId: teacher.id });
    } else {
      state.schedules.push({ id: Data.makeId("slot"), day: fields.get("day"), dayIndex: Data.DAYS.indexOf(fields.get("day")), sessionIndex: Number(fields.get("sessionIndex")), start: time.start, end: time.end, level: fields.get("level"), teacherId: teacher.id, capacity: 3, active: true });
    }
    Data.saveState(state); closeDrawer(); render(); showToast("Jadwal tersimpan", "Perubahan jadwal berhasil disimpan.");
  }

  function saveUser() {
    const form = document.getElementById("userForm"); if (!form) return;
    const fields = new FormData(form); const id = fields.get("id"); const role = fields.get("role");
    if (role === "teacher") {
      const item = person(id); if (!item) return;
      Object.assign(item, { name: fields.get("name").trim(), email: fields.get("email").trim(), phone: fields.get("phone").trim() });
      Data.saveState(state); closeDrawer(); render(); showToast("Data teacher diperbarui", "Perubahan akun berhasil disimpan."); return;
    }
    const email = fields.get("email").trim().toLowerCase();
    if (state.users.some((item) => item.email.toLowerCase() === email && item.id !== id)) return showToast("Email sudah terdaftar", "Gunakan alamat email yang berbeda.", true);
    let parent = id ? person(id) : null;
    if (!parent) {
      parent = { id: Data.makeId("parent"), role: "parent", active: true };
      state.users.push(parent);
      state.students.push({ id: Data.makeId("student"), parentId: parent.id, remaining: 4, total: 4, validUntil: "28 Feb 2027", packageStatus: "Aktif", trialUsed: false });
    }
    Object.assign(parent, { name: fields.get("name").trim(), email, phone: fields.get("phone").trim(), childName: fields.get("childName").trim(), level: fields.get("level") });
    const child = state.students.find((item) => item.parentId === parent.id);
    if (child) Object.assign(child, { name: fields.get("childName").trim(), level: fields.get("level") });
    Data.saveState(state); closeDrawer(); render(); showToast(id ? "Data akun diperbarui" : "Akun orang tua dibuat", "Perubahan berhasil disimpan.");
  }

  function saveAttendance(bookingId) {
    const select = document.querySelector(`.attendance-select[data-booking-id="${CSS.escape(bookingId)}"]`);
    if (!select || !select.value) return showToast("Status belum dipilih", "Pilih Hadir, Izin, atau Alpha.", true);
    try {
      Data.recordAttendance(state, bookingId, attendanceDate(), select.value, currentUser.id);
      state = Data.loadState(); render(); showToast("Absensi tersimpan", select.value === "Hadir" ? "Sisa pertemuan siswa telah diperbarui." : `Status ${select.value} tersimpan.`);
    } catch (error) { showToast("Absensi gagal disimpan", error.message, true); }
  }

  function handleAction(button) {
    const action = button.dataset.action;
    if (action === "route") navigate(button.dataset.routeTarget);
    if (action === "close-drawer") closeDrawer();
    if (action === "add-schedule") openScheduleForm(null);
    if (action === "edit-schedule") openScheduleForm(button.dataset.id);
    if (action === "delete-schedule") {
      const item = schedule(button.dataset.id);
      if (state.bookings.some((entry) => entry.scheduleId === item?.id && ["pending", "confirmed"].includes(entry.status))) return showToast("Jadwal masih digunakan", "Selesaikan booking aktif sebelum menghapus sesi.", true);
      openConfirm("Hapus sesi jadwal?", `Sesi ${item?.day} ${item?.start} akan dihapus dari kalender.`, "Hapus sesi", () => { state.schedules = state.schedules.filter((entry) => entry.id !== item.id); Data.saveState(state); render(); showToast("Sesi dihapus", "Jadwal berhasil dihapus."); }, true);
    }
    if (action === "save-schedule") saveSchedule();
    if (action === "open-booking") openBookingReview(button.dataset.id);
    if (action === "open-booking-form") openBookingDrawer(button.dataset.id);
    if (action === "view-own-payment") openOwnPayment(button.dataset.id);
    if (action === "submit-booking") submitBooking();
    if (action === "decide-booking") {
      const id = button.dataset.id; const decision = button.dataset.decision;
      openConfirm(decision === "confirmed" ? "Setujui booking?" : "Tolak booking?", decision === "confirmed" ? "Booking akan dikonfirmasi dan kursi tetap teralokasi." : "Booking ditolak dan kuota sesi akan tersedia kembali.", decision === "confirmed" ? "Setujui" : "Tolak booking", () => {
        Data.setBookingStatus(state, id, decision); state = Data.loadState(); closeDrawer(); render(); showToast(decision === "confirmed" ? "Booking dikonfirmasi" : "Booking ditolak", "Status pendaftaran berhasil diperbarui.");
      }, decision !== "confirmed");
    }
    if (action === "open-reschedule") openRescheduleReview(button.dataset.id);
    if (action === "decide-reschedule") {
      const id = button.dataset.id; const approve = button.dataset.decision === "approve";
      openConfirm(approve ? "Setujui reschedule?" : "Tolak pengajuan?", approve ? "Booking akan pindah ke slot baru. Kuota lama otomatis kembali tersedia." : "Pengajuan ditolak dan jadwal lama tetap aktif.", approve ? "Setujui pindah" : "Tolak pengajuan", () => {
        try { Data.decideReschedule(state, id, approve); state = Data.loadState(); closeDrawer(); render(); showToast(approve ? "Jadwal berhasil dipindah" : "Pengajuan ditolak", approve ? "Kuota jadwal lama dan baru telah diperbarui." : "Booking tetap pada jadwal lama."); }
        catch (error) { showToast("Reschedule gagal diproses", error.message, true); }
      }, !approve);
    }
    if (action === "add-reschedule") {
      const first = parentBookings().find((item) => item.status === "confirmed" && !state.reschedules.some((entry) => entry.bookingId === item.id && entry.status === "pending"));
      if (first) openParentReschedule(first.id); else showToast("Belum ada booking yang bisa dipindah", "Pilih booking aktif yang belum memiliki pengajuan pending.", true);
    }
    if (action === "start-reschedule") {
      const existing = state.reschedules.find((item) => item.bookingId === button.dataset.id && item.status === "pending");
      if (existing) return showToast("Pengajuan sedang ditinjau", "Tunggu keputusan admin sebelum membuat pengajuan baru.", true);
      openParentReschedule(button.dataset.id);
    }
    if (action === "submit-reschedule") submitReschedule();
    if (action === "add-parent") openAddUserForm();
    if (action === "add-teacher") openTeacherReplacementForm();
    if (action === "edit-user") openUserForm(button.dataset.id);
    if (action === "save-user") saveUser();
    if (action === "save-teacher-replacement") saveTeacherReplacement();
    if (action === "delete-user") {
      const item = person(button.dataset.id); const child = state.students.find((entry) => entry.parentId === item?.id);
      if (child && state.bookings.some((entry) => entry.studentId === child.id && ["confirmed", "pending"].includes(entry.status))) return showToast("Akun masih memiliki booking", "Selesaikan atau batalkan booking aktif sebelum menghapus akun.", true);
      openConfirm("Hapus akun orang tua?", `Akun ${item?.name} dan data siswanya akan dihapus.`, "Hapus akun", () => {
        state.users = state.users.filter((entry) => entry.id !== item.id); state.students = state.students.filter((entry) => entry.parentId !== item.id); Data.saveState(state); render(); showToast("Akun dihapus", "Data akun berhasil dihapus.");
      }, true);
    }
    if (action === "select-day") { selectedDay = button.dataset.day; render(); }
    if (action === "save-attendance") saveAttendance(button.dataset.id);
    if (action === "print-report") window.print();
    if (action === "confirm-action") { const callback = pendingAction; closeModal(); if (callback) callback(); }
    if (action === "cancel-confirm") closeModal();
    if (action === "open-payment-reminder") showToast("Pembayaran paket", "Transfer bank dilakukan sebelum tanggal 10 setiap bulan.");
  }

  function navigate(route) {
    const allowed = NAVIGATION[currentUser.role].flatMap((group) => group.links.map((item) => item.id));
    if (!allowed.includes(route)) return showToast("Akses dibatasi", "Halaman ini tidak tersedia untuk role Anda.", true);
    currentPage = route; render();
  }

  function handleFileChange(input) {
    const file = input.files && input.files[0]; const form = input.closest("form");
    if (!file || !form) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { input.value = ""; return showToast("Format file tidak didukung", "Unggah file PNG, JPG, atau WEBP.", true); }
    if (file.size > 3 * 1024 * 1024) { input.value = ""; return showToast("Ukuran file terlalu besar", "Ukuran maksimal bukti transfer adalah 3 MB.", true); }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      form.dataset.proofData = reader.result;
      form.dataset.proofName = file.name;
      const preview = document.getElementById("proofPreviewContainer");
      const uploadCopy = input.closest(".upload-box")?.querySelector(".upload-content");
      if (uploadCopy) uploadCopy.innerHTML = `<span>✓</span><strong>${esc(file.name)}</strong><small>Preview aman siap dikirim</small>`;
      if (preview) preview.innerHTML = `<img class="proof-preview" src="${esc(reader.result)}" alt="Preview bukti transfer">`;
    };
    reader.onerror = () => showToast("File tidak dapat dibaca", "Pilih gambar lain lalu coba kembali.", true);
    reader.readAsDataURL(file);
  }

  function initAuth() {
    document.querySelectorAll("[data-auth-tab]").forEach((tab) => tab.addEventListener("click", () => {
      const register = tab.dataset.authTab === "register";
      document.querySelectorAll("[data-auth-tab]").forEach((item) => { item.classList.toggle("is-active", item === tab); item.setAttribute("aria-selected", item === tab ? "true" : "false"); });
      document.getElementById("loginForm").classList.toggle("is-hidden", register);
      document.getElementById("registerForm").classList.toggle("is-hidden", !register);
      document.getElementById("authHeading").textContent = register ? "Mulai belajar bersama" : "Selamat datang kembali";
      document.getElementById("authSubtitle").textContent = register ? "Buat akun orang tua untuk menemukan kelas yang tepat." : "Masuk untuk mengelola perjalanan belajar Robofun.";
    }));
    document.querySelectorAll("[data-demo-role]").forEach((button) => button.addEventListener("click", () => {
      const role = button.dataset.demoRole;
      const user = role === "admin" ? state.users.find((item) => item.role === "admin") : role === "parent" ? state.users.find((item) => item.id === "parent_1") : state.users.find((item) => item.id === "teacher_1");
      enterApp(user);
    }));
    document.getElementById("loginForm").addEventListener("submit", (event) => {
      event.preventDefault(); const email = new FormData(event.currentTarget).get("email").trim().toLowerCase();
      const user = state.users.find((item) => item.email.toLowerCase() === email && item.active);
      if (!user) return showToast("Akun tidak ditemukan", "Gunakan salah satu akun demo atau daftar sebagai orang tua.", true);
      enterApp(user);
    });
    document.getElementById("registerForm").addEventListener("submit", (event) => {
      event.preventDefault(); const fields = new FormData(event.currentTarget); const email = fields.get("email").trim().toLowerCase();
      if (state.users.some((item) => item.email.toLowerCase() === email)) return showToast("Email sudah terdaftar", "Silakan masuk dengan alamat email tersebut.", true);
      const parent = { id: Data.makeId("parent"), role: "parent", name: fields.get("parentName").trim(), email, phone: "", childName: fields.get("childName").trim(), level: fields.get("level"), active: true };
      const child = { id: Data.makeId("student"), name: parent.childName, parentId: parent.id, level: parent.level, remaining: 4, total: 4, validUntil: "28 Feb 2027", packageStatus: "Aktif", trialUsed: false };
      state.users.push(parent); state.students.push(child); Data.saveState(state); enterApp(parent); showToast("Akun berhasil dibuat", "Selamat datang di Robofun. Pilih sesi trial untuk memulai.");
    });
  }

  document.addEventListener("click", (event) => {
    const routeLink = event.target.closest("[data-route]");
    if (routeLink) { event.preventDefault(); navigate(routeLink.dataset.route); return; }
    const actionButton = event.target.closest("[data-action]");
    if (actionButton) { handleAction(actionButton); return; }
    if (event.target === elements.drawerBackdrop) closeDrawer();
    if (event.target === elements.modalLayer) closeModal();
  });

  document.addEventListener("change", (event) => {
    if (event.target.id === "adminDayFilter" || event.target.id === "bookingStatusFilter") render();
    if (event.target.id === "levelFilter") { selectedLevel = event.target.value; render(); }
    if (event.target.id === "teacherFilter") { selectedTeacher = event.target.value; render(); }
    if (event.target.id === "proofFile") handleFileChange(event.target);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { closeDrawer(); closeModal(); elements.sidebar.classList.remove("is-open"); document.getElementById("mobileScrim").classList.remove("is-open"); }
  });

  document.getElementById("menuButton").addEventListener("click", () => { elements.sidebar.classList.add("is-open"); document.getElementById("mobileScrim").classList.add("is-open"); });
  document.getElementById("mobileScrim").addEventListener("click", () => { elements.sidebar.classList.remove("is-open"); document.getElementById("mobileScrim").classList.remove("is-open"); });
  document.getElementById("resetDataButton").addEventListener("click", () => openConfirm("Reset data demo?", "Semua perubahan lokal akan dikembalikan ke data awal presentasi.", "Reset data", () => { state = Data.resetState(); leaveApp(); showToast("Data demo dipulihkan", "Masuk kembali untuk memulai demo baru."); }, true));
  document.getElementById("profileButton").addEventListener("click", () => openConfirm("Keluar dari portal?", "Anda akan kembali ke halaman masuk.", "Keluar", leaveApp, false));
  document.getElementById("notificationButton").addEventListener("click", () => showToast("Notifikasi operasional", `${state.bookings.filter((item) => item.status === "pending").length} booking dan ${state.reschedules.filter((item) => item.status === "pending").length} reschedule menunggu tindakan.`));
  initAuth();

  const session = Data.loadSession();
  if (session?.userId) {
    const user = person(session.userId);
    if (user && user.active) enterApp(user);
  }
})();