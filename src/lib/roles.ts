function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function getRoleNames(data: unknown): string[] {
  if (!Array.isArray(data)) return [];

  return data.flatMap((entry: unknown) => {
    if (!isRecord(entry)) return [];

    const roles = Array.isArray(entry.roles) ? entry.roles : [entry.roles];
    return roles.flatMap((role: unknown) =>
      isRecord(role) && typeof role.name === "string" ? [role.name] : []
    );
  });
}
