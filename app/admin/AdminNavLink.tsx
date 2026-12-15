"use client";

import Link, { useLinkStatus } from "next/link";

function Icon({ icon, label }: { icon: string; label: string }) {
  const { pending } = useLinkStatus();
  return pending
    ? <span className="admin-spinner" role="status" aria-label={`Loading ${label}`} />
    : <i className={`fas ${icon}`} aria-hidden="true" />;
}

export default function AdminNavLink({ view, active, icon, label }: {
  view: string;
  active: boolean;
  icon: string;
  label: string;
}) {
  return (
    <Link href={`/admin?view=${view}`} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
      <Icon icon={icon} label={label} />
      {label}
    </Link>
  );
}
