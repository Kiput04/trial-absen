"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icons";
import { dateISO, formatDate } from "../lib/store";

const NAV = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/siswa", label: "Data Siswa", icon: "users" },
  { href: "/sesi", label: "Sesi Latihan", icon: "calendar" },
  { href: "/absensi", label: "Absensi", icon: "check" },
  { href: "/rekap", label: "Rekap & Evaluasi", icon: "chart" },
];

function NavItems({ onNavigate }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1.5">
      {NAV.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
              active
                ? "bg-orange-500 text-white shadow-lg shadow-orange-900/20"
                : "text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Icon name={item.icon} className="h-5 w-5 shrink-0" />
            <span>{item.label}</span>
            {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />}
          </Link>
        );
      })}
    </nav>
  );
}

export default function AppShell({ children }) {
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState("");
  useEffect(() => setToday(dateISO(0)), []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-slate-900 px-4 py-6 lg:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white">
            <Icon name="activity" className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-white">AbsenFisik</p>
            <p className="text-[11px] text-slate-400">Pelatihan Fisik</p>
          </div>
        </div>
        <p className="mb-3 px-4 text-[10px] font-semibold uppercase tracking-widest text-slate-500">Menu Utama</p>
        <NavItems />
        <div className="mt-auto rounded-xl border border-slate-700/60 bg-slate-800/60 p-4">
          <p className="text-xs font-semibold text-white">Mode Penyimpanan</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            Data tersimpan di browser perangkat ini (localStorage).
          </p>
        </div>
      </aside>

      {/* Sidebar mobile */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Tutup menu"
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="relative flex h-full w-72 flex-col bg-slate-900 px-4 py-6 shadow-2xl">
            <div className="mb-8 flex items-center justify-between px-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white">
                  <Icon name="activity" className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-bold leading-tight text-white">AbsenFisik</p>
                  <p className="text-[11px] text-slate-400">Pelatihan Fisik</p>
                </div>
              </div>
              <button className="text-slate-300" onClick={() => setOpen(false)} aria-label="Tutup">
                <Icon name="close" />
              </button>
            </div>
            <NavItems onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
          >
            <Icon name="menu" />
          </button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 sm:text-base">
              Sistem Absensi Pelatihan Fisik
            </p>
            <p className="hidden text-[11px] text-slate-500 sm:block">
              Kelola kehadiran, evaluasi, dan perkembangan siswa
            </p>
          </div>
          {today && (
            <div className="ml-auto hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 sm:flex">
              <Icon name="calendar" className="h-4 w-4 text-orange-500" />
              {formatDate(today)}
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>

        <footer className="border-t border-slate-200 px-6 py-4 text-center text-[11px] text-slate-400">
          AbsenFisik &middot; Data disimpan lokal di perangkat Anda
        </footer>
      </div>
    </div>
  );
}
