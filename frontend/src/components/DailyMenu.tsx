"use client";

import Image from "next/image";
import { ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";

type Product = { id: number; name: string; image?: string; category?: { name?: string } | string };
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export default function DailyMenu() {
  const [products, setProducts] = useState<Product[]>([]);
  useEffect(() => { fetch(`${API}/products`).then((response) => response.json()).then((result) => { const items = (result.data ?? []).filter((item: Product & { is_available?: boolean }) => item.is_available !== false && item.image).slice(0, 3); setProducts(items); }).catch(() => setProducts([])); }, []);
  return <div className="mt-12 grid gap-5 md:grid-cols-3">{products.map((product) => <article className="group overflow-hidden rounded-2xl border border-[#263238]/10 bg-white" key={product.id}><div className="relative h-64 overflow-hidden bg-[#e7dfd0]"><Image src={product.image!} alt={product.name} fill className="object-cover transition duration-700 group-hover:scale-110" /></div><div className="flex items-center justify-between p-5"><div><p className="text-[10px] font-bold uppercase tracking-widest text-[#527585]">{typeof product.category === "string" ? product.category : product.category?.name ?? "Menu"}</p><h3 className="mt-2 font-serif text-2xl">{product.name}</h3></div><ShoppingBag size={18} className="text-[#527585]" /></div></article>)}</div>;
}
