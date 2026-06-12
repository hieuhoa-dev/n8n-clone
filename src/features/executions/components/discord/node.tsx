'use client'

import {Node, NodeProps, useReactFlow} from "@xyflow/react";
import {memo, useState} from "react";
import {BaseExecutionNode} from "../base-execution-node";
import {DiscordDialog, type DiscordFormValues} from "@/features/executions/components/discord/dialog";
import {useNodeStatus} from "@/features/executions/hooks/use-node-status";
import {DISCORD_CHANNEL_NAME} from "@/inngest/channels/discord";
import {fetchDiscordRealtimeToken} from "@/features/executions/components/discord/action";


type DiscordNodeData = {
   webhookUrl?: string;
   content?: string;
   username?: string;
};

type DiscordNodeProps = Node<DiscordNodeData>;

export const DiscordNode = memo((props: NodeProps<DiscordNodeProps>) => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const {setNodes} = useReactFlow();

    const nodeStatus = useNodeStatus({
        nodeId: props.id,
        channel: DISCORD_CHANNEL_NAME,
        topic: "status",
        refreshToken: fetchDiscordRealtimeToken,
    });

    const handleOpenSettings = () => setDialogOpen(true);

    const handleSubmit = (values: DiscordFormValues) => {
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
    const description = nodeData?.content
        ? `Send: ${nodeData.content.slice(0,50)}...`
        : "Not configured";

    return (
        <>
            <DiscordDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSubmit={handleSubmit}
                defaultValues={nodeData}
            />
            <BaseExecutionNode
                {...props}
                id={props.id}
                Icon="/images/discord.svg"
                name="Discord"
                status={nodeStatus}
                description={description}
                onSettings={handleOpenSettings}
                onDoubleClick={handleOpenSettings}
            />
        </>
    )
});

DiscordNode.displayName = "DiscordNode";