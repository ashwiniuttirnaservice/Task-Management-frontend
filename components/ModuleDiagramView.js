"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Minus, Plus } from "lucide-react";
import { countNodes, statsOf } from "@/lib/moduleTree";
import OverdueBadge from "@/components/OverdueBadge";

// Org-chart connectors drawn with CSS borders only (no SVG / chart library).
const CSS = `
.mdiag, .mdiag ul { display: flex; justify-content: center; margin: 0; padding: 0; list-style: none; position: relative; }
.mdiag ul { padding-top: 20px; }
.mdiag li { text-align: center; position: relative; padding: 20px 6px 0; list-style: none; }
.mdiag > li { padding-top: 0; }
.mdiag li::before, .mdiag li::after { content: ""; position: absolute; top: 0; right: 50%; width: 50%; height: 20px; border-top: 2px solid var(--mdiag-line, #cbd5e1); }
.mdiag li::after { right: auto; left: 50%; border-left: 2px solid var(--mdiag-line, #cbd5e1); }
.mdiag > li::before, .mdiag > li::after { display: none; }
.mdiag li:only-child::before, .mdiag li:only-child::after { display: none; }
.mdiag li:only-child { padding-top: 20px; }
.mdiag li:first-child::before, .mdiag li:last-child::after { border: 0 none; }
.mdiag li:last-child::before { border-right: 2px solid var(--mdiag-line, #cbd5e1); border-radius: 0 6px 0 0; }
.mdiag li:first-child::after { border-radius: 6px 0 0 0; }
.mdiag ul::before { content: ""; position: absolute; top: 0; left: 50%; height: 20px; border-left: 2px solid var(--mdiag-line, #cbd5e1); }
`;

function DiagramNode({ node, selected, onSelect, collapsed, toggle }) {
    const { total, done, overdue, pct } = statsOf(node);
    const kids = node.children ?? [];
    const isCollapsed = collapsed.has(node._id);
    const isSelected = selected === node._id;
    return (
        <li data-testid={`diagram-li-${node.name}`}>
            <div
                data-testid={`diagram-node-${node.name}`}
                data-selected={isSelected ? "true" : "false"}
                className={`relative inline-block w-32 rounded-xl border bg-surface p-2 text-left align-top ${
                    isSelected ? "ring-2 ring-primary border-primary" : "border-border"
                }`}
                style={{ borderTop: `3px solid ${node.color || "#94a3b8"}` }}
            >
                <button
                    type="button"
                    onClick={() => onSelect(node._id)}
                    aria-pressed={isSelected}
                    aria-label={`${node.name}, ${done} of ${total} tasks done${overdue ? `, ${overdue} overdue` : ""}`}
                    className="block w-full text-left"
                >
                    <span className="block text-xs font-semibold text-text-primary truncate">{node.name}</span>
                    <span className="block text-[11px] text-text-secondary" data-testid="diagram-stats">
                        {done}/{total} done
                    </span>
                    {overdue > 0 && (
                        <span className="mt-0.5 block">
                            <OverdueBadge count={overdue} />
                        </span>
                    )}
                    <span className="mt-1 block h-1 rounded-full bg-border overflow-hidden">
                        <span
                            className="block h-full rounded-full bg-primary"
                            style={{ width: `${pct}%`, background: node.color || undefined }}
                        />
                    </span>
                </button>
                {kids.length > 0 && (
                    <button
                        type="button"
                        data-testid={`diagram-toggle-${node.name}`}
                        aria-expanded={!isCollapsed}
                        aria-label={`${isCollapsed ? "Show" : "Hide"} submodules of ${node.name}`}
                        onClick={() => toggle(node._id)}
                        className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-semibold text-text-muted hover:text-primary"
                    >
                        {isCollapsed ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
                        {isCollapsed
                            ? `${kids.reduce((n, c) => n + countNodes(c), 0)} hidden`
                            : `${kids.length} submodule${kids.length !== 1 ? "s" : ""}`}
                    </button>
                )}
            </div>
            {kids.length > 0 && !isCollapsed && (
                <ul>
                    {kids.map((c) => (
                        <DiagramNode
                            key={c._id}
                            node={c}
                            selected={selected}
                            onSelect={onSelect}
                            collapsed={collapsed}
                            toggle={toggle}
                        />
                    ))}
                </ul>
            )}
        </li>
    );
}

export const ZOOM_MIN = 0.4;
export const ZOOM_MAX = 1.5;
const ZOOM_STEP = 0.1;
const clampZoom = (z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100));

