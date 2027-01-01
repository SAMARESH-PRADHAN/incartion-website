import { Building2 } from "lucide-react";

/** Type your real GST number between the quotes. The GST line stays hidden while it is empty. */
const GST_NUMBER = "21AAPCA9069D1ZM";

/** Footer card that introduces our parent company. The logo file is public/aselus-logo.png */
export function ParentCompany() {
  return (
    <div className="rounded-xl bg-linear-to-br from-premium/70 via-white/10 to-premium/40 p-px md:col-span-2 lg:col-start-4">
      <div className="flex h-full flex-col gap-5 rounded-[11px] bg-neutral-950/95 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="grid h-20 w-32 shrink-0 place-items-center rounded-lg border border-premium/50 bg-radial from-neutral-800 to-black p-2.5 shadow-lg shadow-premium/15">
          <img
            src="./src/assets/aselus-logo.png"
            alt="Aselus Enterprises Pvt. Ltd. logo"
            className="max-h-15 max-w-27 object-contain"
          />
        </div>
        <div className="min-w-0">
          <p className="eyebrow flex items-center gap-2 text-premium">
            <Building2 className="h-3.5 w-3.5" /> Our parent company
          </p>
          <p className="mt-2 text-base font-black leading-snug tracking-wide text-white">
            ASELUS ENTERPRISES PVT. LTD.
          </p>
          {GST_NUMBER && (
            <p className="mt-2 inline-flex items-center gap-2 rounded-md border border-premium/40 bg-premium/10 px-2.5 py-1 text-xs">
              <span className="font-bold text-premium">GSTIN</span>
              <span className="font-semibold tracking-wider text-white/90">{GST_NUMBER}</span>
            </p>
          )}
          <p className="mt-1.5 text-sm leading-relaxed text-white/60">
            Incarnation is a proud part of the Aselus Enterprises family.
          </p>
        </div>
      </div>
    </div>
  );
}
