import Navbar from '@/components/Navbar';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-zinc-950">
      <Navbar />
      <main className="flex-1 flex flex-col pb-20 md:pb-0 overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
