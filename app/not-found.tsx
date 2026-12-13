import Link from "next/link";
import { Arrow, Nav } from "@/components/Brand";

export default function NotFound() {
  return (
    <>
      <Nav />
      <main className="wrap page-plain" style={{ paddingTop: "14vh", minHeight: "70svh" }}>
        <h1>Такого разбора нет</h1>
        <p className="sub">Проверьте ссылку или разберите переписку заново. Это займёт 15 секунд.</p>
        <Link className="btn btn-primary" href="/" style={{ marginTop: 32 }}>
          Проверить переписку
          <Arrow />
        </Link>
      </main>
    </>
  );
}
