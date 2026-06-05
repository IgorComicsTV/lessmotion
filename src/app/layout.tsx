import type {Metadata} from 'next';
import './styles.css';

export const metadata: Metadata = {
  title: 'Less Motion',
  description: 'Localhost long-form video generation workspace'
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
