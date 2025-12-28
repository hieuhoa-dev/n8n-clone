"use client";

import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";

import {useTRPC} from "@/trpc/client";
import {LogoutButton} from "@/app/logout";
import {Button} from "@/components/ui/button";


const Page = () => {
    const trpc = useTRPC();
    const queryClient = useQueryClient();
    const {data, isLoading} = useQuery(trpc.getWorkflows.queryOptions());

    const create = useMutation(trpc.createWorkflows.mutationOptions({
        onSuccess: () => {
            queryClient.invalidateQueries(trpc.getWorkflows.queryOptions());
        }
    }));

    const testAi = useMutation(trpc.testAi.mutationOptions());

    return (
        <div className="min-h-screen min-w-screen flex items-center justify-center flex-col gap-y-6">
            protected server component
            {JSON.stringify(data, null, 2)}
            <Button disabled={testAi.isPending} onClick={() => testAi.mutate()}>
                Test AI
            </Button>
            <Button disabled={create.isPending} onClick={() => create.mutate()}>
                Create Workflow
            </Button>
            <LogoutButton/>
        </div>
    );
}

export default Page;
