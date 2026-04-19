export interface DuplicateFieldConfig {
  matchFields: Array<{
    formField: string;
    dbField: string;
    matchType: "exact" | "fuzzy";
  }>;
  displayFields: Array<{
    field: string;
    label: string;
  }>;
  detailRoute: string;
  entityLabel: string;
  warningTitle: string;
}

export const DUPLICATE_CONFIGS: Record<"client" | "lead" | "site", DuplicateFieldConfig> = {
  client: {
    matchFields: [
      { formField: "name", dbField: "name", matchType: "fuzzy" },
      { formField: "phone", dbField: "phone", matchType: "exact" },
    ],
    displayFields: [
      { field: "name", label: "Nom" },
      { field: "phone", label: "Téléphone" },
    ],
    detailRoute: "/agent/clients",
    entityLabel: "client",
    warningTitle: "Client similaire détecté",
  },
  lead: {
    matchFields: [{ formField: "clientId", dbField: "clientId", matchType: "exact" }],
    displayFields: [
      { field: "id", label: "ID" },
      { field: "sourceChannel", label: "Canal" },
      { field: "status", label: "Statut" },
      { field: "createdByUser.name", label: "Créé par" },
    ],
    detailRoute: "/agent/leads",
    entityLabel: "prospect",
    warningTitle: "Prospect similaire détecté",
  },
  site: {
    matchFields: [{ formField: "name", dbField: "name", matchType: "fuzzy" }],
    displayFields: [
      { field: "name", label: "Nom" },
      { field: "address", label: "Adresse" },
    ],
    detailRoute: "/agent/sites",
    entityLabel: "site",
    warningTitle: "Site similaire détecté",
  },
};
