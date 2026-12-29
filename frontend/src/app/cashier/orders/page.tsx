"use client";

import Link from "next/link";
import { Bell, Check, ChevronRight, Clock3, Eye, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CashierShell } from "@/components/staff/CashierShellWithPassword";
import "./dashboard-fixes.css";

type Detail = { id: number; quantity: number; subtotal: number; product?: { name: string; image?: string } };
type Order = { id: number; code: string; table: string; time: string; total: number; status: string; payment_status?: string; customer_name?: string; customer_note?: string; details?: Detail[] };
type ApiOrder = { id: number; order_code: string; table_id: number; created_at: string; total_price: number; status: string; payment_status?: string; customer_name?: string; details?: Detail[]; customer_note?: string };

const API = process.env.NEXT_PUBLIC_API_URL ?? "/api";
const tabs = ["All", "New", "Preparing", "Ready", "Completed"];
const rupiah = (value: number) => `Rp ${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

const mapOrder = (item: ApiOrder): Order => ({
  id: item.id,
  code: item.order_code,
  table: String(item.table_id),
  time: new Date(item.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
  total: item.total_price,
  status: item.status.charAt(0).toUpperCase() + item.status.slice(1),
  payment_status: item.payment_status,
  customer_name: item.customer_name,
  details: item.details,
  customer_note: item.customer_note,
});

export default function CashierOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState("All");
  const [selected, setSelected] = useState<Order | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [live, setLive] = useState(false);
  const orderParam = useSearchParams().get("order");
  const knownIds = useRef<Set<number>>(new Set());
  const firstLoad = useRef(true);

  const loadOrders = async (announce = false) => {
    try {
      const response = await fetch(`${API}/orders`, { cache: "no-store", headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Order request failed");
      const result = await response.json();
      const mapped = (result.data ?? []).map(mapOrder) as Order[];
      const fresh = mapped.filter((item) => !knownIds.current.has(item.id));
      if (announce && !firstLoad.current && fresh.length) {
        setNotice(`${fresh.length} pesanan baru masuk${fresh.length === 1 ? "" : " sekaligus"}.`);
        document.title = `(${fresh.length}) Pesanan baru - Levain & Co.`;
        window.setTimeout(() => { document.title = "Order board - Levain & Co."; }, 6000);
      }
      knownIds.current = new Set(mapped.map((item) => item.id));
      firstLoad.current = false;
      setOrders(mapped);
      setLive(true);
    } catch {
      setLive(false);
    }
  };

  useEffect(() => {
    loadOrders();
    const timer = window.setInterval(() => loadOrders(true), 4000);
    const refreshWhenVisible = () => { if (document.visibilityState === "visible") loadOrders(true); };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refreshWhenVisible); };
  }, []);

  useEffect(() => {
    const onDemo = async (event: KeyboardEvent) => {
      if (!event.ctrlKey || !event.shiftKey || event.key.toLowerCase() !== "d") return;
      const id = window.prompt("Demo payment untuk Order ID:");
      if (!id) return;
      const response = await fetch(`${API}/orders/${id}/demo-payment`, { method: "PATCH", headers: { Accept: "application/json" } });
      if (response.ok) { alert("Demo payment berhasil. Tidak ada uang asli yang diproses."); loadOrders(); }
      else alert("Demo payment nonaktif di backend.");
    };
    window.addEventListener("keydown", onDemo);
    return () => window.removeEventListener("keydown", onDemo);
  }, []);

  const filtered = useMemo(() => tab === "All" ? orders : orders.filter((order) => order.status === tab), [orders, tab]);
  const completed = orders.filter((item) => item.status === "Completed");
  const completedTotal = completed.reduce((sum, order) => sum + order.total, 0);

  const showDetail = async (order: Order) => {
    setSelected(order); setDetailLoading(true);
    try {
      const response = await fetch(`${API}/orders/${order.id}`);
      if (response.ok) {
        const result = await response.json();
        setSelected({ ...order, details: result.data.details, customer_name: result.data.customer_name, payment_status: result.data.payment_status, customer_note: result.data.customer_note });
      }
    } finally { setDetailLoading(false); }
  };

  useEffect(() => {
    const order = orders.find((item) => String(item.id) === orderParam);
    if (order && !selected) void showDetail(order);
  }, [orders, orderParam]);

  const confirmPayment = async (order: Order) => {
    const response = await fetch(`${API}/orders/${order.id}/payment`, { method: "PATCH", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ payment_method: "qris" }) });
    if (response.ok) {
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, payment_status: "paid" } : item));
      setSelected((current) => current?.id === order.id ? { ...current, payment_status: "paid" } : current);
    }
  };

  const advance = async (order: Order) => {
    if (order.payment_status !== "paid") return;
    await fetch(`${API}/orders/${order.id}/advance`, { method: "PATCH" }).catch(() => undefined);
    const next = order.status === "New" ? "Preparing" : order.status === "Preparing" ? "Ready" : "Completed";
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status: next } : item));
    setSelected((current) => current?.id === order.id ? { ...current, status: next } : current);
  };

  const stageLabel = (status: string) => status === "New" ? "Mulai siapkan" : status === "Preparing" ? "Tandai siap" : "Selesaikan pesanan";

  return <CashierShell title="Order board"><div className="flex items-end justify-between gap-4"><div><h2 className="text-2xl font-bold tracking-tight">Good morning, Cashier.</h2><p className="mt-1 text-sm text-[#7a858b]">Cek pembayaran dan kelola pesanan dari meja customer.</p></div><div className="relative grid h-10 w-10 place-items-center rounded-full border border-[#17212b]/10 bg-white text-[#66727a]"><Bell size={17} />{notice && <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-white" />}</div></div>{notice && <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-800"><span className="flex items-center gap-2"><Bell size={16} />{notice}</span><button onClick={() => { setNotice(""); document.title = "Order board - Levain & Co."; }} className="rounded-lg px-2 py-1 text-xs font-bold hover:bg-orange-100">Tutup</button></div>}<div className="mt-4 flex items-center gap-2 text-xs text-[#7a858b]"><span className={`h-2 w-2 rounded-full ${live ? "bg-green-500" : "bg-red-500"}`} />{live ? "Live - memperbarui otomatis setiap 4 detik" : "Koneksi order terputus, mencoba lagi..."}</div><div className="mt-7 grid gap-4 md:grid-cols-3"><Stat label="Pesanan baru" value={String(orders.filter((item) => item.status === "New").length)} tone="orange" /><Stat label="Sedang diproses" value={String(orders.filter((item) => item.status === "Preparing").length)} tone="blue" /><Stat label="Selesai hari ini" value={`${completed.length} - ${rupiah(completedTotal)}`} tone="green" /></div><div className="mt-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#527585]">Live operations</p><h2 className="mt-2 text-3xl font-bold tracking-tight">Pesanan masuk</h2></div><Link href="/cashier/history" className="text-sm font-semibold text-[#527585]">Lihat rekap <ChevronRight className="inline" size={15} /></Link></div><div className="mt-5 flex gap-2 overflow-x-auto pb-2">{tabs.map((item) => <button key={item} onClick={() => setTab(item)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === item ? "bg-[#17212b] text-white" : "border border-[#17212b]/10 bg-white text-[#66727a]"}`}>{item} <span className="ml-1 text-xs opacity-60">{item === "All" ? orders.length : orders.filter((order) => order.status === item).length}</span></button>)}</div><div className="overflow-hidden rounded-2xl border border-[#17212b]/10 bg-white">{filtered.length === 0 ? <div className="p-12 text-center text-[#8a9499]">Belum ada pesanan pada status ini.</div> : filtered.map((order) => <div className="grid gap-4 border-b border-[#17212b]/7 px-5 py-5 last:border-0 md:grid-cols-[1.1fr_.7fr_.8fr_1fr_auto] md:items-center" key={order.id}><div><b>{order.code}</b><p className="mt-1 text-xs text-[#7a858b]">{order.customer_name || "Tanpa nama"} - Meja #{order.table}</p></div><span className="flex items-center gap-1 text-sm text-[#7a858b]"><Clock3 size={14} />{order.time}</span><b>{rupiah(order.total)}</b><span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${order.payment_status === "paid" ? "bg-green-50 text-green-700" : "bg-orange-50 text-orange-700"}`}>{order.payment_status === "paid" ? "Sudah dibayar" : "Cek pembayaran"}</span><div className="flex items-center gap-2"><button onClick={() => showDetail(order)} className="grid h-9 w-9 place-items-center rounded-xl border border-[#17212b]/10 text-[#527585] transition hover:bg-[#f0f2f2]" title="Lihat detail pesanan" aria-label={`Lihat detail ${order.code}`}><Eye size={16} /></button>{order.status !== "Completed" ? <button disabled={order.payment_status !== "paid"} onClick={() => advance(order)} className="rounded-xl bg-[#527585] px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">{stageLabel(order.status)} <ChevronRight className="inline" size={13} /></button> : <span className="flex items-center gap-1 text-sm font-semibold text-green-700"><Check size={17} /> Selesai</span>}</div></div>)}</div>{selected && <div className="fixed inset-0 z-40 overflow-y-auto bg-[#17212b]/50 p-4 sm:grid sm:place-items-center" onClick={() => setSelected(null)}><div className="my-4 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:my-0 sm:p-7" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#527585]">Order detail</p><h3 className="mt-2 text-3xl font-bold">{selected.code}</h3><p className="mt-1 text-sm text-[#7a858b]">{selected.customer_name || "Tanpa nama"} - Meja #{selected.table} - {selected.time}</p></div><button onClick={() => setSelected(null)}><X size={18} /></button></div><div className="mt-6 grid gap-2 border-y border-[#17212b]/10 py-4">{detailLoading ? <p className="text-sm text-[#7a858b]">Memuat detail pesanan...</p> : selected.details?.length ? selected.details.map((detail) => <div className="flex items-center justify-between gap-3 rounded-xl bg-[#f5f7f7] px-3 py-3" key={detail.id}><div className="flex min-w-0 items-center gap-3"><div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-[#f3e4c9]"><img src={detail.product?.image || "/assets/products/salted-bread-sosis.png"} alt="" className="h-full w-full object-cover" /></div><span className="truncate">{detail.product?.name ?? "Produk"} x {detail.quantity}</span></div><b>{rupiah(detail.subtotal)}</b></div>) : <p className="text-sm text-[#7a858b]">Detail produk belum tersedia untuk order ini.</p>}</div><div className="mt-5 flex items-center justify-between text-lg"><b>Total</b><b>{rupiah(selected.total)}</b></div><div className={`mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${selected.payment_status === "paid" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-800"}`}>{selected.payment_status === "paid" ? "Pembayaran sudah dikonfirmasi." : "Cek transaksi QRIS merchant, lalu konfirmasi manual."}</div>{selected.payment_status !== "paid" && <button onClick={() => confirmPayment(selected)} className="mt-4 w-full rounded-xl bg-[#305c4b] px-5 py-3 text-sm font-bold text-white">Konfirmasi sudah dibayar</button>}<button onClick={() => advance(selected)} disabled={selected.status === "Completed" || selected.payment_status !== "paid"} className="mt-3 w-full rounded-xl bg-[#17212b] px-5 py-3 text-sm font-bold text-white disabled:opacity-40">{selected.status === "Completed" ? "Order sudah selesai" : stageLabel(selected.status)}</button></div></div>}</CashierShell>;
}

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) { const colors: Record<string, string> = { orange: "bg-orange-50 text-orange-600", blue: "bg-cyan-50 text-cyan-700", green: "bg-green-50 text-green-700" }; return <div className="rounded-2xl border border-[#17212b]/10 bg-white p-5"><p className="text-xs text-[#7a858b]">{label}</p><b className="mt-4 block text-3xl tracking-tight">{value}</b><span className={`mt-3 inline-block rounded-full px-2 py-1 text-[10px] font-bold ${colors[tone]}`}>Updated just now</span></div>; }
