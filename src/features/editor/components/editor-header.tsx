'use client'

import {SidebarTrigger} from "@/components/ui/sidebar";
import {Button} from "@/components/ui/button";
import {SaveIcon} from "lucide-react";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbSeparator
} from "@/components/ui/breadcrumb";
import Link from "next/link";
import {useSuspenseWorkflow, useUpdateWorkflow, useUpdateWorkflowName} from "@/features/workflows/hooks/use-workflows";
import {useCallback, useEffect, useRef, useState} from "react";
import {Input} from "@/components/ui/input";
import {useAtomValue} from "jotai";
import {editorAtom} from "@/features/editor/store/atoms";


export const EditorSaveButton = ({workflowId}: { workflowId: string }) => {
    const editor = useAtomValue(editorAtom);
    const saveWorkflow = useUpdateWorkflow();

    const handleSave = useCallback(() => {
        if (!editor) return;

        const nodes = editor.getNodes();
        const edges = editor.getEdges();

        saveWorkflow.mutate({
            id: workflowId,
            nodes,
            edges,
        });
    }, [editor, saveWorkflow, workflowId]);

    // Save on Ctrl+S / Cmd+S
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                if (saveWorkflow.isPending) return;
                handleSave();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [handleSave]);

    return (
        <div className="ml-auto">
            <Button size="sm" onClick={handleSave} disabled={saveWorkflow.isPending}>
                <SaveIcon className="size-4"/>
            </Button>
        </div>
    )
}

export const EditorNameInput = ({workflowId}: { workflowId: string }) => {
    const {data: workflow} = useSuspenseWorkflow(workflowId);
    const updateWorkflowName = useUpdateWorkflowName();

    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState(workflow.name);

    const input = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (workflow.name)
            setName(workflow.name);
    }, [workflow.name])

    useEffect(() => {
        if (isEditing && input.current) {
            input.current.focus();
            input.current.select();
        }
    }, [isEditing])

    const handleSave = async () => {
        if (name === workflow.name) {
            setIsEditing(false);
            return;
        }

        try {
            await updateWorkflowName.mutateAsync({id: workflowId, name}, {
                onSuccess: () => {
                    setIsEditing(false);
                }
            });
        } catch {
            setName(workflow.name);
        } finally {
            setIsEditing(false);
        }

    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            handleSave();
        } else if (e.key === "Escape") {
            setName(workflow.name);
            setIsEditing(false);
        }
    }

    if (isEditing) {
        return (
            <BreadcrumbItem>
                <Input
                    disabled={updateWorkflowName.isPending}
                    ref={input}
                    className="h-7 w-auto min-w-[100px] px-2"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={handleSave}
                    onKeyDown={handleKeyDown}
                />
            </BreadcrumbItem>
        )
    }

    return (
        <BreadcrumbItem
            onClick={() => setIsEditing(true)}
            className="cursor-pointer hover:text-foreground transition-colors"
        >
            {workflow.name}
        </BreadcrumbItem>
    )
}

export const EditorBreadcrumbs = ({workflowId}: { workflowId: string }) => {
    return (
        <Breadcrumb>
            <BreadcrumbList>
                <BreadcrumbItem>
                    <BreadcrumbLink>
                        <Link prefetch href="/workflows">
                            Workflows
                        </Link>
                    </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator/>
                <EditorNameInput workflowId={workflowId}/>
            </BreadcrumbList>
        </Breadcrumb>
    )
}

export const EditorHeader = ({workflowId}: { workflowId: string }) => {
    return (
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 bg-background">
            <SidebarTrigger/>
            <div className="flex flex-row justify-between items-center gap-x-4 w-full">
                <EditorBreadcrumbs workflowId={workflowId}/>
                <EditorSaveButton workflowId={workflowId}/>
            </div>
        </header>
    )
}
