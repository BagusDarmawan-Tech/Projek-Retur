export interface ReturnData {
  resi: string;
  jam: string;
  marketplace: string;
  toko: string;
  sku: string;
  status: string;
  alasan: string;
  packer: string;
  tanggal: string;
  raw?: string;
}

function parseTSVRow(text: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === '\t' && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseSpreadsheetData(rawText: string): ReturnData {
  const columns = parseTSVRow(rawText.trim());
  const len = columns.length;

  if (len >= 10) {
    // 1. Cek apakah kolom Kiri (Jam & Admin) tergabung
    const jamCol = columns[1] || "";
    const jamMatch = jamCol.match(/\d{2}[:.]\d{2}([:.]\d{2})?/);
    const jam = jamMatch ? jamMatch[0] : jamCol.trim();
    // Jika kolom 1 mengandung huruf/kata (nama admin), berarti tergabung
    const leftMerge = /[a-zA-Z]/.test(jamCol) ? 1 : 0;

    // 2. Cek apakah kolom Kanan (Packer & Tanggal) tergabung
    const lastCol = columns[len - 1] || "";
    const dateMatch = lastCol.match(/\d{2}\/\d{2}\/\d{4}$/);
    let tanggal = "";
    let packer = "";

    if (dateMatch) {
      tanggal = dateMatch[0];
      const removedDate = lastCol.replace(tanggal, '').trim();
      if (removedDate.length > 0) {
        packer = removedDate; // Tergabung
      } else {
        packer = columns[len - 2].trim(); // Terpisah
      }
    } else {
      tanggal = lastCol.trim();
      packer = columns[len - 2]?.trim() || "";
    }

    return {
      resi: columns[0].trim(),
      jam: jam,
      // Index didasarkan pada formasi 12 kolom standar, dikurangi 1 jika kolom kiri tergabung
      marketplace: columns[3 - leftMerge]?.trim() || "",
      toko: columns[4 - leftMerge]?.trim() || "",
      sku: columns[6 - leftMerge]?.trim() || "",
      status: columns[8 - leftMerge]?.trim() || "",
      alasan: columns[9 - leftMerge]?.trim() || "",
      packer: packer,
      tanggal: tanggal,
      raw: rawText,
    };
  }

  throw new Error(`Format tidak sesuai. Terdeteksi ${len} kolom, butuh minimal 10-12 kolom dari spreadsheet.`);
}
