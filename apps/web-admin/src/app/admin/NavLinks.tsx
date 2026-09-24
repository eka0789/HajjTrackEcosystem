'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function NavLinks() {
  const pathname = usePathname();

  const links = [
    { name: 'Dashboard', href: '/admin' },
    { name: 'Live Monitoring', href: '/admin/monitoring' },
    { name: 'Jamaah', href: '/admin/jamaah' },
    { name: 'Gelang IoT', href: '/admin/iot' },
    { name: 'Kabar Jamaah', href: '/admin/updates' },
    { name: 'Bus & Armada', href: '/admin/armada' },
    { name: 'Laporan', href: '/admin/laporan' },
  ];

  return (
    <nav className="hidden md:flex items-center gap-6">
      {links.map((link) => {
        const isActive = link.href === '/admin'
          ? pathname === '/admin'
          : pathname.startsWith(link.href);

        return (
          <Link
            key={link.name}
            href={link.href}
            className={
              isActive
                ? 'text-white border-b-2 border-white pb-1 font-bold font-label-md text-label-md'
                : 'text-white/80 hover:text-white transition-colors font-label-md text-label-md'
            }
          >
            {link.name}
          </Link>
        );
      })}
    </nav>
  );
}
