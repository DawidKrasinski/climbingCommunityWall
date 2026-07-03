import { useCallback, useRef, useState } from 'react';
import type { RoutePoint } from '@/lib/routeDrawing';
import { buildSmoothCurvePath } from '@/lib/routeDrawing';

interface RouteDrawingEditorProps {
  photoUrl: string;
  points: RoutePoint[];
  onChange: (points: RoutePoint[]) => void;
}

/** Click-to-place route points on a rock photo; renders smooth SVG overlay. */
export function RouteDrawingEditor({ photoUrl, points, onChange }: RouteDrawingEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const addPoint = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (dragIdx !== null) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      onChange([...points, { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) }]);
    },
    [dragIdx, onChange, points],
  );

  const w = containerRef.current?.clientWidth ?? 300;
  const h = containerRef.current?.clientHeight ?? 400;
  const path = points.length >= 2 ? buildSmoothCurvePath(points, w, h) : '';

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">Tap to add points. Drag to adjust.</p>
      <div
        ref={containerRef}
        className="relative w-full aspect-[3/4] rounded-xl overflow-hidden border border-border bg-muted cursor-crosshair"
        onClick={addPoint}
      >
        <img src={photoUrl} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none" />
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {path && <path d={path} fill="none" stroke="#f07030" strokeWidth={3} strokeLinecap="round" />}
        </svg>
        {points.map((p, i) => (
          <button
            key={i}
            type="button"
            className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-white bg-primary shadow pointer-events-auto"
            style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
            onMouseDown={(ev) => {
              ev.stopPropagation();
              setDragIdx(i);
            }}
            onMouseUp={() => setDragIdx(null)}
            onMouseLeave={() => setDragIdx(null)}
            onMouseMove={(ev) => {
              if (dragIdx !== i || !containerRef.current) return;
              ev.stopPropagation();
              const rect = containerRef.current.getBoundingClientRect();
              const x = (ev.clientX - rect.left) / rect.width;
              const y = (ev.clientY - rect.top) / rect.height;
              const next = [...points];
              next[i] = { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
              onChange(next);
            }}
          />
        ))}
      </div>
      {points.length > 0 && (
        <button type="button" className="text-xs text-destructive" onClick={() => onChange([])}>
          Clear points
        </button>
      )}
    </div>
  );
}
