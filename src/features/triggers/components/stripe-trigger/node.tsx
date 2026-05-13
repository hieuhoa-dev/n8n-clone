import {NodeProps} from "@xyflow/react";
import {memo, useState} from "react";
import {BaseTriggerNode} from "@/features/triggers/components/base-trigger-node";

import {StripeTriggerDialog} from "@/features/triggers/components/stripe-trigger/dialog";
import {useNodeStatus} from "@/features/executions/hooks/use-node-status";

import {fetchStripeTriggerRealtimeToken} from "@/features/triggers/components/stripe-trigger/action";
import {STRIPE_TRIGGER_NAME} from "@/inngest/channels/stripe-trigger";

export const StripeTriggerNode = memo((props: NodeProps) => {
    const [dialogOpen, setDialogOpen] = useState(false);

    const nodeStatus = useNodeStatus({
        nodeId: props.id,
        channel: STRIPE_TRIGGER_NAME,
        topic: "status",
        refreshToken: fetchStripeTriggerRealtimeToken,
    });

    const handleOpenSettings = () => setDialogOpen(true);
    return (
        <>
            <StripeTriggerDialog open={dialogOpen} onOpenChange={setDialogOpen}/>
            <BaseTriggerNode
                {...props}
                Icon="/images/stripe.svg"
                name="Stripe Trigger"
                description="When stripe event is captured"
                status={nodeStatus}
                onSettings={handleOpenSettings}
                onDoubleClick={handleOpenSettings}
            />
        </>
    );
})