import {requireAuth} from "@/lib/auth-utils";
import {prefetchWorkflows} from "@/features/workflows/server/prefetch";
import {HydrateClient} from "@/trpc/server";
import {ErrorBoundary} from "react-error-boundary";
import type {SearchParams} from "nuqs/server";
import {Suspense} from "react";
import {
    WorkflowsContainer,
    WorkflowsError,
    WorkflowsList,
    WorkflowsLoading
} from "@/features/workflows/components/workflows";
import {workflowsParamLoader} from "@/features/workflows/server/params-loader";

type Props = {
    searchParams: Promise<SearchParams>;
};

const page = async ({searchParams}: Props) => {
    await requireAuth();
    const params = await workflowsParamLoader(searchParams);

    prefetchWorkflows(params);

    return (
        <WorkflowsContainer>
            <HydrateClient>
                <ErrorBoundary fallback={<WorkflowsError/>}>
                    <Suspense fallback={<WorkflowsLoading/>}>
                        <WorkflowsList/>
                    </Suspense>
                </ErrorBoundary>
            </HydrateClient>
        </WorkflowsContainer>
    );
}

export default page;