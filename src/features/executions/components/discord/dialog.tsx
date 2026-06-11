'use client'

import {z} from "zod";
import {
    Dialog,
    DialogContent,
    DialogDescription, DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Form,
    FormItem,
    FormLabel,
    FormControl,
    FormDescription,
    FormMessage,
    FormField,
} from "@/components/ui/form";
import {Input} from "@/components/ui/input";

import {Textarea} from "@/components/ui/textarea";
import {zodResolver} from "@hookform/resolvers/zod";
import {useForm} from "react-hook-form";
import {useEffect} from "react";
import {Button} from "@/components/ui/button";


const formSchema = z.object({
    variableName: z
        .string()
        .min(1, {message: "Variable name is required"})
        .regex(/^[a-zA-Z_$][a-zA-Z0-9_$]*$/, {
            message:
                "Variable name must start with a letter or underscore and container only letters, numbers and underscore.",
        }),
    userName: z.string().optional(),
    content: z.string()
        .min(1, {message: "Content is required"})
        .max(2000, {message: "Content must be less than 2000 characters"}),
    webhookUrl: z.string().min(1, {message: "Webhook URL is required"}),
});

export type DiscordFormValues = z.infer<typeof formSchema>;

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSubmit: (values: DiscordFormValues) => void;
    defaultValues?: Partial<DiscordFormValues>;
}

export const DiscordDialog = ({
                                  open,
                                  onOpenChange,
                                  onSubmit,
                                  defaultValues = {},
                              }: Props) => {
    const form = useForm<DiscordFormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            variableName: defaultValues?.variableName || "",
            userName: defaultValues?.userName || "",
            content: defaultValues?.content || "",
            webhookUrl: defaultValues?.webhookUrl || "",
        },
    });

    const watchVariableName = form.watch("variableName") || "myDiscord";


    const handleSubmit = (values: z.infer<typeof formSchema>) => {
        onSubmit(values);
        onOpenChange(false);
    }

    useEffect(() => {
        if (open) {
            form.reset({
                variableName: defaultValues?.variableName || "",
                userName: defaultValues?.userName || "",
                content: defaultValues?.content || "",
                webhookUrl: defaultValues?.webhookUrl || "",
            });
        }
    }, [open, defaultValues, form]);


    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Discord Configuration</DialogTitle>
                    <DialogDescription>
                        Configure the Discord webhook settings for this node.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8 pt-4">
                        <FormField
                            control={form.control}
                            name="variableName"
                            render={({field}) => (
                                <FormItem>
                                    <FormLabel>Variable Name</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="myDiscord"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        Use this name to reference the result in other in
                                        nodes:{" "} {`{{${watchVariableName}.text}}`}.
                                    </FormDescription>
                                    <FormMessage/>
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="webhookUrl"
                            render={({field}) => (
                                <FormItem>
                                    <FormLabel>Webhook URL</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="https://discord.com/api/webhooks/..."
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        Get this form Discord: Channel Settings → Integrations → Webhooks
                                    </FormDescription>
                                    <FormMessage/>
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="content"
                            render={({field}) => (
                                <FormItem>
                                    <FormLabel>Message Content</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Summary: {{myGemini.text}}"
                                            className="min-h-[80px] font-mono text-sm"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        This message to send. Use {"{{variable}}"} for simple values
                                        or {"{{json variable}}"} to stringify objects.
                                    </FormDescription>
                                    <FormMessage/>
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="userName"
                            render={({field}) => (
                                <FormItem>
                                    <FormLabel>Bot Username (Optional)</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="Workflow Bot"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        Override the webhook's default username
                                    </FormDescription>
                                    <FormMessage/>
                                </FormItem>
                            )}
                        />

                        <DialogFooter className="mt-4">
                            <Button type="submit">Save</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}