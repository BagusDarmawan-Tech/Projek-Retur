'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Printer, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc, where, getDocs } from 'firebase/firestore';
import { format, subDays } from 'date-fns';
import { id } from 'date-fns/locale';

interface DaySummary {
  date: string;
  total: number;
  count: number;
}

export default function ResiHistoryPage() {
  const [summaries, setSummaries] = useState<DaySummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
      setLoading(false);
      return;
    }

    // Ambil data 30 hari terakhir
    const q = query(collection(db, 'resi'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const byDate: Record<string, { total: number; count: number }> = {};
      snap.docs.forEach((d) => {
        const data = d.data();
        const date = data.date as string;
        if (!byDate[date]) byDate[date] = { total: 0, count: 0 };
        byDate[date].total += data.jumlah;
        byDate[date].count += 1;
      });

      const result: DaySummary[] = Object.entries(byDate)
        .map(([date, { total, count }]) => ({ date, total, count }))
        .sort((a, b) => b.date.localeCompare(a.date));

      setSummaries(result);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const handleDeleteDay = async (date: string) => {
    if (!window.confirm(`Hapus semua data resi tanggal ${date}?`)) return;
    try {
      const q = query(collection(db, 'resi'), where('date', '==', date));
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        await deleteDoc(doc(db, 'resi', d.id));
      }
      toast.success('Data dihapus');
    } catch {
      toast.error('Gagal menghapus');
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto w-full">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/resi" className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center">
            <Printer className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Riwayat Resi</h1>
            <p className="text-xs text-zinc-500">Rekap per hari</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
        </div>
      ) : summaries.length === 0 ? (
        <div className="text-center py-20 bg-zinc-900/50 rounded-2xl border border-zinc-800 border-dashed">
          <Printer className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
          <p className="text-zinc-400">Belum ada data resi.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {summaries.map((s) => {
            const dateObj = new Date(s.date + 'T00:00:00');
            const dateLabel = format(dateObj, 'd MMMM yyyy', { locale: id });
            return (
              <div key={s.date} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">{dateLabel}</p>
                  <p className="text-xs text-zinc-500">{s.count} kali cetak</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-2xl font-black font-mono text-emerald-400">{s.total.toLocaleString()}</p>
                    <p className="text-xs text-zinc-600">total resi</p>
                  </div>
                  <button
                    onClick={() => handleDeleteDay(s.date)}
                    className="p-2 text-zinc-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
