import { FileText, Package } from 'lucide-react';

import type { ParcelFile } from '@/types/shipment.types';

/**
 * Photos / PDFs the shop attached when it packed and shipped the order, so the
 * buyer can see what their parcel looks like. Renders nothing when there are none.
 */
const ParcelPhotos = ({ files }: { files?: ParcelFile[] | null }) => {
  if (!files?.length) return null;

  return (
    <div className="rounded-[10px] border border-[#e6edf4] bg-white p-4">
      <div className="mb-3 flex items-center gap-2">
        <Package size={16} className="text-[#24548b]" />
        <h3 className="text-[0.95rem] font-semibold text-[#303642]">Your packed parcel</h3>
      </div>
      <ul className="flex flex-wrap gap-3">
        {files.map((file) => (
          <li key={file.url}>
            <a
              href={file.url}
              target="_blank"
              rel="noreferrer"
              title={file.name}
              className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-[10px] border border-[#e6edf4] bg-[#f8fafc] transition hover:border-[#bfd4ec]"
            >
              {file.mimeType === 'application/pdf' ? (
                <span className="flex flex-col items-center gap-1 px-2 text-center text-[0.7rem] text-[#5f6b7c]">
                  <FileText size={22} />
                  <span className="line-clamp-2 break-all">{file.name}</span>
                </span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- uploaded files live on the API host
                <img src={file.url} alt="Packed parcel" className="h-full w-full object-cover" />
              )}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ParcelPhotos;
