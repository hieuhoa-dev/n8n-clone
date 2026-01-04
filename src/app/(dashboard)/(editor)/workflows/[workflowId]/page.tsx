interface Props {
    params: Promise<{
        workflowId: string;
    }>;
}

const page = async ({params}: Props) => {
    const {workflowId} = await params;

    return (
        <p>Credential id: {workflowId} </p>
    );
}

export default page;