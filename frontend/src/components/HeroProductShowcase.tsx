"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
type Product = { id: number; name: string; image: string; category: string };
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

function ProductVisual({ src, alt }: { src: string; alt: string }) {
  const [cleanSrc, setCleanSrc] = useState(src);
  useEffect(() => {
    setCleanSrc(src);
    if (!src.startsWith("data:image/")) return;
    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d"); if (!context) return;
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height); const data = pixels.data;
      const corners = [0, (canvas.width - 1) * 4, (canvas.height - 1) * canvas.width * 4, ((canvas.height - 1) * canvas.width + canvas.width - 1) * 4];
      if (corners.some((index) => data[index + 3] < 10)) return;
      const background = corners.reduce((sum, index) => ({ r: sum.r + data[index], g: sum.g + data[index + 1], b: sum.b + data[index + 2] }), { r: 0, g: 0, b: 0 });
      background.r /= 4; background.g /= 4; background.b /= 4;
      for (let index = 0; index < data.length; index += 4) {
        const distance = Math.hypot(data[index] - background.r, data[index + 1] - background.g, data[index + 2] - background.b);
        if (distance < 100) data[index + 3] = 0;
        else if (distance < 170) data[index + 3] = Math.round(((distance - 100) / 70) * data[index + 3]);
      }
      context.putImageData(pixels, 0, 0); setCleanSrc(canvas.toDataURL("image/png"));
    };
    image.src = src;
  }, [src]);
  return <img src={cleanSrc} alt={alt} className="hero-arc-image" />;
}

export default function HeroProductShowcase() {
  const [products, setProducts] = useState<Product[]>([]); const [active, setActive] = useState(0); const [ready, setReady] = useState(false);
  useEffect(() => { let mounted = true; fetch(API + "/products").then((response) => response.json()).then((result) => { const items = (result.data ?? []).filter((item: { is_available?: boolean; image?: string }) => item.is_available !== false && item.image).map((item: { id: number; name: string; image: string; category?: { name?: string } | string }) => ({ id: item.id, name: item.name, image: item.image, category: typeof item.category === "string" ? item.category : item.category?.name ?? "Freshly baked" })); if (mounted) { setProducts(items); setReady(true); } }).catch(() => { if (mounted) { setProducts([]); setReady(true); } }); return () => { mounted = false; }; }, []);
  useEffect(() => { if (!products.length) return; const timer = window.setInterval(() => setActive((current) => (current + 1) % products.length), 4200); return () => window.clearInterval(timer); }, [products.length]);
  const move = (step: number) => setActive((current) => (current + step + products.length) % products.length);
  const position = (index: number) => { const difference = (index - active + products.length) % products.length; if (difference === 0) return "center"; if (difference === 1) return "right"; if (difference === products.length - 1) return "left"; return "hidden"; };
  return <div className="relative mx-auto h-[430px] w-full max-w-[620px] md:h-[570px]"><div className={"hero-arc-carousel " + (ready ? "is-ready" : "")}>{products.map((product, index) => <article key={product.id} className={"hero-arc-card " + position(index)}><div className="hero-arc-image-wrap"><ProductVisual src={product.image} alt={product.name} /></div><p className="mt-3 truncate text-center text-xs font-bold text-[#263238]">{product.name}</p><p className="mt-1 text-center text-[9px] uppercase tracking-widest text-[#9b7923]">{product.category}</p></article>)}</div><div className="hero-arc-controls"><button type="button" onClick={() => move(-1)} className="hero-arc-button" aria-label="Produk sebelumnya"><ChevronLeft size={18} /></button><div className="hero-arc-dots">{products.map((product, index) => <button type="button" key={product.id} onClick={() => setActive(index)} className={"hero-arc-dot " + (index === active ? "active" : "")} aria-label={"Tampilkan " + product.name} />)}</div><button type="button" onClick={() => move(1)} className="hero-arc-button" aria-label="Produk berikutnya"><ChevronRight size={18} /></button></div></div>;
}
