'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ClipboardPaste, Save, FileText, History, CheckCircle2, PackageX } from 'lucide-react';
import toast from 'react-hot-toast';
import { parseSpreadsheetData, ReturnData } from '@/lib/parser';
import { generateWhatsAppTemplate } from '@/lib/format-wa';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, getDocs, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';

export default function ReturPage() {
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
      if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
        toast.error('Firebase belum dikonfigurasi di .env.local');
        setIsSaving(false);
        return;
      }

      await addDoc(collection(db, 'returns'), {
        ...parsedData,
        formattedText,
        createdAt: serverTimestamp()
      });

      const q = query(collection(db, 'returns'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      if (snapshot.docs.length > 100) {
        const docsToDelete = snapshot.docs.slice(100);
        for (const d of docsToDelete) {
          await deleteDoc(doc(db, 'returns', d.id));
        }
      }

      setIsSaved(true);
      toast.success('Data tersimpan! Siap di-copy.');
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

  const handleCopyOnly = () => {
    if (!formattedText) return;
    navigator.clipboard.writeText(formattedText);
    toast.success('Berhasil disalin!');
  };

  return (
    <div className="p-6 max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
            <PackageX className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Retur</h1>
            <p className="text-xs text-zinc-500">Format data retur ke template WhatsApp</p>
          </div>
        </div>
        <Link
          href="/retur/history"
          className="flex items-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-sm font-medium transition-colors text-zinc-300"
        >
          <History className="w-4 h-4" />
          <span className="hidden sm:inline">Riwayat</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Left Column - Input */}
        <div className="space-y-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <ClipboardPaste className="w-5 h-5 text-blue-400" />
              <h2 className="text-base font-semibold">Paste Data Spreadsheet</h2>
            </div>
            <textarea
              id="retur-input"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste baris dari spreadsheet di sini..."
              className="w-full h-52 bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm font-mono text-zinc-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
            <button
              id="proses-btn"
              onClick={handleProcess}
              disabled={isProcessing || !rawText.trim()}
              className="w-full mt-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
            >
              {isProcessing ? 'Memproses...' : 'Proses Data'}
            </button>
          </div>
        </div>

        {/* Right Column - Output */}
        <div className="space-y-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-lg min-h-[280px] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Preview WhatsApp</h2>
              {formattedText && (
                <button
                  onClick={handleCopyOnly}
                  className="text-xs text-zinc-400 hover:text-blue-400 transition-colors px-2 py-1 bg-zinc-800 rounded-lg"
                >
                  Copy saja
                </button>
              )}
            </div>

            {formattedText ? (
              <>
                <div className="flex-grow bg-zinc-950 border border-zinc-800 rounded-xl p-4 mb-4 overflow-auto">
                  <pre className="text-sm font-mono whitespace-pre-wrap text-zinc-300">
                    {formattedText}
                  </pre>
                </div>
                <button
                  id="save-btn"
                  onClick={handleSave}
                  disabled={isSaving || isSaved}
                  className={`w-full py-3 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 ${isSaved
                    ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                >
                  {isSaving ? 'Menyimpan...' : isSaved ? (
                    <><CheckCircle2 className="w-5 h-5" /> Tersimpan</>
                  ) : (
                    <><Save className="w-5 h-5" /> Simpan & Format</>
                  )}
                </button>
              </>
            ) : (
              <div className="flex-grow flex flex-col items-center justify-center text-zinc-500 border border-dashed border-zinc-700 rounded-xl p-8">
                <FileText className="w-12 h-12 mb-3 opacity-20" />
                <p className="text-sm text-center">Hasil generate akan muncul di sini setelah Anda memproses data.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
