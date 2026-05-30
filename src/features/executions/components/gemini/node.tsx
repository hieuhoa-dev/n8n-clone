'use client'

import {Node, NodeProps, useReactFlow} from "@xyflow/react";
import {memo, useState} from "react";
import {BaseExecutionNode} from "../base-execution-node";
import {AVAILABLE_MODELS, GeminiDialog, type GeminiFormValues} from "@/features/executions/components/gemini/dialog";
import {useNodeStatus} from "@/features/executions/hooks/use-node-status";
import {GEMINI_CHANNEL_NAME} from "@/inngest/channels/gemini";
import {fetchGeminiRealtimeToken} from "@/features/executions/components/gemini/action";


type GeminiNodeData = {
    variableName?: string;
    credentialId?: string;
    model?: typeof AVAILABLE_MODELS[number];
    systemPrompt?: string;
    userPrompt?: string;
};

type GeminiNodeProps = Node<GeminiNodeData>;

export const GeminiNode = memo((props: NodeProps<GeminiNodeProps>) => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const {setNodes} = useReactFlow();

    const nodeStatus = useNodeStatus({
        nodeId: props.id,
        channel: GEMINI_CHANNEL_NAME,
        topic: "status",
        refreshToken: fetchGeminiRealtimeToken,
    });

    const handleOpenSettings = () => setDialogOpen(true);

    const handleSubmit = (values: GeminiFormValues) => {
        setNodes((nodes) => nodes.map((node) => {
            if (node.id === props.id) {
                return {
                    ...node,
                    data: {
                        ...node.data,
                        ...values
                    },
                };
            }
            return node;
        }));
    };

    const nodeData = props.data;
    const description = nodeData?.userPrompt
        ? `${nodeData.model || AVAILABLE_MODELS[0]}: ${nodeData.userPrompt.slice(0,50)}...`
        : "Not configured";

    return (
        <>
            <GeminiDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSubmit={handleSubmit}
                defaultValues={nodeData}
            />
            <BaseExecutionNode
                {...props}
                id={props.id}
                Icon="/images/gemini.svg"
                name="Gemini"
                status={nodeStatus}
                description={description}
                onSettings={handleOpenSettings}
                onDoubleClick={handleOpenSettings}
            />
        </>
    )
});

GeminiNode.displayName = "GeminiNode";