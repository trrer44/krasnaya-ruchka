import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Красная ручка, на главную">
      <span className="brand-mark" aria-hidden>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 12.8l4.6 4.4L19.5 6.8" />
        </svg>
      </span>
      Красная ручка
    </Link>
  );
}

// Шапка сайта: одна на все страницы
export function Nav({ children }: { children?: React.ReactNode }) {
  return (
    <header className="nav">
      <div className="wrap nav-in">
        <Brand />
        <nav className="nav-links" aria-label="Основное меню">
          {children}
        </nav>
      </div>
    </header>
  );
}

// Обведённое от руки слово или цифра: красная ручка рисует круг один раз при загрузке
export function PenCircle({ className = "" }: { className?: string }) {
  return (
    <svg className={`pen-circle ${className}`} viewBox="0 0 220 90" preserveAspectRatio="none" aria-hidden>
      <path
        d="M118 8 C 176 6, 214 22, 212 46 C 210 74, 160 86, 104 84 C 46 82, 6 70, 8 44 C 10 20, 52 8, 112 9 C 140 10, 158 14, 170 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        pathLength={1}
      />
    </svg>
  );
}

export function Arrow() {
  return (
    <svg className="arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
