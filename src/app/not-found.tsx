import Link from "next/link";
import { ArrowLeft, CloudOff } from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-panel max-w-md rounded-3xl p-10 text-center">
        <div className="glass-tile mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-tealglass-500">
          <CloudOff className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-extrabold text-charcoal-900">404</h1>
        <p className="mt-2 text-sm font-medium text-charcoal-700" dir="rtl">
          الصفحة التي تبحث عنها غير موجودة أو تم نقلها.
        </p>
        <p className="mt-1 text-xs text-taupe-600">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link href="/" className="btn-royal mt-6 inline-flex">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Portfolio / الرئيسية</span>
        </Link>
      </div>
    </main>
  );
}
