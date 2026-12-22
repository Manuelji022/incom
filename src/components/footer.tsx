export function Footer({ label }: { label: string }) {
  return (
    <footer className="flex min-h-[67px] w-full shrink-0 items-center justify-center border-t border-border-strong bg-page page-frame py-4 text-center text-primary-foreground">
      <p className="m-0 text-caption">
        {label}{" "}
        <a
          className="relative rounded-xs underline-offset-4 before:absolute before:-inset-3.5 before:content-[''] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-border-focus"
          href="https://manuelji.dev/"
          target="_blank"
          rel="noreferrer"
        >
          Manuelji
        </a>
      </p>
    </footer>
  );
}
