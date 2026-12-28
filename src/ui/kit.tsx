import { useEffect, useRef, type ReactNode } from "react";

export const Icon = ({ n, fill, duo }: { n: string; fill?: boolean; duo?: boolean }) => <i className={`${duo ? "ph-duotone" : fill ? "ph-fill" : "ph-bold"} ph-${n}`} aria-hidden="true" />;
/** Baseera's logo since the first version. The pupil follows `look` (-1 to 1 on each side). */
export const Eye = ({ size = 40, look = [0, 0] }: { size?: number; look?: [number, number] }) => <svg className="eye" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true"><path className="lid" d="M40 18C23.6 18 10.4 29.8 6 40C10.4 50.2 23.6 62 40 62C56.4 62 69.6 50.2 74 40C69.6 29.8 56.4 18 40 18Z" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" /><g className="iris" style={{ transform: `translate(${look[0] * 7}px, ${look[1] * 5}px)` }}><circle cx="40" cy="40" r="13" stroke="currentColor" strokeWidth="4" /><circle cx="40" cy="40" r="5" fill="currentColor" /></g></svg>;
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}><div className="dialog"><h2>{title}</h2>{children}</div></dialog>;
}
