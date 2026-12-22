import { Logo } from "@/components/logo";

/** Pages reached from emailed links. Unlike sign-in, they work whether or not you're signed in. */
export default function AccountLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-6xl px-5 py-5 sm:px-8">
        <Logo />
      </header>
      <main className="flex flex-1 justify-center px-5 pt-6 pb-16 sm:pt-12">
        <div className="w-full max-w-[30rem]">{children}</div>
      </main>
    </div>
  );
}
