'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, ShoppingBag, User, Menu, X } from 'lucide-react';
import { useStore } from '@/lib/store-context';
import { SITE_NAME } from '@/lib/api';

export function Navbar({ announcement }: { announcement?: string | null }) {
  const { cartCount, setDrawerOpen, user } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/products', label: 'Products' },
    { href: '/category/phones', label: 'Phones' },
    { href: '/category/laptops', label: 'MacBooks' },
    { href: '/journal', label: 'Journal' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200/70">
      {announcement && (
        <div className="bg-[#0a0a0a] text-white/90 text-[11px] font-normal py-1.5 px-4 text-center tracking-wide">
          {announcement}
        </div>
      )}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 group">
          <span className="w-6 h-6 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center font-bold text-[11px] tracking-tight">
            R
          </span>
          <span className="font-semibold text-[15px] tracking-tight text-[#0a0a0a]">
            {SITE_NAME}
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-xs tracking-wide">
          {navLinks.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`transition-colors ${
                  active ? 'text-[#0a0a0a] font-semibold' : 'text-slate-400 hover:text-[#0a0a0a] font-medium'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {searchOpen ? (
            <form onSubmit={handleSearch} className="hidden sm:flex items-center">
              <input
                type="search"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onBlur={() => { if (!search) setSearchOpen(false); }}
                placeholder="Search model..."
                className="w-44 px-3 py-1.5 text-xs border border-slate-300 rounded-full focus:outline-none focus:border-slate-900"
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="hidden sm:flex p-2 text-slate-500 hover:text-[#0a0a0a] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 stroke-[1.75]" />
            </button>
          )}

          <Link
            href="/account"
            aria-label="Account"
            className="hidden sm:flex items-center gap-1 p-2 text-slate-500 hover:text-[#0a0a0a] transition-colors text-xs font-medium"
          >
            <User className="w-4 h-4 stroke-[1.75]" />
            {user && <span>{user.name.split(' ')[0]}</span>}
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open bag"
            className="relative p-2 text-slate-700 hover:text-[#0a0a0a] transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 stroke-[1.75]" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0a0a0a] text-white text-[9px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          <Link
            href="/products"
            className="hidden sm:inline-flex items-center justify-center px-4 py-1.5 border border-[#0a0a0a] text-[12px] font-medium text-[#0a0a0a] hover:bg-[#0a0a0a] hover:text-white transition-colors"
          >
            Buy now
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Menu"
            className="md:hidden p-1.5 text-slate-700"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-5 py-4 space-y-3">
          <form onSubmit={handleSearch}>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search iPhone, MacBook..."
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl"
            />
          </form>
          <div className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
            {navLinks.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setMobileOpen(false)} className="py-1">
                {l.label}
              </Link>
            ))}
            <Link href="/account" onClick={() => setMobileOpen(false)} className="py-1">
              Account
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
