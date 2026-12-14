import { OrganizationSettings } from "@/types/models";

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const PDF_BASE_CSS = `
  <style>
    @page { size: A4; margin: 14mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0F2942; font-size: 11px; margin: 0; padding: 16px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2.5px solid #136CB8; padding-bottom: 10px; margin-bottom: 14px; gap: 16px; }
    .brand-left { display: flex; align-items: flex-start; gap: 10px; }
    .org-logo { width: 46px; height: 46px; border-radius: 8px; object-fit: cover; border: 1px solid #CBE2FA; }
    .org-name { font-size: 18px; font-weight: 800; color: #136CB8; }
    .doc-title { font-size: 14px; font-weight: 800; color: #0F2942; }
    .org-meta { font-size: 10px; color: #647A91; margin-top: 2px; }
    .meta-right { text-align: right; }
    .kpi-grid { display: flex; gap: 10px; margin-bottom: 14px; }
    .kpi-box { flex: 1; background: #F0F7FF; border: 1px solid #CBE2FA; border-radius: 8px; padding: 8px 10px; }
    .kpi-label { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #647A91; letter-spacing: 0.4px; }
    .kpi-val { font-size: 15px; font-weight: 800; color: #0B4C86; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 10.5px; }
    th { background: #136CB8; color: #FFFFFF; text-align: left; padding: 7px 8px; font-weight: 700; }
    td { border-bottom: 1px solid #E2EDF8; padding: 7px 8px; vertical-align: top; }
    tr:nth-child(even) td { background: #F8FBFF; }
    .section { margin-top: 14px; border: 1px solid #E2EDF8; border-radius: 8px; padding: 10px 12px; }
    .section-title { font-size: 12px; font-weight: 800; color: #136CB8; margin-bottom: 6px; text-transform: uppercase; }
    .kv-grid { display: flex; flex-wrap: wrap; gap: 8px 18px; }
    .kv-item { min-width: 140px; }
    .kv-k { font-size: 9px; color: #647A91; text-transform: uppercase; font-weight: 700; }
    .kv-v { font-size: 12px; color: #0F2942; font-weight: 700; margin-top: 1px; }
    .footer { margin-top: 20px; border-top: 1px solid #E2EDF8; padding-top: 8px; font-size: 9px; color: #647A91; display: flex; justify-content: space-between; }
  </style>
`;

export function buildOrgHeaderHtml(
  org: OrganizationSettings,
  title: string,
  subtitle: string,
): string {
  const generated = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const logoHtml =
    org.logoUrl && org.logoUrl.startsWith("data:image/")
      ? `<img src="${org.logoUrl}" class="org-logo" alt="Logo" />`
      : "";

  return `
    <div class="header">
      <div class="brand-left">
        ${logoHtml}
        <div>
          <div class="org-name">${escapeHtml(org.organizationName)}</div>
          ${org.address ? `<div class="org-meta">${escapeHtml(org.address)}</div>` : ""}
          ${org.contactNumber ? `<div class="org-meta">Contact: ${escapeHtml(org.contactNumber)}</div>` : ""}
        </div>
      </div>
      <div class="meta-right">
        <div class="doc-title">${escapeHtml(title)}</div>
        <div class="org-meta">${escapeHtml(subtitle)}</div>
        <div class="org-meta">Generated: ${escapeHtml(generated)}</div>
      </div>
    </div>
  `;
}

export function buildPdfFooterHtml(
  org: OrganizationSettings,
  rightText = "Dada Bhagwan Foundation • dadabhagwan.org",
): string {
  return `
    <div class="footer">
      <span>${escapeHtml(org.organizationName)}</span>
      <span>${escapeHtml(rightText)}</span>
    </div>
  `;
}
