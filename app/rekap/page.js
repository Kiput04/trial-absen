"use client";

import { useMemo, useState } from "react";
import { useAbsensiStore, uid, dateISO, formatDate, attendanceStats, evaluateStudent, exportRekapCSV, exportDetailCSV } from "../../lib/store";
import { Loading, PageHeader, StatCard, Badge, Avatar, EmptyState, Toast, Field, PrimaryButton, SecondaryButton, inputClass } from "../../components/Common";
import Modal from "../../components/Modal";
import Icon from "../../components/Icons";

export default function RekapPage() {
  const { data, ready, update } = useAbsensiStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("semua");
  const [evalForm, setEvalForm] = useState(null);
  const [toast, setToast] = useState("");

  const rows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.students
      .filter((s) => !q || [s.name, s.nis, s.kelas, s.program].some((v) => String(v).toLowerCase().includes(q)))
      .map((student) => ({
        student,
        stats: attendanceStats(data, student.id),
        evaluation: evaluateStudent(data.evaluations, student.id),
      }))
      .filter((row) => {
        if (filter === "warning") return row.evaluation.warning;
        if (filter === "baik") return !row.evaluation.warning && row.evaluation.latest;
        if (filter === "belum") return !row.evaluation.latest;
        return true;
      })
      .sort((a, b) => b.evaluation.warning - a.evaluation.warning || a.student.name.localeCompare(b.student.name));
  }, [data, search, filter]);

  if (!ready) return <Loading />;

  const allRows = data.students.map((student) => ({
    student,
    stats: attendanceStats(data, student.id),
    evaluation: evaluateStudent(data.evaluations, student.id),
  }));
  const avgAttendance = allRows.length ? Math.round(allRows.reduce((sum, r) => sum + r.stats.percent, 0) / allRows.length) : 0;
  const warnings = allRows.filter((r) => r.evaluation.warning);

  function openEvaluation(student) {
    const lastSession = [...data.sessions].sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))[0];
    setEvalForm({ studentId: student.id, sessionId: lastSession?.id || "", score: "", note: "" });
  }

  function saveEvaluation(e) {
    e.preventDefault();
    const score = Number(evalForm.score);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      setToast("Nilai harus antara 0 dan 100.");
      return;
    }
    const session = data.sessions.find((s) => s.id === evalForm.sessionId);
    update((prev) => ({
      ...prev,
      evaluations: [
        ...prev.evaluations,
        {
          id: uid(),
          studentId: evalForm.studentId,
          sessionId: evalForm.sessionId,
          score,
          note: evalForm.note.trim(),
          date: session?.date || dateISO(0),
          createdAt: Date.now(),
        },
      ],
    }));
    const student = data.students.find((s) => s.id === evalForm.studentId);
    setToast(`Evaluasi ${student?.name || "siswa"} tersimpan.`);
    setEvalForm(null);
  }

  const evaluatedStudent = data.students.find((s) => s.id === evalForm?.studentId);

  return (
    <div className="animate-fade-up space-y-6">
      <PageHeader
        title="Rekap & Evaluasi"
        description="Pantau kehadiran, nilai latihan, dan siswa yang perlu perhatian khusus"
        action={
          <div className="flex flex-wrap gap-2">
            <SecondaryButton onClick={() => exportDetailCSV(data)}><Icon name="download" className="h-4 w-4" /> Detail Absensi</SecondaryButton>
            <PrimaryButton onClick={() => exportRekapCSV(data)}><Icon name="download" className="h-4 w-4" /> Rekap Siswa</PrimaryButton>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon="users" label="Total Siswa" value={data.students.length} hint="Terdaftar aktif" tone="orange" />
        <StatCard icon="activity" label="Rata-rata Kehadiran" value={`${avgAttendance}%`} hint="Dari seluruh sesi" tone="emerald" />
        <StatCard icon="star" label="Total Evaluasi" value={data.evaluations.length} hint="Catatan perkembangan nilai" tone="sky" />
        <StatCard icon="alert" label="Perlu Perhatian" value={warnings.length} hint="Nilai turun ≥10 poin / <70" tone="rose" />
      </div>

      {/* Sistem peringatan */}
      <section className={`rounded-2xl border p-5 shadow-sm ${warnings.length ? "border-rose-200 bg-rose-50/60" : "border-emerald-200 bg-emerald-50/60"}`}>
        <div className="flex items-start gap-3">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${warnings.length ? "bg-rose-100 text-rose-600" : "bg-emerald-100 text-emerald-600"}`}>
            <Icon name={warnings.length ? "alert" : "check"} className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <h3 className={`font-bold ${warnings.length ? "text-rose-900" : "text-emerald-900"}`}>
              {warnings.length ? `${warnings.length} siswa memerlukan perhatian khusus` : "Semua siswa dalam kondisi baik"}
            </h3>
            <p className={`mt-0.5 text-xs ${warnings.length ? "text-rose-700" : "text-emerald-700"}`}>
              Siswa diberi peringatan otomatis jika nilai terakhir di bawah 70 atau turun minimal 10 poin dari evaluasi sebelumnya.
            </p>
            {warnings.length > 0 && (
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {warnings.map(({ student, evaluation }) => (
                  <div key={student.id} className="flex items-center gap-3 rounded-xl border border-rose-200 bg-white p-3">
                    <Avatar name={student.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900">{student.name}</p>
                      <p className="text-[11px] text-rose-600">{evaluation.reason}</p>
                    </div>
                    <span className="rounded-lg bg-rose-50 px-2 py-1 text-sm font-bold text-rose-600">{evaluation.latest.score}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Tabel rekap */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-[220px] flex-1">
            <Icon name="search" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className={`${inputClass} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari siswa..." />
          </div>
          <select className={`${inputClass} w-auto`} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="semua">Semua status</option>
            <option value="warning">Perlu perhatian</option>
            <option value="baik">Nilai baik</option>
            <option value="belum">Belum dievaluasi</option>
          </select>
          <span className="text-xs text-slate-500">{rows.length} siswa</span>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon="chart" title="Tidak ada data" description="Ubah kata kunci atau filter yang digunakan." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Siswa</th>
                  <th className="px-4 py-3">Kehadiran</th>
                  <th className="px-4 py-3">Nilai Terakhir</th>
                  <th className="px-4 py-3">Tren</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(({ student, stats, evaluation }) => (
                  <tr key={student.id} className="transition hover:bg-slate-50/80">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={student.name} />
                        <div>
                          <p className="font-semibold text-slate-900">{student.name}</p>
                          <p className="text-[11px] text-slate-500">NIS {student.nis} · {student.kelas || "-"} · {student.program || "-"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                          <div className={`h-full rounded-full ${stats.percent >= 75 ? "bg-emerald-500" : stats.percent >= 50 ? "bg-amber-500" : "bg-rose-500"}`} style={{ width: `${stats.percent}%` }} />
                        </div>
                        <span className="text-xs font-semibold text-slate-700">{stats.hadir}/{stats.total} ({stats.percent}%)</span>
                      </div>
                      <p className="mt-1 text-[10px] text-slate-400">S: {stats.sakit} · I: {stats.izin} · A: {stats.alfa}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      {evaluation.latest ? (
                        <div>
                          <span className={`text-base font-bold ${evaluation.warning ? "text-rose-600" : "text-slate-900"}`}>{evaluation.latest.score}</span>
                          <span className="ml-1 text-[11px] text-slate-400">/100</span>
                          <p className="max-w-[200px] truncate text-[11px] text-slate-500" title={evaluation.latest.note}>{evaluation.latest.note || "-"} · {formatDate(evaluation.latest.date, false)}</p>
                        </div>
                      ) : <span className="text-xs text-slate-400">Belum dinilai</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      {evaluation.previous ? (
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${evaluation.delta > 0 ? "text-emerald-600" : evaluation.delta < 0 ? "text-rose-600" : "text-slate-500"}`}>
                          <Icon name={evaluation.delta > 0 ? "up" : evaluation.delta < 0 ? "down" : "minus"} className="h-3.5 w-3.5" />
                          {evaluation.delta > 0 ? "+" : ""}{evaluation.delta} poin
                        </span>
                      ) : <span className="text-xs text-slate-400">-</span>}
                      <p className="mt-0.5 text-[10px] text-slate-400">{evaluation.count} evaluasi</p>
                    </td>
                    <td className="px-4 py-3.5">
                      {evaluation.warning ? <Badge tone="rose"><Icon name="alert" className="h-3 w-3" /> Warning</Badge>
                        : evaluation.latest ? <Badge tone="emerald">Normal</Badge>
                        : <Badge tone="slate">Belum dinilai</Badge>}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button onClick={() => openEvaluation(student)} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700">
                        <Icon name="plus" className="h-3.5 w-3.5" /> Nilai
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={!!evalForm}
        onClose={() => setEvalForm(null)}
        title="Tambah Evaluasi Siswa"
        subtitle={evaluatedStudent ? `${evaluatedStudent.name} · NIS ${evaluatedStudent.nis}` : ""}
      >
        <form onSubmit={saveEvaluation} className="space-y-4">
          <Field label="Sesi Latihan">
            <select className={inputClass} value={evalForm?.sessionId || ""} onChange={(e) => setEvalForm({ ...evalForm, sessionId: e.target.value })}>
              {data.sessions.map((s) => <option key={s.id} value={s.id}>{formatDate(s.date)} · {s.name}</option>)}
            </select>
          </Field>
          <Field label="Nilai (0 - 100)" hint="Nilai di bawah 70 atau turun ≥10 poin akan memicu peringatan">
            <input type="number" min="0" max="100" className={inputClass} value={evalForm?.score ?? ""} onChange={(e) => setEvalForm({ ...evalForm, score: e.target.value })} placeholder="Contoh: 85" required />
          </Field>
          <Field label="Catatan Evaluasi">
            <textarea className={`${inputClass} min-h-24 resize-y`} value={evalForm?.note || ""} onChange={(e) => setEvalForm({ ...evalForm, note: e.target.value })} placeholder="Tuliskan penilaian performa siswa..." />
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <SecondaryButton type="button" onClick={() => setEvalForm(null)}>Batal</SecondaryButton>
            <PrimaryButton type="submit"><Icon name="save" className="h-4 w-4" /> Simpan Evaluasi</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}
