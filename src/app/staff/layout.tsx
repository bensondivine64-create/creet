import ConsoleNav from '@/components/console/ConsoleNav';

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <ConsoleNav />
    </>
  );
}
