import './globals.css';

export const metadata = {
  title: 'Ranking de señales · AI Radar',
  description: 'Explora las señales de AI Radar por impacto, captura y fuente.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
