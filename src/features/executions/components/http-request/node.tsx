'use client'

import {Node, NodeProps, useReactFlow} from "@xyflow/react";
import {GlobeIcon} from "lucide-react";
import {memo, useState} from "react";
import {BaseExecutionNode} from "../base-execution-node";
import {HttpRequestDialog, type HttpRequestFormValues} from "@/features/executions/components/http-request/dialog";
import {useNodeStatus} from "@/features/executions/hooks/use-node-status";
import {HTTP_REQUEST_CHANNEL_NAME} from "@/inngest/channels/http-request";
import {fetchHttpRequestRealtimeToken} from "@/features/executions/components/http-request/action";

type HttpRequestNodeData = {
    variableName?: string;
    endpoint?: string;
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: string;
};

type HttpRequestNodeProps = Node<HttpRequestNodeData>;

export const HttpRequestNode = memo((props: NodeProps<HttpRequestNodeProps>) => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const {setNodes} = useReactFlow();

    const nodeStatus = useNodeStatus({
        nodeId: props.id,
        channel: HTTP_REQUEST_CHANNEL_NAME,
        topic: "status",
        refreshToken: fetchHttpRequestRealtimeToken,
    });

    const handleOpenSettings = () => setDialogOpen(true);

    const handleSubmit = (values: HttpRequestFormValues) => {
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
    const description = nodeData?.endpoint
        ? `${nodeData.method || 'GET'}: ${nodeData.endpoint}`
        : "Not configured";

    return (
        <>
            <HttpRequestDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSubmit={handleSubmit}
                defaultValues={nodeData}
            />
            <BaseExecutionNode
                {...props}
                id={props.id}
                Icon={GlobeIcon}
                name="HTTP Request"
                status={nodeStatus}
                description={description}
                onSettings={handleOpenSettings}
                onDoubleClick={handleOpenSettings}
            />
        </>
    )
});

HttpRequestNode.displayName = "HttpRequestNode";