'use client';

import { type AnchorHTMLAttributes, useEffect, useState } from 'react';
import NextLink from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

export interface Route {
  path: string;
  query: URLSearchParams;
}

const parseHash = (): Route | null => {
  if (typeof window === 'undefined') return null;
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return null;
  const [p, q = ''] = raw.split('?');
  const cleanPath = p.startsWith('/') ? p.replace(/\/+$/, '') || '/' : `/${p.replace(/\/+$/, '')}`;
  return { path: cleanPath, query: new URLSearchParams(q) };
};

export function useRoute(): Route {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const nextQuery = searchParams ? new URLSearchParams(searchParams.toString()) : new URLSearchParams();

  const [route, setRoute] = useState<Route>({ path: pathname, query: nextQuery });

  useEffect(() => {
    const update = () => {
      const hashRoute = parseHash();
      if (hashRoute) {
        setRoute((prev) => {
          if (prev.path !== hashRoute.path) {
            window.scrollTo({ top: 0, behavior: 'instant' });
          }
          return hashRoute;
        });
      } else {
        setRoute({ path: pathname, query: nextQuery });
      }
    };

    update();
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    return () => {
      window.removeEventListener('hashchange', update);
      window.removeEventListener('popstate', update);
    };
  }, [pathname, searchParams]);

  return route;
}

export const navigate = (to: string) => {
  if (typeof window !== 'undefined') {
    if (window.location.hash || to.startsWith('#') || window.location.pathname === '/') {
      const targetHash = to.startsWith('#') ? to : `#${to}`;
      window.location.hash = targetHash;
    } else {
      window.location.href = to;
    }
  }
};

export const scrollToId = (id: string) => {
  if (typeof document !== 'undefined') {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

export function Link({
  to,
  children,
  onClick,
  ...rest
}: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const href = to.startsWith('/') ? to : `#${to}`;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick(e);
  };

  return (
    <NextLink href={href} onClick={handleClick} {...rest}>
      {children}
    </NextLink>
  );
}

export const PAGES = [
  { to: '/', label: 'Home' },
  { to: '/products', label: 'Products' },
  { to: '/servicing', label: 'Servicing' },
  { to: '/exchange', label: 'Exchange / Sell' },
  { to: '/blog', label: 'Blog' },
];

export const ACCOUNT_LINKS = [
  { to: '/account', label: 'Dashboard', icon: 'grid', sub: 'Overview, rewards & protection' },
  { to: '/account/orders', label: 'My Orders', icon: 'box', sub: 'Track, reorder & invoices' },
  { to: '/account/details', label: 'Account Details', icon: 'user', sub: 'Profile, addresses & security' },
];
