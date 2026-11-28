"use client";

import { useMemo, useState } from "react";
import { useAbsensiStore, uid, attendanceStats, evaluateStudent } from "../../lib/store";
import { Loading, PageHeader, PrimaryButton, SecondaryButton, Field, Avatar, Badge, EmptyState, Toast, inputClass } from "../../components/Common";
import Modal from "../../components/Modal";
import Icon from "../../components/Icons";

const emptyForm = { nis: "", name: "", kelas: "", program: "Pemula" };
const programs = ["Pemula", "Menengah", "Lanjutan"];

export default function SiswaPage() {
  const { data, ready, update } = useAbsensiStore();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [toast, setToast] = useState("");
  const [toastType, setToastType] = useState("success");

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.students.filter(
      (s) => !q || [s.name, s.nis, s.kelas, s.program].some((v) => String(v).toLowerCase().includes(q))
    );
  }, [data, search]);

  if (!ready) return <Loading />;

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(student) {
    setEditing(student);
    setForm({ nis: student.nis, name: student.name, kelas: student.kelas, program: student.program });
    setModalOpen(true);
  }

  function save(e) {
    e.preventDefault();
    const nis = form.nis.trim();
    const name = form.name.trim();
    if (!nis || !name) {
      setToastType("error");
      setToast("NIS dan nama siswa wajib diisi.");
      return;
    }
    const duplicate = data.students.find((s) => s.nis === nis && s.id !== editing?.id);
    if (duplicate) {
      setToastType("error");
      setToast("NIS sudah digunakan siswa lain.");
      return;
    }
    if (editing) {
      update((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === editing.id ? { ...s, nis, name, kelas: form.kelas.trim(), program: form.program } : s
        ),
      }));
      setToast("Data siswa berhasil diperbarui.");
    } else {
      update((prev) => ({
        ...prev,
        students: [...prev.students, { id: uid(), nis, name, kelas: form.kelas.trim(), program: form.program, createdAt: Date.now() }],
      }));
      setToast("Siswa baru berhasil ditambahkan.");
    }
    setModalOpen(false);
  }

  function remove(student) {
    if (!window.confirm(`Hapus siswa "${student.name}"? Riwayat absensi dan evaluasinya juga akan dihapus.`)) return;
    update((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== student.id),
      attendance: prev.attendance.filter((a) => a.studentId !== student.id),
      evaluations: prev.evaluations.filter((e) => e.studentId !== student.id),
    }));
    setToast("Siswa dan riwayatnya dihapus.");
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Data Siswa"
        description={`Kelola daftar siswa pelatihan (${data.students.length} terdaftar)`}
        action={<PrimaryButton onClick={openCreate}><Icon name="plus" className="h-4 w-4" /> Tambah Siswa</PrimaryButton>}
      />

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-[220px] flex-1">
            <Icon name="search" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIS, kelas, atau program..."
              className={`${inputClass} pl-9`}
            />
          </div>
          <span className="text-xs text-slate-500">{filtered.length} hasil</span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon="users"
            title={search ? "Siswa tidak ditemukan" : "Belum ada siswa"}
            description={search ? "Coba kata kunci lain." : "Tambahkan siswa pertama untuk mulai mencatat absensi."}
            action={!search && <PrimaryButton onClick={openCreate}><Icon name="plus" className="h-4 w-4" /> Tambah Siswa</PrimaryButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Siswa</th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">Program</th>
                  <th className="px-4 py-3">Kehadiran</th>
                  <th className="px-4 py-3">Nilai Terakhir</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((student) => {
                  const stats = attendanceStats(data, student.id);
                  const ev = evaluateStudent(data.evaluations, student.id);
                  return (
                    <tr key={student.id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={student.name} />
                          <div>
                            <p className="font-semibold text-slate-900">{student.name}</p>
                            <p className="text-[11px] text-slate-500">NIS {student.nis}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{student.kelas || "-"}</td>
                      <td className="px-4 py-3.5"><Badge tone="slate">{student.program || "-"}</Badge></td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${stats.percent}%` }} />
                          </div>
                          <span className="text-xs font-semibold text-slate-700">{stats.percent}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {ev.latest ? (
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-bold ${ev.warning ? "text-rose-600" : "text-slate-800"}`}>{ev.latest.score}</span>
                            {ev.warning && <Badge tone="rose">Warning</Badge>}
                          </div>
                        ) : <span className="text-xs text-slate-400">Belum dinilai</span>}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button onClick={() => openEdit(student)} className="rounded-lg p-2 text-slate-500 hover:bg-orange-50 hover:text-orange-600" title="Edit">
                            <Icon name="edit" className="h-4 w-4" />
                          </button>
                          <button onClick={() => remove(student)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Hapus">
                            <Icon name="trash" className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Data Siswa" : "Tambah Siswa Baru"}
        subtitle={editing ? `Perbarui data ${editing.name}` : "Lengkapi data siswa yang akan mengikuti pelatihan"}
      >
        <form onSubmit={save} className="space-y-4">
          <Field label="NIS / Kode Siswa" hint="Digunakan juga untuk absen via QR code">
            <input className={inputClass} value={form.nis} onChange={(e) => setForm({ ...form, nis: e.target.value })} placeholder="Contoh: 2024009" required />
          </Field>
          <Field label="Nama Lengkap">
            <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama siswa" required />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Kelas">
              <input className={inputClass} value={form.kelas} onChange={(e) => setForm({ ...form, kelas: e.target.value })} placeholder="Contoh: XII-A" />
            </Field>
            <Field label="Program Latihan">
              <select className={inputClass} value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value })}>
                {programs.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <SecondaryButton type="button" onClick={() => setModalOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit"><Icon name="save" className="h-4 w-4" /> Simpan</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Toast message={toast} type={toastType} onClose={() => setToast("")} />
    </div>
  );
}
