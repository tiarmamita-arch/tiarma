import './globals.css';

export const metadata = {
  title: 'ChatGPT Mini App',
  description: 'Chat sederhana menggunakan OpenAI API',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}