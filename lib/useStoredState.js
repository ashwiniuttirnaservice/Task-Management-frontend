"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// localStorage-backed string state that is safe for SSR / hydration:
//  - first render always uses `initial` (so server and client markup match),
//  - the stored value is read in an effect (`loaded` flips to true afterwards),
//  - writes go to storage immediately; storage errors (private mode, quota) are swallowed.
// `validate(raw)` lets callers ignore stale / tampered values (they fall back to `initial`).
export default function useStoredState(key, initial, validate) {
    const [value, setValue] = useState(initial);
    const [loaded, setLoaded] = useState(false);
    const validateRef = useRef(validate);
    validateRef.current = validate;

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(key);
            if (raw !== null && (!validateRef.current || validateRef.current(raw))) setValue(raw);
        } catch {
            /* storage unavailable: keep the default */
        }
        setLoaded(true);
    }, [key]);

    const set = useCallback(
        (next) => {
            setValue(next);
            try {
                window.localStorage.setItem(key, next);
            } catch {
                /* ignore */
            }
        },
        [key]
    );

    return [value, set, loaded];
}
