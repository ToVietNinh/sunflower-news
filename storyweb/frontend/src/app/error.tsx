"use client";

export default function NewsroomError({ retry }: { retry: () => void }) {
  return (
    <section className="container-editorial space-y-4 py-16">
      <h1 className="font-display text-2xl font-bold">Newsroom data is temporarily unavailable</h1>
      <button type="button" onClick={retry} className="border border-black px-4 py-2 text-sm font-bold">
        Try again
      </button>
    </section>
  );
}
