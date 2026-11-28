"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAbsensiStore, upsertAttendance, dateISO, formatDate, STATUS_OPTIONS } from "../../lib/store";
import { Loading, PageHeader, SecondaryButton, Avatar, Badge, EmptyState, Toast, inputClass, PrimaryButton } from "../../components/Common";
import Icon from "../../components/Icons";

const statusStyle = {
  hadir: "border-emerald-200 bg-emerald-500 text-white shadow-emerald-200",
  sakit: "border-amber-200 bg-amber-500 text-white shadow-amber-200",
  izin: "border-sky-200 bg-sky-500 text-white shadow-sky-200",
  alfa: "border-rose-200 bg-rose-500 text-white shadow-rose-200",
};
const statusBadge = { hadir: "emerald", sakit: "amber", izin: "sky", alfa: "rose" };

export default function AbsensiPage() {
  const { data, ready, update } = useAbsensiStore();
  const [sessionId, setSessionId] = useState("");
  const [tab, setTab] = useState("manual");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [toastType, setToastType] = useState("success");
  const [qrStudentId, setQrStudentId] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const [manualNis, setManualNis] = useState("");
  const [lastScan, setLastScan] = useState(null);
  const scannerRef = useRef(null);
  const lastScanRef = useRef({ code: "", at: 0 });
  const scanHandlerRef = useRef(null);
  const canvasRef = useRef(null);
  const initializedRef = useRef(false);

  // Pilih sesi dari URL, atau sesi hari ini / sesi terdekat
  useEffect(() => {
    if (initializedRef.current || !ready) return;
    initializedRef.current = true;
    const requested = new URLSearchParams(window.location.search).get("sesi");
    if (requested && data.sessions.some((s) => s.id === requested)) {
      setSessionId(requested);
      return;
    }
    const sorted = [...data.sessions].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    const today = dateISO(0);
    const preferred = sorted.find((s) => s.date === today) || [...sorted].reverse().find((s) => s.date < today) || sorted[0];
    setSessionId(preferred?.id || "");
    if (data.students.length) setQrStudentId(data.students[0].id);
  }, [ready, data]);

  const activeSession = data?.sessions.find((s) => s.id === sessionId);
  const qrStudent = data?.students.find((s) => s.id === qrStudentId);

  function stopScanner() {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setScanning(false);
    if (scanner) {
      Promise.resolve(scanner.stop())
        .then(() => { try { scanner.clear(); } catch {} })
        .catch(() => { try { scanner.clear(); } catch {} });
    }
  }

  async function startScanner() {
    setScanError("");
    if (scannerRef.current) return;
    if (!window.isSecureContext && !["localhost", "127.0.0.1"].includes(window.location.hostname)) {
      setScanError("Kamera hanya bisa dipakai di HTTPS atau localhost.");
      return;
    }
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("qr-reader", { verbose: false });
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (text) => {
          const now = Date.now();
          if (text === lastScanRef.current.code && now - lastScanRef.current.at < 3000) return;
          lastScanRef.current = { code: text, at: now };
          scanHandlerRef.current?.(text);
        },
        () => {}
      );
      setScanning(true);
    } catch (err) {
      scannerRef.current = null;
      setScanError(`Kamera gagal dibuka: ${err?.message || err}. Cek izin kamera browser Anda.`);
    }
  }

  useEffect(() => {
    if (tab !== "qr") stopScanner();
    return () => stopScanner();
  }, [tab]);

  // Render QR kartu siswa
  useEffect(() => {
    if (tab !== "qr" || !qrStudent || !canvasRef.current) return;
    let cancelled = false;
    import("qrcode")
      .then(({ default: QRCode }) => {
        if (cancelled || !canvasRef.current) return;
        QRCode.toCanvas(canvasRef.current, `NIS:${qrStudent.nis}`, {
          width: 210,
          margin: 1,
          color: { dark: "#0f172a", light: "#ffffff" },
        }).catch(() => {});
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [tab, qrStudent]);

  async function downloadQR() {
    if (!qrStudent) return;
    try {
      const { default: QRCode } = await import("qrcode");
      const url = await QRCode.toDataURL(`NIS:${qrStudent.nis}`, { width: 800, margin: 2 });
      const link = document.createElement("a");
      link.href = url;
      link.download = `qr-${qrStudent.nis}.png`;
      link.click();
    } catch {
      setToast("Gagal membuat file QR.");
      setToastType("error");
    }
  }

  function mark(studentId, status, source = "manual") {
    if (!sessionId) {
      setToastType("error");
      setToast("Pilih sesi latihan terlebih dahulu.");
      return;
    }
    update((prev) => upsertAttendance(prev, sessionId, studentId, status, source));
  }

  function handleScan(text) {
    const raw = String(text || "").trim();
    const nis = raw.toUpperCase().startsWith("NIS:") ? raw.slice(4).trim() : raw;
    const student = data.students.find((s) => s.nis === nis || s.nis === raw);
    if (!student) {
      setToastType("error");
      setToast(`Kode "${nis}" tidak cocok dengan siswa terdaftar.`);
      return;
    }
    if (!sessionId) {
      setToastType("error");
      setToast("Pilih sesi latihan terlebih dahulu.");
      return;
    }
    mark(student.id, "hadir", "qr");
    setLastScan({ name: student.name, nis: student.nis, at: new Date() });
    setToast(`${student.name} berhasil dicatat hadir via QR.`);
    setToastType("success");
    setManualNis("");
  }
  scanHandlerRef.current = handleScan;

  if (!ready) return <Loading />;

  if (data.sessions.length === 0 || data.students.length === 0) {
    return (
      <div className="animate-fade-up">
        <PageHeader title="Absensi Siswa" description="Catat kehadiran siswa per sesi latihan" />
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <EmptyState
            icon="check"
            title="Belum bisa melakukan absensi"
            description="Minimal satu siswa dan satu sesi latihan harus tersedia. Tambahkan keduanya terlebih dahulu."
            action={
              <div className="flex gap-2">
                <Link href="/siswa"><PrimaryButton>Tambah Siswa</PrimaryButton></Link>
                <Link href="/sesi"><SecondaryButton>Buat Sesi</SecondaryButton></Link>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  const records = data.attendance.filter((a) => a.sessionId === sessionId);
  const counts = Object.fromEntries(STATUS_OPTIONS.map((s) => [s.key, records.filter((a) => a.status === s.key).length]));
  const notYet = data.students.length - records.length;
  const filteredStudents = data.students.filter((s) => {
    const q = search.trim().toLowerCase();
    return !q || [s.name, s.nis, s.kelas].some((v) => String(v).toLowerCase().includes(q));
  });

  return (
    <div className="animate-fade-up space-y-5">
      <PageHeader title="Absensi Siswa" description="Catat kehadiran manual atau melalui pemindaian QR code" />

      {/* Pemilih sesi */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[240px] flex-1">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Sesi Latihan</label>
            <select className={inputClass} value={sessionId} onChange={(e) => setSessionId(e.target.value)}>
              {[...data.sessions].sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)).map((s) => (
                <option key={s.id} value={s.id}>
                  {formatDate(s.date)} · {s.time} — {s.name}
                </option>
              ))}
            </select>
          </div>
          {activeSession && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone={activeSession.date === dateISO(0) ? "orange" : "slate"}>{activeSession.name}</Badge>
              <span className="flex items-center gap-1 text-slate-500"><Icon name="clock" className="h-3.5 w-3.5" /> {activeSession.time}</span>
              <span className="flex items-center gap-1 text-slate-500"><Icon name="pin" className="h-3.5 w-3.5" /> {activeSession.location || "-"}</span>
            </div>
          )}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          <div className="rounded-xl bg-emerald-50 px-3 py-2.5 text-center">
            <p className="text-lg font-bold text-emerald-700">{counts.hadir}</p>
            <p className="text-[11px] font-medium text-emerald-700">Hadir</p>
          </div>
          <div className="rounded-xl bg-amber-50 px-3 py-2.5 text-center">
            <p className="text-lg font-bold text-amber-700">{counts.sakit}</p>
            <p className="text-[11px] font-medium text-amber-700">Sakit</p>
          </div>
          <div className="rounded-xl bg-sky-50 px-3 py-2.5 text-center">
            <p className="text-lg font-bold text-sky-700">{counts.izin}</p>
            <p className="text-[11px] font-medium text-sky-700">Izin</p>
          </div>
          <div className="rounded-xl bg-rose-50 px-3 py-2.5 text-center">
            <p className="text-lg font-bold text-rose-700">{counts.alfa}</p>
            <p className="text-[11px] font-medium text-rose-700">Alfa</p>
          </div>
          <div className="rounded-xl bg-slate-100 px-3 py-2.5 text-center">
            <p className="text-lg font-bold text-slate-700">{notYet}</p>
            <p className="text-[11px] font-medium text-slate-600">Belum absen</p>
          </div>
        </div>
      </section>

      {/* Tab */}
      <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <button
          onClick={() => setTab("manual")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${tab === "manual" ? "bg-slate-900 text-white shadow" : "text-slate-500 hover:bg-slate-50"}`}
        >
          <Icon name="list" className="h-4 w-4" /> Absen Manual
        </button>
        <button
          onClick={() => setTab("qr")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${tab === "qr" ? "bg-slate-900 text-white shadow" : "text-slate-500 hover:bg-slate-50"}`}
        >
          <Icon name="qr" className="h-4 w-4" /> Absen via QR Code
        </button>
      </div>

      {tab === "manual" ? (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
            <div className="relative min-w-[220px] flex-1">
              <Icon name="search" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className={`${inputClass} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau NIS siswa..." />
            </div>
            <span className="text-xs text-slate-500">{filteredStudents.length} siswa</span>
          </div>
          {filteredStudents.length === 0 ? (
            <EmptyState icon="users" title="Siswa tidak ditemukan" description="Coba kata kunci lain." />
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredStudents.map((student) => {
                const record = records.find((a) => a.studentId === student.id);
                return (
                  <div key={student.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
                    <Avatar name={student.name} />
                    <div className="min-w-[130px] flex-1">
                      <p className="text-sm font-semibold text-slate-900">{student.name}</p>
                      <p className="text-[11px] text-slate-500">NIS {student.nis} · {student.kelas || "-"}</p>
                    </div>
                    <div className="flex w-full gap-1.5 sm:w-auto">
                      {STATUS_OPTIONS.map((status) => {
                        const active = record?.status === status.key;
                        return (
                          <button
                            key={status.key}
                            onClick={() => mark(student.id, status.key)}
                            className={`min-w-[58px] flex-1 rounded-lg border px-2 py-1.5 text-xs font-semibold transition sm:flex-none ${
                              active
                                ? `shadow-md ${statusStyle[status.key]}`
                                : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            {status.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="w-24 text-right">
                      {record ? (
                        <Badge tone={statusBadge[record.status]}>{record.source === "qr" ? "QR" : "Manual"}</Badge>
                      ) : (
                        <span className="text-[11px] text-slate-400">Belum absen</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Cetak QR */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-1 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600"><Icon name="qr" className="h-4 w-4" /></span>
              <h3 className="font-bold text-slate-900">Kartu QR Siswa</h3>
            </div>
            <p className="mb-4 text-xs text-slate-500">Pilih siswa, cetak/unduh QR, lalu bagikan agar bisa dipindai saat absen.</p>
            <select className={inputClass} value={qrStudentId} onChange={(e) => setQrStudentId(e.target.value)}>
              {data.students.map((s) => <option key={s.id} value={s.id}>{s.name} — NIS {s.nis}</option>)}
            </select>
            <div className="mt-5 flex flex-col items-center rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5">
              <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
                <canvas ref={canvasRef} className="h-[210px] w-[210px]" />
              </div>
              {qrStudent && (
                <div className="mt-3 text-center">
                  <p className="text-sm font-bold text-slate-900">{qrStudent.name}</p>
                  <p className="text-xs text-slate-500">NIS {qrStudent.nis} · {qrStudent.kelas || "-"}</p>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">NIS:{qrStudent.nis}</p>
                </div>
              )}
            </div>
            <SecondaryButton className="mt-4 w-full" onClick={downloadQR} disabled={!qrStudent}>
              <Icon name="download" className="h-4 w-4" /> Unduh QR (.png)
            </SecondaryButton>
          </section>

          {/* Scanner */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-1 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><Icon name="camera" className="h-4 w-4" /></span>
              <h3 className="font-bold text-slate-900">Pindai QR Absen</h3>
            </div>
            <p className="mb-4 text-xs text-slate-500">Arahkan kamera ke QR siswa. Siswa otomatis ditandai <b>Hadir</b> pada sesi yang dipilih.</p>

            <div className="overflow-hidden rounded-xl bg-slate-900">
              <div id="qr-reader" className="min-h-[200px]" />
              {!scanning && (
                <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 px-6 text-center text-slate-400">
                  <Icon name="camera" className="h-10 w-10" />
                  <p className="text-xs">Kamera belum aktif</p>
                </div>
              )}
            </div>

            {scanError && (
              <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{scanError}</p>
            )}
            {lastScan && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
                <Icon name="check" className="h-4 w-4 shrink-0" />
                <span><b>{lastScan.name}</b> (NIS {lastScan.nis}) hadir · {lastScan.at.toLocaleTimeString("id-ID")}</span>
              </div>
            )}

            <div className="mt-3 flex gap-2">
              {scanning ? (
                <SecondaryButton className="flex-1" onClick={stopScanner}><Icon name="close" className="h-4 w-4" /> Matikan Kamera</SecondaryButton>
              ) : (
                <PrimaryButton className="flex-1" onClick={startScanner}><Icon name="camera" className="h-4 w-4" /> Aktifkan Kamera</PrimaryButton>
              )}
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-semibold text-slate-700">Alternatif: input kode manual</p>
              <form
                className="flex gap-2"
                onSubmit={(e) => { e.preventDefault(); if (manualNis.trim()) handleScan(manualNis); }}
              >
                <input className={inputClass} value={manualNis} onChange={(e) => setManualNis(e.target.value)} placeholder="Masukkan NIS siswa" />
                <PrimaryButton type="submit"><Icon name="check" className="h-4 w-4" /></PrimaryButton>
              </form>
              <p className="mt-2 text-[11px] text-slate-400">Gunakan ini jika kamera tidak tersedia. Format QR: <code>NIS:&lt;nomor&gt;</code></p>
            </div>
          </section>
        </div>
      )}

      <Toast message={toast} type={toastType} onClose={() => setToast("")} />
    </div>
  );
}
