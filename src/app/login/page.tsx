import type { Metadata } from 'next';
import { LoginClient } from './LoginClient';

export const metadata: Metadata = {
  title: 'Log in or Create Account — Reneoo',
  description:
    'Sign in to your Reneoo account to track your refurbished device orders, manage Reneoo Care warranty claims, and access member rewards.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function LoginRoute() {
  return <LoginClient />;
}
