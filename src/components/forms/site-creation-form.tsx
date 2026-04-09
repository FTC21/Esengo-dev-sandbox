"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { inferRouterOutputs } from "@trpc/server";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { api } from "@/lib/trpc";
import type { AppRouter } from "@/server/trpc/router";
import { Button } from "@/components/ui/button";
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

const siteCreationFormSchema = z.object({
  name: z
    .string()
    .min(3, { message: "Le nom doit contenir au moins 3 caractères." })
    .max(300),
  siteTypeId: z.string().min(1, { message: "Le type de bien est requis." }),
  address: z.string().min(1, { message: "L'adresse est requise." }).max(500),
  neighborhood: z.string().max(100).optional(),
  details: z.string().max(5000).optional(),
});

type SiteCreationFormValues = z.infer<typeof siteCreationFormSchema>;

export type SiteCreatedPayload = inferRouterOutputs<AppRouter>["site"]["createSite"];

type SiteCreationFormProps = {
  onSuccess?: (site: SiteCreatedPayload) => void;
};

export function SiteCreationForm({ onSuccess }: SiteCreationFormProps) {
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );
  const [gpsStatus, setGpsStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [gpsCoords, setGpsCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null>(null);

  const siteTypesQuery = api.lookup.listSiteTypes.useQuery();

  const form = useForm<SiteCreationFormValues>({
    resolver: zodResolver(siteCreationFormSchema),
    mode: "onBlur",
    defaultValues: {
      name: "",
      siteTypeId: "",
      address: "",
      neighborhood: "",
      details: "",
    },
  });

  function handleCaptureGps() {
    if (!navigator.geolocation) {
      setGpsStatus("error");
      return;
    }
    setGpsStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setGpsStatus("success");
      },
      () => {
        setGpsStatus("error");
      },
      { timeout: 10000, enableHighAccuracy: true },
    );
  }

  const createSite = api.site.createSite.useMutation({
    onSuccess: (created) => {
      setFeedback({ type: "success", message: "Bien créé ✓" });
      setGpsCoords(null);
      setGpsStatus("idle");
      form.reset({
        name: "",
        siteTypeId: "",
        address: "",
        neighborhood: "",
        details: "",
      });
      onSuccess?.(created);
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error.message || "La création du bien a échoué.",
      });
    },
  });

  const handleSubmit = form.handleSubmit((data) => {
    setFeedback(null);
    let details = data.details?.trim() ?? "";
    if (gpsCoords) {
      const gpsPayload = {
        userProvidedDetails: details,
        gpsCoordinates: {
          ...gpsCoords,
          capturedAt: new Date().toISOString(),
        },
      };
      details = JSON.stringify(gpsPayload);
    }

    createSite.mutate({
      name: data.name,
      siteTypeId: data.siteTypeId,
      address: data.address,
      neighborhood: data.neighborhood?.trim() ? data.neighborhood.trim() : undefined,
      details: details || undefined,
    });
  });

  const siteTypeId = useWatch({ control: form.control, name: "siteTypeId" });
  const selectedTypeLabel = (siteTypesQuery.data ?? []).find((t) => t.id === siteTypeId)?.labelFr;

  const isSubmitting = createSite.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Nouveau bien</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[375px] space-y-4">
          {feedback ? (
            <div
              className={`rounded-lg border p-4 text-sm font-medium ${
                feedback.type === "success"
                  ? "border-green-200 bg-green-50 text-green-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {feedback.message}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="site-name">Nom</Label>
            <Input
              id="site-name"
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
            <Label htmlFor="site-address">Adresse</Label>
            <Input id="site-address" maxLength={500} className="h-12 w-full" {...form.register("address")} />
            {form.formState.errors.address ? (
              <p className="text-sm text-red-600">{form.formState.errors.address.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="site-neighborhood">Quartier (optionnel)</Label>
            <Input
              id="site-neighborhood"
              maxLength={100}
              className="h-12 w-full"
              {...form.register("neighborhood")}
            />
            {form.formState.errors.neighborhood ? (
              <p className="text-sm text-red-600">{form.formState.errors.neighborhood.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="site-details">Détails (surface, pièces, étage...)</Label>
            <Textarea
              id="site-details"
              maxLength={5000}
              className="min-h-28 w-full"
              {...form.register("details")}
            />
            {form.formState.errors.details ? (
              <p className="text-sm text-red-600">{form.formState.errors.details.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Button
              type="button"
              variant="outline"
              className="h-12 w-full"
              onClick={handleCaptureGps}
              disabled={gpsStatus === "loading"}
            >
              {gpsStatus === "idle" && "📍 Ma Position Actuelle"}
              {gpsStatus === "loading" && "📍 Localisation en cours..."}
              {gpsStatus === "success" && "📍 Position capturée ✓"}
              {gpsStatus === "error" && "📍 Position indisponible"}
            </Button>
            {gpsStatus === "success" && gpsCoords ? (
              <p className="text-xs text-muted-foreground">
                Lat: {gpsCoords.latitude.toFixed(6)}, Lng: {gpsCoords.longitude.toFixed(6)} (±
                {Math.round(gpsCoords.accuracy)}m)
              </p>
            ) : null}
          </div>

          <Button type="submit" disabled={isSubmitting} className="h-12 w-full" size="lg">
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Création en cours...
              </span>
            ) : (
              "Créer le bien"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
