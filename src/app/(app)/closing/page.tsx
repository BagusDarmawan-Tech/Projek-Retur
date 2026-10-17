'use client';

import { useState, useEffect } from 'react';
import { Sunset, Copy, CheckCircle2, History, RefreshCw, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import Link from 'next/link';

interface FormState {
  pic: string;
  jumlahOrderDicetak: string;
  jumlahPesananDikirim: string;
  pendingBawaan: string;
  pendingTerselesaikan: string;
  pendingTambahan: string;
  kendalaUtama: string;
  downloadTandaTerima: string;
  listPending: string;
  returTerbuka: string;
}

function generateClosing(form: FormState): string {
  const now = new Date();
  const tanggal = format(now, 'd MMM yyyy', { locale: id }).toUpperCase();
  const waktu = format(now, 'HH.mm');

  const sisaPending = Math.max(
    0,
    parseInt(form.pendingBawaan || '0') - parseInt(form.pendingTerselesaikan || '0')
  );
  const totalPending =
    sisaPending + parseInt(form.pendingTambahan || '0');

  const listPendingFormatted = form.listPending
    ? `\n${form.listPending
        .split('\n')
        .filter((l) => l.trim())
        .map((l) => `* ${l.trim().replace(/^\*\s*/, '')}`)
        .join('\n')}\n`
    : '\n-\n';

  return `*Closing Gudang ${tanggal}*

PIC: ${form.pic} admin
Waktu: ${waktu}

1. Jumlah Total Order yang Dicetak: ${form.jumlahOrderDicetak || '0'}
2. Jumlah Pesanan Dikirim: ${form.jumlahPesananDikirim || '0'}
3. Status Resi Pending Barang di Hari Sebelumnya:
* Pending Bawaan Hari Sebelumnya: ${form.pendingBawaan || '0'}
* Pending Terselesaikan Hari Ini: ${form.pendingTerselesaikan || '0'}
* Sisa Pending Bawaan: ${sisaPending}
4. Jumlah Tambahan Pending Hari Ini: ${form.pendingTambahan || '0'}
5. Jumlah Total Pending Hari Ini: ${totalPending}
6. Kendala Utama: ${form.kendalaUtama || '-'}
7. Download Tanda Terima: ${form.downloadTandaTerima || 'Belum'}
8. List Pending:
"${listPendingFormatted}"

9. Jumlah Retur Terbuka Hari Ini
${form.pic} :  ${form.returTerbuka || '0'}

Terima Kasih`;
}

interface FieldProps {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  hint?: React.ReactNode;
}

function Field({ label, id: inputId, value, onChange, type = 'text', placeholder, hint }: FieldProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="block text-xs text-zinc-500">{label}</label>
        {hint}
      </div>
      <input
        id={inputId}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || '0'}
        className="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all"
      />
    </div>
  );
}

