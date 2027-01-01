export default function AdminLoading() {
  return <div className="space-y-6" aria-busy="true" aria-label="Loading workspace"><div className="h-24 animate-pulse rounded-[20px] border border-line bg-panel" /><div className="grid grid-cols-1 gap-4 md:grid-cols-3"><div className="h-32 animate-pulse rounded-[20px] border border-line bg-panel" /><div className="h-32 animate-pulse rounded-[20px] border border-line bg-panel" /><div className="h-32 animate-pulse rounded-[20px] border border-line bg-panel" /></div><div className="h-96 animate-pulse rounded-[20px] border border-line bg-panel" /></div>
}
