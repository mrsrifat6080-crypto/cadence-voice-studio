import { useState } from "react";
import { UserRound } from "lucide-react";

const DEVELOPER_PHOTO_URL =
  "/assets/aistudio/AIEASE_2025-02-19-18-05-22-805_614bee0f.webp";

const DEVELOPER_NAME = "Sajjadul Islam Rifat";
const DEVELOPER_ROLE = "App Developer & Creator";
const DEVELOPER_BIO =
  "Built Cadence to make natural Bangla and English voiceovers, storytelling, and mysterious narration effortless on both desktop and mobile.";

export function DeveloperSection() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <footer
      aria-labelledby="developer-section-heading"
      className="mx-auto w-full max-w-[1440px] px-4 pb-12 pt-4 sm:px-8 sm:pb-16"
    >
      <div className="liquid-glass overflow-hidden rounded-[28px] p-5 sm:p-7">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8">
          {/* Portrait with soft optical glass rim */}
          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[22px] border border-white/80 bg-slate-200/70 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] sm:h-32 sm:w-32">
            {!imgFailed ? (
              <img
                src={DEVELOPER_PHOTO_URL}
                alt={`Portrait of ${DEVELOPER_NAME}, app developer of Cadence`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500">
                <UserRound className="h-10 w-10" aria-hidden="true" />
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[22px] ring-1 ring-inset ring-white/50"
            />
          </div>

          {/* Permanent Developer Info */}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#475569]">
              App Developer
              <span aria-hidden="true"> · </span>
              <span>Cadence Studio</span>
            </p>
            <h2
              id="developer-section-heading"
              className="font-display mt-1 text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-[26px]"
            >
              {DEVELOPER_NAME}
            </h2>
            <p className="mt-0.5 text-sm font-medium text-[#334155]">
              {DEVELOPER_ROLE}
            </p>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#475569]">
              {DEVELOPER_BIO}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B]">
              <span>Bangla & English Voiceover</span>
              <span aria-hidden="true">·</span>
              <span>Storytelling & Mystery Studio</span>
              <span aria-hidden="true">·</span>
              <span>Crafted for Mobile & Desktop</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
