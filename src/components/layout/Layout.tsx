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
        <div className="absolute inset-0 bg-gradient-to-br from-[#f0f9ff]/88 via-[#f8fafc]/85 to-[#fffbeb]/82 dark:from-[#07101c]/92 dark:via-[#0b192c]/88 dark:to-[#082f49]/80" />
      </div>

      <Navbar />
      <main className="relative z-0 flex-1">{children}</main>
      <Footer />
    </div>
  );
}
