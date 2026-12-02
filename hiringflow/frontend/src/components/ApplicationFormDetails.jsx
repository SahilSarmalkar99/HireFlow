import { APPLICATION_FORMS } from "../forms/applicationForms";

function DisplayValue({ value }) {
  if (value === null || value === undefined || value === "") return <span className="text-slate-300">Not provided</span>;
  if (Array.isArray(value)) return <div className="space-y-1">{value.filter(Boolean).map((item, index) => <div key={index}>{index + 1}. {String(item)}</div>)}</div>;
  if (typeof value === "object") return <span>{JSON.stringify(value)}</span>;
  return <span className="whitespace-pre-wrap break-words">{String(value)}</span>;
}

export default function ApplicationFormDetails({ application }) {
  const formType = application.applicationFormType || application.job?.applicationFormType || "article_oom";
  const config = APPLICATION_FORMS[formType] || APPLICATION_FORMS.article_oom;
  const data = application.formData || {};

  return <section className="space-y-4 border-t border-slate-200 pt-5">
    <div><p className="text-xs font-bold uppercase tracking-widest text-violet-600">Candidate-submitted information</p><h4 className="mt-1 text-lg font-bold">{config.title}</h4><p className="mt-1 text-xs text-slate-500">Form category: {config.label}</p></div>
    {application.photoUrl && <div className="flex items-center gap-4 rounded-xl border border-slate-200 p-3"><img src={application.photoUrl} alt="Candidate" className="h-20 w-20 rounded-xl object-cover"/><div><p className="text-sm font-semibold">Candidate photo</p><a href={application.photoUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-semibold text-violet-700 underline">Open photo</a></div></div>}
    {config.sections.map(section => {
      const fields = [...(section.fields || []), ...(section.fieldsAfterTables || [])];
      const hasFields = fields.some(field => data[field.name] !== undefined && data[field.name] !== "");
      const hasTables = (section.tables || []).some(table => Array.isArray(data[table.name]));
      if (!hasFields && !hasTables) return null;
      return <div key={section.title} className="rounded-xl border border-slate-200 p-4">
        <h5 className="mb-3 font-semibold text-slate-800">{section.title}</h5>
        {hasFields && <dl className="grid gap-3 sm:grid-cols-2">{fields.filter(field => data[field.name] !== undefined && data[field.name] !== "").map(field => <div key={field.name} className={field.wide || field.type === "numberedList" ? "sm:col-span-2" : ""}><dt className="text-xs font-semibold text-slate-500">{field.label}</dt><dd className="mt-1 text-sm text-slate-800"><DisplayValue value={data[field.name]}/></dd></div>)}</dl>}
        {(section.tables || []).map(table => {
          const rows = data[table.name] || [];
          if (!rows.length) return null;
          return <div key={table.name} className="mt-4"><p className="mb-2 text-xs font-semibold text-slate-600">{table.label}</p><div className="overflow-x-auto rounded-lg border border-slate-200"><table className="min-w-full text-left text-xs"><thead className="bg-slate-50"><tr><th className="border-b p-2">Particulars</th>{table.columns.map(column => <th key={column} className="min-w-32 border-b p-2">{column}</th>)}</tr></thead><tbody>{table.rows.map((row, index) => <tr key={row} className="border-b last:border-0"><th className="whitespace-nowrap p-2 font-medium text-slate-600">{row}</th>{table.columns.map(column => <td key={column} className="p-2 text-slate-700"><DisplayValue value={rows[index]?.[column]}/></td>)}</tr>)}</tbody></table></div></div>;
        })}
      </div>;
    })}
  </section>;
}