// Diagram view: the whole module hierarchy as an org chart under the project node.
// Zoom (40%–150%) is a CSS transform on the chart; the scroll container stays the single scroller
// (keyboard + scrollbars keep working). Drag the empty background with a mouse to pan; Ctrl/Cmd + wheel zooms.
export default function ModuleDiagramView({ tree, selected, onSelect, projectName, isAdmin }) {
    const [collapsed, setCollapsed] = useState(() => new Set());
    const toggle = (id) =>
        setCollapsed((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });

    const scrollRef = useRef(null);
    const innerRef = useRef(null);
    const [scale, setScale] = useState(1);
    const [size, setSize] = useState({ w: 0, h: 0 }); // unscaled chart size
    const [panning, setPanning] = useState(false);
    // while true, the scale follows the container / chart size (set by Fit and by the first auto-fit)
    const fitMode = useRef(false);
    const autoFitDone = useRef(false);
    const pendingAnchor = useRef(null); // { cx, cy, px, py }: keep the chart point (cx, cy) under (px, py)
    const scaleRef = useRef(1);
    scaleRef.current = scale;

    const computeFit = useCallback(() => {
        const sc = scrollRef.current;
        const inner = innerRef.current;
        if (!sc || !inner || sc.clientWidth === 0 || inner.offsetWidth === 0) return null;
        // floor to 2 decimals so the chart never ends up a fraction of a pixel wider than the container
        const fit = Math.floor((Math.min(1, (sc.clientWidth - 2) / inner.offsetWidth)) * 100) / 100;
        return clampZoom(Math.max(ZOOM_MIN, fit));
    }, []);

    // measure the chart and the container; re-fit on resize while in fit mode
    useEffect(() => {
        const sc = scrollRef.current;
        const inner = innerRef.current;
        if (!sc || !inner || typeof ResizeObserver === "undefined") return;
        const update = () => {
            setSize({ w: inner.offsetWidth, h: inner.offsetHeight });
            if (!autoFitDone.current && sc.clientWidth > 0 && inner.offsetWidth > 0) {
                autoFitDone.current = true;
                if (inner.offsetWidth > sc.clientWidth) fitMode.current = true;
            }
            if (fitMode.current) {
                const f = computeFit();
                if (f !== null) setScale(f);
            }
        };
        const ro = new ResizeObserver(update);
        ro.observe(sc);
        ro.observe(inner);
        update();
        return () => ro.disconnect();
    }, [computeFit, tree]);

    const zoomTo = useCallback((next, anchorPx) => {
        const sc = scrollRef.current;
        const target = clampZoom(next);
        if (sc && target !== scaleRef.current) {
            const px = anchorPx?.x ?? sc.clientWidth / 2;
            const py = anchorPx?.y ?? sc.clientHeight / 2;
            pendingAnchor.current = {
                cx: (sc.scrollLeft + px) / scaleRef.current,
                cy: (sc.scrollTop + py) / scaleRef.current,
                px,
                py,
            };
        }
        fitMode.current = false;
        setScale(target);
    }, []);
    const fit = () => {
        const f = computeFit();
        fitMode.current = true;
        if (f !== null) setScale(f);
    };

    // after a zoom, restore the scroll position so the anchor point stays where it was
    useLayoutEffect(() => {
        const a = pendingAnchor.current;
        const sc = scrollRef.current;
        if (!a || !sc) return;
        pendingAnchor.current = null;
        sc.scrollLeft = Math.max(0, a.cx * scale - a.px);
        sc.scrollTop = Math.max(0, a.cy * scale - a.py);
    }, [scale]);

    // Ctrl / Cmd + wheel zooms (needs a non-passive listener to stop the page zooming)
    useEffect(() => {
        const sc = scrollRef.current;
        if (!sc) return;
        const onWheel = (e) => {
            if (!e.ctrlKey && !e.metaKey) return;
            e.preventDefault();
            const r = sc.getBoundingClientRect();
            zoomTo(scaleRef.current + (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP), {
                x: e.clientX - r.left,
                y: e.clientY - r.top,
            });
        };
        sc.addEventListener("wheel", onWheel, { passive: false });
        return () => sc.removeEventListener("wheel", onWheel);
    }, [zoomTo, tree.length]);

    // drag-to-pan: starts only on empty background (not on nodes / buttons), after a 4px threshold, mouse / pen only
    const drag = useRef(null);
    const onPointerDown = (e) => {
        if (e.pointerType === "touch" || e.button !== 0) return;
        if (e.target.closest("button, a, [data-testid^='diagram-node-']")) return;
        const sc = scrollRef.current;
        drag.current = { x: e.clientX, y: e.clientY, left: sc.scrollLeft, top: sc.scrollTop, active: false };
    };
    const onPointerMove = (e) => {
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (!d.active) {
            if (Math.hypot(dx, dy) < 4) return;
            d.active = true;
            setPanning(true);
            scrollRef.current.setPointerCapture?.(e.pointerId);
        }
        scrollRef.current.scrollLeft = d.left - dx;
        scrollRef.current.scrollTop = d.top - dy;
    };
    const endDrag = (e) => {
        if (drag.current?.active) scrollRef.current?.releasePointerCapture?.(e.pointerId);
        drag.current = null;
        setPanning(false);
    };

    // bring the selected node into view when it changes from elsewhere (breadcrumb, URL, sheet)
    useEffect(() => {
        const sc = scrollRef.current;
        const el = sc?.querySelector("[data-selected='true']");
        if (!sc || !el) return;
        const c = sc.getBoundingClientRect();
        const n = el.getBoundingClientRect();
        if (n.left < c.left || n.right > c.right) sc.scrollLeft += n.left + n.width / 2 - (c.left + c.width / 2);
        if (n.top < c.top || n.bottom > c.bottom) sc.scrollTop += n.top + n.height / 2 - (c.top + c.height / 2);
    }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps

    if (tree.length === 0) {
        return (
            <p data-testid="diagram-empty" className="text-sm text-text-muted py-4">
                This project has no modules to show. Archived modules are hidden.
                {isAdmin && " To add one, switch to the Tree view."}
            </p>
        );
    }

    const total = tree.reduce((n, m) => n + (m.taskCount ?? 0), 0);
    const done = tree.reduce((n, m) => n + Math.min(m.doneCount ?? 0, m.taskCount ?? 0), 0);
    const overdueTotal = tree.reduce((n, m) => n + (m.overdueCount ?? 0), 0);
    const root = { _id: "__project__", name: projectName, color: "#64748b", taskCount: total, doneCount: done, overdueCount: overdueTotal, children: tree };

    const btn =
        "inline-flex items-center justify-center min-h-[36px] lg:min-h-[28px] min-w-[36px] lg:min-w-[28px] px-2 rounded-lg border border-border bg-surface text-xs font-semibold text-text-secondary hover:text-primary hover:border-primary disabled:opacity-40 disabled:pointer-events-none";

    return (
        <div data-testid="diagram-view">
            <style>{CSS}</style>
            <div
                role="group"
                aria-label="Diagram zoom"
                data-testid="diagram-controls"
                className="flex items-center justify-end gap-1 pb-2"
            >
                <button type="button" data-testid="diagram-zoom-out" aria-label="Zoom out" disabled={scale <= ZOOM_MIN} onClick={() => zoomTo(scale - ZOOM_STEP)} className={btn}>
                    <Minus size={13} />
                </button>
                <span data-testid="diagram-zoom-level" aria-live="polite" className="w-11 text-center text-xs font-semibold text-text-secondary">
                    {Math.round(scale * 100)}%
                </span>
                <button type="button" data-testid="diagram-zoom-in" aria-label="Zoom in" disabled={scale >= ZOOM_MAX} onClick={() => zoomTo(scale + ZOOM_STEP)} className={btn}>
                    <Plus size={13} />
                </button>
                <button type="button" data-testid="diagram-fit" aria-label="Fit diagram to width" onClick={fit} className={btn}>
                    Fit
                </button>
                <button type="button" data-testid="diagram-reset" aria-label="Reset zoom to 100%" onClick={() => zoomTo(1)} className={btn}>
                    100%
                </button>
            </div>
            <div
                ref={scrollRef}
                data-testid="diagram-scroll"
                data-panning={panning ? "true" : "false"}
                tabIndex={0}
                aria-label="Module diagram (scrollable)"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                className={`overflow-auto max-h-[min(420px,50vh)] pb-2 ${panning ? "cursor-grabbing select-none" : "cursor-grab"}`}
            >
                <div
                    className="mx-auto"
                    style={size.w ? { width: Math.ceil(size.w * scale), height: Math.ceil(size.h * scale) } : undefined}
                >
                    <div
                        ref={innerRef}
                        data-testid="diagram-chart"
                        style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: "max-content" }}
                    >
                        <ul className="mdiag w-max">
                            <DiagramNode
                                node={root}
                                selected={selected ?? "__project__"}
                                onSelect={(id) => onSelect(id === "__project__" ? null : id)}
                                collapsed={collapsed}
                                toggle={toggle}
                            />
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}
