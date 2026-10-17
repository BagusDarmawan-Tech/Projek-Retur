'use client';

import { useState, useEffect, useRef } from 'react';
import { Printer, Plus, Trash2, Copy, RotateCcw, History } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, where, onSnapshot, deleteDoc, doc, Timestamp } from 'firebase/firestore';
import Link from 'next/link';

interface ResiEntry {
  id: string;
  jumlah: number;
  createdAt: Timestamp;
  date: string; // YYYY-MM-DD
}

function getTodayStr() {
  return format(new Date(), 'yyyy-MM-dd');
}

export default function ResiPage() {
  const [input, setInput] = useState('');
  const [entries, setEntries] = useState<ResiEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const todayStr = getTodayStr();

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
      setLoading(false);
      return;
    }
    const q = query(
      collection(db, 'resi'),
      where('date', '==', todayStr)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ResiEntry);
        items.sort((a, b) => {
          const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return tA - tB;
        });
        setEntries(items);
        setLoading(false);
      },
      (err) => {
        console.error('Firestore resi listener error:', err);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [todayStr]);

  const total = entries.reduce((sum, e) => sum + e.jumlah, 0);

  const handleAdd = async () => {
    const num = parseInt(input.trim());
    if (isNaN(num) || num <= 0) {
      toast.error('Masukkan angka yang valid');
      return;
    }
    try {
      if (process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
        await addDoc(collection(db, 'resi'), {
          jumlah: num,
          date: todayStr,
          createdAt: serverTimestamp(),
        });
      } else {
        // Fallback local state
        setEntries((prev) => [
          ...prev,
          { id: Date.now().toString(), jumlah: num, createdAt: Timestamp.now(), date: todayStr },
        ]);
      }
      setInput('');
      inputRef.current?.focus();
      toast.success(`+${num} resi ditambahkan`);
    } catch (err) {
      console.error(err);
      toast.error('Gagal menambah data');
    }
  };

  const handleDelete = async (entryId: string) => {
    try {
      if (process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
        await deleteDoc(doc(db, 'resi', entryId));
      } else {
        setEntries((prev) => prev.filter((e) => e.id !== entryId));
      }
    } catch {
      toast.error('Gagal menghapus');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  const handleCopyReport = () => {
    const tanggal = format(new Date(), 'd MMM yyyy', { locale: id });
    const lines = entries.map((e, i) => `${i + 1}. ${e.jumlah}`).join('\n');
    const text = `*Laporan Resi Tercetak ${tanggal}*\n\n${lines}\n\nTotal: ${total} resi`;
    navigator.clipboard.writeText(text);
    toast.success('Laporan resi disalin!');
  };

  return (
    <div className="p-6 max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center">
            <Printer className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Resi Tercetak</h1>
            <p className="text-xs text-zinc-500">
              {format(new Date(), 'd MMMM yyyy', { locale: id })}
            </p>
          </div>
        </div>
        <Link
          href="/resi/history"
          className="flex items-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-sm font-medium transition-colors text-zinc-300"
        >
          <History className="w-4 h-4" />
          <span className="hidden sm:inline">Riwayat</span>
        </Link>
      </div>

      {/* Total Card */}
      <div className="bg-gradient-to-br from-emerald-900/30 to-teal-900/30 border border-emerald-500/20 rounded-2xl p-6 mb-5 text-center">
        <p className="text-xs text-emerald-400 font-semibold uppercase tracking-wider mb-1">Total Resi Hari Ini</p>
        <p className="text-6xl font-black text-white mb-1">{total.toLocaleString()}</p>
        <p className="text-xs text-zinc-500">{entries.length} kali cetak</p>
      </div>

      {/* Input */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-5">
        <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
          Tambah Jumlah Resi
        </label>
        <div className="flex gap-3">
          <input
            ref={inputRef}
            id="resi-input"
            data-enter-ignore="true"
            type="number"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Masukkan jumlah resi..."
            className="flex-1 px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-lg font-mono placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
            autoFocus
          />
          <button
            id="tambah-resi-btn"
            onClick={handleAdd}
            disabled={!input.trim()}
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Tambah</span>
          </button>
        </div>
        <p className="text-xs text-zinc-600 mt-2">Tekan Enter untuk menambah dengan cepat</p>
      </div>

      {/* List Entries */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden mb-5">
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-300">Catatan Hari Ini</h2>
          {entries.length > 0 && (
            <button
              onClick={handleCopyReport}
              className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-emerald-400 transition-colors px-3 py-1.5 bg-zinc-800 rounded-lg"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Laporan
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-500" />
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-12 text-zinc-500">
            <Printer className="w-10 h-10 mx-auto mb-2 opacity-20" />
            <p className="text-sm">Belum ada catatan hari ini.</p>
            <p className="text-xs mt-1">Mulai tambah jumlah resi di atas.</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-800">
            {entries.map((entry, index) => (
              <div key={entry.id} className="flex items-center justify-between px-4 py-3 hover:bg-zinc-800/50 transition-colors">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 flex items-center justify-center text-xs text-zinc-600 font-medium">
                    {index + 1}
                  </span>
                  <span className="text-xl font-mono font-bold text-white">
                    {entry.jumlah.toLocaleString()}
                  </span>
                  <span className="text-xs text-zinc-600">
                    {entry.createdAt?.toDate
                      ? format(entry.createdAt.toDate(), 'HH:mm')
                      : ''}
                  </span>
                </div>
                <button
                  onClick={() => handleDelete(entry.id)}
                  className="p-1.5 text-zinc-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            {/* Total row */}
            <div className="flex items-center justify-between px-4 py-3 bg-emerald-500/5 border-t border-emerald-500/20">
              <span className="text-sm font-semibold text-emerald-400">Total</span>
              <span className="text-xl font-black font-mono text-emerald-400">
                {total.toLocaleString()}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Copy floating button */}
      {entries.length > 0 && (
        <button
          id="copy-resi-btn"
          onClick={handleCopyReport}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
        >
          <Copy className="w-5 h-5" />
          Copy Laporan Resi ({total.toLocaleString()} total)
        </button>
      )}
    </div>
  );
}
