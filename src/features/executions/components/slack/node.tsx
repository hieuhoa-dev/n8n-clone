'use client'

import {Node, NodeProps, useReactFlow} from "@xyflow/react";
import {memo, useState} from "react";
import {BaseExecutionNode} from "../base-execution-node";
import {SlackDialog, type SlackFormValues} from "@/features/executions/components/slack/dialog";
import {useNodeStatus} from "@/features/executions/hooks/use-node-status";
import {SLACK_CHANNEL_NAME} from "@/inngest/channels/slack";
import {fetchSlackRealtimeToken} from "@/features/executions/components/slack/action";


type SlackNodeData = {
   webhookUrl?: string;
   content?: string;
};

type SlackNodeProps = Node<SlackNodeData>;

export const SlackNode = memo((props: NodeProps<SlackNodeProps>) => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const {setNodes} = useReactFlow();

    const nodeStatus = useNodeStatus({
        nodeId: props.id,
        channel: SLACK_CHANNEL_NAME,
        topic: "status",
        refreshToken: fetchSlackRealtimeToken,
    });

    const handleOpenSettings = () => setDialogOpen(true);

    const handleSubmit = (values: SlackFormValues) => {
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
            <SlackDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSubmit={handleSubmit}
                defaultValues={nodeData}
            />
            <BaseExecutionNode
                {...props}
                id={props.id}
                Icon="/images/slack.svg"
                name="Slack"
                status={nodeStatus}
                description={description}
                onSettings={handleOpenSettings}
                onDoubleClick={handleOpenSettings}
            />
        </>
    )
});

SlackNode.displayName = "SlackNode";