'use client';

import type {NodeProps} from "@xyflow/react";
import {PlusIcon} from "lucide-react";
import {memo, useState} from "react";
import {PlaceholderNode} from "@/components/react-flow/placeholder-node";
import {WorkflowNode} from "@/components/workflow-node";
import {NodeSelector} from "@/components/node-selector";

export const InitialNode = memo((props: NodeProps) => {
    const [selectorOpen, setSelectorOpen] = useState(false);

    return (
        <NodeSelector open={selectorOpen} onOpenChange={setSelectorOpen}>
            <WorkflowNode name="Initial Node" description="Click to add a new node">
                <PlaceholderNode
                    {...props}
                    onClick={() => setSelectorOpen(true)}
                >
                    <div className="cursor-pointer flex items-center justify-center">
                        <PlusIcon className="size-4"/>
                    </div>
                </PlaceholderNode>
            </WorkflowNode>
        </NodeSelector>
    );
});