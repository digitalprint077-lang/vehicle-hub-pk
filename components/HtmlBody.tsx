export function HtmlBody({ html }: { html: string }) {
  return <div className="vh-document" dangerouslySetInnerHTML={{ __html: html }} />;
}
