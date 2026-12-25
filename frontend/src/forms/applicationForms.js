export const APPLICATION_FORMS = {
  article_oom: {
    label: "Articleship — OOM Form",
    title: "B. S. SHAH & Co. — Interview Application Form (Article) [OOM]",
    sections: [
      { title: "Personal information", fields: [
        { name: "name", label: "Full name", required: true },
        { name: "gender", label: "Gender", type: "radio", options: ["Male", "Female"] },
        { name: "dateSubmitted", label: "Date submitted", type: "date" },
        { name: "age", label: "Age", type: "number", min: 0 },
        { name: "dateOfBirth", label: "Date of birth", type: "date" },
        { name: "referenceSource", label: "From where did you get our reference?" },
        { name: "mobileNumber", label: "Mobile number", type: "tel", required: true },
        { name: "homeContact", label: "Landline / mobile number (home)", type: "tel" },
        { name: "email", label: "Email ID", type: "email", required: true },
        { name: "currentAddress", label: "Current address", type: "textarea", wide: true },
        { name: "permanentAddress", label: "Permanent address", type: "textarea", wide: true },
        { name: "willingToRelocate", label: "Are you willing to shift to Mumbai for Articleship?", type: "radio", options: ["Yes", "No"] },
        { name: "relocationDate", label: "If yes, by when?", type: "date" },
        { name: "relocationPlace", label: "Where will you be staying?" }
      ]},
      { title: "Education qualification", tables: [
        { name: "education", label: "Education qualification", columns: ["Year of passing", "University name", "Percentage obtained"], rows: ["10th (SSC)", "12th (HSC)", "B. Com (FY/SY/TY)"] }
      ]},
      { title: "Family details", tables: [
        { name: "family", label: "Family details", columns: ["Name", "Occupation", "Organization name", "Designation", "Age"], rows: ["Mother", "Father", "Brother", "Sister"] }
      ]},
      { title: "Other commitments and leave required", fields: [
        { name: "otherOccupation", label: "A. Any other occupation / work except the job applied for (details)", type: "textarea", wide: true }
      ], tables: [
        { name: "otherCourses", label: "B. Pursuing / intending to pursue any other course or degree besides CA", columns: ["F.Y. B.Com (Sem I & II)", "S.Y. B.Com (Sem III & IV)", "T.Y. B.Com (Sem V & VI)", "Any other course (CS, ICWA etc.)"], rows: ["College / Institution", "Duration of the course", "Requires attendance of classes?", "Timings of classes & daily office reporting time", "Permission sought from ICAI?", "Leave required for exams (approx. time & number of days)"] }
      ], fieldsAfterTables: [
        { name: "coachingClasses", label: "C. Coaching class / institution (timings and scheduled days)", type: "textarea", wide: true },
        { name: "icitss", label: "D. Completed ICITSS? If not, when do you intend to complete it?", type: "textarea", wide: true },
        { name: "outstationAssignments", label: "E. Willing to go for outstation assignments including audits?", type: "textarea", wide: true },
        { name: "transferIndustrialTraining", label: "F. Intend to take transfer or apply for industrial training during articleship?", type: "textarea", wide: true },
        { name: "otherLeave", label: "G. Any other leave required apart from the above?", type: "textarea", wide: true },
        { name: "expectedStipend", label: "15. Expected stipend", type: "number", min: 0 }
      ]},
      { title: "Other firms applied to", fields: [
        { name: "otherFirms", label: "Firms applied to recently (descending order of interest)", type: "numberedList", count: 4 }
      ]},
      { title: "Declaration / sign-off", fields: [
        { name: "signature", label: "Signature (type your full name)", required: true },
        { name: "declarationName", label: "Name", required: true },
        { name: "declarationDate", label: "Date", type: "date", required: true }
      ]}
    ]
  },
  article_standard: {
    label: "Articleship — Standard Form",
    title: "B. S. SHAH & Co. — Interview Application Form (Article)",
    sections: [
      { title: "Personal information", fields: [
        { name: "name", label: "Full name", required: true },
        { name: "gender", label: "Gender", type: "radio", options: ["Male", "Female"] },
        { name: "dateSubmitted", label: "Date submitted", type: "date" },
        { name: "age", label: "Age", type: "number", min: 0 },
        { name: "dateOfBirth", label: "Date of birth", type: "date" },
        { name: "referenceSource", label: "From where did you get our reference?" },
        { name: "mobileNumber", label: "Mobile number", type: "tel", required: true },
        { name: "homeContact", label: "Landline / mobile number (home)", type: "tel" },
        { name: "email", label: "Email ID", type: "email", required: true },
        { name: "currentAddress", label: "Current address", type: "textarea", wide: true },
        { name: "permanentAddress", label: "Permanent address", type: "textarea", wide: true }
      ]},
      { title: "Education qualification", tables: [
        { name: "education", label: "Education qualification", columns: ["Year of passing", "University name", "Percentage obtained"], rows: ["10th (SSC)", "12th (HSC)", "B. Com (FY/SY/TY)"] }
      ]},
      { title: "Expected stipend", fields: [{ name: "expectedStipend", label: "Expected stipend", type: "number", min: 0 }]},
      { title: "Family details", tables: [
        { name: "family", label: "Family details", columns: ["Name", "Occupation", "Organization name", "Designation", "Age"], rows: ["Mother", "Father", "Brother", "Sister"] }
      ]},
      { title: "Other commitments and leave required", fields: [
        { name: "otherOccupation", label: "A. Any other occupation / work except the job applied for (details)", type: "textarea", wide: true }
      ], tables: [
        { name: "otherCourses", label: "B. Pursuing / intending to pursue any other course or degree besides CA", columns: ["F.Y. B.Com (Sem I & II)", "S.Y. B.Com (Sem III & IV)", "T.Y. B.Com (Sem V & VI)", "Any other course (CS, ICWA etc.)"], rows: ["College / Institution", "Duration of the course", "Requires attendance of classes / timings & daily reporting time", "Permission sought from ICAI?", "Leave required for exams (approx. time & number of days)"] }
      ], fieldsAfterTables: [
        { name: "coachingClasses", label: "C. Coaching class / institution (timings and scheduled days)", type: "textarea", wide: true },
        { name: "icitss", label: "D. Completed ICITSS? If not, when do you intend to complete it?", type: "textarea", wide: true },
        { name: "outstationAssignments", label: "E. Willing to go for outstation assignments including audits?", type: "textarea", wide: true },
        { name: "transferIndustrialTraining", label: "F. Intend to take transfer or apply for industrial training during articleship?", type: "textarea", wide: true },
        { name: "otherLeave", label: "G. Any other leave required apart from the above?", type: "textarea", wide: true }
      ]},
      { title: "Other firms applied to", fields: [
        { name: "otherFirms", label: "Firms applied to recently (descending order of interest)", type: "numberedList", count: 4 }
      ]},
      { title: "Declaration / sign-off", fields: [
        { name: "signature", label: "Signature (type your full name)", required: true },
        { name: "declarationName", label: "Name", required: true },
        { name: "declarationDate", label: "Date", type: "date", required: true }
      ]}
    ]
  },
  professional: {
    label: "Experienced / Other Positions",
    title: "B. S. SHAH & Co. — Interview Application Form",
    sections: [
      { title: "Personal information", fields: [
        { name: "name", label: "Full name", required: true },
        { name: "gender", label: "Gender", type: "radio", options: ["Male", "Female"] },
        { name: "dateSubmitted", label: "Date submitted", type: "date" },
        { name: "positionAppliedFor", label: "Position applied for", required: true },
        { name: "dateOfBirth", label: "Date of birth", type: "date" },
        { name: "referenceSource", label: "From where did you get our reference?" },
        { name: "mobileNumber", label: "Mobile number", type: "tel", required: true },
        { name: "homeContact", label: "Landline / mobile number (home)", type: "tel" },
        { name: "email", label: "Email ID", type: "email", required: true },
        { name: "currentAddress", label: "Current address", type: "textarea", wide: true }
      ]},
      { title: "Education qualification", fields: [
        { name: "graduationQualification", label: "Graduation qualification (e.g. B.Com, B.A., B.Sc.)" },
        { name: "pgQualificationName", label: "PG qualification (if any)" }
      ], tables: [
        { name: "education", label: "Standard education details", columns: ["Year of passing", "University name", "Percentage obtained"], rows: ["10th (SSC)", "12th (HSC)", "Graduation"] },
        { name: "postGraduation", label: "PG qualification details (if any)", columns: ["Year of passing", "University name", "Percentage obtained"], rows: ["PG qualification"] }
      ]},
      { title: "Total experience", fields: [
        { name: "experienceType", label: "Experience category", type: "radio", options: ["Fresher", "Experienced"], required: true, wide: true }
      ], tables: [
        { name: "experience", label: "Relevant experience (latest to earliest)", visibleWhen: { field: "experienceType", value: "Experienced" }, columns: ["Current job", "Previous job 1", "Previous job 2", "Previous job 3"], rows: ["Organization name", "Designation", "Date of joining (DDMMYYYY)", "Date of leaving (DDMMYYYY)", "Started with salary at", "Current salary / left at what salary", "Paid leaves if any", "Bonus / incentive", "Working days and time", "Organization type", "Size of organization", "Whom you report to", "Who reports to you", "Notice period", "Reason for leaving"] },
        { name: "references", label: "References — last two reporting managers", visibleWhen: { field: "experienceType", value: "Experienced" }, columns: ["Name", "Contact number", "Current organization", "Position / designation / role"], rows: ["Reporting manager 1", "Reporting manager 2"] }
      ]},
      { title: "Family details", tables: [
        { name: "family", label: "Family details", columns: ["Name", "Occupation", "Organization name", "Designation", "Age"], rows: ["Mother", "Father", "Brother", "Sister", "Husband / Wife"] }
      ]},
      { title: "Other commitments", fields: [
        { name: "otherOccupation", label: "A. Do you intend to engage in any other occupation / work except the job applied for? (details)", type: "textarea", wide: true },
        { name: "otherCourses", label: "B. Are you pursuing / intending to pursue any other course / degree at present? (details)", type: "textarea", wide: true }
      ]},
      { title: "13. Personal Assessment", tables: [
        { name: "jobAcceptanceCriteria", label: "A. What criteria will you use to decide whether you will accept our job offer?", description: "It is important that we know your job acceptance criteria so that we can provide you with relevant information in each of these areas. List them in descending order of importance. Typical criteria include pay, benefits, schedule, development opportunities, promotional opportunities, job responsibilities, resources, management style, etc.", note: "Please assign points to each of your job acceptance criteria. The total should equal 100 points.", hideRowLabels: true, columns: ["Job acceptance criteria", "Criteria weight (points)"], numericColumns: ["Criteria weight (points)"], totalColumn: "Criteria weight (points)", requiredTotal: 100, rows: ["", "", "", "", ""] }
      ], fieldsAfterTables: [
        { name: "otherFirmsText", label: "B. Other firms applied to recently (descending order of interest)", type: "textarea", wide: true },
        { name: "minimumYearlySalary", label: "C. Minimum starting yearly salary acceptable for this position", type: "number", min: 0 }
      ]},
      { title: "Professional vision", fields: [
        { name: "professionalVision", label: "What is your ultimate professional vision?", type: "textarea", wide: true },
        { name: "questionsForUs", label: "Do you have any questions for us?", type: "textarea", wide: true }
      ]},
      { title: "Declaration / sign-off", fields: [
        { name: "declarationDate", label: "Date", type: "date", required: true },
        { name: "signature", label: "Sign (type your full name)", required: true },
        { name: "declarationName", label: "Name", required: true }
      ]}
    ]
  }
};

export function getInitialFormData(formType) {
  const config = APPLICATION_FORMS[formType] || APPLICATION_FORMS.article_oom;
  const data = {};
  for (const section of config.sections) {
    for (const field of [...(section.fields || []), ...(section.fieldsAfterTables || [])]) {
      if (field.type === "numberedList") data[field.name] = Array(field.count).fill("");
      else if (field.name === "dateSubmitted" || field.name === "declarationDate") data[field.name] = new Date().toISOString().slice(0, 10);
      else data[field.name] = "";
    }
    for (const table of section.tables || []) {
      data[table.name] = table.rows.map(() => Object.fromEntries(table.columns.map((column) => [
        column,
        ""
      ])));
    }
  }
  return data;
}
