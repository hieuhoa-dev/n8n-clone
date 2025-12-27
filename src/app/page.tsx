"use client";

import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";

import {useTRPC} from "@/trpc/client";
import {LogoutButton} from "@/app/logout";
import {Button} from "@/components/ui/button";


const Page = async () => {
    const trpc = useTRPC();
    const queryClient = useQueryClient();
    const {data} = await useQuery(trpc.getWorkflows.queryOptions());

    const create = useMutation(trpc.createWorkflows.mutationOptions({
        onSuccess: () => {
            queryClient.invalidateQueries(trpc.getWorkflows.queryOptions());
        }
    }));

    return (
        <div className="min-h-screen min-w-screen flex items-center justify-center flex-col gap-y-6">
            protected server component
            {JSON.stringify(data, null, 2)}
            <Button disabled={create.isPending} onClick={() => create.mutate()}>
                Create Workflow
            </Button>
            <LogoutButton/>
        </div>
    );
}

export default Page;
