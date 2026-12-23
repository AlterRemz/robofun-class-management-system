(function () {
  "use strict";

  const STORAGE_KEY_PREFIX = "robofun_v2_";
  const STATE_KEY = `${STORAGE_KEY_PREFIX}state`;
  const SESSION_KEY = `${STORAGE_KEY_PREFIX}session`;
  const SESSION_TIMES = [
    { start: "10.30", end: "11.30" },
    { start: "12.30", end: "13.30" },
    { start: "14.00", end: "15.00" },
    { start: "15.30", end: "16.30" },
    { start: "17.00", end: "18.00" }
  ];
  const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const LEVELS = ["Pra Robotic", "Beginner/Advance"];

  function makeId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function proofPlaceholder(label) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480"><rect width="720" height="480" fill="#f2f4f7"/><rect x="42" y="42" width="636" height="396" rx="18" fill="#fff" stroke="#dce1e9" stroke-width="2"/><circle cx="360" cy="185" r="58" fill="#f7f1e3"/><path d="M333 186h54m-27-27v54" stroke="#c59b4e" stroke-width="8" stroke-linecap="round"/><text x="360" y="292" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" fill="#2a2e37">Bukti transfer demo</text><text x="360" y="332" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" fill="#6c7382">${label}</text></svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function seedState() {
    const users = [
      { id: "admin_1", role: "admin", name: "Nadia Putri", email: "admin@robofun.id", phone: "0812 1100 2200", active: true },
      { id: "teacher_1", role: "teacher", name: "Dimas Pratama", email: "dimas@robofun.id", phone: "0812 3000 1001", level: "Pra Robotic", active: true },
      { id: "teacher_2", role: "teacher", name: "Sinta Maharani", email: "sinta@robofun.id", phone: "0812 3000 1002", level: "Pra Robotic", active: true },
      { id: "teacher_3", role: "teacher", name: "Raka Wibowo", email: "raka@robofun.id", phone: "0812 3000 1003", level: "Beginner/Advance", active: true },
      { id: "teacher_4", role: "teacher", name: "Ayu Lestari", email: "ayu@robofun.id", phone: "0812 3000 1004", level: "Beginner/Advance", active: true },
      { id: "parent_1", role: "parent", name: "Maya Kusuma", email: "maya@email.id", phone: "0812 8765 0101", childName: "Alya Kusuma", level: "Pra Robotic", active: true },
      { id: "parent_2", role: "parent", name: "Bima Santoso", email: "bima@email.id", phone: "0813 3456 0202", childName: "Rafi Santoso", level: "Beginner/Advance", active: true },
      { id: "parent_3", role: "parent", name: "Dewi Anggraini", email: "dewi@email.id", phone: "0821 4567 0303", childName: "Nara Anggraini", level: "Pra Robotic", active: true },
      { id: "parent_4", role: "parent", name: "Fajar Nugraha", email: "fajar@email.id", phone: "0812 9988 0404", childName: "Keanu Nugraha", level: "Beginner/Advance", active: true },
      { id: "parent_5", role: "parent", name: "Lina Permata", email: "lina@email.id", phone: "0857 6677 0505", childName: "Sasha Permata", level: "Pra Robotic", active: true },
      { id: "parent_6", role: "parent", name: "Hendra Wijaya", email: "hendra@email.id", phone: "0813 2233 0606", childName: "Reno Wijaya", level: "Beginner/Advance", active: true }
    ];
    const students = [
      { id: "student_1", name: "Alya Kusuma", parentId: "parent_1", level: "Pra Robotic", remaining: 3, total: 4, validUntil: "31 Des 2026", packageStatus: "Aktif", trialUsed: false },
      { id: "student_2", name: "Rafi Santoso", parentId: "parent_2", level: "Beginner/Advance", remaining: 2, total: 4, validUntil: "31 Des 2026", packageStatus: "Aktif", trialUsed: true },
      { id: "student_3", name: "Nara Anggraini", parentId: "parent_3", level: "Pra Robotic", remaining: 4, total: 4, validUntil: "31 Jan 2027", packageStatus: "Aktif", trialUsed: false },
      { id: "student_4", name: "Keanu Nugraha", parentId: "parent_4", level: "Beginner/Advance", remaining: 1, total: 4, validUntil: "30 Nov 2026", packageStatus: "Aktif", trialUsed: true },
      { id: "student_5", name: "Sasha Permata", parentId: "parent_5", level: "Pra Robotic", remaining: 3, total: 4, validUntil: "31 Des 2026", packageStatus: "Aktif", trialUsed: false },
      { id: "student_6", name: "Reno Wijaya", parentId: "parent_6", level: "Beginner/Advance", remaining: 4, total: 4, validUntil: "31 Jan 2027", packageStatus: "Aktif", trialUsed: false }
    ];
    const teachersByLevel = {
      "Pra Robotic": ["teacher_1", "teacher_2"],
      "Beginner/Advance": ["teacher_3", "teacher_4"]
    };
    const schedules = [];
    DAYS.forEach((day, dayIndex) => {
      SESSION_TIMES.forEach((time, sessionIndex) => {
        const level = sessionIndex % 2 === 0 ? LEVELS[0] : LEVELS[1];
        const teacherIds = teachersByLevel[level];
        const teacherId = teacherIds[(dayIndex + sessionIndex) % teacherIds.length];
        schedules.push({
          id: `slot_${dayIndex + 1}_${sessionIndex + 1}`,
          day,
          dayIndex,
          sessionIndex,
          start: time.start,
          end: time.end,
          level,
          teacherId,
          capacity: 3,
          active: true
        });
      });
    });
    const bookings = [];
    const sampleAssignments = [
      ["student_1", "slot_1_1"], ["student_2", "slot_1_2"], ["student_3", "slot_2_1"],
      ["student_4", "slot_2_2"], ["student_5", "slot_3_1"], ["student_6", "slot_3_2"],
      ["student_1", "slot_4_1"], ["student_2", "slot_4_2"], ["student_3", "slot_5_1"],
      ["student_4", "slot_5_2"], ["student_5", "slot_6_1"], ["student_6", "slot_6_2"],
      ["student_1", "slot_1_3"], ["student_3", "slot_2_3"], ["student_3", "slot_3_3"],
      ["student_3", "slot_1_3"], ["student_5", "slot_1_3"]
    ];
    sampleAssignments.forEach(([studentId, scheduleId], index) => {
      bookings.push({
        id: `booking_seed_${index + 1}`,
        studentId,
        scheduleId,
        type: "regular",
        status: "confirmed",
        createdAt: "2026-12-01T08:30:00.000Z",
        paymentId: null,
        attendance: {}
      });
    });
    bookings.push({
      id: "booking_pending_1", studentId: "student_6", scheduleId: "slot_1_4", type: "regular",
      status: "pending", createdAt: "2026-12-18T03:30:00.000Z", paymentId: "payment_1", attendance: {}
    });
    bookings.push({
      id: "booking_reschedule_1", studentId: "student_1", scheduleId: "slot_2_3", type: "regular",
      status: "confirmed", createdAt: "2026-12-02T03:30:00.000Z", paymentId: null, attendance: {}
    });
    const payments = [{
      id: "payment_1", bookingId: "booking_pending_1", studentId: "student_6", sender: "Hendra Wijaya",
      bank: "BCA", amount: 450000, transferDate: "2026-12-18", proofName: "bukti-transfer-hendra.svg",
      proofData: proofPlaceholder("Transfer 18 Desember 2026"), status: "pending", createdAt: "2026-12-18T03:30:00.000Z"
    }];
    const reschedules = [{
      id: "reschedule_1", bookingId: "booking_reschedule_1", fromScheduleId: "slot_2_3",
      toScheduleId: "slot_3_5", status: "pending", requestedAt: "2026-12-19T04:00:00.000Z",
      note: "Ada kegiatan sekolah pada jadwal sebelumnya."
    }];
    return { version: 2, users, students, schedules, bookings, payments, reschedules, attendance: [] };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STATE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.version === 2) return parsed;
      }
    } catch (error) {
      console.warn("Data demo tidak dapat dibaca; memuat ulang seed.", error);
    }
    const state = seedState();
    saveState(state);
    return state;
  }

  function saveState(state) {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    return state;
  }

  function resetState() {
    localStorage.removeItem(STATE_KEY);
    localStorage.removeItem(SESSION_KEY);
    return loadState();
  }

  function occupancy(state, scheduleId) {
    return state.bookings.filter((booking) => booking.scheduleId === scheduleId && ["pending", "confirmed"].includes(booking.status)).length;
  }

  function remainingSeats(state, schedule) {
    return Math.max(0, schedule.capacity - occupancy(state, schedule.id));
  }

  function validateBooking(state, studentId, scheduleId, type) {
    const student = state.students.find((item) => item.id === studentId);
    const schedule = state.schedules.find((item) => item.id === scheduleId && item.active);
    if (!student || !schedule) return "Siswa atau jadwal tidak ditemukan.";
    if (student.level !== schedule.level) return "Level kelas tidak sesuai dengan level siswa.";
    if (remainingSeats(state, schedule) < 1) return "Kelas sudah penuh. Silakan pilih sesi lain.";
    const collision = state.bookings.some((booking) => {
      if (booking.studentId !== studentId || !["pending", "confirmed"].includes(booking.status)) return false;
      const bookedSlot = state.schedules.find((item) => item.id === booking.scheduleId);
      return bookedSlot && bookedSlot.day === schedule.day && bookedSlot.start === schedule.start;
    });
    if (collision) return "Siswa sudah memiliki kelas pada hari dan jam tersebut.";
    if (type === "trial" && (student.trialUsed || state.bookings.some((booking) => booking.studentId === studentId && booking.type === "trial" && booking.status !== "rejected"))) {
      return "Kesempatan kelas trial sudah pernah digunakan.";
    }
    if (type === "regular" && student.remaining < 1) return "Paket siswa tidak memiliki sisa pertemuan.";
    return "";
  }

  function createBooking(state, details) {
    const error = validateBooking(state, details.studentId, details.scheduleId, details.type);
    if (error) throw new Error(error);
    const id = makeId("booking");
    const booking = {
      id,
      studentId: details.studentId,
      scheduleId: details.scheduleId,
      type: details.type,
      status: details.type === "trial" ? "pending" : "pending",
      createdAt: new Date().toISOString(),
      paymentId: null,
      attendance: {}
    };
    if (details.type === "regular") {
      const payment = {
        id: makeId("payment"), bookingId: id, studentId: details.studentId,
        sender: details.sender, bank: details.bank, amount: Number(details.amount),
        transferDate: details.transferDate, proofName: details.proofName,
        proofData: details.proofData, status: "pending", createdAt: booking.createdAt
      };
      state.payments.push(payment);
      booking.paymentId = payment.id;
    }
    state.bookings.push(booking);
    saveState(state);
    return booking;
  }

  function setBookingStatus(state, bookingId, status) {
    const booking = state.bookings.find((item) => item.id === bookingId);
    if (!booking) throw new Error("Pendaftaran tidak ditemukan.");
    booking.status = status;
    if (booking.type === "trial" && status === "confirmed") {
      const student = state.students.find((item) => item.id === booking.studentId);
      if (student) student.trialUsed = true;
    }
    if (booking.paymentId) {
      const payment = state.payments.find((item) => item.id === booking.paymentId);
      if (payment) payment.status = status === "confirmed" ? "approved" : "rejected";
    }
    saveState(state);
    return booking;
  }

  function createReschedule(state, bookingId, toScheduleId, note) {
    const booking = state.bookings.find((item) => item.id === bookingId && item.status === "confirmed");
    const destination = state.schedules.find((item) => item.id === toScheduleId && item.active);
    const student = booking && state.students.find((item) => item.id === booking.studentId);
    if (!booking || !destination || !student) throw new Error("Booking atau jadwal tidak ditemukan.");
    if (state.reschedules.some((item) => item.bookingId === bookingId && item.status === "pending")) throw new Error("Pengajuan reschedule untuk booking ini masih menunggu persetujuan.");
    if (destination.level !== student.level) throw new Error("Level jadwal pengganti harus sama.");
    if (remainingSeats(state, destination) < 1) throw new Error("Jadwal pengganti sudah penuh.");
    const conflict = state.bookings.some((item) => {
      if (item.id === bookingId || item.studentId !== booking.studentId || !["pending", "confirmed"].includes(item.status)) return false;
      const other = state.schedules.find((slot) => slot.id === item.scheduleId);
      return other && other.day === destination.day && other.start === destination.start;
    });
    if (conflict) throw new Error("Siswa sudah memiliki kelas pada hari dan jam tersebut.");
    const request = { id: makeId("reschedule"), bookingId, fromScheduleId: booking.scheduleId, toScheduleId, status: "pending", requestedAt: new Date().toISOString(), note: note || "" };
    state.reschedules.push(request);
    saveState(state);
    return request;
  }

  function decideReschedule(state, requestId, approve) {
    const request = state.reschedules.find((item) => item.id === requestId && item.status === "pending");
    if (!request) throw new Error("Pengajuan tidak ditemukan atau sudah diproses.");
    const booking = state.bookings.find((item) => item.id === request.bookingId);
    if (!booking) throw new Error("Booking tidak ditemukan.");
    if (approve) {
      const destination = state.schedules.find((item) => item.id === request.toScheduleId);
      if (!destination || remainingSeats(state, destination) < 1) throw new Error("Kuota jadwal pengganti sudah tidak tersedia.");
      booking.scheduleId = request.toScheduleId;
      request.status = "approved";
    } else {
      request.status = "rejected";
    }
    request.decidedAt = new Date().toISOString();
    saveState(state);
    return request;
  }

  function recordAttendance(state, bookingId, date, status, teacherId) {
    const booking = state.bookings.find((item) => item.id === bookingId && item.status === "confirmed");
    if (!booking) throw new Error("Booking aktif tidak ditemukan.");
    const schedule = state.schedules.find((item) => item.id === booking.scheduleId);
    if (!schedule || schedule.teacherId !== teacherId) throw new Error("Sesi ini bukan tanggung jawab teacher yang aktif.");
    const existing = state.attendance.find((item) => item.bookingId === bookingId && item.date === date);
    if (existing && existing.status === status) return existing;
    if (status === "Hadir") {
      const student = state.students.find((item) => item.id === booking.studentId);
      if (student.remaining < 1) throw new Error("Sisa pertemuan siswa sudah habis.");
      student.remaining -= 1;
    }
    if (existing && existing.status === "Hadir") {
      const student = state.students.find((item) => item.id === booking.studentId);
      student.remaining = Math.min(student.total, student.remaining + 1);
    }
    const record = existing || { id: makeId("attendance"), bookingId, studentId: booking.studentId, scheduleId: booking.scheduleId, date };
    record.status = status;
    record.teacherId = teacherId;
    record.updatedAt = new Date().toISOString();
    if (!existing) state.attendance.push(record);
    saveState(state);
    return record;
  }

  function saveSession(userId) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId }));
  }

  function loadSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (error) { return null; }
  }

  window.RobofunData = {
    STORAGE_KEY_PREFIX, STATE_KEY, SESSION_KEY, DAYS, LEVELS, SESSION_TIMES,
    makeId, proofPlaceholder, seedState, loadState, saveState, resetState,
    occupancy, remainingSeats, validateBooking, createBooking, setBookingStatus,
    createReschedule, decideReschedule, recordAttendance, saveSession, loadSession
  };
})();