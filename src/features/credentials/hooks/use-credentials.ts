import {useMutation, useQuery, useQueryClient, useSuspenseQuery} from "@tanstack/react-query";
import {useTRPC} from "@/trpc/client";
import {toast} from "sonner";
import {useCredentialParams} from "./use-credentials-params";
import {CredentialType} from "@/generated/prisma/enums";

/**
 * Hook to fetch all credentials using Suspense.
 */
export const useSuspenseCredentials = () => {
    const trpc = useTRPC();
    const [params] = useCredentialParams();

    return useSuspenseQuery(trpc.credentials.getMany.queryOptions(params));
}

/**
 * Hook to create new credential.
 */
export const useCreateCredential = () => {
    const queryClient = useQueryClient();
    const trpc = useTRPC();

    return useMutation(trpc.credentials.create.mutationOptions({
        onSuccess: (data) => {
            toast.success(`Credential "${data.name}" created successfully.`);
            queryClient.invalidateQueries(trpc.credentials.getMany.queryOptions({}));
        },
        onError: (error) => {
            toast.error(`Failed to create credential: ${error.message}`);
        },
    }));
}

/**
 * Hook to remove a credential.
 */
export const useRemoveCredential = () => {
    const queryClient = useQueryClient();
    const trpc = useTRPC();

    return useMutation(trpc.credentials.remove.mutationOptions({
        onSuccess: (data) => {
            toast.success(`Credential "${data.name}" deleted successfully.`)
            queryClient.invalidateQueries(trpc.credentials.getMany.queryOptions({}));
            queryClient.invalidateQueries(trpc.credentials.getOne.queryFilter({id: data.id}));

        },
        onError: (error) => {
            toast.error(`Failed to delete credential: ${error.message}`);
        },
    }));
}


/**
 * Hook to fetch a single credential using Suspense.
 */
export const useSuspenseCredential = (id: string) => {
    const trpc = useTRPC();
    return useSuspenseQuery(trpc.credentials.getOne.queryOptions({id}));
};


/**
 * Hook to update a credential.
 */
export const useUpdateCredential = () => {
    const queryClient = useQueryClient();
    const trpc = useTRPC();

    return useMutation(trpc.credentials.update.mutationOptions({
        onSuccess: (data) => {
            toast.success(`Credential "${data.name}" saved.`);
            queryClient.invalidateQueries(trpc.credentials.getMany.queryOptions({}));
            queryClient.invalidateQueries(trpc.credentials.getOne.queryOptions({id: data.id}));
        },
        onError: (error) => {
            toast.error(`Failed to save credential: ${error.message}`);
        },
    }));
}

/**
 * Hook to fetch a single credentials using Type.
 */
export const useCredentialsByType = (type: CredentialType) => {
    const trpc = useTRPC();
    return useQuery(trpc.credentials.getByType.queryOptions({type}));
};
