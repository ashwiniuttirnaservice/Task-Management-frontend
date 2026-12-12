"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
    Archive,
    ArrowDown,
    ArrowUp,
    ChevronRight,
    MoreHorizontal,
    FolderInput,
    ArchiveRestore,
    FolderTree,
    Layers,
    Pencil,
    Plus,
    RefreshCw,
    Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import {
    createModule,
    createSubmodule,
    deleteModule,
    moveModule,
    setModuleArchived,
    updateModule,
} from "@/actions/moduleActions";
import { useAuth } from "@/context/AuthContext";
import { useUI } from "@/context/UIContext";
import { confirmDelete } from "@/lib/confirm";
import {
    MODULE_COLORS,
    MODULE_NAME_MAX,
    containsId,
    countNodes,
    moveTargets,
    validateModuleName,
} from "@/lib/moduleTree";

export const moduleTreeKey = (projectId) => ["modules", projectId];
const archivedTreeKey = (projectId) => ["modules", projectId, "withArchived"];

// shared with TaskModal / filters so every consumer hits the same cache entry
export const moduleTreeQuery = (projectId) => ({
    queryKey: moduleTreeKey(projectId),
    queryFn: async () => (await api.getModuleTree(projectId))?.modules ?? [],
    enabled: !!projectId,
    staleTime: 0, // task counts change whenever tasks do — always revalidate on mount/focus
});

const FALLBACK_DOT = "#94A3B8";

/* ---------------------------------------------------------------------
   Inline name editor — used for rename and for "add (sub)module".
   Enter saves, Escape cancels, blur saves (empty blur cancels).
   --------------------------------------------------------------------- */
