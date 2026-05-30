import {createTRPCRouter} from '../init';

import {workflowsRoute} from "@/features/workflows/server/routes";
import {credentialsRoute} from "@/features/credentials/server/routes";


export const appRouter = createTRPCRouter({
            workflows: workflowsRoute,
            credentials: credentialsRoute,
        }
    )
;
// export type definition of API
export type AppRouter = typeof appRouter;