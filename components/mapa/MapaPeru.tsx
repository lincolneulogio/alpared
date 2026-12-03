"use client";

import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Minus, Plus, RotateCcw, Search } from "lucide-react";
import type { MapPathSet } from "@/lib/geo/peru-paths";
import { HOME_DEPARTMENT } from "@/lib/geo/territory";
import { filterMapPlaces, type MapLevel, type MapPlace } from "@/lib/geo/map-places";
import { cn } from "@/lib/utils";

export type { MapLevel };

export interface MapShape {
  id: string;
  fill: string;
  title: string;
  tooltip: string;
}

interface MapaPeruProps {
  level: MapLevel;
  atlas: MapPathSet;
  shapes: MapShape[];
  places: MapPlace[];
  selectedId: string | null;
  emphasisId?: string | null;
  provinceName?: string | null;
  showCallao?: boolean;
  lockLevel?: boolean;
  onSelect: (id: string) => void;
  onDrill: (id: string) => void;
  onLevelChange: (level: "nacional" | "pasco") => void;
  onJump: (place: MapPlace) => void;
  className?: string;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function labelSize(title: string, level: MapLevel): number {
  if (level === "distritos") return title.length > 18 ? 11 : 15;
  if (level === "pasco") return title.length > 16 ? 13 : 18;
  return 16;
}

export function MapaPeru({
  level,
  atlas,
  shapes,
  places,
  selectedId,
  emphasisId = null,
  provinceName = null,
  showCallao = false,
  lockLevel = false,
  onSelect,
  onDrill,
  onLevelChange,
  onJump,
  className,
}: MapaPeruProps) {
  const labelId = useId();
  const listId = useId();
  const frameRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const movedRef = useRef(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const [search, setSearch] = useState("");
  const [activeResult, setActiveResult] = useState(0);

  const shapeById = new Map(shapes.map((shape) => [shape.id, shape]));
  const painted = [...atlas.regions].sort((left, right) => right.area - left.area);
  const hoverShape = hover ? shapeById.get(hover.id) : undefined;
  const results = useMemo(() => filterMapPlaces(places, search), [places, search]);
  const callao = shapeById.get("Callao");

  useEffect(() => {
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setHover(null);
  }, [level, atlas.viewBox]);

  useEffect(() => {
    const node = svgRef.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const next = clamp(zoomRef.current * (event.deltaY > 0 ? 0.9 : 1.1), MIN_ZOOM, MAX_ZOOM);
      const width = atlas.width;
      const height = atlas.height;
      const centerX = panRef.current.x + width / zoomRef.current / 2;
      const centerY = panRef.current.y + height / zoomRef.current / 2;
      const nextPan = next === 1
        ? { x: 0, y: 0 }
        : {
            x: clamp(centerX - width / next / 2, 0, width - width / next),
            y: clamp(centerY - height / next / 2, 0, height - height / next),
          };
      zoomRef.current = next;
      panRef.current = nextPan;
      setZoom(next);
      setPan(nextPan);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [atlas.height, atlas.width]);

  const resetView = () => {
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setHover(null);
  };

  const applyZoom = (nextZoom: number) => {
    const next = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
    const width = atlas.width;
    const height = atlas.height;
    const centerX = panRef.current.x + width / zoomRef.current / 2;
    const centerY = panRef.current.y + height / zoomRef.current / 2;
    const nextPan = next === 1
      ? { x: 0, y: 0 }
      : {
          x: clamp(centerX - width / next / 2, 0, width - width / next),
          y: clamp(centerY - height / next / 2, 0, height - height / next),
        };
    zoomRef.current = next;
    panRef.current = nextPan;
    setZoom(next);
    setPan(nextPan);
  };

  const choose = (id: string, drill: boolean) => {
    if (drill) onDrill(id);
    else onSelect(id);
  };

  const activateFromPointer = (id: string) => {
    if (movedRef.current) return;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    choose(id, coarse || selectedId === id);
  };

  const jump = (place: MapPlace) => {
    setSearch("");
    setActiveResult(0);
    resetView();
    onJump(place);
  };

  const moveHover = (event: ReactPointerEvent<SVGPathElement>, id: string) => {
    const bounds = frameRef.current?.getBoundingClientRect();
    if (!bounds) return;
    setHover({ id, x: event.clientX - bounds.left, y: event.clientY - bounds.top });
  };

  const visibleWidth = atlas.width / zoom;
  const visibleHeight = atlas.height / zoom;
  const mapTitle = level === "nacional"
    ? "Mapa del Perú por departamentos"
    : level === "pasco"
      ? "Mapa de Pasco por provincias"
      : `Mapa de ${provinceName ?? "Pasco"} por distritos`;

  return (
    <div ref={frameRef} className={cn("relative", className)}>
      <label className="relative mb-3 block">
        <span className="sr-only">Ir a un departamento, provincia o distrito</span>
        <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#66736a]" />
        <input
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          value={search}
          placeholder="Ir a un departamento, provincia o distrito"
          onChange={(event) => {
            setSearch(event.target.value);
            setActiveResult(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActiveResult((index) => Math.min(index + 1, Math.max(results.length - 1, 0)));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveResult((index) => Math.max(index - 1, 0));
            } else if (event.key === "Enter" && results[activeResult]) {
              event.preventDefault();
              jump(results[activeResult]);
            } else if (event.key === "Escape") {
              setSearch("");
            }
          }}
          className="w-full rounded-lg border border-[#e5e8e3] bg-white py-2 pr-3 pl-9 text-[13px] text-[#17251c] outline-none focus:border-primary dark:border-[#304036] dark:bg-[#17211a] dark:text-[#e8efe9]"
        />
        {results.length > 0 ? (
          <ul id={listId} role="listbox" className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-[#e5e8e3] bg-white py-1 shadow-lg dark:border-[#304036] dark:bg-[#17211a]">
            {results.map((place, index) => (
              <li key={`${place.level}-${place.province ?? ""}-${place.id}`} role="option" aria-selected={index === activeResult}>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => jump(place)}
                  className={cn("flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[12.5px]", index === activeResult ? "bg-[#f3f1e8] dark:bg-[#243029]" : "")}
                >
                  <span className="font-semibold">{place.title}</span>
                  <span className="text-[11px] text-[#66736a] dark:text-muted-foreground">{place.hint}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </label>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {lockLevel ? <p className="text-[12.5px] font-bold text-[#17251c] dark:text-white">Departamentos</p> : (
          <div className="flex flex-wrap rounded-lg bg-[#f3f1e8] p-1 dark:bg-[#1b261f]" role="tablist" aria-label="Nivel del mapa">
            {([
              ["nacional", "Nacional"],
              ["pasco", "Cerro de Pasco"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={level === value}
                onClick={() => {
                  resetView();
                  onLevelChange(value);
                }}
                className={cn(
                  "rounded-md px-3 py-1.5 text-[12.5px] font-bold transition-colors",
                  level === value ? "bg-primary text-white" : "text-[#66736a] hover:text-primary dark:text-muted-foreground dark:hover:text-[#78c895]",
                )}
              >
                {label}
              </button>
            ))}
            {level === "distritos" && provinceName ? (
              <button type="button" role="tab" aria-selected className="rounded-md bg-primary px-3 py-1.5 text-[12.5px] font-bold text-white">
                {provinceName}
              </button>
            ) : null}
          </div>
        )}
        <div className="flex items-center gap-1">
          <span className="mr-1 text-[11px] text-[#66736a] dark:text-muted-foreground">Ctrl + rueda</span>
          <button type="button" aria-label="Alejar" onClick={() => applyZoom(zoom / 1.25)} className="rounded-md border border-[#e5e8e3] bg-white p-1.5 text-[#17251c] dark:border-[#304036] dark:bg-[#17211a] dark:text-[#e8efe9]">
            <Minus size={14} />
          </button>
          <button type="button" aria-label="Acercar" onClick={() => applyZoom(zoom * 1.25)} className="rounded-md border border-[#e5e8e3] bg-white p-1.5 text-[#17251c] dark:border-[#304036] dark:bg-[#17211a] dark:text-[#e8efe9]">
            <Plus size={14} />
          </button>
          <button type="button" aria-label="Restablecer zoom" onClick={() => applyZoom(1)} className="rounded-md border border-[#e5e8e3] bg-white p-1.5 text-[#17251c] dark:border-[#304036] dark:bg-[#17211a] dark:text-[#e8efe9]">
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#e7e2d4] bg-[#f7f4ea] dark:border-[#304036] dark:bg-[#141c17]">
        <svg
          ref={svgRef}
          viewBox={`${pan.x} ${pan.y} ${visibleWidth} ${visibleHeight}`}
          role="group"
          aria-labelledby={labelId}
          className={cn("mx-auto h-auto w-full", level === "nacional" ? "max-w-[460px]" : "max-w-[560px]", zoom > 1 && "cursor-grab touch-none")}
          onPointerDown={(event) => {
            if (zoom === 1) return;
            dragRef.current = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
            movedRef.current = false;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const drag = dragRef.current;
            if (!drag || !svgRef.current) return;
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            if (Math.hypot(dx, dy) > 4) movedRef.current = true;
            const rect = svgRef.current.getBoundingClientRect();
            const next = {
              x: clamp(drag.panX - dx * (visibleWidth / rect.width), 0, atlas.width - visibleWidth),
              y: clamp(drag.panY - dy * (visibleHeight / rect.height), 0, atlas.height - visibleHeight),
            };
            panRef.current = next;
            setPan(next);
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
        >
          <title id={labelId}>{mapTitle}</title>
          {painted.map((region) => {
            const shape = shapeById.get(region.id);
            const selected = selectedId === region.id;
            const emphasis = emphasisId === region.id;
            return (
              <path
                key={region.id}
                d={region.d}
                fill={shape?.fill ?? "#efe8d4"}
                vectorEffect="non-scaling-stroke"
                strokeWidth={selected ? 2.75 : emphasis ? 2.25 : 1}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                aria-label={shape ? `${shape.title}. ${shape.tooltip}` : region.id}
                className={cn(
                  "cursor-pointer outline-none transition-[fill] duration-150 focus-visible:stroke-[#eba61a]",
                  selected || emphasis ? "stroke-[#eba61a]" : "stroke-white dark:stroke-[#101814]",
                )}
                onPointerEnter={(event) => moveHover(event, region.id)}
                onPointerMove={(event) => moveHover(event, region.id)}
                onPointerLeave={() => setHover((current) => (current?.id === region.id ? null : current))}
                onClick={() => activateFromPointer(region.id)}
                onDoubleClick={() => {
                  if (level === "nacional" && region.id === HOME_DEPARTMENT) onDrill(region.id);
                  if (level === "pasco") onDrill(region.id);
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  choose(region.id, selectedId === region.id);
                }}
              />
            );
          })}
          {painted.map((region) => {
            const shape = shapeById.get(region.id);
            const visible = level !== "nacional" || region.id === selectedId || region.id === emphasisId;
            if (!visible) return null;
            const title = shape?.title ?? region.id;
            return (
              <text
                key={`${region.id}-label`}
                x={region.label[0]}
                y={region.label[1]}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={labelSize(title, level)}
                className="pointer-events-none fill-[#17251c] font-sans font-bold dark:fill-[#f4f7f5]"
              >
                {title}
              </text>
            );
          })}
        </svg>
      </div>

      {showCallao && level === "nacional" ? (
        <button
          type="button"
          aria-pressed={selectedId === "Callao"}
          onClick={() => onSelect("Callao")}
          className={cn(
            "mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] font-bold",
            selectedId === "Callao"
              ? "border-[#eba61a] bg-white text-[#17251c] dark:bg-[#17211a] dark:text-white"
              : "border-[#e5e8e3] bg-white text-[#17251c] dark:border-[#304036] dark:bg-[#17211a] dark:text-[#e8efe9]",
          )}
        >
          <span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: callao?.fill ?? "#2f6d45" }} />
          Callao
        </button>
      ) : null}

      {hoverShape ? (
        <div
          className="pointer-events-none absolute z-20 max-w-[230px] rounded-lg border border-[#e5e8e3] bg-white px-3 py-2 text-[12px] text-[#17251c] shadow-lg dark:border-[#304036] dark:bg-[#17211a] dark:text-[#e8efe9]"
          style={{
            left: Math.min(hover?.x ?? 0, (frameRef.current?.clientWidth ?? 280) - 180),
            top: (hover?.y ?? 0) + 16,
          }}
        >
          <p className="font-bold">{hoverShape.title}</p>
          <p className="mt-0.5 text-[#66736a] dark:text-muted-foreground">{hoverShape.tooltip}</p>
        </div>
      ) : null}
    </div>
  );
}
