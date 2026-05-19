import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute inset-0 dark:bg-[linear-gradient(rgba(233,195,73,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(233,195,73,0.03)_1px,transparent_1px)] bg-[size:60px_60px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <div className="relative z-10 max-w-2xl text-center space-y-8">
        <h1 className="font-headline text-[140px] md:text-[200px] font-black leading-none tracking-tighter">
          <span className="bg-gradient-to-br from-primary via-cyan-400 to-primary bg-clip-text text-transparent">404</span>
        </h1>
        <p className="text-secondary/80 text-base md:text-lg">
          That route didn't take off. Let's get you back to search.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-background rounded-xl text-sm font-bold tracking-wide shadow-[0_0_24px_rgba(233,195,73,0.55)] hover:shadow-[0_0_32px_rgba(233,195,73,0.9)] border border-primary/50 transition-shadow"
        >
          <Home size={16} /> Back to search
        </Link>
      </div>
    </div>
  );
}
