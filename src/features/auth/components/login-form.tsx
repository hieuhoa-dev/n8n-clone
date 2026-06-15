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


const loginSchema = z.object({
    email: z.email("Please enter a valid email address"),
    password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;


export function LoginForm() {
    const router = useRouter();
    const form = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: "",
            password: "",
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

    const onSubmit = async (values: LoginFormValues) => {
        await authClient.signIn.email({
            email: values.email,
            password: values.password,
            callbackURL: "/",
        }, {
            onSuccess: () => {
                router.push("/");
            },
            onError: (ctx) => {
                toast.error(ctx.error.message);
            }
        });
    };


    const isPending = form.formState.isSubmitting;

    return (
        <div className="flex flex-col gap-6">
            <Card>
                <CardHeader className="text-center">
                    <CardTitle>
                        Welcome Back
                    </CardTitle>
                    <CardDescription>
                        Login to continue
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
                                        />
                                        <Button
                                            type="submit"
                                            className="w-full"
                                            disabled={isPending}
                                        >
                                            {isPending ? "Logging in..." : "Login"}
                                        </Button>
                                    </div>
                                    <div className="text-center text-sm">
                                        Don&apos;t have an account?{" "}
                                        <Link href="/signup" className="underline underline-offset-4">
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