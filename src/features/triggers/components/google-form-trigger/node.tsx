import {NodeProps} from "@xyflow/react";
import {memo, useState} from "react";
import {BaseTriggerNode} from "@/features/triggers/components/base-trigger-node";

import {GoogleFormTriggerDialog} from "@/features/triggers/components/google-form-trigger/dialog";
import {useNodeStatus} from "@/features/executions/hooks/use-node-status";

import {fetchGoogleFormTriggerRealtimeToken} from "@/features/triggers/components/google-form-trigger/action";
import {GOOGLE_FORM_TRIGGER_NAME} from "@/inngest/channels/google-form-trigger";

export const GoogleFormTrigger = memo((props: NodeProps) => {
    const [dialogOpen, setDialogOpen] = useState(false);

    const nodeStatus = useNodeStatus({
        nodeId: props.id,
        channel: GOOGLE_FORM_TRIGGER_NAME,
        topic: "status",
        refreshToken: fetchGoogleFormTriggerRealtimeToken,
    });

    const handleOpenSettings = () => setDialogOpen(true);
    return (
        <>
            <GoogleFormTriggerDialog open={dialogOpen} onOpenChange={setDialogOpen}/>
            <BaseTriggerNode
                {...props}
                Icon="/images/googleform.svg"
                name="Google Form"
                description="When form is submitted"
                status={nodeStatus}
                onSettings={handleOpenSettings}
                onDoubleClick={handleOpenSettings}
            />
        </>
    );
})