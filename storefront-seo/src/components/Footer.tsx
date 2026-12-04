import React from 'react';
import Link from 'next/link';
import { SITE_NAME, SITE_TAGLINE } from '@/lib/api';

export function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-24">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center font-bold text-[11px]">
              R
            </span>
            <span className="font-semibold text-[#0a0a0a] text-sm">{SITE_NAME}</span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed font-light">{SITE_TAGLINE}</p>
          <p className="text-[11px] text-slate-400">
            House 18, Road 27, Dhanmondi, Dhaka 1209
          </p>
        </div>

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-3">
            Catalog
          </h3>
          <ul className="space-y-2 text-xs text-slate-600">
            <li><Link href="/products" className="hover:text-[#0a0a0a]">All Devices</Link></li>
            <li><Link href="/category/phones" className="hover:text-[#0a0a0a]">Phones</Link></li>
            <li><Link href="/category/laptops" className="hover:text-[#0a0a0a]">MacBooks</Link></li>
            <li><Link href="/category/tablets" className="hover:text-[#0a0a0a]">iPads</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-3">
            Editorial
          </h3>
          <ul className="space-y-2 text-xs text-slate-600">
            <li><Link href="/journal" className="hover:text-[#0a0a0a]">Tech Lab Journal</Link></li>
            <li><Link href="/account" className="hover:text-[#0a0a0a]">Account &amp; Orders</Link></li>
            <li><Link href="/checkout" className="hover:text-[#0a0a0a]">Bag Checkout</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-3">
            Standard
          </h3>
          <ul className="space-y-2 text-xs text-slate-500 font-light">
            <li>40-Point Lab Diagnostics</li>
            <li>90%+ Certified Battery Health</li>
            <li>Up to 24-Month Warranty</li>
            <li>7-Day Instant Replacement</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-5 px-5 text-center text-[11px] text-slate-400">
        &copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
      </div>
    </footer>
  );
}
