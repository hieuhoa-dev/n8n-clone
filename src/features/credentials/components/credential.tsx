"use client";

import {z} from "zod";
import {useForm, Controller} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {useRouter} from "next/navigation";
import Image from "next/image";

import {CredentialType} from "@/generated/prisma/enums";
import {useUpgradeModal} from "@/hooks/use-upgrade-modal";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {
    useCreateCredential,
    useUpdateCredential,
    useSuspenseCredentials
} from "../hooks/use-credentials";
import {FieldError, FieldGroup, FieldLabel, Field} from "@/components/ui/field";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import Link from "next/link";

const formSchema = z.object({
    name: z.string().min(1, "Name is required"),
    type: z.enum(CredentialType),
    value: z.string().min(1, "Value is required"),
});

type FormValues = z.infer<typeof formSchema>;

const credentialTypeOptions = [
    {
        label: "OpenAI",
        value: CredentialType.OPENAI,
        logo: "/images/openai.svg",
    },
    {
        label: "Gemini",
        value: CredentialType.GEMINI,
        logo: "/images/gemini.svg",
    },
    {
        label: "Anthropic",
        value: CredentialType.ANTHROPIC,
        logo: "/images/Anthropic.svg",
    }
]

interface CredentialFormProps {
    initialData?: {
        id?: string;
        name: string;
        type: CredentialType;
        value: string;
    };
}

export const CredentialForm = ({initialData}: CredentialFormProps) => {
    const route = useRouter();
    const createCredential = useCreateCredential();
    const updateCredential = useUpdateCredential();
    const {handleError, modal} = useUpgradeModal();

    const isEdit = !!initialData?.id;

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: initialData || {
            name: '',
            type: CredentialType.GEMINI,
            value: '',
        }
    });

    const onSubmit = async (values: FormValues) => {
        if (isEdit && initialData?.id) {
            await updateCredential.mutateAsync({id: initialData.id, ...values}, {
                onError: (error) => {
                    handleError(error);
                },
            });
        } else {
            await createCredential.mutateAsync(values, {
                onError: (error) => {
                    handleError(error);
                },
                onSuccess: async (data) => {
                    route.push(`/credentials`);
                }
            });
        }
    }

    return (
        <>
            {modal}
            <Card className="shadow-none">
                <CardHeader>
                    <CardTitle>
                        {isEdit ? "Edit Credential" : "Create Credential"}
                    </CardTitle>
                    <CardDescription>
                        {isEdit
                            ? "Update your API key or credential details."
                            : "Add a new API key or credential to your account."
                        }
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <FieldGroup>
                            <Controller
                                name="name"
                                control={form.control}
                                render={({field, fieldState}) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel>Name</FieldLabel>
                                        <Input
                                            {...field}
                                            placeholder="My API Key"
                                        />
                                        {fieldState.invalid && (
                                            <FieldError errors={[fieldState.error]}/>
                                        )}
                                    </Field>
                                )}
                            />

                            <Controller
                                name="type"
                                control={form.control}
                                render={({field, fieldState}) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel>Type</FieldLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            defaultValue={field.value}
                                        >
                                            <SelectTrigger className="w-full">
                                                <SelectValue/>
                                            </SelectTrigger>
                                            <SelectContent>
                                                {credentialTypeOptions.map((option) => (
                                                    <SelectItem key={option.value} value={option.value}>
                                                        <div className="flex items-center gap-2">
                                                            <Image
                                                                src={option.logo}
                                                                alt={option.label}
                                                                width={16}
                                                                height={16}
                                                            />
                                                            {option.label}
                                                        </div>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {fieldState.invalid && (
                                            <FieldError errors={[fieldState.error]}/>
                                        )}
                                    </Field>
                                )}
                            />

                            <Controller
                                name="value"
                                control={form.control}
                                render={({field, fieldState}) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel>Value</FieldLabel>
                                        <Input
                                            {...field}
                                            type="password"
                                            placeholder="sk-.."
                                        />
                                        {fieldState.invalid && (
                                            <FieldError errors={[fieldState.error]}/>
                                        )}
                                    </Field>
                                )}
                            />

                            <div className="flex gap-4">
                                <Button
                                    type="submit"
                                    disabled={
                                        createCredential.isPending ||
                                        updateCredential.isPending
                                    }
                                >
                                    {isEdit ? "Save Changes" : "Create Credential"}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    asChild
                                >
                                    <Link href="/credentials" prefetch>
                                        Cancel
                                    </Link>
                                </Button>
                            </div>

                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
        </>

    );
}

