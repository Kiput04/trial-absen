"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useAbsensiStore, uid, dateISO, formatDate } from "../../lib/store";
import { Loading, PageHeader, PrimaryButton, SecondaryButton, Field, Badge, EmptyState, Toast, inputClass } from "../../components/Common";
import Modal from "../../components/Modal";
import Icon from "../../components/Icons";

const emptyForm = { name: "", date: dateISO(0), time: "07:00", type: "Kekuatan", location: "", description: "" };
const types = ["Kekuatan", "Cardio", "Aerobik", "Recovery", "Fleksibilitas", "Lainnya"];

export default function SesiPage() {
  const { data, ready, update } = useAbsensiStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [toast, setToast] = useState("");

  const sessions = useMemo(() => {
    if (!data) return [];
    return [...data.sessions].sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  }, [data]);

  if (!ready) return <Loading />;

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(session) {
    setEditing(session);
    setForm({ name: session.name, date: session.date, time: session.time, type: session.type, location: session.location, description: session.description });
    setModalOpen(true);
  }

  function save(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.date || !form.time) {
      setToast("Nama, tanggal, dan jam sesi wajib diisi.");
      return;
    }
    const payload = { ...form, name: form.name.trim(), location: form.location.trim(), description: form.description.trim() };
    if (editing) {
      update((prev) => ({ ...prev, sessions: prev.sessions.map((s) => s.id === editing.id ? { ...s, ...payload } : s) }));
      setToast("Sesi berhasil diperbarui.");
    } else {
      update((prev) => ({ ...prev, sessions: [...prev.sessions, { id: uid(), ...payload, createdAt: Date.now() }] }));
      setToast("Sesi baru berhasil dibuat.");
    }
    setModalOpen(false);
  }

  function remove(session) {
    if (!window.confirm(`Hapus sesi "${session.name}"? Semua catatan absensi pada sesi ini juga akan dihapus.`)) return;
    update((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== session.id),
      attendance: prev.attendance.filter((a) => a.sessionId !== session.id),
      evaluations: prev.evaluations.filter((e) => e.sessionId !== session.id),
    }));
    setToast("Sesi dan catatan absensinya dihapus.");
  }

  const today = dateISO(0);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Sesi Latihan"
        description="Atur jadwal dan materi pelatihan fisik"
        action={<PrimaryButton onClick={openCreate}><Icon name="plus" className="h-4 w-4" /> Buat Sesi</PrimaryButton>}
      />

      {sessions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <EmptyState icon="calendar" title="Belum ada sesi latihan" description="Buat sesi pertama agar siswa mulai bisa melakukan absensi." action={<PrimaryButton onClick={openCreate}><Icon name="plus" className="h-4 w-4" /> Buat Sesi</PrimaryButton>} />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sessions.map((session) => {
            const records = data.attendance.filter((a) => a.sessionId === session.id);
            const hadir = records.filter((a) => a.status === "hadir").length;
            const isToday = session.date === today;
            const isPast = session.date < today;
            const percent = data.students.length ? Math.round((records.length / data.students.length) * 100) : 0;
            return (
              <article key={session.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-orange-200 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-12 w-12 flex-col items-center justify-center rounded-xl text-center ${isToday ? "bg-orange-500 text-white" : isPast ? "bg-slate-100 text-slate-500" : "bg-sky-50 text-sky-700"}`}>
                      <span className="text-base font-bold leading-none">{session.date.slice(8)}</span>
                      <span className="text-[9px] uppercase leading-tight">{formatDate(session.date, false).split(" ")[1]}</span>
                    </div>
                    <div>
                      <h3 className="font-bold leading-snug text-slate-900">{session.name}</h3>
                      <p className="mt-0.5 text-[11px] text-slate-500">{formatDate(session.date)}</p>
                    </div>
                  </div>
                  <Badge tone={isToday ? "orange" : isPast ? "slate" : "sky"}>{isToday ? "Hari ini" : isPast ? "Selesai" : "Mendatang"}</Badge>
                </div>

                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5"><Icon name="clock" className="h-3.5 w-3.5" /> {session.time}</span>
                  <span className="flex items-center gap-1.5"><Icon name="pin" className="h-3.5 w-3.5" /> {session.location || "Lokasi belum diisi"}</span>
                  <span className="flex items-center gap-1.5"><Icon name="activity" className="h-3.5 w-3.5" /> {session.type}</span>
                </div>
                {session.description && <p className="mt-3 line-clamp-2 text-xs text-slate-500">{session.description}</p>}

                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-[11px]">
                    <span className="font-medium text-slate-600">Progres absensi</span>
                    <span className="font-bold text-slate-800">{records.length}/{data.students.length} ({percent}%)</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${percent}%` }} />
                  </div>
                  <p className="mt-1.5 text-[11px] text-emerald-600">{hadir} siswa hadir</p>
                </div>

                <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                  <Link href={`/absensi?sesi=${session.id}`} className="flex-1">
                    <SecondaryButton className="w-full"><Icon name="check" className="h-4 w-4" /> Absen</SecondaryButton>
                  </Link>
                  <button onClick={() => openEdit(session)} className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-orange-50 hover:text-orange-600" title="Edit sesi"><Icon name="edit" className="h-4 w-4" /></button>
                  <button onClick={() => remove(session)} className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Hapus sesi"><Icon name="trash" className="h-4 w-4" /></button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Sesi Latihan" : "Buat Sesi Baru"} subtitle="Tentukan jadwal, jenis latihan, dan lokasi">
        <form onSubmit={save} className="space-y-4">
          <Field label="Nama Sesi">
            <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Circuit Training" required />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Tanggal"><input type="date" className={inputClass} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></Field>
            <Field label="Jam Mulai"><input type="time" className={inputClass} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} required /></Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Jenis Latihan">
              <select className={inputClass} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {types.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Lokasi"><input className={inputClass} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Contoh: Lapangan Utama" /></Field>
          </div>
          <Field label="Keterangan / Materi">
            <textarea className={`${inputClass} min-h-20 resize-y`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Rangkaian latihan yang akan dilakukan..." />
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <SecondaryButton type="button" onClick={() => setModalOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit"><Icon name="save" className="h-4 w-4" /> Simpan</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}