function InlineNameInput({ initial = "", placeholder, onSubmit, onCancel, withColors = false }) {
    const [value, setValue] = useState(initial);
    const [color, setColor] = useState(MODULE_COLORS[0]);
    const [error, setError] = useState("");
    const inputRef = useRef(null);
    const busy = useRef(false); // guards Enter + blur firing back to back

    useEffect(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
    }, []);

    const submit = async () => {
        if (busy.current) return;
        const trimmed = value.trim();
        if (!trimmed && !initial) return onCancel(); // blur on an empty "add" row = cancel
        if (trimmed === initial) return onCancel(); // unchanged rename
        const problem = validateModuleName(trimmed);
        if (problem) {
            setError(problem);
            inputRef.current?.focus();
            return;
        }
        busy.current = true;
        const ok = await onSubmit(trimmed, color);
        busy.current = false;
        if (!ok) inputRef.current?.focus(); // keep the editor open on failure
    };

    return (
        <div className="flex-1 min-w-0" onClick={(e) => e.stopPropagation()}>
            <input
                ref={inputRef}
                value={value}
                maxLength={MODULE_NAME_MAX + 20 /* let validation explain, not silently truncate */}
                placeholder={placeholder}
                aria-label={placeholder}
                aria-invalid={!!error}
                onChange={(e) => {
                    setValue(e.target.value);
                    if (error) setError("");
                }}
                onKeyDown={(e) => {
                    if (e.key === "Enter") {
                        e.preventDefault();
                        submit();
                    } else if (e.key === "Escape") {
                        e.preventDefault();
                        busy.current = true; // swallow the blur that follows unmount
                        onCancel();
                    }
                }}
                onBlur={(e) => {
                    // clicking a colour swatch must not count as leaving the editor
                    if (e.relatedTarget?.dataset?.swatch) return;
                    submit();
                }}
                className="w-full text-sm px-2 py-1 rounded-md border border-primary bg-surface text-text-primary outline-none focus:ring-2 focus:ring-primary/20"
            />
            {withColors && (
                <div className="flex gap-1.5 mt-1.5 px-0.5" role="radiogroup" aria-label="Colour">
                    {MODULE_COLORS.map((c) => (
                        <button
                            key={c}
                            type="button"
                            data-swatch="1"
                            role="radio"
                            aria-checked={color === c}
                            aria-label={`Colour ${c}`}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => setColor(c)}
                            className="w-4 h-4 rounded-full transition-transform"
                            style={{
                                background: c,
                                outline: color === c ? `2px solid ${c}` : "none",
                                outlineOffset: 2,
                                transform: color === c ? "scale(1.1)" : "none",
                            }}
                        />
                    ))}
                </div>
            )}
            {error && (
                <p className="text-[0.7rem] text-red-500 mt-1 px-0.5" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}

/* ---------------------------------------------------------------------
   One node (recursive)
   --------------------------------------------------------------------- */
function TreeNode({ node, depth, selected, onSelect, isAdmin, actions, index = 0, siblingCount = 1 }) {
    const [expanded, setExpanded] = useState(true);
    const [renaming, setRenaming] = useState(false);
    const [adding, setAdding] = useState(false);
    const [moving, setMoving] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        if (!menuOpen) return;
        const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [menuOpen]);

    const children = node.children ?? [];
    const hasChildren = children.length > 0;
    const isSelected = selected === node._id;

    return (
        <li role="treeitem" aria-expanded={hasChildren ? expanded : undefined} aria-selected={isSelected}>
            <div
                className={`group relative flex items-center gap-1.5 pr-2 py-1.5 rounded-lg cursor-pointer transition-colors border-l-2 ${
                    isSelected
                        ? "bg-primary-light border-primary"
                        : "border-transparent hover:bg-border/40"
                }`}
                style={{ paddingLeft: depth * 16 + 4 }}
                onClick={() => !renaming && onSelect(isSelected ? null : node._id)}
                data-testid={`module-row-${node.name}`}
            >
                {/* expand / collapse */}
                <button
                    type="button"
                    aria-label={expanded ? "Collapse" : "Expand"}
                    tabIndex={hasChildren ? 0 : -1}
                    onClick={(e) => {
                        e.stopPropagation();
                        if (hasChildren) setExpanded((v) => !v);
                    }}
                    className={`w-5 h-5 shrink-0 flex items-center justify-center rounded text-text-muted ${
                        hasChildren ? "hover:bg-border" : "invisible"
                    }`}
                >
                    <ChevronRight
                        size={13}
                        className={`transition-transform ${expanded ? "rotate-90" : ""}`}
                    />
                </button>

                <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${node.archived ? "opacity-40" : ""}`}
                    style={{ background: node.color || FALLBACK_DOT }}
                />

                {renaming ? (
                    <InlineNameInput
                        initial={node.name}
                        placeholder="Module name"
                        onCancel={() => setRenaming(false)}
                        onSubmit={async (name) => {
                            const ok = await actions.rename(node, name);
                            if (ok) setRenaming(false);
                            return ok;
                        }}
                    />
                ) : (
                    <>
                        <span
                            className={`flex-1 min-w-0 truncate text-sm ${
                                isSelected ? "font-semibold text-primary" : "text-text-primary"
                            } ${node.archived ? "opacity-50 italic" : ""}`}
                            title={isAdmin ? `${node.name} — double-click to rename` : node.name}
                            onDoubleClick={(e) => {
                                if (!isAdmin) return;
                                e.stopPropagation();
                                setRenaming(true);
                            }}
                        >
                            {node.name}
                        </span>

                        {isAdmin && (
                            <div
                                className="absolute right-1 top-1/2 -translate-y-1/2 z-10 flex items-center gap-0.5"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button
                                    type="button"
                                    title="Add submodule"
                                    aria-label={`Add submodule to ${node.name}`}
                                    onClick={() => {
                                        setExpanded(true);
                                        setAdding(true);
                                    }}
                                    className="shrink-0 inline-flex items-center gap-0.5 h-6 px-1.5 rounded-md text-[0.7rem] font-semibold text-primary bg-primary-light/70 hover:bg-primary-light"
                                >
                                    <Plus size={11} />
                                    {isSelected ? "Submodule" : null}
                                </button>
                                <div className="relative">
                                    <button
                                        type="button"
                                        title="More actions"
                                        aria-label={`Actions for ${node.name}`}
                                        aria-haspopup="menu"
                                        aria-expanded={menuOpen}
                                        onClick={() => setMenuOpen((v) => !v)}
                                        className={`w-6 h-6 rounded-md flex items-center justify-center text-text-muted hover:bg-border hover:text-text-primary ${
                                            menuOpen || isSelected
                                                ? "opacity-100"
                                                : "opacity-0 group-hover:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100"
                                        }`}
                                    >
                                        <MoreHorizontal size={14} />
                                    </button>
                                    {menuOpen && (
                                        <>
                                            <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
                                            <ul
                                                role="menu"
                                                className="absolute right-0 top-full mt-1 z-30 min-w-[170px] rounded-xl border border-border bg-surface shadow-lg py-1"
                                            >
                                                {[
                                                    !node.archived && index > 0 && {
                                                        label: "Move up",
                                                        aria: `Move ${node.name} up`,
                                                        Icon: ArrowUp,
                                                        run: () => actions.move(node, node.parentId ?? null, index - 1),
                                                    },
                                                    !node.archived && index < siblingCount - 1 && {
                                                        label: "Move down",
                                                        aria: `Move ${node.name} down`,
                                                        Icon: ArrowDown,
                                                        run: () => actions.move(node, node.parentId ?? null, index + 1),
                                                    },
                                                    !node.archived && {
                                                        label: "Move to…",
                                                        aria: `Move ${node.name} to another module`,
                                                        Icon: FolderInput,
                                                        run: () => setMoving(true),
                                                    },
                                                    {
                                                        label: "Rename",
                                                        aria: `Rename ${node.name}`,
                                                        Icon: Pencil,
                                                        run: () => setRenaming(true),
                                                    },
                                                    {
                                                        label: node.archived ? "Restore" : "Archive",
                                                        aria: `${node.archived ? "Restore" : "Archive"} ${node.name}`,
                                                        Icon: node.archived ? ArchiveRestore : Archive,
                                                        run: () => actions.archive(node, !node.archived),
                                                    },
                                                    {
                                                        label: "Delete",
                                                        aria: `Delete ${node.name}`,
                                                        Icon: Trash2,
                                                        run: () => actions.remove(node),
                                                        danger: true,
                                                    },
                                                ]
                                                    .filter(Boolean)
                                                    .map(({ label, aria, Icon, run, danger }) => (
                                                        <li key={label} role="none">
                                                            <button
                                                                type="button"
                                                                role="menuitem"
                                                                aria-label={aria}
                                                                onClick={() => {
                                                                    setMenuOpen(false);
                                                                    run();
                                                                }}
                                                                className={`w-full flex items-center gap-2 px-3 py-1.5 text-sm text-left hover:bg-border/50 ${
                                                                    danger ? "text-red-500" : "text-text-primary"
                                                                }`}
                                                            >
                                                                <Icon size={13} /> {label}
                                                            </button>
                                                        </li>
                                                    ))}
                                            </ul>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        <span
                            className={`text-[0.65rem] font-semibold px-1.5 py-0.5 rounded-full bg-border text-text-secondary tabular-nums shrink-0 ${
                                isAdmin ? (isSelected ? "mr-28" : "mr-14") : ""
                            }`}
                            title={`${node.doneCount ?? 0} of ${node.taskCount ?? 0} task${node.taskCount === 1 ? "" : "s"} done`}
                        >
                            {node.taskCount ?? 0}
                        </span>
                        {node.taskCount > 0 && (
                            <span
                                data-testid="module-progress"
                                data-pct={Math.round(((node.doneCount ?? 0) / node.taskCount) * 100)}
                                className="absolute left-1 right-1 bottom-0 h-0.5 rounded-full bg-border/70 overflow-hidden pointer-events-none"
                            >
                                <span
                                    className="block h-full bg-green-500"
                                    style={{
                                        width: `${Math.round(((node.doneCount ?? 0) / node.taskCount) * 100)}%`,
                                    }}
                                />
                            </span>
                        )}
                    </>
                )}
            </div>

            {moving && (
                <div className="py-1 pr-2" style={{ paddingLeft: depth * 16 + 30 }}>
                    <select
                        autoFocus
                        aria-label={`Move ${node.name} to`}
                        defaultValue=""
                        onChange={async (e) => {
                            const v = e.target.value;
                            setMoving(false);
                            await actions.move(node, v === "__root" ? null : v);
                        }}
                        onBlur={() => setMoving(false)}
                        className="w-full text-sm px-2 py-1 rounded-md border border-primary bg-surface text-text-primary"
                    >
                        <option value="" disabled>
                            Move to…
                        </option>
                        <option value="__root">(Top level)</option>
                        {moveTargets(actions.tree, node).map((t) => (
                            <option key={t._id} value={t._id}>
                                {"\u00A0\u00A0".repeat(t.depth)}
                                {t.name}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {(hasChildren || adding) && expanded && (
                <ul role="group">
                    {children.map((child, i) => (
                        <TreeNode
                            key={child._id}
                            index={i}
                            siblingCount={children.length}
                            node={child}
                            depth={depth + 1}
                            selected={selected}
                            onSelect={onSelect}
                            isAdmin={isAdmin}
                            actions={actions}
                        />
                    ))}
                    {adding && (
                        <li
                            className="flex items-start py-1 pr-2"
                            style={{ paddingLeft: (depth + 1) * 16 + 4 + 26 }}
                        >
                            <InlineNameInput
                                placeholder="Submodule name"
                                withColors
                                onCancel={() => setAdding(false)}
                                onSubmit={async (name, color) => {
                                    const ok = await actions.addChild(node, name, color);
                                    if (ok) setAdding(false);
                                    return ok;
                                }}
                            />
                        </li>
                    )}
                </ul>
            )}
        </li>
    );
}

/* ---------------------------------------------------------------------
   Tree
   Props: projectId, selected (moduleId | null), onSelect(moduleId | null)
   --------------------------------------------------------------------- */
export default function ModuleTree({ projectId, selected = null, onSelect, initialTree }) {
    const { isAdmin } = useAuth();
    const { showToast } = useUI();
    const queryClient = useQueryClient();
    const [addingRoot, setAddingRoot] = useState(false);
    const [showArchived, setShowArchived] = useState(false);

    const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
        ...(showArchived
            ? {
                  queryKey: archivedTreeKey(projectId),
                  queryFn: async () =>
                      (await api.getModuleTree(projectId, { includeArchived: 1 }))?.modules ?? [],
                  enabled: !!projectId,
                  staleTime: 0,
              }
            : {
                  ...moduleTreeQuery(projectId),
                  ...(initialTree ? { initialData: initialTree } : {}), // server-fetched: no skeleton flash
              }),
    });
    const tree = data ?? [];

    const refresh = () => queryClient.invalidateQueries({ queryKey: moduleTreeKey(projectId) });

    // every mutation: run it, toast on error, refresh the tree on success.
    // Returns true/false so the inline editors know whether to close.
    const run = async (promise, successMsg) => {
        const result = await promise;
        if (result?.error) {
            showToast(result.error, "danger");
            return false;
        }
        if (successMsg) showToast(successMsg);
        await refresh();
        return true;
    };

    const actions = {
        tree,
        move: (node, parentId, index) => run(moveModule(node._id, parentId, index), "Module moved."),
        archive: async (node, archived) => {
            if (archived && containsId(node, selected)) onSelect?.(null);
            await run(
                setModuleArchived(node._id, archived),
                archived ? "Module archived." : "Module restored."
            );
        },
        addChild: (parent, name, color) =>
            run(createSubmodule(parent._id, { name, color }), "Submodule added."),
        rename: (node, name) => run(updateModule(node._id, { name }), "Module renamed."),
        remove: async (node) => {
            const n = countNodes(node);
            const confirmed = await confirmDelete({
                title: `Delete "${node.name}"?`,
                text:
                    n > 1
                        ? `This also deletes its ${n - 1} submodule${n > 2 ? "s" : ""}. Tasks are kept but become unassigned from any module.`
                        : "Tasks in this module are kept but become unassigned from any module.",
            });
            if (!confirmed) return;
            // leave the selection if it is about to disappear
            if (containsId(node, selected)) onSelect?.(null);
            await run(deleteModule(node._id), "Module deleted.");
        },
    };

    return (
        <nav aria-label="Modules" className="flex flex-col min-h-0">
            <div className="flex items-center justify-between gap-2 mb-2 px-1">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-secondary">
                    <FolderTree size={13} /> Modules
                </h3>
                {isAdmin && (
                    <button
                        type="button"
                        onClick={() => setAddingRoot(true)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:bg-primary-light px-2 py-1 rounded-md"
                    >
                        <Plus size={12} /> Add module
                    </button>
                )}
            </div>

            {isAdmin && (
                <label className="flex items-center gap-1.5 text-xs text-text-secondary px-1 mb-1 cursor-pointer w-fit">
                    <input
                        type="checkbox"
                        checked={showArchived}
                        onChange={(e) => setShowArchived(e.target.checked)}
                    />
                    Show archived
                </label>
            )}

            {/* "everything" row clears the filter */}
            <button
                type="button"
                onClick={() => onSelect?.(null)}
                className={`flex items-center gap-2 text-left text-sm px-2 py-1.5 mb-1 rounded-lg border-l-2 transition-colors ${
                    selected == null
                        ? "bg-primary-light border-primary font-semibold text-primary"
                        : "border-transparent text-text-primary hover:bg-border/40"
                }`}
            >
                <Layers size={14} /> All tasks
            </button>

            {isLoading && (
                <div className="space-y-2 px-1 py-2" aria-busy="true" aria-label="Loading modules">
                    {[70, 55, 62].map((w) => (
                        <div
                            key={w}
                            className="h-6 rounded-md bg-border/60 animate-pulse"
                            style={{ width: `${w}%` }}
                        />
                    ))}
                </div>
            )}

            {isError && (
                <div className="px-2 py-3 text-sm text-red-500" role="alert">
                    {error?.message || "Could not load modules."}
                    <button
                        type="button"
                        onClick={() => refetch()}
                        className="ml-2 inline-flex items-center gap-1 text-primary font-semibold"
                    >
                        <RefreshCw size={12} className={isFetching ? "animate-spin" : ""} /> Retry
                    </button>
                </div>
            )}

            {!isLoading && !isError && (
                <ul role="tree" className="space-y-0.5 overflow-y-auto">
                    {tree.map((node, i) => (
                        <TreeNode
                            key={node._id}
                            index={i}
                            siblingCount={tree.length}
                            node={node}
                            depth={0}
                            selected={selected}
                            onSelect={onSelect}
                            isAdmin={isAdmin}
                            actions={actions}
                        />
                    ))}
                    {addingRoot && (
                        <li className="py-1 pr-2" style={{ paddingLeft: 30 }}>
                            <InlineNameInput
                                placeholder="Module name"
                                withColors
                                onCancel={() => setAddingRoot(false)}
                                onSubmit={async (name, color) => {
                                    const ok = await run(
                                        createModule(projectId, { name, color }),
                                        "Module added."
                                    );
                                    if (ok) setAddingRoot(false);
                                    return ok;
                                }}
                            />
                        </li>
                    )}
                </ul>
            )}

            {!isLoading && !isError && tree.length === 0 && !addingRoot && (
                <p className="text-xs text-text-muted px-2 py-3">
                    No modules yet.{isAdmin ? " Click “Add module”, then use “+” on a module to add submodules inside it." : ""}
                </p>
            )}
        </nav>
    );
}
