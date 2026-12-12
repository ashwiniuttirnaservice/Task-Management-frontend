// Pure helpers for the module tree shape returned by GET /projects/:id/modules:
//   [{ _id, name, color, taskCount, parentId, children: [...] }]

export const MODULE_COLORS = [
    "#4F46E5", // indigo
    "#0D9488", // teal
    "#F59E0B", // amber
    "#EF4444", // red
    "#8B5CF6", // violet
    "#3B82F6", // blue
];

export const MODULE_NAME_MAX = 80;

// Depth-first flatten, each entry gets its `depth` (roots = 0) and `path` ("A / B / C")
export function flattenTree(tree = [], depth = 0, trail = []) {
    const out = [];
    for (const node of tree) {
        const path = [...trail, node.name];
        out.push({ ...node, depth, path: path.join(" / ") });
        out.push(...flattenTree(node.children ?? [], depth + 1, path));
    }
    return out;
}

export function findNode(tree = [], id) {
    for (const node of tree) {
        if (node._id === id) return node;
        const hit = findNode(node.children ?? [], id);
        if (hit) return hit;
    }
    return null;
}

// true when `id` is `node` itself or anywhere under it
export function containsId(node, id) {
    if (!node || !id) return false;
    if (node._id === id) return true;
    return (node.children ?? []).some((c) => containsId(c, id));
}

// number of nodes in a subtree (node + all descendants)
export function countNodes(node) {
    return 1 + (node.children ?? []).reduce((n, c) => n + countNodes(c), 0);
}

// Returns an error string, or "" when the name is acceptable
export function validateModuleName(name) {
    const v = (name ?? "").trim();
    if (!v) return "Module name is required";
    if (v.length > MODULE_NAME_MAX) return `Max ${MODULE_NAME_MAX} characters`;
    return "";
}

// Valid "Move to…" targets for `node`: every node except itself and its descendants,
// as flat { _id, name, depth } entries (document order, for an indented <select>).
export function moveTargets(tree, node) {
    return flattenTree(tree).filter((n) => !containsId(node, n._id));
}

// The top-level module that contains `id` (or `id` itself when it is top level); null if unknown
export function findRoot(tree = [], id) {
    return tree.find((root) => containsId(root, id)) ?? null;
}

// All descendants of `node` as a flat, indented list: [{ _id, name, depth (1 = direct child), path }]
export function descendantOptions(node) {
    return flattenTree(node?.children ?? []).map((n) => ({ ...n, depth: n.depth + 1 }));
}

// Root -> node trail for `id` as [{ _id, name }]; [] when the id is not in the tree
export function pathTo(tree = [], id) {
    for (const node of tree) {
        if (node._id === id) return [{ _id: node._id, name: node.name }];
        const rest = pathTo(node.children ?? [], id);
        if (rest.length) return [{ _id: node._id, name: node.name }, ...rest];
    }
    return [];
}

// Task totals for a node (counts are already rolled up by the API): { total, done, overdue, pct }
export function statsOf(node) {
    const total = node?.taskCount ?? 0;
    const done = Math.min(node?.doneCount ?? 0, total);
    const overdue = Math.min(node?.overdueCount ?? 0, total);
    return { total, done, overdue, pct: total ? Math.round((done / total) * 100) : 0 };
}

export const MODULE_VIEWS = ["tree", "path", "cards", "diagram"];
export const normalizeView = (v) => (MODULE_VIEWS.includes(v) ? v : "tree");
