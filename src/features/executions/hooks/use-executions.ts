import {useMutation, useQuery, useQueryClient, useSuspenseQuery} from "@tanstack/react-query";
import {useTRPC} from "@/trpc/client";
import {toast} from "sonner";
import {useExecutionParams} from "./use-executions-params";

/**
 * Hook to fetch all executions using Suspense.
 */
export const useSuspenseExecutions = () => {
    const trpc = useTRPC();
    const [params] = useExecutionParams();

    return useSuspenseQuery(trpc.executions.getMany.queryOptions(params));
}


/**
 * Hook to fetch a single execution using Suspense.
 */
export const useSuspenseExecution = (id: string) => {
    const trpc = useTRPC();
    return useSuspenseQuery(trpc.executions.getOne.queryOptions({id}));
};