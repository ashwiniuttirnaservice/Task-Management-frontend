/** 

"use client"

import { createContext, useContext, useEffect, useRef, useState } from "react"

const Ctx = createContext(null)


const useMultiSelect = () =>{
    const sharedData = useContext(Ctx);

    if(!sharedData) {
        throw new Error("Multiselect Subcomponent used outside <MultiSelect>")
    }

    return sharedData;
}



export const MultiSelect = () => {
    const [openDropdown, setOpenDropdown] = useState(false);

    const [searchQuery, setSearchQuery] = useState("");

    const containerRef = useRef(null);

    useEffect(() =>{
        if(!open) {
            setSearchQuery("");
            return;
        }


        // checkign mosue clikc


        const onMouse = (e) => {
            // if click is NOT inside the ocntianer,
            // close the dropdonw 
            if(
                containerRef.current 
                && !containerRef.current.contains(e.target)
            ) {
                setOpenDropdown(false)
            }
        }


        // on key event

        const onKey = (e) => {
            if(e.key ==='Escape') {
                setOpenDropdown(false);
            }
        }

        // attach thsee vents
        document.addEventListener("mousedown", onMouse);
        document.addEventListener("keydown", onKey)


        // clear teh evets on unount

        return () => {
            document.removeEventListener("mousedown", onMouse);
            document.removeEventListener("keydown", onKey)
        }
    }, [openDropdown]);

    // filterd

    


    // toggle


    // select all fiterd


}


*/