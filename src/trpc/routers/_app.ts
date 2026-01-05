import {createTRPCRouter} from '../init';

import {workflowsRoute} from "@/features/workflows/server/routes";


export const appRouter = createTRPCRouter({
            workflows: workflowsRoute,
        }
    )
;
// export type definition of API
export type AppRouter = typeof appRouter;