import "./globals.css";
export const metadata = {
  title: "DefendIt · Project defense lab",
  description:
    "Practice explaining your code, tracing dependencies and defending decisions.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
