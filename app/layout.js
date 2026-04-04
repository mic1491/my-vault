import './globals.css';

export const metadata = {
  title: 'My Vault - Secure Password Manager',
  description: 'Client-side encrypted password manager.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-TW">
      <body>{children}</body>
    </html>
  );
}
