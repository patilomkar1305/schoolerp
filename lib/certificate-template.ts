import { CertificateType } from "@/lib/enums";

export const templateKey = (type: CertificateType) => `certificate.template.${type}`;
