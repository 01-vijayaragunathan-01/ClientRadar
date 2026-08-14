// ─── 404 ──────────────────────────────────────────────────────────────────────

import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/layout/Logo';
import { ROUTES } from '@/constants/routes';

export function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-5 text-center">
      <div className="mb-14 opacity-40">
        <Logo size="sm" />
      </div>

      <p className="font-mono text-[10px] tracking-[0.22em] text-faint uppercase">Error 404</p>

      <h1 className="mt-6 font-display text-[2.6rem] leading-tight font-semibold tracking-[-0.04em] text-chalk sm:text-[3.4rem]">
        Nothing at this address.
      </h1>

      <p className="mt-5 max-w-sm text-[14.5px] leading-relaxed text-ash">
        The page you asked for does not exist, or the opportunity it pointed to has since been
        removed.
      </p>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Button variant="secondary" onClick={() => navigate(-1)} leftIcon={<ArrowLeft size={15} />}>
          Go back
        </Button>
        <Button onClick={() => navigate(ROUTES.DASHBOARD)}>Return to dashboard</Button>
      </div>
    </div>
  );
}
