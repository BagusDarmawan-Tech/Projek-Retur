import { ReturnData } from "./parser";
import { format } from "date-fns";

export function generateWhatsAppTemplate(data: ReturnData): string {
  const today = format(new Date(), 'dd/MM/yyyy');

  // Mengambil tanggal "18/05" dari "18/05/2026"
  const shortDate = data.tanggal.substring(0, 5);

  return `UNBOXING PAKET RETURN

- Tanggal Unboxing: ${today}
- Jam Unboxing: ${data.jam}
- Marketplace: ${data.marketplace}
- Nama Toko: ${data.toko}
- No Resi: ${data.resi}
- Kode SKU: ${data.sku}
- Sesuai/ Tidak Sesuai: ${data.status}
- Alasan Tidak Sesuai: ${data.alasan}
- Nama Packer: ${data.packer} (${shortDate})`;
}
