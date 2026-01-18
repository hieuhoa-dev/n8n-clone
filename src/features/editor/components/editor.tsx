'use client'

import {
    ReactFlow,
    applyNodeChanges,
    applyEdgeChanges,
    addEdge,
    type Edge,
    type Node,
    type NodeChange,
    type EdgeChange,
    type Connection,
    Panel,
    Background,
    Controls,
    MiniMap
} from '@xyflow/react';
import {useSetAtom} from "jotai";

import {useSuspenseWorkflow} from "@/features/workflows/hooks/use-workflows";
import {ErrorView, LoadingView} from "@/components/entity-components";

import '@xyflow/react/dist/style.css';
import {useCallback, useMemo, useState} from "react";
import {nodeComponents} from "@/config/node-components";
import {AddNodeButton} from "./add-node-button";
import {editorAtom} from "@/features/editor/store/atoms";
import {NodeType} from "@/generated/prisma/enums";
import {ExecuteWorkButton} from "@/features/editor/components/execute-work-button";


export const EditorLoading = () => {
    return <LoadingView message="Loading editor..."/>;
}

export const EditorError = () => {
    return <ErrorView message="Error loading editor"/>
}

export const Editor = ({workflowId}: { workflowId: string }) => {
    const {data: workflow} = useSuspenseWorkflow(workflowId);

    const setEditor = useSetAtom(editorAtom);

    const [nodes, setNodes] = useState<Node[]>(workflow.nodes);
    const [edges, setEdges] = useState<Edge[]>(workflow.edges);


    const onNodesChange = useCallback(
        (changes: NodeChange[]) => setNodes((nodesSnapshot) => applyNodeChanges(changes, nodesSnapshot)),
        [],
    );
    const onEdgesChange = useCallback(
        (changes: EdgeChange[]) => setEdges((edgesSnapshot) => applyEdgeChanges(changes, edgesSnapshot)),
        [],
    );
    const onConnect = useCallback(
        (params: Connection) => setEdges((edgesSnapshot) => addEdge(params, edgesSnapshot)),
        [],
    );

    const hasManualTrigger = useMemo(() => {
        return nodes.some(node => node.type === NodeType.MANUAL_TRIGGER);
    }, [nodes]);

    return (
        <div className="size-full">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                nodeTypes={nodeComponents}
                onInit={setEditor}
                fitView
                snapGrid={[10, 10]}
                snapToGrid
                panOnScroll
                panOnDrag={false}
                selectionOnDrag
                proOptions={{
                    hideAttribution: true,
                }}
            >
                <Background/>
                <Controls/>
                <MiniMap/>
                <Panel position="top-right">
                    <AddNodeButton/>
                </Panel>
                {hasManualTrigger && (
                    <Panel position="bottom-center">
                        <ExecuteWorkButton workflowId={workflowId}/>
                    </Panel>
                )}
            </ReactFlow>
        </div>
    );
}

