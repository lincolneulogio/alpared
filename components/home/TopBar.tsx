"use client";

import { MapPin, Phone, Mail } from "lucide-react";
import { useSiteSnapshot } from "@/lib/site/use-site";

function FacebookIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}
function InstagramIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}
function TiktokIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.77 1.52V6.76a4.85 4.85 0 0 1-1-.07z" />
    </svg>
  );
}

export function TopBar() {
  const { settings, content } = useSiteSnapshot();
  const phoneDigits = settings.whatsapp.replace(/\D/g, "");
  const socialLinks = [
    { href: content.facebook, label: "Facebook", icon: FacebookIcon },
    { href: content.instagram, label: "Instagram", icon: InstagramIcon },
    { href: content.tiktok, label: "TikTok", icon: TiktokIcon },
  ].filter((item) => item.href);
  return (
    <div className="hidden lg:flex bg-[#0d3d26] text-white/80 text-[12px] px-6 py-1.5">
      <div className="mx-auto w-full max-w-7xl flex items-center justify-between gap-4">
        {/* Left: location */}
        <div className="flex items-center gap-1.5">
          <MapPin size={12} className="text-[#EBA61A] shrink-0" />
          <span>{settings.address}</span>
        </div>

        {/* Right: phone + email + social */}
        <div className="flex items-center gap-4">
          <a href={`tel:+${phoneDigits}`} className="flex items-center gap-1.5 hover:text-white transition-colors">
            <Phone size={11} />
            <span>{content.contactPhone || `+${phoneDigits}`}</span>
          </a>
          <a href={`mailto:${content.contactEmail || settings.email}`} className="flex items-center gap-1.5 hover:text-white transition-colors">
            <Mail size={11} />
            <span>{content.contactEmail || settings.email}</span>
          </a>

          <div className="flex items-center gap-2 ml-1 border-l border-white/20 pl-3">
            {socialLinks.map(({ href, label, icon: Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="hover:text-white transition-colors"
              >
                <Icon />
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
