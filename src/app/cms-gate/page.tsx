import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getOwnerSessionFromCookies } from "@/lib/auth";
import { ADMIN_GATE_HEADER, deriveAdminGateToken, safeEqual } from "@/lib/security";
import { getPortfolioData } from "@/lib/storage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner Console",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default async function HiddenCmsGatePage() {
  const expectedToken = await deriveAdminGateToken();
  const headerStore = await headers();
  const providedToken = headerStore.get(ADMIN_GATE_HEADER) ?? "";

  if (!expectedToken || !providedToken || !safeEqual(providedToken, expectedToken)) {
    notFound();
  }

  const session = await getOwnerSessionFromCookies();
  if (!session) {
    return <AdminLoginForm />;
  }

  const data = await getPortfolioData();
  return <AdminDashboard initialData={data} />;
}
