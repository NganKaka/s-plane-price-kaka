export default function SiteFooter() {
  return (
    <footer className="border-t border-white/5 mt-16">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-secondary/70">
        <p>© {new Date().getFullYear()} sPlanePriceKaka. Prices are comparison estimates from providers, not guaranteed checkout prices.</p>
        <p className="font-tech">Vietnam flights · powered by aggregator data</p>
      </div>
    </footer>
  );
}
