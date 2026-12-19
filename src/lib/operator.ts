/**
 * Who runs this MedXpert deployment. The privacy policy and terms must name a
 * real legal entity and a grievance officer (Digital Personal Data Protection
 * Act 2023), so these come from the environment and the legal pages show a
 * warning until they're set.
 */
export const OPERATOR = {
  entity: process.env.LEGAL_ENTITY_NAME?.trim() || "",
  address: process.env.LEGAL_ENTITY_ADDRESS?.trim() || "",
  grievanceOfficer: process.env.GRIEVANCE_OFFICER_NAME?.trim() || "",
  email: process.env.CONTACT_EMAIL?.trim() || "",
};

export const operatorConfigured = Boolean(OPERATOR.entity && OPERATOR.grievanceOfficer && OPERATOR.email);
