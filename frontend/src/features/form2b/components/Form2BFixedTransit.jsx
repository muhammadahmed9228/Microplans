import { useTranslation } from "react-i18next";

const AicSummaryTable = ({ title, rows = [], totals = {}, headerBg = "bg-indigo-50", footerBg = "bg-indigo-800", onReopenForm2A }) => {
  const { t } = useTranslation();
  const reportLabels = t("f2bReport", { returnObjects: true });
  const reportLabel = (label) => reportLabels[label] || label.replaceAll("&lt;", "<");
  if (rows.length === 0) {
    return (
      <div className="p-4 text-gray-500 italic border rounded bg-gray-50">
        No records available for {title}.
      </div>
    );
  }

  const renderCells = (r, isTotal = false) => (
    <>
      <td className={`sticky start-0 z-10 w-[80px] min-w-[80px] max-w-[80px] border p-2 font-bold ${isTotal ? footerBg : "bg-white"}`}>{isTotal ? "-" : r.aicNo}</td>
      <td className={`sticky start-[80px] z-10 border p-2 text-left font-medium whitespace-nowrap shadow-[2px_0_4px_rgba(0,0,0,0.12)] ${isTotal ? footerBg : "bg-white"}`}>
        {r.aicName}
        {!isTotal && r.areaName && <span className="block text-xs text-gray-500">{r.areaName}</span>}
      </td>
      {/* 3. Vaccinated Children */}
      <td className="border p-2 font-bold bg-green-50/40">{r.vaccinatedChildren || 0}</td>
      {/* 4. Vaccine Doses Record */}
      <td className="border p-2">{r.vaccines?.received || 0}</td>
      <td className="border p-2">{r.vaccines?.used || 0}</td>
      <td className="border p-2">{r.vaccines?.returned || 0}</td>
      {/* 5. Vitamin A Capsules */}
      <td className="border p-2">{r.vitaminA?.received?.red || 0}</td>
      <td className="border p-2">{r.vitaminA?.received?.blue || 0}</td>
      <td className="border p-2">{r.vitaminA?.used?.red || 0}</td>
      <td className="border p-2">{r.vitaminA?.used?.blue || 0}</td>
      <td className="border p-2">{r.vitaminA?.returned?.red || 0}</td>
      <td className="border p-2">{r.vitaminA?.returned?.blue || 0}</td>
      {/* 6. Finger Markers */}
      <td className="border p-2">{r.markers?.received || 0}</td>
      <td className="border p-2">{r.markers?.used || 0}</td>
      <td className="border p-2">{r.markers?.returned || 0}</td>
      {/* 7 & 8. AFP & Zero Dose RI */}
      <td className="border p-2">{r.afpCases || 0}</td>
      <td className="border p-2">{r.zeroDoseRI || 0}</td>
      {onReopenForm2A && <td className="border p-2">
        {isTotal ? "-" : <button type="button" onClick={() => onReopenForm2A(r.area)} className="whitespace-nowrap rounded bg-orange-100 px-2 py-1 text-xs font-semibold text-orange-800 hover:bg-orange-200">{reportLabel("Reopen Form 2A")}</button>}
      </td>}
    </>
  );

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-bold text-gray-800">{title}</h3>
      <p className="flex items-center gap-1 text-xs text-slate-500 md:hidden">{t("f2bSwipeTable")}</p>
      <div className="w-full overflow-x-auto rounded-lg border border-slate-200" tabIndex={0} role="region" aria-label={title}>
        <table className="min-w-max w-full text-xs text-center border-collapse">
          <thead className={headerBg}>
            <tr>
              <th className={`sticky start-0 z-20 w-[80px] min-w-[80px] max-w-[80px] whitespace-nowrap border p-2 ${headerBg}`} rowSpan="3">{reportLabel("1. AIC No")}</th>
              <th className={`sticky start-[80px] z-20 whitespace-nowrap border p-2 shadow-[2px_0_4px_rgba(0,0,0,0.12)] ${headerBg}`} rowSpan="3">{reportLabel("2. AIC Name")}</th>
              <th className="border p-2" rowSpan="3">{reportLabel("3. Children Vaccinated")}</th>
              <th className="border p-2" colSpan="3">{reportLabel("4. Vaccine Doses Record")}</th>
              <th className="border p-2" colSpan="6">{reportLabel("5. Vitamin A Capsules")}</th>
              <th className="border p-2" colSpan="3">{reportLabel("6. Finger Markers")}</th>
              <th className="border p-2" rowSpan="3">{reportLabel("7. AFP Cases")}</th>
              <th className="border p-2" rowSpan="3">{reportLabel("8. Zero Dose RI")}</th>
              {onReopenForm2A && <th className="border p-2" rowSpan="3">{reportLabel("Actions")}</th>}
            </tr>
            <tr>
              <th className="border p-1" rowSpan="2">{reportLabel("4.1 Rec")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("4.2 Used")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("4.3 Ret")}</th>
              <th className="border p-1" colSpan="2">{reportLabel("Received")}</th>
              <th className="border p-1" colSpan="2">{reportLabel("Used")}</th>
              <th className="border p-1" colSpan="2">{reportLabel("Returned")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("Rec")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("Used")}</th>
              <th className="border p-1" rowSpan="2">{reportLabel("Ret")}</th>
            </tr>
            <tr>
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
                {renderCells(r, false)}
              </tr>
            ))}
          </tbody>
          <tfoot 
            className={`${footerBg} text-white font-bold`}
            style={{ backgroundColor: footerBg.includes("teal") ? "#115e59" : "#3730a3", color: "#ffffff" }}
          >
            <tr>{renderCells(totals, true)}</tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

const Form2BFixedTransit = ({ data, onReopenForm2A }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-8">
      <AicSummaryTable
        title={t("f2bFixedReport")}
        rows={data?.aicFixedPerformances}
        totals={data?.ucFixedTotals}
        headerBg="bg-indigo-50 text-indigo-900"
        footerBg="bg-indigo-800"
        onReopenForm2A={onReopenForm2A}
      />

      <AicSummaryTable
        title={t("f2bTransitReport")}
        rows={data?.aicTransitPerformances}
        totals={data?.ucTransitTotals}
        headerBg="bg-teal-50 text-teal-900"
        footerBg="bg-teal-800"
        onReopenForm2A={onReopenForm2A}
      />
    </div>
  );
};

export default Form2BFixedTransit;
