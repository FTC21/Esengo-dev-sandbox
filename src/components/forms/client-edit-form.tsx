"use client";

import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { api } from "@/lib/trpc";
import { updateClientSchema } from "@/shared/schemas";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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

type Props = {
  client: {
    id: string;
    name: string;
    clientTypeId: string;
    phone: string | null;
    email: string | null;
    notes: string | null;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
};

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

type PhoneCountryCode = (typeof phoneCountryCodeOptions)[number]["value"];

function splitPhone(raw: string | null): { countryCode: PhoneCountryCode; nationalNumber: string } {
  const fallback: { countryCode: PhoneCountryCode; nationalNumber: string } = {
    countryCode: "+225",
    nationalNumber: "",
  };
  if (!raw) {
    return fallback;
  }

  const normalized = raw.replace(/\s+/g, "");
  if (!normalized.startsWith("+")) {
    return { ...fallback, nationalNumber: normalized.replace(/\D/g, "") };
  }

  const match = phoneCountryCodeOptions
    .map((o) => o.value)
    .sort((a, b) => b.length - a.length)
    .find((code) => normalized.startsWith(code));

  if (!match) {
    return { ...fallback, nationalNumber: normalized.replace(/\D/g, "") };
  }

  const nationalNumber = normalized.slice(match.length).replace(/\D/g, "");
  return { countryCode: match, nationalNumber };
}

const clientEditFormSchema = updateClientSchema
  .omit({ id: true })
  .extend({
    name: z
      .string()
      .min(1, { message: "Le nom est requis." })
      .max(200, { message: "Le nom ne peut pas dépasser 200 caractères." }),
    clientTypeId: z
      .string({ error: "Le type de client est requis." })
      .min(1, { message: "Le type de client est requis." }),
    phoneCountryCode: z.enum(phoneCountryCodeOptions.map((o) => o.value) as [string, ...string[]], {
      error: "Le code pays est requis.",
    }),
    phoneNationalNumber: z
      .union([z.literal(""), z.string().regex(/^\d+$/, { message: "Chiffres uniquement." })])
      .refine((value) => value === "" || value.length <= 20, {
        message: "Le numéro est trop long.",
      })
      .superRefine((value, ctx) => {
        const parent = ctx.parent as { phoneCountryCode?: string } | undefined;
        if (value === "") {
          return;
        }
        if (parent?.phoneCountryCode === "+225" && value.length !== 10) {
          ctx.addIssue({
            code: "custom",
            message: "Format attendu: 10 chiffres (Côte d'Ivoire).",
          });
        }
      }),
    email: z.union([
      z.literal(""),
      z.string().email({ message: "L'adresse e-mail est invalide." }),
    ]),
    notes: z.string().max(2000, "Les notes ne peuvent pas dépasser 2000 caractères.").optional(),
  });

type ClientEditFormValues = z.infer<typeof clientEditFormSchema>;

export function ClientEditForm({ client, open, onOpenChange, onSuccess }: Props) {
  const [feedback, setFeedback] = useState<{ type: "error"; message: string } | null>(null);

  const utils = api.useUtils();
  const clientTypesQuery = api.lookup.listClientTypes.useQuery();

  const initialPhone = splitPhone(client.phone);

  const form = useForm<ClientEditFormValues>({
    resolver: zodResolver(clientEditFormSchema),
    mode: "onBlur",
    defaultValues: {
      name: client.name,
      clientTypeId: client.clientTypeId,
      phoneCountryCode: initialPhone.countryCode,
      phoneNationalNumber: initialPhone.nationalNumber,
      email: client.email ?? "",
      notes: client.notes ?? "",
    },
  });

  useEffect(() => {
    const nextPhone = splitPhone(client.phone);
    form.reset({
      name: client.name,
      clientTypeId: client.clientTypeId,
      phoneCountryCode: nextPhone.countryCode,
      phoneNationalNumber: nextPhone.nationalNumber,
      email: client.email ?? "",
      notes: client.notes ?? "",
    });
  }, [client, form]);

  const updateClient = api.clients.updateClient.useMutation({
    onSuccess: async () => {
      setFeedback(null);
      onOpenChange(false);
      await utils.clients.listClients.invalidate();
      onSuccess?.();
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error.message || "La mise à jour du client a échoué.",
      });
    },
  });

  const clientTypeId = useWatch({ control: form.control, name: "clientTypeId" });
  const selectedTypeLabel = (clientTypesQuery.data ?? []).find((t) => t.id === clientTypeId)?.labelFr;

  const isSubmitting = updateClient.isPending;

  const handleSubmit = form.handleSubmit((data) => {
    setFeedback(null);
    const hasPhone = Boolean(data.phoneNationalNumber?.trim());
    updateClient.mutate({
      id: client.id,
      name: data.name.trim(),
      clientTypeId: data.clientTypeId,
      phone: hasPhone ? `${data.phoneCountryCode}${data.phoneNationalNumber.trim()}` : undefined,
      email: data.email?.trim() || undefined,
      notes: data.notes?.trim() || undefined,
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setFeedback(null);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Modifier le client</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {feedback ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {feedback.message}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="edit-client-name">Nom</Label>
            <Input
              id="edit-client-name"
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
            <Label htmlFor="edit-client-phone">Téléphone (optionnel)</Label>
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
                id="edit-client-phone"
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
            <Label htmlFor="edit-client-email">Email (optionnel)</Label>
            <Input
              id="edit-client-email"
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
            <Label htmlFor="edit-client-notes">Notes (optionnel)</Label>
            <Textarea
              id="edit-client-notes"
              maxLength={2000}
              className="min-h-28 w-full"
              {...form.register("notes")}
            />
            {form.formState.errors.notes ? (
              <p className="text-sm text-red-600">{form.formState.errors.notes.message}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="h-12 w-full sm:w-auto"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={isSubmitting} className="h-12 w-full sm:w-auto">
              {isSubmitting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enregistrement...
                </span>
              ) : (
                "Enregistrer"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

