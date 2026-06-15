"use client";

import {z} from "zod";
import {useForm, Controller} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {FieldError, FieldGroup, FieldLabel, Field} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {authClient} from "@/lib/auth-client";
import {toast} from "sonner";
import Image from "next/image";


const registerSchema = z.object({
    email: z.email("Please enter a valid email address"),
    password: z.string().min(1, "Password is required"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
});

type RegisterFormValues = z.infer<typeof registerSchema>;


export function RegisterForm() {
    const router = useRouter();
    const form = useForm<RegisterFormValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            email: "",
            password: "",
            confirmPassword: "",
        },
    });

    const signInGithub = async () => {
        await authClient.signIn.social({
            provider: "github",
            callbackURL: "/",
        }, {
            onSuccess: () => {
                router.push("/");
            },
            onError: () => {
                toast.error("Something went wrong. Please try again.");
            }
        });
    }

    const signInGoogle = async () => {
        await authClient.signIn.social({
            provider: "google",
            callbackURL: "/",
        }, {
            onSuccess: () => {
                router.push("/");
            },
            onError: () => {
                toast.error("Something went wrong. Please try again.");
            }
        });
    }

    const onSubmit = async (values: RegisterFormValues) => {
        await authClient.signUp.email({
            name: values.email,
            email: values.email,
            password: values.password,
        }, {
            onSuccess: () => {
                router.push("/");
            },
            onError: (ctx) => {
                toast.error(ctx.error.message);
            }
        });
    }

    const isPending = form.formState.isSubmitting;

    return (
        <div className="flex flex-col gap-6">
            <Card>
                <CardHeader className="text-center">
                    <CardTitle>
                        Get Started
                    </CardTitle>
                    <CardDescription>
                        Create you account to get started
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <FieldGroup>
                        <Field>
                            <form onSubmit={form.handleSubmit(onSubmit)}>
                                <div className="grid gap-6">
                                    <div className="flex flex-col gap-4">
                                        <Button
                                            variant="outline"
                                            className="w-full"
                                            type="button"
                                            disabled={isPending}
                                            onClick={signInGithub}
                                        >
                                            <Image src="/images/github.svg" alt="Github logo" width={20} height={20}/>
                                            Continue with Github
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="w-full"
                                            type="button"
                                            disabled={isPending}
                                            onClick={signInGoogle}
                                        >
                                            <Image src="/images/google.svg" alt="Google logo" width={20} height={20}/>
                                            Continue with Google
                                        </Button>
                                    </div>
                                    <div className="grid gap-6">
                                        <Controller
                                            name="email"
                                            control={form.control}
                                            render={({field, fieldState}) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel>Email</FieldLabel>
                                                    <Input
                                                        type="email"
                                                        placeholder="m@example.com"
                                                        {...field}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError errors={[fieldState.error]}/>
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        <Controller
                                            name="password"
                                            control={form.control}
                                            render={({field, fieldState}) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel>Password</FieldLabel>
                                                    <Input
                                                        type="password"
                                                        placeholder="*****"
                                                        {...field}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError errors={[fieldState.error]}/>
                                                    )}
                                                </Field>
                                            )}
                                        /> <Controller
                                        name="confirmPassword"
                                        control={form.control}
                                        render={({field, fieldState}) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel>Confirm Password</FieldLabel>
                                                <Input
                                                    type="password"
                                                    placeholder="*****"
                                                    {...field}
                                                />
                                                {fieldState.invalid && (
                                                    <FieldError errors={[fieldState.error]}/>
                                                )}
                                            </Field>
                                        )}
                                    />
                                        <Button
                                            type="submit"
                                            className="w-full"
                                            disabled={isPending}
                                        >
                                            {isPending ? "Creating account..." : "Sign Up"}
                                        </Button>
                                    </div>
                                    <div className="text-center text-sm">
                                        Already have an account?{" "}
                                        <Link href="/login" className="underline underline-offset-4">
                                            Sign up
                                        </Link>
                                    </div>
                                </div>
                            </form>
                        </Field>
                    </FieldGroup>
                </CardContent>
            </Card>
        </div>
    )
}