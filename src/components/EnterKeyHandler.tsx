'use client';

import { useEffect } from 'react';

/**
 * EnterKeyHandler
 * Menangani navigasi input menggunakan tombol Enter:
 * - Menekan 'Enter' pada input akan otomatis memindahkan kursor ke input berikutnya secara urut.
 * - Menekan 'Shift + Enter' akan memindahkan kursor ke input sebelumnya.
 * - Textarea tidak dipengaruhi agar tetap bisa membuat baris baru.
 * - Tombol, submit, checkbox, dsb. tidak dipengaruhi.
 * - Form dengan 1 input (seperti login PIN atau search) tetap berjalan normal.
 * - Mencegah scroll mouse wheel mengubah angka pada input bertipe number tanpa sengaja.
 */
export default function EnterKeyHandler() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Hanya tangkap tombol Enter tanpa kombinasi Ctrl/Alt/Meta
      if (e.key !== 'Enter' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.defaultPrevented) return;

      const target = e.target as HTMLElement | null;
      if (!target || target.tagName !== 'INPUT') return;

      const input = target as HTMLInputElement;

      // Abaikan tombol submit, button, checkbox, dsb.
      const ignoredTypes = ['submit', 'button', 'reset', 'checkbox', 'radio', 'file', 'image'];
      if (ignoredTypes.includes(input.type)) return;

      // Abaikan jika input memiliki attribute opt-out
      if (input.getAttribute('data-enter-ignore') === 'true') return;

      // Cari pembungkus terdekat (container data-enter-container, form, main, atau body)
      const container =
        input.closest('[data-enter-container]') ||
        input.closest('form') ||
        input.closest('main') ||
        document.body;

      // Ambil semua elemen input & textarea yang aktif dan terlihat
      const candidates = Array.from(
        container.querySelectorAll<HTMLElement>(
          'input:not([type="hidden"]):not([disabled]):not([readonly]), textarea:not([disabled]):not([readonly])'
        )
      );

      const focusables = candidates.filter((el) => {
        if (el.getAttribute('aria-hidden') === 'true') return false;
        if (el instanceof HTMLInputElement && ignoredTypes.includes(el.type)) return false;
        // Pastikan elemen terlihat di layar
        return el.getClientRects().length > 0;
      });

      // Jika hanya ada 1 input dalam container ini (misal login pin, single search), biarkan default
      if (focusables.length <= 1) return;

      const currentIndex = focusables.indexOf(input);
      if (currentIndex === -1) return;

      if (e.shiftKey) {
        // Shift + Enter -> Pindah ke input sebelumnya
        if (currentIndex > 0) {
          e.preventDefault();
          const prev = focusables[currentIndex - 1];
          prev.focus();
          if (prev instanceof HTMLInputElement) {
            try {
              prev.select();
            } catch {}
          }
        }
      } else {
        // Enter -> Pindah ke input berikutnya
        if (currentIndex < focusables.length - 1) {
          e.preventDefault();
          const next = focusables[currentIndex + 1];
          next.focus();
          if (next instanceof HTMLInputElement) {
            try {
              next.select();
            } catch {}
          }
        }
      }
    };

    // Cegah scroll mouse wheel mengubah angka saat kursor berada di input number
    const handleWheel = (e: WheelEvent) => {
      if (document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'number') {
        document.activeElement.blur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('wheel', handleWheel, { passive: true });

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('wheel', handleWheel);
    };
  }, []);

  return null;
}
