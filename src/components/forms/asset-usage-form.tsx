"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { api } from "@/lib/trpc";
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

type Feedback = {
  type: "success" | "error";
  message: string;
};

type AssetUsageFormProps = {
  onSuccess?: () => void;
};

const assetUsageFormSchema = z.object({
  assetId: z.string().min(1, { message: "L'actif est requis." }),
  quantityUsed: z
    .number({ error: "La quantité est requise." })
    .positive({ message: "La quantité doit être positive." }),
  usageUnitId: z.string().min(1, { message: "L'unité est requise." }),
  relatedTaskId: z.string().optional(),
  wastePercentage: z
    .number({ error: "Le pourcentage de perte doit être un nombre valide." })
    .min(0, { message: "Le pourcentage de perte doit être supérieur ou égal à 0." })
    .max(100, { message: "Le pourcentage de perte doit être inférieur ou égal à 100." })
    .optional(),
});

type AssetUsageFormValues = z.infer<typeof assetUsageFormSchema>;

function getTimezoneOffsetString(): string {
  const offsetMinutes = -new Date().getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteMinutes = Math.abs(offsetMinutes);
  const hours = String(Math.floor(absoluteMinutes / 60)).padStart(2, "0");
  const minutes = String(absoluteMinutes % 60).padStart(2, "0");
  return `${sign}${hours}:${minutes}`;
}

export function AssetUsageForm({ onSuccess }: AssetUsageFormProps) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const assetsQuery = api.lookup.listAssets.useQuery();
  const unitsQuery = api.lookup.listUnits.useQuery();
  const tasksQuery = api.lookup.listMyTasks.useQuery();

  const form = useForm<AssetUsageFormValues>({
    resolver: zodResolver(assetUsageFormSchema),
    mode: "onBlur",
    defaultValues: {
      assetId: "",
      quantityUsed: undefined,
      usageUnitId: "",
      relatedTaskId: "",
      wastePercentage: undefined,
    },
  });

  const submitAssetUsage = api.capture.submitAssetUsage.useMutation({
    onSuccess: () => {
      setFeedback({ type: "success", message: "Utilisation enregistrée ✓" });
      form.reset({
        assetId: "",
        quantityUsed: undefined,
        usageUnitId: "",
        relatedTaskId: "",
        wastePercentage: undefined,
      });
      onSuccess?.();
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error.message || "Une erreur est survenue lors de l'enregistrement.",
      });
    },
  });

  const selectedAssetId = useWatch({ control: form.control, name: "assetId" });
  const selectedUnitId = useWatch({ control: form.control, name: "usageUnitId" });
  const selectedTaskId = useWatch({ control: form.control, name: "relatedTaskId" });
  const selectedAssetName = (assetsQuery.data ?? []).find((asset) => asset.id === selectedAssetId)?.name;
  const selectedUnitLabel = (unitsQuery.data ?? []).find((unit) => unit.id === selectedUnitId)?.labelFr;
  const selectedTaskTitle =
    selectedTaskId && selectedTaskId !== "__none__"
      ? (tasksQuery.data ?? []).find((task) => task.id === selectedTaskId)?.title
      : undefined;

  const onSubmit = form.handleSubmit((data) => {
    setFeedback(null);
    submitAssetUsage.mutate({
      ...data,
      eventTimestamp: new Date().toISOString(),
      timezoneOffset: getTimezoneOffsetString(),
      languageCode: "fr",
      relatedTaskId: data.relatedTaskId || undefined,
      quantityUsed: Number(data.quantityUsed) || 0,
      wastePercentage:
        data.wastePercentage != null && !Number.isNaN(data.wastePercentage)
          ? data.wastePercentage
          : undefined,
    });
  });

  const isSubmitting = submitAssetUsage.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Enregistrer une utilisation d&apos;actif</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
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
            <Label>Actif</Label>
            <Controller
              control={form.control}
              name="assetId"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner un actif">{selectedAssetName}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(assetsQuery.data ?? []).map((asset) => (
                      <SelectItem key={asset.id} value={asset.id}>
                        {asset.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.assetId ? (
              <p className="text-sm text-red-600">{form.formState.errors.assetId.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantityUsed">Quantité utilisée</Label>
            <Controller
              control={form.control}
              name="quantityUsed"
              render={({ field }) => (
                <Input
                  id="quantityUsed"
                  type="number"
                  step="any"
                  min={0}
                  className="h-12 w-full"
                  placeholder="0"
                  {...field}
                  onChange={(e) => {
                    const val = e.target.value;
                    field.onChange(val === "" ? undefined : Number(val));
                  }}
                  value={field.value ?? ""}
                />
              )}
            />
            {form.formState.errors.quantityUsed ? (
              <p className="text-sm text-red-600">{form.formState.errors.quantityUsed.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Unité</Label>
            <Controller
              control={form.control}
              name="usageUnitId"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner une unité">{selectedUnitLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(unitsQuery.data ?? []).map((unit) => (
                      <SelectItem key={unit.id} value={unit.id}>
                        {unit.labelFr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.usageUnitId ? (
              <p className="text-sm text-red-600">{form.formState.errors.usageUnitId.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Tâche associée (optionnel)</Label>
            <Controller
              control={form.control}
              name="relatedTaskId"
              render={({ field }) => (
                <Select
                  value={field.value ? field.value : "__none__"}
                  onValueChange={(value) => field.onChange(value === "__none__" ? "" : value)}
                >
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Aucune tâche">{selectedTaskTitle ?? "Aucune tâche"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Aucune tâche</SelectItem>
                    {(tasksQuery.data ?? []).map((task) => (
                      <SelectItem key={task.id} value={task.id}>
                        {task.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.relatedTaskId ? (
              <p className="text-sm text-red-600">{form.formState.errors.relatedTaskId.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="wastePercentage">Pourcentage de perte (%)</Label>
            <Controller
              control={form.control}
              name="wastePercentage"
              render={({ field }) => (
                <Input
                  id="wastePercentage"
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  className="h-12 w-full"
                  placeholder="0"
                  {...field}
                  onChange={(e) => {
                    const val = e.target.value;
                    field.onChange(val === "" ? undefined : Number(val));
                  }}
                  value={field.value ?? ""}
                />
              )}
            />
            {form.formState.errors.wastePercentage ? (
              <p className="text-sm text-red-600">{form.formState.errors.wastePercentage.message}</p>
            ) : null}
          </div>

          <Button type="submit" disabled={isSubmitting} className="h-12 w-full" size="lg">
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Enregistrement en cours...
              </span>
            ) : (
              "Enregistrer l'utilisation"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

