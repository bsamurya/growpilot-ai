import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = {title:'GrowPilot AI | Your Business, Powered by AI',description:'AI agents, CRM and business growth automation for Indian businesses.'};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
