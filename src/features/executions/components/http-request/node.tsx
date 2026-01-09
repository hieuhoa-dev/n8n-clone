'use client'

import type {Node, NodeProps} from "@xyflow/react";
import {GlobeIcon} from "lucide-react";
import {memo} from "react";
import {BaseExecutionNode} from "../base-execution-node";

type HttpRequestNodeData = {
    endpoint?: string;
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: string;
    [key: string]: unknown;
};

type HttpRequestNodeProps = Node<HttpRequestNodeData>;

export const HttpRequestNode = memo((props: NodeProps<HttpRequestNodeProps>) => {
    const description = props.data?.endpoint
        ? `HTTP ${props.data.method || 'GET'} : ${props.data.endpoint}`
        : "Not configured";

    return (
        <>
            <BaseExecutionNode
                {...props}
                id={props.id}
                Icon={GlobeIcon}
                name="HTTP Request"
                description={description}
                onSettings={() => {
                }}
                onDoubleClick={() => {
                }}
            />
        </>
    )
});

HttpRequestNode.displayName = "HttpRequestNode";