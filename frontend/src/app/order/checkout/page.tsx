"use client";

import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";
import { ArrowLeft, ChevronRight, Check, Clock3, Coffee, ShoppingBag, Truck } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "/api";
type CartItem = { id: number; name: string; price: number; quantity: number; image?: string };
const rupiah = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

function CheckoutContent() {
  const search = useSearchParams();
  const table = search.get("table") || "";
  const source = search.get("source") || "website";
  const [items, setItems] = useState<CartItem[]>([]);
  const [name, setName] = useState("");
  const [qris, setQris] = useState<{ payload: string; order_code: string } | null>(null);
  const trackingCode = search.get("receipt");
  const [fulfillment, setFulfillment] = useState("");
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (!trackingCode) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    async function refresh() {
      try {
        const res = await fetch(`${API}/order-status/${encodeURIComponent(trackingCode!)}`, {
          cache: "no-store", signal: controller.signal
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!active) return;
        setRetrying(false);
        if (data.payment_status === "paid") {
          setPaymentConfirmed(true);
          setFulfillment(data.status);
          if (data.status === "completed") return;
        } else {
          setPaymentConfirmed(false);
        }
      } catch {
        if (active) setRetrying(true);
      }
      if (active) timer = setTimeout(refresh, 3000);
    }
    void refresh();
    return () => { active = false; controller.abort(); clearTimeout(timer); };
  }, [trackingCode]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      if (trackingCode) {
        const receipt = sessionStorage.getItem(`levain_receipt_${trackingCode}`);
        if (receipt) {
          const savedReceipt = JSON.parse(receipt);
          setItems(savedReceipt.items ?? []);
          setName(savedReceipt.name ?? "");
        }
        return;
      }
      const saved = sessionStorage.getItem("levain_cart");
      if (!saved) return;
      const cart: CartItem[] = JSON.parse(saved);
      fetch(`${API}/products`).then((response) => response.json()).then((result) => {
        const products = result.data ?? [];
        setItems(cart.map((item) => ({ ...item, image: products.find((product: { id: number }) => product.id === item.id)?.image })));
      }).catch(() => setItems(cart));
    } catch { setItems([]); }
  }, [trackingCode]);

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const backUrl = `/order?${source === "qr" ? "source=qr&" : ""}table=${encodeURIComponent(table)}`;

  const placeOrder = async () => {
    if (!table || !items.length || !name.trim()) { setError(!table ? "Nomor meja belum dipilih." : !name.trim() ? "Nama pemesan wajib diisi." : "Keranjang masih kosong."); return; }
    setLoading(true); setError("");
    try {
      const response = await fetch(`${API}/orders`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ table_id: Number(table), customer_name: name.trim(), total_price: total, customer_note: null, items: items.map((item) => ({ product_id: item.id, quantity: item.quantity, price: item.price })) }) });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message ?? "Pesanan gagal dikirim.");
      const created = result.data;
      const qrisResponse = await fetch(`${API}/orders/${created.id}/qris`);
      const qrisResult = await qrisResponse.json().catch(() => null);
      if (!qrisResponse.ok) throw new Error(qrisResult?.message ?? "Payload QRIS belum diatur di backend.");
      sessionStorage.setItem(`levain_receipt_${created.order_code}`, JSON.stringify({ name: name.trim(), items }));
      setQris(qrisResult.data); sessionStorage.removeItem("levain_cart");
    } catch (err) { setError(err instanceof Error ? err.message : "Backend belum berjalan."); } finally { setLoading(false); }
  };

  if (trackingCode) {
    const stage = !paymentConfirmed ? 0 : fulfillment === "completed" ? 4 : fulfillment === "ready" ? 3 : fulfillment === "preparing" ? 2 : 1;
    const titles = ["Menunggu konfirmasi.", "Pembayaran diterima.", "Pesanan sedang disiapkan.", "Pesanan siap diantar.", "Selamat menikmati."];
    const descriptions = [
      "Kasir sedang memeriksa pembayaran Anda. Silakan duduk santai, status akan diperbarui otomatis.",
      "Pembayaran sudah dikonfirmasi kasir. Pesanan Anda segera disiapkan.",
      "Kami sedang menyiapkan pesanan Anda.",
      "Pesanan Anda sudah siap dan sedang menuju meja Anda.",
      "Pesanan Anda selesai. Terima kasih sudah singgah di Levain & Co."
    ];
    const steps = ["Verifikasi", "Dikonfirmasi", "Disiapkan", "Diantar", "Selesai"];
    return <main className="min-h-screen bg-[#f7f5ef] px-4 pb-12 pt-8 text-[#263238] sm:px-6 sm:pt-12">
      <div className="mx-auto max-w-2xl">
        <Link href={backUrl} className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#527585]"><ArrowLeft size={16} /> Kembali ke menu</Link>
        <section className="overflow-hidden rounded-[2rem] border border-[#263238]/10 bg-white shadow-xl shadow-[#263238]/5">
          <div className="px-5 pb-7 pt-9 text-center sm:px-10 sm:pt-12" aria-live="polite">
            <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-full bg-[#e8f1ed] text-[#305c4b]">
              {stage === 0 ? <Clock3 size={34} /> : stage === 2 ? <Coffee size={34} /> : stage === 3 ? <Truck size={34} /> : <Check size={34} />}
            </div>
            <img src="/assets/levain-logo.jpg" alt="Levain & Co." className="mx-auto mb-4 h-12 w-32 rounded-lg object-contain" />
            <h1 className="mb-4 mt-3 font-serif text-4xl leading-tight sm:text-5xl">{titles[stage]}</h1>
            <p className="mx-auto max-w-md text-sm leading-7 text-[#718087]">{descriptions[stage]}</p>
            {retrying && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Koneksi terputus. Mencoba memuat status kembali…</p>}
          </div>
          <div className="px-5 sm:px-10">
            <div className="grid grid-cols-2 gap-4 rounded-2xl bg-[#f5f7f7] p-5">
              <div><p className="text-xs text-[#718087]">Kode pesanan</p><b className="mt-1 block break-all">{trackingCode}</b></div>
              <div className="text-right"><p className="text-xs text-[#718087]">Nomor meja</p><b className="mt-1 block">Meja #{table}</b></div>
              {name && <p className="col-span-2 border-t border-[#263238]/10 pt-3 text-sm">Atas nama <b className="break-words">{name}</b></p>}
            </div>
            <ol className="my-7 grid grid-cols-5 gap-1" aria-label="Tahap pesanan">
              {steps.map((label, index) => <li key={label} aria-current={index === stage ? "step" : undefined} className="text-center">
                <div className={`mx-auto mb-2 grid h-8 w-8 place-items-center rounded-full ${index <= stage ? "bg-[#305c4b] text-white" : "bg-[#edf0ed] text-[#89948b]"}`}>
                  {index < stage || (stage === steps.length - 1 && index === stage) ? <Check size={15} /> : <span className="h-2 w-2 rounded-full bg-current" />}
                </div>
                <span className={`text-[10px] sm:text-xs ${index === stage ? "font-bold text-[#305c4b]" : "text-[#718087]"}`}>{label}</span>
              </li>)}
            </ol>
            {!!items.length && <details className="border-y border-[#263238]/10 py-4">
              <summary className="cursor-pointer text-sm font-semibold">Ringkasan pesanan · {items.reduce((sum, item) => sum + item.quantity, 0)} item</summary>
              <div className="mt-4 space-y-4">{items.map(item => <div key={item.id} className="flex items-center gap-3">
                {item.image && <img src={item.image} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />}
                <div className="min-w-0 flex-1 text-sm"><p className="break-words">{item.name}</p><span className="text-xs text-[#718087]">Jumlah {item.quantity}</span></div>
                <b className="shrink-0 text-xs">{rupiah(item.price * item.quantity)}</b>
              </div>)}</div>
              <div className="mt-5 flex justify-between border-t border-[#263238]/10 pt-4 text-sm"><span>Total pesanan</span><b>{rupiah(total)}</b></div>
            </details>}
            <Link href={backUrl} className="my-6 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#305c4b] px-5 py-3 text-sm font-bold text-white"><ShoppingBag size={17} /> Kembali ke menu <ChevronRight size={16} /></Link>
          </div>
        </section>
      </div>
    </main>;
  }

  return <main className="order-page"><Link className="ghost-button" href={backUrl}><ArrowLeft size={16} /> Back to menu</Link><div className="mx-auto mt-8 max-w-3xl rounded-[2rem] border border-[#263238]/10 bg-white p-6 shadow-xl shadow-[#263238]/5 md:p-10"><div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#263238]/10 pb-6"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-[#527585]">Order summary</p><h1 className="mt-2 font-serif text-4xl text-[#263238]">Review your order</h1></div><div className="rounded-xl bg-[#e8f1f1] px-4 py-3 text-sm font-bold text-[#365563]">Table #{table}</div></div>{items.length ? <div className="mt-6 grid gap-3">{items.map((item) => <div className="flex items-center gap-4 rounded-2xl border border-[#263238]/8 p-3" key={item.id}><div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f3e4c9]"><img src={item.image || "/assets/products/salted-bread-sosis.png"} alt={item.name} className="h-full w-full object-cover" /></div><div className="min-w-0 flex-1"><b className="block truncate">{item.name}</b><span className="text-sm text-[#718087]">{item.quantity} × {rupiah(item.price)}</span></div><b>{rupiah(item.price * item.quantity)}</b></div>)}<div className="mt-4 flex items-center justify-between border-t border-[#263238]/10 pt-5 text-lg"><span className="font-semibold">Total pesanan</span><b>{rupiah(total)}</b></div></div> : <p className="py-10 text-center text-[#718087]">Keranjang masih kosong. Silakan kembali ke menu.</p>}<label className="mt-6 block text-sm font-bold text-[#263238]">Nama pemesan<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Contoh: Anggun" className="mt-2 w-full rounded-xl border border-[#263238]/15 px-4 py-3 font-normal outline-none focus:border-[#527585]" /></label>{error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}<button className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#305c4b] px-5 py-4 font-bold text-white transition hover:bg-[#244a3c] disabled:opacity-50" disabled={loading || !items.length || !!qris} onClick={placeOrder}>{loading ? "Menyiapkan QRIS..." : "Buat QR pembayaran"} <ChevronRight size={17} /></button>{qris && <div className="mt-7 rounded-2xl bg-[#f5f7f7] p-5 text-center"><p className="text-xs font-bold uppercase tracking-widest text-[#527585]">QR pembayaran {qris.order_code}</p><div className="mx-auto mt-4 w-fit rounded-2xl bg-white p-4"><QRCodeCanvas value={qris.payload} size={240} includeMargin /></div><p className="mt-4 text-sm text-[#718087]">Scan QR ini dan bayar tepat sebesar <b className="text-[#263238]">{rupiah(total)}</b>.</p><button onClick={() => { const url = new URL(window.location.href); url.searchParams.set("receipt", qris.order_code); window.location.replace(url.href); }} className="mt-4 rounded-xl bg-[#17212b] px-5 py-3 text-sm font-bold text-white">Saya sudah bayar</button></div>}</div></main>;
}

export default function CheckoutPage() { return <Suspense fallback={<main className="order-page"><h1>Loading checkout...</h1></main>}><CheckoutContent /></Suspense>; }
