"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { NAV_SECTIONS } from "@/shared/constants/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { cn } from "@/lib/utils";

interface MobileMenuProps {
  user: {
    permissions: string[];
    firstName?: string;
    lastName?: string;
    roleName?: string;
  };
}

export function MobileMenu({ user }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  if (pathname.startsWith("/agent")) {
    return null;
  }

  return (
    <div className="md:hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-gray-600 hover:text-gray-900"
        aria-label={isOpen ? "Fermer le menu" : "Ouvrir le menu"}
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/30" onClick={() => setIsOpen(false)} />
          <nav className="fixed bottom-0 left-0 top-14 z-50 flex w-72 flex-col overflow-y-auto border-r bg-white py-4">
            <div className="border-b border-gray-200 px-4 pb-4">
              <p className="text-sm font-medium text-gray-900">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-xs text-gray-500">{user.roleName}</p>
            </div>

            <div className="flex-1 pt-4">
            {NAV_SECTIONS.map((section) => {
              const visibleItems = section.items.filter((item) => user.permissions.includes(item.permission));
              if (visibleItems.length === 0) {
                return null;
              }

              return (
                <div key={section.label} className="mb-6">
                  <h3 className="mb-2 px-4 text-xs font-medium uppercase tracking-wider text-gray-500">{section.label}</h3>
                  {visibleItems.map((item) => {
                    const isActive = pathname.startsWith(item.href);
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setIsOpen(false)}
                        className={cn(
                          "flex items-center gap-3 px-4 py-2.5 text-sm",
                          isActive ? "bg-blue-50 font-medium text-blue-700" : "text-gray-700 hover:bg-gray-50",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              );
            })}
            </div>

            <div className="border-t border-gray-200 px-4 pt-4">
              <SignOutButton className="w-full" />
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
