export function HtmlBody({ html }: { html: string }) {
  return (
    <div
      className="vh-document translate-x-0"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
