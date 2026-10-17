'use client';

import { useState } from 'react';
import { Sunrise, Copy, CheckCircle2, History } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import Link from 'next/link';

const MANPOWER_ROLES = [
  { key: 'adminGudang', label: 'Admin Gudang', target: 1 },
  { key: 'picking', label: 'Picking', target: 1 },
  { key: 'refill', label: 'Refill', target: 1 },
  { key: 'checker', label: 'Checker', target: 1 },
  { key: 'packing', label: 'Packing', target: 7 },
  { key: 'penerimaanBarang', label: 'Penerimaan Barang', target: 1 },
];

const KEBUTUHAN_ITEMS = [
  { key: 'kertasResi', label: 'Kertas Resi' },
  { key: 'bubbleWrap', label: 'Bubble Wrap' },
  { key: 'lakban', label: 'Lakban' },
  { key: 'polimailer', label: 'Polimailer' },
];

type StatusVal = 'Aman' | 'Tidak Aman';

interface FormState {
  pic: string;
  manpower: Record<string, string>;
  kebutuhan: Record<string, StatusVal>;
  kendala: string;
}

function generateOpening(form: FormState): string {
  const now = new Date();
  const tanggal = format(now, 'd MMM yyyy', { locale: id });
  const waktu = format(now, 'HH.mm');

  const manLines = MANPOWER_ROLES.map((r) => {
    const val = form.manpower[r.key] || '0';
    return `${r.label}: (${val}/${r.target})`;
  }).join('\n');

  const kebutuhanLines = KEBUTUHAN_ITEMS.map((item, i) => {
    const val = form.kebutuhan[item.key] || 'Aman';
    const alpha = String.fromCharCode(97 + i);
    return `${alpha}. ${item.label}:  ${val}`;
  }).join('\n');

  return `*Opening Gudang ${tanggal}*\n\nPIC: ${form.pic} Admin Gudang\nWaktu: ${waktu}\n\n*Jumlah Manpower*\n${manLines}\n\n*Kebutuhan (Aman/Tidak Aman)*\n${kebutuhanLines}\n\n*Kendala*: ${form.kendala || '-'}\n\nTerima Kasih`;
}

