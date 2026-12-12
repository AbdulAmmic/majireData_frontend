"use client";

import { API_BASE_URL } from "@/config";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export type SupportContact = { whatsapp: string | null; display: string | null; greeting: string };

// Loaded once per page load and shared by every component that shows the number.
let pending: Promise<SupportContact | null> | null = null;

export function loadSupportContact(force = false): Promise<SupportContact | null> {
    if (!pending || force) {
        pending = fetch(`${API_BASE_URL}/api/support/contact`)
            .then((r) => r.json())
            .then((j) => (j?.success ? (j.data as SupportContact) : null))
            .catch(() => null);
    }
    return pending;
}

export function useSupportContact() {
    const [contact, setContact] = useState<SupportContact | null>(null);
    useEffect(() => {
        let alive = true;
        loadSupportContact().then((c) => { if (alive) setContact(c); });
        return () => { alive = false; };
    }, []);
    return contact;
}

export function whatsappLink(c: SupportContact) {
    return `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(c.greeting)}`;
}

export function WhatsAppIcon({ className = "w-6 h-6" }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
            <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35zM12.05 21.5h-.01a9.45 9.45 0 0 1-4.82-1.32l-.35-.21-3.58.94.96-3.49-.23-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.22 4.25-9.47 9.48-9.47a9.4 9.4 0 0 1 6.7 2.78 9.4 9.4 0 0 1 2.77 6.7c0 5.22-4.25 9.47-9.47 9.47zm8.06-17.53A11.33 11.33 0 0 0 12.05.63C5.77.63.66 5.74.66 12.02c0 2.01.52 3.97 1.52 5.69L.56 23.4l5.82-1.53a11.37 11.37 0 0 0 5.67 1.44h.01c6.28 0 11.39-5.11 11.39-11.39 0-3.04-1.18-5.9-3.34-8.05z" />
        </svg>
    );
}

// Floating "chat on WhatsApp" button on customer pages. Hidden until an admin sets the number.
export default function WhatsAppButton() {
    const pathname = usePathname() || "";
    const contact = useSupportContact();
    const [hover, setHover] = useState(false);

    if (pathname.startsWith("/admin") || !contact?.whatsapp) return null;

    return (
        <a
            href={whatsappLink(contact)}
            target="_blank"
            rel="noopener noreferrer"
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            aria-label={`Chat with us on WhatsApp: ${contact.display}`}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[#25D366] text-white shadow-lg shadow-green-900/20 hover:bg-[#1ebe5b] transition-all pl-3 pr-3 py-3 sm:pr-4"
        >
            <WhatsAppIcon className="w-7 h-7 flex-shrink-0" />
            <span className={`text-sm font-semibold whitespace-nowrap ${hover ? "inline" : "hidden"} sm:inline`}>
                {contact.display}
            </span>
        </a>
    );
}
