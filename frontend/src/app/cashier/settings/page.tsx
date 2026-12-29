"use client";

import jsQR from "jsqr";
import { ChangeEvent, useEffect, useState } from "react";
import { Check, ImagePlus, Save, ShieldCheck } from "lucide-react";
import { CashierShell } from "@/components/staff/CashierShellWithPassword";

const API = process.env.NEXT_PUBLIC_API_URL ?? "/api";

export default function QrisSettingsPage() {
  const [payload, setPayload] = useState("");
  const [merchant, setMerchant] = useState("Levain & Co.");
  const [updatedAt, setUpdatedAt] = useState("");
  const [imageName, setImageName] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [decoding, setDecoding] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const headers = () => ({ Accept: "application/json" });
  const merchantFromPayload = (value: string) => { let offset = 0; while (offset + 4 <= value.length - 8) { const tag = value.slice(offset, offset + 2); const size = Number(value.slice(offset + 2, offset + 4)); if (!/^\d{2}$/.test(tag) || !Number.isFinite(size)) break; const field = value.slice(offset + 4, offset + 4 + size); if (field.length !== size) break; if (tag === "59") return field.trim(); offset += 4 + size; } return ""; };

  const load = async () => {
    setError(""); setMessage("");
    const response = await fetch(`${API}/settings/qris`, { headers: headers(), cache: "no-store" });
    const result = await response.json().catch(() => null);
    if (!response.ok) { setLoaded(false); setError(result?.message ?? "Pengaturan QRIS gagal dimuat."); return; }
    setPayload(result.data.payload ?? ""); setMerchant(result.data.merchant_name ?? "Levain & Co."); setUpdatedAt(result.data.updated_at ?? "");
    setLoaded(true);
  };

  useEffect(() => { void load(); }, []);

  const decodeImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(""); setMessage(""); setImageName(file.name); setImagePreview(URL.createObjectURL(file)); setDecoding(true);
    try {
      const image = new Image(); const imageUrl = URL.createObjectURL(file); image.src = imageUrl;
      await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Gambar QRIS tidak bisa dibaca.")); });
      const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d"); if (!context) throw new Error("Browser tidak bisa memproses gambar QRIS.");
      context.drawImage(image, 0, 0); URL.revokeObjectURL(imageUrl);
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "attemptBoth" });
      if (!decoded?.data) throw new Error("QRIS tidak terbaca. Gunakan gambar QR yang tajam dan tidak terpotong.");
      setPayload(decoded.data); setMerchant(merchantFromPayload(decoded.data) || "Merchant tidak terbaca"); setMessage("QRIS berhasil dibaca dari gambar. Nama merchant mengikuti data di QRIS.");
    } catch (decodeError) { setError(decodeError instanceof Error ? decodeError.message : "QRIS gagal dibaca dari gambar."); }
    finally { setDecoding(false); event.target.value = ""; }
  };

  const save = async () => {
    setLoading(true); setMessage(""); setError("");
    const response = await fetch(`${API}/settings/qris`, { method: "PATCH", headers: { ...headers(), "Content-Type": "application/json" }, body: JSON.stringify({ payload: payload.trim(), merchant_name: merchant.trim() }) });
    const result = await response.json().catch(() => null);
    if (!response.ok) setError(result?.message ?? "QRIS gagal disimpan.");
    else { setMessage(result?.message ?? "Merchant QRIS aktif berhasil diperbarui."); setUpdatedAt(new Date().toISOString()); setLoaded(true); }
    setLoading(false);
  };

  const dateLabel = updatedAt ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(updatedAt)) : "Belum pernah disimpan";

  return <CashierShell title="Pengaturan QRIS"><div className="mx-auto max-w-4xl"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#527585]">Payment setup</p><h2 className="mt-2 text-3xl font-bold">Merchant QRIS aktif</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#7a858b]">Upload gambar QRIS merchant baru dari sini. Tidak perlu mengubah source code; order baru langsung memakai merchant yang terakhir disimpan.</p></div>{loaded && <span className="flex items-center gap-2 rounded-full bg-green-50 px-3 py-2 text-xs font-bold text-green-700"><Check size={15} /> Konfigurasi aktif</span>}</div><div className="mt-7 grid gap-5 lg:grid-cols-[.75fr_1.25fr]"><div className="rounded-2xl bg-[#17212b] p-6 text-white"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-[#f2c75c]"><ShieldCheck size={22} /></div><h3 className="mt-6 text-xl font-bold">Merchant yang dipakai checkout</h3><p className="mt-2 text-sm leading-6 text-white/65">QR pembayaran order berikutnya dibuat dari merchant yang aktif di sini.</p><div className="mt-8 border-t border-white/15 pt-5"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#f2c75c]">Merchant aktif</p><p className="mt-2 text-lg font-semibold">{loaded ? merchant : "Belum dimuat"}</p><p className="mt-1 text-xs text-white/55">Pembaruan: {loaded ? dateLabel : "-"}</p></div></div><div className="rounded-2xl border border-[#17212b]/10 bg-white p-5 md:p-7"><div><p className="text-sm font-bold">Data merchant terbaru</p><p className="mt-1 text-xs text-[#7a858b]">Upload QRIS baru dan simpan untuk menerapkannya pada order berikutnya.</p></div><div className="my-6 border-t border-[#17212b]/10" /><label className="block text-sm font-bold">Nama merchant terbaru<input value={merchant} readOnly placeholder="Nama dibaca dari QRIS" className="mt-2 w-full rounded-xl border border-[#17212b]/15 bg-[#f5f7f7] px-4 py-3 text-[#527585] outline-none" /></label><div className="mt-5 rounded-2xl border-2 border-dashed border-[#527585]/30 bg-[#f7faf9] p-5 text-center"><ImagePlus className="mx-auto text-[#527585]" size={27} /><p className="mt-3 text-sm font-bold">Upload gambar QRIS merchant</p><p className="mt-1 text-xs leading-5 text-[#7a858b]">Pilih gambar QRIS yang utuh, jelas, dan tidak blur.</p><label className="mt-4 inline-flex cursor-pointer items-center rounded-xl bg-[#527585] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#365563]">{decoding ? "Membaca QRIS..." : "Pilih gambar QRIS"}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={decodeImage} disabled={decoding} className="sr-only" /></label>{imageName && <p className="mt-3 truncate text-xs text-[#527585]">{imageName}</p>}{imagePreview && <img src={imagePreview} alt="Pratinjau QRIS" className="mx-auto mt-4 max-h-32 rounded-xl border border-[#17212b]/10 object-contain" />}</div><details className="mt-4 rounded-xl border border-[#17212b]/10 p-4"><summary className="cursor-pointer text-xs font-bold text-[#527585]">Input manual jika gambar gagal dibaca</summary><textarea value={payload} onChange={(event) => setPayload(event.target.value)} rows={5} placeholder="Tempel teks QRIS yang diawali 000201..." className="mt-3 w-full resize-y rounded-xl border border-[#17212b]/15 px-4 py-3 font-mono text-xs outline-none focus:border-[#527585]" /><p className="mt-2 text-xs leading-5 text-[#7a858b]">Payload adalah teks hasil decode QRIS. Gambar QR akan diubah menjadi teks secara otomatis saat di-upload.</p></details>{error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}{message && <p className="mt-4 flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700"><Check size={16} /> {message}</p>}<button onClick={save} disabled={loading || payload.trim().length < 30} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#17212b] px-5 py-3.5 font-bold text-white transition hover:bg-[#263844] disabled:opacity-40"><Save size={17} /> {loading ? "Menyimpan merchant..." : "Simpan merchant terbaru"}</button></div></div></div></CashierShell>;
}
