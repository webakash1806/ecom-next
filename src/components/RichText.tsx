/** Text written in the admin's editor. The backend made it safe when it was saved. */
const RichText = ({ html }: { html: string }) => (
  <div className="rich-text" dangerouslySetInnerHTML={{ __html: html }} />
);

export default RichText;
