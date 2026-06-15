import {requireAuth} from "@/lib/auth-utils";
import {ExecutionView} from "@/features/executions/components/execution";
import {HydrateClient} from "@/trpc/server";
import {ErrorBoundary} from "react-error-boundary";
import {Suspense} from "react";
import {ExecutionsError, ExecutionsLoading} from "@/features/executions/components/executions";
import {prefetchExecution} from "@/features/executions/server/prefetch";

interface Props {
    params: Promise<{
        executionId: string;
    }>;
}

const page = async ({params}: Props) => {
    await requireAuth();

    const {executionId} = await params;
    prefetchExecution(executionId);

    return (
        <div className="p-4 md:px-10 md:py-6 h-full">
            <div className="mx-auto max-w-screen-md w-full flex flex-col gap-y-8 h-full">
                <HydrateClient>
                    <ErrorBoundary fallback={<ExecutionsError/>}>
                        <Suspense fallback={<ExecutionsLoading/>}>
                            <ExecutionView executionId={executionId}/>
                        </Suspense>
                    </ErrorBoundary>
                </HydrateClient>
            </div>
        </div>
    );
}

export default page;