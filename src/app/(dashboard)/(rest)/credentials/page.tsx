import {requireAuth} from "@/lib/auth-utils";
import {SearchParams} from "nuqs/server";
import {credentialParamsLoader} from "@/features/credentials/server/params-loader";
import {prefetchCredentials} from "@/features/credentials/server/prefetch";
import {HydrateClient} from "@/trpc/server";
import {ErrorBoundary} from "react-error-boundary";
import {Suspense} from "react";
import {CredentialsList, CredentialsContainer,CredentialsError,CredentialsLoading} from "@/features/credentials/components/credentials";

type Props = {
    searchParams: Promise<SearchParams>;
}

const page = async ({searchParams}: Props) => {
    await requireAuth();

    const params = await credentialParamsLoader(searchParams);
    prefetchCredentials(params);

    return (
        <CredentialsContainer>
            <HydrateClient>
                <ErrorBoundary fallback={<CredentialsError/>}>
                    <Suspense fallback={<CredentialsLoading/>}>
                        <CredentialsList/>
                    </Suspense>
                </ErrorBoundary>
            </HydrateClient>
        </CredentialsContainer>
    );
}

export default page;