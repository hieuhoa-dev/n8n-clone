import {HydrationBoundary} from "@tanstack/react-query";
import {getQueryClient, trpc} from "@/trpc/server";
import {dehydrate} from "@tanstack/query-core";

import {Client} from "@/app/client";
import {Suspense} from "react";

const Page = () => {
    const queryClient = getQueryClient();

    void queryClient.prefetchQuery(trpc.getUsers.queryOptions());

    return (
        <div>
            <HydrationBoundary state={dehydrate(queryClient)}>
                <Suspense fallback={<p>Loading...</p>}>
                    <Client/>
                </Suspense>
            </HydrationBoundary>
        </div>
    );
}

export default Page;
