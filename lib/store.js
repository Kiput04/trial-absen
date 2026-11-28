"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "absensi-latihan-fisik-v1";

export const STATUS_OPTIONS = [
  { key: "hadir", label: "Hadir", color: "emerald" },
  { key: "sakit", label: "Sakit", color: "amber" },
  { key: "izin", label: "Izin", color: "sky" },
  { key: "alfa", label: "Alfa", color: "rose" },
];

export const uid = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export function dateISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function formatDate(value, withYear = true) {
  if (!value) return "-";
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

export function formatDateTime(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function seedData() {
  const students = [
    { id: "s1", nis: "2024001", name: "Ahmad Fauzi", kelas: "XII-A", program: "Pemula", createdAt: Date.now() - 40 * 864e5 },
    { id: "s2", nis: "2024002", name: "Bela Pratama", kelas: "XII-A", program: "Menengah", createdAt: Date.now() - 39 * 864e5 },
    { id: "s3", nis: "2024003", name: "Dimas Saputra", kelas: "XII-B", program: "Pemula", createdAt: Date.now() - 38 * 864e5 },
    { id: "s4", nis: "2024004", name: "Nadia Putri", kelas: "XII-B", program: "Lanjutan", createdAt: Date.now() - 37 * 864e5 },
    { id: "s5", nis: "2024005", name: "Rizky Ramadhan", kelas: "XI-A", program: "Pemula", createdAt: Date.now() - 36 * 864e5 },
    { id: "s6", nis: "2024006", name: "Salsa Amelia", kelas: "XI-A", program: "Menengah", createdAt: Date.now() - 35 * 864e5 },
    { id: "s7", nis: "2024007", name: "Yoga Mahendra", kelas: "XI-B", program: "Lanjutan", createdAt: Date.now() - 34 * 864e5 },
    { id: "s8", nis: "2024008", name: "Zahra Kirana", kelas: "XI-B", program: "Pemula", createdAt: Date.now() - 33 * 864e5 },
  ];

  const sessions = [
    { id: "ses1", name: "Latihan Kekuatan Dasar", date: dateISO(-7), time: "07:00", type: "Kekuatan", location: "Lapangan Utama", description: "Push-up, plank, dan squat dasar", createdAt: Date.now() - 7 * 864e5 },
    { id: "ses2", name: "Sprint & Daya Tahan", date: dateISO(-4), time: "07:00", type: "Cardio", location: "Lapangan Atletik", description: "Lari sprint 100m dan interval training", createdAt: Date.now() - 4 * 864e5 },
    { id: "ses3", name: "Senam Aerobik", date: dateISO(-1), time: "08:00", type: "Aerobik", location: "Gimnasium", description: "Pemanasan dan gerak aerobik dasar", createdAt: Date.now() - 1 * 864e5 },
    { id: "ses4", name: "Circuit Training", date: dateISO(0), time: "07:30", type: "Kekuatan", location: "Lapangan Utama", description: "Rangkaian stasiun latihan tubuh bagian atas", createdAt: Date.now() },
    { id: "ses5", name: "Recovery & Mobility", date: dateISO(2), time: "08:00", type: "Recovery", location: "Gimnasium", description: "Stretching dan permobilan pasca latihan", createdAt: Date.now() + 2 * 864e5 },
  ];

  const attendance = [];
  sessions.forEach((session, si) => {
    students.forEach((student, idx) => {
      // Sesi mendatang belum ada absen; sesi hari ini baru sebagian
      if (session.date > dateISO(0)) return;
      if (si === 3 && idx > 2) return;
      const modulo = (si * 5 + idx * 3) % 19;
      let status = "hadir";
      if (modulo === 0) status = "alfa";
      else if (modulo === 4) status = "izin";
      else if (modulo === 9) status = "sakit";
      attendance.push({
        id: uid(),
        sessionId: session.id,
        studentId: student.id,
        status,
        source: "manual",
        checkedAt: `${session.date}T${session.time}:00`,
      });
    });
  });

  const ev = (studentId, sessionId, score, note, days, createdAt) => ({
    id: uid(), studentId, sessionId, score, note, date: dateISO(days), createdAt,
  });

  const evaluations = [
    ev("s1", "ses1", 78, "Gerakan sudah stabil, perlu tambah repetisi.", -7, Date.now() - 7 * 864e5),
    ev("s1", "ses2", 62, "Daya tahan menurun, sering berhenti di tengah sesi.", -4, Date.now() - 4 * 864e5),
    ev("s2", "ses1", 60, "Masih perlu arahan postur.", -7, Date.now() - 7 * 864e5 + 1000),
    ev("s2", "ses3", 82, "Perbaikan signifikan pada sprint.", -1, Date.now() - 1 * 864e5),
    ev("s3", "ses2", 85, "Konsisten dan disiplin.", -4, Date.now() - 4 * 864e5 + 1000),
    ev("s4", "ses3", 91, "Sangat baik, menjadi contoh kelompok.", -1, Date.now() - 1 * 864e5 + 1000),
    ev("s5", "ses3", 55, "Sering terlambat dan belum menyelesaikan rangkaian latihan.", -1, Date.now() - 1 * 864e5 + 2000),
    ev("s6", "ses2", 74, "Cukup baik, tingkatkan tempo.", -4, Date.now() - 4 * 864e5 + 2000),
    ev("s7", "ses3", 88, "Performa stabil.", -1, Date.now() - 1 * 864e5 + 3000),
  ];

  return { students, sessions, attendance, evaluations };
}

export function useAbsensiStore() {
  const [data, setData] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setData({
          students: parsed.students || [],
          sessions: parsed.sessions || [],
          attendance: parsed.attendance || [],
          evaluations: parsed.evaluations || [],
        });
      } else {
        const seeded = seedData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        setData(seeded);
      }
    } catch {
      setData(seedData());
    }
  }, []);

  useEffect(() => {
    if (!data) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Penyimpanan penuh / diblokir: abaikan, data tetap dipakai di memori.
    }
  }, [data]);

  const update = useCallback((recipe) => setData((prev) => recipe(prev)), []);

  return { data, setData, update, ready: data !== null };
}

