import {PAGINATION} from "@/config/constants";
import {useEffect, useState} from "react";

interface useEntitySearchProps<T extends {
    search: string;
    page: number
}> {
    params: T;
    setParams: (newParams: T) => void;
    debounceMs?: number; // Optional delay time in milliseconds (default: 500ms)
}

export function useEntitySearch<T extends {
    search: string;
    page: number
}>({
       params,
       setParams,
       debounceMs = 500,
   }: useEntitySearchProps<T>) {
    const [localSearch, setLocalSearch] = useState(params.search);

    useEffect(() => {
        // If the local search is cleared, update immediately
        if (localSearch === "" && params.search !== "") {
            setParams({
                ...params,
                search: "",
                page: PAGINATION.DEFAULT_PAGE
            });
            return;
        }

        const timer = setTimeout(() => {
            if (localSearch !== params.search) {
                setParams({
                    ...params,
                    search: localSearch,
                    page: PAGINATION.DEFAULT_PAGE
                });
            }
        }, debounceMs);

        return () => clearTimeout(timer);
    }, [localSearch, setParams, debounceMs]);

    useEffect(() => {
        setLocalSearch(params.search);
    }, [params.search]);

    return {
        searchValue: localSearch,
        onSearchChange: setLocalSearch,
    };
}