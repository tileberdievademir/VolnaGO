import React from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

function getBackdropForRoute(pathname: string): string {
  if (pathname.startsWith('/organizations')) {
    return '/images/bg/ambient-lake.jpg';
  }
  if (pathname.startsWith('/events') || pathname.startsWith('/dashboard')) {
    return '/images/bg/ambient-dawn.jpg';
  }
  return '/images/bg/hero-bishkek.jpg';
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const backdropSrc = getBackdropForRoute(pathname);

  return (
    <div className="relative flex min-h-screen flex-col text-ink transition-colors duration-300">
      {/* Soft blurred real-world photography backdrop tailored per section */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--surface-page)]"
      >
        <img
          key={backdropSrc}
          src={backdropSrc}
          alt=""
          className="h-full w-full scale-110 object-cover opacity-30 blur-2xl saturate-125 transition-opacity duration-500 dark:opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#eef2ff]/88 via-[#f8fafc]/84 to-[#fff7ed]/84 dark:from-[#090d18]/92 dark:via-[#0f172a]/88 dark:to-[#1e1b4b]/80" />
      </div>

      <Navbar />
      <main className="relative z-0 flex-1">{children}</main>
      <Footer />
    </div>
  );
}
