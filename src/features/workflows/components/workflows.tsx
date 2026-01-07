'use client';

import {formatDistanceToNow} from "date-fns";
import {useCreateWorkflow, useDeleteWorkflow, useSuspenseWorkflows} from "@/features/workflows/hooks/use-workflows";
import {
    EmptyView,
    EntityContainer,
    EntityHeader, EntityItem, EntityList,
    EntityPagination,
    EntitySearch, ErrorView,
    LoadingView
} from "@/components/entity-components";
import {useUpgradeModal} from "@/hooks/use-upgrade-modal";
import {useRouter} from "next/navigation";
import {useWorkflowParams} from "@/features/workflows/hooks/use-workflows-params";
import {useEntitySearch} from "@/hooks/use-entity-search";
import type {WorkflowModel} from "@/generated/prisma/models/Workflow";
import {WorkflowIcon} from "lucide-react";

export const WorkflowSearch = () => {
    const [params, setParams] = useWorkflowParams();
    const {searchValue, onSearchChange} = useEntitySearch({params, setParams});

    return (
        <EntitySearch
            value={searchValue}
            onChange={onSearchChange}
            placeholder="Search workflows..."
        />
    );
}

export const WorkflowsList = () => {
    const workflows = useSuspenseWorkflows();

    if (workflows.data.items.length === 0)
        return <WorkflowsEmpty/>

    return (
        <EntityList
            items={workflows.data.items}
            getKey={(workflow, _) => workflow.id}
            renderItem={(workflow) => (
                <WorkflowItem data={workflow}/>
            )}
            emptyView={<WorkflowsEmpty/>}
        />
    );
}

export const WorkflowPagination = () => {
    const workflows = useSuspenseWorkflows();
    const [params, setParams] = useWorkflowParams();

    return (
        <EntityPagination
            disabled={workflows.isFetching}
            page={workflows.data.page}
            totalPages={workflows.data.totalPages}
            onPageChange={(page) => setParams({...params, page})}/>
    )
}

export const WorkflowsHeader = ({disabled}: { disabled?: boolean }) => {
    const createWorkflow = useCreateWorkflow();
    const router = useRouter();
    const {handleError, modal} = useUpgradeModal();

    const handleCreate = () => {
        createWorkflow.mutate(undefined, {
            onSuccess: (data) => {
                router.push(`/workflows/${data.id}`);
            },
            onError: (error) => {
                handleError(error);
            }
        });
    }
    return (
        <>
            {modal}
            <EntityHeader
                title="Workflows"
                description="Create and manage your workflows."
                onNew={handleCreate}
                newButtonLabel="New workflow"
                disabled={disabled}
                isCreating={createWorkflow.isPending}
            />
        </>
    )
}

export const WorkflowsContainer = ({children}: { children: React.ReactNode }) => {
    return (
        <EntityContainer
            header={<WorkflowsHeader/>}
            search={<WorkflowSearch/>}
            pagination={<WorkflowPagination/>}
        >
            {children}
        </EntityContainer>
    )
}

export const WorkflowsLoading = () => {
    return <LoadingView/>
}

export const WorkflowsError = () => {
    return <ErrorView/>
}

export const WorkflowsEmpty = () => {
    const router = useRouter();
    const createWorkflow = useCreateWorkflow();
    const {handleError, modal} = useUpgradeModal();

    const handleCreate = () => {
        createWorkflow.mutate(undefined, {
            onError: (error) => {
                handleError(error);
            },
            onSuccess: (data) => {
                router.push(`/workflows/${data.id}`);
            }
        });
    }
    return (
        <>
            {modal}
            <EmptyView
                onNew={handleCreate}
                message="You haven't created any workflows yet. Get started by creating a workflow."
            />
        </>
    )
}

export const WorkflowItem = ({data}: { data: WorkflowModel }) => {
    const removeWorkflow = useDeleteWorkflow();

    const handleRemove = () => {
        removeWorkflow.mutate({id: data.id});
    }

    return (
        <EntityItem
            href={`/workflows/${data.id}`}
            title={data.name}
            subtitle={
                <>
                    Updated {formatDistanceToNow(data.updatedAt, {addSuffix: true})}{" "}
                    &bull; Created{" "}
                    {formatDistanceToNow(data.createdAt, {addSuffix: true})}
                </>
            }
            image={
                <div className="size-8 flex items-center justify-center">
                    <WorkflowIcon className="size-5 text-muted-foreground"/>
                </div>
            }
            onRemove={handleRemove}
            isRemoving={removeWorkflow.isPending}
        />
    )
}