export default function OpeningPage() {
  const [form, setForm] = useState<FormState>({
    pic: 'Bagus',
    manpower: {},
    kebutuhan: {},
    kendala: '',
  });
  const [preview, setPreview] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const setManpower = (key: string, val: string) => {
    setForm((prev) => ({ ...prev, manpower: { ...prev.manpower, [key]: val } }));
  };

  const setKebutuhan = (key: string, val: StatusVal) => {
    setForm((prev) => ({ ...prev, kebutuhan: { ...prev.kebutuhan, [key]: val } }));
  };

  const handleGenerate = () => {
    if (!form.pic.trim()) {
      toast.error('Masukkan nama PIC terlebih dahulu');
      return;
    }
    const text = generateOpening(form);
    setPreview(text);
    setIsCopied(false);
    toast.success('Laporan opening dibuat!');
  };

  const handleSaveAndCopy = async () => {
    if (!preview) return;
    setIsSaving(true);
    try {
      if (process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
        await addDoc(collection(db, 'openings'), {
          ...form,
          formattedText: preview,
          createdAt: serverTimestamp(),
        });
      }
      await navigator.clipboard.writeText(preview);
      setIsCopied(true);
      toast.success('Laporan disimpan & disalin!');
    } catch (err) {
      console.error(err);
      toast.error('Gagal menyimpan atau menyalin');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center">
            <Sunrise className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Opening Gudang</h1>
            <p className="text-xs text-zinc-500">Laporan pembukaan shift & kondisi gudang</p>
          </div>
        </div>
        <Link
          href="/opening/history"
          className="flex items-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-sm font-medium transition-colors text-zinc-300"
        >
          <History className="w-4 h-4" />
          <span className="hidden sm:inline">Riwayat</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Form */}
        <div className="space-y-4" data-enter-container>
          {/* PIC */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                PIC (Nama Admin Gudang)
              </label>
              {form.pic !== 'Bagus' && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, pic: 'Bagus' }))}
                  className="text-[11px] text-amber-400 hover:text-amber-300 transition-colors"
                >
                  Reset ke Bagus
                </button>
              )}
            </div>
            <input
              id="pic-input"
              type="text"
              value={form.pic}
              onChange={(e) => setForm((p) => ({ ...p, pic: e.target.value }))}
              placeholder="Masukkan nama PIC..."
              className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all text-sm"
            />
          </div>

          {/* Manpower */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">
              Jumlah Manpower
            </label>
            <div className="space-y-3">
              {MANPOWER_ROLES.map((role) => (
                <div key={role.key} className="flex items-center justify-between gap-4">
                  <span className="text-sm text-zinc-300 flex-1">{role.label}</span>
                  <div className="flex items-center gap-2">
                    <input
                      id={`mp-${role.key}`}
                      type="number"
                      min="0"
                      max={role.target + 5}
                      value={form.manpower[role.key] || ''}
                      onChange={(e) => setManpower(role.key, e.target.value)}
                      placeholder="0"
                      className="w-16 px-2 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-center text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                    />
                    <span className="text-xs text-zinc-600">/ {role.target}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Kebutuhan */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">
              Kebutuhan Gudang
            </label>
            <div className="space-y-3">
              {KEBUTUHAN_ITEMS.map((item) => {
                const status: StatusVal = form.kebutuhan[item.key] || 'Aman';
                return (
                  <div key={item.key} className="flex items-center justify-between gap-4">
                    <span className="text-sm text-zinc-300 flex-1">{item.label}</span>
                    <div className="flex gap-2">
                      {(['Aman', 'Tidak Aman'] as StatusVal[]).map((opt) => (
                        <button
                          key={opt}
                          id={`kb-${item.key}-${opt.replace(' ', '')}`}
                          onClick={() => setKebutuhan(item.key, opt)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            status === opt
                              ? opt === 'Aman'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : 'bg-zinc-800 text-zinc-500 hover:bg-zinc-700'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Kendala */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
              Kendala (Opsional)
            </label>
            <textarea
              id="kendala-input"
              value={form.kendala}
              onChange={(e) => setForm((p) => ({ ...p, kendala: e.target.value }))}
              placeholder="Tulis kendala jika ada, atau biarkan kosong..."
              className="w-full h-24 px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all text-sm resize-none"
            />
          </div>

          <button
            id="generate-opening-btn"
            onClick={handleGenerate}
            className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-zinc-900 font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Sunrise className="w-5 h-5" />
            Generate Laporan Opening
          </button>
        </div>

        {/* Preview */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col">
          <h2 className="text-base font-semibold mb-4">Preview Laporan</h2>

          {preview ? (
            <>
              <div className="flex-grow bg-zinc-950 border border-zinc-800 rounded-xl p-4 mb-4 overflow-auto">
                <pre className="text-sm font-mono whitespace-pre-wrap text-zinc-300">
                  {preview}
                </pre>
              </div>
              <button
                id="save-copy-opening-btn"
                onClick={handleSaveAndCopy}
                disabled={isSaving}
                className={`w-full py-3 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 ${
                  isCopied
                    ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {isSaving ? 'Menyimpan...' : isCopied ? (
                  <><CheckCircle2 className="w-5 h-5" /> Tersalin!</>
                ) : (
                  <><Copy className="w-5 h-5" /> Simpan & Copy</>
                )}
              </button>
            </>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center text-zinc-500 border border-dashed border-zinc-700 rounded-xl p-8">
              <Sunrise className="w-12 h-12 mb-3 opacity-20" />
              <p className="text-sm text-center">Isi form dan klik <strong>Generate</strong> untuk melihat preview laporan.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
