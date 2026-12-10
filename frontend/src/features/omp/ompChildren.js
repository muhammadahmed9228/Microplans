export function withHouseholdChildren05(data = {}) {
  if (data.totalHouseholdChildren05 !== undefined && data.totalHouseholdChildren05 !== null) return data;
  const values = [data.totalUnder1Year, data.total1to5Years].filter(value => value !== '' && value != null);
  return { ...data, totalHouseholdChildren05: values.length ? values.reduce((sum, value) => sum + (Number(value) || 0), 0) : '' };
}
