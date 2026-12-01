import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { verifyUserCredentials } from "./db-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createHash } from "crypto";

export const { auth, signIn, signOut, handlers } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        usernameOrEmail: { label: "Usuario o Correo", type: "text" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const parsedCredentials = z
          .object({
            usernameOrEmail: z.string().min(1),
            password: z.string().min(6),
          })
          .safeParse(credentials);

        if (!parsedCredentials.success) {
          return null;
        }

        const { usernameOrEmail, password } = parsedCredentials.data;
        const user = await verifyUserCredentials(usernameOrEmail, password);

        if (!user) {
          return null;
        }

        return user;
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      // 1. Ejecutar el callback JWT original (copia propiedades iniciales en el login)
      let updatedToken = token;
      if (authConfig.callbacks?.jwt) {
        updatedToken = await authConfig.callbacks.jwt({
          token,
          user,
          trigger,
          session,
        });
      }

      // 2. Si es una sesión existente y no es la fase de login (user está indefinido)
      if (updatedToken?.id && !user) {
        const isEdge = process.env.NEXT_RUNTIME === "edge";

        // Solo realizamos la validación contra la base de datos si estamos fuera de Edge (Middleware)
        if (!isEdge) {
          try {
            const dbUser = await prisma.user.findUnique({
              where: { id: Number(updatedToken.id) },
              select: {
                name: true,
                email: true,
                username: true,
                isActive: true,
                passwordHash: true,
                deletedAt: true,
                role: {
                  select: {
                    name: true,
                    isActive: true,
                    permissions: {
                      select: {
                        permission: { select: { code: true } },
                      },
                    },
                  },
                },
              },
            });

            // Si el usuario o su rol fueron eliminados/desactivados, invalidar sesión
            if (
              !dbUser ||
              dbUser.deletedAt ||
              !dbUser.isActive ||
              !dbUser.role.isActive
            ) {
              console.log(
                `Sesión invalidada para usuario ID ${updatedToken.id}: Usuario o rol inactivo o eliminado.`,
              );
              return null;
            }

            // Validar la versión de la contraseña
            const currentPasswordVersion = createHash("sha256")
              .update(dbUser.passwordHash)
              .digest("hex");

            if (currentPasswordVersion !== updatedToken.passwordVersion) {
              console.log(
                `Sesión invalidada para usuario ID ${updatedToken.id}: Contraseña modificada.`,
              );
              return null; // Devuelve null para forzar logout
            }

            // Sincronizar datos del usuario, rol y permisos actualizados desde BD
            updatedToken.name = dbUser.name;
            updatedToken.email = dbUser.email;
            updatedToken.username = dbUser.username;
            updatedToken.role = dbUser.role.name;
            updatedToken.permissions = dbUser.role.permissions.map(
              (rp) => rp.permission.code,
            );
          } catch (error) {
            console.error(
              "Error en validación en caliente de credenciales:",
              error,
            );
            // Si hay un error de conexión temporal a la BD, permitimos el token existente por resiliencia.
          }
        }
      }

      return updatedToken;
    },
  },
});
