import {useMutation, useQueryClient, useSuspenseQuery} from "@tanstack/react-query";
import {useTRPC} from "@/trpc/client";
import {toast} from "sonner";
import {useWorkflowParams} from "@/features/workflows/hooks/use-workflows-params";

/**
 * Hook to fetch all workflows using Suspense.
 */
export const useSuspenseWorkflows = () => {
    const trpc = useTRPC();
    const [params] = useWorkflowParams();
    return useSuspenseQuery(trpc.workflows.getMany.queryOptions(params));
}

/**
 * Hook to create new workflows.
 */
export const useCreateWorkflow = () => {
    const queryClient = useQueryClient();
    const trpc = useTRPC();

    return useMutation(trpc.workflows.create.mutationOptions({
        onSuccess: (data) => {
            toast.success(`Workflow "${data.name}" created successfully.`);
            queryClient.invalidateQueries(trpc.workflows.getMany.queryOptions({}));
        },
        onError: (error) => {
            toast.error(`Failed to create workflow: ${error.message}`);
        },
    }));
}