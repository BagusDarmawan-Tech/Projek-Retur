'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Copy, Trash2, Search, PackageX } from 'lucide-react';
import toast from 'react-hot-toast';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';

interface ReturnEntry {
  id: string;
  resi: string;
  tanggal: string;
  jam: string;
  toko: string;
  formattedText: string;
  createdAt: any;
}

export default function ReturHistoryPage() {
  const [entries, setEntries] = useState<ReturnEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
      toast.error('Firebase belum dikonfigurasi.');
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'returns'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: ReturnEntry[] = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as ReturnEntry);
      });
      setEntries(data);
      setLoading(false);
    }, (error) => {
      console.error(error);
      toast.error('Gagal memuat riwayat');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Berhasil disalin!');
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Hapus data ini?')) return;
    try {
      await deleteDoc(doc(db, 'returns', id));
      toast.success('Data dihapus');
    } catch {
      toast.error('Gagal menghapus data');
    }
  };

  const filteredEntries = entries.filter(entry =>
    entry.resi?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.toko?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6 max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link href="/retur" className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
            <PackageX className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Riwayat Retur</h1>
            <p className="text-xs text-zinc-500">{entries.length} data tersimpan</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-5 relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
        <input
          type="text"
          placeholder="Cari no resi atau nama toko..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-11 pr-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
        />
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="text-center py-20 bg-zinc-900/50 rounded-2xl border border-zinc-800 border-dashed">
          <PackageX className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
          <p className="text-zinc-400">Belum ada riwayat retur.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEntries.map((entry, index) => (
            <div key={entry.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col shadow-sm">
              <div className="p-4 border-b border-zinc-800 flex justify-between items-start">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400">
                    {index + 1}
                  </div>
                  <div>
                    <h3 className="font-bold text-blue-400 text-sm">{entry.resi}</h3>
                    <p className="text-xs text-zinc-500">{entry.toko} · {entry.tanggal} {entry.jam}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(entry.id)}
                  className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors ml-2"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 flex-grow bg-zinc-950">
                <pre className="text-xs font-mono text-zinc-400 line-clamp-4 overflow-hidden whitespace-pre-wrap">
                  {entry.formattedText}
                </pre>
              </div>
              <div className="p-3 border-t border-zinc-800">
                <button
                  onClick={() => handleCopy(entry.formattedText)}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  <Copy className="w-4 h-4" />
                  Copy Laporan
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
