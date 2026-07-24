import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import { EmptyState } from '@/components/shared/EmptyState';

export function MapScreen() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-5 pb-3 flex-shrink-0">
        <h1 className="font-bold text-xl" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {t('map.title')}
        </h1>
      </div>
      <EmptyState icon={<MapPin size={22} />} title={t('map.unavailable')} />
    </div>
  );
}

/*
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Search, Plus, Mountain } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { GoogleMapView } from '@/components/atlas/GoogleMapView';
import { Spinner } from '@/components/shared/EmptyState';
import { Stars } from '@/components/shared/Stars';
import { TypeBadge } from '@/components/shared/TypeBadge';
import type { Area, Rock, Route } from '@/lib/supabase/database.types';

interface RockWithMeta extends Rock {
  area?: Area;
  routes: Route[];
}

const DEFAULT_CENTER = { lat: 50.06, lng: 19.94 };

export function MapScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<RockWithMeta | null>(null);
  const [query, setQuery] = useState('');

  const { data: rocks, isLoading } = useQuery({
    queryKey: ['atlas', 'rocks-map'],
    queryFn: async (): Promise<RockWithMeta[]> => {
      const [{ data: rockRows, error }, { data: areaRows }, { data: routeRows }] = await Promise.all([
        supabase.from('rocks').select('*'),
        supabase.from('areas').select('*'),
        supabase.from('routes').select('*'),
      ]);
      if (error) throw error;
      const areas = new Map((areaRows ?? []).map((a) => [a.id, a as Area]));
      const routesByRock = new Map<string, Route[]>();
      (routeRows ?? []).forEach((r) => {
        if (!r.rock_id) return;
        const arr = routesByRock.get(r.rock_id) ?? [];
        arr.push(r as Route);
        routesByRock.set(r.rock_id, arr);
      });
      return (rockRows ?? []).map((rock) => ({
        ...(rock as Rock),
        area: rock.area_id ? areas.get(rock.area_id) : undefined,
        routes: routesByRock.get(rock.id) ?? [],
      }));
    },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rocks ?? [];
    return (rocks ?? []).filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.area?.name.toLowerCase().includes(q) ||
        r.routes.some((rt) => rt.name.toLowerCase().includes(q) || (rt.grade ?? '').toLowerCase().includes(q)),
    );
  }, [rocks, query]);

  const mappable = filtered.filter((r) => r.latitude != null && r.longitude != null);

  const center = useMemo(() => {
    if (selected?.latitude != null && selected.longitude != null) {
      return { lat: selected.latitude, lng: selected.longitude };
    }
    if (mappable.length) {
      const lat = mappable.reduce((s, r) => s + (r.latitude ?? 0), 0) / mappable.length;
      const lng = mappable.reduce((s, r) => s + (r.longitude ?? 0), 0) / mappable.length;
      return { lat, lng };
    }
    return DEFAULT_CENTER;
  }, [selected, mappable]);

  const markers = useMemo(
    () =>
      mappable.map((rock) => ({
        id: rock.id,
        lat: rock.latitude!,
        lng: rock.longitude!,
        label: rock.name,
        onClick: () => setSelected(rock),
      })),
    [mappable],
  );

  const statusStyle: Record<string, string> = {
    verified: 'text-green-400',
    community: 'text-blue-400',
    unverified: 'text-yellow-400',
  };

  const hasApiKey = !!import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-5 pb-3 flex-shrink-0 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-bold text-xl" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
              {t('map.title')}
            </h1>
            <p className="text-[11px] text-muted-foreground">{t('map.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/rocks/new')}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-white"
            style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
          >
            <Plus size={12} />
            {t('map.addRock')}
          </button>
        </div>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('map.search')}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-muted text-sm text-foreground placeholder:text-muted-foreground border border-border outline-none focus:border-primary/50"
          />
        </div>
        {!hasApiKey && (
          <p className="text-[11px] text-amber-400/90 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2">
            {t('map.apiKeyHint')}
          </p>
        )}
      </div>

      <div className="flex-1 relative min-h-[240px]">
        {isLoading ? (
          <Spinner />
        ) : (
          <GoogleMapView center={center} zoom={selected ? 14 : 7} markers={markers} className="absolute inset-0" />
        )}

        {!isLoading && mappable.length === 0 && (
          <div className="absolute inset-x-4 top-1/3 text-center pointer-events-none">
            <Mountain size={28} className="mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">{t('map.noRocks')}</p>
          </div>
        )}

        {selected && (
          <div className="absolute bottom-0 left-0 right-0 bg-card border-t border-border rounded-t-2xl max-h-[58%] flex flex-col shadow-2xl">
            <div className="px-4 pt-3.5 pb-2.5 flex-shrink-0">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold text-base">{selected.name}</h2>
                  {selected.area && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {selected.area.name}
                      {selected.area.country ? ` · ${selected.area.country}` : ''}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="text-xs text-muted-foreground px-2 py-1 rounded-lg border border-border"
                >
                  {t('common.close')}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-5 space-y-2">
              <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider pb-0.5">
                {t('map.routes')} ({selected.routes.length})
              </div>
              {selected.routes.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">{t('map.noRoutesOnRock')}</p>
              ) : (
                selected.routes.map((route) => (
                  <div key={route.id} className="rounded-xl border border-border bg-background p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{route.name}</span>
                      {route.grade && <span className="font-mono font-bold text-primary text-sm">{route.grade}</span>}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {route.route_type && <TypeBadge type={route.route_type} />}
                      {route.length_m && <span className="text-[11px] text-muted-foreground">{route.length_m}m</span>}
                      {route.stars != null && <Stars count={route.stars} />}
                      <span className={`text-[11px] ml-auto ${statusStyle[route.verification]}`}>
                        {t(`map.status.${route.verification}`)}
                      </span>
                    </div>
                  </div>
                ))
              )}
              <button
                type="button"
                onClick={() => navigate(`/routes/new?rockId=${selected.id}&areaId=${selected.area_id ?? ''}`)}
                className="w-full py-2.5 rounded-xl border border-dashed border-primary/35 text-primary text-sm font-medium flex items-center justify-center gap-2"
              >
                <Plus size={14} />
                {t('map.addRoute')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
*/
