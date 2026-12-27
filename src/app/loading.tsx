export default function Loading() {
  return (
    <main
      aria-label="Loading PixelMart"
      aria-busy="true"
      className="flex min-h-[65vh] items-center justify-center bg-[#f7f9fc] px-4"
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50">
          <span className="h-7 w-7 animate-spin rounded-full border-4 border-teal-100 border-t-teal-600" />
        </div>

        <h1 className="mt-6 text-xl font-extrabold text-[#101b32]">
          Preparing your experience
        </h1>

        <p className="mt-3 text-sm leading-7 text-slate-500">
          Please wait while PixelMart loads the page and its latest information.
        </p>

        <div className="mt-7 space-y-3">
          <div className="h-3 animate-pulse rounded-full bg-slate-100" />
          <div className="mx-auto h-3 w-4/5 animate-pulse rounded-full bg-slate-100" />
        </div>
      </div>
    </main>
  );
}
