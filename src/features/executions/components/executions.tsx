'use client';

import {formatDistanceToNow} from "date-fns";
import {CheckCircle2Icon, ClockIcon, Loader2Icon, XCircleIcon} from "lucide-react";

import {
    EmptyView,
    EntityContainer,
    EntityHeader, EntityItem, EntityList,
    EntityPagination,
    ErrorView,
    LoadingView
} from "@/components/entity-components";

import {
    useSuspenseExecution,
    useSuspenseExecutions
} from "@/features/executions/hooks/use-executions";
import {useExecutionParams} from "@/features/executions/hooks/use-executions-params";

import {ExecutionStatus} from "@/generated/prisma/enums";
import type {ExecutionModel} from "@/generated/prisma/models/Execution";


export const ExecutionsList = () => {
    const executions = useSuspenseExecutions();

    if (executions.data.items.length === 0)
        return <ExecutionsEmpty/>

    return (
        <EntityList
            items={executions.data.items}
            getKey={(execution, _) => execution.id}
            renderItem={(execution) => (
                <ExecutionItem data={execution}/>
            )}
            emptyView={<ExecutionsEmpty/>}
        />
    );
}

export const ExecutionPagination = () => {
    const executions = useSuspenseExecutions();
    const [params, setParams] = useExecutionParams();

    return (
        <EntityPagination
            disabled={executions.isFetching}
            page={executions.data.page}
            totalPages={executions.data.totalPages}
            onPageChange={(page) => setParams({...params, page})}/>
    )
}

export const ExecutionsHeader = () => {
    return (
        <EntityHeader
            title="Executions"
            description="View your workflow execution history"
        />
    )
}

export const ExecutionsContainer = ({children}: { children: React.ReactNode }) => {
    return (
        <EntityContainer
            header={<ExecutionsHeader/>}
            pagination={<ExecutionPagination/>}
        >
            {children}
        </EntityContainer>
    )
}

export const ExecutionsLoading = () => {
    return <LoadingView/>
}

export const ExecutionsError = () => {
    return <ErrorView/>
}

export const ExecutionsEmpty = () => {
    return (
        <EmptyView
            message="You haven't created any executions yet. Get started by running your first workflow."
        />
    )
}


const getStatusIcon = (status: ExecutionStatus) => {
    switch (status) {
        case ExecutionStatus.SUCCEEDED:
            return <CheckCircle2Icon className="size-5 text-green-600"/>;
        case ExecutionStatus.FAILED:
            return <XCircleIcon className="size-5 text-red-600"/>;
        case ExecutionStatus.RUNNING:
            return <Loader2Icon className="size-5 text-blue-600 animate-spin"/>;
        default:
            return <ClockIcon className="size-5 text-muted-foreground"/>;
    }
}

const formatStatus = (status: ExecutionStatus) => {
    return status.charAt(0) + status.slice(1).toLowerCase();
}


export const ExecutionItem = (
    {data}: {
        data: ExecutionModel & {
            workflow: {
                id: string
                name: string
            }
        }
    }) => {
    const duration = data.completedAt
        ? Math.round(
            (new Date(data.completedAt).getTime() - new Date(data.startedAt).getTime()) / 1000)
        : null;

    const subtitle = (
        <>
            {data.workflow.name} &bull; Started {' '}
            {formatDistanceToNow(new Date(data.startedAt), {addSuffix: true})}
            {duration !== null && <>{' '} &bull; Took: {duration}s</>}
        </>
    )

    return (
        <EntityItem
            href={`/executions/${data.id}`}
            title={formatStatus(data.status)}
            subtitle={subtitle}
            image={
                <div className="size-8 flex items-center justify-center">
                    {getStatusIcon(data.status)}
                </div>
            }
        />
    )
}
