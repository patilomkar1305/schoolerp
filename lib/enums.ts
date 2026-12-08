export const Role = {
  PRINCIPAL: "PRINCIPAL",
  ADMIN_STAFF: "ADMIN_STAFF",
  TEACHING_STAFF: "TEACHING_STAFF",
  NON_TEACHING_STAFF: "NON_TEACHING_STAFF",
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const AdmissionStatus = {
  PENDING: "PENDING",
  CONTACTED: "CONTACTED",
  ADMITTED: "ADMITTED",
  REJECTED: "REJECTED",
} as const;
export type AdmissionStatus = (typeof AdmissionStatus)[keyof typeof AdmissionStatus];

export const Gender = {
  MALE: "MALE",
  FEMALE: "FEMALE",
  OTHER: "OTHER",
} as const;
export type Gender = (typeof Gender)[keyof typeof Gender];

export const CertificateType = {
  BONAFIDE: "BONAFIDE",
  TRANSFER: "TRANSFER",
  CHARACTER: "CHARACTER",
} as const;
export type CertificateType = (typeof CertificateType)[keyof typeof CertificateType];

export const NoticeAudience = {
  ALL: "ALL",
  STUDENTS: "STUDENTS",
  PARENTS: "PARENTS",
  STAFF: "STAFF",
} as const;
export type NoticeAudience = (typeof NoticeAudience)[keyof typeof NoticeAudience];

export const CmsSectionType = {
  TEXT: "TEXT",
  RICH_TEXT: "RICH_TEXT",
  IMAGE: "IMAGE",
  BANNER: "BANNER",
  JSON: "JSON",
} as const;
export type CmsSectionType = (typeof CmsSectionType)[keyof typeof CmsSectionType];

export const BlogStatus = {
  DRAFT: "DRAFT",
  PUBLISHED: "PUBLISHED",
  ARCHIVED: "ARCHIVED",
} as const;
export type BlogStatus = (typeof BlogStatus)[keyof typeof BlogStatus];
