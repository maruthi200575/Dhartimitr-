export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <img
        src="/assets/aistudio/image_51381270.png"
        alt="DhartiMitr logo"
        width={compact ? 28 : 32}
        height={compact ? 28 : 32}
        className={`${compact ? 'w-7 h-7' : 'w-8 h-8'} rounded-full bg-white object-contain shrink-0`}
      />
      <span className="font-display font-bold tracking-tight text-dm-ink text-lg whitespace-nowrap shrink-0">
        DhartiMitr
      </span>
    </div>
  );
}
