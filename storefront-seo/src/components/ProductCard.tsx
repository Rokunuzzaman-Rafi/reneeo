import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Product } from '@/lib/types';
import { formatBDT, getProductImage } from '@/lib/api';

export function ProductCard({ product }: { product: Product }) {
  const img = getProductImage(product);

  return (
    <article className="group bg-[#f8f9fb] rounded-2xl border border-slate-200/70 overflow-hidden hover:border-slate-900/40 hover:-translate-y-1 hover:shadow-[0_20px_40px_-24px_rgba(15,23,42,0.18)] transition-all duration-500 flex flex-col">
      <Link
        href={`/products/${encodeURIComponent(product.id)}`}
        className="block relative aspect-[4/3] bg-white overflow-hidden"
      >
        <img
          src={img}
          alt={`${product.brand} ${product.name}`}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
        />
        {product.badge && (
          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-white/90 backdrop-blur-md text-slate-900 border border-slate-200">
            {product.badge}
          </span>
        )}
      </Link>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span>{product.brand}</span>
            <span>{product.warranty || 12}m Warranty</span>
          </div>
          <Link href={`/products/${encodeURIComponent(product.id)}`}>
            <h3 className="mt-1 font-medium text-base text-[#0a0a0a] tracking-tight group-hover:underline">
              {product.name}
            </h3>
          </Link>
          {product.chip && (
            <p className="text-xs text-slate-500 mt-0.5 truncate font-light">{product.chip}</p>
          )}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-200/70">
          <div className="flex items-baseline gap-2">
            <span className="font-mono font-semibold text-sm text-[#0a0a0a]">
              {formatBDT(product.price)}
            </span>
            {product.retail && product.retail > product.price && (
              <span className="text-[11px] text-slate-400 line-through font-mono">
                {formatBDT(product.retail)}
              </span>
            )}
          </div>
          <Link
            href={`/products/${encodeURIComponent(product.id)}`}
            aria-label={`View ${product.name}`}
            className="w-7 h-7 rounded-full border border-slate-300 group-hover:bg-[#0a0a0a] group-hover:border-[#0a0a0a] group-hover:text-white flex items-center justify-center text-slate-700 transition-all duration-300"
          >
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </article>
  );
}
