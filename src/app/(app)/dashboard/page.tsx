'use client';

import Link from 'next/link';
import { PackageX, Sunrise, Sunset, Printer, ArrowRight, TrendingUp, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const features = [
  {
    href: '/retur',
    icon: PackageX,
    label: 'Retur',
    desc: 'Input & format data retur ke template WhatsApp',
    color: 'from-blue-500 to-cyan-500',
    glow: 'shadow-blue-500/20',
    bg: 'bg-blue-500/10',
    text: 'text-blue-400',
    border: 'border-blue-500/20',
  },
  {
    href: '/opening',
    icon: Sunrise,
    label: 'Opening Gudang',
    desc: 'Catat laporan pembukaan gudang & jumlah manpower',
    color: 'from-amber-500 to-orange-500',
    glow: 'shadow-amber-500/20',
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    border: 'border-amber-500/20',
  },
  {
    href: '/closing',
    icon: Sunset,
    label: 'Closing Gudang',
    desc: 'Laporan penutupan, order tercetak & pending harian',
    color: 'from-rose-500 to-pink-500',
    glow: 'shadow-rose-500/20',
    bg: 'bg-rose-500/10',
    text: 'text-rose-400',
    border: 'border-rose-500/20',
  },
  {
    href: '/resi',
    icon: Printer,
    label: 'Resi Tercetak',
    desc: 'Catat jumlah resi tercetak & akumulasi harian',
    color: 'from-emerald-500 to-teal-500',
    glow: 'shadow-emerald-500/20',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/20',
  },
];

export default function DashboardPage() {
  const now = new Date();
  const dateStr = format(now, "EEEE, dd MMMM yyyy", { locale: id });
  const timeStr = format(now, "HH:mm");
  const hour = now.getHours();
  const greeting = hour < 11 ? 'Selamat Pagi' : hour < 15 ? 'Selamat Siang' : hour < 18 ? 'Selamat Sore' : 'Selamat Malam';

  return (
    <div className="p-6 max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-zinc-500 text-sm mb-2">
          <Clock className="w-4 h-4" />
          <span>{dateStr} · {timeStr} WIB</span>
        </div>
        <h1 className="text-3xl font-bold text-white">{greeting} 👋</h1>
        <p className="text-zinc-400 mt-1">Pilih fitur yang ingin Anda gunakan hari ini.</p>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        {features.map((f) => {
          const Icon = f.icon;
          return (
            <Link
              key={f.href}
              href={f.href}
              className={`group relative bg-zinc-900 border ${f.border} rounded-2xl p-5 hover:bg-zinc-800/80 transition-all duration-200 hover:shadow-xl ${f.glow} hover:-translate-y-0.5`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-11 h-11 ${f.bg} rounded-xl flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${f.text}`} />
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400 group-hover:translate-x-1 transition-all" />
              </div>
              <h3 className="font-semibold text-white mb-1">{f.label}</h3>
              <p className="text-sm text-zinc-500">{f.desc}</p>
              {/* Gradient line */}
              <div className={`absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r ${f.color} rounded-b-2xl opacity-0 group-hover:opacity-100 transition-opacity`} />
            </Link>
          );
        })}
      </div>

      {/* Quick info */}
      <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-4 h-4 text-blue-400" />
          <h2 className="text-sm font-semibold text-zinc-300">Info Cepat</h2>
        </div>
        <p className="text-xs text-zinc-500 leading-relaxed">
          Gunakan menu <strong className="text-zinc-300">Opening</strong> saat memulai shift, 
          <strong className="text-zinc-300"> Retur</strong> untuk memformat data retur dari spreadsheet, 
          <strong className="text-zinc-300"> Resi Tercetak</strong> untuk mencatat print resi sepanjang hari, 
          dan <strong className="text-zinc-300">Closing</strong> saat menutup shift untuk merekap laporan harian.
        </p>
      </div>
    </div>
  );
}
