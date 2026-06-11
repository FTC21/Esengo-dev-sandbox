// sandbox: structured name fields are sample-only — real Client schema stores one free `name` string; see Rno notes.

export type Civility = "M." | "Mme";

export type SandboxPerson = {
  civility?: Civility;
  firstName?: string;
  lastName: string;
};

export function formatListName(p: SandboxPerson): string {
  if (p.firstName) {
    return `${p.firstName} ${p.lastName}`;
  }
  return p.lastName;
}

export function formatAddressName(p: SandboxPerson): string {
  if (p.civility) {
    return `${p.civility} ${p.lastName}`;
  }
  return p.lastName;
}

export function getPersonInitials(p: SandboxPerson): string {
  if (p.firstName) {
    return `${p.firstName.charAt(0)}${p.lastName.charAt(0)}`.toUpperCase();
  }
  return p.lastName.slice(0, 2).toUpperCase();
}
