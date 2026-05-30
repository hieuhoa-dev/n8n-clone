'use client';

import {formatDistanceToNow} from "date-fns";
import {
    useRemoveCredential, useSuspenseCredential,
    useSuspenseCredentials
} from "@/features/credentials/hooks/use-credentials";
import {
    EmptyView,
    EntityContainer,
    EntityHeader, EntityItem, EntityList,
    EntityPagination,
    EntitySearch, ErrorView,
    LoadingView
} from "@/components/entity-components";
import {useRouter} from "next/navigation";
import {useCredentialParams} from "@/features/credentials/hooks/use-credentials-params";
import {useEntitySearch} from "@/hooks/use-entity-search";

import {CredentialType} from "@/generated/prisma/enums";
import type {CredentialModel} from "@/generated/prisma/models/Credential";
import Image from "next/image";
import {CredentialForm} from "@/features/credentials/components/credential";


const credentialLogos: Record<CredentialType, string> = {
    [CredentialType.OPENAI]: "/images/openai.svg",
    [CredentialType.GEMINI]: "/images/gemini.svg",
    [CredentialType.ANTHROPIC]: "/images/anthropic.svg",
}

export const CredentialSearch = () => {
    const [params, setParams] = useCredentialParams();
    const {searchValue, onSearchChange} = useEntitySearch({params, setParams});

    return (
        <EntitySearch
            value={searchValue}
            onChange={onSearchChange}
            placeholder="Search credentials..."
        />
    );
}

export const CredentialsList = () => {
    const credentials = useSuspenseCredentials();

    if (credentials.data.items.length === 0)
        return <CredentialsEmpty/>

    return (
        <EntityList
            items={credentials.data.items}
            getKey={(credential, _) => credential.id}
            renderItem={(credential) => (
                <CredentialItem data={credential}/>
            )}
            emptyView={<CredentialsEmpty/>}
        />
    );
}

export const CredentialPagination = () => {
    const credentials = useSuspenseCredentials();
    const [params, setParams] = useCredentialParams();

    return (
        <EntityPagination
            disabled={credentials.isFetching}
            page={credentials.data.page}
            totalPages={credentials.data.totalPages}
            onPageChange={(page) => setParams({...params, page})}/>
    )
}

export const CredentialsHeader = ({disabled}: { disabled?: boolean }) => {
    return (
        <EntityHeader
            title="Credentials"
            description="Create and manage your credentials."
            newButtonHref="/credentials/new"
            newButtonLabel="New credential"
            disabled={disabled}
        />
    )
}

export const CredentialsContainer = ({children}: { children: React.ReactNode }) => {
    return (
        <EntityContainer
            header={<CredentialsHeader/>}
            search={<CredentialSearch/>}
            pagination={<CredentialPagination/>}
        >
            {children}
        </EntityContainer>
    )
}

export const CredentialsLoading = () => {
    return <LoadingView/>
}

export const CredentialsError = () => {
    return <ErrorView/>
}

export const CredentialsEmpty = () => {
    const router = useRouter();

    const handleCreate = () => {
        router.push(`/credentials/new`);
    }
    return (
        <EmptyView
            onNew={handleCreate}
            message="You haven't created any credentials yet. Get started by creating a credential."
        />
    )
}

export const CredentialItem = ({data}: { data: CredentialModel }) => {
    const removeCredential = useRemoveCredential();

    const logo = credentialLogos[data.type] || "/images/openai.svg";

    const handleRemove = () => {
        removeCredential.mutate({id: data.id});
    }

    return (
        <EntityItem
            href={`/credentials/${data.id}`}
            title={data.name}
            subtitle={
                <>
                    Updated {formatDistanceToNow(data.updatedAt, {addSuffix: true})}{" "}
                    &bull; Created{" "}
                    {formatDistanceToNow(data.createdAt, {addSuffix: true})}
                </>
            }
            image={
                <div className="size-8 flex items-center justify-center">
                    <Image src={logo} alt={data.type} width={20} height={20}/>
                </div>
            }
            onRemove={handleRemove}
            isRemoving={removeCredential.isPending}
        />
    )
}

export const CredentialView = ({credentialId}: { credentialId: string }) => {
    const {data: credential} = useSuspenseCredential(credentialId);

    return <CredentialForm initialData={credential}/>
}