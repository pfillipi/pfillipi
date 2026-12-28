import "@fontsource-variable/schibsted-grotesk/wght.css";
import type { Metadata } from "next";
import { Shell } from "@/components/Shell";
import "../globals.css";
import "./admin.css";

export const metadata: Metadata = { title: "Administração", robots: { index: false } };

export default function Layout({ children }: LayoutProps<"/admin">) {
  return (
    <Shell lang="pt-BR">
      <main className="band admin">{children}</main>
    </Shell>
  );
}
