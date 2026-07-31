export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-background px-4 py-10">
      <h1 className="mb-8 text-4xl font-bold tracking-tight text-primary">TaskBoard</h1>
      <div className="w-full max-w-[440px]">{children}</div>
    </div>
  );
}
