import {generateSlug} from "random-word-slugs";

import {createTRPCRouter, premiumProcedure, protectedProcedure} from "@/trpc/init";
import prisma from "@/lib/db";
import {z} from "zod";


export const workflowsRoute = createTRPCRouter({
    create: premiumProcedure.mutation(async ({ctx}) => {
        return prisma.worflow.create({
            data: {
                name: generateSlug(3),
                userId: ctx.auth.user.id,
            },
        })
    }),
    remove: protectedProcedure
        .input(z.object({id: z.string()}))
        .mutation(async ({ctx, input}) => {
            return prisma.worflow.delete({
                where: {
                    id: input.id,
                    userId: ctx.auth.user.id,
                },
            })
        }),
    updateName: protectedProcedure
        .input(z.object({id: z.string(), name: z.string().optional()}))
        .mutation(async ({ctx, input}) => {
            return prisma.worflow.update({
                where: {
                    id: input.id,
                    userId: ctx.auth.user.id,
                },
                data: {
                    name: input.name,
                },
            })
        }),
    getOne: protectedProcedure
        .input(z.object({id: z.string()}))
        .query(async ({ctx, input}) => {
            return prisma.worflow.findUnique({
                where: {
                    id: input.id,
                    userId: ctx.auth.user.id,
                },
            })
        }),
    getMany: protectedProcedure.query(async ({ctx}) => {
        return prisma.worflow.findMany({
            where: {
                userId: ctx.auth.user.id,
            },
            orderBy: {
                createdAt: 'desc',
            },
        })
    }),
})