export default function ClosingPage() {
  const [form, setForm] = useState<FormState>({
    pic: 'Bagus',
    jumlahOrderDicetak: '',
    jumlahPesananDikirim: '',
    pendingBawaan: '',
    pendingTerselesaikan: '',
    pendingTambahan: '',
    kendalaUtama: '',
    downloadTandaTerima: 'Sudah',
    listPending: '',
    returTerbuka: '',
  });
  const [preview, setPreview] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [todayResiTotal, setTodayResiTotal] = useState<number | null>(null);
  const [todayReturTotal, setTodayReturTotal] = useState<number | null>(null);
  const [userEditedFields, setUserEditedFields] = useState<{ [key: string]: boolean }>({});

  const set = (key: keyof FormState) => (v: string) => {
    setUserEditedFields((prev) => ({ ...prev, [key]: true }));
    setForm((p) => ({ ...p, [key]: v }));
  };

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) return;

    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const todayFormatted = format(new Date(), 'dd/MM/yyyy');
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    // 1. Fetch Total Resi Hari Ini
    const qResi = query(collection(db, 'resi'), where('date', '==', todayStr));
    const unsubResi = onSnapshot(
      qResi,
      (snap) => {
        const totalResi = snap.docs.reduce((sum, d) => sum + (Number(d.data().jumlah) || 0), 0);
        setTodayResiTotal(totalResi);
        setForm((prev) => {
          if (!userEditedFields['jumlahOrderDicetak']) {
            return { ...prev, jumlahOrderDicetak: totalResi.toString() };
          }
          return prev;
        });
      },
      (err) => console.error('Error fetching today resi:', err)
    );

    // 2. Fetch Total Retur Hari Ini
    const qRetur = query(collection(db, 'returns'), orderBy('createdAt', 'desc'));
    const unsubRetur = onSnapshot(
      qRetur,
      (snap) => {
        let countToday = 0;
        snap.docs.forEach((d) => {
          const data = d.data();
          const createdDate = data.createdAt?.toDate ? data.createdAt.toDate() : null;
          const isTodayDate = createdDate && createdDate >= startOfDay;
          const isTodayString = data.tanggal === todayFormatted;
          if (isTodayDate || isTodayString) {
            countToday += 1;
          }
        });
        setTodayReturTotal(countToday);
        setForm((prev) => {
          if (!userEditedFields['returTerbuka']) {
            return { ...prev, returTerbuka: countToday.toString() };
          }
          return prev;
        });
      },
      (err) => console.error('Error fetching today retur:', err)
    );

    return () => {
      unsubResi();
      unsubRetur();
    };
  }, [userEditedFields]);

  const handleGenerate = () => {
    if (!form.pic.trim()) {
      toast.error('Masukkan nama PIC terlebih dahulu');
      return;
    }
    const text = generateClosing(form);
    setPreview(text);
    setIsCopied(false);
    toast.success('Laporan closing dibuat!');
  };

  const handleSaveAndCopy = async () => {
    if (!preview) return;
    setIsSaving(true);
    try {
      if (process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
        await addDoc(collection(db, 'closings'), {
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

  const sisaPending = Math.max(
    0,
    parseInt(form.pendingBawaan || '0') - parseInt(form.pendingTerselesaikan || '0')
  );
  const totalPending = sisaPending + parseInt(form.pendingTambahan || '0');

  return (
    <div className="p-6 max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-rose-500/10 rounded-xl flex items-center justify-center">
            <Sunset className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Closing Gudang</h1>
            <p className="text-xs text-zinc-500">Laporan penutupan shift harian</p>
          </div>
        </div>
        <Link
          href="/closing/history"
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
                PIC
              </label>
              {form.pic !== 'Bagus' && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, pic: 'Bagus' }))}
                  className="text-[11px] text-rose-400 hover:text-rose-300 transition-colors"
                >
                  Reset ke Bagus
                </button>
              )}
            </div>
            <input
              id="closing-pic"
              type="text"
              value={form.pic}
              onChange={(e) => set('pic')(e.target.value)}
              placeholder="Nama admin..."
              className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all text-sm"
            />
          </div>

          {/* Order & Pengiriman */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">
              Data Order
            </label>
            <div className="space-y-3">
              <Field
                label="Jumlah Total Order Dicetak"
                id="order-dicetak"
                value={form.jumlahOrderDicetak}
                onChange={set('jumlahOrderDicetak')}
                type="number"
                hint={
                  todayResiTotal !== null ? (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, jumlahOrderDicetak: todayResiTotal.toString() }))}
                      className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1 transition-colors"
                      title="Klik untuk sinkronkan dengan total resi hari ini"
                    >
                      <Sparkles className="w-3 h-3" />
                      Auto: {todayResiTotal} resi hari ini
                    </button>
                  ) : null
                }
              />
              <Field label="Jumlah Pesanan Dikirim" id="pesanan-dikirim" value={form.jumlahPesananDikirim} onChange={set('jumlahPesananDikirim')} type="number" />
            </div>
          </div>

          {/* Pending */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">
              Status Pending
            </label>
            <div className="space-y-3">
              <Field label="Pending Bawaan Hari Sebelumnya" id="pending-bawaan" value={form.pendingBawaan} onChange={set('pendingBawaan')} type="number" />
              <Field label="Pending Terselesaikan Hari Ini" id="pending-selesai" value={form.pendingTerselesaikan} onChange={set('pendingTerselesaikan')} type="number" />
              <Field label="Tambahan Pending Hari Ini" id="pending-tambahan" value={form.pendingTambahan} onChange={set('pendingTambahan')} type="number" />
              {/* Auto-calculated */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-800">
                <div className="bg-zinc-950 rounded-xl p-3 text-center">
                  <p className="text-xs text-zinc-500 mb-1">Sisa Pending</p>
                  <p className="text-xl font-bold text-amber-400">{sisaPending}</p>
                </div>
                <div className="bg-zinc-950 rounded-xl p-3 text-center">
                  <p className="text-xs text-zinc-500 mb-1">Total Pending</p>
                  <p className="text-xl font-bold text-red-400">{totalPending}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Detail lainnya */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">
              Detail Lainnya
            </label>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1.5">Kendala Utama</label>
                <input
                  id="kendala-utama"
                  type="text"
                  value={form.kendalaUtama}
                  onChange={(e) => set('kendalaUtama')(e.target.value)}
                  placeholder="Tulis kendala atau -"
                  className="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1.5">Download Tanda Terima</label>
                <div className="flex gap-2">
                  {['Sudah', 'Belum'].map((opt) => (
                    <button
                      key={opt}
                      id={`tanda-terima-${opt}`}
                      onClick={() => set('downloadTandaTerima')(opt)}
                      className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                        form.downloadTandaTerima === opt
                          ? opt === 'Sudah'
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
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs text-zinc-500">Jumlah Retur Terbuka</label>
                  {todayReturTotal !== null && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, returTerbuka: todayReturTotal.toString() }))}
                      className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1 transition-colors"
                      title="Klik untuk sinkronkan dengan total retur hari ini"
                    >
                      <Sparkles className="w-3 h-3" />
                      Auto: {todayReturTotal} hari ini
                    </button>
                  )}
                </div>
                <input
                  id="retur-terbuka"
                  type="number"
                  value={form.returTerbuka}
                  onChange={(e) => set('returTerbuka')(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1.5">List Pending (satu per baris)</label>
                <textarea
                  id="list-pending"
                  value={form.listPending}
                  onChange={(e) => set('listPending')(e.target.value)}
                  placeholder={`PIGEON-BPP-WN-240-LUMBA\nBUMBUBUNDA-FATOIL-BEEF-100ML`}
                  rows={4}
                  className="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all font-mono resize-none"
                />
              </div>
            </div>
          </div>

          <button
            id="generate-closing-btn"
            onClick={handleGenerate}
            className="w-full py-3 bg-rose-500 hover:bg-rose-400 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Sunset className="w-5 h-5" />
            Generate Laporan Closing
          </button>
        </div>

        {/* Preview */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col lg:sticky lg:top-6 lg:self-start">
          <h2 className="text-base font-semibold mb-4">Preview Laporan</h2>

          {preview ? (
            <>
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 mb-4 overflow-auto max-h-[500px]">
                <pre className="text-sm font-mono whitespace-pre-wrap text-zinc-300">
                  {preview}
                </pre>
              </div>
              <button
                id="save-copy-closing-btn"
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
            <div className="flex-grow flex flex-col items-center justify-center text-zinc-500 border border-dashed border-zinc-700 rounded-xl p-8 min-h-[200px]">
              <Sunset className="w-12 h-12 mb-3 opacity-20" />
              <p className="text-sm text-center">Isi form dan klik <strong>Generate</strong> untuk melihat preview laporan.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
