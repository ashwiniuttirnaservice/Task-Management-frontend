import "./globals.css";
import "./modal.css";
import { AppProvider } from "@/context/AppContext";

export const metadata = {
    title: "Uttirna-TaskPilot | Team Lead Dashboard",
    description:
        "Team Lead Task Management Dashboard — track employee work, deadlines and daily progress.",
};

export const viewport = {
    width: "device-width",
    initialScale: 1,
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <head>
                {/* Fonts: Poppins (display) + Inter (body) + JetBrains Mono (data/numbers) */}
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body>
                <AppProvider>{children}</AppProvider>
            </body>
        </html>
    );
}
