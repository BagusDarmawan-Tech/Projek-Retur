'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Copy, Trash2, Sunset } from 'lucide-react';
import toast from 'react-hot-toast';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

interface ClosingEntry {
  id: string;
  pic: string;
  formattedText: string;
  createdAt: any;
}

export default function ClosingHistoryPage() {
  const [entries, setEntries] = useState<ClosingEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, 'closings'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setEntries(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ClosingEntry));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleDelete = async (entryId: string) => {
    if (!window.confirm('Hapus laporan ini?')) return;
    try {
      await deleteDoc(doc(db, 'closings', entryId));
      toast.success('Dihapus');
    } catch {
      toast.error('Gagal menghapus');
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto w-full">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/closing" className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-rose-500/10 rounded-xl flex items-center justify-center">
            <Sunset className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Riwayat Closing</h1>
            <p className="text-xs text-zinc-500">{entries.length} laporan tersimpan</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500" />
        </div>
      ) : entries.length === 0 ? (
        <div className="text-center py-20 bg-zinc-900/50 rounded-2xl border border-zinc-800 border-dashed">
          <Sunset className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
          <p className="text-zinc-400">Belum ada laporan closing.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <div key={entry.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-zinc-800 flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-rose-400 text-sm">PIC: {entry.pic}</h3>
                  <p className="text-xs text-zinc-500">
                    {entry.createdAt?.toDate ? format(entry.createdAt.toDate(), "d MMM yyyy · HH:mm", { locale: id }) : '-'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => { navigator.clipboard.writeText(entry.formattedText); toast.success('Disalin!'); }}
                    className="p-2 text-zinc-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-4 bg-zinc-950">
                <pre className="text-xs font-mono text-zinc-400 whitespace-pre-wrap line-clamp-8">{entry.formattedText}</pre>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
