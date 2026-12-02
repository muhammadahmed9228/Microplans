import { useTranslation } from "react-i18next";

const inputCls =
  "mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20";

function Field({ label, name, register, inputMode, placeholder }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      <span>{label}</span>
      <input
        type="text"
        inputMode={inputMode}
        placeholder={placeholder}
        className={inputCls}
        {...register(name)}
      />
    </label>
  );
}

export default function ManualSnapshot({ type, register }) {
  const { t } = useTranslation();

  const locationFields = [
    ["campaignName", t("tempFieldCampaignName")],
    ...(type !== "omp" ? [["district", t("tempFieldDistrict")], ["tehsil", t("tempFieldTehsil")], ["ucName", t("tempFieldUcName")]] : []),
    ...(type === "amp" ? [["areaName", t("tempFieldAreaName")]] : []),
  ];

  const adminFields =
    type === "ucmp"
      ? [
          ["uciChargeName", t("tempFieldUcmoName")],
          ["uciPhoneNo", t("tempFieldUcmoPhone"), "tel"],
        ]
      : type === "amp"
        ? [
            ["aicName", t("tempFieldAicName")],
            ["aicPhoneNo", t("tempFieldAicPhone"), "tel"],
          ]
        : [];

  return (
    <div className="temp-manual-snapshot space-y-5">
      {type === "ucmp" && <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <h3 className="mb-4 border-b border-slate-100 pb-3 text-base font-bold text-slate-900 sm:text-lg">{t("tempUcmpSection1")}</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{adminFields.map(([name, label, inputMode]) => <Field key={name} name={name} label={label} inputMode={inputMode} register={register} />)}</div>
      </div>}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="mb-4 border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900 sm:text-lg">
            {t(type === "ucmp" ? "tempUcmpSection2" : type === "omp" ? "tempCampaignOnly" : "tempSectionCampaignLocation")}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            {t(type === "omp" ? "tempCampaignOnlyDesc" : "tempLocationDesc")}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {locationFields.map(([name, label]) => (
            <Field key={name} name={name} label={label} register={register} />
          ))}
        </div>
      </div>

      {type === "amp" && <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <h3 className="mb-4 border-b border-slate-100 pb-3 text-base font-bold text-slate-900 sm:text-lg">
          {t(type === "ucmp" ? "tempUcmoContact" : "tempAicContact")}
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {adminFields.map(([name, label, inputMode]) => (
            <Field
              key={name}
              name={name}
              label={label}
              inputMode={inputMode}
              register={register}
            />
          ))}
          {type === "amp" && (
            <>
              <label className="block text-sm font-medium text-slate-700">
                <span>{t("tempFieldAicGender")}</span>
                <select className={inputCls} {...register("aicGender")}>
                  <option value="">{t("tempSelectOption")}</option>
                  <option value="Male">{t("tempMale")}</option>
                  <option value="Female">{t("tempFemale")}</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                <span>{t("tempFieldAicGovt")}</span>
                <select
                  className={inputCls}
                  {...register("isGovtEmployee", {
                    setValueAs: (v) => (v === "" ? null : v === "true"),
                  })}
                >
                  <option value="">{t("tempSelectOption")}</option>
                  <option value="true">{t("yes")}</option>
                  <option value="false">{t("no")}</option>
                </select>
              </label>
            </>
          )}
        </div>
      </div>}

      {type === "omp" && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
          <h3 className="mb-4 border-b border-slate-100 pb-3 text-base font-bold text-slate-900 sm:text-lg">
            {t("tempTeamHeading")}
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field name="teamNo" label={t("tempFieldTeamNo")} register={register} />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {[
              {
                key: "teamLeader",
                nameLabel: t("tempFieldLeaderName"),
                posLabel: t("tempFieldLeaderPosition"),
                cnicLabel: t("tempFieldLeaderCnic"),
                attrsLabel: t("tempFieldLeaderAttrs"),
              },
              {
                key: "teamMember",
                nameLabel: t("tempFieldMemberName"),
                posLabel: t("tempFieldMemberPosition"),
                cnicLabel: t("tempFieldMemberCnic"),
                attrsLabel: t("tempFieldMemberAttrs"),
              },
            ].map((member) => (
              <div
                key={member.key}
                className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field
                    name={`${member.key}.name`}
                    label={member.nameLabel}
                    register={register}
                  />
                  <Field
                    name={`${member.key}.position`}
                    label={member.posLabel}
                    register={register}
                  />
                  <div className="sm:col-span-2">
                    <Field
                      name={`${member.key}.cnic`}
                      label={member.cnicLabel}
                      inputMode="numeric"
                      register={register}
                    />
                  </div>
                </div>
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-slate-700">
                    {member.attrsLabel}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {[
                      ["G", t("tempAttrGov")],
                      ["L", t("tempAttrLocal")],
                      ["F", t("tempAttrFemale")],
                    ].map(([value, text]) => (
                      <label
                        key={value}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-900"
                      >
                        <input
                          type="checkbox"
                          value={value}
                          className="h-4 w-4 accent-blue-700"
                          {...register(`${member.key}.states`)}
                        />
                        <span>{text}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
