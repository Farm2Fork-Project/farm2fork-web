"use client";

import type { TopBarProps } from "./types";
import { useLanguage } from "./LanguageContext";
import { Avatar } from "@/components/account/Avatar";
import NotificationBell from "@/components/NotificationBell";
import { BrandMark } from "@/components/BrandLogo";

export default function TopBar({
  activeTab,
  setActiveTab,
  email,
}: TopBarProps) {
  const { t, language } = useLanguage();
  const urdu = language === "ur";
  const tabs = [
    { tab: "shipments", label: t("topbar.shipments") },
    { tab: "earnings", label: urdu ? "آمدنی" : "Earnings" },
    { tab: "scan", label: t("topbar.trace") },
    { tab: "feed", label: t("farmer.tab.feed") },
  ] as const;

  return (
    <header className="topbar">
      <div className="topbar-logo">
        <BrandMark />
        <h2>{t("app.title")}</h2>
      </div>
      <nav
        className="topbar-nav"
        aria-label={urdu ? "ٹرانسپورٹر" : "Transporter"}
      >
        {tabs.map(({ tab, label }) => (
          <button
            key={tab}
            type="button"
            className={`topbar-link${activeTab === tab ? " active" : ""}`}
            aria-current={activeTab === tab ? "page" : undefined}
            onClick={() => setActiveTab(tab)}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className="topbar-right">
        <NotificationBell role="transporter" />
        <a className="topbar-user" href="/account"
          aria-label={[urdu ? "آپ کا اکاؤنٹ" : "Your account", email].filter(Boolean).join(" · ")}>
          <Avatar user={{ email }} size={36} />
          <span className="topbar-user-info"><span className="topbar-user-role">{email}</span></span>
        </a>
      </div>
    </header>
  );
}
