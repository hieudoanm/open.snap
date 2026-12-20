import type { Metadata } from 'next';
import Link from 'next/link';
import type { FC } from 'react';

export const metadata: Metadata = {
  title: 'Page not found',
};

const NotFoundPage: FC = () => (
  <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
    <p className="text-primary text-sm font-medium tracking-wide uppercase">
      404
    </p>
    <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
    <p className="text-base-content/70 max-w-md text-sm">
      The page you are looking for does not exist or has moved.
    </p>
    <Link href="/" className="btn btn-primary btn-sm">
      Back to Open Snap
    </Link>
  </div>
);

export default NotFoundPage;
