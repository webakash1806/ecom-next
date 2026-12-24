/** Text written in the admin's editor. The backend made it safe when it was saved. */
const RichText = ({ html }: { html: string }) => (
  <div
    className="max-w-full overflow-x-auto [&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-[#d9deea] [&_blockquote]:pl-4 [&_a]:text-[#1f5f99] [&_a]:underline [&_a]:underline-offset-2 [&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h4]:mt-3 [&_h4]:mb-2 [&_h4]:font-semibold [&_h5]:mt-3 [&_h5]:mb-2 [&_h5]:font-semibold [&_h6]:mt-3 [&_h6]:mb-2 [&_h6]:text-xs [&_h6]:font-semibold [&_img]:h-auto [&_img]:max-w-full [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5 [&_p]:my-3 [&_strong]:font-semibold [&_table]:my-4 [&_table]:w-full [&_table]:max-w-full [&_table]:table-auto [&_table]:border-collapse [&_table]:border [&_table]:border-[#d9deea] [&_tbody_tr:nth-child(even)]:bg-[#fcfdff] [&_td]:border [&_td]:border-[#e8edf5] [&_td]:px-3 [&_td]:py-2 [&_td]:text-sm [&_td]:break-words [&_td]:text-[#475b78] [&_th]:border [&_th]:border-[#e8edf5] [&_th]:bg-[#f7f9fd] [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:text-sm [&_th]:font-semibold [&_th]:break-words [&_th]:text-[#1f3b5f] [&_ul]:my-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_ul_ul]:list-[circle]"
    dangerouslySetInnerHTML={{ __html: html }}
  />
);

export default RichText;
