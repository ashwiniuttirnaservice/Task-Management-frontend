import { useState, useEffect } from "react";

export function useModalAnimation(isOpen) {
    const [isVisible, setIsVisible] = useState(isOpen);
    const [isAnimating, setIsAnimating] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setIsVisible(true);
            setIsAnimating(true);
        } else {
            setIsAnimating(true);
            const timer = setTimeout(() => {
                setIsVisible(false);
                setIsAnimating(false);
            }, 300); // duration of exit animation

            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    const backdropClass = isOpen ? "modal-backdrop-enter" : "modal-backdrop-exit";
    const contentClass = isOpen ? "modal-content-enter" : "modal-content-exit";

    return {
        isVisible,
        isAnimating,
        backdropClass,
        contentClass,
    };
}
