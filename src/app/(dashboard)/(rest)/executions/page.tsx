import {requireAuth} from "@/lib/auth-utils";
import {SearchParams} from "nuqs/server";
import {executionParamsLoader} from "@/features/executions/server/params-loader";
import {prefetchExecutions} from "@/features/executions/server/prefetch";
import {HydrateClient} from "@/trpc/server";
import {ErrorBoundary} from "react-error-boundary";
import {Suspense} from "react";
import {ExecutionsList, ExecutionsContainer,ExecutionsError,ExecutionsLoading} from "@/features/executions/components/executions";

type Props = {
    searchParams: Promise<SearchParams>;
}

const page = async ({searchParams}: Props) => {
    await requireAuth();

    const params = await executionParamsLoader(searchParams);
    prefetchExecutions(params);

    return (
        <ExecutionsContainer>
            <HydrateClient>
                <ErrorBoundary fallback={<ExecutionsError/>}>
                    <Suspense fallback={<ExecutionsLoading/>}>
                        <ExecutionsList/>
                    </Suspense>
                </ErrorBoundary>
            </HydrateClient>
        </ExecutionsContainer>
    );
}

export default page;