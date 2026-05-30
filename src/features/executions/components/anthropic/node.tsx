'use client'

import {Node, NodeProps, useReactFlow} from "@xyflow/react";
import {memo, useState} from "react";
import {BaseExecutionNode} from "../base-execution-node";
import {AVAILABLE_MODELS, AnthropicDialog, type AnthropicFormValues} from "@/features/executions/components/anthropic/dialog";
import {useNodeStatus} from "@/features/executions/hooks/use-node-status";
import {ANTHROPIC_CHANNEL_NAME} from "@/inngest/channels/anthropic";
import {fetchAnthropicRealtimeToken} from "@/features/executions/components/anthropic/action";


type AnthropicNodeData = {
    variableName?: string;
    credentialId?: string;
    model?: typeof AVAILABLE_MODELS[number];
    systemPrompt?: string;
    userPrompt?: string;
};

type AnthropicNodeProps = Node<AnthropicNodeData>;

export const AnthropicNode = memo((props: NodeProps<AnthropicNodeProps>) => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const {setNodes} = useReactFlow();

    const nodeStatus = useNodeStatus({
        nodeId: props.id,
        channel: ANTHROPIC_CHANNEL_NAME,
        topic: "status",
        refreshToken: fetchAnthropicRealtimeToken,
    });

    const handleOpenSettings = () => setDialogOpen(true);

    const handleSubmit = (values: AnthropicFormValues) => {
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
            <AnthropicDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSubmit={handleSubmit}
                defaultValues={nodeData}
            />
            <BaseExecutionNode
                {...props}
                id={props.id}
                Icon="/images/anthropic.svg"
                name="Anthropic"
                status={nodeStatus}
                description={description}
                onSettings={handleOpenSettings}
                onDoubleClick={handleOpenSettings}
            />
        </>
    )
});

AnthropicNode.displayName = "AnthropicNode";