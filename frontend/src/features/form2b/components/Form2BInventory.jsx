import { useTranslation } from "react-i18next";

const Form2BInventory = ({ data }) => {
  const { t } = useTranslation();
  const reportLabels = t("f2bReport", { returnObjects: true });
  const reportLabel = (label) => reportLabels[label] || label.replaceAll("&lt;", "<");
  const inv = data?.dailyInventorySummary;
  if (!inv) return null;

  const { byTeamType = {}, grandTotalVaccines = {}, grandTotalMarkers = {} } = inv;

  const teamRows = [
    { label: t("f2bMobileAll"), key: "mobile" },
    { label: t("f2bFixedAll"), key: "fixed" },
    { label: t("f2bTransitAll"), key: "transit" }
  ];

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-bold text-gray-800">{reportLabel("Section 8: Daily Inventory Summary (UC Level)")}</h3>

      {/* 1. Breakdown Table by Team Type */}
      <p className="flex items-center gap-1 text-xs text-slate-500 md:hidden">{t("f2bSwipeTable")}</p>
      <div className="w-full overflow-x-auto rounded-lg border border-slate-200 shadow-sm" tabIndex={0} role="region" aria-label={t("f2bTableInventory")}>
        <table className="min-w-[700px] w-full text-sm text-center border-collapse">
          <thead className="bg-gray-100 text-gray-800">
            <tr>
              <th className="border p-3 text-left" rowSpan="2">{reportLabel("Team Category")}</th>
              <th className="border p-2 bg-yellow-50" colSpan="3">{reportLabel("Vaccines (Doses)")}</th>
              <th className="border p-2 bg-blue-50" colSpan="3">{reportLabel("Finger Markers")}</th>
            </tr>
            <tr>
              <th className="border p-2 bg-yellow-50/60">{reportLabel("Received")}</th>
              <th className="border p-2 bg-yellow-50/60">{reportLabel("Used")}</th>
              <th className="border p-2 bg-yellow-50/60">{reportLabel("Returned")}</th>
              <th className="border p-2 bg-blue-50/60">{reportLabel("Received")}</th>
              <th className="border p-2 bg-blue-50/60">{reportLabel("Used")}</th>
              <th className="border p-2 bg-blue-50/60">{reportLabel("Returned")}</th>
            </tr>
          </thead>
          <tbody>
            {teamRows.map((row) => {
              const teamData = byTeamType[row.key] || {};
              return (
                <tr key={row.key} className="hover:bg-gray-50">
                  <td className="border p-3 text-left font-semibold">{row.label}</td>
                  <td className="border p-2">{teamData.vaccines?.received || 0}</td>
                  <td className="border p-2 font-medium">{teamData.vaccines?.used || 0}</td>
                  <td className="border p-2">{teamData.vaccines?.returned || 0}</td>
                  <td className="border p-2">{teamData.markers?.received || 0}</td>
                  <td className="border p-2 font-medium">{teamData.markers?.used || 0}</td>
                  <td className="border p-2">{teamData.markers?.returned || 0}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="bg-gray-800 text-white font-bold text-base">
            <tr>
              <td className="border p-3 text-left">{reportLabel("DAILY GRAND TOTAL (ALL AICs)")}</td>
              <td className="border p-2 text-yellow-300">{grandTotalVaccines.received || 0}</td>
              <td className="border p-2 text-yellow-300">{grandTotalVaccines.used || 0}</td>
              <td className="border p-2 text-yellow-300">{grandTotalVaccines.returned || 0}</td>
              <td className="border p-2 text-blue-300">{grandTotalMarkers.received || 0}</td>
              <td className="border p-2 text-blue-300">{grandTotalMarkers.used || 0}</td>
              <td className="border p-2 text-blue-300">{grandTotalMarkers.returned || 0}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* 2 & 3. Highlighted Grand Total Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-teal-50/50 border border-teal-200 rounded-xl p-4 shadow-sm">
          <h4 className="font-bold text-yellow-900 mb-3 border-b border-yellow-200 pb-2">{reportLabel("2. Daily Grand Total: Vaccines")}</h4>
          <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
            <div className="bg-white p-3 rounded border">
              <span className="text-xs text-gray-500 block">{reportLabel("Received")}</span>
              <span className="text-2xl font-black text-gray-800">{grandTotalVaccines.received || 0}</span>
            </div>
            <div className="bg-white p-3 rounded border">
              <span className="text-xs text-gray-500 block">{reportLabel("Used")}</span>
              <span className="text-2xl font-black text-green-700">{grandTotalVaccines.used || 0}</span>
            </div>
            <div className="bg-white p-3 rounded border">
              <span className="text-xs text-gray-500 block">{reportLabel("Returned")}</span>
              <span className="text-2xl font-black text-blue-700">{grandTotalVaccines.returned || 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-teal-50/50 border border-teal-200 rounded-xl p-4 shadow-sm">
          <h4 className="font-bold text-blue-900 mb-3 border-b border-blue-200 pb-2">{reportLabel("3. Daily Grand Total: Finger Markers")}</h4>
          <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
            <div className="bg-white p-3 rounded border">
              <span className="text-xs text-gray-500 block">{reportLabel("Received")}</span>
              <span className="text-2xl font-black text-gray-800">{grandTotalMarkers.received || 0}</span>
            </div>
            <div className="bg-white p-3 rounded border">
              <span className="text-xs text-gray-500 block">{reportLabel("Used")}</span>
              <span className="text-2xl font-black text-green-700">{grandTotalMarkers.used || 0}</span>
            </div>
            <div className="bg-white p-3 rounded border">
              <span className="text-xs text-gray-500 block">{reportLabel("Returned")}</span>
              <span className="text-2xl font-black text-blue-700">{grandTotalMarkers.returned || 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Form2BInventory;
