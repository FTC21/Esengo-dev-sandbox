import { TRPCError } from "@trpc/server";
import { Prisma } from "@/generated/prisma/client";

type TransactionSessionClient = {
  $executeRaw: (
    query: TemplateStringsArray,
    ...values: unknown[]
  ) => Promise<unknown>;
};

async function runWithSession<T>(
  prisma: Prisma.TransactionClient | Prisma.DefaultPrismaClient,
  userId: string,
  organizationId: string,
  queryFn: () => Promise<T>,
): Promise<T> {
  try {
    const [, , result] = await prisma.$transaction(
      [
        prisma.$executeRaw`SELECT set_config('app.current_user_id', ${userId}::text, TRUE)`,
        prisma.$executeRaw`SELECT set_config('app.current_organization_id', ${organizationId}::text, TRUE)`,
        queryFn(),
      ],
      { timeout: 30000, maxWait: 10000 },
    );

    return result as T;
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      ((error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2028") ||
        error.message.includes("expired transaction") ||
        error.message.includes("Transaction API error"))
    ) {
      throw new TRPCError({
        code: "TIMEOUT",
        message:
          "Connexion lente - veuillez reessayer. Si le probleme persiste, verifiez votre connexion internet.",
        cause: error,
      });
    }

    throw error;
  }
}

export function withRLS(userId: string, organizationId: string) {
  return Prisma.defineExtension((prisma) =>
    prisma.$extends({
      query: {
        $allModels: {
          async $allOperations({ args, query }) {
            return runWithSession(prisma, userId, organizationId, () =>
              query(args),
            );
          },
        },
        async $queryRaw({ args, query }) {
          return runWithSession(prisma, userId, organizationId, () =>
            query(args),
          );
        },
        async $executeRaw({ args, query }) {
          return runWithSession(prisma, userId, organizationId, () =>
            query(args),
          );
        },
      },
    }),
  );
}

export async function applySession(
  tx: TransactionSessionClient,
  userId: string,
  organizationId: string,
) {
  await tx.$executeRaw`SELECT set_config('app.current_user_id', ${userId}::text, TRUE)`;
  await tx.$executeRaw`SELECT set_config('app.current_organization_id', ${organizationId}::text, TRUE)`;
}
