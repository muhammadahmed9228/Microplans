import { useTranslation } from "react-i18next";

const Form2BMobile = ({ data, onReopenForm2A }) => {
  const { t } = useTranslation();
  const reportLabels = t("f2bReport", { returnObjects: true });
  const reportLabel = (label) => reportLabels[label] || label.replaceAll("&lt;", "<");
  const rows = data?.aicMobilePerformances || [];
  const totals = data?.ucMobileTotals || {};

  if (rows.length === 0) {
    return (
      <div className="p-6 text-center text-gray-500 border rounded bg-gray-50">{reportLabel("No finalized Form 2A Mobile Team records found for this day.")}</div>
    );
  }

  const renderRowCells = (r, isTotal = false) => (
    <>
      <td className={`sticky start-0 z-10 w-[80px] min-w-[80px] max-w-[80px] border p-2 font-bold ${isTotal ? "bg-blue-800" : "bg-white"}`}>{isTotal ? "-" : r.aicNo}</td>
      <td className={`sticky start-[80px] z-10 border p-2 text-left font-medium whitespace-nowrap shadow-[2px_0_4px_rgba(0,0,0,0.12)] ${isTotal ? "bg-blue-800" : "bg-white"}`}>
        {r.aicName}
        {!isTotal && r.areaName && <span className="block text-xs text-gray-500">{r.areaName}</span>}
      </td>
      {/* 3. Total Households */}
      <td className="border p-2">{r.targetHouseholds || 0}</td>
      <td className="border p-2">{r.visitedHouseholds || 0}</td>
      {/* 4. Target Children from AMP */}
      <td className="border p-2">{r.targetUnder1 || 0}</td>
      <td className="border p-2">{r.target1to5 || 0}</td>
      <td className="border p-2 font-semibold">{r.targetTotalUnder5 || 0}</td>
      {/* 5. Vaccinated Households First Visit */}
      <td className="border p-2 bg-green-50/40">{r.vaccUnder1 || 0}</td>
      <td className="border p-2 bg-green-50/40">{r.vacc1to5 || 0}</td>
      {/* 6. Recorded Missed Children */}
      <td className="border p-2">{r.recordedMissed?.notAvailable?.under1 || 0}</td>
      <td className="border p-2">{r.recordedMissed?.notAvailable?.oneToFive || 0}</td>
      <td className="border p-2">{r.recordedMissed?.refusal?.under1 || 0}</td>
      <td className="border p-2">{r.recordedMissed?.refusal?.oneToFive || 0}</td>
      {/* 7. Covered Missed Children (Same Day Catch-up) */}
      <td className="border p-2">{r.coveredMissed?.notAvailable?.under1 || 0}</td>
      <td className="border p-2">{r.coveredMissed?.notAvailable?.under5 || 0}</td>
      <td className="border p-2">{r.coveredMissed?.refusal?.under1 || 0}</td>
      <td className="border p-2">{r.coveredMissed?.refusal?.oneToFive || 0}</td>
      {/* 8 - 10. School, Guest, Street */}
      <td className="border p-2">{r.schoolVaccinated || 0}</td>
      <td className="border p-2">{r.guestVaccinated || 0}</td>
      <td className="border p-2">{r.streetVaccinated || 0}</td>
      {/* 11. MMP */}
      <td className="border p-2">{r.mmpTotal || 0}</td>
      <td className="border p-2">{r.mmpVaccinated || 0}</td>
      {/* 12 & 13. Zero & Locked Houses */}
      <td className="border p-2">{r.zeroHouses || 0}</td>
      <td className="border p-2">{r.lockHouses || 0}</td>
      {/* 14. Vaccine Doses */}
      <td className="border p-2">{r.vaccines?.received || 0}</td>
      <td className="border p-2">{r.vaccines?.used || 0}</td>
      <td className="border p-2">{r.vaccines?.returned || 0}</td>
      {/* 15. Finger Markers */}
      <td className="border p-2">{r.markers?.received || 0}</td>
      <td className="border p-2">{r.markers?.used || 0}</td>
      <td className="border p-2">{r.markers?.returned || 0}</td>
      {/* 16 & 17. AFP & Zero Dose */}
      <td className="border p-2">{r.afpCases || 0}</td>
      <td className="border p-2">{r.zeroDoseRI || 0}</td>
      {/* 18. Vitamin A Capsules */}
      <td className="border p-2">{r.vitaminA?.received?.red || 0}</td>
      <td className="border p-2">{r.vitaminA?.received?.blue || 0}</td>
      <td className="border p-2">{r.vitaminA?.used?.red || 0}</td>
      <td className="border p-2">{r.vitaminA?.used?.blue || 0}</td>
      <td className="border p-2">{r.vitaminA?.returned?.red || 0}</td>
      <td className="border p-2">{r.vitaminA?.returned?.blue || 0}</td>
      {onReopenForm2A && <td className="border p-2">
        {isTotal ? "-" : <button type="button" onClick={() => onReopenForm2A(r.area)} className="whitespace-nowrap rounded bg-orange-100 px-2 py-1 text-xs font-semibold text-orange-800 hover:bg-orange-200">{reportLabel("Reopen Form 2A")}</button>}
      </td>}
    </>
  );

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-gray-800">{reportLabel("Section 5: Mobile Teams Daily Performance & Vaccination Report (All AICs)")}</h3>
      <p className="flex items-center gap-1 text-xs text-slate-500 md:hidden">{t("f2bSwipeTable")}</p>
      <div className="w-full overflow-x-auto rounded-lg border border-slate-200" tabIndex={0} role="region" aria-label={t("f2bTableMobile")}>
        <table className="min-w-max w-full text-xs text-center border-collapse">
          <thead className="bg-blue-50 text-blue-900">
            <tr>
              <th className="sticky start-0 z-20 w-[80px] min-w-[80px] max-w-[80px] whitespace-nowrap border bg-blue-50 p-2" rowSpan="3">{reportLabel("1. AIC No")}</th>
              <th className="sticky start-[80px] z-20 whitespace-nowrap border bg-blue-50 p-2 shadow-[2px_0_4px_rgba(0,0,0,0.12)]" rowSpan="3">{reportLabel("2. AIC Name")}</th>
              <th className="border p-2" colSpan="2">{reportLabel("3. Total Households")}</th>
              <th className="border p-2" colSpan="3">{reportLabel("4. Target Children (AMP)")}</th>
              <th className="border p-2" colSpan="2">{reportLabel("5. Vaccinated HH (1st Visit)")}</th>
              <th className="border p-2" colSpan="4">{reportLabel("6. Recorded Missed Children")}</th>
              <th className="border p-2" colSpan="4">{reportLabel("7. Covered Missed (Same Day)")}</th>
              <th className="border p-2" rowSpan="3">{reportLabel("8. School Vacc")}</th>
              <th className="border p-2" rowSpan="3">{reportLabel("9. Guest Vacc")}</th>
              <th className="border p-2" rowSpan="3">{reportLabel("10. Street Vacc")}</th>
              <th className="border p-2" colSpan="2">{reportLabel("11. MMP Children")}</th>
              <th className="border p-2" rowSpan="3">{reportLabel("12. (0/0) Houses")}</th>
              <th className="border p-2" rowSpan="3">{reportLabel("13. Lock (L)")}</th>
              <th className="border p-2" colSpan="3">{reportLabel("14. Vaccine Doses")}</th>
              <th className="border p-2" colSpan="3">{reportLabel("15. Finger Markers")}</th>
              <th className="border p-2" rowSpan="3">{reportLabel("16. AFP")}</th>
              <th className="border p-2" rowSpan="3">{reportLabel("17. Zero Dose RI")}</th>
              <th className="border p-2" colSpan="6">{reportLabel("18. Vitamin A Capsules")}</th>
              {onReopenForm2A && <th className="border p-2" rowSpan="3">{reportLabel("Actions")}</th>}
            </tr>
            <tr className="bg-blue-100">
              <th className="border p-1" rowSpan="2">{reportLabel("3.1 Target")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("3.2 Visited")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("4.1 &lt;1y")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("4.2 1-5y")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("4.3 &lt;5y Total")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("5.1 0-1y")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("5.2 1-5y")}</th>
              <th className="border p-1" colSpan="2">{reportLabel("6.1 Not Avail")}</th>
              <th className="border p-1" colSpan="2">{reportLabel("6.2 Refusal")}</th>
              <th className="border p-1" colSpan="2">{reportLabel("7.1 Not Avail")}</th>
              <th className="border p-1" colSpan="2">{reportLabel("7.2 Refusal")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("11.1 Total")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("11.2 Vacc")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("Rec")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("Used")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("Ret")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("Rec")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("Used")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("Ret")}</th>
              <th className="border p-1" colSpan="2">{reportLabel("Received")}</th>
              <th className="border p-1" colSpan="2">{reportLabel("Used")}</th>
              <th className="border p-1" colSpan="2">{reportLabel("Returned")}</th>
            </tr>
            <tr className="bg-blue-50">
              <th className="border p-1">{reportLabel("&lt;1y")}</th>
              <th className="border p-1">{reportLabel("1-5y")}</th>
              <th className="border p-1">{reportLabel("&lt;1y")}</th>
              <th className="border p-1">{reportLabel("1-5y")}</th>
              <th className="border p-1">{reportLabel("&lt;1y")}</th>
              <th className="border p-1">{reportLabel("&lt;5y")}</th>
              <th className="border p-1">{reportLabel("&lt;1y")}</th>
              <th className="border p-1">{reportLabel("1-5y")}</th>
              <th className="border p-1 text-red-600">{reportLabel("Red")}</th>
              <th className="border p-1 text-blue-600">{reportLabel("Blue")}</th>
              <th className="border p-1 text-red-600">{reportLabel("Red")}</th>
              <th className="border p-1 text-blue-600">{reportLabel("Blue")}</th>
              <th className="border p-1 text-red-600">{reportLabel("Red")}</th>
              <th className="border p-1 text-blue-600">{reportLabel("Blue")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={idx} className="hover:bg-gray-50">
                {renderRowCells(r, false)}
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-blue-800 text-white font-bold">
            <tr>{renderRowCells(totals, true)}</tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default Form2BMobile;
