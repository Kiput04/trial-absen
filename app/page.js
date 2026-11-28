"use client";

import Link from "next/link";
import { useAbsensiStore, dateISO, formatDate, formatDateTime, evaluateStudent } from "../lib/store";
import { Loading, StatCard, Badge, Avatar, PageHeader, PrimaryButton, SecondaryButton } from "../components/Common";
import Icon from "../components/Icons";

export default function Dashboard() {
  const { data, ready } = useAbsensiStore();

  if (!ready) return <Loading />;

  const today = dateISO(0);
  const todaySessions = data.sessions.filter((s) => s.date === today).sort((a, b) => a.time.localeCompare(b.time));
  const upcoming = data.sessions.filter((s) => s.date >= today).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).slice(0, 4);
  const hadirToday = data.attendance.filter(
    (a) => a.status === "hadir" && data.sessions.some((s) => s.id === a.sessionId && s.date === today)
  ).length;
  const warnings = data.students
    .map((student) => ({ student, evaluation: evaluateStudent(data.evaluations, student.id) }))
    .filter((item) => item.evaluation.warning);
  const recent = [...data.attendance]
    .sort((a, b) => String(b.checkedAt).localeCompare(String(a.checkedAt)))
    .slice(0, 6)
    .map((a) => ({
      ...a,
      student: data.students.find((s) => s.id === a.studentId),
      session: data.sessions.find((s) => s.id === a.sessionId),
    }));

  const statusTone = { hadir: "emerald", sakit: "amber", izin: "sky", alfa: "rose" };
  const statusLabel = { hadir: "Hadir", sakit: "Sakit", izin: "Izin", alfa: "Alfa" };

  return (
    <div className="animate-fade-up space-y-6">
      <PageHeader
        title="Dashboard"
        description="Ringkasan kehadiran dan perkembangan siswa pelatihan fisik"
        action={
          <Link href="/absensi">
            <PrimaryButton><Icon name="check" className="h-4 w-4" /> Mulai Absen</PrimaryButton>
          </Link>
        }
      />

      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-orange-900 p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-orange-200 ring-1 ring-white/15">
            <Icon name="activity" className="h-3.5 w-3.5" /> Pusat Kendali Latihan
          </span>
          <h2 className="mt-4 text-2xl font-bold leading-tight sm:text-3xl">
            Pemantauan kehadiran & performa siswa dalam satu tempat.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Catat absensi manual atau lewat QR, lalu pantau perkembangan nilai tiap siswa. Siswa dengan penurunan nilai otomatis ditandai untuk ditindaklanjuti.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/absensi">
              <button className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600">
                Buka Absensi
              </button>
            </Link>
            <Link href="/rekap">
              <button className="rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
                Lihat Rekap
              </button>
            </Link>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-24 h-40 w-40 rounded-full bg-sky-500/10 blur-3xl" />
        <Icon name="activity" className="pointer-events-none absolute -bottom-8 right-8 h-64 w-64 text-white/[0.04]" strokeWidth={0.7} />
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon="users" label="Total Siswa" value={data.students.length} hint="Terdaftar aktif" tone="orange" />
        <StatCard icon="calendar" label="Total Sesi" value={data.sessions.length} hint={`${todaySessions.length} sesi hari ini`} tone="sky" />
        <StatCard icon="check" label="Hadir Hari Ini" value={hadirToday} hint={`dari ${todaySessions.length} sesi terjadwal`} tone="emerald" />
        <StatCard icon="alert" label="Perlu Perhatian" value={warnings.length} hint="Nilai turun / di bawah standar" tone="rose" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Sesi mendatang */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">Jadwal Latihan Terdekat</h3>
              <p className="text-xs text-slate-500">Sesi yang akan datang dan sedang berlangsung</p>
            </div>
            <Link href="/sesi" className="flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700">
              Semua sesi <Icon name="arrow" className="h-3.5 w-3.5" />
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">Belum ada jadwal sesi.</p>
          ) : (
            <div className="space-y-3">
              {upcoming.map((session) => {
                const records = data.attendance.filter((a) => a.sessionId === session.id);
                const isToday = session.date === today;
                return (
                  <Link
                    key={session.id}
                    href={`/absensi?sesi=${session.id}`}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition hover:border-orange-200 hover:bg-orange-50/40"
                  >
                    <div className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl text-center ${isToday ? "bg-orange-500 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}>
                      <span className="text-sm font-bold leading-none">{session.date.slice(8)}</span>
                      <span className="text-[9px] uppercase leading-tight">{formatDate(session.date, false).split(" ")[1]}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">{session.name}</p>
                        {isToday && <Badge tone="orange">Hari ini</Badge>}
                      </div>
                      <p className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                        <Icon name="clock" className="h-3.5 w-3.5" /> {session.time}
                        <span className="text-slate-300">|</span>
                        <Icon name="pin" className="h-3.5 w-3.5" /> {session.location || "-"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-xs font-bold text-slate-800">{records.length}/{data.students.length}</p>
                        <p className="text-[10px] text-slate-400">sudah absen</p>
                      </div>
                      <Icon name="arrow" className="h-4 w-4 text-slate-300" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Peringatan */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <Icon name="alert" className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-bold text-slate-900">Perlu Perhatian</h3>
              <p className="text-xs text-slate-500">Evaluasi perlu ditindaklanjuti</p>
            </div>
          </div>
          {warnings.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 p-4 text-center">
              <Icon name="check" className="mx-auto h-6 w-6 text-emerald-600" />
              <p className="mt-2 text-sm font-semibold text-emerald-800">Semua siswa dalam kondisi baik</p>
              <p className="text-xs text-emerald-700">Belum ada penurunan nilai yang signifikan.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {warnings.map(({ student, evaluation }) => (
                <Link
                  key={student.id}
                  href="/rekap"
                  className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50/60 p-3 transition hover:bg-rose-50"
                >
                  <Avatar name={student.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-900">{student.name}</p>
                    <p className="text-[11px] text-rose-600">{evaluation.reason}</p>
                  </div>
                  <span className="rounded-lg bg-white px-2 py-1 text-xs font-bold text-rose-600 ring-1 ring-rose-200">
                    {evaluation.latest.score}
                  </span>
                </Link>
              ))}
            </div>
          )}
          <Link href="/rekap" className="mt-4 block text-center text-xs font-semibold text-orange-600 hover:text-orange-700">
            Lihat semua evaluasi &rarr;
          </Link>
        </section>
      </div>

      {/* Aktivitas terbaru */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900">Aktivitas Absensi Terbaru</h3>
            <p className="text-xs text-slate-500">Catatan kehadiran yang baru saja dicatat</p>
          </div>
          <Link href="/rekap" className="text-xs font-semibold text-orange-600 hover:text-orange-700">Detail &rarr;</Link>
        </div>
        {recent.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">Belum ada aktivitas absensi.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map((item) => (
              <div key={item.id} className="flex items-center gap-3 py-3">
                <Avatar name={item.student?.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{item.student?.name || "Siswa dihapus"}</p>
                  <p className="truncate text-[11px] text-slate-500">{item.session?.name || "Sesi dihapus"} · {formatDateTime(item.checkedAt)}</p>
                </div>
                <Badge tone={statusTone[item.status]}>{statusLabel[item.status] || item.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
