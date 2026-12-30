import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "@/styles/globals.scss";
import { ToastProvider } from "@/contexts/ToastContext";
import { AdFormProvider, CommunityMembershipProvider } from "@/contexts";
import { AuthProvider } from "@/components";

// Tipografías Hive (Manual de Marca, edición 2026)
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap"
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap"
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["500"],
  display: "swap"
});

export const metadata = {
  title: "hive",
  description: "La red donde el sector inmobiliario trabaja en serio.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es-AR" data-scroll-behavior="smooth">
      <body className={`${jakarta.variable} ${inter.variable} ${mono.variable}`}>
        <AuthProvider>
          <ToastProvider>
            <CommunityMembershipProvider>
              <AdFormProvider>
                {children}
              </AdFormProvider>
            </CommunityMembershipProvider>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
