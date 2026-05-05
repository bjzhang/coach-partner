export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="ORSC Coach Logo"
      >
        {/* 三个相互交织的圆环：自我 / 关系 / 系统 */}
        <circle cx="12" cy="13" r="7" stroke="currentColor" strokeWidth="1.5" opacity="0.85" />
        <circle cx="20" cy="13" r="7" stroke="currentColor" strokeWidth="1.5" opacity="0.85" />
        <circle cx="16" cy="20" r="7" stroke="currentColor" strokeWidth="1.5" opacity="0.85" />
        {/* 中心点：第三实体 */}
        <circle cx="16" cy="15.5" r="1.5" fill="currentColor" />
      </svg>
      <div className="flex flex-col leading-tight">
        <span className="font-serif text-base font-semibold tracking-tight">系统教练工作台</span>
        <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">ORSC · Co-Active</span>
      </div>
    </div>
  );
}
