'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ClipboardPaste, Save, FileText, History, CheckCircle2 } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { parseSpreadsheetData, ReturnData } from '@/lib/parser';
import { generateWhatsAppTemplate } from '@/lib/format-wa';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, getDocs, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';

export default function InputPage() {
  const [rawText, setRawText] = useState('');
  const [parsedData, setParsedData] = useState<ReturnData | null>(null);
  const [formattedText, setFormattedText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const handleProcess = () => {
    if (!rawText.trim()) {
      toast.error('Masukkan data spreadsheet terlebih dahulu');
      return;
    }

    setIsProcessing(true);
    try {
      const data = parseSpreadsheetData(rawText);
      setParsedData(data);
      setFormattedText(generateWhatsAppTemplate(data));
      setIsSaved(false);
      toast.success('Data berhasil diproses!');
    } catch (error: any) {
      toast.error(error.message || 'Gagal memproses data');
      setParsedData(null);
      setFormattedText('');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSave = async () => {
    if (!parsedData || !formattedText) return;

    setIsSaving(true);
    try {
      // Periksa apakah firebase sudah dikonfigurasi
      if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
        toast.error('Firebase belum dikonfigurasi di .env.local');
        setIsSaving(false);
        return;
      }

      // Simpan data baru
      await addDoc(collection(db, 'returns'), {
        ...parsedData,
        formattedText,
        createdAt: serverTimestamp()
      });

      // Cleanup: batasi maksimal 100 data
      const q = query(collection(db, 'returns'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      if (snapshot.docs.length > 100) {
        const docsToDelete = snapshot.docs.slice(100);
        for (const d of docsToDelete) {
          await deleteDoc(doc(db, 'returns', d.id));
        }
      }

      setIsSaved(true);
      toast.success('Data siap di copy!');
      setRawText('');
      setParsedData(null);
      setFormattedText('');
    } catch (error) {
      console.error(error);
      toast.error('Gagal menyimpan data ke database');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Toaster position="top-center" />

      {/* Navbar */}
      <nav className="bg-zinc-900 border-b border-zinc-800 p-4 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold">Return Formatter</h1>
          </div>
          <Link
            href="/history"
            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm font-medium transition-colors"
          >
            <History className="w-4 h-4" />
            <span>Riwayat</span>
          </Link>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto p-4 py-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column - Input */}
        <div className="space-y-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <ClipboardPaste className="w-5 h-5 text-blue-500" />
              <h2 className="text-lg font-semibold">Paste Data Spreadsheet</h2>
            </div>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste baris dari spreadsheet di sini..."
              className="w-full h-48 bg-zinc-950 border border-zinc-800 rounded-lg p-4 text-sm font-mono text-zinc-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
            <button
              onClick={handleProcess}
              disabled={isProcessing || !rawText.trim()}
              className="w-full mt-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              {isProcessing ? 'Memproses...' : 'Proses Data'}
            </button>
          </div>
        </div>

        {/* Right Column - Output */}
        <div className="space-y-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-lg h-full flex flex-col">
            <h2 className="text-lg font-semibold mb-4">Preview WhatsApp</h2>

            {formattedText ? (
              <>
                <div className="flex-grow bg-zinc-950 border border-zinc-800 rounded-lg p-4 mb-4 overflow-auto">
                  <pre className="text-sm font-mono whitespace-pre-wrap text-zinc-300">
                    {formattedText}
                  </pre>
                </div>
                <button
                  onClick={handleSave}
                  disabled={isSaving || isSaved}
                  className={`w-full py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${isSaved
                    ? 'bg-emerald-600/20 text-emerald-500 border border-emerald-500/30'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                >
                  {isSaving ? 'Menyimpan...' : isSaved ? (
                    <><CheckCircle2 className="w-5 h-5" /> Tersimpan</>
                  ) : (
                    <><Save className="w-5 h-5" /> Buat jadi format</>
                  )}
                </button>
              </>
            ) : (
              <div className="flex-grow flex flex-col items-center justify-center text-zinc-500 border border-dashed border-zinc-700 rounded-lg p-8">
                <FileText className="w-12 h-12 mb-3 opacity-20" />
                <p className="text-sm text-center">Hasil generate akan muncul di sini setelah Anda memproses data.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
