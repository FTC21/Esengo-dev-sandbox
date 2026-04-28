"use client";

import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { api } from "@/lib/trpc";
import { updateSiteSchema } from "@/shared/schemas";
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
  site: {
    id: string;
    name: string;
    siteTypeId: string;
    address: string | null;
    neighborhood: string | null;
    details: string | null;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
};

const siteEditFormSchema = updateSiteSchema
  .omit({ id: true })
  .extend({
    name: z
      .string()
      .min(1, { message: "Le nom est requis." })
      .max(300, { message: "Le nom ne peut pas dépasser 300 caractères." }),
    siteTypeId: z
      .string({ error: "Le type de bien est requis." })
      .min(1, { message: "Le type de bien est requis." }),
    address: z
      .string()
      .min(1, { message: "L'adresse est requise." })
      .max(500, { message: "L'adresse ne peut pas dépasser 500 caractères." }),
    neighborhood: z.string().max(100, { message: "Le quartier ne peut pas dépasser 100 caractères." }).optional(),
    details: z.string().max(5000, { message: "Les détails ne peuvent pas dépasser 5000 caractères." }).optional(),
  });

type SiteEditFormValues = z.infer<typeof siteEditFormSchema>;

function emptyToUndefined(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

export function SiteEditForm({ site, open, onOpenChange, onSuccess }: Props) {
  const [feedback, setFeedback] = useState<{ type: "error"; message: string } | null>(null);

  const utils = api.useUtils();
  const siteTypesQuery = api.lookup.listSiteTypes.useQuery();

  const form = useForm<SiteEditFormValues>({
    resolver: zodResolver(siteEditFormSchema),
    mode: "onBlur",
    defaultValues: {
      name: site.name,
      siteTypeId: site.siteTypeId,
      address: site.address ?? "",
      neighborhood: site.neighborhood ?? "",
      details: site.details ?? "",
    },
  });

  useEffect(() => {
    form.reset({
      name: site.name,
      siteTypeId: site.siteTypeId,
      address: site.address ?? "",
      neighborhood: site.neighborhood ?? "",
      details: site.details ?? "",
    });
  }, [site, form]);

  const updateSite = api.capture.updateSite.useMutation({
    onSuccess: async () => {
      setFeedback(null);
      onOpenChange(false);
      await utils.capture.listSites.invalidate();
      onSuccess?.();
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error.message || "La mise à jour du bien a échoué.",
      });
    },
  });

  const siteTypeId = useWatch({ control: form.control, name: "siteTypeId" });
  const selectedTypeLabel = (siteTypesQuery.data ?? []).find((t) => t.id === siteTypeId)?.labelFr;

  const isSubmitting = updateSite.isPending;

  const handleSubmit = form.handleSubmit((data) => {
    setFeedback(null);
    updateSite.mutate({
      id: site.id,
      name: data.name.trim(),
      siteTypeId: data.siteTypeId,
      address: data.address.trim(),
      neighborhood: emptyToUndefined(data.neighborhood ?? ""),
      details: emptyToUndefined(data.details ?? ""),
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
          <DialogTitle>Modifier le bien</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {feedback ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {feedback.message}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="edit-site-name">Nom</Label>
            <Input
              id="edit-site-name"
              autoFocus
              maxLength={300}
              className="h-12 w-full"
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p className="text-sm text-red-600">{form.formState.errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Type de bien</Label>
            <Controller
              control={form.control}
              name="siteTypeId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner un type">{selectedTypeLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(siteTypesQuery.data ?? []).map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.labelFr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.siteTypeId ? (
              <p className="text-sm text-red-600">{form.formState.errors.siteTypeId.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-site-address">Adresse</Label>
            <Input
              id="edit-site-address"
              maxLength={500}
              className="h-12 w-full"
              {...form.register("address")}
            />
            {form.formState.errors.address ? (
              <p className="text-sm text-red-600">{form.formState.errors.address.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-site-neighborhood">Quartier (optionnel)</Label>
            <Input
              id="edit-site-neighborhood"
              maxLength={100}
              className="h-12 w-full"
              {...form.register("neighborhood")}
            />
            {form.formState.errors.neighborhood ? (
              <p className="text-sm text-red-600">{form.formState.errors.neighborhood.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-site-details">Détails (optionnel)</Label>
            <Textarea
              id="edit-site-details"
              maxLength={5000}
              className="min-h-28 w-full"
              {...form.register("details")}
            />
            {form.formState.errors.details ? (
              <p className="text-sm text-red-600">{form.formState.errors.details.message}</p>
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



