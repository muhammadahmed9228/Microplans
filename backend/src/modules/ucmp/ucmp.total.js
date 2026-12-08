export const ucmpChildrenFields = ['totalHHChildren', 'totalSchoolMadrasaChildren', 'expectedFixedPointChildren', 'expectedTransitPointChildren'];

export function calculateUcmpChildren(data) {
  const values = ucmpChildrenFields.map(field => data?.[field]).filter(value => value !== '' && value != null);
  return values.length ? values.reduce((total, value) => total + (Number(value) || 0), 0) : null;
}
