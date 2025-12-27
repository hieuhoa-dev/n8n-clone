import {baseProcedure, createTRPCRouter, protectedProcedure} from '../init';
import prisma from "@/lib/db";
import {inngest} from "@/inngest/client";

export const appRouter = createTRPCRouter({
            getWorkflows: protectedProcedure
                .query(({ctx}) => {
                    return prisma.worflow.findMany({});
                }),
            createWorkflows: protectedProcedure
                .mutation(async () => {
                    await inngest.send({
                        name: "test/hello.world",
                        data: {
                            email: "antonio@gmail.com",
                        },
                    });

                    return prisma.worflow.create({
                        data: {
                            name: "New Workflow"
                        }
                    });
                }),
        }
    )
;
// export type definition of API
export type AppRouter = typeof appRouter;