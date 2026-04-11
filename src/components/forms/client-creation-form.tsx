"use client";

import { useState } from "react";
import Link from "next/link";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { inferRouterOutputs } from "@trpc/server";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { api } from "@/lib/trpc";
import type { AppRouter } from "@/server/trpc/router";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const phoneCountryCodeOptions = [
  { value: "+225", label: "Côte d'Ivoire (+225)" },
  { value: "+233", label: "Ghana (+233)" },
  { value: "+234", label: "Nigeria (+234)" },
  { value: "+221", label: "Sénégal (+221)" },
  { value: "+223", label: "Mali (+223)" },
  { value: "+226", label: "Burkina Faso (+226)" },
  { value: "+229", label: "Bénin (+229)" },
  { value: "+228", label: "Togo (+228)" },
] as const;

const clientCreationFormSchema = z.object({
  name: z
    .string()
    .min(2, { message: "Le nom doit contenir au moins 2 caractères." })
    .max(200),
  clientTypeId: z.string().min(1, { message: "Le type de client est requis." }),
  phoneCountryCode: z.enum(phoneCountryCodeOptions.map((o) => o.value) as [string, ...string[]], {
    error: "Le code pays est requis.",
  }),
  phoneNationalNumber: z
    .string()
    .min(1, { message: "Le numéro de téléphone est requis." })
    .regex(/^\d+$/, { message: "Chiffres uniquement." })
    .refine((value) => value.length <= 20, { message: "Le numéro est trop long." })
    .superRefine((value, ctx) => {
      const parent = ctx.parent as { phoneCountryCode?: string } | undefined;
      if (parent?.phoneCountryCode === "+225" && value.length !== 10) {
        ctx.addIssue({
          code: "custom",
          message: "Format attendu: 10 chiffres (Côte d'Ivoire).",
        });
      }
    }),
  email: z.union([
    z.literal(""),
    z.string().email({ message: "Adresse email invalide." }),
  ]),
  notes: z.string().max(2000).optional(),
});

type ClientCreationFormValues = z.infer<typeof clientCreationFormSchema>;

export type ClientCreatedPayload = inferRouterOutputs<AppRouter>["clients"]["createClient"];

type ClientCreationFormProps = {
  onSuccess?: (client: ClientCreatedPayload) => void;
};

export function ClientCreationForm({ onSuccess }: ClientCreationFormProps) {
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );

  const clientTypesQuery = api.lookup.listClientTypes.useQuery();

  const form = useForm<ClientCreationFormValues>({
    resolver: zodResolver(clientCreationFormSchema),
    mode: "onBlur",
    defaultValues: {
      name: "",
      clientTypeId: "",
      phoneCountryCode: "+225",
      phoneNationalNumber: "",
      email: "",
      notes: "",
    },
  });

  const createClient = api.clients.createClient.useMutation({
    onSuccess: (created) => {
      setFeedback({ type: "success", message: "Client créé ✓" });
      form.reset({
        name: "",
        clientTypeId: "",
        phoneCountryCode: "+225",
        phoneNationalNumber: "",
        email: "",
        notes: "",
      });
      onSuccess?.(created);
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error.message || "La création du client a échoué.",
      });
    },
  });

  const handleSubmit = form.handleSubmit((data) => {
    setFeedback(null);
    createClient.mutate({
      name: data.name,
      clientTypeId: data.clientTypeId,
      phone: `${data.phoneCountryCode}${data.phoneNationalNumber}`,
      email: data.email === "" ? undefined : data.email,
      notes: data.notes?.trim() ? data.notes.trim() : undefined,
    });
  });

  const clientTypeId = useWatch({ control: form.control, name: "clientTypeId" });
  const selectedTypeLabel = (clientTypesQuery.data ?? []).find((t) => t.id === clientTypeId)?.labelFr;

  const isSubmitting = createClient.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Nouveau client</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="mx-auto w-full space-y-4">
          {feedback ? (
            <div
              className={`rounded-lg border p-4 text-sm font-medium ${
                feedback.type === "success"
                  ? "border-green-200 bg-green-50 text-green-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              <p>{feedback.message}</p>
              {feedback.type === "success" ? (
                <Link
                  href="/dashboard/client-interactions"
                  className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "mt-3 h-12 w-full")}
                >
                  Enregistrer une interaction
                </Link>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="client-name">Nom</Label>
            <Input
              id="client-name"
              autoFocus
              maxLength={200}
              className="h-12 w-full"
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p className="text-sm text-red-600">{form.formState.errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Type de client</Label>
            <Controller
              control={form.control}
              name="clientTypeId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner un type">{selectedTypeLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(clientTypesQuery.data ?? []).map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.labelFr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.clientTypeId ? (
              <p className="text-sm text-red-600">{form.formState.errors.clientTypeId.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="client-phone">Téléphone</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Controller
                control={form.control}
                name="phoneCountryCode"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="h-12 w-full sm:max-w-[220px]">
                      <SelectValue placeholder="Code pays" />
                    </SelectTrigger>
                    <SelectContent>
                      {phoneCountryCodeOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <Input
                id="client-phone"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="Numéro local"
                className="h-12 w-full"
                {...form.register("phoneNationalNumber")}
              />
            </div>
            {form.formState.errors.phoneCountryCode ? (
              <p className="text-sm text-red-600">{form.formState.errors.phoneCountryCode.message}</p>
            ) : null}
            {form.formState.errors.phoneNationalNumber ? (
              <p className="text-sm text-red-600">{form.formState.errors.phoneNationalNumber.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="client-email">Email (optionnel)</Label>
            <Input
              id="client-email"
              type="email"
              autoComplete="email"
              className="h-12 w-full"
              {...form.register("email")}
            />
            {form.formState.errors.email ? (
              <p className="text-sm text-red-600">{form.formState.errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="client-notes">Notes (optionnel)</Label>
            <Textarea
              id="client-notes"
              maxLength={2000}
              className="min-h-28 w-full"
              {...form.register("notes")}
            />
            {form.formState.errors.notes ? (
              <p className="text-sm text-red-600">{form.formState.errors.notes.message}</p>
            ) : null}
          </div>

          <Button type="submit" disabled={isSubmitting} className="h-12 w-full" size="lg">
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Création en cours...
              </span>
            ) : (
              "Créer le client"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
