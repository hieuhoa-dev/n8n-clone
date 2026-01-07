import {Suspense} from "react";
import {ErrorBoundary} from "react-error-boundary";

import {Editor, EditorError, EditorLoading} from "@/features/editor/components/editor";

import {requireAuth} from "@/lib/auth-utils";
import {HydrateClient} from "@/trpc/server";
import {prefetchWorkflow} from "@/features/workflows/server/prefetch";
import {EditorHeader} from "@/features/editor/components/editor-header";


interface Props {
    params: Promise<{
        workflowId: string;
    }>;
}

const page = async ({params}: Props) => {
    await requireAuth();

    const {workflowId} = await params;
    prefetchWorkflow(workflowId);

    return (
        <HydrateClient>
            <ErrorBoundary fallback={<EditorError/>}>
                <Suspense fallback={<EditorLoading/>}>
                    <EditorHeader workflowId={workflowId}/>
                    <main className="flex-1">
                        <Editor workflowId={workflowId}/>
                    </main>
                </Suspense>
            </ErrorBoundary>
        </HydrateClient>
    );
}

export default page;