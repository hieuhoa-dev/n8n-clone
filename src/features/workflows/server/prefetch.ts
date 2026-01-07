import {inferInput} from "@trpc/tanstack-react-query";
import {prefetch, trpc} from "@/trpc/server";

type Input = inferInput<typeof trpc.workflows.getMany>;

/**
 * Prefetches all workflows
 */
export const prefetchWorkflows = (params: Input) => {
    return prefetch(trpc.workflows.getMany.queryOptions(params));
}

/**
 * Prefetches a single workflow
 * */
export const prefetchWorkflow = (id: string) => {
    return prefetch(trpc.workflows.getOne.queryOptions({id}));
}

