'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Copy, Trash2, Search, Filter } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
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

export default function HistoryPage() {
  const [entries, setEntries] = useState<ReturnEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Periksa apakah firebase sudah dikonfigurasi
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
      toast.error('Firebase belum dikonfigurasi. Tidak dapat memuat data.');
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
    toast.success('Berhasil disalin ke clipboard!');
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus data ini?')) return;
    
    try {
      await deleteDoc(doc(db, 'returns', id));
      toast.success('Data berhasil dihapus');
    } catch (error) {
      console.error(error);
      toast.error('Gagal menghapus data');
    }
  };

  const filteredEntries = entries.filter(entry => 
    entry.resi?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.toko?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-20 md:pb-8">
      <Toaster position="top-center" />
      
      {/* Navbar */}
      <nav className="bg-zinc-900 border-b border-zinc-800 p-4 sticky top-0 z-10 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <Link 
            href="/" 
            className="p-2 hover:bg-zinc-800 rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-xl font-bold">Riwayat Laporan</h1>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto p-4 py-6">
        {/* Search Bar */}
        <div className="mb-6 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-zinc-500" />
          </div>
          <input
            type="text"
            placeholder="Cari no resi atau nama toko..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
        </div>

        {/* Data List */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="text-center py-20 bg-zinc-900/50 rounded-xl border border-zinc-800 border-dashed">
            <Filter className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
            <p className="text-zinc-400">Belum ada riwayat retur atau pencarian tidak ditemukan.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredEntries.map((entry, index) => (
              <div key={entry.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden flex flex-col shadow-sm">
                <div className="p-4 border-b border-zinc-800 flex justify-between items-start">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 mt-0.5">
                      {index + 1}
                    </div>
                    <div>
                      <h3 className="font-bold text-blue-400">{entry.resi}</h3>
                      <p className="text-sm text-zinc-400">{entry.toko} • {entry.tanggal} {entry.jam}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDelete(entry.id)}
                    className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors ml-2"
                    title="Hapus"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="p-4 flex-grow bg-zinc-950">
                  <pre className="text-xs font-mono text-zinc-300 line-clamp-4 overflow-hidden text-ellipsis whitespace-pre-wrap">
                    {entry.formattedText}
                  </pre>
                </div>
                
                <div className="p-3 border-t border-zinc-800 bg-zinc-900">
                  <button
                    onClick={() => handleCopy(entry.formattedText)}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <Copy className="w-5 h-5" />
                    <span>Copy Laporan</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
