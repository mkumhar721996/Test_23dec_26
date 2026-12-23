import { greeting } from "@/lib/greeting";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-3xl font-bold">{greeting("world")}</h1>
      <p className="mt-2 text-slate-600">The web app shell is running.</p>
    </main>
  );
}
