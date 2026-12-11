"use client";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return <div role="alert" className="panel p-6">
    <h1 className="text-lg font-bold">Data gagal dimuat</h1>
    <p className="mb-4 mt-1 text-sm text-muted">Coba lagi untuk memuat ruang kerja.</p>
    <button type="button" onClick={reset} className="btn btn-primary">Coba lagi</button>
  </div>;
}