export function upsertAttendance(data, sessionId, studentId, status, source = "manual") {
  const existing = data.attendance.find(
    (a) => a.sessionId === sessionId && a.studentId === studentId
  );
  if (existing) {
    return {
      ...data,
      attendance: data.attendance.map((a) =>
        a.id === existing.id
          ? { ...a, status, source, checkedAt: new Date().toISOString() }
          : a
      ),
    };
  }
  return {
    ...data,
    attendance: [
      ...data.attendance,
      {
        id: uid(),
        sessionId,
        studentId,
        status,
        source,
        checkedAt: new Date().toISOString(),
      },
    ],
  };
}

export function attendanceStats(data, studentId) {
  const relevant = studentId
    ? data.sessions.filter((s) => s.date <= dateISO(0))
    : data.sessions;
  let hadir = 0, sakit = 0, izin = 0, alfa = 0;
  relevant.forEach((session) => {
    const record = data.attendance.find(
      (a) => a.sessionId === session.id && (!studentId || a.studentId === studentId)
    );
    if (record) {
      if (record.status === "hadir") hadir++;
      else if (record.status === "sakit") sakit++;
      else if (record.status === "izin") izin++;
      else if (record.status === "alfa") alfa++;
    }
  });
  const counted = hadir + sakit + izin + alfa;
  return {
    total: relevant.length,
    hadir, sakit, izin, alfa,
    counted,
    percent: relevant.length ? Math.round((hadir / relevant.length) * 100) : 0,
  };
}

export function evaluateStudent(evaluations, studentId) {
  const history = evaluations
    .filter((e) => e.studentId === studentId)
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  if (!history.length) {
    return { count: 0, latest: null, previous: null, delta: 0, warning: false, reason: "Belum ada evaluasi", history };
  }
  const latest = history[history.length - 1];
  const previous = history.length > 1 ? history[history.length - 2] : null;
  const delta = previous ? latest.score - previous.score : 0;

  if (latest.score < 70) {
    return {
      count: history.length, latest, previous, delta, history, warning: true,
      reason: `Nilai terakhir ${latest.score} (di bawah minimum 70)`,
    };
  }
  if (delta <= -10) {
    return {
      count: history.length, latest, previous, delta, history, warning: true,
      reason: `Turun ${Math.abs(delta)} poin dari evaluasi sebelumnya`,
    };
  }
  return {
    count: history.length, latest, previous, delta, history, warning: false,
    reason: delta > 0 ? `Meningkat ${delta} poin` : "Stabil",
  };
}

const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

function downloadCSV(filename, rows) {
  const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRekapCSV(data) {
  const rows = [
    ["NIS", "Nama", "Kelas", "Program", "Total Sesi", "Hadir", "Sakit", "Izin", "Alfa", "% Kehadiran", "Nilai Terakhir", "Perubahan Nilai", "Status"],
    ...data.students.map((student) => {
      const stats = attendanceStats(data, student.id);
      const ev = evaluateStudent(data.evaluations, student.id);
      return [
        student.nis, student.name, student.kelas, student.program,
        stats.total, stats.hadir, stats.sakit, stats.izin, stats.alfa, `${stats.percent}%`,
        ev.latest ? ev.latest.score : "-",
        ev.previous ? `${ev.delta > 0 ? "+" : ""}${ev.delta}` : "-",
        ev.warning ? "PERLU PERHATIAN" : "Normal",
      ];
    }),
  ];
  downloadCSV(`rekap-siswa-${dateISO(0)}.csv`, rows);
}

export function exportDetailCSV(data) {
  const rows = [
    ["Tanggal", "Sesi", "Jenis", "NIS", "Nama Siswa", "Kelas", "Status", "Sumber", "Waktu Absen"],
    ...data.attendance
      .map((a) => {
        const session = data.sessions.find((s) => s.id === a.sessionId);
        const student = data.students.find((s) => s.id === a.studentId);
        return {
          session, student, a,
          sortKey: `${session?.date || ""}T${session?.time || ""}`,
        };
      })
      .sort((x, y) => x.sortKey.localeCompare(y.sortKey))
      .map(({ session, student, a }) => [
        session?.date || "-", session?.name || "-", session?.type || "-",
        student?.nis || "-", student?.name || "-", student?.kelas || "-",
        a.status, a.source || "manual", formatDateTime(a.checkedAt),
      ]),
  ];
  downloadCSV(`detail-absensi-${dateISO(0)}.csv`, rows);
}
