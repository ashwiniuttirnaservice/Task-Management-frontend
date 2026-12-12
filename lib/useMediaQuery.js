"use client";

import { useSyncExternalStore } from "react";

// Live matchMedia. `serverValue` is what the server render and the first client render use,
// so hydration never mismatches; the real value is applied right after hydration.
export default function useMediaQuery(query, serverValue = true) {
    return useSyncExternalStore(
        (notify) => {
            const mql = window.matchMedia(query);
            mql.addEventListener("change", notify);
            return () => mql.removeEventListener("change", notify);
        },
        () => window.matchMedia(query).matches,
        () => serverValue
    );
}
