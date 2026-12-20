'use client';

import type { FC } from 'react';

const ErrorPage: FC<{ error: Error; reset: () => void }> = ({ reset }) => (
  <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
    <h1 className="text-2xl font-bold">Something went wrong</h1>
    <p className="text-base-content/70 max-w-md text-sm">
      The page hit an unexpected error. Try again — if it keeps happening,
      check the browser console.
    </p>
    <button type="button" className="btn btn-primary btn-sm" onClick={reset}>
      Try again
    </button>
  </div>
);

export default ErrorPage;
